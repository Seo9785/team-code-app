// 앱이 닫혀 있을 때 sw.js 가 알림을 스스로 다시 잇는지 본다. 폰과 서버는 흉내 낸다. 사용: node tests/keep.js
const vm=require('vm'),fs=require('fs'),src=fs.readFileSync(__dirname+'/../docs/sw.js','utf8');let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x))};
const run=async(ev,{rec={ep:'E1',vk:'QUJD',url:'https://s',key:'K'},perm='granted',sub='E1',dead=[],fail=false}={})=>{const L={},calls=[];let n=1,cur=sub,store=rec&&JSON.stringify(rec),left=[];
  const S=ep=>({endpoint:ep,toJSON:()=>({endpoint:ep,keys:{p256dh:'p',auth:'a'}}),unsubscribe:async()=>{cur=null;return true}});
  const keep={match:async()=>store?new Response(store):undefined,put:async(k,r)=>{store=await r.text()},addAll:async()=>{},add:async()=>{}};
  const self={addEventListener:(k,f)=>L[k]=f,skipWaiting(){},clients:{claim:async()=>{},matchAll:async()=>[]},location:{origin:'https://a',href:'https://a/sw.js'},registration:{showNotification:async()=>{},pushManager:{getSubscription:async()=>cur&&S(cur),subscribe:async o=>{if(!o.userVisibleOnly)throw 0;cur='N'+n++;return S(cur)}}}};
  const caches={open:async()=>keep,keys:async()=>['push-keep','tc-old'],delete:async k=>{left.push(k)},match:async()=>undefined};
  vm.runInNewContext(src,{self,location:'https://a/sw.js',caches,Response,URL,atob,Uint8Array,JSON,Promise,console,Notification:{permission:perm},fetch:async(u,o)=>{if(!/rpc\/push_swap$/.test(u))return new Response('');if(fail)throw Error('net');const b=JSON.parse(o.body);calls.push(b.old+'>'+b.ep);return new Response(String(dead.includes(b.ep)))}});
  const w=[];L[ev]({waitUntil:p=>w.push(p),tag:'push'});await Promise.all(w);await new Promise(r=>setTimeout(r,30));return{calls:calls.join(),ep:store&&JSON.parse(store).ep,left:left.join()}};
(async()=>{let r;
  r=await run('pushsubscriptionchange',{sub:null});ok('주소가 없어지면 새로 받아 바꿈',r.calls==='E1>N1'&&r.ep==='N1',r);
  r=await run('activate',{sub:null});ok('업데이트가 들어올 때도 바꿈',r.ep==='N1',r);ok('업데이트해도 적어 둔 것은 남김',r.left==='tc-old',r);
  r=await run('periodicsync',{dead:['E1']});ok('죽은 주소면 다시 받음',r.calls==='E1>E1,E1>N1'&&r.ep==='N1',r);
  r=await run('activate');ok('멀쩡하면 그대로',r.calls==='E1>E1'&&r.ep==='E1',r);
  r=await run('activate',{rec:null,sub:null});ok('끈 폰은 그대로',r.calls===''&&!r.ep,r);
  r=await run('activate',{perm:'denied',sub:null});ok('허용이 없으면 아무것도 안 함',r.calls===''&&r.ep==='E1',r);
  r=await run('activate',{sub:null,fail:true});ok('인터넷이 끊기면 옛 주소를 적어 둔 채 다음에 다시',r.ep==='E1',r);
  console.log('failures',bad);process.exit(bad?1:0)})();
