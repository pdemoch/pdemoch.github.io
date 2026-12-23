(()=>{
'use strict';
const stage=document.querySelector('.helmet-stage');if(!stage)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),motion=document.getElementById('journey-motion');
const load=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src});
Promise.all([load('assets/portrait.webp'),load('assets/astronaut.webp')]).then(([portrait,suit])=>{
 const shell=document.createElement('div');shell.className='portrait-reveal';
 const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Retrato de Philipe com traje de astronauta interativo');
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const W=suit.naturalWidth,H=suit.naturalHeight;canvas.width=W;canvas.height=H;
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;const mx=mask.getContext('2d');
 const overlay=document.createElement('canvas');overlay.width=W;overlay.height=H;const ox=overlay.getContext('2d');
 const under=document.createElement('canvas');under.width=W;under.height=H;const ux=under.getContext('2d');
 if(portrait.naturalWidth!==W||portrait.naturalHeight!==H)throw Error('Unaligned asset dimensions');canvas.style.aspectRatio=W+'/'+H;
 const toggle=document.createElement('button');toggle.type='button';toggle.className='helmet-toggle';toggle.setAttribute('aria-pressed','false');
 const hint=document.createElement('small');hint.className='helmet-hint';hint.dataset.pt='Passe o cursor para revelar o retrato';hint.dataset.en='Move the cursor to reveal the portrait';
 shell.append(canvas);stage.replaceChildren(shell,toggle,hint);stage.classList.add('photographic-helmet');
 let spots=[],last=null,raf=0,whole=false,hover=false;
 const isPaused=()=>reduced.matches||motion?.getAttribute('aria-pressed')==='true';
 const text=()=>{toggle.dataset.pt=whole?'Restaurar traje':'Revelar retrato';toggle.dataset.en=whole?'Restore suit':'Reveal portrait';const en=document.documentElement.lang==='en';toggle.textContent=en?toggle.dataset.en:toggle.dataset.pt;hint.textContent=en?hint.dataset.en:hint.dataset.pt;toggle.setAttribute('aria-pressed',String(whole))};
 const queue=()=>{if(!raf)raf=requestAnimationFrame(draw)};
 function draw(now){
  raf=0;mx.clearRect(0,0,W,H);
  if(whole){mx.fillStyle='#fff';mx.fillRect(0,0,W,H)}else{
   spots=spots.filter(s=>now-s.t<2300);
   for(const s of spots){const age=(now-s.t)/2300;const a=Math.min(1,(now-s.t)/100)*Math.pow(1-age,.75);const r=W*.125*(1+age*.35);
    const g=mx.createRadialGradient(s.x,s.y,0,s.x,s.y,r);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(.48,'rgba(255,255,255,'+(a*.93)+')');g.addColorStop(1,'rgba(255,255,255,0)');mx.fillStyle=g;mx.fillRect(s.x-r,s.y-r,r*2,r*2);
   }
  }
  // Complementary alpha masks prevent clothing/hair leaking outside the intact suit.
  ux.globalCompositeOperation='source-over';ux.clearRect(0,0,W,H);ux.drawImage(portrait,0,0,W,H);ux.globalCompositeOperation='destination-in';ux.drawImage(mask,0,0);ux.globalCompositeOperation='source-over';
  ox.globalCompositeOperation='source-over';ox.clearRect(0,0,W,H);ox.drawImage(suit,0,0,W,H);ox.globalCompositeOperation='destination-out';ox.drawImage(mask,0,0);ox.globalCompositeOperation='source-over';
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);ctx.drawImage(overlay,0,0);ctx.globalCompositeOperation='lighter';ctx.drawImage(under,0,0);ctx.globalCompositeOperation='source-over';
  if(spots.length&&!whole)queue();
 }
 function brush(e){if(whole||isPaused())return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(x<0||y<0||x>W||y>H)return;const now=performance.now();
 if(last&&now-last.t<150){const d=Math.hypot(x-last.x,y-last.y);if(d<12)return;const n=Math.min(15,Math.ceil(d/(W*.025)));for(let j=1;j<=n;j++)spots.push({x:last.x+(x-last.x)*j/n,y:last.y+(y-last.y)*j/n,t:now})}else spots.push({x,y,t:now});
 last={x,y,t:now};if(spots.length>100)spots.splice(0,spots.length-100);queue();
 }
 canvas.addEventListener('pointermove',brush,{passive:true});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);brush(e)}});
 canvas.addEventListener('pointerleave',()=>{last=null});canvas.addEventListener('pointerup',()=>{last=null});canvas.addEventListener('pointercancel',()=>{last=null});
 toggle.addEventListener('click',()=>{whole=!whole;spots=[];text();queue()});
 if(motion)new MutationObserver(()=>{if(isPaused()){spots=[];last=null;queue()}}).observe(motion,{attributes:true,attributeFilter:['aria-pressed']});
 text();queue();
}).catch(()=>console.info('Portrait assets not yet available; retaining vector helmet.'));
})();