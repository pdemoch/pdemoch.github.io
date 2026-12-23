(()=>{
'use strict';
const app=window.Portfolio;if(!app)return;
const vertex='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';const fragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D photo,mask,flowMap,matter,gasLayer;
uniform vec2 crop,center,texel;
uniform float t,strength,flowSpeed,matterGain;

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
 vec3 gas=advect(q,gasV,t*.075*flowSpeed,false)-texture2D(gasLayer,q).rgb;
 vec3 dust=advect(q,dustV,t*.14*flowSpeed,true)-detail(q);
 // Move only image-derived matter; the original star field stays registered.
 vec3 result=base+protect*(gas*m.b*.86+dust*m.g*.9)*matterGain;
 float flicker=sin(t*.38+sin(q.x*183.+q.y*231.)*5.);
 result+=base*m.r*.025*flicker;
 gl_FragColor=vec4(clamp(result,0.,1.),1.);
}
`;
async function masks(img,aborted){
 const c=document.createElement('canvas'),scale=Math.min(1,1600/img.naturalWidth,1200/img.naturalHeight);
 c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const x=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height;
 x.drawImage(img,0,0,w,h);const d=x.getImageData(0,0,w,h),l=new Float32Array(w*h),stars=new Float32Array(w*h),coarse=new Float32Array(w*h);
 const clamp=v=>Math.max(0,Math.min(1,v));
 let sliceStart=performance.now();
 async function checkpoint(){if(aborted())throw Error('cancelled');if(performance.now()-sliceStart>=5){await new Promise(r=>setTimeout(r,0));sliceStart=performance.now();if(aborted())throw Error('cancelled')}}
 const at=(arr,a,b)=>arr[Math.max(0,Math.min(h-1,b))*w+Math.max(0,Math.min(w-1,a))];
 for(let i=0;i<l.length;i++){if(i%16384===0)await checkpoint();const k=i*4;l[i]=(.2126*d.data[k]+.7152*d.data[k+1]+.0722*d.data[k+2])/255}
 for(let y=0;y<h;y++){if(y%4===0)await checkpoint();for(let j=0;j<w;j++){
  const i=y*w+j,v=l[i];
  const b=(at(l,j-4,y)+at(l,j+4,y)+at(l,j,y-4)+at(l,j,y+4))*.25;
  stars[i]=clamp((v-b-.045)*8)*clamp((v-.42)*3.5);
 }}
 function canvas(){const n=document.createElement('canvas');n.width=w;n.height=h;return n}
 const mask=canvas(),flow=canvas(),matter=canvas(),gas=canvas();
 const mx=mask.getContext('2d'),fx=flow.getContext('2d'),tx=matter.getContext('2d'),gx=gas.getContext('2d');
 const m=mx.createImageData(w,h),f=fx.createImageData(w,h),p=tx.createImageData(w,h);
 // Remove point highlights from moving textures using a local background estimate.
 for(let y=0;y<h;y++){if(y%4===0)await checkpoint();for(let j=0;j<w;j++){
  const i=y*w+j,k=i*4;
  let star=Math.max(stars[i],.85*Math.max(at(stars,j-2,y),at(stars,j+2,y),at(stars,j,y-2),at(stars,j,y+2),at(stars,j-2,y-2),at(stars,j+2,y+2),at(stars,j-2,y+2),at(stars,j+2,y-2)));
  const left=4*(y*w+Math.max(0,j-7)),right=4*(y*w+Math.min(w-1,j+7)),up=4*(Math.max(0,y-7)*w+j),down=4*(Math.min(h-1,y+7)*w+j);
  for(let z=0;z<3;z++){const bg=(d.data[left+z]+d.data[right+z]+d.data[up+z]+d.data[down+z])*.25;p.data[k+z]=d.data[k+z]*(1-star)+bg*star}
  p.data[k+3]=255;m.data[k]=255*star;
  const sat=(Math.max(d.data[k],d.data[k+1],d.data[k+2])-Math.min(d.data[k],d.data[k+1],d.data[k+2]))/255;
  const colored=clamp(sat*2.8)*clamp(l[i]*4);
  m.data[k+1]=255*colored;m.data[k+2]=255*colored*.9;m.data[k+3]=255;
  coarse[i]=(.2126*p.data[k]+.7152*p.data[k+1]+.0722*p.data[k+2])/255;
 }}
 tx.putImageData(p,0,0);mx.putImageData(m,0,0);
 // Low-frequency matter layer, without global blur of the final photograph.
 const small=document.createElement('canvas');small.width=Math.max(1,Math.round(w/12));small.height=Math.max(1,Math.round(h/12));small.getContext('2d').drawImage(matter,0,0,small.width,small.height);gx.imageSmoothingEnabled=true;gx.imageSmoothingQuality='high';gx.drawImage(small,0,0,w,h);
 const smooth=gx.getImageData(0,0,w,h).data;
 for(let i=0;i<coarse.length;i++){if(i%16384===0)await checkpoint();coarse[i]=(.2126*smooth[i*4]+.7152*smooth[i*4+1]+.0722*smooth[i*4+2])/255}
 // Tangent to broad luminance contours, blended with a continuous drift.
 for(let y=0;y<h;y++){if(y%4===0)await checkpoint();for(let j=0;j<w;j++){
  const k=(y*w+j)*4,dx=at(coarse,j+12,y)-at(coarse,j-12,y),dy=at(coarse,j,y+12)-at(coarse,j,y-12);
  const len=Math.sqrt(dx*dx+dy*dy+.018);
  f.data[k]=127.5*(1+Math.max(-1,Math.min(1,-dy/len+.22)));
  f.data[k+1]=127.5*(1+Math.max(-1,Math.min(1,dx/len+.12)));
  f.data[k+2]=0;f.data[k+3]=255;
 }}
 fx.putImageData(f,0,0);return {mask,flow,matter,gas};
}

const config={hero:[65,1.35,1.3,1.2],nexus:[70,1.7,1.25,1.2],forja:[30,1,1,1],about:[52,.85,.8,1]};
const scenes=new Map(),failed=new Set(),loading=new Map();
const debug=new URLSearchParams(location.search).has('debug');let panel=null,raf=0,last=0,clock=0;
function status(host,value){host.dataset.motion=value;if(!debug)return;if(!panel){panel=document.createElement('pre');panel.style.cssText='position:fixed;bottom:45px;left:12px;z-index:100;background:#080a0eee;color:white;padding:10px;font:12px monospace;pointer-events:none';document.body.append(panel)}panel.textContent='Matter Flow 8\n'+[...document.querySelectorAll('.scene-background')].map(h=>h.closest('.chapter').id+': '+(h.dataset.motion||'not loaded')).join('\n')}
const relevant=id=>app.active===id||app.leaving===id;
function dispose(id){const s=scenes.get(id);if(!s)return;scenes.delete(id);s.c.remove();for(const t of s.textures)s.gl.deleteTexture(t);s.gl.deleteBuffer(s.buffer);s.gl.deleteProgram(s.program);s.gl.getExtension('WEBGL_lose_context')?.loseContext()}
function image(url){return new Promise((resolve,reject)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Image access/CORS'));i.src=url})}
function prepare(id){
 if(app.paused||app.travelling||scenes.has(id)||loading.has(id)||failed.has(id))return;
 const host=document.querySelector('#'+id+' .scene-background');if(!host)return;
 const job={cancelled:false};loading.set(id,job);status(host,'loading image');
 const url=host.dataset.photo;
 image(url).then(img=>{
  if(job.cancelled||app.paused||app.travelling||app.active!==id)return;
  const idle=window.requestIdleCallback||((fn)=>setTimeout(fn,45));
  idle(async()=>{
   if(job.cancelled||app.paused||app.travelling||app.active!==id){if(loading.get(id)===job)loading.delete(id);return}
   let c,gl;const textures=[];
   try{
    const aborted=()=>job.cancelled||app.paused||app.travelling||app.active!==id;
    const layers=await masks(img,aborted);
    if(aborted())return;
    // CPU preparation has yielded between slices; allocate GPU only after landing.
    c=document.createElement('canvas');c.className='photo-reconstruction';c.setAttribute('aria-hidden','true');
    gl=c.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL unavailable');
    const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE),small=matchMedia('(pointer:coarse)').matches;
    const maxSize=Math.min(maxTexture,small?1920:3840),scale=Math.min(1,maxSize/Math.max(img.naturalWidth,img.naturalHeight));
    let source=img;if(scale<1){source=document.createElement('canvas');source.width=Math.round(img.naturalWidth*scale);source.height=Math.round(img.naturalHeight*scale);source.getContext('2d').drawImage(img,0,0,source.width,source.height)}
    function compile(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
    const program=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    function texture(src,unit,name){gl.activeTexture(gl.TEXTURE0+unit);const tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.uniform1i(gl.getUniformLocation(program,name),unit)}
    texture(source,0,'photo');texture(layers.mask,1,'mask');texture(layers.flow,2,'flowMap');texture(layers.matter,3,'matter');texture(layers.gas,4,'gasLayer');
    if(gl.getError()!==gl.NO_ERROR)throw Error('texture upload');
    const u=Object.fromEntries(['crop','center','t','texel','strength','flowSpeed','matterGain'].map(k=>[k,gl.getUniformLocation(program,k)]));
    const [pos,strength,speed,gain]=config[id];gl.uniform2f(u.texel,1/layers.mask.width,1/layers.mask.height);gl.uniform1f(u.strength,strength);gl.uniform1f(u.flowSpeed,speed);gl.uniform1f(u.matterGain,gain);
    const s={id,host,c,gl,u,pos,ratio:img.naturalWidth/img.naturalHeight,textures,buffer,program,maxRender:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),small,first:true};
    host.append(c);scenes.set(id,s);c.addEventListener('webglcontextlost',()=>{if(scenes.get(id)===s){dispose(id);failed.add(id);status(host,'static fallback: context lost')}});
    status(host,'ready');queue();
   }catch(e){c?.remove();gl?.getExtension('WEBGL_lose_context')?.loseContext();if(!job.cancelled&&!app.travelling&&!app.paused&&app.active===id){failed.add(id);status(host,'static fallback: '+e.message)}}
   finally{if(loading.get(id)===job)loading.delete(id)}
  },{timeout:1000})
 }).catch(e=>{if(!job.cancelled&&loading.get(id)===job){failed.add(id);status(host,'static fallback: '+e.message);loading.delete(id)}})
 .finally(()=>{if((job.cancelled||app.paused||app.travelling||app.active!==id)&&loading.get(id)===job)loading.delete(id)});
}
function queue(){if(!raf&&!app.paused&&!app.travelling&&scenes.has(app.active))raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(app.paused||app.travelling)return;const s=scenes.get(app.active);if(!s)return;
 if(now-last<40){queue();return}
 clock+=Math.min(.1,last?(now-last)/1000:0);last=now;
 const {host,c,gl,u}=s,w=host.clientWidth,h=host.clientHeight;if(!w||!h){queue();return}
 const limitW=s.small?1280:3840,limitH=s.small?960:2160;
 const scale=Math.min(devicePixelRatio||1,limitW/w,limitH/h,s.maxRender/Math.max(w,h));
 const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch;gl.viewport(0,0,cw,ch)}
 const x=Math.min(1,w/h/s.ratio),y=Math.min(1,s.ratio/(w/h)),pos=s.id==='hero'&&innerWidth<=760 ? .62 : s.pos/100;
 gl.uniform2f(u.crop,x,y);gl.uniform2f(u.center,x*.5+(1-x)*pos,.5);gl.uniform1f(u.t,clock);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 if(s.first){s.first=false;if(gl.getError()!==gl.NO_ERROR){dispose(s.id);failed.add(s.id);status(host,'static fallback: render error');return}status(host,'animation active')}
 c.classList.add('ready');queue();
}
function sync(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;
 for(const [id,j] of loading)if(app.paused||app.travelling||app.active!==id){j.cancelled=true;loading.delete(id)}
 // Freeze the outgoing frame; do not tear down GPU resources mid-flight.
 if(app.travelling)return;
 for(const id of [...scenes.keys()])if(!relevant(id))dispose(id);
 if(app.paused){for(const s of scenes.values())s.c.classList.remove('ready');return}
 prepare(app.active);queue()
}
app.subscribe(sync);sync();
})();