import * as T from 'three';
import {V,noise,fbm,Blocks as Batch,UP,rng,standard,mod,mix} from './core.js';
import {tile,meshBuffer,mount} from './tiles.js';
import {cableBundle,cableFinish} from './utilityCable.js';
// The line is sampled by arclength. The floor, rails, cars and both camera rigs share one coordinate system.
export const RAIL=6.4, SPAN=896, CAR=16.4;
export function createLine(){
 const pts=[[55,4],[87,4],[113,4],[148,4],[165,4],[194,12],[249,88],[255,178],[214,247],[112,282],[74,285],[56,285],[20,285],[-17,285],[-49,285],[-138,252],[-211,176],[-195,89],[-143,55],[-63,43],[-33,35],[-11,15],[6,5],[14,4],[24,4]];
 const path=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,RAIL,z)),true,'centripetal');
 path.arcLengthDivisions=8192;path.updateArcLengths();const length=path.getLength();
 function at(s){return path.getPointAt(mod(s,length)/length);}
 function frame(s){
  const p=at(s),f=at(s+.15).sub(at(s-.15)).normalize(),r=V(f.z,0,-f.x);
  return {p,f,r,s,v:(x=0,y=0,z=0)=>p.clone().addScaledVector(r,x).addScaledVector(UP,y).addScaledVector(f,z)};
 }
 function find(x,z) {
  let best=Infinity,d=0,dp=length/1024;
  for(let j=0;j<1024;j++){let p=at(j*dp),e=(p.x-x)**2+(p.z-z)**2;if(e<best){best=e;d=j*dp}}
  for(let i=0;i<14;i++){
   dp*=.5;let q=at(d+dp),p=at(d-dp);
   if((q.x-x)**2+(q.z-z)**2<(p.x-x)**2+(p.z-z)**2)d+=dp;else d-=dp;
  }
  return mod(d,length);
 }
 const count=Math.round(length/23.5),gap=length/count,pier=i=>i*gap+gap*.5;
 const keys=pts.map(([x,z])=>find(x,z));
 const stops=[{name:'汐见',en:'SHIOMI',s:0},{name:'灯屿',en:'TOMOSHIBI',s:find(20,285)}];
 const delta=(a,b)=>mod(a-b+length/2,length)-length/2;
 const station=stops[1].s;
 function pose(obj,s){
  const a=at(s+5.5),b=at(s-5.5),dir=a.clone().sub(b);
  obj.position.copy(a).lerp(b,.5);
  obj.rotation.y=Math.atan2(dir.x,dir.z);
 }
 return {at,frame,length,keys,find,count,gap,pier,station,delta,pose,stops};
}
function ribbon(target,line,start,seg,width,y0,y1,c,dx=0,steps=14,ao=1){
 let prev=null;
 for(let i=0;i<=steps;i++){
  const {v}=line.frame(start+seg*i/steps);
  const next=[v(dx-width/2,y0),v(dx+width/2,y0),v(dx+width/2,y1),v(dx-width/2,y1)];
  if(prev) {
   target.quad(prev[0],prev[1],next[1],next[0],c,.7);
   target.quad(prev[3],next[3],next[2],prev[2],c);
   target.quad(prev[1],prev[2],next[2],next[1],c,ao,1,1,ao);
   target.quad(prev[0],next[0],next[3],prev[3],c,ao,ao,1,1);
  }
  prev=next;
 }
}
// Cast-concrete formwork, saltwater tide marks, and a mottled zinc sheen on the beams.
function coastalMaterial(){
 const mat=standard();
 const data=new Uint8Array(256*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const k=(j*256+i)*4;
  data[k]=Math.floor(fbm(i*.049,j*.072)*255);
  data[k+1]=Math.floor(noise(i,j)*255);
  data[k+2]=Math.floor(fbm(i*.13,j*.022)*255);data[k+3]=255;
 }
 const tile=new T.DataTexture(data,256,256);
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.minFilter=T.LinearMipmapLinearFilter;
 tile.magFilter=T.LinearFilter;tile.generateMipmaps=true;tile.needsUpdate=true;
 mat.onBeforeCompile=source=>{
  source.uniforms.ferric={value:tile};
  source.vertexShader='varying vec3 viaduct;\n'+source.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nviaduct=position;');
  source.fragmentShader='varying vec3 viaduct;uniform sampler2D ferric;\n'+source.fragmentShader.replace('#include <color_fragment>',
   `#include <color_fragment>
    vec3 v=viaduct;
    vec2 st=vec2(dot(v.xz,vec2(.83,.529)),v.y+dot(v.xz,vec2(-.019,.062)));
    vec3 pit=texture2D(ferric,st*.29).rgb-.5;
    vec3 tide=texture2D(ferric,st*.083+.111*v.zx).rgb-.5;
    float concrete=1.-smoothstep(4.612,4.91,v.y);
    diffuseColor.rgb*=1.+(.216*pit.r+.156*pit.g+.269*tide.b+.243*tide.r)*(.214+.786*concrete);
    float soaked=1.-smoothstep(.15,.64,v.y+.29*tide.b+.091*pit.r);
    float crust=1.-smoothstep(.012,.073,abs(v.y-.56-pit.r*.13-tide.r*.21));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.542,.776,.689),soaked);
    diffuseColor.rgb+=vec3(.066,.076,.075)*crust;
    float band=1.-smoothstep(.009,.034+fwidth(v.y)*.5,abs(fract(v.y*1.253+.46)-.5));
    diffuseColor.rgb*=1.-.122*band*concrete*(1.-smoothstep(.022,.117,fwidth(v.y)));
    diffuseColor.rgb+=vec3(.0,.027,.041)*(1.-smoothstep(.48,1.67,v.y));
   `);
 };
 return mat;
}
// A shadow camera is orthographic, so project the cable's physical gauge
// onto the light plane. The soft colour edge only belongs to the eye pass.
function telephoneDepth(){
 const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 m.onBeforeCompile=p=>{
   p.vertexShader='attribute vec3 tangentAt; attribute float halfGauge;\n'+p.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
    vec2 axis=(mat3(modelViewMatrix)*tangentAt).xy;
    vec2 side=vec2(-axis.y,axis.x)*inversesqrt(max(dot(axis,axis),1.e-9));
    // Match the old rectangular shadow, including at low sun angles.
    vec3 across=normalize(cross(vec3(0.,1.,0.),tangentAt));
    vec3 high=normalize(cross(tangentAt,across));
    vec2 x=(mat3(modelViewMatrix)*across).xy,y=(mat3(modelViewMatrix)*high).xy;
    mvPosition.xy+=side*halfGauge*(abs(dot(x,side))+abs(dot(y,side)));
    gl_Position=projectionMatrix*mvPosition;
   `);
 };
 return m;
}
export function bridgePlan(line,ground) {
 const chunks=[],wiring=[];
 const {gap,count,pier,frame}=line,random=rng(42685);
 const iron=0x406375,rail=0x596271,blue=0x397c87,edge=0xb2d9cd,salt=0xdfd9c1,smoke=0x83979d;
 const poles=s=>{
   const p=line.at(s);
   return !(p.x>77&&p.x<188&&p.z<18)&&line.stops.some(k=>{const e=Math.abs(line.delta(s,k.s));return e>36&&e<140});
 };
 let stretch;
 const sleepers=[0x69534a,0x786254,0x544c48,0x68524d,0x644b43];
 for(let c=0;c<count;c+=4){
  const a=new Batch(),b=new Batch(),h=new Batch(),coast=new Batch();
  for(let j=c;j<Math.min(c+4,count);j++){
   let s=pier(j),pos=frame(s),start=s-gap*.5;
   const x=pos.r,z=pos.f,v=pos.v;
   function box(offset,y,w,H,len,color,ao=1){a.box(v(offset,y),w,H,len,color,x,UP,z,ao)}
   // Bell foot, tide stain, shaft, salt band and hammerhead.
   let floor=ground.height(pos.p.x,pos.p.z);
   // Match every span endpoint along the same track spline. At long range
   // the truss outline and thin pale deck matter more than its fasteners.
   ribbon(coast,line,start,gap,3.23,-1.48,-.54,0x417583,0,4,.72);
   ribbon(coast,line,start,gap,3.96,-.61,-.36,salt,0,4,.65);
   ribbon(coast,line,start,gap,3.24,-.36,-.246,0x716d66,0,4);
   for(const dir of [-1,1])ribbon(coast,line,start,gap,.129,-.244,.00,0x9aa7a6,.716*dir,4);
   if(floor<RAIL-1.85){
    if(floor<.4)coast.pole(v(0,-RAIL-1.1),v(0,-RAIL+.51),1.86,1.65,0x719890,9,true,.57);
    coast.pole(v(0,-RAIL+.42),v(0,-2.47),1.28,.97,0xb5bdaf,10,false,.72);
    coast.box(v(0,-1.84),4.15,.68,1.61,0xb6bdaf,x,UP,z,.71);
    coast.box(v(0,-2.39),2.12,.69,1.44,smoke,x,UP,z,.71);
    if(floor<.4){
     a.pole(v(0,-RAIL-1.1),v(0,-RAIL+.28),1.86,1.72,0x507a7c,32,false,.48);
     a.pole(v(0,-RAIL+.28),v(0,-RAIL+.51),1.72,1.65,0x94b4aa,32,true,.72);
    }
    a.pole(v(0,-RAIL+.42),v(0,-2.47),1.28,.97,0xb5bdaf,32,false,.72);
    b.pole(v(0,-RAIL+.50),v(0,-RAIL+.596),1.348,1.32,0x9baca0,28,true,.74);
    a.pole(v(0,-2.57),v(0,-2.31),1,1.12,0x8d9f99,28,true,.7);
    for(let k of [-1,1]){
     const l=v(k*.85,-2.76,-.72),r=v(k*2.01,-1.89,-.72);
     const p=v(k*.85,-2.76,.72),q=v(k*2.01,-1.89,.72);
     if(k>0)a.quad(l,r,q,p,smoke);else a.quad(l,p,q,r,smoke);
     for(let t of [-1,1]){
      const A=v(0,-2.76,t*.72),B=v(k*.85,-2.76,t*.72),C=v(k*2.01,-1.89,t*.72),D=v(0,-1.89,t*.72);
      if(t*k>0)a.quad(A,B,C,D,0xb6bdaf,.66,.68,.82,.66);else a.quad(A,D,C,B,0xb6bdaf,.66,.66,.82,.68);
     }
    }
    box(0,-1.8,4.15,.24,1.61,0xc5c6b4,.78);
    for(let k of [-1,1]){
     box(1.24*k,-1.55,.77,.36,1.09,iron,.65);
     b.box(v(1.24*k,-1.66),.94,.058,1.237,0x274852,x,UP,z);
     b.box(v(1.24*k,-1.537),.914,.061,1.227,0x78939a,x,UP,z);
     b.box(v(1.841*k,-1.7),.18,.098,1.282,0x989b8f,x,UP,z);
     for(let m of [-1,1]){
      h.pole(v(1.579*k,-1.68,.392*m),v(1.579*k,-1.483,.392*m),.058,.058,0x8e9291,7);
      h.pole(v(1.594*k,-1.699,.392*m),v(1.594*k,-1.598,.392*m),.101,.101,0x8e8783,6);
     }
     if(j%3===0){
      b.box(v(2.075*k,-1.8),.027,.196,.775,0x183e58,x,UP,z);
      for(let n=-1;n<=1;n++)b.box(v(2.091*k,-1.8,.27*n),.026,.155,.148,0xffd879,x,UP,z);
     }
    }
   }
   ribbon(a,line,start,gap,3.23,-1.48,-.54,0x417583,0,10,.72);
   ribbon(a,line,start,gap,3.55,-1.51,-1.41,0x8fb3ae,0,10,.87);
   ribbon(a,line,start,gap,3.96,-.61,-.36,salt,0,10,.65);
   ribbon(a,line,start,gap,3.24,-.36,-.246,0x716d66,0,10);
   for(const dir of [-1,1]){
    ribbon(a,line,start,gap,.061,-.244,-.019,rail,.716*dir,14);
    ribbon(b,line,start,gap,.176,-.163,-.137,0x463b34,.716*dir,14);
    ribbon(a,line,start,gap,.121,-.061,.00,0xc8cece,.716*dir,14);
    ribbon(a,line,start,gap,.158,-.39,-.238,edge,1.91*dir,10);
    ribbon(a,line,start,gap,.064,-.91,-.83,blue,1.633*dir,9);
    // narrow utility cable and an occasional short guard around the refuge
    ribbon(b,line,start,gap,.041,-.738,-.70,0x163d50,1.661*dir,10);
    ribbon(b,line,start,gap,.079,-1.26,-1.21,0x8aadad,1.65*dir,10);
   }
   for(let i=0;i<11;i++) {
    const f=frame(start+i*gap/11);
    for(let dir of [-1,1]){
     b.box(f.v(dir*1.665,-1),.136,.85,.121,0x72a1a0,f.r,UP,f.f,.7);
     b.box(f.v(dir*1.72,-1),.058,.88,.221,0x5e9598,f.r,UP,f.f,.9);
     for(let level of [-1.324,-.993,-.665]){
      h.pole(f.v(dir*1.752,level),f.v(dir*1.793,level),.04,.037,0x96bab3,6,true,.75);
     }
     const top=f.v(dir*1.908,-.415),heel=f.v(dir*1.635,-.737);
     h.bar(heel,top,.073,.073,0x436d73);
     h.box(f.v(dir*1.817,-.495),.267,.072,.265,0x5b7979,f.r,UP,f.f);
     if(i%3===0){
      const v=f.v(dir*1.724,-1.079);
      h.box(v,.138,.21,.317,0x2a595d,f.r,UP,f.f,.91);
      h.box(f.v(dir*1.801,-1.079),.041,.114,.213,0xf9c57a,f.r,UP,f.f);
     }
    }
   }
   const N=35;
   for(let i=0;i<N;i++){
    const f=frame(start+(i+.5)*gap/N);
    b.box(f.v(0,-.21),2.31,.116,.235,sleepers[(random()*5)|0],f.r,UP,f.f,.71);
    for(const e of [-1,1]){
     h.box(f.v(e*.716,-.139),.33,.049,.172,0x332e30,f.r,UP,f.f);
     for(const k of [-1,1])h.box(f.v(e*.716+k*.119,-.101),.069,.051,.079,0x928578,f.r,UP,f.f);
    }
   }
   if(j%4===2&&line.stops.every(q=>Math.abs(line.delta(s,q.s))>31)){
    let f=frame(s);
    for(let x of [-1,1])b.box(f.v(x*1.57,-.01),.14,.51,.125,0xe2e2ca,f.r,UP,f.f);
    b.box(f.v(1.57,.26),.195,.32,.12,0x2a3745,f.r,UP,f.f);
    b.box(f.v(1.57,.31),.212,.12,.13,0xffbf46,f.r,UP,f.f);
   }
   // Telephone line beside the land sections. Keep the open sea crossing clear.
   if(poles(s)){
    const o=pos.v(2.33,-.38),hi=5.35+.53*random(),t=pos.v(2.33,5.65);
    a.pole(o,t,.118,.076,0x705751,7);
    // Keep thin telegraph poles attached to their bracket even at grazing
    // angles, instead of leaving single floating pixels over the horizon.
    coast.pole(o,t,.126,.082,0x827871,5);
    coast.box(v(2.33,5.2),1.44,.12,.163,0x677878,x,UP,z);
    coast.box(v(2.13,-.51),1.12,.24,1.12,smoke,x,UP,z);
    coast.bar(v(1.58,-1.31),v(2.4,-.578),.128,.191,blue);
    a.bar(v(1.56,-1.34),v(2.41,-.586),.153,.197,blue);
    box(2.13,-.51,1.12,.24,1.12,smoke);
    box(2.33,5.2,1.44,.09,.16,0x4f514f);
    const next=poles(s+gap)?frame(s+gap):null;
    if(next)stretch??=[];
    for(let off of [1.918,2.81]){
     b.pole(v(off,5.25),v(off,5.49),.076,.095,0xc4e0d6,7);
     if(next)stretch.push([v(off,5.46).toArray(),next.v(off,5.46).toArray()]);
    }
    if(!next&&stretch){
     wiring.push(stretch);
     stretch=null;
    }
   }
  }
  chunks.push([tile(a),tile(b),tile(h),tile(coast)]);
 }
 return {chunks,wiring};
}
export function buildBridge(scene,region,line,ground,ready){
 const fabric=coastalMaterial(),fine=standard(),twoside=standard({side:T.DoubleSide});
 const ink=ground.cableInk??=cableFinish(),shadow=telephoneDepth();
 const telephone=new T.Group();telephone.name='Bridge telephone';
 scene.add(telephone);
 const {chunks,wiring}=ready??bridgePlan(line,ground);
 for(const [a,b,h,coast] of chunks){
  region.add(mount(scene,a,fabric),1550,-1,true,{far:meshBuffer(coast),cpu:26,auto:128});
  region.add(mount(scene,b,fine),182,-1,false,{cpu:17,auto:102});
  region.add(mount(scene,h,twoside,false,true),44,-1,false,{cpu:6,auto:30});
 }
 for(const run of wiring){
  const stretch=cableBundle();
  for(const [a,b] of run)stretch.span(V(...a),V(...b),.35,.0125,'rail');
  stretch.draw(telephone,{region},ink);
 }
 for(const mesh of telephone.children){
   mesh.name='Bridge · telephone pair';
   mesh.castShadow=true;mesh.customDepthMaterial=shadow;
 }
}
