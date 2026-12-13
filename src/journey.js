import * as T from 'three';
import {V,mod,mix,limit,sat,smooth,rad,ease,ramp,UP,tau} from './core.js';
import {RAIL,CAR} from './track.js';
const anchor=[
 [0,-33.2,6.07,43.8,5.26,40,2],[72,-32.4,6.5,45.3,4.77,39,1],
 [175,-27,4.4,43,4.5,37.6,3],[272,-25,4.1,40,3.75,40.4,5],
 [427,-34,9.1,38,3.85,40,4],[538,-42,8,28,3.7,42,3],[664,-37,7,33,5.2,42,1],
 [837,-39,11,35,4,40,0],[973,-38,14,41,4,39,1],
 [1110,-49,13.9,49,10,46,4],[1159,-50,14.8,48,11.1,47,3],
 [1218,-58,17,46,13.7,48.3,4],[1294,-52,16,43,11,46,3],
 [1406,-32,4.4,42,3.93,39,2],[1601,-37,5.2,37,4,41,3],[1815,-41,12,31,5.4,44,2],
 [1995,-36,15,30,3.61,44,2],[2200,-32,6,45,3.3,41,3],[2357,-40,6,37,4,39,2],
 [2493,-34,8,41,4.5,43,1],[2627,-34,14.5,48,3,41,3],[2730,-28,10.1,47,4.3,40,3],
 [2837,-29.6,6.18,42.52,4.3,41,2],
 [2917.89219,-33.2,6.07,43.8,5.26,40,2]
];
// [entrance on the railway, motion, initial lens rig, final lens rig].
// Local rig tuples hold lateral, height, lead, look height, field of view, look lead, look sideways.
// From cab to waterline and back. The lens keeps moving through all cuts.
const edit=[
 [0,'rail',[-33,7.8,47,3.34,39,2],[-16,2.2,37,3.6,40.5,8]],
 [91,'rail',[-13,-3.8,33,-1,52,1],[-22,-1.7,13,3,48,-2]],
 [172,'rail',[25,23,-53,1,35,-1],[8,43,-59,2.1,37,2]],
 [260,'rail',[-9,5.5,49,2.65,31,16],[-6,3.75,41,3.2,33,10]],
 [317,'detail',[-5.61,2.43,32.46,2.53,34,21.42],[-3.76,1.36,31.77,1.94,37,23.5]],
 [363,'window',[.46,-.14,52],[-.28,-.035,52]],
 [453,'rail',[-38,14,26,4.66,46,8],[-42,8.2,5,3,46,3]],
 [498,'detail',[-8.7,1.86,25,1.66,39,6],[-6.3,1.23,17,1.56,39.7,2]],
 [524,'window',[.19,-.15,58],[-.23,-.08,51]],
 [569,'rail',[-14,2.25,-37,3.53,47,-11],[-31,4.4,-37,1.88,43,-3]],
 [654,'rail',[-52,19,-27,5.87,43,-1],[-45,37,-45,4.95,39,1]],
 [760,'shore',[-46,4.7,69,3.48,44,7],[-41,6.2,-56,3.9,43,1]],
 [883,'rail',[13,8.6,43,4,31,6],[24,4,39,2.42,38,5]],
 [965,'rail',[-9,81,11,0,32,0],[-23,64,6,0,35,0]],
 [1067,'rail',[-58,17,44,11.8,47,1,5],[-50,11,40,12.3,47,3,5]],
 [1187,'window',[-.14,.027,57],[.45,.36,61]],
 [1286,'rail',[-47,18,-34,6,42,-2],[-32,10,-45,8,41,-6]],
 [1385,'rail',[-11,-3.7,27,1.52,47,8],[-21,-.4,38,3.73,42,4]],
 [1445,'detail',[-6.8,-.87,7,.81,44,2],[-4.58,-.28,13,.794,42,8]],
 [1486,'rail',[9.1,4.86,-48,2,27,-6],[26.8,5.2,-37,2.96,37,-2]],
 [1590,'rail',[-41,21,18,7.62,49,1],[-56,20,-1,7.92,42,4]],
 [1712,'rail',[-36,6,47,5,40,5],[-29,4,39,5,40,4]],
 [1765,'harbor',[501.5,5.6,427.,7.05,26,4],[502.7,8.4,420.,7.6,28,2]],
 [1817,'rail',[-5,8.15,-46,.69,43,3],[-17,23,-54,.86,41,-5]],
 [1913,'window',[1.658,-.104,53],[.075,-.087,54]],
 [1998,'rail',[28,14,43,2,42,1],[13,5,46,1.6,37,6]],
 [2110,'rail',[-21,4,-44,2,38,-9],[-49,8,9,5,39,0]],
 [2228,'rail',[-31,4,41,2.26,41,3],[-32,3.6,31,3.65,40,3]],
 [2321,'rail',[-64,19,-23,6,35,1],[-55,8.8,-29,3.71,39,0]],
 [2415,'window',[.12,-.116,54],[-.61,-.018,57]],
 [2519,'rail',[-38,44,41,1,42,0],[-26,39,55,2,41,0]],
 [2631,'rail',[-12,24,-51,6.77,48.5,-5],[-19,16,-55,3.62,41.4,2]],
 [2728,'rail',[25,11,49,2,37,5],[20,7,38,3,38,3]],
 [2783,'beacon',[-158.21,35.96,54.32,9.5,24,4],[-158.15,35.76,56.57,9.67,20,8]],
 [2863,'rail',[-38,9,20,5,43,0],[-33.25,6.07,43.8,5.26,40,2]]
];
function sample(anchor,s){
 let key=0;while(key<anchor.length-2&&anchor[key+1][0]<=s)key++;
 const a=anchor[key],b=anchor[key+1],t=ease((s-a[0])/(b[0]-a[0]));
 return a.slice(1).map((v,k)=>mix(v,b[k+1],t))
}
export function compose(app) {
 const {camera,train,line,ground,state:s,towns}=app;
 const orbit={yaw:0,pitch:0,zoom:0,spin:0,lift:0,dolly:0};
 const walk={p:V(),speed:V(),keys:new Set(),pad:V(),yaw:0,pitch:0,dy:0,dp:0,move:0};
 const at=V(),pivot=V(),dir=V(),side=V(),step=V(),aim=new T.Vector3();
 const seat=train.seat,pos=seat.position,target=seat.target;
 const baseYaw=Math.atan2(target.z-pos.z,target.x-pos.x),basePitch=Math.atan2(target.y-pos.y,Math.hypot(target.x-pos.x,target.z-pos.z));
 const main=train.cars[1];
 const home=()=>{for(let k of Object.keys(orbit))orbit[k]=0};
 const shotIndex=()=>{let k=0;while(k<edit.length-1&&edit[k+1][0]<=s.track)k++;return k};
 function windowRig(yaw,pitch,fov){
  s.cabin=true;
  let wobble=Math.min(1.,s.speed/10)*(.00272*Math.sin(s.travel*1.12)+.00314*Math.cos(s.travel*.49));
  const narrow=ramp(.92,.45,camera.aspect);
  const az=baseYaw+yaw+.246*narrow+breathe(.004),e=limit(basePitch+pitch+wobble-.053*narrow,-1.35,1.31);
  at.copy(pos);at.y+=.0031*Math.cos(s.time*2.12);at.z+=breathe(.0041);
  at.applyQuaternion(main.quaternion).add(main.position);
  dir.set(Math.cos(az)*Math.cos(e),Math.sin(e),Math.sin(az)*Math.cos(e)).applyQuaternion(main.quaternion);
  app.aim(at,aim.copy(at).add(dir),fov);
  camera.rotateZ(wobble*.5+.0029*Math.sin(.58*s.time));
 }
 function breathe(a){return a*(Math.sin(.96*s.time)*.55+Math.sin(.41*s.time+.7)*.55)}
 function portraitFov(v,kind='scene'){
  const r=camera.aspect;
  if(kind==='cabin')return Math.min(86,v+Math.max(0,1.45-r)*19);
  if(r>=1.6)return v;
  return Math.min(72.8,Math.atan(Math.tan(v*.5*rad)*mix(1.6/r,1,.31))*2/rad);
 }
 function clearGround(p,pad=1.7){
  let h=ground.height(p.x,p.z);
  if(h>-1.1)p.y=Math.max(p.y,h+pad);
  p.y=Math.max(p.y,.86);
 }
 function terrainClearance(at,target,rig){
  clearGround(at,1.61);
  let min=at.y;
  let extra=s.mode==='follow'&&orbit.spin!==0;
  for(let i=1;i<=9;i++){
   let k=.09*i,x=mix(at.x,target.x,k),z=mix(at.z,target.z,k);
   let h=ground.height(x,z);
   if(h>1.)min=Math.max(min,(h+1.22-target.y*k)/(1.-k));
  }
  if(extra){
   let d=ground.dist(at.x,at.z);if(d<2.91&&at.y>4.18&&at.y<RAIL+5.)min=Math.max(min,RAIL+5.);
  }
  at.y=min;
 }
 // A horizontal strip of a viewfinder is expensive on a vertical screen. Project the
 // actual end cars, then frame the midpoint of their extreme bearings before dollying.
 const ends=[V(),V()],deltaPoint=V(),bearing=V(),across=V();
 function narrowFit(fov,interactive){
  const ratio=camera.aspect,slim=ramp(1.15,.55,ratio);
  if(!slim)return;
  const influence=interactive?slim*(1.-ramp(.008,.72,Math.abs(orbit.zoom)+.61*Math.abs(orbit.yaw)+.85*Math.abs(orbit.pitch))):slim;
  if(influence<=0.)return;
  const rear=train.cars[2],front=train.cars[0];
  ends[0].set(0,1.95,-8.04).applyQuaternion(rear.quaternion).add(rear.position);
  ends[1].set(0,1.95,8.04).applyQuaternion(front.quaternion).add(front.position);
  const limitX=Math.tan(fov*rad*.5)*ratio;
  bearing.copy(pivot).sub(at).normalize();
  across.crossVectors(bearing,UP).normalize();
  const radius=Math.max(8,bearing.dot(deltaPoint.copy(pivot).sub(at)));
  const narrow=interactive?.885:1.018;
  let a=0,b=0,pull=0;
  function edges(){
   a=99;b=-99;
   for(let v of ends){
    deltaPoint.copy(v).sub(at);
    const z=deltaPoint.dot(bearing)+pull,x=deltaPoint.dot(across);
    a=Math.min(a,Math.atan2(x-1.62,z));b=Math.max(b,Math.atan2(x+1.62,z));
   }
  }
  edges();
  for(let i=0;i<3;i++){
   const oversize=Math.tan((b-a)*.5)/(limitX*narrow)-1.;
   if(oversize<.001)break;
   pull=Math.min(85,pull+oversize*(radius+pull)*.71);
   edges();
  }
  pull*=influence;edges();
  at.addScaledVector(bearing,-pull);
  pivot.addScaledVector(across,(radius+pull)*Math.tan((a+b)*.5)*influence);
  pivot.y-=influence*1.15;
 }
 function scenery(params,interactive=false,close=false){
  let [x,y,z,dy,fov,dz=0,dx=0]=params;
  const t=line.frame(s.track);
  pivot.copy(t.v(dx,dy,dz));
  if(interactive){
   let h=Math.atan2(x,z)+orbit.yaw;
   const polar=limit(Math.atan2(y-2.1,Math.hypot(x,z))+orbit.pitch,-.446,1.40);
   const radius=limit(Math.hypot(x,z,y-2.1)*Math.exp(orbit.zoom),6,186);
   x=radius*Math.cos(polar)*Math.sin(h);
   z=radius*Math.cos(polar)*Math.cos(h);
   y=2.1+radius*Math.sin(polar);
   let heading=ramp(.22,.82,Math.abs(orbit.yaw))*.91,level=ramp(.12,.65,Math.abs(orbit.pitch));
   let startZoom=ramp(.02,.74,-orbit.zoom),q=1.-(1.-level)*(1.-heading)*(1.-startZoom);
   pivot.lerp(s.focus,q);
   if(Math.abs(x)<4.9&&Math.abs(z)<28&&y<5.)y=mix(y,5.62,ramp(6.2,3.4,Math.abs(x))*ramp(31,23,Math.abs(z)));
  }
  at.copy(t.v(x,y,z));
  if(interactive)at.y+=ramp(1.1,.46,camera.aspect)*ramp(106,14,Math.abs(line.delta(s.track,0)))*1.37*(1.-ramp(0,.7,Math.abs(orbit.zoom)+Math.abs(orbit.yaw)+Math.abs(orbit.pitch)));
  const fitFov=portraitFov(fov);
  if(!close)narrowFit(fitFov,interactive);
  terrainClearance(at,pivot,params);
  app.aim(at,pivot,fitFov);
 }
 function enterFree(){
  if(s.cabin){
   const f=line.frame(s.track);at.copy(f.v(-10,4,17));clearGround(at);
   app.aim(at,s.focus,53);
  }
  walk.p.copy(camera.position);
  camera.getWorldDirection(dir);
  walk.yaw=walk.dy=Math.atan2(dir.x,dir.z);
  walk.pitch=walk.dp=Math.asin(limit(dir.y,-1,1));
  walk.speed.setScalar(0);walk.move=0;walk.pad.setScalar(0);walk.keys.clear();
 }
 function motion(dt,snap){
  const k=snap?1:smooth(19,dt);
  walk.yaw=mix(walk.yaw,walk.dy,k);walk.pitch=mix(walk.pitch,walk.dp,k);
  const x=Math.sin(walk.yaw),z=Math.cos(walk.yaw),p=walk.pitch;
  dir.set(x*Math.cos(p),Math.sin(p),z*Math.cos(p));side.set(-z,0,x);
  const down=(key,alt)=>(walk.keys.has(key)||walk.keys.has(alt))?1:0;
  let speed=down('ShiftLeft','ShiftRight')?78:down('ControlLeft','ControlRight')?3.8:20;
  let w=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+walk.pad.z;
  let a=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+walk.pad.x;
  let y=down('KeyE','PageUp')-down('KeyQ','PageDown')+walk.pad.y;
  step.copy(dir).multiplyScalar(w).addScaledVector(side,a).addScaledVector(UP,y);
  if(step.length()>1)step.normalize();
  step.multiplyScalar(speed).addScaledVector(dir,walk.move);
  walk.move*=Math.exp(-dt*6.3);
  walk.speed.lerp(step,smooth(8.35,dt));walk.p.addScaledVector(walk.speed,dt);
  walk.p.x=limit(walk.p.x,-890,1010);walk.p.z=limit(walk.p.z,-845,889);walk.p.y=limit(walk.p.y,.72,178);
  clearGround(walk.p,1.09);
  app.aim(walk.p,aim.copy(walk.p).add(dir),portraitFov(56));
 }
 function focus(dt=1/60,snap=false){
  const k=snap?1:smooth(15.7,dt);
  orbit.yaw=mix(orbit.yaw,orbit.spin,k);orbit.pitch=mix(orbit.pitch,orbit.lift,k);orbit.zoom=mix(orbit.zoom,orbit.dolly,k);
  s.cabin=false;s.shot=-1;
  if(s.mode==='free'){motion(dt,snap);return}
  if(s.mode==='cabin'){windowRig(orbit.yaw,orbit.pitch,portraitFov(53,'cabin')*Math.exp(orbit.zoom));return}
  if(s.mode==='follow'){
   scenery(sample(anchor,s.track),true);return;
  }
  const i=shotIndex(),[start,kind,a,b]=edit[i],end=edit[i+1]?.[0]??line.length;
  s.shot=i;
  const t=limit((s.track-start)/(end-start),0,1);
  const easeIn=start===1913?ease((t-.061)/.914):mix(t,ease(t),.32);
  const v=a.map((w,k)=>mix(w,b[k],easeIn));
  // Pan into the curve: keep the lantern inside the left edge as the last car turns.
  if(start===2631) v[6]=15.45*Math.pow(sat((s.track-2674)/54),2.05);
  if(kind==='window'){
   if(start===1913)v[0]-=.238*ramp(.92,.45,camera.aspect)*(1.-easeIn);
   windowRig(v[0],v[1],portraitFov(v[2],'cabin'));
  }
  else if(kind==='beacon'||kind==='harbor'){
    const [x,y,z,h,fov,dz]=v;
    at.set(x,y,z);pivot.copy(line.at(s.track+dz));pivot.y=h;
    app.aim(at,pivot,portraitFov(fov));
  }else scenery(v,false,kind==='detail');
 }
 function setMode(mode){
  if(mode==='free'){
   if(s.mode==='free'){home();s.cabin=false;scenery(sample(anchor,s.track),false)}
   enterFree();
  }
  if(mode!=='free')walk.keys.clear();
  s.mode=mode;home();s.force=true;focus(0,true);
 }
 function drag(dx,dy){
  let scale=1./Math.max(270,Math.min(innerHeight,innerWidth)*.85);
  if(s.mode==='free'){
   walk.dy+=dx*scale*1.78;walk.dp=limit(walk.dp+dy*scale*1.61,-1.52,1.52);
  }else if(s.mode==='cabin'){
   orbit.spin-=dx*scale*1.71;orbit.lift=limit(orbit.lift+dy*scale*1.5,-1.19,1.26);
  }else{
   orbit.spin-=dx*scale*2.9;orbit.lift=limit(orbit.lift+dy*scale*1.64,-.485,1.305);
  }
 }
 function zoom(amount){
  if(s.mode==='free')walk.move=limit(walk.move-amount*.19,-88,88);
  else if(s.mode==='cabin')orbit.dolly=limit(orbit.dolly+amount*.0008,-.89,Math.min(.34,Math.log(94/portraitFov(53,'cabin'))));
  else orbit.dolly=limit(orbit.dolly+amount*.00118,-2.03,1.21);
 }
 function nextShot(){
  s.travel+=line.delta(edit[(shotIndex()+1)%edit.length][0],s.track)+.06;
  s.force=true;app.setTrack();focus(0,true);
 }
 function seek(m){
  s.travel=mod(m,line.length);app.setTrack();
  if(s.mode==='free')setMode('follow');
  focus(0,true);s.force=true;
 }
 function advance(dt){
  if(!s.paused&&!s.scrub){
   const location=Math.abs(line.delta(s.track,line.station));
   s.speed=(12.25-7.9*ramp(95,11,location))*(.58+.42*ramp(2,46,Math.abs(line.delta(s.track,0))));
   s.travel+=s.speed*dt*s.rate;
   s.time+=dt*s.rate;
   app.setTrack();
  }
  focus(dt);
 }
 return {advance,focus,walk,orbit,drag,home,zoom,setMode,nextShot,seek,edit};
}
