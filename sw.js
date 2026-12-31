/* Zuerst Netz (immer nachfragen, ob es Neues gibt), sonst die gespeicherte Kopie. Nur eigene Dateien, fremde Dienste laufen vorbei. */
const C='medien-10',F=['./','index.html','app.css','modus.js','store.js','art.js','liste.js','medien.js','fonts/fonts.css','app.webmanifest','icons/180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('medien-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(fetch(u.href,{cache:u.pathname.includes('/fonts/')?'default':'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
