(()=>{const mq=matchMedia('(prefers-reduced-motion: reduce)');if(mq.matches)return;const scenes=[];
// Pointer input is independent of page scrolling and never intercepts links or gestures.
const pointer={x:0,y:0,vx:0,vy:0,last:0,active:false};
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const now=performance.now(),dt=Math.max(12,now-pointer.last);
 const valid=pointer.active&&dt<160;
 pointer.vx=valid?Math.max(-1200,Math.min(1200,(e.clientX-pointer.x)*1000/dt)):0;
 pointer.vy=valid?Math.max(-1200,Math.min(1200,(e.clientY-pointer.y)*1000/dt)):0;
 pointer.x=e.clientX;pointer.y=e.clientY;pointer.last=now;pointer.active=true;
},{passive:true});
function clearPointer(){pointer.active=false;pointer.vx=pointer.vy=0}
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clearPointer()},{passive:true});
window.addEventListener('blur',clearPointer);
const debug=new URLSearchParams(location.search).has('debug');const statuses=new Map();let panel;function state(host,status){host.dataset.motion=status;statuses.set(host.closest('section')?.id||host.id||'hero',status);if(debug){if(!panel){panel=document.createElement('pre');panel.style.cssText='position:fixed;bottom:12px;left:12px;z-index:100;background:#080a0eee;color:#fff;padding:12px;font:12px/1.5 monospace;pointer-events:none;max-width:90vw;white-space:pre-wrap';document.body.append(panel)}panel.textContent='Matter Flow v5 · interactive\n'+Array.from(statuses,([k,v])=>k+': '+v).join('\n')}}const button=document.getElementById('journey-motion');const vertex='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';const fragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D photo,mask,flowMap,matter,gasLayer;
uniform vec2 crop,center,texel;
uniform float t,strength,flowSpeed,matterGain;
uniform vec4 cursor;
uniform vec2 cursorVelocity;
vec2 safeUV(vec2 p){return clamp(p,texel,1.-texel);}
vec3 detail(vec2 p){p=safeUV(p);return texture2D(matter,p).rgb-texture2D(gasLayer,p).rgb;}
// Two staggered cycles: each sample has zero weight when its position resets.
vec3 advect(vec2 q,vec2 v,float phase,bool fine){
 float a=fract(phase),b=fract(phase+.5);
 float w=sin(a*3.14159265);w*=w;
 vec2 x=safeUV(q-v*(a-.5)),y=safeUV(q-v*(b-.5));
 if(fine)return mix(detail(y),detail(x),w);
 return mix(texture2D(gasLayer,y).rgb,texture2D(gasLayer,x).rgb,w);
}
void main(){
 vec2 q=(vec2(uv.x,1.-uv.y)-.5)*crop+center;
 vec3 base=texture2D(photo,q).rgb;
 vec3 m=texture2D(mask,q).rgb;
 vec3 f=texture2D(flowMap,q).rgb;
 vec2 tangent=(f.rg*2.-1.);
 vec2 drift=vec2(.23,.12)*vec2(texel.x/texel.y,1.);
 vec2 v=tangent*.8+drift;
 float edge=smoothstep(0.,.025,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
 float protect=1.-m.r;
 vec2 gasV=v*vec2(texel.x/texel.y,1.)*.048*strength*edge;
 vec2 dustV=v*vec2(texel.x/texel.y,1.)*.035*strength*edge;
 // Smooth local wake in screen space: no extra particles, lens or full-frame parallax.
 vec2 screen=vec2(uv.x,1.-uv.y);
 vec2 d=(screen-cursor.xy)*vec2(cursor.w,1.);
 float falloff=1.-smoothstep(0.,.23,length(d));
 falloff*=falloff*cursor.z*edge;
 vec2 curl=vec2(-d.y,d.x)*.055;
 vec2 wake=(cursorVelocity*.025+curl)*falloff;
 vec2 shift=wake*vec2(crop.x/cursor.w,crop.y);
 vec3 gas=advect(safeUV(q-shift*.65),gasV,t*.075*flowSpeed,false)-texture2D(gasLayer,q).rgb;
 vec3 dust=advect(safeUV(q-shift),dustV,t*.14*flowSpeed,true)-detail(q);
 // Move only image-derived matter; the original star field stays registered.
 vec3 result=base+protect*(gas*m.b*.86+dust*m.g*.9)*matterGain;
 float flicker=sin(t*.38+sin(q.x*183.+q.y*231.)*5.);
 result+=base*m.r*.025*flicker;
 gl_FragColor=vec4(clamp(result,0.,1.),1.);
}
`;
function masks(img){
 const c=document.createElement('canvas'),scale=Math.min(1,1600/img.naturalWidth,1200/img.naturalHeight);
 c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const x=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height;
 x.drawImage(img,0,0,w,h);const d=x.getImageData(0,0,w,h),l=new Float32Array(w*h),stars=new Float32Array(w*h),coarse=new Float32Array(w*h);
 const clamp=v=>Math.max(0,Math.min(1,v));
 const at=(arr,a,b)=>arr[Math.max(0,Math.min(h-1,b))*w+Math.max(0,Math.min(w-1,a))];
 for(let i=0;i<l.length;i++){const k=i*4;l[i]=(.2126*d.data[k]+.7152*d.data[k+1]+.0722*d.data[k+2])/255}
 for(let y=0;y<h;y++)for(let j=0;j<w;j++){
  const i=y*w+j,v=l[i];
  const b=(at(l,j-4,y)+at(l,j+4,y)+at(l,j,y-4)+at(l,j,y+4))*.25;
  stars[i]=clamp((v-b-.045)*8)*clamp((v-.42)*3.5);
 }
 function canvas(){const n=document.createElement('canvas');n.width=w;n.height=h;return n}
 const mask=canvas(),flow=canvas(),matter=canvas(),gas=canvas();
 const mx=mask.getContext('2d'),fx=flow.getContext('2d'),tx=matter.getContext('2d'),gx=gas.getContext('2d');
 const m=mx.createImageData(w,h),f=fx.createImageData(w,h),p=tx.createImageData(w,h);
 // Remove point highlights from moving textures using a local background estimate.
 for(let y=0;y<h;y++)for(let j=0;j<w;j++){
  const i=y*w+j,k=i*4;
  let star=Math.max(stars[i],.85*Math.max(at(stars,j-2,y),at(stars,j+2,y),at(stars,j,y-2),at(stars,j,y+2),at(stars,j-2,y-2),at(stars,j+2,y+2),at(stars,j-2,y+2),at(stars,j+2,y-2)));
  const left=4*(y*w+Math.max(0,j-7)),right=4*(y*w+Math.min(w-1,j+7)),up=4*(Math.max(0,y-7)*w+j),down=4*(Math.min(h-1,y+7)*w+j);
  for(let z=0;z<3;z++){const bg=(d.data[left+z]+d.data[right+z]+d.data[up+z]+d.data[down+z])*.25;p.data[k+z]=d.data[k+z]*(1-star)+bg*star}
  p.data[k+3]=255;m.data[k]=255*star;
  const sat=(Math.max(d.data[k],d.data[k+1],d.data[k+2])-Math.min(d.data[k],d.data[k+1],d.data[k+2]))/255;
  const colored=clamp(sat*2.8)*clamp(l[i]*4);
  m.data[k+1]=255*colored;m.data[k+2]=255*colored*.9;m.data[k+3]=255;
  coarse[i]=(.2126*p.data[k]+.7152*p.data[k+1]+.0722*p.data[k+2])/255;
 }
 tx.putImageData(p,0,0);mx.putImageData(m,0,0);
 // Low-frequency matter layer, without global blur of the final photograph.
 const small=document.createElement('canvas');small.width=Math.max(1,Math.round(w/12));small.height=Math.max(1,Math.round(h/12));small.getContext('2d').drawImage(matter,0,0,small.width,small.height);gx.imageSmoothingEnabled=true;gx.imageSmoothingQuality='high';gx.drawImage(small,0,0,w,h);
 const smooth=gx.getImageData(0,0,w,h).data;
 for(let i=0;i<coarse.length;i++)coarse[i]=(.2126*smooth[i*4]+.7152*smooth[i*4+1]+.0722*smooth[i*4+2])/255;
 // Tangent to broad luminance contours, blended with a continuous drift.
 for(let y=0;y<h;y++)for(let j=0;j<w;j++){
  const k=(y*w+j)*4,dx=at(coarse,j+12,y)-at(coarse,j-12,y),dy=at(coarse,j,y+12)-at(coarse,j,y-12);
  const len=Math.sqrt(dx*dx+dy*dy+.018);
  f.data[k]=127.5*(1+Math.max(-1,Math.min(1,-dy/len+.22)));
  f.data[k+1]=127.5*(1+Math.max(-1,Math.min(1,dx/len+.12)));
  f.data[k+2]=0;f.data[k+3]=255;
 }
 fx.putImageData(f,0,0);return {mask,flow,matter,gas};
}
function setup(host,url,pos,strength,flowSpeed,matterGain){if(!host)return;state(host,'loading local image');const img=new Image();let remote=false;img.crossOrigin='anonymous';img.onload=()=>{let c;state(host,remote?'preparing remote image':'preparing local image');try{const layers=masks(img);c=document.createElement('canvas');c.className='photo-reconstruction';c.setAttribute('aria-hidden','true');const gl=c.getContext('webgl',{alpha:false,antialias:false});if(!gl)throw Error('WebGL unavailable');function compile(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);function texture(source,unit,name){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.uniform1i(gl.getUniformLocation(p,name),unit)}texture(img,0,'photo');texture(layers.mask,1,'mask');texture(layers.flow,2,'flowMap');texture(layers.matter,3,'matter');texture(layers.gas,4,'gasLayer');if(gl.getError()!==gl.NO_ERROR)throw Error('texture');const u=Object.fromEntries(['crop','center','t','texel','strength','flowSpeed','matterGain','cursor','cursorVelocity'].map(k=>[k,gl.getUniformLocation(p,k)]));gl.uniform2f(u.texel,1/layers.mask.width,1/layers.mask.height);gl.uniform1f(u.strength,strength);gl.uniform1f(u.flowSpeed,flowSpeed);gl.uniform1f(u.matterGain,matterGain);host.append(c);const s={host,c,gl,u,ratio:img.naturalWidth/img.naturalHeight,pos,visible:true,failed:false,mouse:{x:.5,y:.5,a:0,vx:0,vy:0}};scenes.push(s);c.addEventListener('webglcontextlost',()=>{s.failed=true;c.classList.remove('ready');state(host,'WebGL context lost')});if('IntersectionObserver'in window)new IntersectionObserver(e=>s.visible=e[0].isIntersecting).observe(host)}catch(e){c?.remove();state(host,'static fallback: '+e.message);console.warn('Photographic fallback',e)}};img.onerror=()=>{if(!remote){remote=true;state(host,'local unavailable; loading ESA');img.src=url}else state(host,'static fallback: image/CORS blocked')};img.src='assets/webb/'+url.split('/').pop()}
setup(document.querySelector('.hero'),'https://cdn.esawebb.org/archives/images/screen/weic2205a.jpg',.65,1.35,1.3,1.2);document.querySelectorAll('.project-photo img').forEach(i=>setup(i.parentElement,i.src,i.closest('.forja') ? .3 : .7,i.closest('.forja') ? 1.0 : 1.7,i.closest('.forja') ? 1.0 : 1.25,i.closest('.forja') ? 1.0 : 1.2));let last=0,t=0;function frame(now){requestAnimationFrame(frame);if(document.hidden||now-last<40)return;const dt=Math.min(.1,(now-last)/1000);last=now;const paused=mq.matches||button?.getAttribute('aria-pressed')==='true';if(!paused)t+=dt;for(const s of scenes){if(!s.visible||s.failed)continue;const {host,c,gl,u}=s;if(paused){c.classList.remove('ready');continue}const w=host.clientWidth,h=host.clientHeight;if(!w||!h)continue;const scale=Math.min(devicePixelRatio||1,2560/w,1440/h);const cw=Math.round(w*scale),ch=Math.round(h*scale);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch;gl.viewport(0,0,cw,ch)}const x=Math.min(1,w/h/s.ratio),y=Math.min(1,s.ratio/(w/h));gl.uniform2f(u.crop,x,y);const pos=host.classList.contains('hero')&&matchMedia('(max-width:760px)').matches ? .62 : s.pos;gl.uniform2f(u.center,x*.5+(1-x)*pos,.5);const rect=host.getBoundingClientRect(),mouse=s.mouse;
 const inside=pointer.active&&pointer.x>=rect.left&&pointer.x<=rect.right&&pointer.y>=rect.top&&pointer.y<=rect.bottom;
 const ease=1-Math.exp(-dt*12),fade=1-Math.exp(-dt*5);
 if(inside){
  const px=(pointer.x-rect.left)/Math.max(1,rect.width),py=(pointer.y-rect.top)/Math.max(1,rect.height);
  if(mouse.a<.015){mouse.x=px;mouse.y=py;}
  mouse.x+=(px-mouse.x)*ease;mouse.y+=(py-mouse.y)*ease;
 }
 mouse.a+=((inside?1:0)-mouse.a)*fade;
 const fresh=inside?Math.exp(-Math.max(0,now-pointer.last)/170):0;
 const denom=Math.max(360,rect.height);
 const vx=Math.max(-1,Math.min(1,pointer.vx/denom))*fresh,vy=Math.max(-1,Math.min(1,pointer.vy/denom))*fresh;
 mouse.vx+=(vx-mouse.vx)*ease;mouse.vy+=(vy-mouse.vy)*ease;
 gl.uniform4f(u.cursor,mouse.x,mouse.y,mouse.a,Math.max(.1,w/h));
 gl.uniform2f(u.cursorVelocity,mouse.vx,mouse.vy);
 gl.uniform1f(u.t,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(gl.getError()===gl.NO_ERROR){if(!c.classList.contains('ready'))state(host,'animation active');c.classList.add('ready')}else{c.classList.remove('ready');s.failed=true;state(host,'static fallback: WebGL render error')}}}requestAnimationFrame(frame)})();