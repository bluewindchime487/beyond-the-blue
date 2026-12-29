import * as T from 'three';
import {V,col,Region,markWood,mod} from './core.js';
import {createLine,buildBridge,CAR,SPAN} from './track.js';
import {createCoast,drawTerrain,loamLight} from './coast.js';
import {createTrain} from './train.js';
import {createSea} from './sea.js';
import {createSky} from './sky.js';
import {createCinema,lighting} from './cinema.js';
import {makeMigration} from './migration.js';
import {makeFestival} from './festival.js';
import {makePlatforms} from './platform.js';
import {makePelagic} from './pelagic.js';
import {makeVending} from './soda.js';
import {makePassage} from './passage.js';
import {makeShrine} from './shrine.js';
import {allReady,readyMaps,reefs} from './quarry.js';
import {makeHarbour} from './harbour.js';
import {makeGarden} from './garden.js';
import {makePilot} from './pilot.js';
import {makeSylvan} from './sylvan.js';
import {makeTidePool} from './tidepool.js';
import {makeSailing} from './sailing.js';
import {makeWeather} from './weather.js';
import {makeVeranda} from './veranda.js';
import {makeUtilities} from './utility.js';
export async function createWorld(canvas,progress=()=>{},bus={}){
 const stages=window.__tideStages||[];
 const mobile=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent);
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
 renderer.setClearColor(0xabdeed);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.info.autoReset=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,16/9,.047,6380);
 camera.layers.enable(1);
 scene.fog=new T.FogExp2(0xb1dae9,.00077);
 const line=createLine(),region=new Region(scene),sky=createSky();scene.add(sky.mesh);
 await progress(6);
 const ctx=createCoast(scene,region,line);
 Object.assign(ctx,bus,{camera,renderer,sky,scene,mobile});
 await progress(13);
 const train=createTrain({renderer,sky,ground:ctx});
 scene.add(...train.cars);
 const prepared=await window.__tideSurvey?.();
 ctx.prepared=!!prepared;
 buildBridge(scene,region,line,ctx,prepared?.bridge);
 await progress(19);
 const sea=createSea({renderer,scene,bathymetry:ctx.waterMap(mobile?1024:2048,prepared?.chart),span:SPAN,patterns:prepared?.patterns});
 scene.add(sea.mesh);
 await progress(25);
 drawTerrain(scene,ctx,prepared?.ground);
 await progress(34);
 // Build the whale and stations while the inland meshes are still arriving.
 await stages[0];
 const migration=makeMigration(scene);
 const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
 const rig=lighting(scene),film=createCinema(renderer,camera,scene,sea);
 // Start linking the common sea, sky and whale programs while the later
 // mesh groups are arriving. We use the real film target, light set and
 // material objects so that the final pass can reuse these exact programs.
 let coastReady=null;
 if(parallel&&mobile){
   const batch=new T.Group(),seen=new Set();
   for(const o of [sea.mesh,sky.mesh,migration.whale,migration.ray]){
     o.traverse(node=>{
       if(node.material&&!seen.has(node.material)){
         seen.add(node.material);batch.children.push(node);
       }
     });
   }
   renderer.setRenderTarget(film.image);
   try{coastReady=renderer.compileAsync(batch,camera,scene)}
   finally{batch.children.length=0;renderer.setRenderTarget(null)}
 }
 const acts=[];
 let pelagic=null,diveReady=null;
 function oceanDepth(){return pelagic||(pelagic=makePelagic())}
 markWood(true);
 acts.push(makePlatforms(scene,ctx,prepared?.platforms));await progress(39);
 await stages[1];
 acts.push(makeFestival(scene,ctx));markWood(false);await progress(44);
 await stages[2];
 if(mobile){
  // The guide and dive share a sculpture. Neither is used on land.
  let pilot;
  acts.push({update(s){
   if(!pilot&&s.mode==='sail')pilot=makePilot(scene,{...ctx,pelagic:oceanDepth()});
   pilot?.update(s);
  }});
 }else{
  oceanDepth();
  renderer.setRenderTarget(film.image);
  diveReady=parallel?renderer.compileAsync(pelagic.scene,camera):renderer.compile(pelagic.scene,camera);
  renderer.setRenderTarget(null);
  acts.push(makePilot(scene,{...ctx,pelagic}));
 }
 await progress(51);
 const sailing=makeSailing(scene,ctx);acts.push(sailing,makeTidePool(scene,ctx));
 const vending=makeVending(scene,ctx);acts.push(vending);
 await stages[3];
 acts.push(makePassage(scene,ctx));await progress(54);
 acts.push(makeShrine(scene,ctx));
 reefs(scene,ctx);
 markWood(true);acts.push(makeHarbour(scene,ctx));markWood(false);await progress(59);
 await stages[4];
 acts.push(makeSylvan(scene,ctx));
 acts.push(makeVeranda(scene,ctx));
 window.__tideStop?.();
 await progress(62);
 await stages[5];
 ctx.gardenArches=[[V(96,6.3,1.35),-Math.PI/2],[V(144,6.3,1.35),Math.PI/2]];
 acts.push(makeGarden(scene,ctx));acts.push(makeUtilities(scene,ctx));
 acts.push(makeWeather(scene,ctx));
 await progress(79);
 const s={mobile,camera,fleet:[],mode:'walk',time:0,solar:0,sun:V(),horizon:col(0),fog:col(0),daylight:1,warmth:0,wind:.51,quality:2,speed:14,travel:-86,focus:V(),force:true,track:0,cabin:false,dimmer:1,door:0,stop:-1,dive:false,diveTime:0,callTime:Infinity,finaleTime:Infinity,skyT:Infinity,recital:0,chimeTime:Infinity,fishTime:Infinity,shellTime:Infinity,wellTime:Infinity,amberTime:Infinity,pulse:Infinity,shrineTime:Infinity,ringTime:Infinity,rain:0};
 function resize(w=innerWidth,h=innerHeight,q=s.quality,mul=1){
  let ratio=q===3?Math.max(2,devicePixelRatio):devicePixelRatio;
  s.dense=!!s.denseGPU&&s.auto&&s.budget===2&&q===0;
  const autoArea=s.dense?1.54e6:8.1e5;
  let d=Math.min(ratio,[1.64,1.85,1.92,2.1][q],Math.sqrt([autoArea,1.68e6,2.98e6,8.30e6][q]/(w*h)),Math.min(renderer.capabilities.maxTextureSize,6144)/Math.max(w,h))*mul;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setSize(Math.max(4,Math.floor(w*d)),Math.max(4,Math.floor(h*d)),false);
  film.size(canvas.width,canvas.height,q,s.dense);
  s.quality=q;s.force=true;s.pixelH=canvas.height;
 }
 function setTrack(){
  s.track=mod(s.travel,line.length);
  for(let j=0;j<3;j++){line.pose(train.cars[j],s.travel+(1-j)*CAR);train.cars[j].updateMatrix()}
  s.focus.copy(train.cars[1].position);s.focus.y+=1.86;
 }
 function before(){
  rig(s);loamLight(s);sky.update(s);
  if(s.swamAt!==s.time||s.force)migration.update(s);else migration.refresh(s);
 }
 function paint(){
  renderer.info.reset();camera.updateProjectionMatrix();camera.updateMatrixWorld();
  before();
  if(s.dive){
    oceanDepth();
    pelagic.update(s);film.render(s,pelagic.scene);
  }else{
    region.update(camera,s);
    train.update(s.time,s.speed,s.daylight,s.cabin,s.travel,s);
    for(let obj of acts)obj.update?.(s);
    film.render(s);
  }
  s.force=false;
 }
 async function prepare(){
  if(mobile){
   // Establish actual visibility once. Let the driver link those shaders in
   // parallel rather than blocking on the first draw of each material.
   camera.updateProjectionMatrix();camera.updateMatrixWorld();before();
   region.update(camera,s);
   train.update(s.time,s.speed,s.daylight,s.cabin,s.travel,s);
   for(const obj of acts)obj.update?.(s);
  }
  // Kick off independent program links first. Drawing while a new shader
  // is compiling would block the whole frame on its first use.
  const materials=new Set(),items=[];
  scene[mobile?'traverseVisible':'traverse'](o=>{
   if(o.material&&!materials.has(o.material)){
    materials.add(o.material);items.push(o);
   }
  });
  // Pre-link the two displaced-water variants before the first footstep.
  // They are mutually exclusive with the calm surfaces in the scene graph.
  for(const obj of acts)if(obj.variants)items.push(...obj.variants);
  const chunk=new T.Group(),jobs=[coastReady,diveReady];
  const textures=mobile?[]:[...readyMaps()];let next=0;
  renderer.setRenderTarget(film.image);
  try{
   const step=Math.max(8,Math.ceil(items.length/(mobile?3:9)));
   for(let i=0;i<items.length;i+=step){
    // Borrow references for compilation only. No changes to the live tree.
    chunk.children=items.slice(i,i+step);
    if(parallel)jobs.push(renderer.compileAsync(chunk,camera,scene));
    else renderer.compile(chunk,camera,scene);
    const fraction=Math.min(1,(i+step)/items.length);
    while(next<Math.round(textures.length*fraction))renderer.initTexture(textures[next++]);
    await progress(81+Math.round(10*fraction));
   }
   await Promise.all(jobs);
  }finally{chunk.children=[];renderer.setRenderTarget(null)}
 }
 // A linked program can still require first-draw specialization by the
 // driver. Touch real material/geometry combinations in a tiny offscreen
 // viewport. The travel state, time, controls and journal are never advanced.
 async function prime(){
  const mode=s.mode,eye=camera.position.clone(),rot=camera.quaternion.clone(),lens=camera.fov;
  const viewport=renderer.getViewport(new T.Vector4()),shadow=renderer.shadowMap.autoUpdate;
  const doView=async (pos,target,realm=false)=>{
    aim(pos,target,104);camera.updateMatrixWorld(true);s.force=true;
    if(realm)pelagic.update(s);
    else{
      renderer.shadowMap.autoUpdate=s.mode==='sail';
      if(renderer.shadowMap.autoUpdate)rig(s);
      region.update(camera,s);
      train.update(s.time,s.speed,s.daylight,false,s.travel,s);
      for(const obj of acts)obj.update?.(s);
    }
    renderer.render(realm?pelagic.scene:scene,camera);
    await new Promise(requestAnimationFrame);
  };
  renderer.setRenderTarget(film.image);renderer.setViewport(0,0,12,12);
  renderer.shadowMap.autoUpdate=false;
  try{
   if(mobile){
    await doView(eye,V(0,17,-100));
    await doView(eye,V(50,11,-36));
    return;
   }
   await doView(V(0,-4,0),V(-1,-4,-9),true);
   sailing.begin(s);s.mode='sail';
   await doView(sailing.cameraAt(V()),V(s.pilot.x,1,s.pilot.z));sailing.leave(s);s.mode=mode;
   await doView(eye,V(0,17,-100));
   await doView(eye,V(50,11,-36));
   await doView(V(30,15,-33),V(37,14,-37));
   await doView(V(27,15,-34.2),V(17,15,-38));
   await doView(V(54,8,-1),V(105,9,3));
   await doView(V(55,8,-1),V(47,9,3));
   await doView(V(97,8,1.5),V(128,8,1));
   await doView(V(-48,4,-2),V(-51,3,23));
   await doView(V(21,8,289),V(4,19,331));
  }finally{
   if(s.mode==='sail')sailing.leave(s);
   s.mode=mode;camera.position.copy(eye);camera.quaternion.copy(rot);
   camera.fov=lens;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   renderer.shadowMap.autoUpdate=shadow;renderer.setViewport(viewport);renderer.setRenderTarget(null);
   s.force=true;
  }
 }
 function aim(o,tar,fov=62){
  camera.position.copy(o);camera.up.set(0,1,0);camera.lookAt(tar);camera.fov=fov;
 }
 await Promise.all([sky.ready,allReady()]);await progress(80);
 setTrack();migration.update(s);
 return {renderer,scene,camera,region,train,line,ctx,sea,sky,s,film,resize,setTrack,paint,prepare,prime,aim,migration,vending,sailing,acts,get pelagic(){return oceanDepth()}};
}
