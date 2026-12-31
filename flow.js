/* Cover zum Wischen. Das Kippen macht reines CSS, das am Scrollen hängt (app.css, "kipp"): iOS rechnet es ab 26.4 getrennt von JavaScript und mit voller Bildrate.
   Hier passiert nur das Nötige drumherum: nur Cover in der Nähe existieren, Bilder werden vorher auf Anzeigegröße gebracht und bei Fehlern neu geholt.
   Ältere Browser bekommen das Kippen per JavaScript. */
self.wischer=(()=>{
const ruhig=matchMedia('(prefers-reduced-motion:reduce)'),css=self.CSS?.supports?.('animation-timeline','view()')&&CSS.supports('view-timeline-inset','calc(50% - 10px)');
const fertig=new Map(),VOR=9;let malen=Promise.resolve();
const lade=(u,cors)=>new Promise((ok,no)=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(Error('Bild'));i.src=u});
/* Bild auf den sichtbaren Ausschnitt und die Größe des Geräts bringen. Eins nach dem anderen, damit nichts stockt. */
const zuschnitt=(i,w,h,q)=>malen=malen.catch(()=>{}).then(()=>new Promise((ok,no)=>{const W=i.naturalWidth||w,H=(i.naturalHeight||h)*(q.hoehe||1),svg=/^data:image\/svg/.test(q.u),r=w/h,sw=Math.min(W,H*r),sh=sw/r,z=svg?1:Math.min(1,sw/w),c=document.createElement('canvas');c.width=Math.round(w*z);c.height=Math.round(h*z);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(i,(W-sw)/2,((i.naturalHeight||h)-sh)/2,sw,sh,0,0,c.width,c.height);c.toBlob(b=>b?ok(URL.createObjectURL(b)):no(Error('leer')),'image/jpeg',.88)}));
return({el,mitte,tipp})=>{
let L=[],Z=[],m=-1,s=1,b=0,raf=0,schl='',an=new Set(),lauf=0,uhr=0;
const breite=()=>{s=Z[0]?.getBoundingClientRect().width||1},wo=()=>Math.max(0,Math.min(L.length-1,Math.round(el.scrollLeft/s)));
const geh=(i,weich)=>el.scrollTo({left:Math.max(0,Math.min(L.length-1,i))*s,behavior:weich&&!ruhig.matches?'smooth':'instant'});
let gr=null;const mass=()=>{const k=Z[m]?.firstChild,f=Math.min(3,devicePixelRatio||1);if(k?.offsetWidth)gr=[Math.round(k.offsetWidth*f),Math.round(k.offsetHeight*f)];return gr||[600,600]};
const setze=(i,u,gleich)=>{const k=Z[i]?.firstChild;if(!k)return;const t=()=>{if(Z[i]?.firstChild!=k)return;for(const x of k.querySelectorAll('img')){x.hidden=false;x.src=u}};if(gleich)return t();const n=new Image();n.src=u;(n.decode?.()||Promise.resolve()).then(t,t)};
function rein(i){const f=L[i],k=document.createElement('button');k.setAttribute('aria-label',f.titel);k.innerHTML='<span></span><img alt="" draggable="false" decoding="async"><i><img alt="" draggable="false" decoding="async"></i>';k.firstChild.textContent=f.titel;for(const x of k.querySelectorAll('img')){x.onerror=()=>x.hidden=true;x.onload=()=>{if(x.naturalWidth==120&&x.naturalHeight==90)x.hidden=true}}
 Z[i].append(k);Z[i].classList.add('an');an.add(i);const u=fertig.get(f.schl);setze(i,u||f.roh,true)}
function raus(i){Z[i].textContent='';Z[i].classList.remove('an');an.delete(i)}
/* Die nächsten Bilder zuerst, höchstens drei gleichzeitig */
function holen(){clearTimeout(uhr);const jetzt=Date.now(),weit=L.length<=80?L.length:VOR;let warte=0;
 for(let d=0;d<=weit&&lauf<3;d++)for(const i of d?[m+d,m-d]:[m]){const f=L[i];if(!f||f.los||f.nix||fertig.has(f.schl)||lauf>=3)continue;if(f.ab>jetzt){warte=Math.min(warte||1/0,f.ab-jetzt);continue}f.los=true;lauf++;const stand=schl;
  bau(f).then(u=>{fertig.set(f.schl,u);if(fertig.size>240){const[k,v]=fertig.entries().next().value;fertig.delete(k);setTimeout(()=>URL.revokeObjectURL(v),4000)}if(schl==stand)setze(L.indexOf(f),u)},e=>{f.fehl=(f.fehl||0)+1;if(e.nix||f.fehl>5)f.nix=true;else f.ab=Date.now()+900*2**f.fehl}).finally(()=>{f.los=false;lauf--;holen()})}
 if(warte&&lauf<3)uhr=setTimeout(holen,warte+20)}
async function bau(f){const[w,h]=mass();let netz=null;for(const q of f.quellen){let i;try{i=await lade(q.u,q.cors)}catch(e){netz=e;continue}if(q.cors&&i.naturalWidth<=120)continue;return zuschnitt(i,w,h,q)}
 const e=Error('kein Bild');e.nix=!netz||navigator.onLine&&(f.fehl||0)>=2;throw e}
addEventListener('online',()=>{for(const f of L){f.nix=false;f.ab=f.fehl=0}holen()});
function lage(){raf=0;if(!el.clientWidth||!Z.length)return;const i=wo();if(i!=m||!an.size){m=i;for(let k=Math.max(0,m-VOR);k<=Math.min(L.length-1,m+VOR);k++){if(!an.has(k))rein(k);Z[k].style.zIndex=50-Math.abs(k-m);Z[k].firstChild.tabIndex=k==m?0:-1}for(const k of an)if(Math.abs(k-m)>VOR+3)raus(k);mitte(L[m],m);holen()}if(!css&&!ruhig.matches)kippe()}
function kippe(){const w=s/.6,p=el.scrollLeft/s;for(const i of an){const d=i-p,a=Math.abs(d),g=Math.sign(d),n=Math.min(a,1);Z[i].firstChild.style.transform=`translateX(${(-g*Math.max(0,a-1)*w*.36).toFixed(1)}px) perspective(${(w*3).toFixed(0)}px) translateZ(${(-n*w*.42).toFixed(1)}px) rotateY(${(-g*n*58).toFixed(1)}deg)`}}
const tick=()=>{raf||=requestAnimationFrame(lage)};
el.addEventListener('scroll',tick,{passive:true});
new ResizeObserver(()=>{const w=el.clientWidth;if(w==b)return;b=w;if(!w)return;const i=Math.max(0,m);breite();geh(i);tick()}).observe(el);
el.onclick=e=>{const c=e.target.closest('.c');if(!c)return;const i=Z.indexOf(c);i==wo()?tipp(L[i]):geh(i,true)};
el.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();geh(wo()+d,true)}};
return{schritt:d=>geh(wo()+d,true),zu:i=>geh(i),
 zeige(neu,start){const k=neu.map(f=>f.schl).join('\n');if(k==schl){neu.forEach((f,i)=>{if(L[i].titel!=f.titel){const b=Z[i].firstChild;if(b){b.setAttribute('aria-label',f.titel);b.firstChild.textContent=f.titel}}Object.assign(L[i],f)});return tick()}
  schl=k;L=neu;an=new Set();el.innerHTML='<div class="c"></div>'.repeat(L.length);Z=[...el.children];const i=Math.max(0,L.findIndex(f=>f.id==start));m=i;breite();geh(i);lage()}}}})();
