import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./qr-doctor.html',import.meta.url),'utf8');
const block=source.match(/  let shieldpayDemoPayload = [\s\S]+?(?=  form.addEventListener)/)[0];
const origin='https://tanosteam.vercel.app', listeners={}, el={};
const make=()=>({children:[],replaceChildren(){this.children=[];},addEventListener:(k,v)=>{listeners[k]=v;}});
const outbound=[];
const popup={closed:false,focus(){},postMessage:(...args)=>outbound.push(args)};
let rendered=0, revealed=0, popupEnabled=true;
const sandbox={
  location:{origin:"https://zec-qr-doctor.vercel.app"},
  window:{open:(url,target)=>{assert.equal(url,origin+'/qr-doctor');assert.equal(target,'_blank');return popupEnabled?popup:null;},addEventListener:(k,v)=>{listeners[k]=v;}},
  document:{getElementById:(k)=>el[k]??=make()}, requestId:0, state(){}, uri:{value:''}, network:{value:'Mainnet'},
  issues:make(), fields:make(), status:{}, report:{dataset:{}}, pulse:false, add(){}, qrDoctor:{analyze(){rendered++;return {errors:[],warnings:[],fields:{}};}}, reveal(){revealed++;}
};
vm.runInNewContext(block+"; globalThis.recheck=render;",sandbox);
const id='11223344-5566-7788-99aa-bbccddeeff00', demo=origin+'/checkout/'+'D'.repeat(43);
const emit=(data={},overrides={})=>listeners.message({source:popup,origin,data:{type:'shieldpay.qr.v1',id,payload:demo,mode:'demo',...data},...overrides});
emit(); assert.equal(sandbox.uri.value,'');
popupEnabled=false; listeners.click(); assert.match(el['shieldpay-state'].textContent,/pop-up/);
popupEnabled=true; listeners.click();
emit({}, {origin:'https://example.test'});emit({}, {source:{}});
emit({payload:'https://example.test/checkout/'+'D'.repeat(43)});
emit({payload:demo+'?extra=1'}); emit({payload:'z'.repeat(4097),mode:'testnet'});
emit({type:'other'});assert.equal(sandbox.uri.value,'');assert.equal(outbound.length,0);
emit();assert.equal(sandbox.uri.value,demo);assert.match(sandbox.status.textContent,/Not a Zcash/);
sandbox.network.value="Mainnet"; sandbox.recheck(); assert.match(sandbox.status.textContent,/Not a Zcash/); assert.equal(rendered,0);
assert.equal(outbound[0][0].id,id);assert.equal(outbound[0][1],origin);
emit({payload:'zcash:synthetic?amount=1',mode:'testnet'});
assert.equal(sandbox.network.value,'Testnet');assert.equal(rendered,1);assert.equal(revealed,2);
console.log('ShieldPay handoff: source and origin checks, ignored bad payloads, Demo and Testnet handling: OK');
