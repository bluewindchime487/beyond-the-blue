import * as T from 'three';
import {V,UP,rad,limit,distXZ,Batch,standard,ramp} from './core.js';
import {meshData} from './craft.js';
import {utilityKit} from './utilityKit.js';
import {spurs} from './utilityRoute.js';
import {utilityAtlas,castConcrete} from './utilitySurface.js';
import {cableBundle,cableFinish} from './utilityCable.js';

// Last metres to the wooden fascias. Each fixing is below the eaves, clear
// of the airing rails. The second coordinate in the arrays is world Y.
const drops=[
 [1,55.81,12.29,-16.94,0],
 [3,77.39,11.04,-18.33,0],
 [5,59.67,20.14,-35.93,0],
 [8,-63.539,12.165,-19.053,90],
 [10,-62.4,23.04,-36.91,0],
 [13,30.08,13.62,320.055,90]
];
// Circuit, span, pin, position. The small pairs leave the open water view free.
const birds=[
 [0,1,1,.31,1],[0,1,1,.351,-1],[0,1,1,.413,-1],
 [2,1,0,.56,-1],[2,1,0,.60,1],
 [3,1,2,.53,1],[3,2,1,.724,-1],[3,2,1,.767,-1]
];
const offset=(a,angle,x,y,z)=>a.clone().add(V(x,y,z).applyAxisAngle(UP,angle));
const topPin=[[ -.732,-.133,.129],[0,.108,0],[.732,-.133,.129],[-.251,-.891,0]];
const tapPin=[[-.481,-.567,.159],null,[.481,-.567,.159],null];
const pose=(p,yaw)=>new T.Matrix4().makeRotationY(yaw).setPosition(p);
function survey(ctx){
 const poles=[],routes=[],lookup=new Map();
 for(let road=0;road<spurs.length;road++){
   const row=spurs[road],route=[];
   for(let j=0;j<row.length;j++){
     let [x,z,h,fit,angle]=row[j];
     const axis=(i,s)=>V((row[i][0]-x)*s,0,(row[i][1]-z)*s).normalize();
     const pass=V();
     if(j)pass.add(axis(j-1,-1));
     if(j+1<row.length)pass.add(axis(j+1,1));
     const yaw=Math.atan2(pass.x,pass.z);
     let p=lookup.get(x+','+z);
     if(p){
       p.tap=yaw;route.push({p,yaw,tap:true});continue;
     }
     const base=V(x,ctx.height(x,z),z),top=base.clone().addScaledVector(UP,h);
     p={base,top,h,fit,face:angle*rad,yaw,road,serial:poles.length};
     lookup.set(x+','+z,p);
     poles.push(p);route.push({p,yaw,tap:false});
     ctx.block(x-.145,z-.145,x+.145,z+.145);
   }
   routes.push(route);
 }
 return {routes,poles};
}

function glazing(){
 const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.218,roughness:.47});
 const opal=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,emissive:0xffb352,emissiveIntensity:.07});
 const feathers=standard();
 const light=new T.MeshBasicMaterial({vertexColors:true,color:0xffaa50,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 return {steel,opal,feathers,light};
}
// A grid conforming to the exact diagonals of the half-metre ground mesh.
// A separate draw at night keeps the number of real-time lights constant.
function pool(b,ctx,bulb){
 const X=Math.floor(bulb.x*2)*.5,Z=Math.floor(bulb.z*2)*.5;
 let k=b.p.length/3;
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
   const x=X+j*.5,z=Z+i*.5,y=ctx.height(x,z),h=bulb.y-y;
   let f=ramp(3.38,.0,Math.hypot(x-bulb.x,z-bulb.z));
   f*=ramp(.73,2.7,h)*Math.min(1.3,15/(h*h));
   b.add(V(x,y+.013,z),UP,0xffffff,f*f*.233);
   if(i>-7&&j>-7)b.i.push(k-16,k-1,k,k-16,k,k-15);
   k++;
 }
}
function fillGroups(scene,ctx,group,geometry,materials,animated){
 for(const [key,list] of Object.entries(group)){
   const isBird=key==='swallow',isBulb=key==='light',detailed=key==='fittings'||key==='foot';
   const o=new T.InstancedMesh(geometry[key],isBulb?materials.opal:isBird?materials.feathers:materials.steel,list.length);
   o.name='Utility · '+key;
   o.castShadow=!detailed&&!isBulb&&!isBird;
   o.receiveShadow=!isBulb;
   for(let j=0;j<list.length;j++)o.setMatrixAt(j,list[j]);
   o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();scene.add(o);
   ctx.region.add(o,isBird?46:detailed?43:164,-1,false,{cpu:isBird||detailed?10:36,auto:Infinity});
   if(isBird){
     o.instanceMatrix.setUsage(T.DynamicDrawUsage);
     animated.push({o,list});
   }
 }
}

// Opposite-side drops leave from their own shackle. The small jumper
// follows the outside of the cylinder rather than passing through it.
function acrossPole(b,p,a){
 const v=(x,y,z)=>offset(p.top,p.yaw,x,y,z);
 b.bar(v(.062,-1.12,0),v(.275,-1.12,0),.047,.033,0x475c68);
 const at=y=>v(.245,y,0),y=-1.054;
 b.pole(at(y-.052),at(y+.04),.024,.024,0x62777b,9);
 for(const k of [-.03,.025])b.pole(at(y+k),at(y+k+.016),.046,.041,0xaa754c,9);
 let prev=a;
 for(let j=1;j<=16;j++){
   const t=j/16,u=t*Math.PI;
   const point=v(-(.251-.006*t)*Math.cos(u),-.891-.163*t-.188*Math.sin(u),.238*Math.sin(u));
   b.pole(prev.clone().lerp(point,-.055),point.clone().lerp(prev,-.055),.0104,.0104,0x1e3044,7,false);prev=point;
 }
 return at(y);
}
function street(scene,ctx,circuit,poles,routes,geometry,materials,shaft,wire,animated){
 const b=new Batch(),fixings=new Batch(),ground=new Batch(),bundle=cableBundle(),group={};
 const put=(k,p,yaw)=>(group[k]??=[]).push(pose(p,yaw));
 for(const p of poles){
   if(!circuit.includes(p.road))continue;
   castConcrete(b,p);
   put('head',p.top,p.yaw);put('fittings',p.top,p.yaw);put('foot',p.base,p.face);
   if(p.tap!==undefined)put('tap',p.top,p.tap);
   if(p.fit==='drum')put('drum',p.top,p.yaw);
   if(p.fit==='lamp'){
     put('lamp',p.top,p.face);put('light',p.top,p.face);
     pool(ground,ctx,offset(p.top,p.face,0,-2.157,1.22));
   }
 }
 for(const road of circuit){
   const line=routes[road];
   for(let i=0;i+1<line.length;i++){
     const a=line[i],b=line[i+1],L=distXZ(a.p.base,b.p.base);
     for(let j=0;j<4;j++){
       const from=(a.tap?tapPin:topPin)[j];
       if(!from)continue;
       const u=offset(a.p.top,a.yaw,...from),v=offset(b.p.top,b.yaw,...topPin[j]);
       // The cable at the lower shackle has a slightly more generous belly.
       const sag=limit(L*[.044,.039,.041,.054][j],.25,1.04);
       const at=bundle.span(u,v,sag,j===3?.016:.011,j===3?'lower':'line');
       for(const [r,m,k,t,s] of birds){
         if(r!==road||i!==m||j!==k)continue;
         let p=at(t);
         p.y+=.001;
         const angle=Math.atan2(v.x-u.x,v.z-u.z)+(s===1?0:Math.PI);
         put('swallow',p,angle);
       }
     }
   }
 }
 for(const [id,x,y,z,facing] of drops){
   const p=poles[id];
   if(!circuit.includes(p.road))continue;
   let a=offset(p.top,p.yaw,...topPin[3]);
   if(id===1||id===3)a=acrossPole(fixings,p,a);
   const f=facing*rad;
   const end=V(x,y,z),at=t=>offset(end,f,0,0,t),c=at(.17);
   fixings.box(end,.102,.199,.142,0x485963,V(1).applyAxisAngle(UP,f),UP,V(0,0,1).applyAxisAngle(UP,f));
   fixings.pole(at(.01),at(.212),.017,.015,0x233540,8);
   for(let j=0;j<3;j++)fixings.pole(at(.09+j*.035),at(.108+j*.035),.044,.034,0xbdd9d2,9);
   bundle.span(a,c,limit(distXZ(a,c)*.033,.127,.575),.009,'service');
 }
 const concrete=b.send(scene,shaft);
 concrete.geometry.setAttribute('lampWash',new T.Float32BufferAttribute(b.lampWash,1));
 concrete.name='Utility · numbered concrete poles';
 ctx.region.add(concrete,188,-1,false);
 ctx.region.add(fixings.send(scene,materials.steel,false,true),54,-1,false);
 ctx.region.add(ground.send(scene,materials.light,false,false),67,-1,false);
 bundle.draw(scene,ctx,wire);
 fillGroups(scene,ctx,group,geometry,materials,animated);
 return bundle.wires;
}

export function makeUtilities(scene,ctx){
 const {poles,routes}=survey(ctx),geometry=meshData(utilityKit);
 const shaft=standard({map:utilityAtlas(poles)}),m=glazing(),night={value:0};
 shaft.onBeforeCompile=shader=>{
   shader.uniforms.dusk=night;
   shader.vertexShader='attribute float lampWash; varying float litSide;\n'+shader.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n litSide=lampWash;');
   shader.fragmentShader='uniform float dusk; varying float litSide;\n'+shader.fragmentShader
     .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.68,.36,.133)*litSide*dusk;\n#include <opaque_fragment>');
 };
 const wire=ctx.cableInk??=cableFinish(),animated=[],wires=[];
 for(const c of [[0,1],[2],[3]])wires.push(...street(scene,ctx,c,poles,routes,geometry,m,shaft,wire,animated));
 const tmp=new T.Matrix4(),sway=new T.Matrix4();
 function update(s){
   wire.uniforms.pixelH.value=s.pixelH||ctx.renderer?.domElement.height||900;
   wire.uniforms.day.value=s.daylight;wire.uniforms.amber.value=s.warmth;
   const on=ramp(.61,.22,s.daylight);night.value=on;
   m.opal.emissiveIntensity=.07+on*3.9;
   m.light.visible=on>.01;m.light.opacity=on;
   for(const {o,list} of animated){
     if(!o.visible)continue;
     for(let j=0;j<list.length;j++){
       // A quick glance or an occasional dip, rotating about the toes.
       const t=s.time*.81+j*3.279;
       const nod=.20*Math.max(0,Math.sin(1.34*t))**30+.018*Math.sin(2.1*t);
       const turn=.212*Math.sin(.9*t)+.24*Math.cos(1.71*t);
       tmp.makeRotationZ(-nod);sway.makeRotationY(turn);tmp.premultiply(sway).premultiply(list[j]);
       o.setMatrixAt(j,tmp);
     }
     o.instanceMatrix.needsUpdate=true;
   }
 }
 return {name:'utility',poles,wires,update};
}
