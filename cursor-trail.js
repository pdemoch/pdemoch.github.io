(()=>{
  'use strict';
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.getElementById('journey-motion');
  const canvas=document.createElement('canvas');
  canvas.className='cursor-trail-canvas';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  document.body.append(canvas);
  const points=[], sparks=[];
  const maxPoints=180,maxSparks=55,lifetime=880;
  // Pre-render a soft Gaussian-like light cloud; no strokes or hard edges.
  const haze=document.createElement('canvas');haze.width=haze.height=128;
  const hc=haze.getContext('2d');
  const gradient=hc.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(220,240,255,.72)');
  gradient.addColorStop(.20,'rgba(177,218,255,.48)');
  gradient.addColorStop(.46,'rgba(132,187,250,.20)');
  gradient.addColorStop(.74,'rgba(105,156,232,.045)');
  gradient.addColorStop(1,'rgba(105,156,232,0)');
  hc.fillStyle=gradient;hc.fillRect(0,0,128,128);
  let w=0,h=0,raf=0,last=null,lastFrame=0,lastSpark=0;
  const allowed=()=>fine.matches&&!reduced.matches&&!document.hidden&&toggle?.getAttribute('aria-pressed')!=='true';
  function resize(){
    const dpr=Math.min(devicePixelRatio||1,2);
    w=innerWidth;h=innerHeight;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    reset();
  }
  function reset(){
    points.length=0;sparks.length=0;last=null;lastFrame=0;
    if(raf)cancelAnimationFrame(raf);raf=0;
    ctx.clearRect(0,0,w,h);
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
  function draw(now){
    raf=0;
    if(!allowed()){reset();return}
    const dt=lastFrame?Math.min(.04,(now-lastFrame)/1000):.016;
    lastFrame=now;
    while(points.length&&now-points[0].t>lifetime)points.shift();
    ctx.clearRect(0,0,w,h);
    // Diffuse emission: old light expands and fades rather than drawing a line.
    for(const p of points){
      const age=Math.max(0,Math.min(1,(now-p.t)/lifetime));
      const fade=Math.pow(1-age,2.7);
      const radius=13+age*17;
      const x=p.x+(p.driftX||0)*age*11;
      const y=p.y+(p.driftY||0)*age*11;
      ctx.globalAlpha=.29*fade;
      ctx.drawImage(haze,x-radius,y-radius,radius*2,radius*2);
    }
    const head=points[points.length-1];
    if(head){
      const alpha=Math.pow(Math.max(0,1-(now-head.t)/240),2);
      if(alpha>0){
        ctx.globalAlpha=.40*alpha;
        ctx.drawImage(haze,head.x-10,head.y-10,20,20);
      }
    }
    ctx.globalAlpha=1;
    // Sparse, tiny dust motes are left behind, not pushed into the image.
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i],age=(now-p.t)/p.life;
      if(age>=1){sparks.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const fade=(1-age)*(1-age);
      const radius=2+p.r*2+age*3;
      ctx.globalAlpha=.30*fade;
      ctx.drawImage(haze,p.x-radius,p.y-radius,radius*2,radius*2);
      ctx.globalAlpha=1;
    }
    if(points.length||sparks.length)schedule();else{lastFrame=0;last=null}
  }
  let chain=0;
  function move(e){
    if(e.pointerType==='touch'||!allowed())return;
    const now=performance.now(),x=e.clientX,y=e.clientY;
    if(!last||now-last.t>125||Math.hypot(x-last.x,y-last.y)>240){
      chain++;points.push({x,y,t:now,chain});last={x,y,t:now};schedule();return;
    }
    const dx=x-last.x,dy=y-last.y,dist=Math.hypot(dx,dy);
    if(dist<1)return;
    const steps=Math.min(18,Math.max(1,Math.ceil(dist/6)));
    for(let i=1;i<=steps;i++){
      const f=i/steps;points.push({x:last.x+dx*f,y:last.y+dy*f,t:now,chain,driftX:(Math.random()-.5)*.7,driftY:(Math.random()-.5)*.7});
    }
    if(points.length>maxPoints)points.splice(0,points.length-maxPoints);
    if(dist>7&&now-lastSpark>32){
      lastSpark=now;
      const n=dist>35?2:1;
      for(let i=0;i<n;i++){
        const k=Math.random(),angle=Math.atan2(dy,dx)+Math.PI+(Math.random()-.5)*1.4;
        const speed=8+Math.random()*17;
        sparks.push({x:last.x+dx*k,y:last.y+dy*k,t:now,life:480+Math.random()*300,r:.45+Math.random()*.65,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,color:Math.random()<.18?'255,215,169':'200,230,255'});
      }
      if(sparks.length>maxSparks)sparks.splice(0,sparks.length-maxSparks);
    }
    last={x,y,t:now};schedule();
  }
  window.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)last=null},{passive:true});
  window.addEventListener('blur',reset);
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('scroll',()=>{last=null},{passive:true});
  document.addEventListener('visibilitychange',reset);
  for(const query of [fine,reduced])query.addEventListener?.('change',reset);
  if(toggle)new MutationObserver(()=>{if(!allowed())reset()}).observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});
  resize();
})();