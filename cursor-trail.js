(()=>{
'use strict';
const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const toggle=document.getElementById('journey-motion'),canvas=document.createElement('canvas');
canvas.className='cursor-trail-canvas';canvas.setAttribute('aria-hidden','true');
const ctx=canvas.getContext('2d');if(!ctx)return;document.body.append(canvas);
const glow=document.createElement('canvas');glow.width=glow.height=96;const gc=glow.getContext('2d');
const g=gc.createRadialGradient(48,48,0,48,48,48);
g.addColorStop(0,'rgba(245,251,255,.9)');g.addColorStop(.16,'rgba(207,235,255,.58)');g.addColorStop(.4,'rgba(138,193,255,.22)');g.addColorStop(.72,'rgba(100,157,225,.055)');g.addColorStop(1,'rgba(100,157,225,0)');
gc.fillStyle=g;gc.fillRect(0,0,96,96);
let w=0,h=0,raf=0,points=[],last=null,chain=0,head=null;
const lifetime=760,limit=230;
const allowed=()=>fine.matches&&!reduced.matches&&!document.hidden&&toggle?.getAttribute('aria-pressed')!=='true';
function reset(){if(raf)cancelAnimationFrame(raf);raf=0;points=[];last=head=null;ctx.clearRect(0,0,w,h)}
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);reset()}
function queue(){if(!raf)raf=requestAnimationFrame(draw)}
function stamp(x,y,rx,ry,angle,alpha){
 if(alpha<.003)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(glow,-rx,-ry,rx*2,ry*2);ctx.restore();
}
function draw(now){
 raf=0;if(!allowed()){reset();return}
 ctx.clearRect(0,0,w,h);
 points=points.filter(p=>now-p.t<lifetime&&head&&p.chain===head.chain&&head.dist-p.dist<=limit);
 if(!points.length){reset();return}
 // Oldest light first. Every sample has the local tangent of the real mouse path.
 for(const p of points){
  const age=Math.max(0,(now-p.t)/lifetime),u=Math.max(0,Math.min(1,(head.dist-p.dist)/limit));
  const fade=Math.pow(1-age,1.7)*Math.pow(1-u,1.65);
  const width=5+u*11+age*3,angle=p.angle,nx=-Math.sin(angle),ny=Math.cos(angle);
  stamp(p.x,p.y,7+u*7,width,angle,.24*fade);
  for(let k=-2;k<=2;k++){
   const offset=k*u*(1.8+u*3.2)+Math.sin(p.dist*.065+k*2)*u*1.4;
   stamp(p.x+nx*offset,p.y+ny*offset,5+u*4,1.2+u*1.8,angle,(k===0?.27:.105)*fade);
  }
 }
 if(head){const a=Math.pow(Math.max(0,1-(now-head.t)/230),1.6);stamp(head.x,head.y,9,6,head.angle,a*.76);stamp(head.x,head.y,4,3,head.angle,a*.95)}
 if(points.length)queue();
}
function move(e){
 if(e.pointerType==='touch'||!allowed())return;
 const x=e.clientX,y=e.clientY,now=performance.now();
 if(!last||now-last.t>170||Math.hypot(x-last.x,y-last.y)>300){chain++;points=[];last={x,y,t:now,dist:0,chain};head=null;return}
 const dx=x-last.x,dy=y-last.y,d=Math.hypot(dx,dy);if(d<1.5)return;
 const angle=Math.atan2(dy,dx),steps=Math.min(100,Math.max(1,Math.ceil(d/3.2)));
 for(let i=1;i<=steps;i++){const f=i/steps;points.push({x:last.x+dx*f,y:last.y+dy*f,t:last.t+(now-last.t)*f,dist:last.dist+d*f,angle,chain})}
 head={x,y,t:now,dist:last.dist+d,angle,chain};last=head;
 if(points.length>160)points.splice(0,points.length-160);queue();
}
window.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerout',e=>{if(!e.relatedTarget)last=null},{passive:true});window.addEventListener('blur',reset);window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',reset);
for(const q of [fine,reduced])q.addEventListener?.('change',reset);
if(toggle)new MutationObserver(()=>{if(!allowed())reset()}).observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});resize();
})();