(()=>{
'use strict';
const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const toggle=document.getElementById('journey-motion'),canvas=document.createElement('canvas');
canvas.className='cursor-trail-canvas';canvas.setAttribute('aria-hidden','true');
const ctx=canvas.getContext('2d');if(!ctx)return;document.body.append(canvas);
// A compact optical comet: luminous nucleus, a fan of translucent gas filaments,
// and an analytic opacity gradient. No solid strokes or accumulating path.
const sprite=document.createElement('canvas');sprite.width=256;sprite.height=112;
const sc=sprite.getContext('2d'),pixels=sc.createImageData(256,112);
const hx=213,hy=56;
const gauss=(x,s)=>Math.exp(-.5*x*x/(s*s));
for(let y=0;y<112;y++)for(let x=0;x<256;x++){
 const k=(y*256+x)*4,dx=hx-x,dy=y-hy;
 const u=Math.max(0,Math.min(1,dx/210));
 let a=.96*gauss(dx,6.8)*gauss(dy,5.3)+.21*gauss(dx,12)*gauss(dy,11);
 if(dx>=0&&dx<=210){
  const fade=Math.pow(1-u,1.65)*Math.min(1,dx/5);
  const width=3.2+u*16;
  a+=.52*fade*gauss(dy,width);
  // Subtle asymmetric wisps, each with its own width and fading envelope.
  for(let j=0;j<5;j++){
   const bend=(j-2)*u*(3+u*9)+Math.sin(u*8+j*1.8)*u*2.5;
   a+=(.12+j%2*.035)*fade*gauss(dy-bend,1.3+u*2.1);
  }
 }
 pixels.data[k]=235;pixels.data[k+1]=243;pixels.data[k+2]=255;
 pixels.data[k+3]=Math.round(255*Math.min(1,a));
}
sc.putImageData(pixels,0,0);
let w=0,h=0,raf=0,last=null,head=null,prevFrame=0,angle=0,targetAngle=0,length=0,targetLength=0;
const allowed=()=>fine.matches&&!reduced.matches&&!document.hidden&&toggle?.getAttribute('aria-pressed')!=='true';
function reset(){if(raf)cancelAnimationFrame(raf);raf=0;last=head=null;prevFrame=0;length=targetLength=0;ctx.clearRect(0,0,w,h)}
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);reset()}
function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
function draw(now){
 raf=0;if(!allowed()||!head){reset();return}
 const dt=prevFrame?Math.min(.05,(now-prevFrame)/1000):.016;prevFrame=now;
 const idle=now-head.t,alpha=Math.pow(Math.max(0,1-idle/620),1.65);
 ctx.clearRect(0,0,w,h);
 if(alpha<.005){reset();return}
 const delta=Math.atan2(Math.sin(targetAngle-angle),Math.cos(targetAngle-angle));
 angle+=delta*(1-Math.exp(-dt*22));
 const desired=targetLength*Math.max(.48,1-idle/700);
 length+=(desired-length)*(1-Math.exp(-dt*18));
 ctx.save();ctx.translate(head.x,head.y);ctx.rotate(angle);
 ctx.globalAlpha=alpha*.9;
 const sx=Math.max(24,length)/210,sy=.46;
 ctx.drawImage(sprite,-hx*sx,-hy*sy,256*sx,112*sy);
 ctx.restore();schedule();
}
function move(e){
 if(e.pointerType==='touch'||!allowed())return;
 const now=performance.now(),x=e.clientX,y=e.clientY;
 if(!last||now-last.t>180){last={x,y,t:now};return}
 const dx=x-last.x,dy=y-last.y,dist=Math.hypot(dx,dy);if(dist<1.5)return;
 const speed=dist*1000/Math.max(10,now-last.t);
 targetAngle=Math.atan2(dy,dx);
 targetLength=Math.min(225,Math.max(115,105+speed*.085));
 if(!head){angle=targetAngle;length=targetLength}
 head={x,y,t:now};last={x,y,t:now};schedule();
}
window.addEventListener('pointermove',move,{passive:true});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)last=null},{passive:true});
window.addEventListener('blur',reset);window.addEventListener('resize',resize,{passive:true});
document.addEventListener('visibilitychange',reset);
for(const q of [fine,reduced])q.addEventListener?.('change',reset);
if(toggle)new MutationObserver(()=>{if(!allowed())reset()}).observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});
resize();
})();