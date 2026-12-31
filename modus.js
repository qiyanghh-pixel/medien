/* Hell oder Dunkel: folgt dem Gerät, außer es ist in der App fest gewählt. Läuft vor dem ersten Bild, damit nichts aufblitzt. */
(()=>{const m=matchMedia('(prefers-color-scheme:dark)'),w=document.documentElement;
const lies=()=>{try{const x=localStorage.getItem('modus');return ['hell','dunkel'].includes(x)?x:'auto'}catch{return'auto'}};
let wahl=lies();
const an=()=>{const d=wahl=='auto'?m.matches:wahl=='dunkel';w.dataset.modus=d?'dunkel':'hell';document.querySelector('meta[name=theme-color]').content=d?'#111111':'#ffffff';document.querySelectorAll('[data-mo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mo==wahl))};
m.addEventListener('change',an);addEventListener('pageshow',an);document.addEventListener('visibilitychange',an);document.addEventListener('DOMContentLoaded',an);
document.addEventListener('click',e=>{const b=e.target.closest('[data-mo]');if(!b)return;wahl=b.dataset.mo;try{localStorage.setItem('modus',wahl)}catch{}an()});an()})();
