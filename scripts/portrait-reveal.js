(()=>{
'use strict';
const stage=document.querySelector('.helmet-stage');if(!stage)return;
const app=window.Portfolio;if(!app)return;let started=false;
const load=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src});
function init(){if(started||app.travelling||app.active!=='about')return;started=true;Promise.all([load('assets/portrait.webp'),load('assets/astronaut.webp')]).then(async ([portrait,suit])=>{
 if(app.travelling||app.active!=='about'){started=false;return}
 let sliceStart=performance.now();
 const checkpoint=async()=>{if(performance.now()-sliceStart>=5){await new Promise(r=>setTimeout(r,0));sliceStart=performance.now()}if(app.travelling||app.active!=='about')throw Error('cancelled')};
 const shell=document.createElement('div');shell.className='portrait-reveal';
 const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Retrato de Philipe com traje de astronauta interativo');
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const W=suit.naturalWidth,H=suit.naturalHeight;canvas.width=W;canvas.height=H;
 const mask=document.createElement('canvas');const M=Math.min(384,W);mask.width=M;mask.height=Math.round(H*M/W);const N=mask.height;const mx=mask.getContext('2d',{willReadFrequently:true});
 const brushSprite=document.createElement('canvas');brushSprite.width=brushSprite.height=192;
 const bx=brushSprite.getContext('2d'),bd=bx.createImageData(192,192);
 const clamp=v=>Math.max(0,Math.min(1,v));const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 for(let y=0;y<192;y++){if(y%8===0)await checkpoint();for(let x=0;x<192;x++){
  const u=(x-96)/96,v=(y-96)/96,d=Math.hypot(u,v),theta=Math.atan2(v,u);
  const noise=.055*Math.sin(u*17+Math.cos(v*11)*2)+.045*Math.cos(v*29+u*12)+.022*Math.sin((u+v)*61)+.035*Math.sin(theta*9+d*21);
  const a=smooth((.95-d+noise)/.32),i=(y*192+x)*4;bd.data[i]=bd.data[i+1]=bd.data[i+2]=255;bd.data[i+3]=Math.round(a*255);
 }}
 bx.putImageData(bd,0,0);
 const edge=document.createElement('canvas');edge.width=M;edge.height=N;const ex=edge.getContext('2d'),ed=ex.createImageData(M,N);
 const veins=new Float32Array(M*N),noise=new Float32Array(M*N),bandLUT=Float32Array.from({length:256},(_,i)=>Math.exp(-Math.pow((i/255-.48)/.115,2)));
 for(let y=0;y<N;y++){if(y%8===0)await checkpoint();for(let x=0;x<M;x++){const j=y*M+x,h=Math.sin(x*127.1+y*311.7)*43758.5453;noise[j]=h-Math.floor(h);veins[j]=.22+.78*Math.pow(.5+.5*Math.sin(x*.73+y*.49+Math.sin(y*.2)*3),7)}}
 const glows=document.createElement('canvas');glows.width=W;glows.height=H;const gx=glows.getContext('2d');
 const overlay=document.createElement('canvas');overlay.width=W;overlay.height=H;const ox=overlay.getContext('2d');
 const under=document.createElement('canvas');under.width=W;under.height=H;const ux=under.getContext('2d');
 if(portrait.naturalWidth!==W||portrait.naturalHeight!==H)throw Error('Unaligned asset dimensions');canvas.style.aspectRatio=W+'/'+H;
 const toggle=document.createElement('button');toggle.type='button';toggle.className='helmet-toggle';toggle.setAttribute('aria-pressed','false');
 const hint=document.createElement('small');hint.className='helmet-hint';hint.dataset.pt='Passe o cursor para revelar o retrato';hint.dataset.en='Move the cursor to reveal the portrait';
 shell.append(canvas);stage.replaceChildren(shell,toggle,hint);stage.classList.add('photographic-helmet');
 let spots=[],last=null,raf=0,whole=false,lastDraw=0;
 const isPaused=()=>app.paused||app.travelling;
 const text=()=>{toggle.dataset.pt=whole?'Restaurar traje':'Revelar retrato';toggle.dataset.en=whole?'Restore suit':'Reveal portrait';const en=document.documentElement.lang==='en';toggle.textContent=en?toggle.dataset.en:toggle.dataset.pt;hint.textContent=en?hint.dataset.en:hint.dataset.pt;toggle.setAttribute('aria-pressed',String(whole))};
 const queue=()=>{if(!raf&&!app.travelling&&app.active==='about')raf=requestAnimationFrame(draw)};
 function draw(now){
  raf=0;if(app.travelling||app.active!=='about')return;if(spots.length&&now-lastDraw<30){queue();return}lastDraw=now;mx.clearRect(0,0,M,N);mx.globalAlpha=1;
  if(whole){mx.fillStyle='#fff';mx.fillRect(0,0,M,N)}else{
   spots=spots.filter(s=>now-s.t<2300);
   for(const s of spots){const age=(now-s.t)/2300;const a=Math.min(1,(now-s.t)/100)*Math.pow(1-age,.75);const r=W*.125*(1+age*.35);
    const z=r*M/W;mx.globalAlpha=a;mx.drawImage(brushSprite,s.x*M/W-z,s.y*N/H-z,z*2,z*2);
   }
  }
  // Complementary alpha masks prevent clothing/hair leaking outside the intact suit.
  ux.globalCompositeOperation='source-over';ux.clearRect(0,0,W,H);ux.drawImage(portrait,0,0,W,H);ux.globalCompositeOperation='destination-in';ux.drawImage(mask,0,0,W,H);ux.globalCompositeOperation='source-over';
  ox.globalCompositeOperation='source-over';ox.clearRect(0,0,W,H);ox.drawImage(suit,0,0,W,H);ox.globalCompositeOperation='destination-out';ox.drawImage(mask,0,0,W,H);ox.globalCompositeOperation='source-over';
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);ctx.drawImage(overlay,0,0);ctx.globalCompositeOperation='lighter';ctx.drawImage(under,0,0);ctx.globalCompositeOperation='source-over';
  // A luminous irregular dissociation front, clipped to the actual suit silhouette.
  if(spots.length&&!whole){
   mx.globalAlpha=1;const md=mx.getImageData(0,0,M,N).data;
   for(let y=0;y<N;y++)for(let x=0;x<M;x++){
    const i=(y*M+x)*4,a=md[i+3]/255;
    const band=bandLUT[md[i+3]],n=noise[i/4],vein=veins[i/4];
    if(band<.004){ed.data[i+3]=0;continue}
    const spark=n>.976?(.5+.5*Math.sin(now*.005+n*104))*.95:0;
    ed.data[i]=spark>.5?245:85;ed.data[i+1]=spark>.5?220:175;ed.data[i+2]=255;ed.data[i+3]=Math.round(255*clamp(band*(vein*.46+spark)));
   }
   ex.putImageData(ed,0,0);
   gx.globalCompositeOperation='source-over';gx.clearRect(0,0,W,H);gx.drawImage(edge,0,0,W,H);
   gx.globalCompositeOperation='destination-in';gx.drawImage(suit,0,0,W,H);gx.globalCompositeOperation='source-over';
   ctx.globalCompositeOperation='lighter';ctx.drawImage(glows,0,0);ctx.globalCompositeOperation='source-over';
  }
  if(spots.length&&!whole)queue();
 }
 function brush(e){if(whole||isPaused())return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(x<0||y<0||x>W||y>H)return;const now=performance.now();
 if(last&&now-last.t<150){const d=Math.hypot(x-last.x,y-last.y);if(d<12)return;const n=Math.min(15,Math.ceil(d/(W*.025)));for(let j=1;j<=n;j++)spots.push({x:last.x+(x-last.x)*j/n,y:last.y+(y-last.y)*j/n,t:now})}else spots.push({x,y,t:now});
 last={x,y,t:now};if(spots.length>100)spots.splice(0,spots.length-100);queue();
 }
 canvas.addEventListener('pointermove',brush,{passive:true});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);brush(e)}});
 canvas.addEventListener('pointerleave',()=>{last=null});canvas.addEventListener('pointerup',()=>{last=null});canvas.addEventListener('pointercancel',()=>{last=null});
 toggle.addEventListener('click',()=>{whole=!whole;spots=[];text();queue()});
 app.subscribe(()=>{if(app.active!=='about'||isPaused()){spots=[];last=null;if(raf)cancelAnimationFrame(raf);raf=0;}if(app.active==='about'){text();queue()}});
 text();queue();
}).catch(e=>{started=false;if(e.message==='cancelled'){init();return}console.info('Static astronaut fallback:',e.message)});}
app.subscribe(init);init();
})();