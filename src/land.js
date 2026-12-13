import * as T from 'three';
import {V,UP,col,mix,sat,limit,ramp,noise,fbm,rng,tau,rad,standard,paint,Batch} from './core.js';
import {SPAN,RAIL} from './track.js';
export const scale=2048/SPAN;
const N=2048,inv=1/scale,offset=N/2-.5;
const fx=i=>(i-offset)*inv, ix=x=>x*scale+offset;
const islands=[
 // x, z, lateral radius, longitudinal radius, angle, prominence, erosion
 [52,-38,17,39,-.05,11,.4],[67,-75,24,32,-.3,7,.3],
 [-184,63,80,38,-.4,14,.62],[-159,54,47,39,.2,15,.4],[-237,108,59,38,-.2,10,.7],[-279,107,27,16,0,6,.7],
 [-188,233,35,19,.7,7,.76],[-268,-115,110,46,.65,26,.65],[-195,-156,42,39,.1,10,.58],
 [-246,-178,54,47,.2,15,.96],[-305,417,72,31,.5,14,.89],[-223,520,95,43,.1,23,.82],
 // the southern station and its little seaside town
 [227,-455,127,68,-.26,12,.38],[114,-419,91,42,-.43,8,.56],[211,-513,98,77,-.49,18,.64],
 [318,-512,73,94,-.55,12,.42],[169,-580,170,64,.12,31,.61],[286,-423,74,31,-.26,7,.24],
 [413,-560,57,58,.13,15,.9],[506,-631,113,62,.0,27,.78],
 // wind power and reefs
 [900,-205,107,124,.12,24,.7],[850,-290,46,64,-.31,17,.5],[895,-101,55,83,.45,13,.5],
 [929,56,56,36,-.27,11,.6],[1016,204,42,120,-.66,26,.77],
 // north harbour
 [664,318,90,55,-.55,11,.32],[612,365,100,56,-.44,14,.58],[719,386,77,104,.8,29,.7],
 [776,324,49,86,.46,23,.65],[777,554,127,96,.3,39,.81],[476,564,119,44,-.10,12,.7],
 // meadows, west headland
 [93,568,170,84,.02,20,.48],[181,576,126,66,.27,20,.43],
 [22,520,96,59,.47,13,.32],[-80,471,101,68,.57,21,.72],
 [-152,446,48,70,.53,25,.88],[-121,603,143,108,.71,37,.7],
 [-2,254,50,71,.41,11,.34],[7,184,27,56,.3,8,.52],
 // the lagoon
 [369,34,119,204,-.31,34,.82],[325,-152,148,78,.39,31,.76],[412,-217,77,60,.2,16,.63],
 [474,85,78,87,.12,17,.75],[570,-40,49,43,.29,11,.51],[576,34,29,13,.87,4,.6],
 [202,221,48,51,.64,16,.61],[223,178,45,27,.11,8,.46],[280,260,29,22,.36,6,.42],
 [650,-252,41,37,.94,8,.35],
 [326,-316,29,18,-.32,6,.39],[137,-180,49,56,-.4,10,.59],
 [909,-551,123,57,.8,20,.8],[784,-616,56,45,.1,12,.7],
 // distant ranges and open sea stacks
 [-870,92,117,92,-.8,37,.89],[-527,590,65,26,.4,14,.97],
 [-290,828,202,120,.43,68,.93],[483,883,217,88,-.03,68,.99],[151,902,121,131,.35,53,.94],
 [-495,-709,211,168,.69,66,1],[-414,-572,131,93,.7,49,1],[25,-895,322,136,-.33,83,.83],
 [536,-882,210,103,.45,53,.9],[-746,-214,122,94,.61,35,.74]
];
export function makeGround(line){
 const h=new Float32Array(N*N).fill(-22),track=new Float32Array(N*N).fill(1000),par=new Uint8Array(N*N*4);
 let ao=new Float32Array(N*N).fill(1);
 const sample=(arr,x,z,outside=-21)=>{
  const p=ix(x),q=ix(z);if(p<0||q<0||p>=N-1||q>=N-1)return outside;
  const a=p|0,b=q|0,f=p-a,g=q-b,i=a+b*N;
  return mix(mix(arr[i],arr[i+1],f),mix(arr[i+N],arr[i+N+1],f),g);
 }
 function plot(x,z,rx,rz,fn){
  let x0=Math.max(0,Math.floor(ix(x-rx))),x1=Math.min(N-1,Math.ceil(ix(x+rx))),z0=Math.max(0,Math.floor(ix(z-rz))),z1=Math.min(N-1,Math.ceil(ix(z+rz)));
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)fn(j*N+i,fx(i)-x,fx(j)-z);
 }
 for(let i=0;i<N*N;i++){par[4*i+3]=255}
 for(let s=0;s<line.length;s+=2.2){
  const p=line.at(s);
  plot(p.x,p.z,47,47,(i,x,z)=>{
   let d2=x*x+z*z;if(d2<track[i])track[i]=d2;
  });
 }
 for(let i=0;i<h.length;i++)track[i]=track[i]===1000?100:Math.sqrt(track[i]);
 for(let [x,z,a,b,angle,power,erode] of islands){
  let k=Math.cos(angle),l=Math.sin(angle),f=Math.sqrt(a*b);
  const rx=1.54*Math.hypot(a*k,b*l)+9,rz=1.54*Math.hypot(a*l,b*k)+9;
  plot(x,z,rx,rz,(i,u,v)=>{
   let d=Math.sqrt(((u*k+v*l)/a)**2+((v*k-u*l)/b)**2);
   if(d>1.51)return;
   const X=x+u,Z=z+v;
   const soil=fbm(X*.048+81,Z*.048-152)-.5;
   let n=fbm(X*2.52/f,Z*2.52/f)-.48;
   let r=d+(.53*n+.185*soil)*erode*ramp(.045,.71,d);
   const amp=1.-r**1.56;
   let height=power*(amp+.19*erode*soil);
   if(height<0)height*=1.24;
   if(height>h[i])h[i]=height;
  })
 }
 // Long ribbons of submerged turquoise sand between the islands.
 for(let j=0;j<N;j++){
  let z=fx(j);
  for(let i=0;i<N;i++){
   const k=i+j*N,x=fx(i),d=track[k];
   if(h[k]<1){
    let a=fbm(x*.009,z*.009)*.67+noise(x*.021+192,z*.030)*.33;
    let bed=-1.2-17*Math.pow(sat(1.26*a-.2),1.19);
    if(z<140&&z>-252&&x>-130&&x<223)bed=mix(bed,-1.54-7.58*(a-.04),ramp(-130,-23,x)*ramp(216,30,x)*ramp(140,82,z)*ramp(-252,-60,z));
    if(d<22)bed=Math.max(bed,-4.07-a*2.95-d*.21);
    h[k]=Math.max(bed,h[k]);
   }
   if(d<56)h[k]=Math.min(h[k],RAIL-.74+Math.max(0,d-4.6)*.32);
  }
 }
 function flat(x,z,r,y,soft=4){
  plot(x,z,r+soft,r+soft,(i,u,v)=>{
   const d=u*u+v*v;
   if(d>(r+soft)**2)return;
   h[i]=mix(h[i],y,ramp(r+soft,r,Math.sqrt(d)));
  });return y;
 }
 // A wildflower ledge at the beginning of the crossing.
 plot(42,-61,20,58,(i,u,v)=>{
  const a=u+2.87+1.65*Math.sin(v*.096);
  const crown=10.45-.065*a*a+.39*(noise(u*.21,v*.29)-.5)-13*(v/56)**6;
  h[i]=Math.max(h[i],crown);
 });
 flat(-161,55,10,15.25,7);
 for(let k=-52;k<58;k+=3.6){
  let p=line.frame(line.station+k).v(7.6);
  flat(p.x,p.z,7,5.72,6);
 }
 function shade(x,z,r,amount){
  plot(x,z,r,r,(i,u,v)=>{
   const q=sat(1.-(u*u+v*v)/(r*r));ao[i]=Math.min(ao[i],1.-amount*q*q);
  });
 }
 function waterMap(){
  for(let i=0;i<h.length;i++){
   par[i*4]=Math.round(sat(.5+h[i]/40)*255);
  }
  for(let s=0;s<line.length;s+=.71){
   const p=line.at(s);
   // Two soft features: bridge skirting and its sunk midday cast shadow.
   plot(p.x-3.35,p.z-5.9,4.9,4.9,(i,u,v)=>{
    let q=4*i+1;par[q]=Math.max(par[q],Math.round(240*ramp(3.58,1.16,Math.sqrt(u*u+v*v))));
   });
   plot(p.x,p.z,4,4,(i,u,v)=>{
    let q=4*i+1;par[q]=Math.max(par[q],Math.round(66*ramp(4,0,Math.sqrt(u*u+v*v))));
   })
  }
  for(let i=0;i<line.count;i++){
   const p=line.at(line.pier(i));plot(p.x,p.z,5.5,5.5,(k,u,v)=>{
    par[k*4+2]=Math.round(255*ramp(5.05,1.75,Math.sqrt(u*u+v*v)));
   });
  }
  const tex=new T.DataTexture(par,N,N,T.RGBAFormat,T.UnsignedByteType);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
 }
 return {h,track,par,ao,finishCoast(){ao=this.ao=null},plot,waterMap,flat,shade,islands,height:(x,z)=>sample(h,x,z),dist:(x,z)=>sample(track,x,z,100),shadow:(x,z)=>ao?sample(ao,x,z,1):1};
}
export function drawCoast(scene,region,ground){
 let {h,ao,track}=ground;
 const mat=standard({side:T.DoubleSide});
 const data=new Uint8Array(256*256*4);
 for(let i=0;i<256*256;i++){
  let x=i%256,z=i>>8;
  data[i*4]=Math.floor(fbm(x*.069,z*.069)*255);data[i*4+1]=Math.floor(noise(x*.244,z*.244)*255);data[i*4+2]=Math.floor(noise(x,z)*255);data[i*4+3]=255;
 }
 const tex=new T.DataTexture(data,256,256);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 mat.onBeforeCompile=s=>{
  s.uniforms.soilTex={value:tex};
  s.vertexShader='varying vec3 terrainPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainPos=position;');
  s.fragmentShader='varying vec3 terrainPos;uniform sampler2D soilTex;\n'+s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
   if(terrainPos.y<-.13)discard;
   vec2 tc=terrainPos.xz+terrainPos.y*vec2(.52,.63);
   vec3 sand=texture2D(soilTex,tc*.019).rgb;
   vec3 grass=texture2D(soilTex,tc*.067).rgb;
   float wet=1.-smoothstep(.06,.66,terrainPos.y+.22*(sand.r-.5));
   float sunlight= .49*sand.r+.22*grass.g+.29*grass.b;
   diffuseColor.rgb*=(.74+.52*sunlight)*(1.-wet*.25);
   diffuseColor.rgb+=smoothstep(.62,.7,sand.g*.65+grass.b*.35)*vec3(.041,.039,.009);
  `);
 };
 const grit=col('#ffe5a8'),shale=col('#777c6d'),dark=col('#487c47'),grass=col('#9fc941'),bright=col('#d8dd59'),dim=col('#236252'),slope=col('#97a27b');
 function vert(i,j,g){
  const k=i+j*N,x=fx(i),z=fx(j),y=h[k];
  const n=V(h[k-1]-h[k+1],inv*2,h[k-N]-h[k+N]).normalize();
  const pattern=fbm(x*.034,z*.034+41.7);
  const coarse=noise(x*.009+33.45,z*.009);
  const c=dark.clone().lerp(grass,ramp(.26,.68,pattern*.82+coarse*.18)).lerp(bright,ramp(.6,.88,pattern)*.73);
  c.lerp(dim,ramp(17,42,y)*.86);
  c.lerp(shale.clone().lerp(slope,pattern),ramp(.89,.60,n.y)*.94);
  c.lerp(grit,ramp(3.66,.69,y+(pattern-.48)*3.29)*ramp(.47,.9,n.y));
  c.multiplyScalar((.95+.18*(noise(x*.26,z*.26)-.5))*ao[k]*(1.-.31*ramp(3.44,.22,track[k])));
  let m=g.p.length/3;
  g.add(V(x,y,z),n,c);return m;
 }
 const D=192;
 for(let v=2;v<N-4;v+=D)for(let u=2;u<N-4;u+=D){
  const g=new Batch(),ds=(v<352||u<450||v>1700)?4:2;
  const idx=new Int32Array((D+1)*(D+1)).fill(-1);
  function pick(i,j){
   let q=(i-u)+(j-v)*(D+1);
   if(idx[q]===-1)idx[q]=vert(i,j,g);
   return idx[q]
  }
  for(let j=v;j<Math.min(v+D,N-1-ds);j+=ds)for(let i=u;i<Math.min(u+D,N-1-ds);i+=ds){
   let a=i+j*N,b=a+ds*N;
   if(Math.max(h[a],h[a+ds],h[b],h[b+ds])<-.1)continue;
   let A=pick(i,j),B=pick(i+ds,j),C=pick(i,j+ds),E=pick(i+ds,j+ds);
   if((i+j)%(ds*2))g.i.push(A,C,E,A,E,B);else g.i.push(A,C,B,C,E,B);
  }
  if(g.i.length)g.send(scene,mat,false,true);
 }
 ao=null;ground.finishCoast();
}
// Distant islands, staggered by atmospheric depth. Slopes break into multiple ridgelines.
export function horizonHills(scene){
 let seed=rng(7650),c0=col('#538d9e'),c1=col('#2f7284'),c2=col('#265761');
 let geom=new Batch(),a=0;
 for(let j=0;j<18;j++){
  a=j/18*tau+seed()*.23;
  const R=1720+seed()*756,w=296+seed()*825,H=17+seed()*79;
  if(a>1.96&&a<3.69 || a<.31 || a>6.03)continue;
  const f=V(Math.cos(a),0,Math.sin(a)),xdir=V(-f.z,0,f.x);
  for(let l=0;l<4;l++){
   let start=geom.p.length/3;
   for(let i=0;i<=205;i++){
    let u=i/205,v=(u-.5)*2,x=v*w;
    let n=fbm(x*.009,j*22+l);
    let y=H*(1.-Math.abs(v)**1.7)*(.276+1.38*n**1.52)*[.42,.78,1,.64][l];
    let p=f.clone().multiplyScalar(R-l*99+(n-.5)*32).addScaledVector(xdir,x);
    let c=c1.clone().lerp(c2,l/3).multiplyScalar(.72+.61*n);
    let m=geom.p.length/3;
    geom.add(p.clone().setY(-1.65),UP,c0);
    geom.add(p.clone().setY(.48*y),UP,c1.clone().lerp(c0,n*.66));
    geom.add(p.setY(y),UP,c);
    if(i)for(let k=0;k<2;k++)geom.i.push(m+k-3,m+k-2,m+k,m+k,m+k-2,m+k+1);
   }
  }
 }
 geom.send(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false);
}

