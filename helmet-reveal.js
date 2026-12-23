(()=>{
'use strict';
const stage=document.querySelector('.helmet-stage'),svg=stage?.querySelector('svg'),base=document.getElementById('helmet-mask-base'),brushes=document.getElementById('helmet-mask-brushes'),toggle=stage?.querySelector('.helmet-toggle'),motion=document.getElementById('journey-motion');
if(!stage||!svg||!base||!brushes||!toggle)return;
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),ns='http://www.w3.org/2000/svg';
let spots=[],raf=0,last=0,hover=false,locked=false,level=.12;
function request(){if(!raf)raf=requestAnimationFrame(draw)}
function paused(){return reduce.matches||motion?.getAttribute('aria-pressed')==='true'}
function draw(now){
 raf=0;const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
 const target=locked?1:hover?.68:.12;
 level=paused()?target:level+(target-level)*(1-Math.exp(-dt*(hover||locked?1.8:2.7)));
 base.setAttribute('opacity',String(level));
 for(let i=spots.length-1;i>=0;i--){
  const s=spots[i],age=(now-s.t)/1000,life=1.8;
  if(age>=life){s.node.remove();spots.splice(i,1);continue}
  const opacity=hover?Math.min(1,age*14)*Math.pow(1-age/life,.6):Math.pow(1-age/life,2);
  s.node.setAttribute('opacity',String(opacity));
 }
 if(spots.length||Math.abs(level-target)>.002)request();else last=0;
}
function brush(e){
 if(paused()||locked||e.pointerType==='touch')return;
 const matrix=svg.getScreenCTM();if(!matrix)return;
 const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
 if(point.x<0||point.x>620||point.y<0||point.y>650)return;
 const previous=spots.at(-1);if(previous&&Math.hypot(point.x-previous.x,point.y-previous.y)<20)return;
 const node=document.createElementNS(ns,'circle');node.setAttribute('cx',point.x);node.setAttribute('cy',point.y);node.setAttribute('r','115');node.setAttribute('fill','url(#helmet-brush)');node.setAttribute('opacity','0');brushes.append(node);
 spots.push({node,x:point.x,y:point.y,t:performance.now()});if(spots.length>45)spots.shift().node.remove();request();
}
svg.addEventListener('pointerenter',()=>{hover=true;request()});
svg.addEventListener('pointermove',brush,{passive:true});
svg.addEventListener('pointerleave',()=>{hover=false;request()});
toggle.addEventListener('click',()=>{locked=!locked;toggle.setAttribute('aria-pressed',String(locked));toggle.dataset.pt=locked?'Desmontar capacete':'Montar capacete';toggle.dataset.en=locked?'Disassemble helmet':'Assemble helmet';toggle.textContent=document.documentElement.lang==='en'?toggle.dataset.en:toggle.dataset.pt;request()});
// Retain complete text at compact viewport sizes without page scrolling.
function fit(){
 const h=innerHeight,w=innerWidth;
 for(const id of ['nexus','forja','about']){
  const panel=document.getElementById(id),copy=panel?.querySelector(id==='about'?'.about-copy':':scope > div');if(!copy)continue;
  copy.style.transform='none';
  const available=id==='about'&&w<=760?Math.max(140,h*.48):h-118;
  const ratio=Math.min(1,available/Math.max(1,copy.offsetHeight));
  copy.style.transform=ratio<1?'scale('+ratio+')':'none';
  copy.style.transformOrigin=w<=760?'center bottom':id==='forja'?'right center':'left center';
 }
}
window.addEventListener('resize',fit,{passive:true});document.getElementById('lang')?.addEventListener('click',()=>requestAnimationFrame(fit));if(document.fonts)document.fonts.ready.then(fit);fit();
})();