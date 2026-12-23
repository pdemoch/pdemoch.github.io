(()=>{
'use strict';
const root=document.documentElement,panels=[...document.querySelectorAll('.chapter')],button=document.getElementById('journey-motion'),language=document.getElementById('lang'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),bus=new EventTarget();
if(panels.length!==4||!button||!language)return;
let active=0,manualPause=false,lang='pt',leaving=null,transitionTimer=0,transitionUntil=0,pending=false,fitFrame=0,travelling=false,queuedHash=null;
const dots=document.createElement('div');dots.className='chapter-dots';dots.setAttribute('role','group');dots.setAttribute('aria-label','Capítulos / Chapters');
const buttons=panels.map((p,i)=>{const b=document.createElement('button');b.type='button';b.title=['Início / Home','Nexus','Forja','Sobre / About'][i];b.setAttribute('aria-label',b.title);b.addEventListener('click',()=>go(i));dots.append(b);return b});
document.body.append(dots);
const paused=()=>manualPause||reduced.matches||document.hidden;
function emit(){bus.dispatchEvent(new Event('change'))}
window.Portfolio={get active(){return panels[active].id},get leaving(){return leaving?.id||null},get paused(){return paused()},get travelling(){return travelling},subscribe(fn){bus.addEventListener('change',fn);return()=>bus.removeEventListener('change',fn)},load:loadPanel};
function translate(){root.lang=lang==='pt'?'pt-BR':'en';for(const el of document.querySelectorAll('[data-pt][data-en]'))el.textContent=el.dataset[lang];language.textContent=lang==='pt'?'EN':'PT';syncMotion();fitSoon()}
function syncMotion(){button.dataset.pt=manualPause?'Ativar efeitos':'Pausar efeitos';button.dataset.en=manualPause?'Enable effects':'Pause effects';button.textContent=button.dataset[lang];button.setAttribute('aria-pressed',String(manualPause));root.classList.toggle('motion-paused',paused());emit()}
button.addEventListener('click',()=>{manualPause=!manualPause;syncMotion()});
language.addEventListener('click',()=>{lang=lang==='pt'?'en':'pt';translate()});
reduced.addEventListener?.('change',syncMotion);document.addEventListener('visibilitychange',syncMotion);
const hashIndex=()=>panels.findIndex(p=>'#'+p.id===location.hash);
let portraitPreload=null;
function decode(img){if(img.decode)return img.decode().catch(()=>{});return img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})})}
function loadPanel(id){
 const p=panels.find(p=>p.id===id);if(!p)return Promise.resolve();
 for(const i of p.querySelectorAll('img[data-src]')){if(!i.hasAttribute('src'))i.src=i.dataset.src;i.removeAttribute('data-src')}
 const jobs=[...p.querySelectorAll('.scene-image,.portrait-static')].filter(i=>i.tagName==='IMG'&&i.src).map(decode);
 if(id==='about'){if(!portraitPreload){portraitPreload=new Image();portraitPreload.src='assets/portrait.webp'}jobs.push(decode(portraitPreload))}
 return Promise.all(jobs)
}
function preloadNext(){const next=panels[active+1];if(next)loadPanel(next.id)}
function setPanel(p,on){p.classList.toggle('is-active',on);p.inert=!on;if(on)p.removeAttribute('aria-hidden');else p.setAttribute('aria-hidden','true')}
function progress(){buttons.forEach((b,i)=>i===active?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));document.querySelectorAll('nav a[href^="#"]').forEach(a=>a.getAttribute('href')==='#'+panels[active].id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));document.querySelector('.journey-progress').style.transform='scaleX('+active/(panels.length-1)+')'}
function fit(){fitFrame=0;const p=panels[active],copy=p.querySelector('.chapter-copy');if(!copy)return;copy.style.zoom='1';const s=getComputedStyle(p),available=p.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom);const budget=p.id==='about'&&innerWidth<=760?available*.56:available;const scale=Math.min(1,Math.max(.55,budget/Math.max(1,copy.offsetHeight)));copy.style.zoom=String(scale)}
function fitSoon(){if(!fitFrame)fitFrame=requestAnimationFrame(fit)}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)));
const bounded=(promise,ms)=>Promise.race([promise,delay(ms)]);
function prepared(id){
 const p=panels.find(panel=>panel.id===id),state=p.querySelector('.scene-background')?.dataset.motion||'';
 const photo=paused()||state==='animation active'||state.startsWith('static fallback');
 const portrait=id!=='about'||p.querySelector('.helmet-stage')?.classList.contains('photographic-helmet');
 return photo&&portrait
}
async function waitPreparation(id,deadline,minimum){
 while(!paused()&&performance.now()<deadline){
  if(performance.now()>=minimum&&prepared(id))break;
  await delay(45)
 }
}
function switchPanel(i,update,animated){
 const old=panels[active],next=panels[i],focused=old.contains(document.activeElement);
 clearTimeout(transitionTimer);panels.forEach(p=>p.classList.remove('is-leaving'));
 leaving=animated?old:null;if(leaving)old.classList.add('is-leaving');
 setPanel(next,true);setPanel(old,false);active=i;
 progress();fit();emit();preloadNext();
 if(focused){next.tabIndex=-1;next.focus({preventScroll:true})}
 if(update)history.replaceState(null,'','#'+next.id);
 if(leaving)transitionTimer=setTimeout(()=>{old.classList.remove('is-leaving');leaving=null;emit()},850)
}
async function go(i,update=true){
 i=Math.max(0,Math.min(panels.length-1,i));
 if(pending){if(!update)queuedHash=i;return}
 if(i===active)return;
 pending=true;const start=performance.now(),target=panels[i].id;
 let flight=null;
 try{
  const resources=loadPanel(target);
  if(!paused()&&window.CosmicPassage){
   try{flight=window.CosmicPassage.begin(panels[active].id,target)}catch(e){console.warn('Passage fallback:',e)}
  }
  if(flight){
   travelling=true;root.classList.add('passage-active');emit();
   await Promise.all([delay(300),bounded(resources,1800)]);
   switchPanel(i,update,false);
   const minimum=start+1100,deadline=Math.max(minimum,performance.now()+1000);
   await waitPreparation(target,deadline,minimum);
   root.classList.add('passage-arriving');flight.arrive();
   if(!paused())await delay(400);
  }else{
   await bounded(resources,1000);
   switchPanel(i,update,!paused());
   transitionUntil=performance.now()+(paused()?0:820)
  }
 }catch(e){console.warn('Navigation fallback:',e);if(active!==i)switchPanel(i,update,false)}
 finally{
  flight?.dispose();root.classList.remove('passage-active','passage-arriving');travelling=false;pending=false;emit();
  if(queuedHash!==null){const next=queuedHash;queuedHash=null;if(next!==active)go(next,false)}
 }
}
let lastWheel=0,acc=0,locked=false,unlock=0;
window.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();
 const now=performance.now();if(now-lastWheel>180){locked=false;acc=0}lastWheel=now;clearTimeout(unlock);unlock=setTimeout(()=>{locked=false;acc=0},210);
 if(locked||pending||now<transitionUntil)return;
 acc+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);if(Math.abs(acc)<28)return;const d=Math.sign(acc);acc=0;locked=true;go(active+d)
},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(e.key===' '&&e.target.closest('button,a'))return;
 let next=null;if(['ArrowDown','PageDown',' '].includes(e.key))next=active+(e.shiftKey&&e.key===' '?-1:1);else if(['ArrowUp','PageUp'].includes(e.key))next=active-1;else if(e.key==='Home')next=0;else if(e.key==='End')next=panels.length-1;
 if(next!==null){e.preventDefault();if(!e.repeat&&!pending&&performance.now()>=transitionUntil)go(next)}
});
document.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href^="#"]');if(!a)return;const i=panels.findIndex(p=>a.getAttribute('href')==='#'+p.id);if(i>=0){e.preventDefault();go(i)}});
window.addEventListener('hashchange',()=>{const i=hashIndex();if(i>=0)go(i,false)});
let touch=null;
window.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!e.target.closest('.helmet-stage,button,a')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
window.addEventListener('touchend',e=>{if(!touch)return;const p=e.changedTouches[0],dy=touch.y-p.clientY,dx=touch.x-p.clientX;touch=null;if(Math.abs(dy)>45&&Math.abs(dy)>Math.abs(dx)*1.3&&!pending&&performance.now()>=transitionUntil)go(active+Math.sign(dy))},{passive:true});
window.addEventListener('touchcancel',()=>touch=null,{passive:true});
window.addEventListener('resize',fitSoon,{passive:true});document.fonts?.ready.then(fitSoon);
active=Math.max(0,hashIndex());root.classList.add('chapter-mode');root.style.touchAction='none';panels.forEach((p,i)=>setPanel(p,i===active));window.scrollTo(0,0);loadPanel(panels[active].id);preloadNext();progress();syncMotion();fitSoon();
})();