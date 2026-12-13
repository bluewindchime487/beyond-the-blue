import * as T from 'three';
import {V,ramp,mix,limit} from './core.js';
import {makeGuide,airPose} from './pilotBody.js';
import {makeCrest,makeTrail} from './pilotWake.js';
import {makeSplash} from './pilotSplash.js';

function swell(x,z,s) {
  const d=Math.hypot(x-s.camera.position.x,z-s.camera.position.z),t=s.time;
  const wave=.105*Math.sin(-.1127*x+.1849*z-1.393*t+4.13)
        +.047*Math.sin(.2654*x+.0772*z-1.619*t+1.73)
        +.052*Math.sin(.0976*x-.4271*z-2.062*t+5.39)*ramp(134,32,d)
        +.033*Math.sin(-.746*x+.287*z-2.81*t+.37)*ramp(65,15,d);
  return wave*(.52+.66*(s.wind??.51))*ramp(246,65,d);
}
export function makePilot(scene,ctx={}){
  const group=new T.Group();
  group.name='Pilot • the migrating humpback';group.visible=false;
  scene.add(group);
  let rig;
  function prepare(){
    const sea=scene.getObjectByName('Sea • moving shallows')?.material?.uniforms;
    const values={
      oceanTime:0,pilotTime:0,windAtSea:.51,daySea:1,warmSea:0,qualitySea:2,starSea:0,
      velocitySea:0,whaleBeat:0,flukeLift:0,slipWing:0,launch:0,waterBreak:0,waitingSea:0,
      sunSea:V(),eyeSea:V(),hazeSea:new T.Color(),skySea:new T.Color(),
      currents:sea?.slopes?.value,airCells:sea?.bubbles?.value,eddies:sea?.lens?.value,
      pilotOrigin:V(),pilotDir:new T.Vector2()
    };
    const u=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
    const guide=makeGuide(group,ctx,u),trail=makeTrail(group,u);
    makeCrest(group,u);
    return {u,guide,trail,splash:makeSplash(group,u,guide)};
  }
  let wait=0,previous=-1;
  function update(s) {
    const p=s.pilot;
    group.visible=s.mode==='sail'&&!!p&&!s.dive;
    if(!group.visible){
      if(previous>=0){previous=-1;rig?.trail.reset();rig?.splash.reset()}
      return;
    }
    rig??=prepare();
    const {u,guide,trail}=rig;
    const delta=p.clock-previous;
    if(previous<0 || delta<0)wait=p.waiting?1:0;
    else wait=mix(wait,p.waiting?1:0,1-Math.exp(-delta*1.42));
    previous=p.clock;
    const a=airPose(p,wait,swell(p.x,p.z,s));
    guide.position.set(a.x,a.y,a.z);
    guide.rotation.set(a.bank,a.heading-Math.PI/2,a.pitch,'YZX');
    guide.updateMatrixWorld();
    u.pilotOrigin.value.copy(guide.position);
    u.pilotDir.value.set(Math.sin(a.heading),Math.cos(a.heading));
    u.windAtSea.value=s.wind??.51;u.pilotTime.value=p.clock;
    u.oceanTime.value=s.time;u.velocitySea.value=limit(p.speed||0,0,14);
    u.waitingSea.value=wait;
    u.qualitySea.value=s.quality??2;
    u.daySea.value=s.daylight??1;u.warmSea.value=s.warmth??0;u.starSea.value=ramp(1,2,s.solar||0);
    u.sunSea.value.copy(s.sun);u.hazeSea.value.copy(s.fog);u.skySea.value.copy(s.horizon);
    u.eyeSea.value.copy(s.camera.position);
    u.whaleBeat.value=a.beat;u.flukeLift.value=a.fluke;u.slipWing.value=a.flap;
    u.launch.value=a.lift;u.waterBreak.value=ramp(.94,1.67,p.breach)*ramp(3.81,2.74,p.breach);
    trail.update(p);
    rig.splash.update(p,a);
  }
  return {update,group};
}
