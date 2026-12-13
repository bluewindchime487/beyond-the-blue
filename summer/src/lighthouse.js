import {localFrame} from './craft.js';
import {layerTree,smooth,limit} from './core.js';
import {installScope} from './lighthouseScope.js';

// The head pivots about (x,y,z). Positive yaw turns local +Z toward +X.
// eye is measured along the optical axis, just beyond the objective hood.
export const scope=Object.freeze({
  x:-5.52,y:37.23,z:329.08,yaw:Math.PI-.044,pitch:-.016,eye:.51,
  minYaw:Math.PI-1.2,maxYaw:Math.PI+1.2,minPitch:-.62,maxPitch:.5
});

export function makeLighthouse(scene,ctx){
  ctx.scope=scope;
  const {x,y,z}=scope;
  const stand=localFrame(scene,x,y,z),fork=localFrame(stand,0,0,0,scope.yaw);
  const head=localFrame(fork,0,0,0);
  stand.name='白昼灯塔 · 望远镜';
  head.name='观鲸镜 · 俯仰轴';
  head.rotation.x=-scope.pitch;
  const shine=installScope(stand,fork,head);
  layerTree(stand,1);
  return {update(s){
    stand.visible=stand.position.distanceToSquared(s.camera.position)<36*36;
    if(!stand.visible)return;
    shine(s);
    if(s.scope){
      fork.rotation.y=limit(s.scope.yaw,scope.minYaw,scope.maxYaw);
      head.rotation.x=-limit(s.scope.pitch,scope.minPitch,scope.maxPitch);
    }else{
      const k=smooth(5.9,s.dt||1/60);
      fork.rotation.y+=k*(scope.yaw-fork.rotation.y);
      head.rotation.x+=k*(-scope.pitch-head.rotation.x);
    }
  }};
}
