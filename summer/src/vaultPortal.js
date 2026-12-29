import * as T from 'three';
import {V,col,Batch,standard,rng,tau} from './core.js';
import {coastTex} from './quarry.js';

const jade=0x205251,brass=0xdbad5d,slate=0x4b6161,limestone=0xc7bea1;
function trim(gate,dir){
 const b=new Batch(),r=rng(594+dir);
 const at=(d,y,z)=>V(gate+d*dir,y,1.35+z);
 const arch=(a,h,d)=>at(d,8.964+h*1.275*Math.cos(a),h*1.765*Math.sin(a));
 const band=(lo,hi,d,parts,ochre)=>{
   const pieces=[0x9e5138,0xaa5941,0xba6d4c,0x975946,0x94523f];
   for(let j=0;j<parts;j++){
     const a=((j+.012)/parts-.5)*Math.PI,q=((j+.988)/parts-.5)*Math.PI;
     const stone=ochre?pieces[Math.floor(r()*pieces.length)]:limestone;
     const face=d+.023*r();
     b.quad(arch(a,lo,face),arch(q,lo,face),arch(q,hi,face),arch(a,hi,face),stone,.71,.92,1.08,.87);
     b.quad(arch(a,lo,face),arch(q,lo,face),arch(q,lo,.389),arch(a,lo,.389),stone,.71,.84,.407,.41);
     b.quad(arch(a,lo,.401),arch(a,lo,face),arch(a,hi,face),arch(a,hi,.401),stone,.52,.98,.738,.414);
     b.quad(arch(a,hi,face),arch(q,hi,face),arch(q,hi,.38),arch(a,hi,.38),stone);
   }
 };
 band(3.247,3.406,.502,65,true);
 band(3.931,4.077,.546,73,true);
 band(4.077,4.133,.552,43,false);
 for(const s of [-1,1]){
   // Engaged pilasters protect the old brickwork on the approach. Three
   // thin capstones cast a step of cool shadow above the warm bulkhead.
   const z=5.72*s;
   for(let j=0;j<5;j++){
     const c=col(0x6c7d78).lerp(col(0xb7b59d),r()*.64);
     b.box(at(.524,6.804+j*.392,z),.278,.381,.523,c);
   }
   for(const [height,d,w,h,c]of [[6.36,.413,.76,.414,slate],[6.572,.371,.695,.084,limestone],[8.575,.361,.658,.116,slate],[8.674,.397,.763,.103,limestone],[8.798,.474,.87,.137,slate],[8.916,.525,.956,.086,limestone]])b.box(at(.513,height,z),d,h,w,c);
 }
 const count=b.p.length;
 // Enamel nameplate and cast sunburst wings. The central lettering stays
 // on the original nameplate so both approaches have the same inscription.
 for(const side of [-1,1]){
   const root=side*2.044,mid=13.637;
   const A=(w,h,d=.68)=>at(d,mid+h,root+w*side);
   for(let k=0;k<3;k++){
      const arrow=.61-.149*k,y=.102-k*.119;
      b.quad(A(-.21,y-.046),A(arrow-.113,y-.046),A(arrow,y+.033),A(-.21,y+.033),jade);
      b.quad(A(-.157,y-.024,.696),A(arrow-.139,y-.024,.696),A(arrow-.108,y+.003,.696),A(-.157,y+.003,.696),brass);
   }
   b.pole(A(0,0,.551),A(0,0,.726),.197,.197,brass,16);
   b.pole(A(0,0,.722),A(0,0,.751),.159,.159,jade,16);
   const rim=(a,h)=>A(h*Math.sin(a),h*Math.cos(a),.761);
   for(let j=0;j<8;j++){
      const a=j*tau/8;
      b.tri(rim(a-.453,.053),rim(a,j%2?.09:.149),rim(a+.453,.053),brass,.81,1.46,1.);
   }
   b.pole(A(0,0,.756),A(0,0,.79),.051,.042,brass,8);
   const pier=5.72*side;
   b.box(at(.675,7.521,pier),.038,.546,.337,jade);
   b.box(at(.695,7.511,pier),.018,.493,.291,0xb4965e);
   b.box(at(.706,7.518,pier),.01,.461,.257,0x264646);
   for(let j=0;j<2;j++){
     const h=7.494+.12*j;
     b.bar(at(.719,h-.027,pier-.094),at(.719,h+.031,pier),.018,.032,brass);
     b.bar(at(.719,h+.031,pier),at(.719,h-.027,pier+.094),.018,.032,brass);
   }
 }
 for(const [y,d,w,c]of [[14.099,.65,4.134,slate],[14.153,.719,4.211,0x8fa58d],[14.209,.668,4.023,jade],[13.184,.629,3.968,slate],[13.229,.699,3.853,brass]]){
   b.box(at(d-.117,y,0),.273,.061,w,c);
 }
 // Real UVs on all brick faces, including the reveals of each pilaster.
 for(let j=0;j<b.p.length;j+=3){
   if(j>=count)b.st.push(-20,0);
   else{
     const x=b.p[j]-gate,y=b.p[j+1],z=b.p[j+2];
     b.st.push((z+x*.71)*.526,(y+x*.79)*.548);
   }
 }
 return b;
}
export function cornices(scene){
 const mat=standard({side:T.DoubleSide,map:coastTex()[1]});
 mat.customProgramCacheKey=()=> 'portal trim';
 mat.onBeforeCompile=p=>{
   p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>',`
    if(vMapUv.x>-15.){
      float salt=texture2D(map,vMapUv).g;
      diffuseColor.rgb*=.54+1.21*salt;
    }`);
 };
 const portals=[trim(96,-1),trim(144,1)].map(b=>b.send(scene,mat,false,true));
 for(const o of portals)o.name='长夏隧道 · 拱门红砖与铜饰';
 return cam=>{
    portals[0].visible=cam.x<102&&cam.x>31&&Math.abs(cam.z)<42&&cam.y<39;
    portals[1].visible=cam.x>138&&cam.x<209&&Math.abs(cam.z)<42&&cam.y<39;
 };
}
