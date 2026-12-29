import * as T from 'three';
import {V,ramp,mix,limit,rng,smooth,sat,distXZ} from './core.js';
import {localFrame,sculpture} from './craft.js';
import {cutter} from './cutter.js';
const abs=Math.abs,sin=Math.sin,cos=Math.cos,sq=Math.sqrt;
const startX=-31.65,startZ=19.63;
const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
const PI=Math.PI;
// The pilot is the only route marker. Its speed responds to the progress of
// the boat, so a detour can never make the trail impossible to find again.
const route=[[-61,69],[-85,101],[-108,127],[-116,165],[-98,198],[-57,222],[-14,221],[10,206],[32,175],[52,130],[79,105],[118,95],[156,109],[177,149],[160,192],[123,217],[78,206],[36,178],[11,156],[-31,135],[-46,103],[-12,80],[31,86],[57,113],[74,150]].map(([x,z])=>V(x,0,z));
function course(){
 const path=new T.CatmullRomCurve3(route,false,'centripetal');path.arcLengthDivisions=4192;path.updateArcLengths();
 const length=path.getLength(),end=length-25.2;
 const at=(d,out=V())=>path.getPointAt(sat(d/length),out);
 const a=V(),b=V(),c=V(),d=V();
 function courseAt(d){
   at(d-2.3,a);at(d+2.3,b);return Math.atan2(b.x-a.x,b.z-a.z);
 }
 function closest(boat,progress,segment){
   let best=Infinity,item=progress;
   for(let h=Math.max(0,progress-12);h<=Math.min(end+1,segment+3,progress+19);h+=1.25){
     at(h,c);const l=(boat.x-c.x)**2+(boat.z-c.z)**2;
     if(l<best){best=l;item=h}
   }
   if(item>end-1.15)item=end;
   at(item,c);
   return [item,Math.sqrt(best)];
 }
 return {length,end,at,courseAt,closest};
}
const wave=(x,z,t,wind)=>(.105*sin(-.1127*x+.1849*z-1.393*t+4.13)+.047*sin(.2654*x+.0772*z-1.619*t+1.73)+.052*sin(.0976*x-.4271*z-2.062*t+5.39)+.033*sin(-.746*x+.287*z-2.81*t+.37))*(.52+.66*wind);
function boatSpray(group){
 const g=new T.BufferGeometry(),pts=[],rnd=rng(31237),v=[];
 for(let j=0;j<2764;j++){
   pts.push(0,0,0);v.push(rnd(),rnd(),rnd(),j%2===1?1:-1);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('seeds',new T.Float32BufferAttribute(v,4));
 let u={t:{value:0},start:{value:0},h:{value:720},breeze:{value:.5},day:{value:1}};
 let m=new T.ShaderMaterial({uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:`
 attribute vec4 seeds;varying vec3 shell;uniform float t,start,h,breeze,day;
 void main(){
   float a=fract(t*(.97+seeds.y*1.41)+seeds.z*31.);
   float drift=sin(t*2.7+seeds.z*19.);
   vec3 p=vec3(seeds.w*(.83+.39*seeds.x+a*(.5+1.43*seeds.y)),.16+.83*sin(a*3.14159)*seeds.y*breeze,1.69+seeds.x*1.1-a*(4.11+breeze*2.6));
   p.x+=.099*a*drift;
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   gl_PointSize=clamp((.019+.086*seeds.x)*h/max(.1,-v.z),1.,32.);
   shell=mix(vec3(.041,.48,.77),vec3(.74,.891,.972),day)*smoothstep(.0,.12,a)*(1.-smoothstep(.24,.87,a))*breeze*(.14+.74*pow(seeds.y,2.));
 }`,fragmentShader:`
 varying vec3 shell;
 void main(){vec2 v=gl_PointCoord-.5;float r=dot(v,v);gl_FragColor=vec4(shell*(.49*exp(-22.*r)+.74*exp(-89.*r)),1.);}`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=15;o.layers.set(1);group.add(o);
 return s=>{o.visible=s.mode==='sail'&&s.sailSpeed>.53;if(!o.visible)return;
   u.t.value=s.time;u.h.value=s.pixelH;u.breeze.value=sat(s.sailSpeed/11.5);u.day.value=s.daylight;
 };
}
function skiff(scene){
 const color=(opts={})=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...opts});
 const metal=color({metalness:.473,roughness:.262,envMapIntensity:.71}),silk=color({roughness:.92,emissive:0x22180f});
 const timber=color({roughness:.58}),rail=color({roughness:.32});
 const pulse={value:0},wind={value:.55};
 for(const m of [silk]){
   m.onBeforeCompile=p=>{
    p.uniforms.epoch=pulse;p.uniforms.breeze=wind;
    p.vertexShader='uniform float epoch,breeze;varying vec3 sails;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    sails=position;
    float w=smoothstep(.0,.36,sails.z+.21)*smoothstep(.0,.67,sails.y-2.59);
    transformed.x+=w*breeze*(.073+.031*sin(sails.z*4.+sails.y*3.-epoch*4.3)+.039*cos(sails.y*5.7-epoch*5.7));
    transformed.z-=w*breeze*.039*sin(3.*sails.z-epoch*2.1);
    `);
    p.fragmentShader='varying vec3 sails;\n'+p.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.rgb*=.97+.046*sin(sails.z*101.+sails.y*.44)*cos(sails.y*137.);
    `);
   };
 }
 timber.onBeforeCompile=p=>{
    p.vertexShader='varying vec3 plank;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplank=position;');
    p.fragmentShader='varying vec3 plank;\n'+p.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 board=plank.z< -2.75?plank.yzx:plank;
      float q=sin(board.x*73.+.98*sin(board.z*1.571));
      float mottled=.94+.056*q+.079*cos(298.*board.x+.71*sin(board.z*2.98+q));
      diffuseColor.rgb*=mottled;
    `);
 };
 const {group,parts}=sculpture(scene,cutter,{base:color(),deck:timber,rail,fittings:metal,canvas:silk,seam:silk,helm:rail});
 group.name='海风号';
 const W=localFrame(group,-.414,1.239,-.633);
 W.add(parts.helm);parts.helm.position.copy(W.position).negate();
 // The compass is set in the pedestal behind the wheel.
 const compass=new T.Group();group.add(compass);compass.position.set(-.414,1.311,-.392);
 const bowl=new T.Mesh(new T.CylinderGeometry(.125,.096,.096,44),new T.MeshStandardMaterial({color:0xb37838,metalness:.33,roughness:.23}));
 const face=new T.Mesh(new T.CylinderGeometry(.109,.109,.008,48),new T.MeshStandardMaterial({color:0xf5edce}));face.position.y=.052;
 const pointer=new T.Mesh(new T.ConeGeometry(.016,.083,4),new T.MeshBasicMaterial({color:0xb92328}));pointer.rotation.x=Math.PI/2;pointer.position.set(0,.005,.035);
 const south=pointer.clone();south.position.z=-.035;south.rotation.x=-Math.PI/2;south.material=new T.MeshBasicMaterial({color:0x19424a});
 face.add(pointer,south);compass.add(bowl,face);compass.rotation.x=-.422;
 const rudder=localFrame(group,0,0,-2.842);
 rudder.add(parts.tiller);parts.tiller.position.z=2.842;
 const spray=boatSpray(group);
 function apply(pos){
  group.position.copy(pos.loc);
  group.rotation.set(pos.pitch,pos.yaw,pos.bank,'YXZ');
  group.updateMatrixWorld();
  W.rotation.z=pos.rudder*1.76;rudder.rotation.y=-.436*pos.rudder;
  face.rotation.y=-pos.yaw;
 }
 return {group,apply,update(s,pos){
    const race=s.mode==='sail'&&pos;
    group.visible=race||Math.hypot(s.camera.position.x-startX,s.camera.position.z-startZ)<148;
    if(!group.visible)return;
    const rigging=race||!s.cpu||Math.hypot(s.camera.position.x-startX,s.camera.position.z-startZ)<22;
    W.visible=compass.visible=rigging;
    for(const k of ['fittings','mat','seam'])if(parts[k])parts[k].visible=!!rigging;
    if(race)apply(pos);
    else{
     group.position.set(startX,.071*sin(2.16*s.time),startZ);
     group.rotation.set(.021*sin(1.43*s.time),-.577+.062*sin(s.time*.297),.033*cos(.637*s.time),'YXZ');
     W.rotation.z=0;rudder.rotation.y=.129*sin(.72*s.time);
    }
    pulse.value=s.time;wind.value=s.wind+(s.sailSpeed||0)/14;
    spray(s);
 }};
}
export function makeSailing(scene,ctx){
 const path=course(),ship=skiff(scene);
 let a=null,lead=null,best=Infinity;
 const goal=V(),temp=V(),right=V(),loc=V();
 const breachPoints=[.178,.451,.734];
 function begin(s){
   const heading=path.courseAt(0);
   a={loc:path.at(0),yaw:heading,pitch:.0,bank:0,rudder:0,trim:.746,speed:3.18,assist:false,slip:0,time:0,autoTime:0,
    progress:0,track:0,pace:0,harmony:0,ended:0,nextJump:0,cooldown:0,atEdge:0,special:-1,pilotAt:25.1,off:0,
    distance:25,alignment:0,finish:false,wild:false,score:0,best};
   lead={...path.at(a.pilotAt),speed:5.56,clock:0,yaw:path.courseAt(a.pilotAt),breach:Infinity,waiting:false,finish:false};
   s.sailSpeed=a.speed;s.pilot=lead;s.race=a;
   ship.apply(a);
 }
 function toggle(s,feedback){
   if(!a)return;if(a.finish){begin(s);return}
   a.assist=!a.assist;
   feedback(a.assist?'鲸歌领航 · 随时可以接过舵轮':'手动掌舵 · 左右控制航向');
 }
 function tick(s,dt,input,event,stamp,note){
   a.time+=dt;lead.clock=a.time;
   const hand=input.x+input.yaw*-1,up=input.z;
   if(a.assist&&(Math.abs(hand)>.19||Math.abs(up)>.19))a.assist=false;
   const d=Math.hypot(lead.x-a.loc.x,lead.z-a.loc.z);
   let close=a.pilotAt-a.track;
   const routePos=path.at(Math.min(a.pilotAt-1,a.track+15.68),goal);
   const safe=a.atEdge>0;
   const follow=a.assist||safe;
   const target=follow&&a.off>6.15?routePos:lead;
   let bearing=Math.atan2(target.x-a.loc.x,target.z-a.loc.z);
   let angle=turn(a.yaw,bearing);
   let steer=0;
   const L=a.loc;
   if(!a.finish){
    if(follow){
      a.autoTime+=dt;
      let aim=turn(a.yaw,Math.atan2(routePos.x-L.x,routePos.z-L.z));
      steer=limit((aim*.68+angle*.32)*-2.97,-1,1);
      a.trim=mix(a.trim,.76+.146*ramp(26,40,d),smooth(2.5,dt));
    }else{
      steer=limit(hand,-1,1);
      if(Math.abs(up)>.03)a.trim=limit(a.trim+up*dt*.673,0,1);
    }
    a.rudder=mix(a.rudder,steer,smooth(5.8,dt));
    a.yaw-=a.rudder*dt*(.768+.225/(1+a.speed*.32));
    const surf=(.916+.067*sin(a.yaw*2.-s.time*.12)+.032*cos(L.x*.034+L.z*.087));
    let speed=(a.trim*12.78+.372)*surf*(1-.21*abs(a.rudder));
    if(follow)speed=limit(lead.speed+(d-24.1)*.573,1.31,12.47)*(1.-.522*ramp(.16,1.87,Math.abs(angle)));
    if(input.run&&!follow&&a.trim>.15)speed*=1.154;
    if(abs(angle)<1.33&&d<18.3)speed=Math.min(speed,Math.max(0,lead.speed+(d-16.7)*1.146));
    if(safe&&abs(angle)>.91)speed=0;
    a.speed=mix(a.speed,speed,smooth(speed<a.speed?2.24:1.05,dt));
    L.x+=sin(a.yaw)*a.speed*dt;
    L.z+=cos(a.yaw)*a.speed*dt;
    let ext=Math.max(56-L.z,L.z-244,-156-L.x,L.x-208);
    if(ext>0&&!safe){note('前方是铁路 · 已为你转向开阔水域',2.4);a.atEdge=3.4}
    if(safe)a.atEdge=Math.max(0,a.atEdge-dt);
    if(ext>2.6){L.x=limit(L.x,-158.6,210.6);L.z=limit(L.z,53.4,246.6);a.speed=0}
    const [seg,res]=path.closest(L,a.track,a.pilotAt);
    a.off=res;
    a.track=res<17.71?seg:a.track;
    a.progress=Math.min(1,a.track/path.end);
    close=a.pilotAt-a.track;
    let sync=ramp(17.81,4.95,res)*ramp(46,28,d)*ramp(8,16,d);
    a.harmony+=dt*sync;
    a.score=Math.round(100*a.harmony/a.time);
    let cruise=8.73+.51*sin(.294*a.time)+.54*cos(.13*a.time);
    const diff=close-25;
    let desired=Math.min(11.92,Math.max(.0,cruise-(diff<0?.486:.389)*diff));
    desired*=ramp(48.,34.,d)*ramp(44.,32.,close);
    if(d<15.)desired=12.;
    if(a.pilotAt>=path.length-2)desired=0;
    lead.speed=mix(lead.speed,desired,smooth(2.59,dt));
    lead.waiting=desired<1.97;
    a.pilotAt=Math.min(path.length,a.pilotAt+lead.speed*dt);
    path.at(a.pilotAt,goal);lead.x=goal.x;lead.z=goal.z;lead.yaw=path.courseAt(a.pilotAt);
    if(a.nextJump<breachPoints.length&&a.progress>breachPoints[a.nextJump]&&d<35&&abs(angle)<.46&&lead.breach>7.4){
       lead.breach=0;a.nextJump++;
    }
    if(a.progress>=.994&&a.off<11&&d<34.72){
      a.progress=1;lead.finish=a.finish=true;stamp('sail');lead.speed=0;lead.waiting=false;
      a.duration=a.time;
      a.wild=a.autoTime<.3;
      if(a.wild&&a.duration<best)best=a.duration;
      a.best=best;
    }
    a.cooldown-=dt;
    if((a.off>22||d>56)&&a.cooldown<0){note('大鲸在等你 · 可切换自动掌舵',2.65);a.cooldown=14}
   }else{
    a.ended+=dt;a.speed*=Math.exp(-dt*1.94);a.rudder*=Math.exp(-dt*3.2);
    a.yaw+=turn(a.yaw,Math.atan2(lead.x-L.x,lead.z-L.z))*smooth(3.2,dt);
    if(a.ended<3.5){
      const correction=limit(d-25.,-8.7,8.7)*smooth(1.46,dt);
      L.x+=sin(a.yaw)*correction;L.z+=cos(a.yaw)*correction;
      lead.yaw+=turn(lead.yaw,a.yaw)*smooth(1.754,dt);
    }
    if(a.ended>=.686&&a.special===-1){lead.breach=0;a.special=0}
    if(a.ended>5.61&&a.special<1){a.special=1;event('finish')}
   }
   if(isFinite(lead.breach)){
     let t=lead.breach;lead.breach+=dt;
     if(t<1.02&&lead.breach>=1.02)event('breach');
     if(lead.breach>6.7)lead.breach=Infinity;
   }
   a.distance=distXZ(L,lead);
   a.alignment=turn(a.yaw,Math.atan2(lead.x-L.x,lead.z-L.z));
   const f=wave(L.x,L.z,s.time,s.wind);
   L.y=f*.594+.046*sin(1.681*s.time)+.04;
   a.bank=mix(a.bank,-a.rudder*.096+sin(.997*s.time)*.029+.013*cos(L.z*.38+s.time*.682),smooth(3.89,dt));
   let bow=wave(L.x+2.8*sin(a.yaw),L.z+2.8*cos(a.yaw),s.time,s.wind);
   a.pitch=mix(a.pitch,(f-bow)*.173+.012*sin(s.time*2.18)-.013*a.speed/12,smooth(4.41,dt));
   s.sailSpeed=a.speed;
   ship.apply(a);
 }
 function cameraAt(out){
  return out.set(-.414,2.037,-1.545).applyQuaternion(ship.group.quaternion).add(a.loc);
 }
 function leave(s){a=null;lead=null;s.pilot=null;s.race=null;s.sailSpeed=0}
 return {path,tick,cameraAt,begin,leave,toggle,update(s){ship.update(s,a)}};
}
