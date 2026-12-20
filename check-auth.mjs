import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./account.js',import.meta.url),'utf8');
const make=()=>({hidden:true,value:'',textContent:'',classList:{toggle(){}},events:{},addEventListener(n,f){this.events[n]=f;},focus(){},removeAttribute(n){delete this[n];}});
const els = new Map();
const el=k=>{if(!els.has(k))els.set(k,make());return els.get(k);};
const demoEmail='demo@qr-doctor.example';const testUser={email:'person@example.test'};
let user=null, signIn, signUp, signOut, invalid=false, refresh;
const auth={
  onAuthStateChange(fn){refresh=fn;},
  async getSession(){return {data:{session:user?{user}:null}};},
  async signInWithPassword(args){signIn=args;if(invalid)return {error:{code:'invalid_credentials'}}; user=testUser;return {data:{session:{user}}};},
  async signUp(args){signUp=args;return {data:{session:null}};},
  async signOut(args){signOut=args;user=null;return {};}
};
vm.runInNewContext(source,{document:{getElementById:el},location:{protocol:'https:'},qrDoctorAuthConfig:{url:'https://testonly.supabase.co',key:'sb_publishable_TEST',demoEmail},supabase:{createClient:(url,key,options)=>{assert.equal(options.auth.flowType,'pkce');return {auth};}}});
await new Promise(resolve=>setImmediate(resolve));
assert.equal(el('account').hidden,false);
assert.equal(el('account-form').hidden,false);
el('account-demo').events.click();
assert.equal(el('account-email').value,demoEmail);
assert.equal(el('account-password').value,'');
el('account-email').value=testUser.email;el('account-password').value='test-only-password-1';
await el('account-form').events.submit({preventDefault(){}});
assert.equal(signIn.email,testUser.email);
assert.equal(el('account-form').hidden,true);
assert.match(el('account-active').textContent,/Выполнен вход/);
assert.equal(el('account-password').value,'');
await el('account-logout').events.click();
assert.equal(signOut.scope,'local');
assert.equal(el('account-form').hidden,false);
el('account-mode').events.click();
el('account-email').value=testUser.email;el('account-password').value='test-only-password-2';
await el('account-form').events.submit({preventDefault(){}});
assert.equal(signUp.options.emailRedirectTo,'https://zec-qr-doctor.vercel.app/');
assert.match(el('account-status').textContent,/письмо с подтверждением/);
assert.equal(el('account-active').hidden,true);
el('account-password').value='incorrect';invalid=true;
await el('account-form').events.submit({preventDefault(){}});
assert.match(el('account-status').textContent,/Проверь почту и пароль/);
assert.equal(el('account-active').hidden,true);
refresh('SIGNED_IN',{user:{email:demoEmail}});
assert.match(el('account-active').textContent,/Demo Account/);
console.log('Auth UI: sign-in, wrong password, sign-up confirmation pending, demo prefill, demo session and sign-out: OK');
