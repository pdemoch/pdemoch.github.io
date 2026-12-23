(()=>{
'use strict';
const palette={hero:[158,198,240],nexus:[103,212,205],forja:[239,175,117],about:[148,185,244]};
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
function begin(from,to){
 const canvas=document.createElement('canvas');canvas.className='cosmic-passage';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return null;
 const a=palette[from]||palette.hero,b=palette[to]||palette.hero,stars=[];
 let seed=8197;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function resetStar(s,initial=false){const angle=random()*Math.PI*2,r=.1+Math.sqrt(random())*.88;s.x=Math.cos(angle)*r;s.y=Math.sin(angle)*r;s.z=initial ? .08+random()*.92 : 1;s.b=.22+random()*.67;s.r=.45+random()*.8}
 for(let i=0;i<(matchMedia('(pointer:coarse)').matches?110:200);i++){const s={};resetStar(s,true);stars.push(s)}
 let raf=0,w=0,h=0,last=0,start=performance.now(),arrival=0,closed=false;
 function resize(){const d=Math.min(devicePixelRatio||1,1.25,1600/Math.max(1,innerWidth),1000/Math.max(1,innerHeight));w=Math.max(1,Math.round(innerWidth*d));h=Math.max(1,Math.round(innerHeight*d));canvas.width=w;canvas.height=h}
 function paint(now){
  raf=0;if(closed)return;
  if(document.hidden||window.Portfolio?.paused){canvas.style.opacity='0';return}
  const elapsed=now-start,dt=Math.min(45,last?now-last:16);last=now;
  const ap=arrival?clamp((now-arrival)/400):0;
  const speed=(.000045+.00105*ease(elapsed/650))*(1-.96*ease(ap));
  const mix=ease((elapsed-300)/800),rgb=a.map((v,i)=>Math.round(v+(b[i]-v)*mix));
  ctx.fillStyle='#030711';ctx.fillRect(0,0,w,h);
  const g=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.58);
  g.addColorStop(0,'rgba('+rgb.join(',')+',.20)');g.addColorStop(.38,'rgba('+rgb.join(',')+',.055)');g.addColorStop(1,'rgba(3,7,17,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const span=Math.min(w,h)*.52;ctx.lineCap='round';
  for(const s of stars){
   const old=s.z;s.z-=speed*dt;if(s.z<.045){resetStar(s);continue}
   const tail=Math.min(1.15,old+speed*(34+42*ease(elapsed/650)));
   const x=w*.5+s.x*span/s.z,y=h*.5+s.y*span/s.z;
   if(x< -80||x>w+80||y< -80||y>h+80){resetStar(s);continue}
   ctx.strokeStyle='rgba(218,235,255,'+(s.b*(.25+.75*(1-s.z))).toFixed(3)+')';ctx.lineWidth=s.r*(.75+.55*(1-s.z));
   ctx.beginPath();ctx.moveTo(w*.5+s.x*span/tail,h*.5+s.y*span/tail);ctx.lineTo(x+.2,y+.2);ctx.stroke();
  }
  if(!closed&&(!arrival||ap<1))raf=requestAnimationFrame(paint);
 }
 resize();document.body.append(canvas);paint(start);
 canvas.getBoundingClientRect();canvas.classList.add('is-covering');
 window.addEventListener('resize',resize,{passive:true});
 return {
  arrive(){if(closed)return;arrival=performance.now();canvas.classList.remove('is-covering');canvas.classList.add('is-arriving');if(!raf&&!document.hidden&&!window.Portfolio?.paused)raf=requestAnimationFrame(paint)},
  dispose(){if(closed)return;closed=true;if(raf)cancelAnimationFrame(raf);window.removeEventListener('resize',resize);canvas.remove();canvas.width=canvas.height=1}
 };
}
window.CosmicPassage={begin};
})();