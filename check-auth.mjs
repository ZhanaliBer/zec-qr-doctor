import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./account.js',import.meta.url),'utf8');
const make=()=>({hidden:true,value:'',textContent:'',classList:{toggle(){}},events:{},addEventListener(n,f){this.events[n]=f;},focus(){},removeAttribute(n){delete this[n];}});
const els=new Map(),el=k=>{if(!els.has(k))els.set(k,make());return els.get(k);};
const ownUser={email:'person@example.test'}, demoUser={id:'isolated',is_anonymous:true};
let person=null, preview=null, invalid=false, demoFailure=false, calls=0, providerLogs=0, ownOut=0, demoOut=0, signUp;
const own={
  onAuthStateChange(){},async getSession(){return {data:{session:person}};},
  async signInWithPassword(args){providerLogs++;assert.equal(args.email,ownUser.email);if(invalid)return {error:{code:'invalid_credentials'}};person={user:ownUser};return {data:{session:person}};},
  async signUp(args){signUp=args;return {data:{session:null}};},
  async signOut(opts){ownOut++;assert.equal(opts.scope,'local');person=null;return {};}
};
const isolated={
  onAuthStateChange(){},async getSession(){return {data:{session:preview}};},
  async signInAnonymously(){calls++;if(demoFailure)return {error:{status:429}};preview={user:demoUser};return {data:{session:preview}};},
  async signOut(opts){demoOut++;assert.equal(opts.scope,'local');preview=null;return {};}
};
const tabStorage={};
const run=async()=>{
 vm.runInNewContext(source,{document:{getElementById:el},window:{sessionStorage:tabStorage},location:{protocol:'https:'},qrDoctorAuthConfig:{url:'https://testonly.supabase.co',key:'sb_publishable_TEST',demoEmail:'demo@qr-doctor.example'},supabase:{
  createClient:(url,key,options)=>{if(options.auth.storageKey){assert.equal(options.auth.storageKey,'qr-doctor-demo-v1');assert.equal(options.auth.storage,tabStorage);assert.equal(options.auth.detectSessionInUrl,false);return {auth:isolated};}
  assert.equal(options.auth.flowType,'pkce');return {auth:own};}
 }});
 await new Promise(resolve=>setImmediate(resolve));
};
await run();
assert.equal(el('account-form').hidden,false);
assert.equal(el('demo-toolbar').hidden,false);
await el('try-demo').events.click();
assert.equal(calls,1);
assert.equal(providerLogs,0);
assert.match(el('account-active').textContent,/гостевая сессия/);
await el('try-demo').events.click();assert.equal(calls,1);
await run();assert.match(el('account-active').textContent,/гостевая сессия/);
assert.equal(calls,1);
await el('account-logout').events.click();assert.equal(demoOut,1);
assert.equal(el('account-form').hidden,false);
el('account-email').value=ownUser.email;el('account-password').value='test-only-password-1';
await el('account-form').events.submit({preventDefault(){}});
assert.equal(providerLogs,1);
assert.match(el('account-active').textContent,/Выполнен вход/);
assert.equal(el('account-password').value,'');
await el('try-demo').events.click();assert.match(el('account-logout').textContent,/Вернуться/);
await el('account-logout').events.click();assert.equal(ownOut,0);
assert.match(el('account-active').textContent,/Выполнен вход/);
await el('account-logout').events.click();assert.equal(ownOut,1);
el('account-mode').events.click();
el('account-email').value=ownUser.email;el('account-password').value='test-only-password-2';
await el('account-form').events.submit({preventDefault(){}});
assert.equal(signUp.options.emailRedirectTo,'https://zec-qr-doctor.vercel.app/');
assert.match(el('account-status').textContent,/письмо с подтверждением/);
el('account-password').value='incorrect';invalid=true;
await el('account-form').events.submit({preventDefault(){}});
assert.match(el('account-status').textContent,/Проверь почту и пароль/);
demoFailure=true;await el('try-demo').events.click();
assert.match(el('demo-status').textContent,/Слишком много попыток/);
assert.equal(el('account-form').hidden,false);
console.log('Auth UI: one-click demo, repeat click, refresh, personal session survives demo, sign-out, registration and rate-limit: OK');
