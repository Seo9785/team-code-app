/* 화면 파일만 보관한다. 회원 기록은 보관하지 않는다 */
const V='tc-2a31bfd1ce',SHELL=["./", "config.js", "supabase-2.57.4.js", "remote.js", "pwa.js", "app.js", "manifest.webmanifest", "icons/logo.png", "icons/rules.webp", "icons/icon3-192.png", "icons/badge.png"],MINE=new Set(SHELL.map(u=>new URL(u,location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tc-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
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
