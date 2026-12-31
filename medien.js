/* Start, Schauen (YouTube) und Hören (Podcasts). Die Merkliste steckt in liste.js. */
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const https=u=>{try{const x=new URL(u);return x.protocol=='https:'?x.href:x.protocol=='http:'?'https:'+x.href.slice(5):''}catch{return''}};
const say=(t,u)=>self.say?self.say(t,u):0;
let quellen=[],stand={},gesehen={},tab='start';
const put={quellen:()=>Store.set('quellen',quellen),stand:()=>Store.set('stand',stand),gesehen:()=>Store.set('gesehen',gesehen)};
const min=s=>{s=Math.max(0,Math.round(s||0));const h=s/3600|0,m=(s%3600)/60|0;return h?`${h} Std. ${m} Min.`:`${m||1} Min.`};
const uhr=s=>{s=Math.max(0,Math.floor(s||0));return(s>=3600?(s/3600|0)+':'+String((s%3600)/60|0).padStart(2,'0'):(s/60|0))+':'+String(s%60).padStart(2,'0')};
const tag=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('de-DE',{day:'numeric',month:'short',year:x.getFullYear()==new Date().getFullYear()?undefined:'numeric'})};

/* ---------- Netz ---------- */
/* Apples Podcast-Verzeichnis: frei, ohne Schlüssel, per Script-Antwort (JSONP). */
let jn=0;const apple=(path,p)=>new Promise((ok,no)=>{const cb='medienCb'+(++jn),s=document.createElement('script'),end=()=>{clearTimeout(t);delete self[cb];s.remove()},t=setTimeout(()=>{end();no(Error('Zeit'))},12000);
 self[cb]=d=>{end();ok(d.results||[])};s.onerror=()=>{end();no(Error('Netz'))};s.src=`https://itunes.apple.com/${path}?${new URLSearchParams({...p,callback:cb})}`;document.head.append(s)});
const podcast=async id=>{const r=await apple('lookup',{id,country:'DE',media:'podcast',entity:'podcastEpisode',limit:40});const k=r.find(x=>x.kind=='podcast'||x.wrapperType=='collection')||r[0];if(!k)throw Error('leer');
 return{titel:k.collectionName||k.trackName,von:k.artistName||'',bild:https(k.artworkUrl600||k.artworkUrl100),
  folgen:r.filter(x=>x.wrapperType=='podcastEpisode'&&https(x.episodeUrl)).map(x=>({id:String(x.trackId),titel:x.trackName,am:x.releaseDate,dauer:(x.trackTimeMillis||0)/1000,url:https(x.episodeUrl),text:(x.shortDescription||x.description||'').slice(0,400)}))}};
const ytTitel=async id=>{const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id));if(!r.ok)throw Error(r.status);const d=await r.json();return{t:d.title,k:d.author_name}};

/* ---------- YouTube-Player ---------- */
let yt=null,ytReady=null,laden=null,laufend=null;
const player=()=>ytReady||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytReady=null;s.remove();no(Error('Netz'))};
 self.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('ytBox',{width:'100%',height:'100%',host:'https://www.youtube-nocookie.com',playerVars:{playsinline:1,rel:0,origin:location.origin},events:{onReady:()=>ok(yt),onStateChange:e=>{
   if(laden&&(e.data==5||e.data==1||e.data==-1)){const l=yt.getPlaylist();if(l?.length){const f=laden;laden=null;f(l)}}
   if(e.data==0&&laufend){fertig(laufend,true)}
   if(e.data==1&&laufend&&audio)audio.pause()},
  onError:e=>{if(laden){const f=laden;laden=null;f(null)}else if(laufend)$('ytMsg').textContent=[101,150].includes(e.data)?'Dieses Video darf nur bei YouTube selbst laufen.':'Das Video lässt sich hier nicht abspielen.'}}})};document.head.append(s)});
let kette=Promise.resolve();
const playlist=id=>kette=kette.catch(()=>{}).then(async()=>{const p=await player();return new Promise((ok,no)=>{const t=setTimeout(()=>{laden=null;no(Error('Zeit'))},15000);laden=l=>{clearTimeout(t);l?ok(l):no(Error('leer'))};p.cuePlaylist({listType:'playlist',list:id})})});
async function titel(q){for(const v of q.videos.filter(v=>!v.titel).slice(0,60)){try{const d=await ytTitel(v.id);v.titel=d.t;v.kanal=d.k}catch{return}if(!(q.videos.indexOf(v)%5))schauen()}put.quellen();schauen();start()}

/* ---------- Hinzufügen: ein Feld für alles ---------- */
const neu=(q)=>{if(quellen.some(x=>x.art==q.art&&x.ref==q.ref)){say('Ist schon drin');return false}quellen.unshift({id:q.art+q.ref,...q});put.quellen();return true};
async function add(roh){const t=roh.trim();if(!t)return;let u=null;try{u=new URL(/^[\w-]+(\.[\w-]+)+\//.test(t)?'https://'+t:t)}catch{}
 if(!u||!/^https?:$/.test(u.protocol))return suche(t);
 const h=u.hostname.replace(/^(www|m|music)\./,''),list=u.searchParams.get('list'),vid=h=='youtu.be'?u.pathname.slice(1,12):u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1];
 if(h=='youtube.com'||h=='youtu.be'){
  if(list&&/^[\w-]+$/.test(list)){if(['WL','LL'].includes(list))return say('„Später ansehen“ und „Mag ich“ gibt YouTube nicht frei. Leg dafür eine nicht gelistete Playlist an.');
   gehe('schauen');busy('Playlist wird geladen …');try{const ids=await playlist(list);const q={art:'yt',ref:list,titel:'Playlist',videos:ids.map(id=>({id}))};if(neu(q)){schauen();say(`${ids.length} Videos geladen`);titel(quellen[0])}}catch{say('Playlist nicht erreichbar. Sie muss öffentlich oder nicht gelistet sein.')}busy('');return}
  if(/^[\w-]{11}$/.test(vid||'')){let q=quellen.find(x=>x.ref=='einzeln');if(!q){neu({art:'yt',ref:'einzeln',titel:'Einzelne Videos',videos:[]});q=quellen[0]}if(q.videos.some(v=>v.id==vid))return say('Ist schon drin');q.videos.unshift({id:vid});put.quellen();gehe('schauen');schauen();titel(q);return say('Video hinzugefügt')}
  return say('Das ist weder eine Playlist noch ein Video.')}
 const ap=h=='podcasts.apple.com'&&u.pathname.match(/id(\d+)/)?.[1];if(ap)return addPod(ap);
 const sp=h=='open.spotify.com'&&u.pathname.match(/\/(show|episode|playlist|album|track)\/(\w+)/);
 if(sp){if(neu({art:'sp',ref:sp[1]+'/'+sp[2],titel:{show:'Podcast',episode:'Folge',playlist:'Playlist',album:'Album',track:'Titel'}[sp[1]]+' bei Spotify'})){gehe('hoeren');hoeren();say('Von Spotify hinzugefügt')}return}
 if(neu({art:'link',ref:u.href,titel:h})){gehe('start');start();say('Als Direktstart gespeichert')}}
async function addPod(id){gehe('hoeren');busy('Podcast wird geladen …');try{const d=await podcast(id);if(neu({art:'pod',ref:String(id),...d,stand:Date.now()})){hoeren();start();say(`${d.titel} hinzugefügt`)}}catch{say('Podcast nicht gefunden oder gerade keine Verbindung.')}busy('')}
async function suche(t){busy('Suche Podcasts …');try{const r=await apple('search',{term:t,country:'DE',media:'podcast',entity:'podcast',limit:12});$('sErg').innerHTML=r.length?r.map(x=>`<button class="fund" data-pod="${esc(x.collectionId)}"><img src="${esc(https(x.artworkUrl100))}" alt=""><span><b>${esc(x.collectionName)}</b><small>${esc(x.artistName)}</small></span></button>`).join(''):'<p>Kein Podcast gefunden.</p>';$('such').showModal()}catch{say('Suche gerade nicht erreichbar.')}busy('')}
const busy=t=>{$('busy').textContent=t;$('busy').hidden=!t};
$('addF').onsubmit=e=>{e.preventDefault();const v=$('addI').value;$('addI').value='';$('addI').blur();add(v)};
$('sErg').onclick=e=>{const b=e.target.closest('[data-pod]');if(b){$('such').close();addPod(b.dataset.pod)}};$('sX').onclick=()=>$('such').close();

/* ---------- Schauen ---------- */
const thumb=id=>`https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg`;
const vCard=(q,v,i)=>`<button class="vid ${gesehen[v.id]?'weg':''}" data-v="${esc(v.id)}" data-q="${esc(q.id)}"><span class="th"><img src="${thumb(v.id)}" alt="" loading="lazy">${gesehen[v.id]?'<em>Gesehen</em>':''}</span><b>${esc(v.titel||'Video '+(i+1))}</b>${v.kanal?`<small>${esc(v.kanal)}</small>`:''}</button>`;
let nurOffen=true;
function schauen(){const l=quellen.filter(q=>q.art=='yt');$('yLeer').hidden=!!l.length;$('yBar').hidden=!l.length;$('yOffen').setAttribute('aria-pressed',nurOffen);
 $('yList').innerHTML=l.map(q=>{const o=q.videos.filter(v=>!gesehen[v.id]),z=nurOffen?o:q.videos;return `<div class="block"><div class="kopf"><h2>${esc(q.titel)}</h2><span>${o.length} offen</span><button class="btn" data-m="${esc(q.id)}">Mehr</button></div><div class="vids">${z.slice(0,q.auf?999:8).map(v=>vCard(q,v,q.videos.indexOf(v))).join('')||'<p>Alles gesehen.</p>'}</div>${!q.auf&&z.length>8?`<button class="btn" data-auf="${esc(q.id)}">Alle ${z.length} zeigen</button>`:''}</div>`}).join('')}
const fertig=(id,j)=>{if(j)gesehen[id]=Date.now();else delete gesehen[id];put.gesehen();schauen();start();if(laufend==id)$('ytDone').textContent=j?'Doch noch offen':'Als gesehen abhaken'};
async function spiele(id,qid){const q=quellen.find(x=>x.id==qid),v=q?.videos.find(x=>x.id==id);gehe('schauen');$('ytWrap').hidden=false;$('ytT').textContent=v?.titel||'Video';$('ytMsg').textContent='';$('ytO').href=`https://www.youtube.com/watch?v=${id}`+(q&&q.ref!='einzeln'?`&list=${q.ref}`:'');laufend=id;$('ytDone').textContent=gesehen[id]?'Doch noch offen':'Als gesehen abhaken';scrollTo(0,0);
 try{const p=await player();if(laufend==id)p.loadVideoById(id)}catch{$('ytMsg').textContent='YouTube ist gerade nicht erreichbar.'}}
$('ytDone').onclick=()=>fertig(laufend,!gesehen[laufend]);$('ytX').onclick=()=>{yt?.stopVideo?.();laufend=null;$('ytWrap').hidden=true};
$('yOffen').onclick=()=>{nurOffen=!nurOffen;schauen()};
$('yZufall').onclick=()=>{const o=quellen.filter(q=>q.art=='yt').flatMap(q=>q.videos.filter(v=>!gesehen[v.id]).map(v=>[v.id,q.id]));o.length?spiele(...o[Math.random()*o.length|0]):say('Alles gesehen.')};

/* ---------- Hören ---------- */
const audio=$('ton');let folge=null;
const finde=id=>{for(const q of quellen)if(q.art=='pod'){const f=q.folgen.find(f=>f.id==id);if(f)return{...f,pod:q.titel,bild:q.bild}}return stand[id]?.f};
const fZeile=(f)=>{const s=stand[f.id];return `<button class="fol ${s?.fertig?'weg':''}" data-f="${esc(f.id)}"><b>${esc(f.titel)}</b><small>${esc([tag(f.am),s?.fertig?'Gehört':s?.t>5?`noch ${min((s.d||f.dauer)-s.t)}`:f.dauer?min(f.dauer):''].filter(Boolean).join(' · '))}</small></button>`};
function hoeren(){const l=quellen.filter(q=>q.art=='pod'||q.art=='sp');$('pLeer').hidden=!!l.length;
 $('pList').innerHTML=l.map(q=>q.art=='sp'?`<div class="block"><div class="kopf"><h2>${esc(q.titel)}</h2><button class="btn" data-m="${esc(q.id)}">Mehr</button></div><iframe class="spot" title="Spotify" loading="lazy" allow="encrypted-media; clipboard-write; fullscreen" src="https://open.spotify.com/embed/${esc(q.ref)}"></iframe><a class="btn" href="https://open.spotify.com/${esc(q.ref)}" target="_blank" rel="noopener">In Spotify öffnen</a></div>`
 :`<div class="block"><div class="kopf pod">${q.bild?`<img src="${esc(q.bild)}" alt="">`:''}<h2>${esc(q.titel)}</h2><button class="btn" data-m="${esc(q.id)}">Mehr</button></div>${q.folgen.slice(0,q.auf?99:4).map(fZeile).join('')||'<p>Keine Folgen gefunden.</p>'}${!q.auf&&q.folgen.length>4?`<button class="btn" data-auf="${esc(q.id)}" style="margin-top:12px">Alle ${q.folgen.length} zeigen</button>`:''}</div>`).join('')}
function lade(id,los){const f=finde(id);if(!f?.url)return;if(folge?.id!=id){merke();folge=f;audio.src=f.url;const s=stand[id];audio.playbackRate=stand._tempo||1;if(s?.t&&!s.fertig)audio.addEventListener('loadedmetadata',()=>{if(folge?.id==id)audio.currentTime=s.t},{once:true})}
 $('mini').hidden=false;document.body.classList.add('mit');$('mT').textContent=f.titel;$('mP').textContent=f.pod||'';$('mB').src=f.bild||'icons/180.png';
 if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:f.titel,artist:f.pod||'',artwork:f.bild?[{src:f.bild,sizes:'600x600'}]:[]});for(const [a,d] of [['seekbackward',-15],['seekforward',30]])try{navigator.mediaSession.setActionHandler(a,()=>audio.currentTime+=d)}catch{}}
 if(los){yt?.pauseVideo?.();audio.play().catch(()=>say('Die Folge lässt sich gerade nicht abspielen.'))}}
let zuletzt=0;function merke(f){if(!folge||!audio.currentTime)return;const d=audio.duration||folge.dauer;stand[folge.id]={t:audio.currentTime,d,am:Date.now(),fertig:!!f||(d&&audio.currentTime>d-20)||undefined,f:folge};put.stand()}
audio.ontimeupdate=()=>{const d=audio.duration||0;$('mL').value=d?audio.currentTime/d*1000:0;$('mZ').textContent=`${uhr(audio.currentTime)} / ${uhr(d)}`;if(Date.now()-zuletzt>5000){zuletzt=Date.now();merke()}};
audio.onplay=audio.onpause=()=>{const p=audio.paused;$('mS').textContent=p?'Abspielen':'Pause';if(p){merke();hoeren();start()}};
audio.onended=()=>{merke(true);hoeren();start()};audio.onerror=()=>folge&&say('Die Folge lässt sich gerade nicht laden.');
$('mS').onclick=()=>audio.paused?audio.play().catch(()=>say('Abspielen hat nicht geklappt.')):audio.pause();$('mR').onclick=()=>audio.currentTime-=15;$('mV').onclick=()=>audio.currentTime+=30;
$('mL').oninput=e=>{if(audio.duration)audio.currentTime=e.target.value/1000*audio.duration};
const TEMPO=[1,1.2,1.5,1.8,2],tempo=()=>$('mG').textContent=String(stand._tempo||1).replace('.',',')+'×';
$('mG').onclick=()=>{stand._tempo=TEMPO[(TEMPO.indexOf(stand._tempo||1)+1)%TEMPO.length];audio.playbackRate=stand._tempo;tempo();put.stand()};
$('mX').onclick=()=>{audio.pause();merke();folge=null;audio.removeAttribute('src');$('mini').hidden=true;document.body.classList.remove('mit')};

/* ---------- Start ---------- */
function start(){
 const w=Object.entries(stand).filter(([k,s])=>k!='_tempo'&&!s.fertig&&s.t>5&&s.f).sort((a,b)=>b[1].am-a[1].am)[0]?.[1];
 const n=quellen.filter(q=>q.art=='pod').flatMap(q=>q.folgen.slice(0,1).filter(f=>!stand[f.id]).map(f=>({...f,pod:q.titel,bild:q.bild}))).sort((a,b)=>String(b.am).localeCompare(String(a.am)));
 const h=w?{...w.f,k:'Weiterhören',z:`Noch ${min(w.d-w.t)}`}:n[0]?{...n[0],k:'Neue Folge',z:tag(n[0].am)}:null;
 $('sHeld').hidden=!h;if(h)$('sHeld').innerHTML=`<span><em>${h.k}</em><b>${esc(h.titel)}</b><small>${esc([h.pod,h.z].filter(Boolean).join(' · '))}</small><u>Abspielen</u></span>${h.bild?`<img src="${esc(h.bild)}" alt="">`:''}`,$('sHeld').dataset.f=h.id;
 const v=quellen.filter(q=>q.art=='yt').flatMap(q=>q.videos.filter(v=>!gesehen[v.id]).slice(0,6).map(v=>vCard(q,v,q.videos.indexOf(v))));$('sV').hidden=!v.length;$('sVl').innerHTML=v.slice(0,12).join('');
 const d=quellen.filter(q=>q.art=='link');$('sD').hidden=!d.length;$('sDl').innerHTML=d.map(q=>`<span class="dir"><a class="btn" href="${esc(q.ref)}" target="_blank" rel="noopener">${esc(q.titel)}</a><button class="btn" data-m="${esc(q.id)}" aria-label="${esc(q.titel)} bearbeiten">Mehr</button></span>`).join('');
 $('sLeer').hidden=!!quellen.length;merkliste()}
const weiter=(id,d)=>{const s=self.titelStelle(d),l=self.titelLink(d),serie=s.einheit=='Folge',ende=s.von&&s.jetzt>=s.von;return `<div class="wei"><button data-l="${esc(id)}" aria-label="${esc(d.titel)} öffnen"><img src="${self.coverVon({...d,id})}" alt=""></button><div><b>${esc(d.titel)}</b><small>${esc(self.titelWo(d))}</small>${s.von&&s.jetzt?`<span class="bal"><i style="width:${Math.min(100,s.jetzt/s.von*100).toFixed(0)}%"></i></span>`:''}<div class="akt">${l?`<a class="btn main" href="${esc(l)}" target="_blank" rel="noopener">Starten</a>`:''}${ende?`<button class="btn" data-fin="${esc(id)}">Fertig</button>`:serie?`<button class="btn" data-plus="${esc(id)}">+1 Folge</button>`:`<button class="btn" data-l="${esc(id)}">${s.einheit} ändern</button>`}</div></div></div>`};
function merkliste(){const alle=Object.entries(Store.list()||{}),dran=alle.filter(([,d])=>d.laeuft&&!d.gesehen).sort((a,b)=>b[1].laeuft-a[1].laeuft);
 for(const [k,b] of [['sW',false],['sB',true]]){const w=dran.filter(([,d])=>(self.titelArt(d)=='Buch')==b);$(k).hidden=!w.length;$(k+'l').innerHTML=w.map(x=>weiter(...x)).join('')}
 $('sImp').hidden=!!alle.length;
 const o=alle.filter(([,d])=>!d.gesehen&&!d.laeuft).sort((a,b)=>(a[1].pos||0)-(b[1].pos||0));const t=new Date(),s=o.length?(t.getFullYear()*372+t.getMonth()*31+t.getDate())*7%o.length:0;const z=[...o.slice(s),...o.slice(0,s)].slice(0,10);
 $('sM').hidden=!z.length;$('sMl').innerHTML=z.map(([id,d])=>`<button class="cov" data-l="${esc(id)}"><img src="${self.coverVon({...d,id})}" alt=""><b>${esc(d.titel)}</b></button>`).join('')}

/* ---------- Mehr-Menü, Sicherung, Navigation ---------- */
let menu=null;function mehr(id){menu=quellen.find(q=>q.id==id);if(!menu)return;$('qN').value=menu.titel;$('qR').hidden=!(menu.art=='pod'||menu.art=='yt'&&menu.ref!='einzeln');$('quelle').showModal()}
$('qF').onsubmit=e=>{e.preventDefault();if($('qN').value.trim())menu.titel=$('qN').value.trim();put.quellen();$('quelle').close();alles()};
$('qR').onclick=async()=>{const q=menu;$('quelle').close();busy('Wird aktualisiert …');say(await frisch(q)?'Aktualisiert':'Gerade nicht erreichbar.');busy('');alles()};
$('qW').onclick=()=>{const q=menu,i=quellen.indexOf(q);quellen.splice(i,1);put.quellen();$('quelle').close();alles();say(`${q.titel} entfernt`,()=>{quellen.splice(i,0,q);put.quellen();alles()})};$('qX').onclick=()=>$('quelle').close();
async function frisch(q){try{if(q.art=='pod'){const {titel:_,...d}=await podcast(q.ref);if(!d.folgen.length)return false;Object.assign(q,d)}else{const ids=await playlist(q.ref),alt=new Map(q.videos.map(v=>[v.id,v]));q.videos=ids.map(id=>alt.get(id)||{id});titel(q)}q.stand=Date.now();put.quellen();return true}catch{return false}}
const alles=()=>{start();schauen();hoeren();tempo()};
function gehe(t){tab=t;for(const s of ['start','schauen','hoeren','liste'])$('t-'+s).hidden=s!=t;document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==t));$('addF').hidden=t=='liste';scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.t)gehe(d.t);else if(d.v)spiele(d.v,d.q);else if(d.f&&(b.classList.contains('fol')||b.id=='sHeld'))lade(d.f,true);else if(d.m)mehr(d.m);
 else if(d.auf){const q=quellen.find(x=>x.id==d.auf);q.auf=1;schauen();hoeren()}else if(d.l)self.oeffneTitel(d.l);
 else if(d.plus){const f=Store.list()[d.plus];self.speichereTitel(d.plus,{stelle:(f.stelle||0)+1,laeuft:Date.now()})}
 else if(d.fin){const f=Store.list()[d.fin];self.speichereTitel(d.fin,{gesehen:true})?.then(ok=>ok&&say(`${f.titel} geschafft`,()=>self.speichereTitel(d.fin,{gesehen:false,laeuft:f.laeuft})))}});
$('impo').onclick=$('sich').onclick=()=>{$('bT').value='';$('backup').showModal()};$('bX').onclick=()=>$('backup').close();
$('bK').onclick=async()=>{const t=await Store.backup();$('bT').value=t;try{await navigator.clipboard.writeText(t);say('Sicherung kopiert')}catch{$('bT').select();say('Text markiert, jetzt kopieren')}};
$('bR').onclick=async()=>{try{await Store.restore($('bT').value.trim());location.reload()}catch{say('Das ist keine Medien-Sicherung.')}};
addEventListener('visibilitychange',()=>document.hidden&&merke());addEventListener('pagehide',()=>merke());

(async()=>{[quellen,stand,gesehen]=[await Store.get('quellen')||[],await Store.get('stand')||{},await Store.get('gesehen')||{}];await Store.ready.catch(()=>{});alles();gehe('start');Store.watch(merkliste);
 for(const q of quellen.filter(q=>q.art=='pod'&&Date.now()-(q.stand||0)>36e5*3))if(await frisch(q))alles()})();
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
