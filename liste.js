/* Merkliste: Filme, Serien, Bücher als Liste oder Cover */
{
const $=i=>document.getElementById(i),all=(q,e=document)=>[...e.querySelectorAll(q)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* Cover: eigenes Bild, eigene Illustration oder ein erzeugtes Motiv. Alles als <img>, das hält das Wischen flüssig. */
const ART={...self.ART1,...self.ART2},made={};
const own=f=>{let h=7;for(const c of f.titel||'?')h=(h*31+c.codePointAt(0))%2147483647;const u=h%360,v=(u+150)%360;
 return `<rect width="300" height="450" fill="hsl(${u} 62% 36%)"/><circle cx="${90+h%120}" cy="150" r="96" fill="hsl(${v} 80% 68%)"/><path d="M0 ${270+h%40}Q90 210 170 270t130-20v200H0z" fill="hsl(${u} 60% 24%)"/><path d="M0 350q110-60 190-14t110-20v134H0z" fill="hsl(${u} 60% 13%)"/><text x="26" y="418" font-size="96" font-family="serif" font-weight="900" fill="#fff6e6">${esc([...f.titel||'?'][0])}</text>`};
const src=f=>{if(/^data:image\/jpeg;base64,[\w+/=]+$/.test(f.poster||''))return f.poster;const k=Object.hasOwn(ART,f.motiv||'')?f.motiv:'*'+f.titel;
 return made[k]??='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 300 450">${self.ARTDEFS||''}${k[0]=='*'?own(f):ART[k][1]()}</svg>`)};
const pic=f=>`<img src="${src(f)}" alt="" draggable="false">`;

const AR=['Film','Serie','Buch'],NAME={Film:'Filme',Serie:'Serien',Buch:'Bücher'},kind=f=>AR.includes(f.art)?f.art:'Film';
const len=f=>f.laenge||(f.min?f.min+' Min.':''),jahr=j=>j<0?`um ${-j} v. Chr.`:j?String(j):'';
const meta=f=>[kind(f)=='Buch'?f.regie:'',jahr(f.jahr),kind(f)=='Buch'?'':len(f)].filter(Boolean).join(', ');
let films=[],filter='alle',area='alle',sort='pos',mode='liste',cur=null,at=null,idea=0,db=null,assets=null,loaded=false,undo=null,tt,nt;
try{if(localStorage.getItem('ansicht')=='cover')mode='cover'}catch{}
const col=()=>db.collection('filme'),chain={};
const say=(t,u)=>{const b=$('toast');b.hidden=false;b.firstChild.textContent=t;undo=u;b.lastChild.hidden=!u;try{b.hidePopover()}catch{}try{b.showPopover()}catch{}clearTimeout(tt);tt=setTimeout(()=>{try{b.hidePopover()}catch{}b.hidden=true},u?7000:3500)};
self.say=say;
const save=(id,d)=>{if(d.gesehen)d={...d,laeuft:0};if(!db)return say('Speichern geht gerade nicht.');return chain[id]=(chain[id]||Promise.resolve()).then(()=>col().doc(id).update(d)).then(()=>true,()=>say('Nicht gespeichert. Versuch es gleich noch einmal.'))};

const byPos=(a,b)=>(a.pos||0)-(b.pos||0);
const sorts={pos:byPos,jahr:(a,b)=>(a.jahr||9999)-(b.jahr||9999),az:(a,b)=>String(a.sub||a.titel).localeCompare(String(b.sub||b.titel),'de'),sterne:(a,b)=>(b.sterne||0)-(a.sterne||0)};
const inArea=()=>films.filter(f=>area=='alle'||kind(f)==area);
const order=(l,s)=>l.sort((a,b)=>AR.indexOf(kind(a))-AR.indexOf(kind(b))||(sorts[s]||byPos)(a,b)||byPos(a,b));
/* In der Cover-Ansicht zählt nur der Bereich, Suche und Filter gehören zur Liste. */
function view(){if(mode=='cover')return order(inArea(),'pos');const q=$('q').value.trim().toLowerCase();
 return order(inArea().filter(f=>(filter=='alle'||(filter=='laeuft'?!!f.laeuft&&!f.gesehen:(filter=='fertig')==!!f.gesehen))&&(!q||[f.titel,f.sub,f.regie,f.mit,f.genre].join(' ').toLowerCase().includes(q))),sort)}

/* Wo man gerade ist: Folge, Minute oder Seite */
const stelle=f=>{const k=kind(f),von=k=='Film'?f.min||0:+(String(f.laenge||'').match(k=='Serie'?/(\d+) Folge/:/(\d+) Seite/)||[])[1]||0;return{einheit:{Film:'Minute',Serie:'Folge',Buch:'Seite'}[k],jetzt:f.stelle||0,von}};
const wo=f=>{const s=stelle(f);return s.jetzt?`${s.einheit} ${s.jetzt}${s.von?' von '+s.von:''}`:'Angefangen'};
const web=u=>{try{const x=new URL(/^https?:/i.test(u)?u:'https://'+u);return /^https?:$/.test(x.protocol)&&x.hostname.includes('.')?x.href:''}catch{return''}};
Object.assign(self,{coverVon:src,oeffneTitel:id=>open(id),speichereTitel:save,titelStelle:stelle,titelWo:wo,titelLink:f=>f.link?web(f.link):'',titelArt:kind});
const row=f=>`<div class="r ${f.gesehen?'done':''}"><button class="o" data-id="${esc(f.id)}"><span class="i">${pic(f)}</span><span><b>${esc(f.titel)}</b>${f.sub?`<em>${esc(f.sub)}</em>`:''}<small>${esc(meta(f))}${f.sterne?` · ${esc(f.sterne)} von 5`:''}</small>${f.laeuft&&!f.gesehen?`<mark>${esc(wo(f))}</mark>`:''}</span></button><button class="k" data-k="${esc(f.id)}" aria-pressed="${!!f.gesehen}" aria-label="${esc(f.titel)} abhaken"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12"/>${f.gesehen?'<path d="m8.500 14.500 4 4 7.500-8.500"/>':''}</svg></button></div>`;
const pick=()=>{const o=order(inArea().filter(f=>!f.gesehen),'pos'),d=new Date();return o[(d.getFullYear()*372+d.getMonth()*31+d.getDate()+idea)*7%(o.length||1)]};
function drawList(){
 const v=view(),h=pick(),a=document.activeElement?.dataset;
 $('hero').hidden=!h;if(h){$('hT').textContent=h.titel;$('hX').textContent=h.warum||h.text||h.sub||'';$('hP').innerHTML=pic(h);$('hero').dataset.id=h.id}
 $('list').innerHTML=AR.map(k=>[k,v.filter(f=>kind(f)==k)]).filter(([,w])=>w.length).map(([k,w])=>`<section aria-label="${NAME[k]}"><h2>${NAME[k]}<span>${w.filter(f=>!f.gesehen).length} offen</span></h2><div class="rows">${w.map(row).join('')}</div></section>`).join('')||`<p>${films.length?'Dazu gibt es gerade nichts. Ändere Bereich, Status oder Suche.':'Noch leer. Füge unten deinen ersten Titel hinzu.'}</p>`;
 const g=a?.id?['id',a.id]:a?.k?['k',a.k]:null;if(g)all('#list button').find(e=>e.dataset[g[0]]==g[1])?.focus({preventScroll:true})}

/* Cover-Ansicht: ein echter Scroller, die Cover kippen je nach Abstand zur Mitte. */
const flow=$('flow');let shown=[],cells=[],raf=0,key='',want=null;
const step=()=>cells[0]?.getBoundingClientRect().width||1,mid=()=>Math.max(0,Math.min(shown.length-1,Math.round(flow.scrollLeft/step())));
function tilt(){raf=0;if(!flow.clientWidth)return;const s=step(),w=s/.6,p=flow.scrollLeft/s;
 cells.forEach((c,i)=>{const d=i-p,a=Math.abs(d),b=c.firstChild;if(a>6){b.style.visibility='hidden';return}
  const g=Math.sign(d),n=Math.min(a,1),x=g*(n*w*.6+Math.max(0,a-1)*w*.24);
  b.style.visibility='visible';c.style.zIndex=50-Math.round(a*4);b.tabIndex=a<.5?0:-1;
  b.style.transform=a<.02?'none':`translateX(${(x-d*s).toFixed(1)}px) perspective(${(w*3).toFixed(0)}px) translateZ(${(-n*w*.42).toFixed(1)}px) rotateY(${(-g*n*58).toFixed(1)}deg)`});
 const f=shown[mid()];if(f&&f.id!=at){at=f.id;caption()}}
const tick=()=>{raf||=requestAnimationFrame(tilt)};
function caption(){const f=shown.find(x=>x.id==at);if(!f)return;$('cT').textContent=f.titel;$('cS').textContent=f.sub||'';$('cM').textContent=[meta(f),f.gesehen?(kind(f)=='Buch'?'Gelesen':'Gesehen'):''].filter(Boolean).join(' · ')}
function go(i,soft){i=Math.max(0,Math.min(shown.length-1,i));flow.scrollTo({left:i*step(),behavior:soft&&!calm.matches?'smooth':'instant'})}
function drawCover(){shown=view();const k=shown.map(f=>f.id+(f.poster||'')).join();
 if(k!=key){key=k;flow.innerHTML=shown.map(f=>`<div class="c"><button data-id="${esc(f.id)}" aria-label="${esc(f.titel)}">${pic(f)}</button></div>`).join('');cells=[...flow.children];
  const i=shown.findIndex(f=>f.id==at);at=null;go(Math.max(0,i))}
 $('cap').hidden=!shown.length;tilt();caption()}
flow.addEventListener('scroll',tick,{passive:true});
let fw=0;const ro=new ResizeObserver(()=>{if(mode!='cover'||!flow.clientWidth||flow.clientWidth==fw)return;fw=flow.clientWidth;const i=shown.findIndex(f=>f.id==at);if(i>=0)go(i);tick()});ro.observe(flow);
flow.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=shown.findIndex(f=>f.id==b.dataset.id);i==mid()?open(b.dataset.id):go(i,true)};
flow.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(mid()+d,true)}};
$('cP').onclick=()=>go(mid()-1,true);$('cN').onclick=()=>go(mid()+1,true);$('cO').onclick=()=>open(at);

function draw(){if(!loaded)return;$('msg').hidden=true;const c=mode=='cover';$('cov').hidden=!c;$('mag').hidden=c;$('vL').setAttribute('aria-pressed',!c);$('vC').setAttribute('aria-pressed',c);
 if(c){$('hero').hidden=true;drawCover()}else drawList()}
function setMode(m){mode=m;try{localStorage.setItem('ansicht',m)}catch{}draw();scrollTo(0,0)}
function setArea(k){area=k;idea=0;all('[data-a]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.a==k));draw()}
$('vL').onclick=()=>setMode('liste');$('vC').onclick=()=>setMode('cover');
all('[data-a]').forEach(b=>b.onclick=()=>setArea(b.dataset.a));

/* Einzelansicht */
const get=()=>films.find(f=>f.id==cur);
function fill(first){const f=get();if(!f)return $('film').close();const B=kind(f)=='Buch',k=f.id+(f.poster||'');
 if($('fP').dataset.k!=k){$('fP').innerHTML=pic(f);$('fP').dataset.k=k}
 $('fT').textContent=f.titel;$('fS').textContent=f.sub||'';$('mv').value=kind(f);
 $('fF').textContent=[kind(f),jahr(f.jahr),len(f),f.genre,f.regie&&(B?'Von ':'Regie: ')+f.regie,f.mit&&'Mit '+f.mit,f.douban&&'豆瓣 '+f.douban].filter(Boolean).join(' · ');
 $('fX').textContent=f.text||'';$('fW').textContent=f.warum||'';$('fW').hidden=!f.warum;
 $('seen').textContent=f.gesehen?'Doch noch offen':B?'Als gelesen abhaken':'Als gesehen abhaken';
 const q=encodeURIComponent(f.titel),e=encodeURIComponent(f.sub||f.titel);
 $('lT').href='https://www.youtube.com/results?search_query='+encodeURIComponent((f.sub||f.titel)+' '+(f.jahr||'')+' trailer');$('lD').href='https://search.douban.com/'+(B?'book':'movie')+'/subject_search?search_text='+q;$('lJ').href='https://www.justwatch.com/de/Suche?q='+e;$('lT').hidden=$('lJ').hidden=B;
 [...$('stars').children].forEach((b,i)=>{b.className=i<(f.sterne||0)?'on':'';b.setAttribute('aria-pressed',i+1==f.sterne)});
 if(first||document.activeElement!=$('note'))$('note').value=f.notiz||'';
 $('reset').hidden=!f.poster;$('upL').hidden=!assets;
 const s=stelle(f),l=f.link?web(f.link):'';$('lauf').hidden=!!f.gesehen;$('run').textContent=f.laeuft?'Nicht mehr dabei':B?'Lese ich gerade':'Schaue ich gerade';$('runB').hidden=!f.laeuft;$('runE').textContent=s.einheit;$('runV').textContent=s.von?'von '+s.von:'';
 if(first||document.activeElement!=$('runI'))$('runI').value=s.jetzt||'';if(first||document.activeElement!=$('lk'))$('lk').value=f.link||'';$('lG').hidden=!l;if(l)$('lG').href=l}
function flush(){clearTimeout(nt);const f=get();if(f&&$('note').value!=(f.notiz||''))save(f.id,{notiz:$('note').value})}
function open(id){if($('film').open)flush();cur=id;fill(true);if(!$('film').open)$('film').showModal();$('film').scrollTop=0}
function step2(d){const v=view(),i=v.findIndex(f=>f.id==cur);if(!v.length)return;const j=(i+d+v.length)%v.length;open(v[j].id);if(mode=='cover')go(j)}
$('stars').innerHTML=[1,2,3,4,5].map(i=>`<button aria-label="${i} von 5"><svg viewBox="0 0 24 24"><path d="M12 2.800l2.800 6 6.500.8-4.800 4.500 1.300 6.500L12 17.400l-5.800 3.200 1.300-6.500L2.700 9.600l6.500-.8z"/></svg></button>`).join('');
$('stars').onclick=e=>{const b=e.target.closest('button'),f=get();if(!b||!f)return;const n=[...$('stars').children].indexOf(b)+1;save(f.id,n==f.sterne?{sterne:0}:{sterne:n,gesehen:true})};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.id)return open(b.dataset.id);const f=films.find(x=>x.id==b.dataset.k);if(!f)return;const n=!f.gesehen;save(f.id,{gesehen:n})?.then(ok=>ok&&n&&say(`${f.titel} abgehakt`,()=>save(f.id,{gesehen:false,laeuft:f.laeuft||0})))};
$('hO').onclick=$('hP').onclick=()=>open($('hero').dataset.id);$('hN').onclick=()=>{idea++;drawList()};
$('stat').onchange=e=>{filter=e.target.value;draw()};$('sort').onchange=e=>{sort=e.target.value;draw()};$('q').oninput=draw;
$('prev').onclick=()=>step2(-1);$('next').onclick=()=>step2(1);$('close').onclick=()=>$('film').close();
$('film').addEventListener('close',()=>{if($('film').open)return;flush();cur=null});
$('film').onkeydown=e=>{if(/TEXTAREA|INPUT|SELECT/.test(e.target.tagName))return;if(e.key=='ArrowLeft')step2(-1);if(e.key=='ArrowRight')step2(1)};
$('film').onclick=e=>{if(e.target==$('film')&&e.detail)$('film').close()};
const setStelle=n=>{const f=get();if(!f)return;const v=stelle(f).von;save(f.id,{stelle:Math.max(0,v?Math.min(v,n):n),laeuft:Date.now()})};
$('run').onclick=()=>{const f=get();save(f.id,f.laeuft?{laeuft:0}:{laeuft:Date.now(),stelle:f.stelle||(kind(f)=='Serie'?1:0)})};
$('runM').onclick=()=>setStelle((get().stelle||0)-1);$('runP').onclick=()=>setStelle((get().stelle||0)+1);$('runI').onchange=e=>setStelle(parseInt(e.target.value)||0);
$('lk').onchange=e=>{const v=e.target.value.trim(),w=v?web(v):'';if(v&&!w)return say('Das ist kein gültiger Link.');save(cur,{link:w})?.then(ok=>ok&&w&&say('Link gespeichert'))};
$('seen').onclick=()=>{const f=get();save(f.id,{gesehen:!f.gesehen})};
$('note').oninput=()=>{clearTimeout(nt);nt=setTimeout(flush,900)};$('note').onblur=flush;
$('mv').onchange=e=>{const n=e.target.value;if(cur)save(cur,{art:n})?.then(ok=>ok&&say('Steht jetzt bei '+NAME[n]))};
$('del').onclick=()=>{const {id,...d}=get();$('film').close();col().doc(id).delete().then(()=>say(`${d.titel} entfernt`,()=>col().doc(id).set(d)),()=>say('Entfernen hat nicht geklappt.'))};
$('toast').lastChild.onclick=()=>{undo?.();undo=null;$('toast').hidePopover();$('toast').hidden=true};
$('reset').onclick=()=>save(cur,{poster:''});
$('up').onchange=async e=>{const file=e.target.files[0],id=cur;e.target.value='';if(!file||!assets)return;say('Bild wird geladen …');
 try{const b=await createImageBitmap(file),s=Math.min(1,900/b.width),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);
 const r=await assets.upload(await new Promise(k=>c.toBlob(k,'image/jpeg',.88)));if(await save(id,{poster:r.id}))say('Cover eingesetzt')}catch{say('Das Bild konnte nicht geladen werden.')}};

/* Hinzufügen */
const labels=()=>{const a=$('aA').value;$('aL').textContent={Film:'Minuten',Serie:'Folgen',Buch:'Seiten'}[a];$('aR').textContent=a=='Buch'?'Autorin oder Autor':'Regie'};$('aA').onchange=labels;
$('new').onclick=()=>{if(area!='alle')$('aA').value=area;labels();$('add').showModal()};$('aC').onclick=()=>$('add').close();
$('form').onsubmit=async e=>{e.preventDefault();if(!db)return say('Speichern geht gerade nicht.');const n=i=>parseInt($(i).value)||0,t=$('aT').value.trim(),a=$('aA').value;if(!t)return;
 try{await col().add({titel:t,sub:$('aS').value.trim(),art:a,jahr:n('aJ'),regie:$('aB').value.trim(),min:a=='Film'?n('aM'):0,laenge:a!='Film'&&n('aM')?n('aM')+(a=='Buch'?' Seiten':' Folgen'):'',text:$('aX').value.trim(),gesehen:false,sterne:0,notiz:'',pos:Math.max(0,...films.map(f=>f.pos||0))+1});$('form').reset();$('add').close();say(`${t} ist auf der Liste`)}catch{$('add').close();say('Nicht gespeichert. Deine Eingaben sind noch im Formular.')}};

/* Zustand über ein Seitenupdate retten, dann die Liste laden */
const F=['aT','aS','aA','aJ','aM','aX','aB'],hot=window.claude?.hot;
hot?.snapshot?.(()=>({form:F.map(i=>$(i).value),add:$('add').open,cur,at,filter,sort,area,mode,q:$('q').value}));
const boot=d=>{if(!d?.form)return;F.forEach((i,k)=>$(i).value=d.form[k]??'');if(!$('aA').value)$('aA').value='Film';labels();if(d.add)$('add').showModal();want=d.cur;at=d.at||null;if(d.mode)mode=d.mode;sort=$('sort').value=sorts[d.sort]?d.sort:'pos';filter=$('stat').value=['offen','fertig'].includes(d.filter)?d.filter:'alle';$('q').value=d.q||'';setArea(d.area||'alle')};
hot?.ready?hot.ready(boot):boot(hot?.data);
const fail=t=>{if(!loaded)$('msg').textContent=t};
const slow=setTimeout(()=>fail('Deine Liste ist gerade nicht erreichbar. Sie erscheint hier, sobald die Verbindung steht.'),10000);
(async()=>{db=await window.claude?.use?.('db')??null;
 if(!db){clearTimeout(slow);return fail('Deine Liste lässt sich hier nicht laden. Schließe die App und öffne sie neu.')}
 col().onSnapshot(s=>{if(s.empty&&s.metadata.fromCache)return;clearTimeout(slow);loaded=true;films=s.docs.map(d=>({...d.data(),id:d.id}));draw();if(want&&films.some(f=>f.id==want)){open(want);want=null}else if($('film').open)fill()},()=>{clearTimeout(slow);fail('Deine Liste konnte nicht geladen werden. Lade die Seite neu.')})})();
(async()=>{assets=await window.claude?.use?.('assets')??null;if($('film').open)fill()})();
}
