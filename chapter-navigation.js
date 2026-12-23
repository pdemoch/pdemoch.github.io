(()=>{
'use strict';
const media=matchMedia('all');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const panels=['hero','nexus','forja','about'].map(id=>document.getElementById(id));
if(panels.some(p=>!p))return;
const root=document.documentElement,nav=document.querySelector('nav'),dots=document.createElement('div');
dots.className='chapter-dots';dots.setAttribute('role','group');dots.setAttribute('aria-label','Capítulos / Chapters');
const names=['Início / Home','Nexus','Forja','Sobre / About'];
const buttons=panels.map((p,i)=>{const b=document.createElement('button');b.type='button';b.title=names[i];b.setAttribute('aria-label',names[i]);b.addEventListener('click',()=>go(i,true));dots.append(b);return b});
document.body.append(dots);
let active=0,enabled=false,transition=0,lastWheel=0,acc=0,locked=false,unlockTimer=0,transitionUntil=0;
const hashIndex=()=>panels.findIndex(p=>'#'+p.id===location.hash);
function setProgress(){buttons.forEach((b,i)=>{if(i===active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});nav?.querySelectorAll('a[href^="#"]').forEach(a=>{if(a.getAttribute('href')==='#'+panels[active].id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});const p=document.querySelector('.journey-progress');if(p)p.style.transform='scaleX('+active/(panels.length-1)+')'}
function setPanel(p,on){p.classList.toggle('is-active',on);p.inert=!on;if(on)p.removeAttribute('aria-hidden');else p.setAttribute('aria-hidden','true')}
function go(i,update=true){
 if(!enabled)return;
 i=Math.max(0,Math.min(panels.length-1,i));if(i===active)return;
 const old=panels[active],next=panels[i],focused=old.contains(document.activeElement);
 clearTimeout(transition);panels.forEach(p=>p.classList.remove('is-leaving'));
 if(!reduced.matches)old.classList.add('is-leaving');
 // Destination fades over the still visible outgoing frame; no black interval.
 setPanel(next,true);setPanel(old,false);active=i;transitionUntil=performance.now()+(reduced.matches?0:820);setProgress();
 if(focused){next.tabIndex=-1;next.focus({preventScroll:true})}
 if(update)history.replaceState(null,'','#'+next.id);
 transition=setTimeout(()=>old.classList.remove('is-leaving'),reduced.matches?0:850);
}
function mode(){
 const should=media.matches;
 if(should===enabled)return;
 if(should){
  const hash=hashIndex();
  active=hash>=0?hash:panels.reduce((best,p,i)=>Math.abs(p.getBoundingClientRect().top)<Math.abs(panels[best].getBoundingClientRect().top)?i:best,0);
  enabled=true;root.classList.add('chapter-mode');panels.forEach((p,i)=>{p.classList.remove('is-leaving');setPanel(p,i===active)});window.scrollTo(0,0);setProgress();
 }else{
  enabled=false;root.classList.remove('chapter-mode');clearTimeout(transition);
  panels.forEach(p=>{p.classList.remove('is-active','is-leaving');p.inert=false;p.removeAttribute('aria-hidden')});
  requestAnimationFrame(()=>panels[active].scrollIntoView({behavior:'instant'}));
 }
}
window.addEventListener('wheel',e=>{
 if(!enabled||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 e.preventDefault();
 const now=performance.now();
 if(now-lastWheel>180){locked=false;acc=0}
 lastWheel=now;
 clearTimeout(unlockTimer);unlockTimer=setTimeout(()=>{locked=false;acc=0},210);
 if(locked||now<transitionUntil)return;
 acc+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
 if(Math.abs(acc)<28)return;
 const direction=Math.sign(acc);acc=0;locked=true;
 go(active+direction);
},{passive:false});
document.addEventListener('keydown',e=>{
 if(!enabled||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(e.key===' '&&e.target.closest('button,a'))return;
 let next=null;
 if(['ArrowDown','PageDown',' '].includes(e.key))next=active+(e.shiftKey&&e.key===' '?-1:1);
 else if(['ArrowUp','PageUp'].includes(e.key))next=active-1;
 else if(e.key==='Home')next=0;else if(e.key==='End')next=panels.length-1;
 if(next!==null){e.preventDefault();if(!e.repeat&&performance.now()>=transitionUntil)go(next)}
});
document.addEventListener('click',e=>{
 if(!enabled||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const a=e.target.closest('a[href^="#"]');if(!a)return;
 const i=panels.findIndex(p=>a.getAttribute('href')==='#'+p.id);if(i<0)return;
 e.preventDefault();go(i);
});
window.addEventListener('hashchange',()=>{const i=hashIndex();if(enabled&&i>=0)go(i,false)});
let touch=null;
window.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('.helmet-stage,button,a')){touch=null;return}touch={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
window.addEventListener('touchend',e=>{if(!touch)return;const p=e.changedTouches[0],dy=touch.y-p.clientY,dx=touch.x-p.clientX;touch=null;if(Math.abs(dy)>45&&Math.abs(dy)>Math.abs(dx)*1.3&&performance.now()>=transitionUntil)go(active+Math.sign(dy))},{passive:true});
window.addEventListener('touchcancel',()=>touch=null,{passive:true});
media.addEventListener?.('change',mode);mode();
})();