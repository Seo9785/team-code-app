/* 화면 파일만 보관한다. 회원 기록은 보관하지 않는다 */
const V='tc-b1acdc79a2',SHELL=["./", "config.js", "supabase-2.57.4.js", "remote.js", "pwa.js", "app.js", "manifest.webmanifest", "icons/logo.png", "icons/icon3-192.png"],MINE=new Set(SHELL.map(u=>new URL(u,location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tc-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.origin===location.origin){if(!MINE.has(u.pathname)&&q.mode!=='navigate')return;e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r}).catch(async()=>await caches.match(q,{ignoreSearch:true})||(q.mode==='navigate'?caches.match('./'):Response.error())));return}
  if(u.hostname==='cdn.jsdelivr.net')e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(q,c)))}return r})))});
