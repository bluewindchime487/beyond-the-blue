import * as T from 'three';
import {V,col,Region,markWood,mod,limit,mix,ease,ramp,sat} from './core.js';
import {createLine,buildBridge,CAR,RAIL,SPAN} from './track.js';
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
import {allReady,reefs} from './quarry.js';
import {makeHarbour} from './harbour.js';
import {makeGarden} from './garden.js';
import {makePilot} from './pilot.js';
import {makeSylvan} from './sylvan.js';
import {makeSailing} from './sailing.js';
import {makeWeather} from './weather.js';
import {makeVeranda} from './veranda.js';
import {makeUtilities} from './utility.js';
export async function createWorld(canvas,progress=()=>{},bus={}){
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
 Object.assign(ctx,bus,{camera,renderer,sky,scene});
 await progress(13);
 const train=createTrain({renderer,sky,ground:ctx});
 scene.add(...train.cars);
 buildBridge(scene,region,line,ctx);
 await progress(19);
 const sea=createSea({renderer,scene,bathymetry:ctx.waterMap(),span:SPAN});
 scene.add(sea.mesh);
 await progress(25);
 drawTerrain(scene,ctx);
 await progress(34);
 const migration=makeMigration(scene);
 const acts=[];
 let pelagic=null;
 markWood(true);
 acts.push(makePlatforms(scene,ctx));await progress(39);
 acts.push(makeFestival(scene,ctx));markWood(false);await progress(44);
 pelagic=makePelagic();acts.push(makePilot(scene,{...ctx,pelagic}));await progress(51);
 const sailing=makeSailing(scene,ctx);acts.push(sailing);
 const vending=makeVending(scene,ctx);acts.push(vending);
 acts.push(makePassage(scene,ctx));
 acts.push(makeShrine(scene,ctx));
 reefs(scene,ctx);
 markWood(true);acts.push(makeHarbour(scene,ctx));markWood(false);
 acts.push(makeSylvan(scene,ctx));
 acts.push(makeVeranda(scene,ctx));
 // assemble sites
 await progress(62);
 ctx.gardenArches=[[V(96,6.3,1.35),-Math.PI/2],[V(144,6.3,1.35),Math.PI/2]];
 acts.push(makeGarden(scene,ctx));acts.push(makeUtilities(scene,ctx));
 acts.push(makeWeather(scene,ctx));
 await progress(79);
 const rig=lighting(scene),film=createCinema(renderer,camera,scene,sea);
 const s={camera,fleet:[],mode:'walk',time:0,solar:0,sun:V(),horizon:col(0),fog:col(0),daylight:1,warmth:0,wind:.51,quality:2,speed:14,travel:-86,focus:V(),force:true,track:0,cabin:false,dimmer:1,door:0,stop:-1,dive:false,diveTime:0,callTime:Infinity,finaleTime:Infinity,skyT:Infinity,recital:0,chimeTime:Infinity,fishTime:Infinity,wellTime:Infinity,amberTime:Infinity,pulse:Infinity,shrineTime:Infinity,ringTime:Infinity,rain:0};
 function resize(w=innerWidth,h=innerHeight,q=s.quality,mul=1){
  let ratio=q===3?Math.max(2,devicePixelRatio):devicePixelRatio;
  let d=Math.min(ratio,[1.64,1.85,1.92,2.1][q],Math.sqrt([8.1e5,1.68e6,2.98e6,8.30e6][q]/(w*h)),Math.min(renderer.capabilities.maxTextureSize,6144)/Math.max(w,h))*mul;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setSize(Math.max(4,Math.floor(w*d)),Math.max(4,Math.floor(h*d)),false);
  film.size(canvas.width,canvas.height,q);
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
  if(s.dive&&pelagic){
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
  // Kick off independent program links first. Drawing while a new shader
  // is compiling would block the whole frame on its first use.
  const materials=new Set(),items=[];
  scene.traverse(o=>{
   if(o.material&&!materials.has(o.material)){
    materials.add(o.material);items.push(o);
   }
  });
  const chunk=new T.Group(),jobs=[];
  renderer.setRenderTarget(film.image);
  try{
   const step=Math.max(8,Math.ceil(items.length/9));
   for(let i=0;i<items.length;i+=step){
    // Borrow references for compilation only. No changes to the live tree.
    chunk.children=items.slice(i,i+step);
    jobs.push(renderer.compileAsync(chunk,camera,scene));
    await progress(81+Math.round(10*(i+step)/items.length));
   }
   await Promise.all(jobs);
  }finally{chunk.children=[];renderer.setRenderTarget(null)}
 }
 function aim(o,tar,fov=62){
  camera.position.copy(o);camera.up.set(0,1,0);camera.lookAt(tar);camera.fov=fov;
 }
 await Promise.all([sky.ready,allReady()]);await progress(80);
 setTrack();migration.update(s);
 return {renderer,scene,camera,region,train,line,ctx,sea,sky,s,film,resize,setTrack,paint,prepare,aim,migration,vending,sailing,acts,get pelagic(){return pelagic}};
}
