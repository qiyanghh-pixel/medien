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
let yt=null,laufend=null,musik=null,api=null,haupt=null;
const ytApi=()=>api||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{api=null;s.remove();no(Error('Netz'))};self.onYouTubeIframeAPIReady=ok;document.head.append(s)});
const baue=(el,ev)=>ytApi().then(()=>new Promise(ok=>{const p=new YT.Player(el,{width:'100%',height:'100%',host:'https://www.youtube-nocookie.com',playerVars:{playsinline:1,rel:0,origin:location.origin},events:{...ev,onReady:()=>ok(p)}})}));
const player=()=>haupt||=baue('ytBox',{onStateChange:e=>{if(e.data==0&&laufend)musik?musik.q.podcast?merkeYt(true):(hoerFertig(laufend,true),lied(1)):fertig(laufend,true);if(e.data==1){fehler=0;podZu();yt?.setPlaybackRate?.(musik?.q.podcast?stand._tempo||1:1)}if(e.data==2)merkeYt();if(musik&&[1,2,3].includes(e.data))$('uS').textContent=e.data==2?'Abspielen':'Pause'},
 onError:e=>{if(!laufend)return;const t=[101,150].includes(e.data)?'läuft nur bei YouTube selbst':'lässt sich hier nicht abspielen';if(musik){say(`${titelVon(laufend)} ${t}`);if(!musik.q.podcast&&++fehler<4)lied(1)}else $('ytMsg').textContent=`Das Video ${t}.`}}).then(p=>yt=p,e=>{haupt=null;throw e});
let fehler=0,kette=Promise.resolve();
/* Zum Auslesen kurz ein eigener, unsichtbarer Player je Playlist. Er spielt nichts, stört laufende Musik nicht und wird danach entfernt. */
const playlist=id=>kette=kette.catch(()=>{}).then(()=>ytApi()).then(()=>new Promise((ok,no)=>{const box=document.createElement('div'),el=document.createElement('div');box.append(el);$('ytHilf').append(box);let p,cue=false;
 const ende=(f,x)=>{clearTimeout(t);clearInterval(u);try{p.destroy()}catch{}box.remove();f(x)},t=setTimeout(()=>ende(no,Error('Zeit')),20000),u=setInterval(()=>{const l=cue&&p.getPlaylist?.();if(l?.length)ende(ok,[...l])},300);
 p=new YT.Player(el,{width:200,height:200,host:'https://www.youtube-nocookie.com',playerVars:{playsinline:1,origin:location.origin},events:{onReady:()=>{p.cuePlaylist({listType:'playlist',list:id});cue=true},onError:()=>ende(no,Error('leer'))}})}));
const listenName=async id=>{try{const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/playlist?list='+id));return r.ok?(await r.json()).title:''}catch{return''}};
const ytNeu=()=>{schauen();musikListe();hoeren();start();heuteBau()};
async function titel(q){const l=q.videos.filter(v=>!v.titel);let i=0,weg=0;const f=async()=>{while(i<l.length&&weg<9){const v=l[i++];try{const d=await ytTitel(v.id);v.titel=d.t;v.kanal=(d.k||'').replace(/ - Topic$/,'')}catch{weg++}if(!(i%16))ytNeu()}};await Promise.all([f(),f(),f(),f()]);put.quellen();ytNeu();if(musik)dock()}

/* Wohin eine YouTube-Quelle gehört: Schauen, Musik oder Podcasts. Unter „Hören“ zählt immer der gerade offene Bereich. */
let unter='pod';const ORT={sch:'Schauen',mus:'Musik',pod:'Podcasts'},FEST={sch:['einzeln','Einzelne Videos'],mus:['lieder','Einzelne Lieder'],pod:['folgen','Einzelne Folgen']},fest=q=>!!q.tag||q.ref=='spaeter'||Object.values(FEST).some(f=>f[0]==q.ref);
/* tagQ: die Listen aus „Für dich heute“. Sie spielen wie Playlists, gehören aber nicht zu den eigenen. */
const tagQ=[],qVon=id=>quellen.find(q=>q.id==id)||tagQ.find(q=>q.id==id);
/* „Später hören“: eine eigene Liste unter Musik, immer vorhanden und immer vorn. Gehörte Lieder bleiben darin, zählen aber nicht mehr als offen. */
const istSp=q=>q?.ref=='spaeter',spQ=()=>{let q=quellen.find(istSp);if(!q)quellen.push(q={id:'ytspaeter',art:'yt',ref:'spaeter',titel:'Später hören',musik:true,podcast:false,videos:[]});return q};
const offenSp=()=>spQ().videos.filter(v=>!v.gehoert),reihe=q=>istSp(q)&&offenSp().length?offenSp():q.videos,musikQ=()=>{const s=spQ(),l=quellen.filter(q=>q.musik&&q!=s);return l.length||s.videos.length?[s,...l]:[]};
function hoerFertig(id,j){const v=spQ().videos.find(v=>v.id==id);if(!v||!!v.gehoert==j)return false;if(j)v.gehoert=Date.now();else delete v.gehoert;put.quellen();musikListe();start();kino();return true}
const schau=q=>q.art=='yt'&&!q.musik&&!q.podcast,ort=q=>q.musik?'mus':q.podcast?'pod':'sch',setOrt=(q,o)=>{if(musik?.q==q)musZu();q.musik=o=='mus';q.podcast=o=='pod';put.quellen()};
const zeigeOrt=o=>{if(o=='sch')gehe('schauen');else{gehe('hoeren');bereich(o)}};
/* YouTube-Podcasts sehen für die Liste aus wie andere Podcasts */
const folgen=q=>q.art=='pod'?q.folgen:q.videos.map((v,i)=>({id:'yt:'+v.id,titel:v.titel||'Folge '+(i+1),dauer:stand['yt:'+v.id]?.d||0})),bildVon=q=>q.bild||(q.videos?.[0]?thumb(q.videos[0].id):''),istPod=q=>q.art=='pod'||!!q.podcast;

/* ---------- Hinzufügen: ein Feld für alles ---------- */
const neu=(q)=>{if(quellen.some(x=>x.art==q.art&&x.ref==q.ref)){say('Ist schon drin');return false}quellen.unshift({id:q.art+q.ref,...q});put.quellen();return true};
async function add(roh){const t=roh.trim();if(!t)return;let u=null;try{u=new URL(/^[\w-]+(\.[\w-]+)+\//.test(t)?'https://'+t:t)}catch{}
 if(!u||!/^https?:$/.test(u.protocol))return tab=='hoeren'&&unter=='mus'?say(beiSp()?'Füg hier den Link eines Liedes ein.':'Füg hier den Link einer Playlist oder eines Liedes ein.'):suche(t);
 const wo=tab=='hoeren'?unter:u.pathname.startsWith('/podcast/')?'pod':u.hostname=='music.youtube.com'?'mus':'sch',WAS={sch:'Videos',mus:'Lieder',pod:'Folgen'}[wo],h=u.hostname.replace(/^(www|m|music)\./,''),list=u.searchParams.get('list')||u.pathname.match(/^\/podcast\/(?:MPSP)?([\w-]+)/)?.[1],vid=h=='youtu.be'?u.pathname.slice(1,12):u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1];
 if(h=='youtube.com'||h=='youtu.be'){
  if(list&&/^[\w-]+$/.test(list)){if(['WL','LL'].includes(list))return say('„Später ansehen“ und „Mag ich“ gibt YouTube nicht frei. Leg dafür eine nicht gelistete Playlist an.');
   zeigeOrt(wo);const da=quellen.find(q=>q.art=='yt'&&q.ref==list);if(da){if(ort(da)==wo)return say('Ist schon drin');setOrt(da,wo);alles();return say(`Steht jetzt bei ${ORT[wo]}`)}
   busy('Playlist wird geladen …');try{const [ids,name]=await Promise.all([playlist(list),listenName(list)]);if(neu({art:'yt',ref:list,titel:name||'Playlist',musik:wo=='mus',podcast:wo=='pod',stand:Date.now(),videos:ids.map(id=>({id}))})){offenM=offenY=null;ytNeu();say(`${ids.length} ${WAS} geladen`);titel(quellen[0])}}catch{say('Playlist nicht erreichbar. Sie muss öffentlich oder nicht gelistet sein.')}busy('');return}
  if(/^[\w-]{11}$/.test(vid||'')){const [ref,name]=FEST[wo],inSp=wo=='mus'&&beiSp();let q=inSp?spQ():quellen.find(x=>x.ref==ref);if(!q){neu({art:'yt',ref,titel:name,musik:wo=='mus',podcast:wo=='pod',videos:[]});q=quellen[0]}if(q.videos.some(v=>v.id==vid))return say('Ist schon drin');q.videos.unshift({id:vid});put.quellen();zeigeOrt(wo);ytNeu();titel(q);return say(inSp?'Vorgemerkt':{sch:'Video',mus:'Lied',pod:'Folge'}[wo]+' hinzugefügt')}
  return say('Das ist weder eine Playlist noch ein Video.')}
 const ap=h=='podcasts.apple.com'&&u.pathname.match(/id(\d+)/)?.[1];if(ap)return addPod(ap);
 const sp=h=='open.spotify.com'&&u.pathname.match(/\/(show|episode|playlist|album|track)\/(\w+)/);
 if(sp){if(neu({art:'sp',ref:sp[1]+'/'+sp[2],musik:!['show','episode'].includes(sp[1]),titel:{show:'Podcast',episode:'Folge',playlist:'Playlist',album:'Album',track:'Titel'}[sp[1]]+' bei Spotify'})){gehe('hoeren');bereich(quellen[0].musik?'mus':'pod');hoeren();musikListe();say('Von Spotify hinzugefügt')}return}
 if(neu({art:'link',ref:u.href,titel:h})){gehe('start');start();say('Als Direktstart gespeichert')}}
async function addPod(id){gehe('hoeren');bereich('pod');busy('Podcast wird geladen …');try{const d=await podcast(id);if(neu({art:'pod',ref:String(id),...d,stand:Date.now()})){hoeren();start();say(`${d.titel} hinzugefügt`)}}catch{say('Podcast nicht gefunden oder gerade keine Verbindung.')}busy('')}
async function suche(t){busy('Suche Podcasts …');try{const r=await apple('search',{term:t,country:'DE',media:'podcast',entity:'podcast',limit:12});$('sErg').innerHTML=r.length?r.map(x=>`<button class="fund" data-pod="${esc(x.collectionId)}"><img src="${esc(https(x.artworkUrl100))}" alt=""><span><b>${esc(x.collectionName)}</b><small>${esc(x.artistName)}</small></span></button>`).join(''):'<p>Kein Podcast gefunden.</p>';$('such').showModal()}catch{say('Suche gerade nicht erreichbar.')}busy('')}
const busy=t=>{$('busy').textContent=t;$('busy').hidden=!t};
$('addF').onsubmit=e=>{e.preventDefault();const v=$('addI').value.trim();$('addI').value='';$('addI').blur();if(tab=='liste'&&v&&!/^https?:/i.test(v)){$('new').click();$('aT').value=v}else add(v)};
/* Leiste über der Tastatur halten */
const vv=self.visualViewport,heb=()=>{const an=document.activeElement==$('addI'),k=an&&vv?Math.max(0,innerHeight-vv.height-vv.offsetTop):0;$('dock').style.transform=k>40?`translateY(${-k}px)`:'';$('dock').classList.toggle('tipp',k>40)};
vv?.addEventListener('resize',heb);vv?.addEventListener('scroll',heb);$('addI').addEventListener('blur',()=>setTimeout(heb,60));
$('sErg').onclick=e=>{const b=e.target.closest('[data-pod]');if(b){$('such').close();addPod(b.dataset.pod)}};$('sX').onclick=()=>$('such').close();

/* ---------- Schauen ---------- */
const thumb=id=>`https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg`;
const vCard=(q,v,i)=>`<button class="vid ${gesehen[v.id]?'weg':''}" data-v="${esc(v.id)}" data-q="${esc(q.id)}"><span class="th"><img src="${thumb(v.id)}" alt="" loading="lazy">${gesehen[v.id]?'<em>Gesehen</em>':''}</span><b>${esc(v.titel||'Video '+(i+1))}</b>${v.kanal?`<small>${esc(v.kanal)}</small>`:''}</button>`;
let nurOffen=true;const auf=new Set();
/* Jede Playlist bleibt eine eigene Kachel. Antippen öffnet sie. */
let offenY=null,offenM=null;
const kachel=(q,z)=>`<div class="plw"><button class="pl" data-p="${esc(q.id)}"><span class="st"><span class="th">${q.videos[0]?`<img src="${thumb((q.videos.find(v=>q.musik||!gesehen[v.id])||q.videos[0]).id)}" alt="" loading="lazy">`:''}</span></span><b>${esc(q.titel)}</b><small>${z}</small></button><button class="pm" data-m="${esc(q.id)}" aria-label="${esc(q.titel)} bearbeiten oder löschen">⋯</button></div>`;
const kopf=(q,z,m)=>`<button class="btn zur" data-z="${m}">← Alle Playlists</button><div class="kopf"><h2>${esc(q.titel)}</h2><span>${z}</span><button class="btn" data-m="${esc(q.id)}">Mehr</button></div>`;
const mehrKnopf=(q,n,max)=>!auf.has(q.id)&&n>max?`<button class="btn" data-auf="${esc(q.id)}" style="margin-top:14px">Alle ${n} zeigen</button>`:'';
function schauen(){kino();const l=quellen.filter(q=>schau(q)),q=l.find(q=>q.id==offenY),o=q=>q.videos.filter(v=>!gesehen[v.id]);$('yLeer').hidden=!!l.length;$('yBar').hidden=!l.length;$('yOffen').hidden=!q;$('yOffen').setAttribute('aria-pressed',nurOffen);
 if(!q){$('yList').innerHTML=l.length?`<div class="block pls">${l.map(q=>kachel(q,`${o(q).length} von ${q.videos.length} offen`)).join('')}</div>`:'';return}
 const z=nurOffen?o(q):q.videos;$('yList').innerHTML=`<div class="block">${kopf(q,o(q).length+' offen','y')}<div class="vids">${z.slice(0,auf.has(q.id)?999:24).map(v=>vCard(q,v,q.videos.indexOf(v))).join('')||'<p>Alles gesehen.</p>'}</div>${mehrKnopf(q,z.length,24)}</div>`}
const fertig=(id,j)=>{if(j)gesehen[id]=Date.now();else delete gesehen[id];put.gesehen();schauen();start();heuteBau();};
/* Videoansicht: groß mit Balken und „Als Nächstes“, oder klein über der Liste */
let vq=null,gross=true,her=null;
const imKino=()=>document.body.classList.contains('kino'),ist=v=>musik?!!stand['yt:'+v.id]?.fertig:!!gesehen[v.id];
/* Was folgt: bei Musik die ganze Reihe, sonst nur, was noch offen ist */
const danach=()=>{if(musik&&!musik.q.podcast){const m=new Map(musik.q.videos.map(v=>[v.id,v]));return[...musik.r.slice(musik.i+1),...musik.r.slice(0,musik.i)].map(id=>m.get(id)).filter(v=>v&&!v.gehoert)}const q=musik?musik.q:qVon(vq);if(!q)return[];const i=q.videos.findIndex(v=>v.id==laufend);return[...q.videos.slice(i+1),...q.videos.slice(0,Math.max(0,i))].filter(v=>!ist(v))};
let kStand='';function kino(){if(!laufend)return;const q=musik?musik.q:qVon(vq),lieder=musik&&!q.podcast,i=q?lieder?musik.i:q.videos.findIndex(v=>v.id==laufend):-1,v=q?.videos.find(v=>v.id==laufend),t=v?.titel||(lieder?'Lied':musik?'Folge':'Video'),gr=imKino();
 $('yQ').textContent=gr?q?.titel||'Video':t;$('yPos').textContent=gr?i<0?'':`${i+1} von ${lieder?musik.r.length:q.videos.length}`:v?.kanal||q?.titel||'';$('ytT').textContent=t;$('yKan').textContent=v?.kanal||'';if(q)$('ytO').href=oeffnen(q,laufend);
 const sp=lieder&&istSp(q),vor=lieder&&q.tag,mi=lieder&&!sp&&!vor,gm=vor&&!!drin(laufend,'mus');$('yL').textContent=vor?gm?'Gemerkt':'Merken':mi?'Zufällig':musik?'Gehört':'Gesehen';$('yN').textContent=musik&&!lieder?'Nächste':'Nächstes';$('ytDone').classList.toggle('misch',!!mi);$('ytDone').classList.toggle('merk',!!vor);$('ytDone').setAttribute('aria-pressed',vor?gm:sp?!!v?.gehoert:mi?musik.mix:ist({id:laufend}));
 const l=danach(),h=l.slice(0,lieder?60:12).map(v=>`<button class="nx" data-${musik?'s':'v'}="${esc(v.id)}" data-q="${esc(q.id)}"><span class="th"><img src="${thumb(v.id)}" alt="" loading="lazy"></span><span><b>${esc(v.titel||t.split(' ')[0]+' '+(q.videos.indexOf(v)+1))}</b><small>${esc(v.kanal||'')}</small></span></button>`).join('');$('yNx').hidden=!l.length;if(h!=kStand)$('yNl').innerHTML=kStand=h;beschr()}
/* Beschreibung: nur mit eigenem YouTube-Schlüssel, geladen erst beim Aufklappen. Zeitangaben springen im Video, Links öffnen sich außen. */
let key='',bId=null;const texte=new Map();
async function yApi(pfad,k=key){const r=await fetch('https://www.googleapis.com/youtube/v3/'+pfad,{headers:{'X-Goog-Api-Key':k}}),d=await r.json().catch(()=>({}));
 if(!r.ok){const g=JSON.stringify(d.error||'');throw Error(/quota|rateLimit/i.test(g)?'Für heute ist das Kontingent aufgebraucht.':/API_KEY_INVALID|not valid|expired/i.test(g)?'Der Schlüssel stimmt nicht.':/SERVICE_DISABLED|has not been used|accessNotConfigured/i.test(g)?'Die YouTube Data API ist in deinem Projekt noch nicht aktiviert.':/SERVICE_BLOCKED/i.test(g)?'Der Schlüssel ist nicht für die YouTube Data API freigegeben.':/REFERRER|referer/i.test(g)?`Der Schlüssel ist nicht für ${location.origin}/* freigegeben.`:/playlistNotFound|notFound/i.test(g)?'Nicht gefunden.':'Google lehnt den Schlüssel ab.')}
 return d.items||[]}
const yBeschr=async(id,k)=>{const s=(await yApi(`videos?part=snippet&id=${encodeURIComponent(id)}&fields=items(snippet(description,publishedAt))`,k))[0]?.snippet;return{t:s?.description||'',am:s?.publishedAt}};
const sek=t=>t.split(':').reduce((a,b)=>a*60+ +b,0);
const reich=t=>t.split(/(https?:\/\/[^\s<>"]+|(?<![\d:])(?:\d{1,2}:)?\d{1,2}:\d{2}(?![\d:]))/).map((x,i)=>{if(i%2==0)return esc(x);if(!/^http/.test(x))return `<button class="zeit" data-ab="${sek(x)}">${x}</button>`;const e=x.match(/[.,;:!?)\]]+$/)?.[0]||'',u=x.slice(0,x.length-e.length);return `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/,''))}</a>${esc(e)}`}).join('');
async function beschr(neu){const id=laufend;if(!id||!imKino()||!$('yBe').open||!neu&&bId==id)return;bId=id;const b=$('yBt'),z=h=>{if(laufend==id)b.innerHTML=h};
 if(!key)return z('<p>Dafür braucht die App einmal einen kostenlosen Schlüssel von Google.</p><button class="btn" data-key="1">Einrichten</button>');
 if(!texte.has(id)){z('<p>Wird geladen …</p>');try{texte.set(id,await yBeschr(id))}catch(e){const netz=e instanceof TypeError;if(laufend==id)bId=null;return z(`<p>${esc(netz?'Gerade keine Verbindung zu YouTube.':e.message)}</p><button class="btn" data-${netz?'nochmal':'key'}="1">${netz?'Noch einmal':'Schlüssel ansehen'}</button>`)}}
 const d=texte.get(id);z((d.am?`<p class="fein">Veröffentlicht am ${new Date(d.am).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}</p>`:'')+(d.t.trim()?`<div class="txt">${reich(d.t.trim())}</div>`:'<p>Dieses Video hat keine Beschreibung.</p>'))}
try{$('yBe').open=localStorage.getItem('beschr')=='1'}catch{}
$('yBe').ontoggle=()=>{try{localStorage.setItem('beschr',$('yBe').open?'1':'0')}catch{}beschr()};
$('yBt').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.ab){yt?.seekTo?.(+d.ab,true);yt?.playVideo?.()}else if(d.key)keyAuf();else if(d.nochmal)beschr(true)};
const keyAuf=()=>{$('kE').value='';$('kE').placeholder=key?'Gespeichert, endet auf '+key.slice(-4):'Hier einfügen';$('kM').textContent='';$('kL').hidden=!key;$('kW').textContent=location.origin+'/*';$('key').showModal()};
$('schl').onclick=keyAuf;$('kX').onclick=()=>$('key').close();
$('kF').onsubmit=async e=>{e.preventDefault();const k=$('kE').value.trim();if(!k)return $('kM').textContent='Füg zuerst den Schlüssel ein.';if(!/^[\w-]{20,}$/.test(k))return $('kM').textContent='Das sieht nicht nach einem Schlüssel aus.';$('kM').textContent='Wird geprüft …';
 try{await yBeschr(laufend||'aircAruvnKk',k);key=k;await Store.set('schluessel',k);$('key').close();$('kE').value='';say('Schlüssel gespeichert');beschr(true);kanaeleNeu(true)}catch(x){$('kM').textContent=x instanceof TypeError?'Gerade keine Verbindung zu Google.':x.message}};
$('kL').onclick=async()=>{key='';texte.clear();await Store.set('schluessel','');$('key').close();say('Schlüssel entfernt');beschr(true);kNeu=[];heuteBau()};
async function spiele(id,qid){if(!imKino())her=[tab,scrollY];musZu();vq=qid;laufend=id;gross=true;$('ytMsg').textContent='';gehe('schauen');
 try{const p=await player();if(laufend==id)p.loadVideoById(id)}catch{$('ytMsg').textContent='YouTube ist gerade nicht erreichbar.'}}
const klappe=g=>{gross=g;if(g&&musik&&tab!='hoeren'){her=[tab,scrollY];zeigeOrt(ort(musik.q))}else zeig();if(g)scrollTo(0,0);else if(her?.[0]==tab)scrollTo(0,her[1])};
$('yMin').onclick=$('yAuf').onclick=()=>klappe(!imKino());$('yWei').onclick=()=>{if(musik&&!musik.q.podcast)return lied(1);const v=danach()[0];if(!v)return say(musik?'Hier ist alles gehört.':'Hier ist alles gesehen.');musik?musikAn(musik.q.id,v.id):spiele(v.id,vq)};
$('ytO').onclick=()=>yt?.pauseVideo?.();
const gehoert=()=>{const s=stand['yt:'+laufend];if(s?.fertig){delete s.fertig;delete s.hand;put.stand()}else{merkeYt(true);if(stand['yt:'+laufend])stand['yt:'+laufend].hand=true;put.stand()}hoeren();start();kino()};
$('ytDone').onclick=()=>musik?musik.q.podcast?gehoert():musik.q.tag?rein(laufend,'mus'):istSp(musik.q)?hoerFertig(laufend,!videoVon(laufend)?.gehoert):mischen():fertig(laufend,!gesehen[laufend]);$('ytX').onclick=()=>{const g=imKino(),h=her;musZu();yt?.stopVideo?.();laufend=null;her=null;zeig();if(g&&h){gehe(h[0]);scrollTo(0,h[1])}};
$('yOffen').onclick=()=>{nurOffen=!nurOffen;schauen()};
$('yZufall').onclick=()=>{const o=quellen.filter(q=>schau(q)&&(!offenY||q.id==offenY)).flatMap(q=>q.videos.filter(v=>!gesehen[v.id]).map(v=>[v.id,q.id]));o.length?spiele(...o[Math.random()*o.length|0]):say('Alles gesehen.')};

/* ---------- Musik (YouTube) ---------- */
/* Das Video bleibt sichtbar, solange Musik läuft, auch in den anderen Bereichen. Das verlangt YouTube von eingebetteten Playern. */
const zeig=()=>{const da=!!laufend&&(!!musik||tab=='schauen'),big=da&&gross&&tab==(musik?'hoeren':'schauen'),k=document.body.classList;$('ytWrap').hidden=!da;$('ytWrap').classList.toggle('mus',!!musik);$('ytWrap').classList.toggle('mini2',da&&!big);k.toggle('kino',big);$('yMin').setAttribute('aria-label',big?'Verkleinern':'Vergrößern');
 $('mmini').hidden=!musik||big&&!musik.q.podcast;k.toggle('mit',!$('mmini').hidden||!$('mini').hidden);kino()};
const videoVon=id=>{for(const q of [...quellen,...tagQ])if(q.art=='yt'){const v=q.videos.find(v=>v.id==id);if(v)return v}};
const titelVon=id=>videoVon(id)?.titel||'Das Lied';
const mische=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l};
const oeffnen=(q,id)=>fest(q)?`https://www.youtube.com/${id?'watch?v='+id:''}`:id?`https://www.youtube.com/watch?v=${id}&list=${q.ref}`:`https://www.youtube.com/playlist?list=${q.ref}`;
/* Podcasts von YouTube: Stelle merken wie bei allen anderen */
function merkeYt(aus){if(!musik?.q.podcast||!laufend)return;const da=yt?.getVideoData?.()?.video_id;if(da&&da!=laufend)return;const t=yt?.getCurrentTime?.()||0,d=yt?.getDuration?.()||0,k='yt:'+laufend;if(!aus&&t<3)return;
 stand[k]={t,d,am:Date.now(),fertig:!!aus||(d>60&&t>d-20)||stand[k]?.hand||undefined,hand:stand[k]?.hand,f:{id:k,titel:videoVon(laufend)?.titel||'Folge',pod:musik.q.titel,bild:thumb(laufend),dauer:d}};put.stand();if(aus||yt?.getPlayerState?.()!=1){hoeren();start();kino()}}
setInterval(()=>{if(musik?.q.podcast&&yt?.getPlayerState?.()==1)merkeYt()},5000);
function musikAn(qid,id,mix){merkeYt();const q=qVon(qid);if(!q?.videos.length)return;if(!imKino())her=[tab,scrollY];gross=true;$('ytMsg').textContent='';if(id&&musik?.q.id==q.id&&musik.r.includes(id)&&(mix===undefined||!!mix==musik.mix)){musik.i=musik.r.indexOf(id);laufend=id;zeigeOrt(ort(q));return spielLied()}let ids=reihe(q).map(v=>v.id);if(id&&!ids.includes(id))ids=[id,...ids];let r=mix?mische(ids):ids;if(mix&&id)r=[id,...r.filter(x=>x!=id)];podZu();fehler=0;musik={q,r,i:id?r.indexOf(id):0,mix:!!mix};laufend=r[musik.i];zeigeOrt(ort(q));spielLied()}
async function spielLied(){const id=musik.r[musik.i];laufend=id;zeig();dock();try{const p=await player();if(laufend==id&&musik){const s=musik.q.podcast&&stand['yt:'+id];p.loadVideoById({videoId:id,startSeconds:s&&!s.fertig?Math.max(0,s.t-3):0})}}catch{say('YouTube ist gerade nicht erreichbar.')}}
function lied(d){if(!musik)return;if(istSp(musik.q)){const g=new Set(offenSp().map(v=>v.id));musik.r=musik.r.filter(x=>x==laufend||g.has(x));musik.i=musik.r.indexOf(laufend);if(d>0&&musik.r.length==1&&!g.has(laufend))return say('Alles gehört')}if(d<0&&(yt?.getCurrentTime?.()||0)>4)return yt.seekTo(0,true);musik.i=(musik.i+d+musik.r.length)%musik.r.length;spielLied()}
function dock(){const id=laufend;$('uS').textContent=yt?.getPlayerState?.()==2?'Abspielen':'Pause';const P=musik.q.podcast;$('uR').textContent=P?'−15':'Zurück';$('uV').textContent=P?'+30':'Weiter';$('uZ').textContent=P?String(stand._tempo||1).replace('.',',')+'×':'Zufällig';$('uZ').setAttribute('aria-pressed',!P&&musik.mix);kino();document.querySelectorAll('.lied').forEach(b=>b.classList.toggle('an',b.dataset.s==id));if(mLied.length)mText()}
const musZu=()=>{if(!musik)return;merkeYt();yt?.stopVideo?.();musik=laufend=null;zeig();document.querySelectorAll('.lied.an').forEach(b=>b.classList.remove('an'))};
const spring=s=>yt?.seekTo?.(Math.max(0,(yt.getCurrentTime?.()||0)+s),true);$('uR').onclick=()=>musik?.q.podcast?spring(-15):lied(-1);$('uV').onclick=()=>musik?.q.podcast?spring(30):lied(1);$('uS').onclick=()=>yt?.getPlayerState?.()==1?yt.pauseVideo():yt?.playVideo?.();
const mischen=$('uZ').onclick=()=>{if(musik.q.podcast){$('mG').onclick();yt?.setPlaybackRate?.(stand._tempo);return dock()}musik.mix=!musik.mix;let ids=reihe(musik.q).map(v=>v.id);if(!ids.includes(laufend))ids=[laufend,...ids];musik.r=musik.mix?[laufend,...mische(ids.filter(x=>x!=laufend))]:ids;musik.i=musik.r.indexOf(laufend);dock()};
const spotify=q=>`<div class="block"><div class="kopf"><h2>${esc(q.titel)}</h2><button class="btn" data-m="${esc(q.id)}">Mehr</button></div><iframe class="spot" title="Spotify" loading="lazy" allow="encrypted-media; clipboard-write; fullscreen" src="https://open.spotify.com/embed/${esc(q.ref)}"></iframe><a class="btn" href="https://open.spotify.com/${esc(q.ref)}" target="_blank" rel="noopener">In Spotify öffnen</a></div>`;
const anzahl=q=>q.videos.length==1?'1 Lied':q.videos.length+' Lieder';
const LEER='<p class="spl">Noch nichts vorgemerkt. Tippe bei einem Vorschlag auf der Startseite auf <b>+</b> oder füg unten einen Link ein.</p>';
const liedZ=(q,v,i,haken)=>{const b=`<button class="lied ${musik&&laufend==v.id?'an':''}" data-s="${esc(v.id)}" data-q="${esc(q.id)}"><img src="${thumb(v.id)}" alt="" loading="lazy"><span><b>${esc(v.titel||'Lied '+(i+1))}</b><small>${esc([v.kanal,haken&&v.grund].filter(Boolean).join(' · '))}</small></span></button>`;return haken?`<div class="lz ${v.gehoert?'weg':''}">${b}<button class="plus" data-hoer="${esc(v.id)}" aria-pressed="${!!v.gehoert}" aria-label="${esc(v.titel||'Lied')} gehört">✓</button></div>`:b};
function spSeite(q){const o=offenSp(),g=q.videos.filter(v=>v.gehoert).sort((a,b)=>b.gehoert-a.gehoert);return `<div class="block"><button class="btn zur" data-z="m">← Alle Playlists</button><div class="kopf"><h2>${esc(q.titel)}</h2><span>${o.length} offen</span></div>${o.length?`<div class="row mk"><button class="btn main" data-an="${q.id}">Abspielen</button><button class="btn" data-mix="${q.id}">Zufällig</button></div>${o.map((v,i)=>liedZ(q,v,i,true)).join('')}`:g.length?'<p class="spl">Alles gehört.</p>':LEER}${g.length?`<h3 class="sph">Schon gehört</h3>${g.map((v,i)=>liedZ(q,v,i,true)).join('')}<button class="btn" data-raeum="1" style="margin-top:14px">Gehörte entfernen</button>`:''}</div>`}
const spKachel=q=>{const o=offenSp();return `<div class="plw sp"><button class="pl" data-p="${q.id}"><span class="st"><span class="th">${o[0]?`<img src="${thumb(o[0].id)}" alt="" loading="lazy">`:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.500-6 4.500z"/></svg>'}</span></span><b>${esc(q.titel)}</b><small>${o.length?o.length+' offen':q.videos.length?'Alles gehört':'Noch leer'}</small></button></div>`};
let mStand='';function musikListe(){const l=musikQ(),y=l.filter(q=>q.art=='yt'),q=y.find(q=>q.id==offenM);$('mLeer').hidden=!!l.length;
 const h=istSp(q)?spSeite(q):q?`<div class="block">${kopf(q,anzahl(q),'m')}<div class="row mk"><button class="btn main" data-an="${esc(q.id)}">Abspielen</button><button class="btn" data-mix="${esc(q.id)}">Zufällig</button><a class="btn" href="${esc(oeffnen(q))}" target="_blank" rel="noopener">YouTube</a></div>${q.videos.slice(0,auf.has(q.id)?999:40).map((v,i)=>liedZ(q,v,i)).join('')}${mehrKnopf(q,q.videos.length,40)}</div>`
  :(y.length?`<div class="block pls">${y.map(q=>istSp(q)?spKachel(q):kachel(q,anzahl(q))).join('')}</div>`:'')+l.filter(q=>q.art=='sp').map(spotify).join('');
 if(h!=mStand){mStand=h;$('mList').innerHTML=h}mCover();if(tab=='hoeren')platz()}
/* Lieder als Cover zum Wischen, wie in der Sammlung. Oben die Playlists, Tippen auf das mittlere Cover spielt. */
let mAnsicht='cover',mPl='',mAt=null,mLied=[],mReiter='';try{mAnsicht=localStorage.getItem('musikansicht')=='liste'?'liste':'cover'}catch{}
const mFluss=self.wischer({el:$('mFlow'),mitte:f=>{mAt=f.id;mText()},tipp:()=>mSpiel()}),yBild=(id,n)=>`https://i.ytimg.com/vi/${encodeURIComponent(id)}/${n}.jpg`;
function mText(){const f=mLied.find(x=>x.v.id==mAt);if(!f)return;$('mTi').textContent=f.v.titel||'Lied';$('mKa').textContent=f.v.kanal||'';const w=[musik&&laufend==f.v.id&&'Läuft gerade',istSp(f.q)?f.v.grund:!mAkt().id&&f.q.titel].filter(Boolean).join(' · ');$('mWo').textContent=w;$('mWo').hidden=!w}
/* Steht gerade „Später hören“ offen? Dann landen eingefügte Links dort. */
const mAkt=()=>{const y=musikQ().filter(q=>q.art=='yt'&&!istSp(q)&&q.videos.length),id=mPl=='ytspaeter'||y.some(q=>q.id==mPl)?mPl:y.length>1?'':y[0]?.id||'ytspaeter';return{y,id}};
const beiSp=()=>mAnsicht=='cover'?!!musikQ().length&&mAkt().id=='ytspaeter':offenM=='ytspaeter';
function mCover(){const da0=musikQ().some(q=>q.art=='yt'&&(q.videos.length||istSp(q))),an=da0&&mAnsicht=='cover';$('mWahl').hidden=!da0;$('mCov').hidden=!an;$('mList').hidden=an;document.querySelectorAll('[data-ma]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ma==mAnsicht));if(!an)return;
 const {y,id:akt}=mAkt(),n=offenSp().length,sp=akt=='ytspaeter',t=[['ytspaeter','Später hören'+(n?` (${n})`:'')],...(y.length>1?[['','Alles']]:[]),...y.map(q=>[q.id,q.titel])],h=t.map(([id,n])=>`<button data-mp="${esc(id)}" aria-pressed="${id==akt}">${esc(n)}</button>`).join('');if(mReiter!=h)$('mTabs').innerHTML=mReiter=h;
 const da=new Set(),vor=mLied.findIndex(x=>x.v.id==mAt);mLied=sp?offenSp().map(v=>({q:spQ(),v})):y.filter(q=>!akt||q.id==akt).flatMap(q=>q.videos.map(v=>({q,v}))).filter(x=>!da.has(x.v.id)&&da.add(x.v.id));
 $('mFlow').hidden=$('mCap').hidden=!mLied.length;$('mNix').hidden=!!mLied.length;if(!mLied.length)$('mNix').innerHTML=spQ().videos.length?'<p class="spl">Alles gehört. Die gehörten Lieder findest du in der Listenansicht.</p>':LEER;
 if(mLied.length&&!mLied.some(x=>x.v.id==mAt))mAt=mLied.some(x=>x.v.id==laufend)?laufend:mLied[sp&&vor>0?Math.min(vor,mLied.length-1):0].v.id;$('mZu').textContent=sp?'Gehört':'Zufällig';
 mFluss.zeige(mLied.map(({v})=>({id:v.id,titel:v.titel||'Lied',roh:thumb(v.id),schl:v.id,quellen:[{u:yBild(v.id,'hq720'),cors:true},{u:yBild(v.id,'hqdefault'),cors:true,hoehe:.75}]})),mAt);mText()}
const abhaken=id=>{if(hoerFertig(id,true))say('Als gehört abgehakt',()=>hoerFertig(id,false))};
const mSpiel=mix=>{const f=mLied.find(x=>x.v.id==mAt);if(f)musikAn(f.q.id,f.v.id,mix)};
$('mVo').onclick=()=>mFluss.schritt(-1);$('mNa').onclick=()=>mFluss.schritt(1);$('mAb').onclick=()=>mSpiel();$('mZu').onclick=()=>istSp(mLied[0]?.q)?abhaken(mAt):mSpiel(true);
$('mWahl').onclick=e=>{const a=e.target.closest('button')?.dataset.ma;if(!a)return;mAnsicht=a;try{localStorage.setItem('musikansicht',a)}catch{}musikListe()};
$('mTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;mPl=b.dataset.mp;mAt=null;mLied=[];mCover();platz();$('mTabs').querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'nearest',block:'nearest'})};

function bereich(b){unter=b;if(tab=='hoeren')platz();$('hPod').hidden=b!='pod';$('hMus').hidden=b!='mus';document.querySelectorAll('[data-h]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.h==b));try{localStorage.setItem('hoeren',b)}catch{}}

/* ---------- Hören: Podcasts ---------- */
const audio=$('ton');let folge=null;
const finde=id=>{for(const q of quellen)if(istPod(q)){const f=folgen(q).find(f=>f.id==id);if(f)return{...f,pod:q.titel,bild:bildVon(q)}}return stand[id]?.f};
const fZeile=(f)=>{const s=stand[f.id];return `<button class="fol ${s?.fertig?'weg':''}" data-f="${esc(f.id)}"><b>${esc(f.titel)}</b><small>${esc([tag(f.am),s?.fertig?'Gehört':s?.t>5?`noch ${min((s.d||f.dauer)-s.t)}`:f.dauer?min(f.dauer):''].filter(Boolean).join(' · '))}</small></button>`};
function hoeren(){const l=quellen.filter(q=>istPod(q)||q.art=='sp'&&!q.musik);$('pLeer').hidden=!!l.length;
 $('pList').innerHTML=l.map(q=>q.art=='sp'?spotify(q)
 :`<div class="block"><div class="kopf pod">${bildVon(q)?`<img src="${esc(bildVon(q))}" alt="">`:''}<h2>${esc(q.titel)}</h2><button class="btn" data-m="${esc(q.id)}">Mehr</button></div>${folgen(q).slice(0,auf.has(q.id)?999:4).map(fZeile).join('')||'<p>Keine Folgen gefunden.</p>'}${!auf.has(q.id)&&folgen(q).length>4?`<button class="btn" data-auf="${esc(q.id)}" style="margin-top:12px">Alle ${folgen(q).length} zeigen</button>`:''}</div>`).join('')}
function lade(id,los){if(id.startsWith('yt:')){const v=id.slice(3),q=quellen.find(q=>q.podcast&&q.videos.some(x=>x.id==v));return q?musikAn(q.id,v):say('Diese Folge ist nicht mehr in deinen Podcasts.')}const f=finde(id);if(!f?.url)return;if(folge?.id!=id){merke();folge=f;audio.src=f.url;const s=stand[id];audio.playbackRate=stand._tempo||1;if(s?.t&&!s.fertig)audio.addEventListener('loadedmetadata',()=>{if(folge?.id==id)audio.currentTime=s.t},{once:true})}
 musZu();$('mini').hidden=false;zeig();$('mT').textContent=f.titel;$('mP').textContent=f.pod||'';$('mB').src=f.bild||'icons/180.png';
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
const podZu=()=>{if(!folge)return;audio.pause();merke();folge=null;audio.removeAttribute('src');$('mini').hidden=true;zeig()};$('mX').onclick=()=>podZu();

/* ---------- Top Picks ---------- */
/* Je Bereich ein Vorschlag, den ganzen Tag derselbe. „Neu mischen“ nimmt die nächsten. Die Tageszeit bestimmt, was vorn steht. */
const heute=()=>{const d=new Date();return d.getFullYear()*372+d.getMonth()*31+d.getDate()};
let misch=0;try{const m=JSON.parse(localStorage.getItem('misch'));if(m?.tag==heute())misch=m.n}catch{}
const ausTag=(l,k)=>l.length?l[((heute()*7919+k*104729)%l.length+misch)%l.length]:null;
const ton=d=>(self.ART1?.[d.motiv]||self.ART2?.[d.motiv])?.[0]||'#3a1c2c';
let pickStand='';function topPicks(){
 const o=Object.entries(Store.list()||{}).filter(([,d])=>!d.gesehen&&!d.laeuft).sort((a,b)=>(a[1].pos||0)-(b[1].pos||0)),art=(...a)=>o.filter(([,d])=>a.includes(self.titelArt(d)));
 const titelK=(x,label,cls,farbe)=>x&&`<button class="pk ${cls}" data-l="${esc(x[0])}" style="background:${farbe}"><span class="bi"><img src="${self.coverVon({...x[1],id:x[0]})}" alt=""></span><em>${label}</em><b class="${/[\u3400-\u9fff]/.test(x[1].titel)?'cn':''}">${esc(x[1].titel)}</b><small>${esc(x[1].warum||x[1].text||x[1].sub||'')}</small></button>`;
 const f=ausTag(art('Film','Serie'),1),b=ausTag(art('Buch'),2);
 const v=ausTag(quellen.filter(q=>schau(q)).flatMap(q=>q.videos.filter(v=>!gesehen[v.id]).map(v=>[v,q])),3),m=ausTag(quellen.filter(q=>q.art=='yt'&&q.musik&&!istSp(q)&&q.videos.length),4);
 const p=ausTag(quellen.filter(istPod).flatMap(q=>folgen(q).slice(0,3).filter(f=>!stand[f.id]).map(f=>[f,q])),5);
 const K={film:titelK(f,f&&self.titelArt(f[1])=='Serie'?'Serie des Tages':'Film des Tages','poster',f&&ton(f[1])),buch:titelK(b,'Buch des Tages','poster hell','#f3dfc1'),
  video:v&&`<button class="pk breit" data-v="${esc(v[0].id)}" data-q="${esc(v[1].id)}" style="background:#d3283a"><span class="bi"><img src="${thumb(v[0].id)}" alt=""></span><em>Video des Tages</em><b>${esc(v[0].titel||'Video')}</b><small>${esc([v[0].kanal,v[1].titel].filter(Boolean).join(' · '))}</small></button>`,
  hoer:p&&`<button class="pk quad hell" data-f="${esc(p[0].id)}" style="background:var(--sun)"><span class="bi">${bildVon(p[1])?`<img src="${esc(bildVon(p[1]))}" alt="">`:''}</span><em>Zum Hören</em><b>${esc(p[0].titel)}</b><small>${esc([p[1].titel,p[0].dauer?min(p[0].dauer):''].filter(Boolean).join(' · '))}</small></button>`,
  musik:m&&`<button class="pk disc" data-mix="${esc(m.id)}" style="background:#1c7f9c"><span class="bi"><img src="${thumb(m.videos[heute()%m.videos.length].id)}" alt=""></span><em>Musik dazu</em><b>${esc(m.titel)}</b><small>${m.videos.length} Lieder, zufällig gemischt</small></button>`};
 const h=new Date().getHours(),r=h>=4&&h<11?['hoer','video','musik','buch','film']:h>=11&&h<17?['video','hoer','musik','film','buch']:['film','musik','video','hoer','buch'],html=r.map(k=>K[k]).filter(Boolean).join('');
 $('sTag').textContent=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});$('sTop').hidden=!html;if(html!=pickStand){pickStand=html;$('sTopl').innerHTML=html}}
$('sNeu').onclick=()=>{misch++;try{localStorage.setItem('misch',JSON.stringify({tag:heute(),n:misch}))}catch{}topPicks();$('sTopl').scrollTo({left:0})};
document.addEventListener('visibilitychange',()=>document.hidden||topPicks());

/* ---------- Start ---------- */
function start(){
 const w=Object.entries(stand).filter(([k,s])=>k!='_tempo'&&!s.fertig&&s.t>5&&s.f).sort((a,b)=>b[1].am-a[1].am)[0]?.[1];
 const h=w?{...w.f,k:'Weiterhören',z:`Noch ${min(w.d-w.t)}`}:null;topPicks();
 $('sHeld').hidden=!h;if(h)$('sHeld').innerHTML=`<span><em>${h.k}</em><b>${esc(h.titel)}</b><small>${esc([h.pod,h.z].filter(Boolean).join(' · '))}</small><u>Abspielen</u></span>${h.bild?`<img src="${esc(h.bild)}" alt="">`:''}`,$('sHeld').dataset.f=h.id;
 const u=musikQ().filter(q=>q.art=='yt'&&(istSp(q)?offenSp():q.videos).length);$('sU').hidden=!u.length;$('sUl').innerHTML=u.map(q=>`<button class="cov mu" data-an="${esc(q.id)}"><img src="${thumb(reihe(q)[0].id)}" alt=""><b>${esc(q.titel)}</b></button>`).join('');
 const v=quellen.filter(q=>schau(q)).flatMap(q=>q.videos.filter(v=>!gesehen[v.id]).slice(0,6).map(v=>vCard(q,v,q.videos.indexOf(v))));$('sV').hidden=!v.length;$('sVl').innerHTML=v.slice(0,12).join('');
 const d=quellen.filter(q=>q.art=='link');$('sD').hidden=!d.length;$('sDl').innerHTML=d.map(q=>`<span class="dir"><a class="btn" href="${esc(q.ref)}" target="_blank" rel="noopener">${esc(q.titel)}</a><button class="btn" data-m="${esc(q.id)}" aria-label="${esc(q.titel)} bearbeiten">Mehr</button></span>`).join('');
 $('sLeer').hidden=quellen.some(q=>!istSp(q)||q.videos.length);merkliste()}
const weiter=(id,d)=>{const s=self.titelStelle(d),l=self.titelLink(d),serie=s.einheit=='Folge',ende=s.von&&s.jetzt>=s.von;return `<div class="wei"><button data-l="${esc(id)}" aria-label="${esc(d.titel)} öffnen"><img src="${self.coverVon({...d,id})}" alt=""></button><div><b>${esc(d.titel)}</b><small>${esc(self.titelWo(d))}</small>${s.von&&s.jetzt?`<span class="bal"><i style="width:${Math.min(100,s.jetzt/s.von*100).toFixed(0)}%"></i></span>`:''}<div class="akt">${l?`<a class="btn main" href="${esc(l)}" target="_blank" rel="noopener">Starten</a>`:''}${ende?`<button class="btn" data-fin="${esc(id)}">Fertig</button>`:serie?`<button class="btn" data-plus="${esc(id)}">+1 Folge</button>`:`<button class="btn" data-l="${esc(id)}">${s.einheit} ändern</button>`}</div></div></div>`};
function merkliste(){const alle=Object.entries(Store.list()||{}),dran=alle.filter(([,d])=>d.laeuft&&!d.gesehen).sort((a,b)=>b[1].laeuft-a[1].laeuft);
 for(const [k,b] of [['sW',false],['sB',true]]){const w=dran.filter(([,d])=>(self.titelArt(d)=='Buch')==b);$(k).hidden=!w.length;$(k+'l').innerHTML=w.map(x=>weiter(...x)).join('')}
 $('sImp').hidden=!!alle.length;topPicks();
 const o=alle.filter(([,d])=>!d.gesehen&&!d.laeuft).sort((a,b)=>(a[1].pos||0)-(b[1].pos||0));const t=new Date(),s=o.length?(t.getFullYear()*372+t.getMonth()*31+t.getDate())*7%o.length:0;const z=[...o.slice(s),...o.slice(0,s)].slice(0,10);
 $('sM').hidden=!z.length;$('sMl').innerHTML=z.map(([id,d])=>`<button class="cov" data-l="${esc(id)}"><img src="${self.coverVon({...d,id})}" alt=""><b>${esc(d.titel)}</b></button>`).join('')}

/* ---------- Mehr-Menü, Sicherung, Navigation ---------- */
let menu=null;function mehr(id){menu=quellen.find(q=>q.id==id);if(!menu)return;$('qN').value=menu.titel;const yt=menu.art=='yt'&&!fest(menu),auto=yt||menu.art=='pod';$('qR').hidden=$('qA').hidden=!auto;$('qOl').hidden=!yt;$('qO').value=ort(menu);$('qA').textContent='Aktualisiert sich von selbst, wenn du die App öffnest.'+(menu.stand?' Zuletzt: '+new Date(menu.stand).toLocaleString('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'');$('quelle').showModal()}
$('qF').onsubmit=e=>{e.preventDefault();if($('qN').value.trim())menu.titel=$('qN').value.trim();put.quellen();$('quelle').close();alles()};
$('qO').onchange=e=>{setOrt(menu,e.target.value);$('quelle').close();offenY=offenM=null;alles();say(`Steht jetzt bei ${ORT[e.target.value]}`)};
$('qR').onclick=async()=>{const q=menu;$('quelle').close();busy('Wird aktualisiert …');say(await frisch(q)?'Aktualisiert':'Gerade nicht erreichbar.');busy('');alles()};
$('qW').onclick=()=>{const q=menu,i=quellen.indexOf(q);if(musik?.q==q)musZu();quellen.splice(i,1);put.quellen();$('quelle').close();alles();say(`${q.titel} entfernt`,()=>{quellen.splice(i,0,q);put.quellen();alles()})};$('qX').onclick=()=>$('quelle').close();
async function frisch(q){try{if(q.art=='pod'){const {titel:_,...d}=await podcast(q.ref);if(!d.folgen.length)return false;Object.assign(q,d)}else{const ids=await playlist(q.ref),alt=new Map(q.videos.map(v=>[v.id,v]));const n=ids.filter(id=>!alt.has(id)).length;q.videos=ids.map(id=>alt.get(id)||{id});q.neu=n;if(n)titel(q)}q.stand=Date.now();put.quellen();return true}catch{return false}}
/* Meldet ein iPhone keinen Abstand für die Statusleiste, obwohl die App den ganzen Bildschirm füllt, setzen wir ihn selbst. */
const rand=()=>{const m=document.createElement('div');m.style.cssText='position:fixed;height:env(safe-area-inset-top,0px)';document.body.append(m);const h=m.offsetHeight;m.remove();const voll=navigator.standalone&&innerHeight>innerWidth&&(h>=20||innerHeight>=screen.height-1);
 document.documentElement.style.setProperty('--oben',voll?(h>=20?h:screen.height>=852?62:screen.height>=812?50:20)+12+'px':'env(safe-area-inset-top,0px)')};rand();addEventListener('resize',rand);
/* ---------- Für dich heute ---------- */
/* vorschlaege/heute.json kommt jeden Morgen neu aus dem Repo. „Neu von deinen Kanälen“ rechnet das Gerät selbst, mit dem eigenen YouTube-Schlüssel. */
let tagD=null,tagZeit=0,kNeu=[],heStand='';const isoTag=()=>new Date().toLocaleDateString('sv-SE'),FARBE=['#1c7f9c','#7b4f8c','#b0472f','#2f6b4f'];
const gut=l=>(Array.isArray(l)?l:[]).filter(x=>/^[\w-]{11}$/.test(x?.id||''));
function tagListen(){tagQ.length=0;const neu=(id,titel,musik,videos)=>videos.length&&tagQ.push({id,ref:id,art:'yt',tag:true,titel,musik,podcast:false,videos});
 if(tagD){neu('tag-lieder','Für dich heute',true,[...gut(tagD.songs).map(x=>({id:x.id,titel:x.titel,kanal:x.von,grund:x.grund})),...gut(tagD.klassik).map(x=>({id:x.id,titel:`${x.komponist}: ${x.titel}`,kanal:x.von,grund:x.grund}))]);neu('tag-klavier','Klavier-Moment',true,gut(tagD.klavier?.aufnahmen).map(x=>({id:x.id,titel:tagD.klavier.stueck,kanal:x.von})));neu('tag-videos','Für dich heute',false,gut(tagD.videos).map(x=>({id:x.id,titel:x.titel,kanal:x.von})))}
 neu('tag-neu','Neu von deinen Kanälen',false,kNeu)}
async function holeTag(){if(tagD?.datum==isoTag()||Date.now()-tagZeit<6e5)return;tagZeit=Date.now();try{const r=await fetch('vorschlaege/heute.json',{cache:'no-cache'});if(r.ok){tagD=await r.json();heuteBau()}}catch{}}
const drin=(id,wo)=>quellen.find(q=>q.art=='yt'&&ort(q)==wo&&q.videos.some(v=>v.id==id)),plus=(id,wo,t)=>{const d=!!drin(id,wo);return `<button class="plus" data-rein="${esc(id)}" data-wo="${wo}" aria-pressed="${d}" aria-label="${esc(t)} ${wo=='mus'?d?'vorgemerkt':'für später vormerken':d?'gespeichert':'speichern'}">${d?'✓':'+'}</button>`};
const gross16=id=>thumb(id).replace('mqdefault','hq720');
function heuteBau(){tagListen();const d=tagD||{},so=gut(d.songs),kl=gut(d.klassik),vi=gut(d.videos),km=d.klavier,au=gut(km?.aufnahmen),schauL=quellen.some(schau);
 const karte=(v,q)=>`<div class="hv"><button data-v="${esc(v.id)}" data-q="${q}"><span class="th"><img src="${thumb(v.id)}" alt="" loading="lazy">${gesehen[v.id]?'<em>Gesehen</em>':''}</span></button><div class="hm"><button data-v="${esc(v.id)}" data-q="${q}"><b>${esc(v.titel)}</b><small>${esc(v.von||v.kanal||'')}</small>${v.grund?`<p>${esc(v.grund)}</p>`:''}</button>${plus(v.id,'sch',v.titel)}</div></div>`;
 let h='';
 if(so.length)h+=`<h3>${so.length==2?'Zwei Songs':'Songs'}</h3><div class="hs">${so.map(x=>`<div><button class="hc" data-s="${esc(x.id)}" data-q="tag-lieder" aria-label="${esc(x.titel)} abspielen"><img src="${gross16(x.id)}" alt="" loading="lazy"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></i></button><div class="hm"><div><b class="gr">${esc(x.titel)}</b><small>${esc(x.von)}</small></div>${plus(x.id,'mus',x.titel)}</div><p>${esc(x.grund)}</p></div>`).join('')}</div>`;
 if(kl.length)h+=`<h3>${kl.length==2?'Zwei Stücke Klassik':'Klassik'}</h3>${kl.map((x,i)=>`<div class="hk"><button class="ko" style="background:${FARBE[(i+new Date().getDate())%4]}" data-s="${esc(x.id)}" data-q="tag-lieder" aria-label="${esc(x.komponist+', '+x.titel)} abspielen"><span>${esc(x.komponist)}</span></button><button class="kt" data-s="${esc(x.id)}" data-q="tag-lieder"><b class="gr">${esc(x.titel)}</b><small>${esc(x.werk)}</small><small>${esc(x.von)}</small><p>${esc(x.grund)}</p></button>${plus(x.id,'mus',x.titel)}</div>`).join('')}`;
 if(au.length)h+=`<h3>Klavier-Moment</h3><div class="hp"><b class="gr">${esc(km.stueck)}</b><small>${esc(km.teil)}</small><p>${esc(km.text)}</p><div class="hr">${au.map(x=>`<button data-s="${esc(x.id)}" data-q="tag-klavier"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>${esc(x.von)}</button>`).join('')}</div></div>`;
 if(vi.length)h+=`<h3>Videos</h3><div class="reihe">${vi.map(v=>karte(v,'tag-videos')).join('')}</div>`;
 if(kNeu.length)h+=`<h3>Neu von deinen Kanälen</h3><div class="reihe">${kNeu.map(v=>karte(v,'tag-neu')).join('')}</div>`;
 else if(!key&&schauL&&h)h+=`<h3>Neu von deinen Kanälen</h3><p class="hh">Mit deinem YouTube-Schlüssel zeigt die App hier, was die Kanäle aus deinen Playlists gerade veröffentlicht haben.</p><button class="btn" data-key="1">Einrichten</button>`;
 $('sHeute').hidden=!h;const wann=d.datum==isoTag()?'Heute neu':d.datum?'vom '+new Date(d.datum+'T12:00').toLocaleDateString('de-DE',{day:'numeric',month:'short'}):'';h=h&&`<div class="hk0"><h2 id="heT">Für dich heute</h2><span>${wann}</span></div>${h}`;if(h!=heStand)$('sHeute').innerHTML=heStand=h}
/* + legt ein Lied oder Video zu den eigenen, noch einmal Tippen nimmt es wieder heraus */
function rein(id,wo){const v=videoVon(id),[ref,name]=wo=='mus'?['spaeter','Später hören']:FEST[wo],da=drin(id,wo);if(!v)return;if(da&&da.ref!=ref)return say(`Ist schon in „${da.titel}“`);
 if(da){const i=da.videos.findIndex(x=>x.id==id),x=da.videos[i];da.videos=da.videos.filter(x=>x.id!=id);if(!da.videos.length&&!istSp(da))quellen.splice(quellen.indexOf(da),1);say('Wieder entfernt',()=>{if(!quellen.includes(da))quellen.unshift(da);if(!da.videos.some(y=>y.id==id))da.videos.splice(i,0,x);put.quellen();ytNeu()})}
 else{let q=wo=='mus'?spQ():quellen.find(x=>x.ref==ref);if(!q){neu({art:'yt',ref,titel:name,musik:false,podcast:false,videos:[]});q=quellen[0]}q.videos.unshift({id,titel:v.titel,kanal:v.kanal,grund:v.grund});say(wo=='mus'?'Liegt jetzt in „Später hören“':`Liegt jetzt in „${q.titel}“`)}put.quellen();ytNeu();kino()}
/* Einmalig: Was früher mit + aus den Vorschlägen kam, lag bei „Einzelne Lieder“ und zieht um. */
async function umzug(){try{if(localStorage.getItem('spaeter')=='1')return;const l=quellen.find(q=>q.ref=='lieder');if(l){const r=await fetch('vorschlaege/verlauf.json',{cache:'no-cache'});if(!r.ok)return;const w=new Set((await r.json()).filter(x=>x.art!='videos').map(x=>x.id)),s=spQ(),z=l.videos.filter(v=>w.has(v.id)&&!s.videos.some(x=>x.id==v.id));
 if(z.length&&musik?.q!=l){s.videos.push(...z);l.videos=l.videos.filter(v=>!w.has(v.id));if(!l.videos.length)quellen.splice(quellen.indexOf(l),1);put.quellen();alles()}}localStorage.setItem('spaeter','1')}catch{}}
$('sHeute').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(d?.rein)rein(d.rein,d.wo);else if(d?.key)keyAuf()});
for(const t of ['load','error'])$('sHeute').addEventListener(t,e=>{const m=e.target;if(m.tagName=='IMG'&&m.src.includes('hq720')&&(t=='error'||m.naturalWidth<=120))m.src=m.src.replace('hq720','mqdefault')},true);
/* Neue Videos der 15 häufigsten Kanäle aus den Playlists unter Schauen, höchstens alle sechs Stunden. Ohne Shorts. */
const dauer=t=>{const m=/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(t||'')||[];return(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0)};
let kLauf=false;async function kanaeleNeu(jetzt){const eig=new Set(quellen.filter(q=>q.art=='yt').flatMap(q=>q.videos.map(v=>v.id))),c=await Store.get('kanaele')||{v:{},am:0,neu:[]},zeige=()=>{kNeu=key?c.neu.filter(v=>!eig.has(v.id)&&!gesehen[v.id]).slice(0,10):[];heuteBau()};zeige();
 if(!key||kLauf||document.hidden||!navigator.onLine||!jetzt&&Date.now()-c.am<216e5)return;kLauf=true;try{
  const ids=[...new Set(quellen.filter(schau).flatMap(q=>q.videos.map(v=>v.id)))].slice(0,300),fehlt=ids.filter(i=>!c.v[i]);for(let i=0;i<fehlt.length;i+=50){const t=fehlt.slice(i,i+50);for(const x of await yApi(`videos?part=snippet&id=${t.join()}&fields=items(id,snippet(channelId))`))c.v[x.id]=x.snippet.channelId;for(const x of t)c.v[x]||='-'}
  const z={};for(const i of ids)if(c.v[i]!='-')z[c.v[i]]=(z[c.v[i]]||0)+1;const ab=Date.now()-14*864e5,kand=[];
  for(const k of Object.keys(z).sort((a,b)=>z[b]-z[a]).slice(0,15)){try{for(const x of await yApi(`playlistItems?part=snippet,contentDetails&maxResults=6&playlistId=UU${encodeURIComponent(k.slice(2))}&fields=items(snippet(title,videoOwnerChannelTitle),contentDetails(videoId,videoPublishedAt))`)){const am=Date.parse(x.contentDetails.videoPublishedAt);if(am>ab)kand.push({id:x.contentDetails.videoId,titel:x.snippet.title,kanal:x.snippet.videoOwnerChannelTitle||'',am})}}catch(e){if(e.message!='Nicht gefunden.')throw e}}
  const l=kand.sort((a,b)=>b.am-a.am).slice(0,50),lang=new Set();if(l.length)for(const x of await yApi(`videos?part=contentDetails,snippet&id=${l.map(x=>x.id).join()}&fields=items(id,snippet(liveBroadcastContent),contentDetails(duration))`))if(dauer(x.contentDetails.duration)>180&&x.snippet.liveBroadcastContent=='none')lang.add(x.id);
  c.neu=l.filter(x=>lang.has(x.id)).map(({id,titel,kanal,am})=>({id,titel,kanal,grund:tag(am)}));c.am=Date.now();await Store.set('kanaele',c);zeige()}catch{}finally{kLauf=false}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){holeTag();setTimeout(kanaeleNeu,2500)}});

/* Beim Öffnen und bei jeder Rückkehr nachsehen, ob es Neues gibt, höchstens einmal pro Stunde je Quelle */
let holt=false;async function auto(){if(holt||document.hidden||!navigator.onLine)return;holt=true;try{for(const q of [...quellen]){if(!(q.art=='pod'||q.art=='yt'&&!fest(q))||Date.now()-(q.stand||0)<36e5)continue;const vor=new Set((q.folgen||[]).map(f=>f.id));if(!await frisch(q)||!quellen.includes(q))continue;const n=q.art=='yt'?q.neu:q.folgen.filter(f=>!vor.has(f.id)).length;if(n){alles();say(`${n} neu in ${q.titel}`)}}}finally{holt=false}}
document.addEventListener('visibilitychange',()=>setTimeout(auto,800));
const alles=()=>{start();heuteBau();schauen();musikListe();hoeren();tempo()};
const platz=()=>$('addI').placeholder=tab=='liste'?'Titel für die Sammlung':tab=='hoeren'?unter=='mus'?beiSp()?'Link zu einem Lied vormerken':'Link zu Playlist oder Lied':'Podcast suchen oder Link':'Link oder Podcast-Name';
function gehe(t){tab=t;if(laufend&&!musik&&t!='schauen')yt?.pauseVideo?.();zeig();for(const s of ['start','schauen','hoeren','liste'])$('t-'+s).hidden=s!=t;document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==t));platz();scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.t){if(d.t==tab&&imKino())klappe(false);else gehe(d.t)}else if(d.v)spiele(d.v,d.q);else if(d.f){if(tab=='start'&&!d.f.startsWith('yt:'))zeigeOrt('pod');lade(d.f,true)}else if(d.m)mehr(d.m);
 else if(d.auf){auf.add(d.auf);schauen();musikListe();hoeren()}
 else if(d.hoer)hoerFertig(d.hoer,!spQ().videos.find(v=>v.id==d.hoer)?.gehoert);
 else if(d.raeum){const q=spQ(),alt=q.videos;q.videos=q.videos.filter(v=>!v.gehoert||musik&&v.id==laufend);put.quellen();ytNeu();say('Gehörte Lieder entfernt',()=>{q.videos=alt;put.quellen();ytNeu()})}
 else if(d.h)bereich(d.h);else if(d.an)musikAn(d.an);else if(d.mix)musikAn(d.mix,null,true);else if(d.s)musikAn(d.q,d.s,musik?.q.id==d.q&&musik.mix);
 else if(d.p){const m=quellen.find(q=>q.id==d.p)?.musik;m?offenM=d.p:offenY=d.p;ytNeu();scrollTo(0,0)}
 else if(d.z){d.z=='m'?offenM=null:offenY=null;ytNeu();scrollTo(0,0)}
 else if(d.l)self.oeffneTitel(d.l);
 else if(d.plus){const f=Store.list()[d.plus];self.speichereTitel(d.plus,{stelle:(f.stelle||0)+1,laeuft:Date.now()})}
 else if(d.fin){const f=Store.list()[d.fin];self.speichereTitel(d.fin,{gesehen:true})?.then(ok=>ok&&say(`${f.titel} geschafft`,()=>self.speichereTitel(d.fin,{gesehen:false,laeuft:f.laeuft})))}});
/* Schon beim Öffnen vorbereiten: iOS erlaubt das Kopieren nur unmittelbar nach dem Tippen. */
let sichT='';$('impo').onclick=$('sich').onclick=()=>{$('bT').value='';sichT='';Store.backup().then(t=>sichT=t);$('backup').showModal()};$('bX').onclick=()=>$('backup').close();
$('bK').onclick=async()=>{const t=sichT||await Store.backup();$('bT').value=t;try{await navigator.clipboard.writeText(t);say('Sicherung kopiert')}catch{$('bT').select();say('Text markiert, jetzt kopieren')}};
$('bR').onclick=async()=>{try{await Store.restore($('bT').value.trim());location.reload()}catch{say('Das ist keine Medien-Sicherung.')}};
addEventListener('visibilitychange',()=>document.hidden&&merke());addEventListener('pagehide',()=>merke());

(async()=>{key=await Store.get('schluessel')||'';[quellen,stand,gesehen]=[await Store.get('quellen')||[],await Store.get('stand')||{},await Store.get('gesehen')||{}];await Store.ready.catch(()=>{});for(const q of quellen)delete q.auf;let b='pod';try{b=localStorage.getItem('hoeren')=='mus'?'mus':'pod'}catch{}bereich(b);alles();gehe('start');Store.watch(merkliste);
 for(const q of quellen.filter(q=>q.art=='yt'&&q.titel=='Playlist'))listenName(q.ref).then(n=>{if(n){q.titel=n;put.quellen();ytNeu()}});
 umzug();auto();holeTag();setTimeout(kanaeleNeu,1500)})();
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
