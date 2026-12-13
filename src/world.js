import * as T from 'three';
import {Scene,PerspectiveCamera,WebGLRenderer,FogExp2} from 'three';
import {V,col,Region,mod,limit,mix,ease} from './core.js';
import {createLine,buildBridge,CAR,RAIL,SPAN} from './track.js';
import {makeGround,drawCoast,horizonHills} from './land.js';
import {watercraft} from './tide.js';
import {buildGroves} from './grove.js';
import {buildFlora} from './flora.js';
import {createGulls} from './gulls.js';
import {buildTowns} from './towns.js';
import {createTrain} from './train.js';
import {createSea} from './sea.js';
import {createSky} from './sky.js';
import {createCinema,lighting} from './cinema.js';
export async function createWorld(canvas,progress=()=>{}) {
 const renderer=new WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
 renderer.setClearColor(0xabdeed);
 renderer.autoClear=true;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.info.autoReset=false;
 const scene=new Scene(),camera=new PerspectiveCamera(43,16/9,.095,8600);
 camera.layers.enable(1);
 scene.fog=new FogExp2(0xb1dae9,.00077);
 const line=createLine(),region=new Region(scene),sky=createSky();scene.add(sky.mesh);
 await progress(12);
 const ground=makeGround(line);
 await progress(32);
 const train=createTrain({renderer,sky,ground});
 scene.add(...train.cars);
 buildBridge(scene,region,line,ground);
 const sea=createSea({renderer,scene,bathymetry:ground.waterMap(),span:SPAN});
 scene.add(sea.mesh);
 await progress(49);
 const towns=buildTowns(scene,region,line,ground);
 const bay=watercraft(scene,region,ground,towns);
 const grove=buildGroves(scene,region,ground,towns,line);
 const flowers=buildFlora(scene,ground,line,towns),gulls=createGulls(scene,line,ground);
 drawCoast(scene,region,ground);horizonHills(scene);
 const rig=lighting(scene),film=createCinema(renderer,camera,scene,sea);
 const state={camera,fleet:bay.fleet,mode:'follow',time:0,solar:0,sun:V(),horizon:col(0),fog:col(0),daylight:1,warmth:0,wind:.63,quality:2,speed:11.8,travel:0,focus:V(),force:true,track:0,cabin:false,dimmer:1};
 await progress(72);
 function resize(w=innerWidth,h=innerHeight,q=state.quality,mul=1){
  let ratio=q===3?Math.max(2,devicePixelRatio):devicePixelRatio;
  let d=Math.min(ratio,[1,1.22,1.75,2.1][q],Math.sqrt([8.8e5,1.8e6,3.72e6,8.30e6][q]/(w*h)),Math.min(renderer.capabilities.maxTextureSize,6144)/Math.max(w,h))*mul;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setSize(Math.max(4,Math.floor(w*d)),Math.max(4,Math.floor(h*d)),false);
  film.size(canvas.width,canvas.height,q);
  state.quality=q;state.force=true;
 }
 function setTrack(){
  state.track=mod(state.travel,line.length);
  for(let j=0;j<3;j++)line.pose(train.cars[j],state.travel+(1-j)*CAR);
  state.focus.copy(train.cars[1].position);state.focus.y+=1.86;
 }
 function paint(){
  renderer.info.reset();
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  rig(state);
  sky.update(state);
  train.update(state.time,state.speed,state.daylight,state.cabin,state.travel,state);
  region.update(camera);
  bay.update(state);flowers.update(state);gulls.update(state);grove.update(state);towns.update(state);
  film.render(state);
  state.force=false;
 }
 function aim(o,tar,fov=43){
  camera.position.copy(o);camera.up.set(0,1,0);camera.lookAt(tar);camera.fov=fov;
 }
 function view(dist=0,t=0,solar=0,x=-38,y=6,z=39,dy=2.5,fov=43){
  Object.assign(state,{time:t,travel:dist,solar,force:true});setTrack();
  const f=line.frame(dist);aim(f.v(x,y,z),f.v(0,dy,2),fov);paint();
 }
 await sky.ready;await progress(87);
 return {renderer,scene,camera,bay,flowers,gulls,towns,grove,region,train,line,ground,sea,sky,state,film,resize,setTrack,paint,view,aim};
}
