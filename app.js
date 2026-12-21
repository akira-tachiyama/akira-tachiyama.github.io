'use strict';
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const scene=$('#playground'),layer=$('#creatures'),heroEl=$('#hero-object');
let works=[],creatures=[],selected,filter='all',removed=[],paused=matchMedia('(prefers-reduced-motion: reduce)').matches,sceneRect,W=0,H=0,last=0,t=0,drag=null,wordDrag=null,toastTimer;
const hero={x:0,y:0,w:0,h:0,sx:1,sy:1,vx:0,vy:0,vsx:0,vsy:0,rot:0,vr:0,aspect:16/9};
const camera={x:0,y:0};
function updateCamera(dt){const active=pointer.active&&!paused&&!drag&&!wordDrag;const tx=active?(pointer.x/Math.max(W,1)-.5)*48:0,ty=active?(pointer.y/Math.max(H,1)-.5)*32:0;camera.x+=(tx-camera.x)*Math.min(1,dt*2);camera.y+=(ty-camera.y)*Math.min(1,dt*2);document.body.style.setProperty('--view-x',camera.x+'px');document.body.style.setProperty('--view-y',camera.y+'px');}
function project(x,y,z){const scale=1000/(1000-z);return {x:W*.5+(x-W*.5-camera.x)*scale,y:H*.32+(y-H*.32-camera.y)*scale,scale};}
function unproject(x,y,z){const scale=1000/(1000-z);return {x:W*.5+(x-W*.5)/scale+camera.x,y:H*.32+(y-H*.32)/scale+camera.y};}
const pointer={x:-999,y:-999,active:false,kind:''},wordStates=[];
function notify(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function updatePause(){const b=$('#pause');if(!b)return;b.textContent=paused?'▷ Play':'Ⅱ Pause';b.setAttribute('aria-pressed',String(paused));}
function heroBounds(){const w=hero.w*hero.sx,h=hero.h*hero.sy;return {x:hero.x+(hero.w-w)/2-14,y:hero.y+(hero.h-h)/2-14,w:w+28,h:h+28};}
function placeHero(){const mobile=W<650;hero.w=W*(mobile?.86:.68);hero.h=Math.min(hero.w/hero.aspect,H*(mobile?.46:.62));hero.w=Math.min(hero.w,hero.h*hero.aspect);hero.x=(W-hero.w)/2;hero.y=(H-hero.h)/2;hero.sx=hero.sy=1;hero.vx=hero.vy=hero.vsx=hero.vsy=hero.rot=hero.vr=0;renderHero();}
function renderHero(){heroEl.style.width=hero.w+'px';heroEl.style.height=hero.h+'px';heroEl.style.transform=`translate3d(${hero.x}px,${hero.y}px,0) rotateX(${drag?0:camera.y*.07}deg) rotateY(${drag?0:-camera.x*.06}deg) rotate(${hero.rot}deg) scale(${hero.sx},${hero.sy})`;}
function resize(){sceneRect=scene.getBoundingClientRect();W=sceneRect.width;H=sceneRect.height;placeHero();creatures.forEach(c=>spawn(c));composeFrame();}
function validPosition(c){const margin=c.size*.7; const b=heroBounds(),r=margin;if(c.x>b.x-r&&c.x<b.x+b.w+r&&c.y>b.y-r&&c.y<b.y+b.h+r){const candidates=[{x:b.x-r,y:c.y,d:Math.abs(c.x-b.x+r)},{x:b.x+b.w+r,y:c.y,d:Math.abs(b.x+b.w+r-c.x)},{x:c.x,y:b.y-r,d:Math.abs(c.y-b.y+r)},{x:c.x,y:b.y+b.h+r,d:Math.abs(b.y+b.h+r-c.y)}];candidates.sort((a,b)=>a.d-b.d);if(candidates[0]){const p=candidates[0];c.x=p.x;c.y=p.y;}}}
function spawn(c){const b=heroBounds(),m=c.size*.85;for(let n=0;n<80;n++){c.x=rand(m,W-m);c.y=rand(Math.min(155,H*.24),H-m-65);if(c.x<b.x-m||c.x>b.x+b.w+m||c.y<b.y-m||c.y>b.y+b.h+m)break;}c.z=rand(-2500,220);c.baseZ=c.z;const world=unproject(c.x,c.y,c.z);c.x=world.x;c.y=world.y;c.vx=rand(-16,16);c.vy=rand(-12,12);}
// Existing works become a broken contact-sheet border. Every image is
// a regular gallery button and is shown whole, with no crop or overlay.
const wideFrameIds=["De8P0LFARrk","De7BOfMiXaQ","De1OasyFL7G","x-1801950983049679352","De0i5nmFP6t","De3zhiOFMqC","x-2026239216594854041","De7QvYuAU4_","x-2026239114362986713","x-2026238333857546614","De63OzuCZE0","x-2004166755305115843","De3vEHPFMJb","De3rmjUFFoB","De3kXT0lBIs","x-1922242782384554006","De3B_yfgd54","De27q9BgQfa","x-1918575754981618035","De2o8FdE616","x-1918520564408565946","De1uqLYFJSm","x-1897090245411422589","De1eoSxFOUL","x-1897088905893253509","De1bjQkFH9U","x-1897088380267323513","De1Ukw3FIyB","x-1897087597182378441","De1QlFYFO2q","x-1896843417650700682","x-1896089200413540493","De1JeNdlAaY","x-1886128895579287603","De0shUhlGTA","x-1886128536123326478","De0nX8OlKTP","x-1886127955111457070","x-1886112177721168265","De0d0MaAQDX","x-1886111912796262778","De0S0j-gXKg","x-1886107912587903009","De0PSAFAaxF","x-1846948745826693619","x-1824796656883339649","x-1824795636438643098","x-1806274186228478224","x-1806273802785132968","x-1754427585222840719"];
const squareFrameIds=["De6zjGVFLkt","DgKKUjmFPZ5","x-1831121722415919334","De37CablGEf","De4WX4NFBUw","De3mr6uFBiv","De1lOkMFDly","DeI12h5CVGy","x-1846948628533072190","Dd_pKudptwI","DdViPkICTCK","x-1844279790666473867","Da-UnO7FJ-N","DXtm3iIlMCM","x-1806274856641777810","Df77mgtAXSs","DfxAMV-lM7n","Dgc2_E6J4PY","DhGhzBbE8e4"];
let frameActive=!document.body.dataset.theme;
function sizeStudy(c,w,h=w*.8){
  c.size=w;
  c.boxH=h;
  c.el.style.setProperty('--cw',w+'px');
  c.el.style.setProperty('--ch',h+'px');
}
function freeStudy(c){
  if(!c.anchor)return;
  c.anchor=null;
  delete c.el.dataset.frameStudy;
  delete c.el.dataset.frameExchange;
  delete c.el.dataset.trajectory;
  delete c.el.dataset.cornerTurn;
  sizeStudy(c,c.freeSize);
}
// Persistent temperaments: glide, dart, inspect, amble, and flutter.
const frameTemperaments=[
  {pace:.78,accel:1.55,hold:[4,8],rest:.05,turn:.16,tilt:.66,depth:1.05},
  {pace:1.42,accel:4.7,hold:[1,2.9],rest:.10,turn:.24,tilt:.9,depth:.92},
  {pace:.76,accel:3.2,hold:[1.3,3.7],rest:.28,turn:.44,tilt:1.11,depth:.68},
  {pace:.49,accel:1.05,hold:[3.8,7.6],rest:.25,turn:.12,tilt:.67,depth:.86},
  {pace:1.12,accel:3.9,hold:[1.25,3.5],rest:.13,turn:.37,tilt:1.23,depth:1.12}
];
let frameCount=0,frameText=[],frameExchange=null,exchangeAfter=1.25;
function frameRoute(){
  const w=hero.w*hero.sx,h=hero.h*hero.sy,x=hero.x+(hero.w-w)/2,y=hero.y+(hero.h-h)/2;
  const r=clamp(Math.min(x,W-x-w,y,H-y-h)*.79,12,W<650?25:38);
  return {x,y,w,h,r,q:r*Math.PI/2,length:(w+h)*2+r*Math.PI*2};
}
function framePoint(route,d){
  const {x,y,w,h,r,q,length}=route;
  d=((d%length)+length)%length;
  function corner(cx,cy,start,u){
    const angle=start+u/r,nx=Math.cos(angle),ny=Math.sin(angle);
    return {x:cx+r*nx,y:cy+r*ny,nx,ny,edge:'corner'};
  }
  if(d<w)return {x:x+d,y:y-r,nx:0,ny:-1,edge:'top'};
  d-=w;if(d<q)return corner(x+w,y,-Math.PI/2,d);
  d-=q;if(d<h)return {x:x+w+r,y:y+d,nx:1,ny:0,edge:'right'};
  d-=h;if(d<q)return corner(x+w,y+h,0,d);
  d-=q;if(d<w)return {x:x+w-d,y:y+h+r,nx:0,ny:1,edge:'bottom'};
  d-=w;if(d<q)return corner(x,y+h,Math.PI/2,d);
  d-=q;if(d<h)return {x:x-r,y:y+h-d,nx:-1,ny:0,edge:'left'};
  return corner(x,y,Math.PI,d-h);
}
function composeFrame(){
  if(!frameActive||!creatures.length)return;
  frameExchange=null;exchangeAfter=t+1.25;
  creatures.forEach(freeStudy);
  const route=frameRoute();
  if(route.w<100||route.h<75){frameCount=0;return;}
  frameText=[...document.querySelectorAll('.intro h1 .word,.intro p .word,#discovery-links a,header,.control-bar')].map(el=>el.getBoundingClientRect());
  const feed=[...wideFrameIds,...squareFrameIds];
  // Interleave the two formats so the same silhouettes aren't grouped.
  const ids=[...new Set(wideFrameIds.flatMap((id,i)=>i%2===0&&squareFrameIds[i/2]?[id,squareFrameIds[i/2]]:[id]).concat(feed))];
  const pool=ids.map(id=>creatures.find(c=>c.w.id===id)).filter(c=>c&&c.w!==selected&&!c.removed);
  frameCount=Math.min(pool.length,clamp(Math.round(route.length/(W<650?27:61)),27,54));
  for(let i=0;i<frameCount;i++){
    joinFrame(pool[i],(i+rand(.24,.76))/frameCount,(i+(i%8<4?0:1))%2===0?1:-1,route);
  }
}
// Identity is tied to the artwork, not its current spot or neighbours.
function studyMind(c){
  if(c.mind)return c.mind;
  let seed=179;
  for(const ch of c.w.id)seed=(seed*137+ch.charCodeAt(0))>>>0;
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const kinds=['glider','dart','inspector','dreamer','wanderer'];
  return c.mind={kind:kinds[Math.floor(roll()*kinds.length)],pace:.64+roll()*.78,
    patience:.77+roll()*.83,energy:.78+roll()*.58,roll};
}
function showIntent(c,intent){
  if(c.el.dataset.intent!==intent)c.el.dataset.intent=intent;
}
function joinFrame(c,u,dir,route){
  const ratio=c.img.naturalWidth&&c.img.naturalHeight?c.img.naturalWidth/c.img.naturalHeight:wideFrameIds.includes(c.w.id)?1.78:1;
  const n=clamp(72*Math.sqrt(ratio),61,99),temperament=frameTemperaments[c.type];
  const mind=studyMind(c),pace=mind.pace;
  const speed=clamp(route.length*.022,26,64)*pace*dir;
  const style=mind.kind==='dart'||mind.kind==='wanderer'?'cross':
    mind.kind==='dreamer'?'dive':mind.kind==='inspector'?'corner-turn':'glide';
  const lane=mind.roll()*.7-.35;
  c.anchor={u,offset:0,tx:1,ty:0,dir,pace,temperament,style,
    laneNow:lane,laneGoal:style==='cross'?(lane>0?-.76:.76):lane,
    depthNow:0,depthGoal:0,cornerLock:0,lastTurn:-99,
    speed,target:speed,clock:rand(0,12),beat:rand(.45,2.2),lane:rand(-1,1),open:0,bias:0,inspection:0};
  c.el.dataset.frameStudy='top';
  c.el.dataset.trajectory=style;
  sizeStudy(c,n,n/ratio);
  c.baseZ=c.z=0;
  c.vx=c.vy=c.burst=0;
}
function exchangeFrame(route){
  if(!route||paused||filter!=='all'||drag||wordDrag)return;
  if(frameExchange){
    const job=frameExchange;
    if(t-job.start<job.duration)return;
    const {out,incoming,end}=job,z=job.outerZ;
    freeStudy(out);
    out.z=out.baseZ=z;
    Object.assign(out,unproject(end.x,end.y,z),{vx:job.nx*24,vy:job.ny*24,shown:end,burst:.4});
    if(incoming.anchor){delete incoming.anchor.exchange;delete incoming.el.dataset.frameExchange;}
    frameExchange=null;exchangeAfter=t+rand(2.3,4.7);
    return;
  }
  if(t<exchangeAfter)return;
  exchangeAfter=t+.55;
  const outer=creatures.filter(c=>!c.anchor&&visible(c)&&c.shown&&c.w!==selected);
  let best=null;
  for(const out of creatures){
    if(!out.anchor||!visible(out)||Math.random()<.68)continue;
    const a=out.anchor,p=framePoint(route,a.u*route.length);
    if(p.edge==='corner'||(W<650&&(p.edge==='left'||p.edge==='right')))continue;
    const pad=W<650?24:38;
    const available=p.nx>0?W-p.x-pad:p.nx<0?p.x-pad:p.ny>0?H-p.y-pad-32:p.y-pad-42;
    if(available<25)continue;
    for(const incoming of outer){
      const from=incoming.shown,dx=from.x-p.x,dy=from.y-p.y;
      const normal=dx*p.nx+dy*p.ny,tangent=Math.abs(-dx*p.ny+dy*p.nx);
      if(normal<23||normal>Math.min(125,available+16)||tangent>103)continue;
      if(frameText.some(r=>from.x>r.left-9&&from.x<r.right+9&&from.y>r.top-9&&from.y<r.bottom+9))continue;
      const reach=Math.min(available,Math.max(35,normal*.77)),end={x:p.x+p.nx*reach,y:p.y+p.ny*reach};
      if(frameText.some(r=>end.x>r.left-13&&end.x<r.right+13&&end.y>r.top-13&&end.y<r.bottom+13))continue;
      const score=tangent*.55+Math.abs(normal-59)*.38+rand(0,25);
      if(!best||score<best.score)best={out,incoming,end,from:{...from},start:t,duration:(incoming.type===2?rand(1.82,2.22):rand(1.23,1.72)),
        outerZ:clamp(incoming.z,-435,-35),fromZ:incoming.z,fromSize:incoming.size,score,nx:p.nx,ny:p.ny};
    }
  }
  if(!best)return;
  frameExchange=best;
  const a=best.out.anchor;
  joinFrame(best.incoming,a.u,Math.random()<.5?-1:1,route);
  best.incoming.anchor.exchange={job:best,role:'enter'};
  a.exchange={job:best,role:'leave'};
  best.out.el.dataset.frameExchange='leave';
  best.incoming.el.dataset.frameExchange='enter';
}
function spaceFrameTraffic(route){
  if(paused||!route)return;
  const actors=creatures.filter(c=>c.anchor&&c.anchor.exchange?.role!=='enter'&&visible(c)).map(c=>c.anchor).sort((a,b)=>a.u-b.u);
  const n=actors.length;
  if(n<3)return;
  const pitch=route.length/n;
  for(let i=0;i<n;i++){
    const a=actors[i],prev=actors[(i+n-1)%n],next=actors[(i+1)%n];
    const ahead=((next.u-a.u+1)%1)*route.length;
    const behind=((a.u-prev.u+1)%1)*route.length;
    a.open=Math.max(ahead,behind)/pitch;
    const imbalance=clamp((ahead-behind)/pitch,-1.55,1.55);
    a.bias=imbalance*Math.min(15,route.length*.0045);
  }
}
function nextFrameAct(c,a,route){
  const m=studyMind(c),r=m.roll,normal=clamp(route.length*.025,28,68)*m.pace;
  const pick=r();
  if(a.style==='cross'){
    a.laneGoal=a.laneGoal>0?-(.58+r()*.29):.58+r()*.29;
    if(r()<.32)a.dir=-a.dir;
    a.target=normal*a.dir*(m.kind==='dart'?1.18+r()*.68:.75+r()*.55);
    a.depthGoal=(r()-.5)*72;
    a.beat=.68+r()*1.28;
    showIntent(c,'cross');return;
  }
  if(a.style==='dive'){
    const down=a.depthGoal>=0;
    a.depthGoal=down?-245-r()*105:114+r()*80;
    a.laneGoal=down?.51+r()*.22:-.51-r()*.20;
    a.target=normal*a.dir*(down?.18+r()*.23:.49+r()*.37);
    if(!down&&r()<.36)a.dir=-a.dir;
    a.beat=1.2+r()*1.28;
    showIntent(c,down?'dive':'surface');return;
  }
  if(a.style==='corner-turn'){
    if(a.cornerLock>0){
      a.target=normal*a.dir*.93;a.beat=.52+r()*.48;return;
    }
    a.target=normal*a.dir*(.97+r()*.48);a.beat=1.3+r()*1.9;
    a.laneGoal=clamp(a.laneGoal+(r()-.5)*.25,-.38,.38);
    showIntent(c,'seek-corner');return;
  }
  if(a.inspection===1){
    a.inspection=2;a.target=0;a.beat=.45+m.patience*.4;showIntent(c,'inspect');return;
  }
  if(a.inspection===2){
    a.inspection=0;a.dir=-a.dir;a.target=normal*a.dir*.86;a.beat=.8+r()*.8;
    showIntent(c,'reconsider');return;
  }
  if(m.kind==='inspector'&&pick<.69){
    a.inspection=1;a.target=normal*a.dir*.78;a.beat=.63+r()*.83;
    showIntent(c,'approach');return;
  }
  const rest=m.kind==='dreamer'?.49:m.kind==='glider'?.08:.18;
  if(pick<rest){
    a.target=0;a.beat=(.65+r()*1.3)*m.patience;showIntent(c,'rest');return;
  }
  const turn=m.kind==='wanderer'?.57:m.kind==='glider'?.11:.27;
  if(r()<turn)a.dir=-a.dir;
  const burst=m.kind==='dart'&&r()<.72;
  a.target=normal*a.dir*(burst?1.78+m.energy*.3:m.kind==='dreamer'?.53:.82+r()*.28);
  a.beat=(burst?.52+r()*.82:m.kind==='glider'?3+r()*3.6:1.45+r()*2.4)*m.patience;
  showIntent(c,burst?'dart':m.kind==='wanderer'?'explore':'glide');
}
function renderFrameStudy(c,dt,caught,route){
  const a=c.anchor,pitch=route.length/frameCount,mood=a.temperament;
  if(a.exchange){
    if(!paused)a.clock+=dt;
  }else if(caught){
    const shift=(drag.px-drag.x)*drag.tx+(drag.py-drag.y)*drag.ty;
    a.offset=clamp(drag.homeOffset+shift,-pitch*1.18,pitch*1.18);
  }else if(!paused){
    a.clock+=dt;
    a.beat-=dt;
    a.cornerLock=Math.max(0,a.cornerLock-dt);
    const where=framePoint(route,a.u*route.length);
    if(a.style==='corner-turn'&&!a.cornerLock&&where.edge==='corner'&&a.clock-a.lastTurn>2.7){
      a.dir=-a.dir;
      a.cornerLock=2.3;
      a.lastTurn=a.clock;
      a.laneGoal=a.laneGoal>0?-.45:.45;
      c.el.dataset.cornerTurn=String(Math.round(a.clock*10));
      showIntent(c,'fold-back');
      a.beat=.58;
      a.target=clamp(route.length*.026,28,72)*a.pace*a.dir;
    }else if(a.beat<=0)nextFrameAct(c,a,route);
    const laneEase=a.style==='cross'?2.46:a.style==='dive'?1.51:2.2;
    a.laneNow+=(a.laneGoal-a.laneNow)*Math.min(1,laneEase*dt);
    a.depthNow+=(a.depthGoal-a.depthNow)*Math.min(1,dt*(a.style==='dive'?1.45:2.15));
    const impulse=clamp((c.vx*a.tx+c.vy*a.ty)*.18,-29,29);
    const towardSpace=a.target?clamp(a.bias,-Math.abs(a.target)*.31,Math.abs(a.target)*.31):0;
    a.speed+=(a.target+towardSpace+impulse-a.speed)*Math.min(1,dt*mood.accel);
    a.u=((a.u+(a.speed*dt+a.offset)/route.length)%1+1)%1;
    a.offset=0;
    c.vx*=Math.max(0,1-dt*4);c.vy*=Math.max(0,1-dt*4);
  }
  const p=a.clock*(.69+c.type*.121)+c.phase;
  const pt=framePoint(route,a.u*route.length+a.offset);
  a.tx=-pt.ny;a.ty=pt.nx;
  if(c.el.dataset.frameStudy!==pt.edge)c.el.dataset.frameStudy=pt.edge;
  const wave=c.type===3?Math.pow(Math.abs(Math.sin(p*2.2)),4)*2-1:Math.sin(p*(1.4+c.type*.32));
  const bob=a.laneNow*route.r*.66+(wave*.63+a.lane*.37)*Math.min(route.r*.12,3.6);
  const tilt=(c.type===0?Math.sin(p*7.5):Math.sin(p*(1.1+c.type*.32)))*(2.9+c.type*.64);
  // Each tile turns in its own three-dimensional plane. Project the
  // tilted corners conservatively before clearing the image, text and stage.
  const tipX=Math.sin(p*1.49+c.phase)*(.36+c.type*.047)*mood.tilt;
  const tipY=Math.cos(p*(1.03+c.type*.15)+1.6)*(.42+c.type*.042)*mood.tilt;
  const rad=tilt*Math.PI/180,cx=Math.cos(tipX),sx=Math.sin(tipX),
    cy=Math.cos(tipY),sy=Math.sin(tipY),cz=Math.cos(rad),sz=Math.sin(rad);
  const halfW=(Math.abs(cy*cz)*c.size+Math.abs(sx*sy*cz-cx*sz)*c.boxH)*.55;
  const halfH=(Math.abs(cy*sz)*c.size+Math.abs(sx*sy*sz+cx*cz)*c.boxH)*.55;
  let depth=clamp(a.depthNow+Math.sin(p*(.82+c.type*.098)+c.phase)*Math.min(W*.12,84)*mood.depth+a.lane*21,-385,255);
  let X=pt.x+pt.nx*bob,Y=pt.y+pt.ny*bob,exchangeScale=Infinity;
  if(a.exchange){
    const {job,role}=a.exchange,progress=clamp((t-job.start)/job.duration,0,1);
    const ease=v=>v*v*(3-2*v);
    let mix=ease(progress);
    if(role==='enter'){
      if(c.type===1)mix=progress<.27?.14*ease(progress/.27):.14+.86*ease((progress-.27)/.73);
      else if(c.type===2)mix=progress<.4?.68*ease(progress/.4):progress<.62?.68-.25*ease((progress-.4)/.22):.43+.57*ease((progress-.62)/.38);
      else if(c.type===3)mix=progress<.26?0:ease((progress-.26)/.74);
      const sidestep=Math.sin(progress*Math.PI)*(c.type===4?13:c.type===0?7:0);
      X=job.from.x+(X-job.from.x)*mix-job.ny*sidestep;
      Y=job.from.y+(Y-job.from.y)*mix+job.nx*sidestep;
      depth=job.fromZ+(depth-job.fromZ)*mix+(c.type===1?Math.sin(progress*Math.PI)*57:0);
      exchangeScale=(job.fromSize/c.size)*(1-mix)+1.16*mix;
    }else{
      if(c.type===3)mix=progress<.25?0:ease((progress-.25)/.75);
      else if(c.type===4)mix=.67*ease(progress)+.33*progress;
      X+=(job.end.x-X)*mix;Y+=(job.end.y-Y)*mix;depth+=(job.outerZ-depth)*mix;
      exchangeScale=1.16*(1-mix)+(c.freeSize/c.size)*mix;
    }
  }
  const perspective=1000/(1000-depth);
  // Keep the whole rotated work clear of the hero, corners and viewport.
  const normal=Math.abs(pt.nx)*halfW+Math.abs(pt.ny)*halfH;
  const tangent=Math.abs(pt.ny)*halfW+Math.abs(pt.nx)*halfH;
  const clearX=Math.max(route.x-X,X-route.x-route.w);
  const clearY=Math.max(route.y-Y,Y-route.y-route.h);
  const cornerFit=Math.max((clearX-7)/halfW,(clearY-7)/halfH);
  let scale=Math.max(0,Math.min(.94*perspective,exchangeScale,(route.r+bob-5)/normal,(route.r*2.4-bob)/normal,cornerFit,
    pitch*.54/tangent, (X-2)/halfW,(W-X-2)/halfW,(Y-2)/halfH,(H-Y-2)/halfH));
  let clear=1;
  // Leave labels in their original place. Images shrink on approach and
  // pass behind the lettering instead of obscuring it.
  for(const r of frameText){
    const freeX=Math.max(r.left-X,X-r.right,0),freeY=Math.max(r.top-Y,Y-r.bottom,0);
    const safe=Math.max(freeX/halfW,freeY/halfH);
    if(safe<scale){
      clear=Math.min(clear,clamp(safe/Math.max(.01,scale),.14,1));
      scale=Math.min(scale,Math.max(safe,scale*.5));
    }
  }
  scale=Math.max(.001,scale);
  const px=W*.5+(X-W*.5)/perspective,py=H*.32+(Y-H*.32)/perspective;
  c.el.style.transform=`translate3d(${px-c.size/2}px,${py-c.boxH/2}px,${depth}px) rotate(${tilt}deg) rotateY(${tipY}rad) rotateX(${tipX}rad) scale(${scale/perspective})`;
  c.el.style.opacity=String(caught?Math.max(.65,clear):clear);
  c.el.style.filter='none';
  c.el.style.zIndex=String(caught?5000:4300+Math.round(depth));
}
function select(w,fit=true){selected=w;if($('#study-link'))$('#study-link').href=`/works/${w.id}/`;$('#hero').alt=$('#full').alt=w.alt||'study';$('#hero').src=`assets/${w.id}.jpg`;$('#full').src=`assets/${w.id}.jpg`;creatures.forEach(c=>c.el.setAttribute('aria-pressed',String(c.w===w)));$('#hero').onload=()=>{hero.aspect=$('#hero').naturalWidth/$('#hero').naturalHeight;if(fit){placeHero();creatures.forEach(c=>{c.baseZ=c.z});if(selected===w&&!drag&&!wordDrag)composeFrame()}};}
function visible(c){return !c.removed&&(filter==='all'||c.w.category===filter)}
function updateVisible(){creatures.forEach(c=>c.el.hidden=!visible(c));}
function makeCreature(w,i){const size=W<650?rand(34,44):rand(40,60);const el=layer.querySelector(`[data-work-id="${w.id}"]`)||document.createElement('button');el.className='creature';el.style.setProperty('--cw',size+'px');el.style.setProperty('--ch',(size*.8)+'px');el.setAttribute('aria-label',w.alt||`study ${i+1}, ${w.category}`);el.setAttribute('aria-pressed',String(w===selected));const img=el.querySelector('img')||new Image();img.src=`assets/${w.id}.jpg`;img.alt=w.alt||'study';img.draggable=false;el.append(img);layer.append(el);let c={w,el,img,size,freeSize:size,x:0,y:0,vx:0,vy:0,type:i%5,phase:rand(0,Math.PI*2),depth:rand(0,1),removed:false,shredding:false,burst:0};spawn(c);el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={kind:'creature',c,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,time:performance.now(),moved:false,dx:0,dy:0,homeOffset:c.anchor?.offset||0,tx:c.anchor?.tx||0,ty:c.anchor?.ty||0};el.classList.add('grabbed');el.setPointerCapture(e.pointerId)});el.addEventListener('click',e=>{if(e.detail===0)select(w)});return c;}
// Only a release of the stretched word can emit these temporary copies.
// They share the gallery's projection, but never spawn from the sky.
const joyFlights=[];
function clearJoyFlights(){
  for(const p of joyFlights)p.el.remove();
  joyFlights.length=0;
}
function launchJoyWorks(x,y,energy){
  if(paused)return;
  const pool=creatures.filter(c=>visible(c)&&c.img.complete&&c.img.naturalWidth);
  if(!pool.length)return;
  const count=Math.round(15+energy*15),force=Math.min(2,energy+.5);
  const batch=document.createDocumentFragment();
  for(let i=0;i<count;i++){
    const angle=rand(0,2*Math.PI),z=rand(-1450,100),size=rand(9,27);
    const origin=unproject(x-sceneRect.left,y-sceneRect.top,z);
    const el=new Image();
    el.src=pool[Math.floor(rand(0,pool.length))].img.src;
    el.className='joy-flight';
    el.alt='';el.draggable=false;
    el.setAttribute('aria-hidden','true');
    el.style.cssText='position:fixed;left:0;top:0;z-index:25;object-fit:contain;pointer-events:none;opacity:0;width:'+size+'px;height:'+size+'px';
    batch.append(el);
    joyFlights.push({el,...origin,z,size,age:0,life:rand(1.55,2.45),angle:rand(-.45,.45),
      vx:Math.cos(angle)*rand(30,160)*force,vy:Math.sin(angle)*rand(20,140)*force-80});
  }
  while(joyFlights.length>180)joyFlights.shift().el.remove();
  document.body.append(batch);
}
function moveJoyFlights(dt){
  if(paused)return;
  for(let i=joyFlights.length-1;i>=0;i--){
    const p=joyFlights[i];
    p.age+=dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=48*dt;p.z-=85*dt;
    const view=project(p.x,p.y,p.z),half=p.size/2;
    if(p.age>=p.life||view.y< -half||view.y>H+half||view.x< -half||view.x>W+half){
      p.el.remove();joyFlights.splice(i,1);continue;
    }
    const rot=p.angle+Math.sin(p.age*.8)*.2;
    p.el.style.transform=`translate3d(${view.x+sceneRect.left-half}px,${view.y+sceneRect.top-half}px,0) rotate(${rot}rad) scale(${view.scale})`;
    p.el.style.opacity=String(Math.min(1,.32+4*p.age,2.5*(p.life-p.age))*clamp(view.scale,.3,1));
  }
}
function kick(force=1){creatures.filter(visible).forEach(c=>{c.vx+=rand(-140,140)*force;c.vy+=rand(-120,120)*force;c.burst=1});}
function setFilter(v){clearJoyFlights();filter=v;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===v)));updateVisible();}
// Keep #joy as one word. Trace its actual typeface once, then deform that
// outline at the point of contact. At rest the normal text is displayed.
function joyOutline(s){
  const css=getComputedStyle(s.el);
  const w=parseFloat(css.width),h=parseFloat(css.height),pad=.24*h;
  const key=[w,h,css.fontFamily,css.fontWeight,css.fontStyle,css.fontSize,css.letterSpacing].join('|');
  if(s.outline?.key===key)return s.outline;
  const k=clamp(310/h,1.3,11),surface=document.createElement('canvas');
  const W=surface.width=Math.ceil((w+pad*2)*k),H=surface.height=Math.ceil((h+pad*2)*k);
  const pen=surface.getContext('2d',{willReadFrequently:true});
  pen.font=css.fontStyle+' '+css.fontWeight+' '+parseFloat(css.fontSize)*k+'px '+css.fontFamily;
  pen.letterSpacing=((parseFloat(css.letterSpacing)||0)*k)+'px';
  const m=pen.measureText(s.el.textContent);
  const ascent=m.fontBoundingBoxAscent||h*k*.89,descent=m.fontBoundingBoxDescent||h*k*.21;
  pen.fillText(s.el.textContent,pad*k,pad*k+(h*k+ascent-descent)*.5);
  const pixels=pen.getImageData(0,0,W,H).data,alpha=i=>pixels[4*i+3];
  // Join neighbouring half-opacity crossings into closed contours. Counters
  // such as the opening in the o are preserved by the even-odd fill.
  const graph=new Map();
  function crossing(i,step){
    const id=i*2+(step===1?0:1);
    let node=graph.get(id);
    if(!node){
      const u=(127.5-alpha(i))/(alpha(i+step)-alpha(i));
      node={x:(i%W+.5+(step===1?u:0))/k-pad,
            y:(Math.floor(i/W)+.5+(step===W?u:0))/k-pad,links:[]};
      graph.set(id,node);
    }
    return node;
  }
  function join(a,b){a.links.push(b);b.links.push(a)}
  for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
    const i=x+y*W,a=alpha(i)>127,b=alpha(i+1)>127,c=alpha(i+W+1)>127,d=alpha(i+W)>127;
    if(a===b&&b===c&&c===d)continue;
    const q=[];
    if(a!==b)q.push(crossing(i,1));
    if(b!==c)q.push(crossing(i+1,W));
    if(c!==d)q.push(crossing(i+W,1));
    if(d!==a)q.push(crossing(i,W));
    join(q[0],q[1]);if(q.length===4)join(q[2],q[3]);
  }
  const rings=[];
  for(const first of graph.values()){
    if(first.visited)continue;
    let v=first;const ring=[];
    while(v&&!v.visited){v.visited=true;ring.push(v);v=v.links.find(n=>!n.visited)}
    if(ring.length<6)continue;
    const curve=[];
    for(let i=0;i<ring.length;i+=2){
      const a=ring[(i+ring.length-1)%ring.length],b=ring[i],c=ring[(i+1)%ring.length];
      const x=(a.x+2*b.x+c.x)/4,y=(a.y+2*b.y+c.y)/4;
      curve.push({x,y});
    }
    rings.push(curve);
  }
  s.outline={w,h,key,rings,color:css.color};
  return s.outline;
}
function joySurface(s){
  if(s.flex)return s.flex;
  const outline=joyOutline(s);
  if(!outline.rings.length)return null;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none';
  path.setAttribute('fill',outline.color);path.setAttribute('fill-rule','evenodd');
  path.style.cssText='pointer-events:visiblePainted;touch-action:none';
  svg.append(path);
  path.setAttribute('stroke',outline.color);path.setAttribute('stroke-linejoin','round');
  const original=s.el.style.color;
  s.el.append(svg);s.el.style.color='transparent';
  const sheet=s.flex={...outline,bands:[],svg,path,original,anim:null};
  paintJoy(sheet);
  return sheet;
}
function joyLocal(s,e){
  const r=s.el.getBoundingClientRect(),f=s.flex;
  const dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5;
  const a=s.baseRot*Math.PI/180,c=Math.cos(a),b=Math.sin(a);
  return [f.w/2+c*dx+b*dy,f.h/2-b*dx+c*dy];
}
// A short, broad tug moves the surrounding ink. A second, tighter one
// stretches just the stroke under the pointer. Both act on the same path.
function spread(t){
  return t>=1?0:t<=0?1:1-t*t*(3-2*t);
}
function bandJoy(fields,x,y,dx,dy,reach,width,neck,bow=0){
  const length=Math.hypot(dx,dy);
  if(length<.0001)return;
  const steps=Math.ceil(length/(.17*reach));
  fields.push({x,y,c:dx/length,s:dy/length,length,reach,width,neck,bow,steps,step:length/steps});
}
// Walk the grip along the drag. Small steps keep the contour ordered even
// when the pointer crosses another stroke or goes several word widths away.
function tugAlong(b,u,v){
  const q=1-v*v/(b.width*b.width);
  if(q<=0||u<=-b.reach||u>=b.length+b.reach)return u;
  for(let i=0;i<b.steps;i++){
    const s=(u-i*b.step)/b.reach;
    if(s<=-1)break;
    const k=q-s*s;
    if(k>0)u+=b.step*k*k;
  }
  return u;
}
function tugAcross(b,u,v){
  const k=spread(Math.abs(v)/b.width);
  const neck=spread((b.length-u)/(b.length+.16*b.reach));
  const t=clamp(u/b.length,0,1),arch=4*t*(1-t);
  return v+k*(b.bow*arch*arch-v*neck*b.neck);
}
function joyPoint(p,bands,reverse=false){
  let x=p.x,y=p.y;
  for(let j=0;j<bands.length;j++){
    const b=bands[reverse?bands.length-1-j:j];
    const dx=x-b.x,dy=y-b.y,u=dx*b.c+dy*b.s,v=dy*b.c-dx*b.s;
    if(Math.abs(v)>=b.width||u<=-b.reach)continue;
    let a,r;
    if(!reverse){
      a=tugAlong(b,u,v);r=tugAcross(b,a,v);
    }else{
      // A press during recoil needs the material point under it, not the
      // current screen position. Invert the two monotone steps in reverse.
      let lo=-b.width,hi=b.width;
      for(let i=0;i<24;i++){
        const mid=(lo+hi)*.5;
        if(tugAcross(b,u,mid)<v)lo=mid;else hi=mid;
      }
      r=(lo+hi)*.5;lo=u-b.length;hi=u;
      for(let i=0;i<25;i++){
        const mid=(lo+hi)*.5;
        if(tugAlong(b,mid,r)<u)lo=mid;else hi=mid;
      }
      a=(lo+hi)*.5;
    }
    x=b.x+a*b.c-r*b.s;y=b.y+a*b.s+r*b.c;
  }
  return {x,y};
}
function paintJoy(F){
  let d='';
  const limit=Math.max(2.4,F.h*.026)**2;
  // Subdivide only the sections that have grown long, especially on touch.
  function line(a,b,p,q,depth){
    if(depth<4&&(p.x-q.x)**2+(p.y-q.y)**2>limit){
      const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2},v=joyPoint(m,F.bands);
      line(a,m,p,v,depth+1);line(m,b,v,q,depth+1);
    }else d+=q.x.toFixed(2)+' '+q.y.toFixed(2)+' ';
  }
  for(const curve of F.rings){
    let a=curve[curve.length-1],p=joyPoint(a,F.bands);
    d+='M';
    for(const b of curve){
      const q=joyPoint(b,F.bands);
      line(a,b,p,q,0);
      a=b;p=q;
    }
    d+='Z';
  }
  F.path.setAttribute('d',d);
  F.path.setAttribute('stroke-width',F.weight||0);
}
function grabJoy(d,e){
  const s=d.s,F=joySurface(s);
  d.grip={id:e.pointerId,moved:false,time:e.timeStamp,vx:0,vy:0};
  if(!F)return;
  const [x,y]=joyLocal(s,e);
  const start=joyPoint({x,y},F.bands,true);
  const base=joyPoint(start,F.bands.slice(0,F.baseCount||0));
  F.anim=null;
  Object.assign(d.grip,{x,y,gx:start.x,gy:start.y,startX:x,startY:y,
    bodyX:base.x-start.x,bodyY:base.y-start.y,bvx:0,bvy:0,dirty:false});
}
function shapeJoy(F,g,dt){
  const h=F.h,x=g.gx,y=g.gy,dx=g.x-x,dy=g.y-y;
  const len=Math.hypot(dx,dy),taut=1-Math.exp(-1.45*len/h);
  const gain=.37*h*taut/(len||1);
  const tx=gain*dx,ty=gain*dy;
  // Only the surrounding ink has inertia. The point in hand stays pinned.
  const omega=15+4*taut,steps=Math.max(1,Math.ceil(dt*150)),step=dt/steps;
  for(let i=0;i<steps;i++){
    g.bvx+=((tx-g.bodyX)*omega*omega-g.bvx*omega*.93)*step;
    g.bvy+=((ty-g.bodyY)*omega*omega-g.bvy*omega*.93)*step;
    g.bodyX+=g.bvx*step;g.bodyY+=g.bvy*step;
  }
  if(Math.hypot(g.bodyX-tx,g.bodyY-ty)<.006&&Math.hypot(g.bvx,g.bvy)<.1){
    g.bodyX=tx;g.bodyY=ty;g.bvx=g.bvy=0;g.dirty=false;
  }
  const ax=g.bodyX,ay=g.bodyY,ex=dx-ax,ey=dy-ay;
  const travel=Math.hypot(ex,ey),sag=(ay*ex-ax*ey)/(travel||1);
  const bow=.101*h*Math.tanh(sag/(.10*h))*Math.min(1,travel/(.56*h));
  const bands=F.bands=[];
  bandJoy(bands,x,y,ax,ay,.88*h,.78*h,.15*taut);
  F.baseCount=bands.length;
  bandJoy(bands,x+ax,y+ay,ex,ey,.42*h,.355*h,.465*taut,bow);
  F.weight=Math.min(1.55,.011*h)*taut;
  paintJoy(F);
}
// If the initial press was in a counter or gap, catch the closest contour
// in the direction of travel. Ease the gap closed over the first few pixels.
function catchJoy(F,g,x,y){
  const dx=x-g.startX,dy=y-g.startY,len=Math.hypot(dx,dy);
  let inside=false,best=Infinity,hit;
  for(const curve of F.rings){
    let prev=curve[curve.length-1];
    for(const p of curve){
      const u=p.x-g.startX,v=p.y-g.startY;
      if((v>0)!==(prev.y>g.startY)&&u>v*(prev.x-p.x)/(prev.y-p.y))inside=!inside;
      const score=Math.hypot(u,v)-.65*(u*dx+v*dy)/len;
      if(score<best){best=score;hit=p}
      prev=p;
    }
  }
  if(inside||!hit)return;
  const ox=hit.x-g.startX,oy=hit.y-g.startY;
  Object.assign(g,{gx:hit.x,gy:hit.y,
    gap:{ox,oy,reach:Math.max(.1*F.w,1.7*Math.hypot(ox,oy))}});
}
function pullJoy(d,e){
  const g=d.grip,F=d.s.flex;
  if(!F||e.pointerId!==g.id)return;
  let [x,y]=joyLocal(d.s,e);
  const distance=Math.hypot(x-g.startX,y-g.startY);
  if(!g.moved&&distance<2)return;
  if(!g.moved&&!F.bands.length)catchJoy(F,g,x,y);
  g.moved=true;
  if(g.gap){
    const t=Math.min(1,distance/g.gap.reach),bias=1-t*t*(3-2*t);
    x+=g.gap.ox*bias;y+=g.gap.oy*bias;
  }
  const dt=clamp((e.timeStamp-g.time)*.001,.005,.09),factor=1-Math.exp(-dt*28);
  g.vx+=((x-g.x)/dt-g.vx)*factor;g.vy+=((y-g.y)/dt-g.vy)*factor;
  g.x=x;g.y=y;g.time=e.timeStamp;
  g.dirty=true;
}
function releaseJoy(d,e){
  const g=d.grip,F=d.s.flex;
  if(!F){restJoy(d.s);return}
  if(e.clientX!==d.px||e.clientY!==d.py)pullJoy(d,e);
  const energy=Math.min(3.4,Math.hypot(g.x-g.startX,g.y-g.startY)/Math.max(25,F.w));
  if(g.moved)launchJoyWorks(e.clientX,e.clientY,energy);
  kick(energy*.3);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){restJoy(d.s);return}
  const f=.64*Math.exp(-Math.max(0,e.timeStamp-g.time-12)/65);
  const vx=clamp(f*g.vx,-7*F.w,7*F.w),vy=clamp(f*g.vy,-7*F.h,7*F.h);
  const dx=g.x-g.gx,dy=g.y-g.gy;
  const speed=16+6*Math.min(1,energy/1.35);
  F.anim={age:0,g,dx,dy,vx,vy:g.moved?vy:-7.7*F.h,speed};
  shapeJoy(F,g,0);
}

function restJoy(s){
  if(s.flex){s.flex.svg.remove();s.el.style.color=s.flex.original;s.flex=null}
  s.x=s.tx;s.y=s.ty;s.el.style.zIndex='';
  s.el.style.transform=`translate(${s.x}px,${s.y}px) rotate(${s.baseRot}deg) scale(1,1)`;
}
function moveJoy(s,dt){
  const F=s.flex;
  if(!F){
    if(s.x!==s.tx||s.y!==s.ty)restJoy(s);
    return;
  }
  if(wordDrag?.s===s){
    const g=wordDrag.grip;
    if(g.dirty)shapeJoy(F,g,dt);
    return;
  }
  const r=F.anim;
  if(!r){restJoy(s);return}
  const t=r.age+=dt;
  if(t>=1.15){restJoy(s);return}
  // Carry release velocity into a damped spring. Limit overshoot for a very
  // long pull so the returning tip never flies across the whole screen.
  const decay=r.speed*.51,w=r.speed*.86,sin=Math.sin(w*t);
  const envelope=Math.exp(-decay*t),travel=envelope*sin/w;
  let home=envelope*(Math.cos(w*t)+decay*sin/w);
  if(home<0){
    const q=-home*Math.hypot(r.dx,r.dy)/(.35*F.h);
    if(q>.001)home*=Math.tanh(q)/q;
  }
  const g=r.g;
  g.x=g.gx+r.dx*home+r.vx*travel;
  g.y=g.gy+r.dy*home+r.vy*travel;
  shapeJoy(F,g,dt);
}


function initialiseWords(){document.querySelectorAll('.word').forEach((el,i)=>{const s={el,x:0,y:0,tx:0,ty:0,vx:0,vy:0,sx:1,sy:1,vsx:0,vsy:0,rot:Number(el.dataset.rotation ?? (el.classList.contains('thanks')?-7:(i%3-1)*2.5)),vr:0,elastic:el.id==='joy',baseRot:Number(el.dataset.rotation ?? (el.classList.contains('thanks')?-7:(i%3-1)*2.5))};wordStates.push(s);if(s.elastic){restJoy(s);el.addEventListener('lostpointercapture',e=>{if(wordDrag?.s===s&&wordDrag.grip?.id===e.pointerId){wordDrag=null;restJoy(s)}});for(const event of ['blur','resize'])window.addEventListener(event,()=>{if(wordDrag?.s===s)wordDrag=null;restJoy(s)})}el.addEventListener('pointerdown',e=>{if(e.button!==0||wordDrag?.s.elastic)return;e.preventDefault();e.stopPropagation();wordDrag={s,x:e.clientX,y:e.clientY,sx:s.x,sy:s.y,width:el.offsetWidth,px:e.clientX,py:e.clientY,dx:0,dy:0};if(s.elastic)grabJoy(wordDrag,e);el.setPointerCapture(e.pointerId);el.style.zIndex='80'});el.addEventListener('keydown',e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(d){e.preventDefault();s.tx+=d[0];s.ty+=d[1]}});});}
function beginHero(e,corner){if(e.button!==0)return;e.preventDefault();drag={kind:corner?'stretch':'hero',corner,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,time:performance.now(),moved:false,dx:0,dy:0,hx:hero.x,hy:hero.y,sx:hero.sx,sy:hero.sy};e.currentTarget.setPointerCapture(e.pointerId)}
$('#hero-surface').addEventListener('pointerdown',e=>beginHero(e));document.querySelectorAll('.handle').forEach(el=>el.addEventListener('pointerdown',e=>beginHero(e,el.dataset.corner)));
document.addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY;pointer.kind=e.pointerType;pointer.active=true;const cursor=$('#cad-cursor');cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';cursor.classList.toggle('active',e.pointerType!=='touch'&&!$('#viewer').open&&!$('#guide').open);if(wordDrag){const d=wordDrag,s=d.s;if(s.elastic&&d.grip.id!==e.pointerId)return;d.dx=e.clientX-d.px;d.dy=e.clientY-d.py;d.px=e.clientX;d.py=e.clientY;if(s.elastic){pullJoy(d,e)}else{s.x=d.sx+e.clientX-d.x;s.y=d.sy+e.clientY-d.y;s.tx=s.x;s.ty=s.y;s.rot=s.baseRot+clamp(d.dx,-14,14)}return}if(!drag)return;const d=drag;d.dx=e.clientX-d.px;d.dy=e.clientY-d.py;d.px=e.clientX;d.py=e.clientY;d.moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>4;if(d.kind==='creature'){const world=unproject(e.clientX-sceneRect.left,e.clientY-sceneRect.top,d.c.z);d.c.x=world.x;d.c.y=world.y;d.c.vx=d.dx*25;d.c.vy=d.dy*25;}else if(d.kind==='hero'){hero.x=d.hx+e.clientX-d.x;hero.y=d.hy+e.clientY-d.y;hero.rot=clamp(d.dx*.16,-3,3)}else{let dx=(e.clientX-d.x)*(d.corner.includes('e')?1:-1),dy=(e.clientY-d.y)*(d.corner.includes('s')?1:-1);hero.sx=clamp(d.sx+dx/hero.w,.45,Math.min(1.35,W*.82/hero.w));hero.sy=clamp(d.sy+dy/hero.h,.45,Math.min(1.35,H*.86/hero.h));hero.rot=clamp((dx-dy)*.012,-6,6)}});
function release(e){if(wordDrag){let d=wordDrag,s=d.s;if(s.elastic){if(d.grip.id!==e.pointerId)return;releaseJoy(d,e)}else{s.vx=d.dx*10;s.vy=d.dy*10;s.tx=clamp(s.tx,-innerWidth*.65,innerWidth*.65);s.ty=clamp(s.ty,-innerHeight*.65,innerHeight*.65)}wordDrag=null;return}if(!drag)return;const d=drag;drag=null;if(d.kind==='creature'){d.c.el.classList.remove('grabbed');if(!d.moved){select(d.c.w)}else{d.c.vx=clamp(d.dx*28,-600,600);d.c.vy=clamp(d.dy*28,-500,500);d.c.burst=1}}else{hero.vr=clamp(d.dx*.4,-15,15);if(d.kind==='stretch'){let strength=Math.abs(hero.sx-1)+Math.abs(hero.sy-1);kick(strength*2);hero.vsx=clamp(d.dx*.01,-.5,.5);hero.vsy=clamp(d.dy*.01,-.5,.5)}}}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',e=>{if(wordDrag?.s.elastic){if(wordDrag.grip.id!==e.pointerId)return;restJoy(wordDrag.s)}if(drag?.c)drag.c.el.classList.remove('grabbed');drag=wordDrag=null});
// The outside field stays loose: curious, wary, looping, leisurely and
// playful studies steer independently without occupying frame positions.
// Outside the frame each work picks an actual destination and makes
// independent decisions about how long to stay or whether to reconsider.
function outsideTarget(c,p,room){
  const m=studyMind(c),r=m.roll,habit=c.outside;
  const reach=m.kind==='glider'?132:m.kind==='dart'?105:m.kind==='dreamer'?58:m.kind==='inspector'?89:120;
  let chosen=null;
  for(let i=0;i<16;i++){
    const angle=r()*Math.PI*2,step=reach*(.47+r()*.53)*(W<650?.78:1);
    const x=clamp(p.x+Math.cos(angle)*step,23,W-23),y=clamp(p.y+Math.sin(angle)*step,85,H-60);
    const R=heroBounds(),pad=Math.min(W<650?19:39,c.size*.6+11);
    const valid=(p.x<R.x-pad&&x<R.x-pad)||(p.x>R.x+R.w+pad&&x>R.x+R.w+pad)||
      (p.y<R.y-pad&&y<R.y-pad)||(p.y>R.y+R.h+pad&&y>R.y+R.h+pad);
    if(valid&&Math.hypot(x-p.x,y-p.y)>16){chosen={x,y};break;}
  }
  if(!chosen){
    const toward=room?{x:room.x+room.w/2,y:room.y+room.h/2}:{x:W/2,y:H/2};
    const dx=p.x-toward.x,dy=p.y-toward.y,d=Math.hypot(dx,dy)||1;
    chosen={x:clamp(p.x+dx/d*38,22,W-22),y:clamp(p.y+dy/d*38,82,H-57)};
  }
  habit.from={x:p.x,y:p.y};habit.goal=chosen;habit.at=0;habit.ttl=(2.8+r()*2.5)*m.patience;
  habit.rethink=m.kind==='inspector'&&r()<.67;
  const acts={inspector:'approach',dreamer:'amble',glider:'glide',dart:'dart',wanderer:'explore'};
  showIntent(c,acts[m.kind]);
}
function outsideDrive(c,baseX,baseY,phase,dt){
  const m=studyMind(c),r=m.roll,p=project(c.x,c.y,c.z),room=frameCount?frameRoute():null;
  const feel=c.outside??={at:0,after:.1+r()*.84,goal:null,rethink:false,from:null};
  feel.at+=dt;feel.after-=dt;
  if(!feel.goal&&feel.after<=0)outsideTarget(c,p,room);
  let vx=0,vy=0;
  if(feel.goal){
    const dx=feel.goal.x-p.x,dy=feel.goal.y-p.y,d=Math.hypot(dx,dy);
    if(feel.rethink&&feel.at>(.67+m.patience*.22)){
      feel.rethink=false;feel.goal={...feel.from};feel.at=0;showIntent(c,'reconsider');
    }else if(d<8||feel.at>feel.ttl){
      feel.goal=null;
      feel.after=(m.kind==='dreamer'?1.8+r()*1.4:m.kind==='glider'?.2+r()*.32:.48+r()*1.12)*m.patience;
      showIntent(c,feel.after>1?'rest':'look');
    }else{
      const speed=({glider:40,dart:78,inspector:36,dreamer:22,wanderer:54})[m.kind]*m.pace;
      const stride=m.kind==='dart'?.5+Math.sin(feel.at*4)**4*.66:m.kind==='glider'?1:.82+Math.sin(feel.at*1.6+phase)*.16;
      const gain=Math.min(speed*stride,d*(m.kind==='dreamer'?1.5:3.6))/(Math.max(1,d)*p.scale);
      vx=dx*gain;vy=dy*gain;
    }
  }
  let ax=vx+baseX*(feel.goal?.24:.09),ay=vy+baseY*(feel.goal?.24:.09);
  const mx=pointer.x-sceneRect.left,my=pointer.y-sceneRect.top;
  const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);
  const proximity=pointer.active&&pointer.kind!=='touch'&&!wordDrag&&!drag&&document.activeElement!==c.el&&d>1&&d<100;
  if(proximity){
    const f=1-d/100,ux=dx/d,uy=dy/d;
    const radial=m.kind==='inspector'&&d>30?-36*f:m.kind==='dart'?96*f:26*f;
    const tangent=m.kind==='wanderer'?48*f:0;
    ax+=(ux*radial-uy*tangent)/p.scale;ay+=(uy*radial+ux*tangent)/p.scale;
  }
  const guard=W<650?23:32;
  ax+=(Math.max(0,guard-p.x)-Math.max(0,p.x-(W-guard)))*.84;
  ay+=(Math.max(0,guard-p.y)-Math.max(0,p.y-(H-guard-20)))*.78;
  return [ax,ay];
}
function moveCreatures(dt){const b=heroBounds(),route=frameCount?frameRoute():null;exchangeFrame(route);spaceFrameTraffic(route);creatures.forEach((c,i)=>{if(!visible(c)&&!c.shredding)return;let caught=drag?.c===c;if(c.anchor){renderFrameStudy(c,dt,caught,route);return;}let phase=t+c.phase,depth=(Math.sin(phase*.48)+1)/2,scale=1,rot=0,rx=0,ry=0,lift=0;if(!paused&&!caught){c.z=c.baseZ+Math.sin(phase*(frameActive?.17+c.type*.065:.24))*160*(frameActive?[1.24,1.34,.86,.62,1.13][c.type]:1);const speed=[12,20,16,9,11][c.type];let ax=Math.cos(phase*.45+i)*speed,ay=Math.sin(phase*.39+i)*speed*.7;if(c.type===0){ax=Math.sin(c.phase+i)*speed;ay=Math.cos(phase*.2)*2;rot=Math.sin(phase*9)*5;lift=Math.abs(Math.sin(phase*9))*3}else if(c.type===1){ay=Math.cos(phase*1.3)*24;lift=Math.sin(phase*2)*9;rx=Math.sin(phase*7)*16;ry=Math.cos(phase)*20;rot=Math.cos(phase*1.3)*9}else if(c.type===2){ax=Math.cos(phase*.6)*26;ay=Math.sin(phase*2.8)*13;ry=Math.sin(phase*3)*23;rot=Math.sin(phase*2)*9}else if(c.type===3){lift=Math.abs(Math.sin(phase*2.7))**4*28;ax=Math.sin(c.phase)*12;rx=lift*.6;rot=Math.sin(phase*2.7)*8}else{ay=Math.sin(phase*3.8)*12;ax=Math.cos(phase*.4)*13;ry=Math.sin(phase*4)*18;rot=Math.sin(phase*4)*15}if(frameActive){[ax,ay]=outsideDrive(c,ax,ay,phase,dt);}else{const mp=unproject(pointer.x-sceneRect.left,pointer.y-sceneRect.top,c.z);let mx=mp.x,my=mp.y,d=Math.hypot(c.x-mx,c.y-my);if(pointer.active&&d<78&&d>1){ax+=(c.x-mx)/d*(78-d)*.65;ay+=(c.y-my)/d*(78-d)*.65}}c.vx+=(ax-c.vx)*dt*(c.burst>0?.6:1.5);c.vy+=(ay-c.vy)*dt*(c.burst>0?.6:1.5);c.burst=Math.max(0,c.burst-dt*.8);c.x+=c.vx*dt;c.y+=c.vy*dt;}const screen=project(c.x,c.y-lift,c.z);if(!caught){const adjusted={x:screen.x,y:screen.y,size:c.size*screen.scale};validPosition(adjusted);c.shown={x:adjusted.x,y:adjusted.y};const world=unproject(adjusted.x,adjusted.y,c.z);c.x=world.x;c.y=world.y+lift;}else{scale=1.2;rot=clamp(c.vx*.015,-20,20)}
c.el.style.transform=`translate3d(${c.x-camera.x-c.size/2}px,${c.y-camera.y-lift-c.size*.4}px,${c.z}px) rotateX(${rx+12}deg) rotateY(${ry}deg) rotate(${rot}deg) scale(${scale})`;
c.el.style.opacity=String(caught?1:clamp(.45+screen.scale*.55,.45,1));c.el.style.filter=`blur(${caught?0:Math.max(0,-c.z-900)/3800}px)`;c.el.style.zIndex=String(caught?5000:Math.round(c.z+3000));});}

function moveHero(dt){if(drag?.kind!=='stretch'){hero.vsx+=(1-hero.sx)*95*dt-hero.vsx*8*dt;hero.vsy+=(1-hero.sy)*95*dt-hero.vsy*8*dt;hero.sx=clamp(hero.sx+hero.vsx*dt,.35,1.45);hero.sy=clamp(hero.sy+hero.vsy*dt,.35,1.45)}if(drag?.kind!=='hero'&&drag?.kind!=='stretch'){hero.vr+=-hero.rot*90*dt-hero.vr*8*dt;hero.rot+=hero.vr*dt}renderHero();}
function moveWords(dt){wordStates.forEach(s=>{if(s.elastic){moveJoy(s,dt);return}if(wordDrag?.s!==s){s.vx+=((s.tx-s.x)*65-s.vx*8)*dt;s.vy+=((s.ty-s.y)*65-s.vy*8)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vsx+=((1-s.sx)*110-s.vsx*7)*dt;s.vsy+=((1-s.sy)*110-s.vsy*7)*dt;s.sx=clamp(s.sx+s.vsx*dt,.2,5);s.sy=clamp(s.sy+s.vsy*dt,.2,3);s.vr+=((s.baseRot-s.rot)*70-s.vr*7)*dt;s.rot+=s.vr*dt;}s.el.style.transform=`translate(${s.x}px,${s.y}px) rotate(${s.rot}deg) scale(${s.sx},${s.sy})`;});}
function frame(now){let dt=Math.min((now-last)/1000||.016,.032);last=now;if(!paused)t+=dt;updateCamera(dt);moveHero(dt);moveWords(dt);moveCreatures(dt);moveJoyFlights(dt);requestAnimationFrame(frame);}
function reset(){removed=[];creatures.forEach(c=>{c.removed=c.shredding=false;c.el.hidden=false});placeHero();creatures.forEach(spawn);wordStates.forEach(s=>{s.tx=s.ty=0;s.sx=s.sy=1;s.vx=s.vy=0;if(s.elastic){if(wordDrag?.s===s)wordDrag=null;restJoy(s)}});heroEl.style.opacity='1';setFilter('all');frameActive=!document.body.dataset.theme;composeFrame();notify('みんな、元の場所へ。');}
$('#hero-surface').ondblclick=()=>$('#viewer').showModal();$('#hero-surface').onkeydown=e=>{if(e.key==='Enter')$('#viewer').showModal()};$('#close').onclick=()=>$('#viewer').close();if($('#help'))$('#help').onclick=()=>$('#guide').showModal();$('#close-guide').onclick=()=>$('#guide').close();if($('.filters'))$('.filters').onclick=e=>{let b=e.target.closest('[data-filter]');if(b)setFilter(b.dataset.filter)};if($('#pause'))$('#pause').onclick=()=>{paused=!paused;updatePause()};if($('#scatter'))$('#scatter').onclick=()=>{kick(2);if(paused){paused=false;updatePause()}};if($('#reset'))$('#reset').onclick=reset;
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=performance.now()});document.addEventListener('pointerout',e=>{if(!e.relatedTarget){pointer.active=false;$('#cad-cursor').classList.remove('active')}});initialiseWords();resize();updatePause();requestAnimationFrame(frame);
fetch('works.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{works=document.body.dataset.theme?data.filter(w=>(w.themes||[]).includes(document.body.dataset.theme)):data;if($('#count'))$('#count').textContent=works.length;select(works.find(w=>w.id===document.body.dataset.initialWork)||works[Math.floor(Math.random()*works.length)],true);creatures=works.map(makeCreature);composeFrame();updateVisible();}).catch(()=>notify('作品を読み込めませんでした。再読み込みしてください。'));
