import * as T from 'three';
import {V,ramp,limit} from './core.js';
import {makeTide} from './pelagicWater.js';
import {makeWhale,makeRays} from './pelagicHull.js';
import {makeReef} from './pelagicReef.js';
import {makeLife} from './pelagicLife.js';
import {makeLights} from './pelagicLights.js';
import {makeTurtle} from './pelagicTurtle.js';

export function makePelagic() {
  const scene = new T.Scene();
  const tide = makeTide(scene), {uniforms:u}=tide;
  const {whale,pose,avoidCalf} = makeWhale(tide);
  const {updateRays,avoidRays}=makeRays(tide);
  const {swim,avoidTurtle,turtle}=makeTurtle(tide);
  const {floor,ground,updateReef}=makeReef(tide);
  const updateLife=makeLife(tide);
  const updateLights=makeLights(tide,ground);
  let lastCall=Infinity;
  const aim=V();
  function update(s) {
    const t = s.diveTime ?? s.time, solar = s.solar ?? 0, quality=s.quality ?? 2;
    const voice = s.callTime ?? Infinity;
    u.clockSea.value = t;
    u.qualitySea.value = quality;
    u.moon.value = ramp(1,2,solar);
    u.amber.value = ramp(0,1,solar)*(1-u.moon.value);
    u.song.value = ramp(0,1.1,voice)*ramp(9.7,6.2,voice);
    u.songAge.value = Math.min(48,voice);
    if (voice<lastCall) {
      const camera = s.camera;
      camera.getWorldDirection(aim);
      u.callRight.value.setFromMatrixColumn(camera.matrixWorld,0).normalize();
      u.callUp.value.setFromMatrixColumn(camera.matrixWorld,1).normalize();
      u.callForward.value.copy(aim);
      const p=u.callPoint.value;
      let d=5.7;
      for(let i=1;i<=18;i++){
        const k=5.7*i/18;
        p.copy(camera.position).addScaledVector(aim,k);
        if(p.y>-.16-.34*k || p.y<floor(p.x,p.z)+.16+.32*k){
          d=Math.max(.57,5.7*(i-1)/18);
          if(Math.abs(aim.y)<.24 && k<.95)d=3.1;
          break;
        }
      }
      const scale=u.callScale.value=d/5.7;
      p.copy(camera.position).addScaledVector(aim,d);
      p.y=limit(p.y,floor(p.x,p.z)+2.3*scale,-.084-2.27*scale);
    }
    lastCall=voice;
    pose(t,u.song.value,floor);
    updateRays(t);
    swim(t);
    tide.updateWater(quality);
    updateReef(s.camera,quality);
    updateLife(s.camera,quality,voice);
    updateLights(quality,solar,voice);
  }
  function avoid(pos){
    avoidRays(pos);
    avoidCalf(pos);
    avoidTurtle(pos);
    const radius=Math.hypot(pos.x,pos.z);
    if(radius>38){pos.x*=38/radius;pos.z*=38/radius}
    pos.y=limit(pos.y,Math.max(-20,floor(pos.x,pos.z)+.61),-.95);
    return pos;
  }
  return {scene,update,floor,whale,turtle,avoid};
}
