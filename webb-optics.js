(()=> {
 if(!matchMedia('(hover: hover) and (pointer: fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const root='https://cdn.esawebb.org/archives/images/';
 const configs=[
 {host:document.querySelector('.hero'),url:root+'publicationjpg/weic2205a.jpg',position:.65,zoom:1.8},
 ...Array.from(document.querySelectorAll('.project-photo img'),img=>({host:img.parentElement,url:img.src,position:img.closest('.forja') ? .3 : .7,zoom:img.closest('.forja')?1.45:1.8}))
 ];
 for(const cfg of configs){
  const {host,url,zoom}=cfg;if(!host)continue;
  const image=new Image();let loaded=false,inside=false,px=0,py=0,frame=0;
  const lens=document.createElement('div');lens.className='webb-optics';lens.setAttribute('aria-hidden','true');
  const surface=document.createElement('div');surface.className='webb-optics-surface';lens.append(surface);host.append(lens);
  image.onload=()=>{loaded=true;surface.style.backgroundImage='url("'+image.src+'")';if(inside)draw()};
  image.onerror=()=>{lens.classList.remove('visible')};
  function draw(){frame=0;if(!inside||!loaded)return;
   const rect=host.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   const x=px-rect.left,y=py-rect.top;
   if(x<0||y<0||x>w||y>h){hide();return}
   const size=Math.min(340,Math.max(190,Math.min(w,h)*.42));
   const ratio=image.naturalWidth/image.naturalHeight,iw=Math.max(w,h*ratio),ih=iw/ratio;
   const pos=host.classList.contains('hero')&&innerWidth<=760 ? .62 : cfg.position;
   const ox=(w-iw)*pos,oy=(h-ih)*.5;
   const sx=Math.max(0,Math.min(iw,x-ox)),sy=Math.max(0,Math.min(ih,y-oy));
   // The source point beneath the pointer is centered in the magnifier.
   lens.style.width=lens.style.height=size+'px';lens.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
   surface.style.backgroundSize=(iw*zoom)+'px '+(ih*zoom)+'px';
   surface.style.backgroundPosition=(size/2-sx*zoom)+'px '+(size/2-sy*zoom)+'px';
   lens.classList.add('visible');
  }
  function hide(){inside=false;lens.classList.remove('visible');if(frame)cancelAnimationFrame(frame);frame=0}
  host.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.target.closest('a,button,.hero-copy')){hide();return}
   inside=true;px=e.clientX;py=e.clientY;if(!image.src)image.src=url;if(!frame)frame=requestAnimationFrame(draw);
  },{passive:true});
  host.addEventListener('pointerleave',hide,{passive:true});window.addEventListener('scroll',hide,{passive:true});window.addEventListener('blur',hide);
 }
})();