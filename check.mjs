import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const script = fs.readFileSync(new URL('./index.html',import.meta.url),'utf8').match(/<script id="inspector">([\s\S]*?)<\/script>/)[1];
const sandbox={atob,btoa,TextDecoder}; vm.runInNewContext(script,sandbox);
const {analyze:f,sample:s,advice}=sandbox.qrDoctor;
const address=s.split('?')[0];
const transparent='zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU';
const cases=[
 ['spec sample',s,'Testnet',null],
 ['wrong net',s,'Mainnet','выбрана Mainnet'],
 ['precision',s.replace('amount=1','amount=0.123456789'),'Testnet','8 знаков'],
 ['comma',address+'?amount=0,1','Testnet','используй точку'],
 ['max',address+'?amount=21000000.00000001','Testnet','21 000 000'],
 ['maximum allowed',address+'?amount=21000000','Testnet',null],
 ['duplicates',s+'&amount=2','Testnet','дважды'],
 ['unknown required',s+'&req-foo=x','Testnet','обязательный'],
 ['unknown optional',s+'&foo=x','Testnet',null],
 ['missing destination','zcash:?amount=1','Testnet','Не указан'],
 ['query destination','zcash:?address='+address.slice(6)+'&amount=1','Testnet',null],
 ['invalid memo',s.replace(/memo=.*/,'memo=YXNk='),'Testnet','base64url'],
 ['memo limit',address+'?memo='+btoa('a'.repeat(513)).replace(/=+$/,''),'Testnet','512 байт'],
 ['transparent memo',transparent+'?memo=YWJj','Testnet','не поддерживает memo'],
 ['transparent',transparent+'?amount=1','Testnet',null],
 ['malformed percent',s+'&label=%x','Testnet','кодирование'],
 ['percent encoded amount',address+'?amount=1%30','Testnet','используй точку'],
 ['checksum',address.slice(0,-1)+'a?amount=1','Testnet','контрольная сумма'],
 ['multi not supported',s+'&address.1='+address.slice(6),'Testnet','индексами'],
 ['web checkout','https://example.test/checkout','Testnet','обычная веб-ссылка'],
 ['wrong scheme','otpauth://totp/foo','Testnet','начинается с zcash:'],
 ['oversized payload','z'.repeat(4097),'Testnet','4096'],
 ['XSS treated as text',s+'&label=%3Cimg%3E','Testnet',null]
];
for(const [name,input,network,error] of cases){const r=f(input,network);if(error)assert.ok(r.errors.some(x=>x.includes(error)),name+': '+r.errors);else assert.equal(r.errors.length,0,name+': '+r.errors);}
assert.equal(f(s).fields['Memo'],'This is a simple memo.');
assert.equal(f(address+'?amount=00.500').fields['Сумма'],'0.5 ZEC');
assert.equal(f(s+'&label=%3Cimg%3E').fields['Метка'],'<img>');
assert.equal(f(transparent).warnings.length,2);
assert.match(advice(f(s,'Mainnet').errors[0],'Testnet'),/кошельке/);
assert.match(advice(f('https://example.test/checkout').errors[0]),/ShieldPay Demo/);
assert.match(advice(f(s+'&amount=2').errors[0]),/не выбирай/);
console.log(cases.length+' сценариев + 7 проверок результата и подсказок: OK');
