import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const script = fs.readFileSync(new URL('./qr-doctor.html',import.meta.url),'utf8').match(/<script id="inspector">([\s\S]*?)<\/script>/)[1];
const sandbox={atob,btoa,TextDecoder}; vm.runInNewContext(script,sandbox);
const {analyze:f,sample:s,advice}=sandbox.qrDoctor;
const address=s.split('?')[0];
const transparent='zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU';
const cases=[
 ['spec sample',s,'Testnet',null],
 ['wrong net',s,'Mainnet','selected Mainnet'],
 ['precision',s.replace('amount=1','amount=0.123456789'),'Testnet','8 decimal places'],
 ['comma',address+'?amount=0,1','Testnet','decimal point'],
 ['max',address+'?amount=21000000.00000001','Testnet','21,000,000'],
 ['maximum allowed',address+'?amount=21000000','Testnet',null],
 ['duplicates',s+'&amount=2','Testnet','twice'],
 ['unknown required',s+'&req-foo=x','Testnet','required'],
 ['unknown optional',s+'&foo=x','Testnet',null],
 ['missing destination','zcash:?amount=1','Testnet','Missing'],
 ['query destination','zcash:?address='+address.slice(6)+'&amount=1','Testnet',null],
 ['invalid memo',s.replace(/memo=.*/,'memo=YXNk='),'Testnet','base64url'],
 ['memo limit',address+'?memo='+btoa('a'.repeat(513)).replace(/=+$/,''),'Testnet','512 bytes'],
 ['transparent memo',transparent+'?memo=YWJj','Testnet','do not support memos'],
 ['transparent',transparent+'?amount=1','Testnet',null],
 ['malformed percent',s+'&label=%x','Testnet','encoding'],
 ['percent encoded amount',address+'?amount=1%30','Testnet','decimal point'],
 ['checksum',address.slice(0,-1)+'a?amount=1','Testnet','checksum'],
 ['multi not supported',s+'&address.1='+address.slice(6),'Testnet','Indexed'],
 ['web checkout','https://example.test/checkout','Testnet','web link'],
 ['wrong scheme','otpauth://totp/foo','Testnet','start with zcash:'],
 ['oversized payload','z'.repeat(4097),'Testnet','4096'],
 ['XSS treated as text',s+'&label=%3Cimg%3E','Testnet',null]
];
for(const [name,input,network,error] of cases){const r=f(input,network);if(error)assert.ok(r.errors.some(x=>x.includes(error)),name+': '+r.errors);else assert.equal(r.errors.length,0,name+': '+r.errors);}
assert.equal(f(s).fields['Memo'],'This is a simple memo.');
assert.equal(f(address+'?amount=00.500').fields['Amount'],'0.5 ZEC');
assert.equal(f(s+'&label=%3Cimg%3E').fields['Label'],'<img>');
assert.equal(f(transparent).warnings.length,2);
assert.match(advice(f(s,'Mainnet').errors[0],'Testnet'),/wallet network/);
assert.match(advice(f('https://example.test/checkout').errors[0]),/ShieldPay Demo/);
assert.match(advice(f(s+'&amount=2').errors[0]),/Do not guess/);
console.log(cases.length+' validation cases + 7 output and advice checks: OK');
