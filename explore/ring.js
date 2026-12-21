const $=s=>document.querySelector(s), canvas=$('#space'), status=$('#vr-status');
const gl=canvas.getContext('webgl',{alpha:false,antialias:true,xrCompatible:true});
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
let all=[],shown=[],current=-1,items=[],pickItem=null,session=null,space=null,layer=null;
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
  build(0);
 }).catch(e=>status.textContent=e.message);
}
let P,L,buffer,shaderGood=false;
const quad=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,-.5,.5,0,0,1,.5,.5,0,1,1]);
function shader(type,source){const q=gl.createShader(type);gl.shaderSource(q,source);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q;}
if(gl)try{
 P=gl.createProgram();
 gl.attachShader(P,shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 uv;varying vec2 v;uniform mat4 camera;uniform vec3 center,right;uniform vec2 dimensions;uniform float world;void main(){vec3 card=center+right*p.x*dimensions.x+vec3(0.,p.y*dimensions.y,0.);v=uv;gl_Position=camera*vec4(mix(card,p,world),1.);}`));
 gl.attachShader(P,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;uniform sampler2D tex;uniform vec4 color;void main(){gl_FragColor=texture2D(tex,v)*color;}`));
 gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
 L=Object.fromEntries(['camera','center','right','dimensions','world','tex','color'].map(k=>[k,gl.getUniformLocation(P,k)]));
 L.p=gl.getAttribLocation(P,'p');L.uv=gl.getAttribLocation(P,'uv');
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,quad,gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.0235,.0235,.0235,1);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 shaderGood=true;
}catch(e){console.error(e);}
function texture(image){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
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
const visibleRange=group=>Math.hypot(px-centers[group][0],pz-centers[group][1]);
const fade=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const artworkOpacity=()=>current<0?0:1-fade(5.75,RADIAL_REVEAL,visibleRange(current));
function guideLights(){
 return lightGroups.flatMap((group,i)=>{
  const dist=visibleRange(i);
  const a=.25*(1-fade(15.5,23.5,dist))+.75*(1-fade(5.75,9,dist));
  return a>.01?group.map(o=>({...o,opacity:a})):[];
 });
}
function tangentFor(o){
 const [x,,z]=placeIn(o.group??current,o.a,o.y,o.r);
 const forward=out(o.a),side=(px-x)*forward[0]+(pz-z)*forward[2]>0?-1:1;
 return tangent(o.a).map(a=>a*side);
}
function build(i){
 if(i===current)return;
 current=i;
 for(const o of items){o.dead=true;if(o.tex)gl.deleteTexture(o.tex);}
 items=[];pickItem=null;$('#work-link').hidden=true;delete canvas.dataset.selected;
 shown=all.slice(i*PAIR,(i+1)*PAIR);
 canvas.dataset.room=i+1;
 canvas.dataset.artworks=shown.length;
 $('#room-label').textContent=(i+1)+'番目の円、'+shown.length+'作品';
 shown.forEach((w,j)=>{
  // Twelve equally spaced works, all at the same elevation.
  const a=artAngle(j), y=1.65;
  const o={w,i:j,a,y,r:R,width:1.48,height:1,tex:null};items.push(o);
  const im=new Image();
  im.onload=()=>{
    if(o.dead)return;
    const ar=im.naturalWidth/im.naturalHeight,maxWidth=2.10,maxHeight=1.57;
    o.width=Math.min(maxWidth,maxHeight*ar);o.height=o.width/ar;
    let source=im;
    if(Math.max(im.naturalWidth,im.naturalHeight)>1536){source=document.createElement('canvas');const s=1536/Math.max(im.naturalWidth,im.naturalHeight);
     source.width=Math.round(im.naturalWidth*s);source.height=Math.round(im.naturalHeight*s);source.getContext('2d').drawImage(im,0,0,source.width,source.height);}
    o.img=source;if(shaderGood)o.tex=texture(source);
    canvas.dataset.loaded=items.filter(o=>o.img).length;
  };
  im.src=url(w);
 });
 canvas.dataset.loaded=0;mark();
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
const lens=ar=>Math.max(Math.tan(33*rad),Math.tan(28*rad)/ar);
function view(){
 const {f,r,u}=basis(),p=[px,eye,pz],ar=canvas.width/canvas.height,k=1/lens(ar);
 const m=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,p),-dot(u,p),dot(f,p),1]);
 return matMul(new Float32Array([k/ar,0,0,0,0,k,0,0,0,0,-1.005,-1,0,0,-.10,0]),m);
}
function bind(b){
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(L.p);gl.enableVertexAttribArray(L.uv);
 gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(L.uv,2,gl.FLOAT,false,20,12);
}
function card(o,tex=o.tex,opacity=1){
 gl.uniform3fv(L.center,placeIn(o.group??current,o.a,o.y,o.r));gl.uniform3fv(L.right,tangentFor(o));
 gl.uniform2f(L.dimensions,o.width,o.height);gl.uniform4f(L.color,1,1,1,opacity);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function draw(matrix){
 gl.useProgram(P);gl.uniformMatrix4fv(L.camera,false,matrix);gl.uniform1i(L.tex,0);gl.activeTexture(gl.TEXTURE0);
 bind(buffer);gl.uniform1f(L.world,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 for(const o of guideLights())card(o,beamTexture,o.opacity);
 gl.depthMask(true);
 const opacity=artworkOpacity();
 if(opacity>0)for(const o of items)if(o.tex)card(o,o.tex,opacity);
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
   layer=new XRWebGLLayer(xr,gl);xr.updateRenderState({baseLayer:layer,depthNear:.06,depthFar:78});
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
    const c=placeIn(o.group??current,o.a,o.y,o.r),u=tangentFor(o);
    const place=(x,y)=>project([c[0]+u[0]*(x-.5)*o.width,c[1]+(.5-y)*o.height,c[2]+u[2]*(x-.5)*o.width]);
    const tl=place(0,0),tr=place(1,0),bl=place(0,1),br=place(1,1);
    if(!tl||!tr||!bl||!br)return;
    if(Math.max(tl[0],tr[0],bl[0],br[0])<0||Math.min(tl[0],tr[0],bl[0],br[0])>w)return;
    if(!o.img)return;
    const im=o.img,iw=im.width,ih=im.height;
    // Transparent light uses one soft affine pass: repeated triangle joins would brighten seams.
    if(im===beam){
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
   for(const o of guideLights())show(o);
   const cards=items.map(o=>[o,project(at(o.a,o.y,o.r))]).filter(z=>z[1]).sort((a,b)=>b[1][2]-a[1][2]);
   const opacity=artworkOpacity();
   if(opacity>0){g.save();g.globalAlpha=opacity;for(const [o] of cards)show(o);g.restore();}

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
