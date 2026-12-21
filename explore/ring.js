const $=s=>document.querySelector(s), canvas=$('#space'), status=$('#vr-status');
const glOptions={alpha:false,antialias:true,xrCompatible:true};
const gl=canvas.getContext('webgl2',glOptions)||canvas.getContext('webgl',glOptions);
const gl2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;
const aniso=gl&&(gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic'));
const radius=5.3,step=16.3;
function layout(n=8){
 if(n<=1)return [[0,0]];
 const turn=2*Math.PI/n, R=step/(2*Math.sin(Math.PI/n));
 return Array.from({length:n},(_,i)=>{
  const t=i*turn;
  // Equal chord lengths; start inside the first ring, looking toward the second.
  return [R*(Math.cos(turn/2)-Math.cos(t-turn/2)),-R*(Math.sin(t-turn/2)+Math.sin(turn/2))];
 });
}
const PAIR=12,R=radius,eye=1.62,rad=Math.PI/180;
let rooms=0,centers=[],lightGroups=[];
const RADIAL_REVEAL=step/2+.06;
const artAngle=j=>(j+.5)*Math.PI/6;
function roomAt(x,z){
 let i=-1,d=RADIAL_REVEAL;
 centers.forEach(([a,b],j)=>{const v=Math.hypot(x-a,z-b);if(v<d){d=v;i=j;}});
 return i;
}
function walkable(x,z){return Math.hypot(x,z)<65;}
let all=[],shown=[],current=-1,items=[],groups=[],pickItem=null,session=null,space=null,layer=null;
let yaw=0,pitch=0,px=0,pz=0,drag=null,previous=0;
const pressed=new Set();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d)};
const placeIn=(i,a,y,r=R)=>[centers[i][0]+Math.sin(a)*r,y,centers[i][1]-Math.cos(a)*r];
const at=(a,y,r=R)=>placeIn(current,a,y,r);
const tangent=a=>[Math.cos(a),0,Math.sin(a)];
const out=a=>[Math.sin(a),0,-Math.cos(a)];
const url=w=>'/assets/'+encodeURIComponent(w.id)+'.jpg';
const dpad={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
function loadWorks(){
 return fetch('/works.json').then(r=>{if(!r.ok)throw Error('作品一覧を読み込めません');return r.json()}).then(ws=>{
  // Do not re-use the known temporary Christmas image in this prototype.
  all=ws.filter(w=>w.id!=='DhGhzBbE8e4');
  const ordered=['De7BOfMiXaQ','De8P0LFARrk','De7QvYuAU4_','De63OzuCZE0','DgKKUjmFPZ5','DgcPJVTJ8Fa'];
  all.sort((a,b)=>(ordered.includes(a.id)?ordered.indexOf(a.id):99)-(ordered.includes(b.id)?ordered.indexOf(b.id):99));
  rooms=Math.ceil(all.length/PAIR);centers=layout(rooms);
  lightGroups=centers.map((_,group)=>Array.from({length:Math.min(PAIR,all.length-group*PAIR)},(_,j)=>({group,a:artAngle(j),y:2.72,r:R,width:2.5,height:1.86,img:beam})));
  groups=centers.map((_,g)=>all.slice(g*PAIR,(g+1)*PAIR).map((w,j)=>({w,group:g,i:j,a:artAngle(j),y:1.65,r:R,width:1.6,height:1.1,tex:null,level:0})));
  build(0);
 }).catch(e=>status.textContent=e.message);
}
let P,L,buffer,shaderGood=false;
const quad=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,-.5,.5,0,0,1,.5,.5,0,1,1]);
function shader(type,source){const q=gl.createShader(type);gl.shaderSource(q,source);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q;}
if(gl)try{
 P=gl.createProgram();
 gl.attachShader(P,shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 uv;varying vec2 v;uniform mat4 camera;uniform vec3 center,right,up;uniform vec2 dimensions;uniform float world;void main(){vec3 card=center+right*p.x*dimensions.x+up*p.y*dimensions.y;v=uv;gl_Position=camera*vec4(mix(card,p,world),1.);}`));
 gl.attachShader(P,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;uniform sampler2D tex;uniform vec4 color;uniform float lit;void main(){vec4 c=texture2D(tex,v)*color;
 // Downlight from above: a gentle falloff toward the lower edge and a soft white wash at the top edge.
 float s=mix(1.,.9+.1*smoothstep(0.,1.,v.y)+.07*smoothstep(.82,1.,v.y)*(1.-abs(v.x*2.-1.)),lit);gl_FragColor=vec4(c.rgb*s,c.a);}`));
 gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
 L=Object.fromEntries(['camera','center','right','up','dimensions','world','tex','color','lit'].map(k=>[k,gl.getUniformLocation(P,k)]));
 L.p=gl.getAttribLocation(P,'p');L.uv=gl.getAttribLocation(P,'uv');
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,quad,gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.0235,.0235,.0235,1);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 shaderGood=true;
}catch(e){console.error(e);}
const pot=n=>(n&(n-1))===0;
function texture(image){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 // Mipmaps keep distant works clean instead of shimmering.
 const mip=gl2||(pot(image.width)&&pot(image.height));
 if(mip)gl.generateMipmap(gl.TEXTURE_2D);
 if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 return t;
}
// Neutral volumetric light, generated once; artwork source pixels are unchanged.
function makeBeam(){
 const c=document.createElement('canvas');c.width=128;c.height=160;
 const ctx=c.getContext('2d'),b=ctx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const t=y/(c.height-1),u=(x-(c.width-1)/2)/(c.width/2),sigma=.065+.72*t;
  const envelope=(1-Math.exp(-t*27))*(1-Math.pow(t,1.7))*(.93-.18*t);
  const bloom=Math.exp(-2.8*(u/sigma)**2);
  const i=(y*c.width+x)*4;b.data[i]=b.data[i+1]=b.data[i+2]=218;b.data[i+3]=Math.round(101*envelope*bloom);
 }
 ctx.putImageData(b,0,0);return c;
}
const beam=makeBeam(),beamTexture=shaderGood?texture(beam):null;
// Soft white pool of light on the floor beneath each downlight (generated; no colour added).
function makePool(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),b=ctx.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=(x-63.5)/64,v=(y-63.5)/64,d=Math.hypot(u,v),i=(y*128+x)*4;
  b.data[i]=b.data[i+1]=b.data[i+2]=220;b.data[i+3]=Math.round(46*Math.exp(-3.2*d*d)*clamp(1-d,0,1));
 }
 ctx.putImageData(b,0,0);return c;
}
const pool=makePool(),poolTexture=shaderGood?texture(pool):null;
const visibleRange=group=>Math.hypot(px-centers[group][0],pz-centers[group][1]);
const fade=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
// Full strength inside a circle; other circles stay visible from afar so the visitor can see where to walk.
const groupOpacity=g=>{const d=visibleRange(g);return Math.max(1-fade(5.9,9.5,d),.64-.3*fade(12,44,d));};
const artworkOpacity=()=>current<0?0:groupOpacity(current);
function guideLights(){
 return lightGroups.flatMap((group,i)=>{
  const a=.9*groupOpacity(i);
  return a>.01?group.map(o=>({...o,opacity:a})):[];
 });
}
function floorPools(){
 return lightGroups.flatMap((group,i)=>{
  const a=groupOpacity(i);
  return group.map(o=>({group:i,a:o.a,y:.004,r:R-.7,width:2.3,height:1.7,img:pool,floor:true,opacity:a}));
 });
}
function tangentFor(o){
 if(o.floor)return tangent(o.a);
 const [x,,z]=placeIn(o.group??current,o.a,o.y,o.r);
 const forward=out(o.a),side=(px-x)*forward[0]+(pz-z)*forward[2]>0?-1:1;
 return tangent(o.a).map(a=>a*side);
}
const upFor=o=>o.floor?out(o.a):[0,1,0];
const LOW=512,HIGH=1536;
function scaled(im,max){
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
 if(Math.max(w,h)<=max)return im;
 const c=document.createElement('canvas'),s=max/Math.max(w,h);
 c.width=Math.round(w*s);c.height=Math.round(h*s);
 const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);return c;
}
// Current circle at full resolution; every other circle as a light preview texture.
function want(o,level){
 if(o.level>=level||o.loading>=level)return;
 o.loading=level;
 const im=new Image();
 im.onload=()=>{
  if(o.loading!==level)return;
  const ar=im.naturalWidth/im.naturalHeight,maxWidth=2.4,maxHeight=1.72;
  o.width=Math.min(maxWidth,maxHeight*ar);o.height=o.width/ar;
  const source=scaled(im,level===2?HIGH:LOW);
  if(shaderGood){const old=o.tex;o.tex=texture(source);if(old)gl.deleteTexture(old);}
  o.img=source;o.level=level;o.loading=0;
  if(o.group===current)canvas.dataset.loaded=items.filter(o=>o.level===2).length;
 };
 im.onerror=()=>{if(o.loading===level)o.loading=0;};
 im.src=url(o.w);
}
function build(i){
 if(i===current)return;
 const before=current;current=i;
 pickItem=null;$('#work-link').hidden=true;delete canvas.dataset.selected;
 if(before>=0)for(const o of groups[before]){
  // Step the circle just left back down to a preview texture to keep memory low.
  if(o.level===2&&o.img){const s=scaled(o.img,LOW);if(shaderGood&&s!==o.img){gl.deleteTexture(o.tex);o.tex=texture(s);}o.img=s;o.level=1;}
  if(o.loading===2)o.loading=0;
 }
 items=groups[i];shown=items.map(o=>o.w);
 canvas.dataset.room=i+1;
 canvas.dataset.artworks=shown.length;
 $('#room-label').textContent=(i+1)+'番目の円、'+shown.length+'作品';
 canvas.dataset.loaded=items.filter(o=>o.level===2).length;
 items.forEach(o=>want(o,2));
 groups.forEach((g,j)=>{if(j!==i)g.forEach(o=>want(o,1));});
 mark();
}
function mark(){
 canvas.dataset.position=px.toFixed(2)+','+pz.toFixed(2);
 canvas.dataset.inRoom=roomAt(px,pz)+1;

}
function relocate(dx,dz){
 // No walls or collision with works: the visitor moves freely on one level.
 if(walkable(px+dx,pz))px+=dx;
 if(walkable(px,pz+dz))pz+=dz;
 const i=roomAt(px,pz);
 if(i>=0&&i!==current)build(i);
 mark();
}
function matMul(a,b){
 const c=new Float32Array(16);
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];
 return c;
}
function basis(){
 const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 const r=tangent(yaw),u=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)];
 return {f,r,u};
}
// Wider horizontal view on portrait phones so more of the circle fits on screen.
const lens=ar=>Math.max(Math.tan(33*rad),Math.tan(34*rad)/ar);
function view(){
 const {f,r,u}=basis(),p=[px,eye,pz],ar=canvas.width/canvas.height,k=1/lens(ar);
 const m=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,p),-dot(u,p),dot(f,p),1]);
 return matMul(new Float32Array([k/ar,0,0,0,0,k,0,0,0,0,-1.00083,-1,0,0,-.10004,0]),m);
}
function bind(b){
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(L.p);gl.enableVertexAttribArray(L.uv);
 gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(L.uv,2,gl.FLOAT,false,20,12);
}
function card(o,tex=o.tex,opacity=1){
 gl.uniform3fv(L.center,placeIn(o.group??current,o.a,o.y,o.r));gl.uniform3fv(L.right,tangentFor(o));gl.uniform3fv(L.up,upFor(o));
 gl.uniform2f(L.dimensions,o.width,o.height);gl.uniform4f(L.color,1,1,1,opacity);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function draw(matrix){
 gl.useProgram(P);gl.uniformMatrix4fv(L.camera,false,matrix);gl.uniform1i(L.tex,0);gl.activeTexture(gl.TEXTURE0);
 bind(buffer);gl.uniform1f(L.world,0);gl.uniform1f(L.lit,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 for(const o of floorPools())card(o,poolTexture,o.opacity);
 for(const o of guideLights())card(o,beamTexture,o.opacity);
 gl.depthMask(true);gl.uniform1f(L.lit,1);
 // Far circles first so the translucent previews layer correctly behind nearer works.
 const order=groups.map((g,j)=>[j,visibleRange(j)]).sort((a,b)=>b[1]-a[1]);
 for(const [j] of order){const a=groupOpacity(j);if(a>.01)for(const o of groups[j])if(o.tex)card(o,o.tex,a);}
 gl.disable(gl.BLEND);
}
function walk(dt){
 const dx=(pressed.has('d')?1:0)-(pressed.has('a')?1:0),dy=(pressed.has('w')?1:0)-(pressed.has('s')?1:0);
 if(!dx&&!dy)return;
 const d=Math.hypot(dx,dy),speed=2.8;
 relocate((Math.sin(yaw)*dy+Math.cos(yaw)*dx)*dt*speed/d,(-Math.cos(yaw)*dy+Math.sin(yaw)*dx)*dt*speed/d);
}
function animate(now){
 const dt=previous?Math.min((now-previous)/1000,.04):0;previous=now;
 if(!session){
  walk(dt);const d=Math.min(devicePixelRatio||1,1.65),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
  if(w>0&&h>0){
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(view());
  }
 }
 requestAnimationFrame(animate);
}
function hit(origin,dir){
 if(pickItem){pickItem=null;$('#work-link').hidden=true;delete canvas.dataset.selected;return;}
 let best=null,dist=100;
 if(current<0||roomAt(px,pz)!==current||artworkOpacity()<.15)return;
 for(const o of items){
  if(!o.img)continue;
  const c=at(o.a,o.y,o.r),normal=out(o.a),den=dot(dir,normal);
  if(Math.abs(den)<.0001)continue;
  const t=dot(c.map((v,i)=>v-origin[i]),normal)/den;
  if(t<=0||t>=dist)continue;
  const p=origin.map((v,i)=>v+dir[i]*t-c[i]);
  if(Math.abs(dot(p,tangent(o.a)))<=o.width/2&&Math.abs(p[1])<=o.height/2){best=o;dist=t;}
 }
 if(best){pickItem=best;$('#work-link').href='/works/'+best.w.id+'/';$('#work-link').hidden=false;canvas.dataset.selected=best.w.id;}
}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.moved||=Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>5;if(drag.moved){yaw-=(e.clientX-drag.x)*.0054;pitch=clamp(pitch+(e.clientY-drag.y)*.0042,-1.07,1.07);mark();}drag.x=e.clientX;drag.y=e.clientY;});
canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const b=canvas.getBoundingClientRect(),{f,u,r}=basis();const ar=b.width/b.height,k=lens(ar),x=(2*(e.clientX-b.left)/b.width-1)*ar*k,y=(1-2*(e.clientY-b.top)/b.height)*k;if(!drag.moved)hit([px,eye,pz],unit(f.map((o,j)=>o+r[j]*x+u[j]*y)));drag=null;});
canvas.addEventListener('pointercancel',()=>drag=null);
addEventListener('keydown',e=>{
 if(e.key==='Escape'){pickItem=null;$('#work-link').hidden=true;delete canvas.dataset.selected;return;}
 if(e.target.closest('input,textarea,select,[contenteditable]'))return;
 const k=dpad[e.key]||e.key.toLowerCase();
 if('wasd'.split('').includes(k)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){pressed.add(k);e.preventDefault();}
 if(e.key.toLowerCase()==='q'){yaw-=Math.PI/12;mark();}
 if(e.key.toLowerCase()==='e'){yaw+=Math.PI/12;mark();}
});
addEventListener('keyup',e=>pressed.delete(dpad[e.key]||e.key.toLowerCase()));
addEventListener('blur',()=>pressed.clear());
for(const btn of document.querySelectorAll('[data-move]')){
 btn.addEventListener('pointerdown',e=>{btn.setPointerCapture(e.pointerId);pressed.add(btn.dataset.move);e.preventDefault();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,()=>pressed.delete(btn.dataset.move));
 btn.addEventListener('click',e=>{if(e.detail===0){pressed.add(btn.dataset.move);walk(.28);pressed.delete(btn.dataset.move);}});
}

let xrOrigin=null,xrTime=0;
function xrFrame(now,frame){
 if(!session||frame.session!==session)return;
 session.requestAnimationFrame(xrFrame);
 const raw=frame.getViewerPose(xrOrigin);if(!raw)return;
 const dt=xrTime?Math.min((now-xrTime)/1000,.04):0;xrTime=now;
 let sx=0,sz=0;
 for(const s of session.inputSources){
  const a=s.gamepad?.axes;if(!a||a.length<2)continue;
  const x=a[a.length-2],z=a[a.length-1];
  if(Math.hypot(x,z)>.18){sx=x;sz=z;break;}
 }
 const m=raw.transform.matrix, forward=unit([-m[8],0,-m[10]]),right=[-forward[2],0,forward[0]];
 const hx=raw.transform.position.x,hz=raw.transform.position.z;
 if(!Number.isFinite(xrFrame.hx)){xrFrame.hx=hx;xrFrame.hz=hz;}
 // Accumulate tracked steps plus stick translation. Keep the eye within the exhibit area.
 const dx=hx-xrFrame.hx+(right[0]*sx-forward[0]*sz)*dt*2.1;
 const dz=hz-xrFrame.hz+(right[2]*sx-forward[2]*sz)*dt*2.1;
 xrFrame.hx=hx;xrFrame.hz=hz;relocate(dx,dz);
 space=xrOrigin.getOffsetReferenceSpace(new XRRigidTransform({x:hx-px,y:0,z:hz-pz}));
 const pose=frame.getViewerPose(space);if(!pose)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(const v of pose.views){const g=layer.getViewport(v);gl.viewport(g.x,g.y,g.width,g.height);draw(matMul(v.projectionMatrix,v.transform.inverse.matrix));}
}
async function enter(){
 if(session)return;
 try{
  const xr=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
  session=xr;
  xr.addEventListener('end',()=>{session=null;layer=null;space=null;previous=0;pressed.clear();status.textContent='VR展示を終了しました。';},{once:true});
  try{
   await gl.makeXRCompatible();
   layer=new XRWebGLLayer(xr,gl);xr.updateRenderState({baseLayer:layer,depthNear:.06,depthFar:120});
   try{space=await xr.requestReferenceSpace('local-floor');}catch{space=(await xr.requestReferenceSpace('local')).getOffsetReferenceSpace(new XRRigidTransform({x:0,y:-eye,z:0}));}
   xrOrigin=space;xrTime=0;xrFrame.hx=NaN;
   xr.addEventListener('select',e=>{const pose=e.frame.getPose(e.inputSource.targetRaySpace,space);if(!pose)return;const m=pose.transform.matrix;hit([m[12],m[13],m[14]],[-m[8],-m[9],-m[10]]);});
   xr.requestAnimationFrame(xrFrame);
  }catch(e){try{await xr.end();}catch{}throw e;}
 }catch(e){console.warn(e);status.textContent='VRを開始できませんでした。ブラウザ展示は利用できます。';}
}
function startCanvasGallery(){
 const paper=document.createElement('canvas'),g=paper.getContext('2d');
 if(!g){status.textContent='このブラウザでは3D展示を表示できません。';return;}
 paper.className='canvas-gallery';paper.setAttribute('aria-hidden','true');canvas.after(paper);
 function frame(now){
  const dt=previous?Math.min((now-previous)/1000,.04):0;previous=now;walk(dt);
  const d=Math.min(devicePixelRatio||1,1.5),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
  if(w>0&&h>0){
   if(canvas.width!==w||canvas.height!==h){canvas.width=paper.width=w;canvas.height=paper.height=h;}
   const matrix=view(),depth=p=>matrix[3]*p[0]+matrix[7]*p[1]+matrix[11]*p[2]+matrix[15];
   const project=p=>{
    const [x,y,z]=p,q=depth(p);
    if(q<.079)return null;
    return [w*(.5+.5*(matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12])/q),h*(.5-.5*(matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13])/q),q];
   };
   g.fillStyle='#060606';g.fillRect(0,0,w,h);
   function show(o){
    const c=placeIn(o.group??current,o.a,o.y,o.r),u=tangentFor(o),v=upFor(o);
    const place=(x,y)=>project([0,1,2].map(k=>c[k]+u[k]*(x-.5)*o.width+v[k]*(.5-y)*o.height));
    const tl=place(0,0),tr=place(1,0),bl=place(0,1),br=place(1,1);
    if(!tl||!tr||!bl||!br)return;
    if(Math.max(tl[0],tr[0],bl[0],br[0])<0||Math.min(tl[0],tr[0],bl[0],br[0])>w)return;
    if(!o.img)return;
    const im=o.img,iw=im.width,ih=im.height;
    // Transparent light uses one soft affine pass: repeated triangle joins would brighten seams.
    if(im===beam||im===pool){
     g.save();g.globalAlpha=o.opacity;g.setTransform((tr[0]-tl[0])/iw,(tr[1]-tl[1])/iw,(bl[0]-tl[0])/ih,(bl[1]-tl[1])/ih,tl[0],tl[1]);g.drawImage(im,0,0);g.restore();
     return;
    }
    function triangle(a,b,c,A,B,C){
     // Source triangles have aligned edges; derive affine image axes.
     const sx=B[0]-A[0],sy=C[1]-A[1];if(!sx||!sy)return;
     const k1=(b[0]-a[0])/sx,k2=(b[1]-a[1])/sx,k3=(c[0]-a[0])/sy,k4=(c[1]-a[1])/sy;
     g.save();g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.clip();
     g.setTransform(k1,k2,k3,k4,a[0]-k1*A[0]-k3*A[1],a[1]-k2*A[0]-k4*A[1]);g.drawImage(im,0,0);g.restore();
    }
    // A single underpaint fills sub-pixel joins between perspective triangles.
    g.save();g.beginPath();g.moveTo(...tl.slice(0,2));g.lineTo(...tr.slice(0,2));
    g.lineTo(...br.slice(0,2));g.lineTo(...bl.slice(0,2));g.closePath();g.clip();
    g.setTransform((tr[0]-tl[0])/iw,(tr[1]-tl[1])/iw,(bl[0]-tl[0])/ih,(bl[1]-tl[1])/ih,tl[0],tl[1]);
    g.drawImage(im,0,0);g.restore();
    for(let j=0;j<4;j++)for(let i=0;i<5;i++){
     const x0=i/5,x1=(i+1)/5,y0=j/4,y1=(j+1)/4,A=place(x0,y0),B=place(x1,y0),C=place(x0,y1),D=place(x1,y1);
     if(A&&B&&C&&D){triangle(A,B,C,[iw*x0,ih*y0],[iw*x1,ih*y0],[iw*x0,ih*y1]);triangle(D,C,B,[iw*x1,ih*y1],[iw*x0,ih*y1],[iw*x1,ih*y0]);}
    }
   }
   for(const o of floorPools())show(o);
   for(const o of guideLights())show(o);
   const cards=groups.flatMap(gr=>gr.map(o=>[o,project(placeIn(o.group,o.a,o.y,o.r))])).filter(z=>z[1]).sort((a,b)=>b[1][2]-a[1][2]);
   for(const [o] of cards){const a=groupOpacity(o.group);if(a>.01){g.save();g.globalAlpha=a;show(o);g.restore();}}

  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
if(shaderGood){
 canvas.dataset.renderer='webgl';requestAnimationFrame(animate);
 if(location.protocol!=='file:'&&navigator.xr?.isSessionSupported){navigator.xr.isSessionSupported('immersive-vr').then(s=>{$('#enter').hidden=!s;status.textContent=s?'VR対応機器を確認しました。':'この環境ではブラウザ展示でご覧ください。';}).catch(()=>status.textContent='VR未接続 · ブラウザ展示');}
 else status.textContent='VR未接続 · ブラウザ展示';
 $('#enter').onclick=enter;
}else{
 status.textContent='ブラウザ展示 · VR機器は未接続';
 canvas.dataset.renderer='canvas';
 startCanvasGallery();
}
loadWorks();
