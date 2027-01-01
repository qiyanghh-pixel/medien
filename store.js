/* Speicher: alles liegt nur auf diesem Gerät (IndexedDB "medien-app"). Kein Server, kein Schlüssel im Code. Ein eigener YouTube-Schlüssel liegt unter "schluessel" und kommt nie in die Sicherung.
   Store.get/set für einzelne Werte, dazu eine kleine Datenbank-Schnittstelle für die Merkliste (liste.js). */
self.Store=(()=>{
const open=new Promise((ok,no)=>{const r=indexedDB.open('medien-app',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const run=(m,f)=>open.then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)}));
const get=k=>run('readonly',s=>s.get(k)),set=(k,v)=>run('readwrite',s=>s.put(v,k));
navigator.storage?.persist?.().catch(()=>{});

let docs=null;const subs=new Set();
const ready=(async()=>{docs=await get('liste');docs||={}})();
const snap=()=>({empty:!Object.keys(docs).length,metadata:{fromCache:false},docs:Object.entries(docs).map(([id,d])=>({id,data:()=>d}))});
const change=async f=>{await ready;const next={...docs};f(next);await set('liste',next);docs=next;for(const s of subs)s(snap())};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const col={doc:id=>({set:d=>change(x=>{x[id]=d}),update:d=>change(x=>{if(!x[id])throw Error('fehlt');x[id]={...x[id],...d}}),delete:()=>change(x=>{delete x[id]})}),
 add:d=>change(x=>{x[newId()]=d}),
 onSnapshot:(f,err)=>{ready.then(()=>{subs.add(f);f(snap())},e=>err?.(e));return()=>subs.delete(f)}};
const assets={upload:blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok({id:r.result});r.onerror=no;r.readAsDataURL(blob)})};
self.claude={use:async n=>n=='db'?{collection:()=>col}:n=='assets'?assets:null};

const KEYS=['liste','quellen','stand','gesehen'];
return{get,set,ready,list:()=>docs,watch:f=>{subs.add(f);if(docs)f(snap())},
 backup:async()=>{const o={app:'medien',version:1};for(const k of KEYS)o[k]=await get(k);o.liste||={};return JSON.stringify(o)},
 restore:async t=>{const o=JSON.parse(t);if(o?.app!='medien'||!o.liste||typeof o.liste!='object'||!Array.isArray(o.quellen||[]))throw Error('Keine Medien-Sicherung');for(const k of KEYS)if(o[k]!=null)await set(k,o[k])}}
})();
