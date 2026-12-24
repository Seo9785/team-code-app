// 알림 암호화 점검: 폰이 하는 방식대로 풀어서 원래 글이 나오는지, 서명이 맞는지 본다. 사용: node tests/push.mjs
import{newKeys,seal,vapid,b64,un64}from'../functions/push/webpush.ts';import c from'node:crypto';
let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n)};
const ua=c.createECDH('prime256v1');ua.generateKeys();const auth=c.randomBytes(16),T=JSON.stringify({title:'새 정기전이 올라왔어요',body:'가'.repeat(200)});
const m=Buffer.from(await seal(T,b64(ua.getPublicKey()),b64(auth))),salt=m.subarray(0,16),as=m.subarray(21,86),hk=(s,i,f,n)=>Buffer.from(c.hkdfSync('sha256',i,s,f,n));
const ikm=hk(auth,ua.computeSecret(as),Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),as]),32),d=c.createDecipheriv('aes-128-gcm',hk(salt,ikm,Buffer.from('Content-Encoding: aes128gcm\0'),16),hk(salt,ikm,Buffer.from('Content-Encoding: nonce\0'),12));
d.setAuthTag(m.subarray(-16));const p=Buffer.concat([d.update(m.subarray(86,-16)),d.final()]);ok('폰에서 풀림',p.at(-1)===2&&p.subarray(0,-1).toString()===T);ok('머리 값',m.readUInt32BE(16)===4096&&m[20]===65);
const k=await newKeys(),h=await vapid('https://fcm.googleapis.com/fcm/send/x',k.prv,'https://a.b/'),[,t,pub]=h.match(/^vapid t=(.+), k=(.+)$/),[a,b,s]=t.split('.');
ok('공개 열쇠',pub===k.pub&&un64(pub).length===65);const key=await crypto.subtle.importKey('raw',un64(pub),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
ok('서명',await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,un64(s),new TextEncoder().encode(a+'.'+b)));const j=JSON.parse(Buffer.from(b,'base64url'));ok('받는 곳',j.aud==='https://fcm.googleapis.com'&&j.exp*1e3>Date.now()&&j.exp*1e3<Date.now()+864e5);
console.log('failures',bad);process.exit(bad?1:0);
