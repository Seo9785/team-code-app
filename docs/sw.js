/* 화면 파일만 보관한다. 회원 기록은 보관하지 않는다 */
const V='tc-312720d810',SHELL=["./", "config.js", "supabase-2.57.4.js", "remote.js", "pwa.js", "app.js", "manifest.webmanifest", "icons/logo.png", "icons/rules.webp", "icons/icon3-192.png", "icons/badge.png"],MINE=new Set(SHELL.map(u=>new URL(u,location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tc-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>{renew()})));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.origin===location.origin){if(!MINE.has(u.pathname)&&q.mode!=='navigate')return;e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r}).catch(async()=>await caches.match(q,{ignoreSearch:true})||(q.mode==='navigate'?caches.match('./'):Response.error())));return}
  if(u.hostname==='cdn.jsdelivr.net')e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r})))});
/* 폰 알림: 온 글을 보여 주고, 누르면 앱의 그 화면을 연다 */
const say=(t,o)=>self.registration.showNotification(t,{icon:'icons/icon3-192.png',badge:'icons/badge.png',lang:'ko',...o});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(say(d.title||'Team CODE',{body:d.body||'',data:{u:d.url||'./'}}))});
/* 앱의 그 화면을 연다. 열었으면 true. #go= 뒤에 대회 주최 측 주소가 오면 그 신청 페이지를 열고, 앱은 대회 일정에 맞춰 둔다. 신청 페이지를 못 열면 앱의 대회 일정을 연다 */
const EXT=/^https:\/\/(bowlingkorea\.com|brunswickkorea\.co\.kr|www\.perfectkorea\.com|www\.lordfield\.com|band\.us|www\.band\.us|www\.mkmallkorea\.com)\//;
async function show(h){const u=new URL(h||'./',self.registration.scope);if(u.origin!==location.origin)return false;
  const L=await self.clients.matchAll({type:'window',includeUncontrolled:true}),c=L.find(x=>x.url.startsWith(self.registration.scope)&&!new URL(x.url).pathname.includes('/start'));
  if(u.hash.startsWith('#go=')){const x=u.hash.slice(4);u.hash='#meets';if(EXT.test(x))try{await self.clients.openWindow(x);c?.postMessage({go:'meets'});return true}catch(e){}}
  if(!c)return self.clients.openWindow(u.href).then(()=>true,()=>false);const ok=await c.focus().then(()=>true,()=>false);c.postMessage({go:u.hash.slice(1)});return ok}
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(show((e.notification.data||{}).u))});
/* 알림 주소가 없어지거나 바뀌면 앱을 열지 않아도 다시 잇는다. 앱이 알림을 켤 때 push-keep 에 적어 둔 것이 있을 때만 하고, 끄면 그것도 지워진다.
   새 버전이 들어올 때(화면 여는 것을 막지 않게 기다리지 않는다), 폰이 주소를 바꿨다고 알릴 때, 하루 한두 번(안드로이드에 깐 앱) 본다 */
async function renew(){try{const C=await caches.open('push-keep'),h=await C.match('./push-keep');if(!h||Notification.permission!=='granted')return;const d=await h.json(),m=self.registration.pushManager,
    mk=()=>m.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(d.vk.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}),
    swap=async s=>{const k=s.toJSON(),r=await fetch(d.url+'/rest/v1/rpc/push_swap',{method:'POST',headers:{'content-type':'application/json',apikey:d.key},body:JSON.stringify({old:d.ep,ep:k.endpoint,k:k.keys.p256dh,a:k.keys.auth})});if(!r.ok)throw 0;return await r.json()===true};
  let s=await m.getSubscription()||await mk();if(await swap(s)){await s.unsubscribe();s=await mk();await swap(s)}
  if(s.endpoint!==d.ep&&await C.match('./push-keep'))await C.put('./push-keep',new Response(JSON.stringify({...d,ep:s.endpoint})))}catch(e){}}
self.addEventListener('pushsubscriptionchange',e=>e.waitUntil(renew()));self.addEventListener('periodicsync',e=>{if(e.tag==='push')e.waitUntil(renew())});
