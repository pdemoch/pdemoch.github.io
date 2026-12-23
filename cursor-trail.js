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
  const maxPoints=100,maxSparks=70, lifetime=530;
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
    ctx.lineCap='round';ctx.lineJoin='round';
    // A tapered, continuous tail follows the actual pointer path.
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(a.chain!==b.chain)continue;
      const age=Math.max(0,1-(now-b.t)/lifetime);
      const fade=age*age;
      const width=.55+2.25*fade;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.strokeStyle='rgba(130,195,255,'+(.12*fade)+')';
      ctx.lineWidth=width*3.1;ctx.stroke();
      ctx.strokeStyle='rgba(192,222,255,'+(.40*fade)+')';
      ctx.lineWidth=width*1.5;ctx.stroke();
      ctx.strokeStyle='rgba(250,253,255,'+(.75*fade)+')';
      ctx.lineWidth=width*.65;ctx.stroke();
    }
    // A small luminous nucleus fades when the mouse stops.
    const head=points[points.length-1];
    if(head){
      const alpha=Math.max(0,1-(now-head.t)/210);
      if(alpha>0){
        const g=ctx.createRadialGradient(head.x,head.y,0,head.x,head.y,8);
        g.addColorStop(0,'rgba(255,255,255,'+(.85*alpha)+')');
        g.addColorStop(.2,'rgba(220,240,255,'+(.42*alpha)+')');
        g.addColorStop(1,'rgba(130,190,255,0)');
        ctx.fillStyle=g;ctx.fillRect(head.x-8,head.y-8,16,16);
      }
    }
    // Sparse, tiny dust motes are left behind, not pushed into the image.
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i],age=(now-p.t)/p.life;
      if(age>=1){sparks.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const fade=(1-age)*(1-age);
      ctx.fillStyle='rgba('+p.color+','+(.65*fade)+')';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.45+.55*(1-age)),0,Math.PI*2);ctx.fill();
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
    const steps=Math.min(18,Math.max(1,Math.ceil(dist/5)));
    for(let i=1;i<=steps;i++){
      const f=i/steps;points.push({x:last.x+dx*f,y:last.y+dy*f,t:now,chain});
    }
    if(points.length>maxPoints)points.splice(0,points.length-maxPoints);
    if(dist>7&&now-lastSpark>32){
      lastSpark=now;
      const n=dist>35?2:1;
      for(let i=0;i<n;i++){
        const k=Math.random(),angle=Math.atan2(dy,dx)+Math.PI+(Math.random()-.5)*1.4;
        const speed=8+Math.random()*17;
        sparks.push({x:last.x+dx*k,y:last.y+dy*k,t:now,life:260+Math.random()*260,r:.45+Math.random()*.65,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,color:Math.random()<.18?'255,215,169':'200,230,255'});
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