/* 화면 파일만 보관한다. 회원 기록은 보관하지 않는다 */
const V='tc-1655063a6a',SHELL=["./", "config.js", "supabase-2.57.4.js", "remote.js", "pwa.js", "app.js", "manifest.webmanifest", "icons/logo.png", "icons/icon3-192.png", "icons/badge.png"],MINE=new Set(SHELL.map(u=>new URL(u,location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tc-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.origin===location.origin){if(!MINE.has(u.pathname)&&q.mode!=='navigate')return;e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r}).catch(async()=>await caches.match(q,{ignoreSearch:true})||(q.mode==='navigate'?caches.match('./'):Response.error())));return}
  if(u.hostname==='cdn.jsdelivr.net')e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r})))});
/* 폰 알림: 온 글을 보여 주고, 누르면 앱의 그 화면을 연다 */
const API={"url": "https://qowqslcjtbfknkhqmjzb.supabase.co", "key": "sb_publishable_k53MqR4F6-N_TBHp1YCGmQ_yBl9FGCG"},say=(t,o)=>self.registration.showNotification(t,{icon:'icons/icon3-192.png',badge:'icons/badge.png',lang:'ko',...o});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(say(d.title||'Team CODE',{body:d.body||'',data:{u:d.url||'./',k:d.k},...(d.k?{tag:d.url,actions:[{action:'yes',title:'참석하기'}]}:{})}))});
/* 앱의 그 화면을 연다. 열었으면 true */
async function show(h){const u=new URL(h||'./',self.registration.scope);if(u.origin!==location.origin)return false;const L=await self.clients.matchAll({type:'window',includeUncontrolled:true}),c=L.find(x=>x.url.startsWith(self.registration.scope)&&!new URL(x.url).pathname.includes('/start'));
  if(!c)return self.clients.openWindow(u.href).then(()=>true,()=>false);const ok=await c.focus().then(()=>true,()=>false);c.postMessage({go:u.hash.slice(1)});return ok}
/* 알림에 붙은 참석하기. 바로 참석으로 바꾼다. 낼 참가비가 있으면 앱을 열어 토스로 잇고, 없으면 잘 됐는지 알림으로 보여 준다 */
async function yes(d){const o={tag:d.u,data:{u:d.u}};try{const r=await fetch(API.url+'/rest/v1/rpc/push_yes',{method:'POST',headers:{'content-type':'application/json',apikey:API.key},body:JSON.stringify({k:d.k})}),j=await r.json();
  if(r.ok&&j.fee>0){o.data={u:d.u.replace('#ev=','#pay=')};if(await show(o.data.u))return}if(r.ok)return say('참석을 알렸어요',{...o,body:j.line+(j.fee>0?`\n참가비 ${j.fee.toLocaleString('ko-KR')}원은 여기를 눌러 보내 주세요.`:'')});if(j.message==='closed')return say('이제 참석할 수 없는 일정이에요',o)}catch(x){}
  return say('참석을 알리지 못했어요',{...o,body:'여기를 눌러 앱에서 다시 해 주세요.'})}
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{};if(e.action==='yes'&&d.k)return e.waitUntil(yes(d));e.waitUntil(show(d.u))});
