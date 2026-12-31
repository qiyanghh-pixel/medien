/* Zuerst Netz (immer nachfragen, ob es Neues gibt), sonst die gespeicherte Kopie. Nur eigene Dateien, fremde Dienste laufen vorbei. */
const C='medien-12',F=['./','index.html','app.css','modus.js','store.js','art.js','flow.js','liste.js','medien.js','fonts/fonts.css','app.webmanifest','vorschlaege/heute.json','icons/180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('medien-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(u.hostname=='i.ytimg.com'&&e.request.mode=='cors'&&e.request.method=='GET')return e.respondWith(bild(e.request));
 if(e.request.method!='GET'||u.origin!=location.origin||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(fetch(u.href,{cache:u.pathname.includes('/fonts/')?'default':'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
/* Cover der Lieder bleiben gespeichert (höchstens 300), damit sie beim nächsten Mal sofort da sind. */
const bild=async r=>{const c=await caches.open('cover-1'),da=await c.match(r.url);if(da)return da;const a=await fetch(r);if(a.ok)c.put(r.url,a.clone()).then(async()=>{const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-300)))await c.delete(x)}).catch(()=>{});return a};
