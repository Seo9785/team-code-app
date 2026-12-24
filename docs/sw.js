/* 화면 파일만 보관한다. 회원 기록은 보관하지 않는다 */
const V='tc-334af44db9',SHELL=["./", "config.js", "supabase-2.57.4.js", "remote.js", "pwa.js", "app.js", "manifest.webmanifest", "icons/logo.png", "icons/icon3-192.png", "icons/badge.png"],MINE=new Set(SHELL.map(u=>new URL(u,location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tc-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.origin===location.origin){if(!MINE.has(u.pathname)&&q.mode!=='navigate')return;e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r}).catch(async()=>await caches.match(q,{ignoreSearch:true})||(q.mode==='navigate'?caches.match('./'):Response.error())));return}
  if(u.hostname==='cdn.jsdelivr.net')e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r})))});
/* 폰 알림: 온 글을 보여 주고, 누르면 앱의 그 화면을 연다 */
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.title||'Team CODE',{body:d.body||'',icon:'icons/icon3-192.png',badge:'icons/badge.png',data:d.url||'./',lang:'ko'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data||'./',self.registration.scope);if(u.origin!==location.origin)return;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async L=>{const c=L.find(x=>x.url.startsWith(self.registration.scope)&&!new URL(x.url).pathname.includes('/start'));if(!c)return self.clients.openWindow(u.href);await c.focus().catch(()=>{});c.postMessage({go:u.hash.slice(1)})}))});
