import * as T from 'three';
import {V,UP,mix,limit,ramp,mod,smooth,distXZ,tau,sat} from './core.js';
import {centre,watch} from './sylvan.js';
import {perch} from './noonday.js';
import {wetStone} from './landform.js';
import {stationAt} from './coast.js';
import {byId,nearest,timetable} from './itinerary.js';
import {courtyardSong} from './refrain.js';
import {flavors} from './soda.js';
const PI=Math.PI;
const turn=(a,b,t)=>a+(mod(b-a+PI,tau)-PI)*t;
const zero=()=>V();
const away=Number.POSITIVE_INFINITY;
const direction=(yaw,pitch,out=V())=>out.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
const facing=v=>[Math.atan2(v.x,v.z),Math.atan2(v.y,Math.hypot(v.x,v.z))];
const forward=(a=0)=>V(Math.sin(a),0,Math.cos(a));
const near=(p,x,z,r)=>(p.x-x)**2+(p.z-z)**2<r*r;
const NAME=['汐见','灯屿'];
export function traveller(world,sound,ui,prefs={motion:true,view:0}){
 const {s,camera,ctx,train,migration,vending,sailing}=world;
 const clock=timetable(world);
 const move={x:0,z:0,y:0,yaw:0,pitch:0,run:false};
 const p=V(),cp=V(),v=V(),right=V(),temp=V(),look=V(),view=V(),desired=V(),base=V(),smoothEye=V();
 const trainPos=V(0,2.69,0),floatOffset=V();
 let yaw=0,pitch=0,fov=61,dFov=61,mode='walk';
 let sway=0,bob=0,walked=0,depth=0,inTunnel=null,keepEye=false;
 let eye=1.61,zoom=0,zoomKey=false,sit=-1,car=1,transition=null,home=null;
 let lastTime=0,reply=0,trip=0,skip=0,focus=0,gameStarted=false;
 let beforeShop=null,actionFocus=null,anchor=0;
 let weather=0,solar=0,solarTravel=null,publicEvent=0;
 let whaleClock=0,cooldown=0,cycleHeld=false,whaleSummer=false;
 let drifting=false,distance=0,windowSide=-1,offQueued=false;
 const rideCenter=V(),toward=V(),localQ=new T.Quaternion();
 let aimOnce=0;
 let amberStop=0,passedAmber=false,feet=0,rise=0,buffer=0;
 function jump(){
   if(s.vendor||s.chiming||s.scope)return;
   if(s.bench)stand();
   if(mode==='cabin'&&sit>=0)sitDown();
   if(!['walk','tower','cabin'].includes(mode))return;
   interacted();buffer=.16;
 }
 function jumpStep(dt){
   buffer=Math.max(0,buffer-dt);
   if(buffer&&feet<=.001){
     buffer=0;
     rise=mode==='cabin'?2.343:mode==='tower'?3.01:move.run?5.845:5.398;
     if(mode==='walk'&&p.y<.09){event('foot','water');s.stepPoint.copy(p);s.lastStep=s.time;}
   }
   if(feet>0||rise>0){
     feet+=rise*dt-7.45*dt*dt;rise-=14.9*dt;
     if(feet<=0){
       const w=mode==='walk'&&(p.y<.09||s.inTunnel>.15&&wetStone(p.x,p.z));
       if(rise< -2.34)event('foot',mode==='cabin'?'train':w?'water':s.zone==='pier'?'wood':s.zone==='station'||s.inTunnel>.15?'stone':'grass');
       feet=0;rise=0;bob=.81;
       s.stepPoint.copy(p);s.lastStep=s.time;if(w){surfStep();s.splashTime=0;s.footId=1-(s.footId||0)}
     }
   }
   s.jump=feet;
 }
 Object.assign(s,{zone:'bloom',inTunnel:0,timeScale:prefs.rate??1/120,timeDir:1,twirlAt:-30,dialFire:-5,stepPoint:V(0,-2,0),lastStep:-10,
  shrineTime:away,ruinTime:away,recordOn:false,fireflyTime:away,petalTime:away,skyT:away,
  finaleTime:away,pulse:away,wellTime:away,ringTime:away,amberTime:away,fishTime:away,shellTime:away,cicadaTime:away,
  chimeTime:away,callTime:away,splashTime:away,recordTime:away,anchor:0});
 const event=(name,arg)=>sound.event?.(name,arg);
 const song=courtyardSong(s,world,ui,event);
 let scopeReturn=null;
 const cue=(id,replace)=>{ui.stamp?.(id,replace)};
 let hasPlankton=false;
 function surfStep(){
   if(!hasPlankton&&p.y<-.021&&s.solar>1.64){cue('plankton');hasPlankton=true}
 }
 function note(text,sec){ui.note?.(text,sec)}
 const lookAt=(a,b)=>{
   const e=facing(look.copy(b).sub(a));
   yaw=e[0];pitch=e[1];
 };
 function clearGesture(){
   drifting=false;aimOnce=0;amberStop=0;
   actionFocus=null;move.x=move.z=move.y=move.yaw=move.pitch=0;move.run=false;
   v.set(0,0,0);sway=bob=0;zoom=0;zoomKey=false;
 }
 function dress(m){
   if(mode==='sail'&&m!=='sail')sailing.leave(s);
   song.end();s.scope=null;scopeReturn=null;offQueued=false;s.bench=null;feet=rise=buffer=s.jump=0;s.mode=mode=m;s.cabin=m==='cabin';s.dive=m==='dive';s.vendor=null;
   sit=-1;clearGesture();eye=1.61;keepEye=false;transition=null;
   inTunnel=null;skip=.19;s.force=true;
   if(m!=='walk')s.inTunnel=0;
 }
 function snap(){captureView(0,true)}
 function land(x,z,a=0,b=0,F=62){
   dress('walk');p.set(x,ctx.floor(x,z),z);
   yaw=a;pitch=b;fov=dFov=F;heroCache();snap();
 }
 function head(x,z,tx,ty,tz,F=62){
   land(x,z,0,0,F);lookAt(temp.copy(p).addScaledVector(UP,eye),V(tx,ty,tz));snap();
 }
 function frame(txt=''){return {x:p.x,z:p.z,yaw,pitch,fov:dFov,name:txt}}
 function restore(to){
   if(to)land(to.x,to.z,to.yaw,to.pitch,to.fov);else go('bloom');
 }
 function fade(fn,style=''){
   const from=s.dive||mode==='flight';
   ui.cut?.(style|| (from?'blue':''));
   fn();s.force=true;
 }
 function go(id,quick=false){
   const a=byId(id);if(!a)return;
   if(!quick){ui.cut?.(id==='dive'?'blue':'');ui.close?.()}
   s.finaleTime=away;actionFocus=null;
   if(!s.time){s.whaleTime=0;s.whaleTurn=0;s.twirlAt=-30}
   if(id!=='flight')stopShow(false);
   if(id==='cabin'){clock.sail();board(1,true);return}
   if(id==='dive'){
     head(-25,10.8,-42,3,51);submerge();return;
   }
   if(id==='sail'){head(-25,10.8,-31.65,2.31,19.63);castOff();return}
   if(id==='flight'){
     if(mode!=='walk')head(0,-47.5,-10,27,67,58);
     fly();return;
   }
   head(a.x,a.z,...a.to,a.fov||63);s.zone=id;
   home=null;
   if(id==='station'||id==='isle')clock.jump(id==='isle'?1:0);
 }
 function heroCache(){
   if(mode==='walk'&&near(p,0,-47.5,7.5))anchor=1;
 }
 function setSun(t,duration=1.76){
   solar=limit(t,0,2);s.timeDir=solar===0?1:solar===2?-1:solar<s.solar?-1:1;cooldown=6.;
   solarTravel={from:s.solar,to:solar,duration,age:0};
 }
 function weatherAt(t){
   if(t==null){weather=1-weather;if(weather>.5){event('rain');cue('rain')}return}
   stopShow();s.finaleTime=away;
   setSun(t,1.48+4.85*Math.abs(t-s.solar));
 }
 function stopShow(snapTime=true){
   if(!Number.isFinite(s.skyT))return;
   s.skyT=away;
   solar=s.solar;
 }
 function show(){
   // A light cue, never a camera cut. Keep the current eye, heading and lens.
   // The time controls also work aboard the train and behind a telescope.
   s.skyT=0;weather=0;s.finaleTime=away;s.petalTime=0;publicEvent=s.solar;
   solarTravel=null;event('petal');aimOnce=0;
   if(prefs.tips)note('风起时，看向海面。',2.45);
 }
 function showTime(u){
   if(u<1.3)return mix(publicEvent,0,ramp(0,1.3,u));
   if(u<9)return .79*ramp(1.35,9.6,u);
   if(u<16)return mix(.78,1.19,(u-9)/7);
   if(u<24)return mix(1.19,1.431,(u-16)/8);
   return mix(1.431,2,ramp(24,33.8,u));
 }
 function runLights(dt){
   if(Number.isFinite(s.skyT)){
    s.skyT+=dt;s.solar=showTime(s.skyT);solar=s.solar;
    if(s.skyT>=34.4){s.skyT=away;s.solar=solar=2;s.timeDir=-1;cooldown=8;cue('petal')}
   }else if(solarTravel){
     solarTravel.age+=dt;
     const k=ramp(0,solarTravel.duration,solarTravel.age);
     s.solar=mix(solarTravel.from,solarTravel.to,k);
     if(k===1)solarTravel=null;
   }
   cooldown=Math.max(0,cooldown-dt);
   if(s.timeScale&&cooldown<=0&&!solarTravel&&!Number.isFinite(s.skyT)&&!Number.isFinite(s.finaleTime)){
     solar=limit(s.solar+s.timeDir*s.timeScale*dt,0,2);
     if(solar>=2)s.timeDir=-1;
     if(solar<=0)s.timeDir=1;
     s.solar=solar;
   }
   const loc=mode==='cabin'?train.worldPoint(car,trainPos.x,trainPos.y,trainPos.z,temp)||temp:p;
   const x=loc.x,z=loc.z,dx=Math.abs(x-120);
   let old=s.inTunnel;
   s.inTunnel=mode==='walk'||mode==='cabin'?ramp(28,18,dx)*ramp(6.19,4.7,Math.abs(z-1.35))*ramp(14,11,loc.y):0;
   s.woods=mode==='walk'?Math.max(ramp(45,17,Math.abs(x))*ramp(-49,-65,z)*ramp(-145,-121,z),ramp(43,22,dx)*ramp(32,14,Math.abs(z+4))*ramp(9,15,loc.y)):0;
   s.flare=Math.min(1,Math.max(0,(s.flare||0)*Math.exp(-1.13*dt)+Math.max(0,old-s.inTunnel)*1.51));
   // The tide and sunset belong to the islands, so changing place or crossing a
   // portal never rewinds time, advances it, or pulls the camera away.
   const f=Number.isFinite(s.skyT);
   const was=whaleClock;
   const goal=limit((s.solar-.606)*42.4,0,34.4);
   if(f)whaleClock=s.skyT;
   else whaleClock+=limit(goal-whaleClock,-.79*dt,.822*dt);
   if(whaleClock<3)whaleSummer=true;
   if(whaleSummer&&whaleClock>=33.98){
     if(!s.dive)cue('petal');whaleSummer=false;
   }
   if(was<7&&whaleClock>=7&&!f&&!s.dive)event('petal');
   s.whaleStory=whaleClock;
   s.whaleSolar=whaleClock<1.3?0:showTime(whaleClock);
   s.flowerWind=s.cabin||s.dive||s.scope||s.chiming||s.vendor||s.inTunnel>.15||s.woods>.78?0:1;
   s.rain+=(weather-s.rain)*smooth(1.53,dt);
   s.wind=.47+.104*Math.sin(.371*s.time)+.343*s.rain+.29*ramp(12,4,Math.abs(whaleClock-14.2));
   const centered=mode==='walk'&&near(p,0,-45,11)&&Math.abs(p.z+46)<10;
   const gather=f?1:ramp(.0,11,whaleClock)*ramp(34.4,27.52,whaleClock);
   // Glide into the tableau. A riding observer stays on the whale's route.
   const target=mode==='flight'?s.recital:gather;
   s.recital=mix(s.recital,target,smooth(f?.84:.346,dt));
   anchor=mix(anchor,centered?1:0,smooth(.34,dt));s.anchor=anchor;
   s.hush=ramp(7,12,whaleClock)*ramp(34.4,33,whaleClock);
   s.wet=weather>.5;
 }
 function listenToWind(){
   if(!near(p,26,-34.65,5.11))go('garden');
   ui.cut?.();head(26.16,-33.65,26.2,15.43,-35.871,50);
   eye=1.48;keepEye=false;pitch=.266;v.setScalar(0);song.start();snap();
 }
 function stopWind(){
   song.end();fov=dFov=61;eye=1.61;
 }
 function telescope(){
   const m=ctx.scope;if(!m)return;
   scopeReturn={yaw,pitch,fov:dFov};
   yaw=m.yaw;pitch=m.pitch;zoom=0;actionFocus=null;s.scope={yaw,pitch};v.setScalar(0);
   ui.cut?.('blue');event('click');cue('lens');snap();
 }
 function putAway(){
   s.scope=null;zoom=0;
   if(scopeReturn){yaw=scopeReturn.yaw;pitch=scopeReturn.pitch;dFov=scopeReturn.fov;scopeReturn=null}
   ui.cut?.('blue');snap();
 }
 function castOff(){
   home=frame();stopShow();dress('sail');
   sailing.begin(s);if(prefs.assist)s.race.assist=true;s.zone='sail';s.finaleTime=away;
   yaw=0;pitch=-.038;dFov=fov=67;event('sail');snap();
   note('顺着鲸留下的光，驶向水天相接的地方。',3.2);
 }
 function whirl(){
   if(Number.isFinite(s.skyT))return;
   if(s.cabin||mode==='dive'||s.chiming||s.scope)return;
   if(s.time-s.twirlAt<7.14){note('它正迎风翻身。',1.54);return}
   if(s.whaleSolar>1.128&&s.whaleSolar<1.51){note('花瓣随风而去，星星正从海里醒来。');return}
   s.twirlAt=s.time;actionFocus=null;drifting=false;
   event('wings');cue('roll');if(prefs.tips)note('再近一点，看它迎着风翻过身来。');
 }
 function scatter(u=.5,v=.31){
   if(Number.isFinite(s.finaleTime)||s.time-s.dialFire<.41)return;
   let target;
   if(s.zone!=='pier'||p.z<12.77||mode!=='walk'){
    go('pier');head(-49,18.42,-78,32,119,62);s.zone='pier';
   }
   if(s.solar<1.56)setSun(2,.85);
   const vec=V(u*2-1,1-v*2,.34).unproject(camera).sub(camera.position).normalize();
   target=camera.position.clone().addScaledVector(vec,106);
   target.y=limit(target.y,29,85);
   s.dialFire=s.time;ctx.seaFlower?.(s.time,u,v,target);event('click');cue('spark');
 }
 const benches=[[72.351,-2.248,0],[37.649,-2.248,0],[50.307,-1.756,0],[2.649,291.248,PI],[37.351,291.248,PI],[16.686,291.827,PI],[23.314,291.827,PI],[-44.34,21.74,-.136],[-53.66,21.74,-.136]];
 function restAt(point){
   const ret=frame();const [x,z,a]=point;
   ui.cut?.();land(x+.04,z+.135*Math.cos(a),a,-.019,63);eye=1.216;
   s.bench=ret;cue('bench');event('cloth');snap();
 }
 function stand(){const ret=s.bench;if(ret){ui.cut?.();restore(ret)}}
 function submerge(){
   home=frame();stopShow();dress('dive');
   s.diveTime=0;s.callTime=away;p.set(0,-5,0);yaw=0;pitch=.012;dFov=fov=63;s.zone='dive';
   event('dive');snap();
 }
 function fly(){
   home=frame();dress('flight');s.zone='flight';
   rideCenter.copy(migration.focus);
   floatOffset.set(7.5,1,-50).applyAxisAngle(UP,migration.whale.rotation.y);
   fov=dFov=61;yaw=Math.atan2(-floatOffset.x,-floatOffset.z);pitch=-.02;
   event('wings');snap();
 }
 function soar(){
   if(mode==='free'){alight();return}
   if(!['walk','tower','flight'].includes(mode))return;
   if(s.bench)stand();
   if(s.vendor)exitShop();
   if(s.scope)putAway();
   if(mode==='walk')home=frame();
   let h=s.bearing||0,u=s.pitch||0;
   dress('free');p.copy(camera.position);p.y+=.034;
   yaw=h;pitch=u;dFov=66;s.zone='free';event('wings');snap();
 }
 function alight(){
   if(mode!=='free')return;
   let found=false,xx=0,zz=0,yy=0;
   for(let j=0;j<160;j++){
     const d=j===0?0:.29*Math.sqrt(j);
     const x=p.x+Math.cos(2.39996*j)*d,z=p.z+Math.sin(2.39996*j)*d;
     let y=ctx.floor(x,z);
     const roof=x>95.5&&x<144.5&&z>-5&&z<13.5&&p.y>13;
     if(roof)y=ctx.height(x,z);
     if(y<-.85||y>42||x< -137||x>183||z< -169||z>399)continue;
     if(roof?blockedAbove(x,z):ctx.inside(x,z,.26))continue;
     if(y>p.y+.4||!Number.isFinite(y))continue;
     found=true;xx=x;zz=z;yy=y;break;
   }
   if(!found){note('脚下是海，再向岸边飞一点。');return}
   const a=yaw,b=limit(pitch,-.452,.87);
   const d=p.y-(yy+1.61);
   if(d>2.4)ui.cut?.('blue');
   land(xx,zz,a,b,63);p.y=yy;
   if(d>0&&d<=2.4)feet=d;
   snap();
 }
 function climb(){
   home=frame();dress('tower');
   p.set(-5.95,35.8,329.76);yaw=PI-.044;pitch=-.23;fov=dFov=64;
   s.zone='beacon';snap();cue('tower');
 }
 function leave(){
   if(mode==='dive')event('surface');
   if(mode==='flight')stopShow();
   const to=home;home=null;
   fade(()=>restore(to));
 }
 function board(k=1,onSeat=false){
   stopShow();dress('cabin');windowSide=-1;car=k;trainPos.set(0,2.69,-5.61);s.zone='cabin';
   yaw=0;pitch=-.047;dFov=fov=69;trip=0;
   if(onSeat)sitDown(0);
   event('door');snap();
 }
 function sitDown(index=-1){
  if(sit>=0){
   trainPos.set(0,2.69,train.seats[sit].position.z);
   sit=-1;yaw=0;pitch=-.073;dFov=69;
   return;
  }
  if(index<0){
   let d=Infinity;
   train.seats.forEach((t,i)=>{let h=Math.abs(t.position.z-trainPos.z);if(h<d){index=i;d=h}});
  }
  sit=index;let seat=train.seats[sit];trainPos.copy(seat.position);
  trainPos.x*=windowSide;
  const aim=seat.target.clone();aim.x*=windowSide;
  lookAt(trainPos,aim);
  dFov=65;fov=65;
 }
 function disembark(){
   if(s.stop<0||s.door<.49)return;
   let w=s.stop,side=w?1:-1;
   let front=trainPos.z>0?5.8:-5.8;
   let x=(w?20:55)-side*((1-car)*16.4+front),z=(w?285:4)+side*3.35;
   if(ctx.inside(x,z,.34))x+=.89;
   fade(()=>land(x,z,Math.atan2((w?20:55)-x,side*6.5),-.032,64));
   event('door');s.zone=w?'isle':'station';note(NAME[w]+'站 · 已下车');
 }
 function schedule(j){
   if(s.stop!==j||s.door<=.59||s.departure<1.41){
     fade(()=>clock.jump(j));event('arrival');note('列车进站，车门已打开。',2.2);
   }else{
     const t=(p.x-(j?20:55))*(j?-1:1);
     const k=limit(1-Math.round(t/16.4),0,2);
     fade(()=>{board(k);trainPos.z=t-(1-k)*16.4>0?5.68:-5.68;snap()});
   }
 }
 function moveTrain(dx,dz){
   let nx=trainPos.x+dx,nz=trainPos.z+dz;
   let allowed=t=>Math.abs(t)>5.26&&Math.abs(t)<7.28?1.024:.186;
   if(Math.abs(trainPos.x)>.198&&allowed(nz)<.2){if(Math.abs(move.x)<.011)nx=0;else nz=trainPos.z;}
   if(nz>8.2&&car>0){car--;nz-=16.4}
   if(nz< -8.2&&car<2){car++;nz+=16.4}
   trainPos.x=limit(nx,-allowed(nz),allowed(nz));
   trainPos.z=limit(nz,car===2?-7.22:-8.2,car===0?7.22:8.2);
 }
 function visitShop(i){
   const station=vending.spots[i];beforeShop=frame();
   s.vendor={station:i,key:2,flavor:2,step:'pick',age:0,spin:0};
   actionFocus=null;v.set(0,0,0);event('click');
   setupFocus(station.aim(1.32,1.98),station.aim(1.13,.392),62,away);
 }
 function changeFlavor(id){
   const v=s.vendor;
   if(!v||v.step!=='pick')return;
   v.key=mod(id,12);v.flavor=vending.spots[v.station].flavor(v.key);event('click');
 }
 function buy(){
   let v=s.vendor,m=vending.spots[v.station];
   if(v.step==='pick'){
    v.step='drop';v.age=0;event('vendor');
    setupFocus(m.aim(1.039,1.59,-.09),m.aim(.508,.441,-.046),53,away);
   }else if(v.step==='take'){
    v.step='hold';v.age=0;event('take');
    let a=m.aim(1.586,1.681);
    let b=a.clone().add(m.out.clone().multiplyScalar(14)).add(V(5.832,-.56,0));
    setupFocus(a,b,58,away);
   }else if(v.step==='hold'){
    v.step='open';v.age=0;event('open');cue('soda',flavors[v.flavor][4]);
   }else if(v.step==='open')exitShop();
 }
 function pickAt(nx,ny){
   if(s.vendor?.step!=='pick')return false;
   const m=vending.spots[s.vendor.station];let which=-1,dist=2;
   for(let i=0;i<m.keys.length;i++){
     const q=m.keys[i],o=m.aim(q.y+.117,.464,q.x).project(camera);
     const k=Math.hypot((nx-o.x)*camera.aspect,(ny-o.y)*.47);
     if(k<.088&&k<dist){dist=k;which=i}
   }
   if(which>=0){changeFlavor(which);buy();return true}
   return false;
 }
 function exitShop(){
   if(!s.vendor)return;
   s.vendor=null;actionFocus=null;
   if(beforeShop){restore(beforeShop);beforeShop=null}
 }
 function setupFocus(at,target,F,duration=3){
   const last=actionFocus&&s.vendor?{pos:camera.position.clone(),yaw:s.bearing,pitch:s.pitch,F:fov}:null;
   actionFocus={at,to:target,F,age:0,duration,last};
 }
 function gaze(where,f,duration=3,from=null){
   const start=from??p.clone().addScaledVector(UP,eye);
   setupFocus(start,where,f,duration);
 }
 function finale(){
   stopShow();weather=0;
   if(mode!=='walk'||!near(p,-49,18,10))go('pier');
   fade(()=>head(-49,18.4,-78,32,119,62));
   setSun(2,s.solar<1.63?1.32:.39);s.finaleTime=0;event('finale');
 }
 function context(){
  const list=[];
  const add=(id,title,fn,sub='')=>list.push({id,title,fn,sub});
  if(s.chiming){
    add('listen',s.playing?'正在回放':'听一遍',()=>song.listen());
    add('leaveWind','离开风铃',stopWind);
    if(s.score.length)add('clear','重写',song.clear);
    return list;
  }
  if(s.bench){
    add('stand','起身',stand);
    if(p.z>10&&p.z<29)add('pop','放一朵烟花',()=>scatter());
    else add('wait','等车进站',()=>{let j=p.z>155?1:0;clock.jump(j);event('arrival');note('列车已进站。')});
    return list;
  }
  if(s.vendor){
    const step=s.vendor.step,drink=flavors[s.vendor.flavor][0];
    add('buy',step==='pick'?'选这瓶 · '+drink:step==='drop'?'汽水正在落下':step==='take'?'从取物口拿起':step==='hold'?'打开汽水':'收好瓶子',buy);
    add('close','离开',exitShop);return list;
  }
  if(mode==='cabin'){
    const stopped=s.stop>=0&&s.departure>1.01,ok=stopped&&s.door>.48;
    if(stopped)add('off',ok?'在'+NAME[s.stop]+'站下车':offQueued?'车门开启中':'等门开就下车',()=>{if(ok)disembark();else offQueued=true},'车门开启');
    add('seat',sit>=0?'回到过道':'靠窗坐下',()=>{sitDown();event('cloth');snap()});
    if(!stopped)add('swap',sit>=0?'换一个座位':'走到隔壁车厢',()=>{
      if(sit>=0){const j=(sit+1)%6;sit=-1;sitDown(j)}
      else {car=(car+1)%3;trainPos.set(0,2.69,0);yaw=0}
      ui.cut?.();snap();
    });
    if(sit>=0)add('window','坐到对窗',()=>{
      const prev=sit;windowSide*=-1;sit=-1;sitDown(prev);ui.cut?.();event('cloth');snap();
    });
    else if(!stopped)add('remind',offQueued?'取消下站下车':'下一站下车',()=>{
      offQueued=!offQueued;note(offQueued?'到'+NAME[s.nextStop]+'站，车门一开就下车。':'留在车上，继续看海。');
    });
    return list;
  }
  if(mode==='sail'){
    const a=s.race;
    add('rudder',a.finish?'再航行一次':a.assist?'接过舵轮':'自动掌舵',()=>{sailing.toggle(s,note);yaw=0;pitch=-.038;});
    add('dock','返回岸边',leave);return list;
  }
  if(mode==='dive'){
    add('song',s.callTime<7?'鲸正在回应':'回应鲸歌',()=>{if(s.callTime>=7){s.callTime=0;event('call');cue('song');song.listen(2,1.24)}});
    add('leaveSea','浮出水面',leave);return list;
  }
  if(mode==='tower'){
    if(s.scope){
      add('closeLens','离开目镜',putAway);add('nearer','拉近',()=>zoom=Math.max(-7,zoom-2.2));add('farther','拉远',()=>zoom=Math.min(14,zoom+2.2));return list;
    }
    if(ctx.scope&&near(p,ctx.scope.x,ctx.scope.z,1.87))add('lens','透过望远镜',telescope);
    add('leaveTower','走下灯塔',leave);add('beaconTime',s.solar<1.58?'等灯亮起':'等日光回来',()=>weatherAt(s.solar<1.58?2:0));return list;
  }
  if(mode==='free'){
    add('alight','就地落下',alight);
    add('ground','回到原地',leave);
    return list;
  }
  if(mode==='flight'){
    add('pin','望向鲸',()=>{aimOnce=.66});
    add('ground','回到地面',leave);
    if(!Number.isFinite(s.skyT))add('whirl','邀鲸翻身',whirl);return list;
  }
  if(Number.isFinite(s.skyT)){
    add('showStop','停在此刻',()=>stopShow());return list;
  }
  if(Number.isFinite(s.finaleTime)){
    add('stopFinale','继续散步',()=>s.finaleTime=away);return list;
  }
  for(let j=0;j<vending.spots.length;j++){
    const k=vending.spots[j],q=k.root.position;
    if(near(p,q.x,q.z,2.56)&&temp.copy(p).sub(q).dot(k.out)>.22)add('drink','挑一瓶汽水',()=>visitShop(j),'汐见汽水');
  }
  const bench=benches.find(([x,z])=>near(p,x,z,2.145));
  if(bench)add('seatOnLand','坐一会儿',()=>restAt(bench));
  let st=stationAt(p.x,p.z);
  if(st>=0){
     const ok=s.stop===st&&s.door>.59&&s.departure>1.4;
     let eta=clock.eta(st);
     add('board',ok?'登上列车':eta?'等下一班车':'等车门开启',()=>schedule(st),ok?'开往'+NAME[1-st]:eta?'约 '+eta+' 秒后到站':'列车正在停靠');
     return list;
  }
  if(p.y<10&&(near(p,93,-1.45,10.1)&&p.x<96&&Math.sin(yaw)>.5||near(p,148,-1.45,7.5)&&p.x>144&&Math.sin(yaw)<-.45)){
     if(!drifting)add('cross','步入隧道',()=>{drifting=true;amberStop=0;passedAmber=false;if(p.x<96&&Math.abs(s.focus.x-114)>36)clock.meet()},'移动可接管');
  }else if(near(p,0,-47,7.27)&&p.z> -54){
     add('flight','随鲸飞行',fly);add('soar','自由飞行',soar);add('whirl','邀鲸翻身',whirl);
  }
  if(p.y<11&&near(p,120,-2.25,4.12)){
     add('amber','轻触琥珀',()=>{
       s.amberTime=0;amberStop=0;event('amber');cue('amber');song.listen(1,.87);
       const dir=p.x<120?-1:1;
       gaze(V(120,7.832,-2.257),43,3.7,V(120+dir*1.59,7.879,-1.611));
     });
     if(!drifting||amberStop>0)add('keepCross','走向出口',()=>{amberStop=0;passedAmber=true;drifting=true;actionFocus=null});
  }
  if(near(p,perch.x,perch.z,2.76)&&Math.abs(p.y+eye-perch.y)<2.25){
    add('cicada',s.cicadaTime<8.86?'听，树梢响了':'听初蝉',()=>{
      if(s.cicadaTime<8.86)return;
      s.cicadaTime=0;event('cicada',perch);cue('cicada');
    });
  }
  if(near(p,8.32,-84.31,8.67)){
    add('ruin',s.ruinTime<12?'虹鱼洄游中':'转动观潮盘',()=>{
      if(s.ruinTime<12)return;
      s.ruinTime=0;event('firefly');cue('ruin');
      const pt=p.clone().addScaledVector(UP,eye);
      gaze(centre,54,8.42,watch);
    },'月汀旧址');
  }
  if(near(p,0,-122,10)){
     add('firefly','唤醒流萤',()=>{s.fireflyTime=0;event('firefly');cue('firefly');gaze(V(0,20.84,-122),62,3.75)});
  }
  if(near(p,-6,329,5.7))add('climb','登上白昼灯塔',()=>{event('tower');fade(climb)});
  if(p.z>361&&p.z<406&&p.x> -9&&p.x<41){
    add('shrine','听潮声里的钟',()=>{s.shrineTime=0;event('shrine');cue('shrine');if(!near(p,10,392,3.8))gaze(V(10,6.3,392),56,4.71)});
  }
  if(near(p,-45.85,2.7,2.93))add('chime','摇一摇风铃',()=>{
    s.chimeTime=0;event('chime');cue('bell');gaze(V(-45.85,3.86,2.7),45,3.1,V(-47.35,3.65,2.18));
  });
  if(near(p,-51.57,9.1,3.15))add('fish','轻叩金鱼钵',()=>{
    s.fishTime=0;event('fish');cue('goldfish');gaze(V(-51.57,2.65,9.1),47,4.31,V(-50.65,3.625,9.06));
  });
  if(p.x>-56.75&&p.x< -41.25&&p.z>12.77&&p.z<26.36)add('finale',s.solar<1.57?'等候海上花火':'点亮一海花火',finale,'花火大会');
  if(p.x>-56.75&&p.x< -41.25&&p.z>12.77&&p.z<26.36)add('pop','放一朵烟花',()=>scatter());
  if(near(p,30.1,-39.72,2.76))add('record',s.recordOn?'收起唱针':'播放夏日唱片',()=>{
    s.recordOn=!s.recordOn;s.recordTime=0;event('click');if(s.recordOn){ui.record?.();cue('disc')}
    gaze(V(30.1,14.49,-39.73),49,3.5,V(30.12,14.92,-38.665));
  });
  if(near(p,34.47,-32.35,2.97))add('well','俯身看井水',()=>{
    s.wellTime=0;event('melon');cue('melon');gaze(V(34.47,13.873,-32.35),53,4.68,V(34.5,15.618,-31.93));
  });
  if(p.x>22.12&&p.x<30.7&&p.z> -37.25&&p.z< -31)add('garden','拨动一串风铃',()=>{
    s.ringTime=0;event('chime');cue('bell');gaze(V(27.48,15.514,-35.9),49,3.17,V(26.47,14.967,-34.13));
  });
  if(near(p,26,-34.65,4.24)&&p.z>-37.39)add('compose','写一段风铃',listenToWind);
  if(near(p,-27.54,13.66,2.428)){
     add('shell',s.shellTime<9.64?'听，飞鱼掠过浪尖':'听海螺',()=>{
       if(s.shellTime<9.64)return;
       s.shellTime=0;cue('shell');event('shell');
     });
  }
  if(p.x< -13.6&&p.x> -38&&p.z>4.4&&p.z<26||p.y<.08&&p.z<120&&p.z> -4){
    add('dive','潜入海里',()=>fade(submerge,'blue'),'鲸与浮光');
    if(p.z<27)add('sail','登上帆船',()=>fade(castOff,'blue'),'随鲸出海');
  }
  return list;
 }
 function doAction(i=0){
   const act=context()[i];if(!act)return false;
   drifting=false;
   gameStarted=true;act.fn();
   return true;
 }
 function interacted(){
   gameStarted=true;drifting=false;aimOnce=0;amberStop=0;
   if(s.vendor)return;
   if(actionFocus)actionFocus=null;

 }
 function pan(x,y){
   if(s.vendor){if(['hold','open'].includes(s.vendor.step))s.vendor.spin+=x*.007;return}
   interacted();const f=Math.max(s.scope?.00032:.0011,.00314*camera.fov/60);
   yaw-=x*f;pitch=limit(pitch-y*f,-1.448,1.448);
 }
 function blockedAbove(nx,nz){
   if(Math.abs(nz-1.35)<3.07&&[103.5,115.5,124.5,136.5].some(x=>Math.abs(x-nx)<1.987))return true;
   return ctx.highObstacles?.some(([x,z,r])=>(x-nx)**2+(z-nz)**2<(r+.244)**2)??false;
 }
 function walk(nx,nz){
  const prev=p.y,above=prev>11.85&&nx>=95.5&&nx<=144.5&&nz>-5&&nz<13.5;
  let y=above?ctx.height(nx,nz):ctx.floor(nx,nz);
  if(y<-.883||y>42.6||(feet>.01?y-prev>feet+.297||prev-y>1.14:Math.abs(y-prev)>.337)||!above&&ctx.inside(nx,nz,.22))return false;
  if(above&&blockedAbove(nx,nz))return false;
  if(!above&&nx>95.26&&nx<144.74&&nz< -3.59&&nz> -4.73)return false;
  if(nz> -2&&nz<27&&nx>-57&&nx< -41&&ctx.floor(nx,nz)===2.05&&(nx<-56.72||nx>-41.28||nz>25.72))return false;
  if(nx<-137||nx>183||nz<-169||nz>400)return false;
  if(feet>.001)feet=Math.max(.001,feet+prev-y);
  p.set(nx,y,nz);return true;
 }
 function travel(dt){
   let X=move.x,Z=move.z,Y=move.y;
   let length=Math.max(1,Math.hypot(X,Z,Y));
   if(s.vendor)return;
   jumpStep(dt);
   if(s.scope){
     const slow=dt*Math.max(.15,camera.fov*.0285);
     yaw+=(move.yaw-X)*slow;pitch+= (move.pitch+Z)*slow;return;
   }
   if(s.chiming&&(X||Z||Y))stopWind();
   if(X||Z||Y||move.yaw||move.pitch)interacted();
   if(s.bench&&(X||Z||Y)){stand();return}
   if(mode==='sail'){
     sailing.tick(s,dt,move,event,cue,note);
     if(s.race.finish||Math.abs(move.x)>.01){yaw=turn(yaw,0,smooth(2.37,dt));pitch=mix(pitch,s.race.finish?.057:-.038,smooth(2.18,dt))}
     if(move.pitch)pitch=limit(pitch+move.pitch*dt*1.012,-1.417,1.417);
     return;
   }
   if(drifting&&mode==='walk'){
     let sign=Math.sin(yaw)>0?1:-1;
     if(sign>0?p.x>150.96:p.x<89.41)drifting=false;
     else{
       const left=sign*(120-p.x);
       if(!passedAmber&&left<2.24&&left>1.85){
         amberStop=4.86;passedAmber=true;note('有一粒光，停在水面上。',3.48);
       }
       amberStop=Math.max(0,amberStop-dt);
       const atGem=amberStop>0;
       Z=atGem?0:.84;
       yaw=turn(yaw,sign*PI/2+(atGem?.604*sign:0),smooth(3.88,dt));
       pitch=mix(pitch,atGem?-.075:.018,smooth(3.22,dt));
       p.z=mix(p.z,-1.41+.72*ramp(9,3,Math.abs(p.x-120)),smooth(2.34,dt));
     }
   }
   if(move.yaw||move.pitch){yaw+=move.yaw*dt*1.887;pitch=limit(pitch+move.pitch*dt*1.355,-1.45,1.45)}
   if(mode==='cabin'&&sit>=0){
     if(!X&&!Z)return;
     sitDown();
   }
   let speed=mode==='free'?10.8:mode==='flight'?7.8:mode==='dive'?3.69:mode==='cabin'?1.79:mode==='tower'?1.48:3.78;
   if(move.run)speed*=mode==='walk'?1.89:mode==='free'?2.51:1.68;
   if(mode==='walk'&&p.y<.087)speed*=.72;
   direction(yaw,mode==='dive'||mode==='flight'||mode==='free'?pitch:0,desired);
   right.set(-Math.cos(yaw),0,Math.sin(yaw));
   desired.multiplyScalar(Z).addScaledVector(right,X);
   if(mode==='dive'||mode==='flight'||mode==='free')desired.y+=Y;
   desired.multiplyScalar(speed/length);
   v.lerp(desired,smooth(mode==='dive'||mode==='free'?5.71:feet>.01?3.65:13.6,dt));
   if(v.lengthSq()<.000041)v.setScalar(0);
   let dx=v.x*dt,dz=v.z*dt;
   let step=Math.hypot(dx,dz);
   if(mode==='walk'&&step>.000001){
     const n=Math.ceil(step/.121),x=p.x,z=p.z;
     for(let j=0;j<n;j++){
       const a=p.x+dx/n,b=p.z+dz/n;
       if(!walk(a,b)){walk(a,p.z);walk(p.x,b)}
     }
     step=Math.hypot(p.x-x,p.z-z);
   }else if(mode==='tower'){
     temp.copy(p).addScaledVector(v,dt).sub(V(-6,35.8,333));temp.y=0;
     if(temp.length()<.001)temp.z=-3.33;
     temp.setLength(limit(temp.length(),2.49,3.673));temp.add(V(-6,35.8,333));
     if(!ctx.scope||!near(temp,ctx.scope.x,ctx.scope.z,.41))p.copy(temp);
   }else if(mode==='dive'){
     p.addScaledVector(v,dt);world.pelagic.avoid(p);
   }else if(mode==='free'){
     const x=limit(p.x+dx,-385,385),z=limit(p.z+dz,-318,562);
     const y=limit(p.y+v.y*dt,1.056,143);
     const tunnel=x>95.5&&x<144.5&&z> -4.1&&z<6.9;
     const bottom=tunnel&&p.y>13?ctx.height(x,z):ctx.floor(x,z);
     if(tunnel&&p.y<13&&y>11.84)p.y=11.83;
     else if(bottom+1.05<p.y+1.63)p.set(x,Math.max(y,bottom+1.057),z);
     else p.y=y;
   }else if(mode==='flight'){
     // The eye offset and inputs are world-space. Only collision detection
     // uses the whale's local axes. Bank and heading never rotate the viewer.
     floatOffset.addScaledVector(v,dt);floatOffset.y=limit(floatOffset.y,-19.5,34.6);
     const c=temp.copy(floatOffset).applyQuaternion(localQ.copy(migration.whale.quaternion).invert());
     c.x/=42.6;c.y/=16.3;c.z/=16.5;
     const t=c.length();if(t<1.025)floatOffset.multiplyScalar(Math.min(1+dt*.83,1.025/Math.max(.05,t)));
     floatOffset.clampLength(0,83);
   }else if(mode==='cabin')moveTrain(dx,dz);
   if(mode==='walk'||mode==='cabin'||mode==='tower'){
     const k=move.run?1.42:1.08;
     walked+=step;distance+=step;sway+=step*PI/k;
     bob=mix(bob,sat(step/(dt+.0001)*.39),smooth(8.3,dt));
     if(walked>k&&feet<.01){
       walked%=k;
       const type=mode==='cabin'?'train':mode==='tower'?'stone':s.inTunnel>.15?(wetStone(p.x,p.z)?'water':'stone'):p.y<.078?'water':p.y<1.55?'sand':s.zone==='pier'?'wood':stationAt(p.x,p.z)!==-1?'stone':'grass';
       event('foot',type);s.stepPoint.copy(p);s.lastStep=s.time;
       if(type==='water'){
         surfStep();s.splashTime=0;s.footId=1-(s.footId||0);
       }
     }
   }
 }
 function captureView(dt,cut=false){
   let F=dFov,eyePitch=pitch,eyeYaw=yaw,roll=0;
   if(mode==='walk'||mode==='tower'){
     const k=prefs.motion===false?0:move.run?1.48:1;
     view.set(p.x,p.y+eye+Math.sin(sway)*bob*.022*k,p.z);
     if(!cut&&keepEye)view.y=mix(smoothEye.y,view.y,smooth(15.,dt));
     smoothEye.copy(view);keepEye=true;
     roll=.0032*bob*Math.sin(.5*sway);
   }else if(mode==='free'){
     view.copy(p);
   }else if(mode==='sail'){
     sailing.cameraAt(view);
     const a=s.race;
     eyeYaw+=a.yaw;eyePitch-=a.pitch*.56;
     eyePitch+=.092*ramp(.71,2.,s.pilot.breach)*ramp(4.45,2.7,s.pilot.breach)*(a.finish?.45:1);
     roll=-a.bank*.592;
     s.zone='sail';
   }else if(mode==='dive'){
     view.copy(p);view.y+=.025*Math.sin(s.time*1.58);
     roll=.005*Math.cos(s.time*.778);
   }else if(mode==='flight'){
     toward.subVectors(migration.focus,rideCenter).multiplyScalar(smooth(6.4,dt)).clampLength(0,dt*9.6);
     rideCenter.add(toward);
     view.copy(rideCenter).add(floatOffset);
     view.y=Math.max(13,view.y);
     if(aimOnce>0){
       const t=facing(temp.copy(migration.focus).sub(view));
       const k=Math.min(1,dt/aimOnce);
       yaw=eyeYaw=turn(yaw,t[0],k);pitch=eyePitch=mix(pitch,t[1],k);
       aimOnce=Math.max(0,aimOnce-dt);
     }
   }else if(mode==='cabin'){
     const localY=trainPos.y+Math.sin(sway)*bob*(sit<0?.011:0)+.0045*Math.sin(s.time*7.)*sat(s.speed/10.);
     train.worldPoint(car,trainPos.x,localY,trainPos.z,view);
     eyeYaw+=train.worldYaw(car,trainPos.z);
     roll=.00174*Math.sin(s.time*2.76)*sat(s.speed/6.);
   }
   view.y+=feet;
   if(actionFocus){
     const a=actionFocus;
     a.age+=dt;
     if(a.age>=a.duration)actionFocus=null;
     else{
       const k=ramp(0,.45,a.age)*ramp(0,.515,a.duration-a.age);
       if(a.last){view.copy(a.last.pos);eyeYaw=a.last.yaw;eyePitch=a.last.pitch;F=a.last.F}
       view.lerp(a.at,k);
       const e=facing(look.copy(a.to).sub(a.at));
       eyeYaw=turn(eyeYaw,e[0],k);eyePitch=mix(eyePitch,e[1],k);
       F=mix(F,a.F,k);
     }
   }
   if(prefs.motion===false)roll=0;
   F=limit(F+(s.vendor||actionFocus?0:prefs.view||0)+zoom-(zoomKey?19:0),28,82);
   if(camera.aspect<1){
     const narrow=ramp(.99,.44,camera.aspect);
     const hill=mode==='walk'?ramp(13,3,Math.hypot(p.x,p.z+47.5)):0;
     const extra=s.vendor?.step==='pick'?19:mode==='flight'?30:mix(11.3,31.6,hill);
     F=limit(F+extra*narrow,36,96);
   }
   if(s.scope){
     const m=ctx.scope;
     s.scope.yaw=eyeYaw=yaw=limit(yaw,m.minYaw,m.maxYaw);
     s.scope.pitch=eyePitch=pitch=limit(pitch,m.minPitch,m.maxPitch);
     view.set(m.x,m.y,m.z).addScaledVector(direction(yaw,pitch),m.eye);
     F=limit(15.6+zoom-(zoomKey?4:0),7,30);
   }
   fov=mix(fov,F,cut?1:smooth(12,dt));
   camera.fov=fov;
   camera.position.copy(view);camera.up.copy(UP);camera.lookAt(look.copy(view).add(direction(eyeYaw,eyePitch)));
   if(roll)camera.rotateZ(roll);
   s.offQueued=offQueued;s.bearing=eyeYaw;s.pitch=eyePitch;s.aisle=sit<0;s.car=car;s.seat=sit;
 }
 function tick(dt,draw=true){
   s.time+=dt;s.dt=dt;song.tick();
   const wt=s.whaleTime??0,impulse=s.time-s.twirlAt;
   const glide=1.-.823*anchor*ramp(7.27,2.1,wt);
   s.whaleTime=wt+dt*glide*(1.-.845*(s.recital||0));
   s.whaleTurn=(s.whaleTurn??0)+dt*(s.recital>.56?1.43:1.)*(1.-ramp(0,.59,impulse)*ramp(7.14,6.58,impulse));
   if(mode==='dive')s.diveTime+=dt;
   for(let k of ['callTime','ruinTime','finaleTime','ringTime','wellTime','fishTime','shellTime','cicadaTime','chimeTime','amberTime','shrineTime','pulse','splashTime','fireflyTime','recordTime','petalTime']){
    if(Number.isFinite(s[k]))s[k]+=dt;
   }
   if(s.finaleTime>19.56&&Number.isFinite(s.finaleTime)){
    s.finaleTime=away;cue('light');
   }
   if(s.vendor){
    const a=s.vendor;a.age+=dt;
    if(a.step==='drop'&&a.age>=1.36){a.step='take';a.age=0;event('drop')}
   }
   const st=s.stop;
   clock.update(dt);
   if(s.cabin&&s.speed>4){
    trip+=dt;if(trip>=2.1)cue('ticket');
   }
   if(s.stop!==st&&(s.cabin||distXZ(camera.position,s.focus)<44)){
     if(s.stop!==-1){event('arrival');if(s.cabin)note(NAME[s.stop]+'站到了。车门即将打开。')}
     else event('departure');
   }
   if(s.cabin&&offQueued&&s.stop!==-1&&s.door>.48&&s.departure>1)disembark();
   travel(dt);runLights(dt);if(!draw&&mode!=='flight'){captureView(dt);return}
   migration.steer(s);
   if(mode==='walk'){
     let zone=nearest(p);
     if(s.inTunnel>.018||p.x>84&&p.x<164&&Math.abs(p.z+1)<5.6&&p.y<10)zone='tunnel';
     if(p.z< -52.62&&p.z>-108&&Math.abs(p.x)<31&&zone!=='ruin')zone='forest';
     if(p.x>-58&&p.x< -40&&p.z> -7&&p.z<26.25)zone='pier';
     if(stationAt(p.x,p.z)!==-1)zone=stationAt(p.x,p.z)===1?'isle':'station';
     if(p.z>359&&p.x>-8&&p.x<36)zone='torii';
     if(zone==='shore'&&p.y>3)zone='bloom';
     s.zone=zone;
   }
   captureView(dt);if(draw)sound.update?.(s);
 }
 go('bloom',true);
 return {p,move,clock,jump,soar,context,go,show,finale,listenToWind,song,whirl,scatter,tick,pan,doAction,changeFlavor,pickAt,weatherAt,
   zoom(k){zoom=limit(zoom+k,-24,13)},
   zoomHold(v){zoomKey=v},resetZoom(){zoom=0;zoomKey=false},
   back(){
     if(s.chiming)stopWind();
     else if(s.scope)putAway();
     else if(drifting){drifting=false;amberStop=0}
     else if(s.bench)stand();
     else if(s.vendor)exitShop();
     else if(actionFocus)actionFocus=null;
     else if(Number.isFinite(s.skyT))stopShow();
     else if(Number.isFinite(s.finaleTime))s.finaleTime=away;
     else if(['flight','free','dive','tower','sail'].includes(mode))leave();
     else if(mode==='cabin'&&sit>=0)sitDown();
     else return false;
     return true;
   },
   get call(){return gameStarted},get pos(){return mode==='cabin'||mode==='flight'||mode==='free'||mode==='sail'?camera.position:p},
   get walking(){return v.lengthSq()>.002},
   get timeGoal(){return solar},get rainGoal(){return weather},
   get riding(){return mode==='cabin'},
   setView:head,interacted};
}
