import * as T from 'three';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const col=x=>new T.Color(x);
export const mix=(a,b,t)=>a+(b-a)*t, sat=t=>Math.min(1,Math.max(0,t)), limit=(v,a,b)=>Math.max(a,Math.min(b,v)), mod=(x,r)=>((x%r)+r)%r;
export const ease=t=>(t=sat(t),t*t*(3-2*t)), ramp=(a,b,x)=>ease((x-a)/(b-a)), tau=Math.PI*2, rad=Math.PI/180;
import {patterns,rng} from './surfacePatterns.js';
export {rng};
export function patternTex(key){
 const [w,h,draw]=patterns[key];
 const img=window.__tidePrints?.[key];
 if(img)delete window.__tidePrints[key];
 return canvasTex(w,h,img?g=>g.putImageData(img,0,0):draw);
}
export function hash(i,j){
 let n=Math.imul(i,82471159)^Math.imul(j,19349663);
 n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;
}
export function noise(x,z) {
 let i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j);
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
export function fbm(x,z){
 return .53*noise(x,z)+.27*noise(x*1.65-z*1.3+21.5,x*1.3+z*1.65)+.14*noise(x*4.49,z*4.49)+.06*noise(x*9.26,z*9.26);
}
export function canvasTex(width,height,draw) {
 const c=document.createElement('canvas');c.width=width;c.height=height;draw(c.getContext('2d'),width,height);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const scratchColor=new T.Color(),normal=new T.Vector3(),de=new T.Vector3();
export const paint=(c,gain=1)=>col(c).multiplyScalar(gain);
const scratchU=V(),scratchN=V();
const corners=Array.from({length:8},()=>V());
let lastColor=-1;
const AX=V(1), AY=V(0,1), AZ=V(0,0,1);
export const UP=AY;
export function standard(options={}){return new T.MeshLambertMaterial({vertexColors:true,...options});}
export function layerTree(o,layer){o.traverse(x=>x.layers.set(layer));return o;}
// A static mesh writer. A region has one draw call per material. Coordinates use metres.
let marking=false;
export function markWood(status){marking=!!status}
export class Blocks{
 constructor(){this.chip=marking?[]:null;this.p=[];this.c=[];this.n=[];this.i=[];this.st=[]}
 add(p,n,c,ao=1){
  if(!c?.isColor){
   if(c!==lastColor){scratchColor.set(c);lastColor=c}
   c=scratchColor;
  }
  this.p.push(p.x,p.y,p.z);this.c.push(c.r*ao,c.g*ao,c.b*ao);this.n.push(n.x,n.y,n.z);
 }
 quad(a,b,c,d,color,shade=1,shB=shade,shC=shade,shD=shade){
  const k=this.p.length/3,n=normal.subVectors(b,a).cross(de.subVectors(d,a)).normalize();
  this.add(a,n,color,shade);this.add(b,n,color,shB);this.add(c,n,color,shC);this.add(d,n,color,shD);
  this.i.push(k,k+1,k+2,k,k+2,k+3);return this;
 }
 tri(a,b,c,color,q=1,r=q,s=q){
  const k=this.p.length/3,n=normal.subVectors(b,a).cross(de.subVectors(c,a)).normalize();
  this.add(a,n,color,q);this.add(b,n,color,r);this.add(c,n,color,s);this.i.push(k,k+1,k+2);return this;
 }
 box(o,w,h,d,c,X=AX,Y=AY,Z=AZ,ao=1){
  const first=this.p.length/3;
  let corner=0;
  const v=(x,y,z)=>corners[corner++].copy(o).addScaledVector(X,x*w*.5).addScaledVector(Y,y*h*.5).addScaledVector(Z,z*d*.5);
  const A=v(-1,-1,-1),B=v(1,-1,-1),C=v(1,-1,1),D=v(-1,-1,1),E=v(-1,1,-1),F=v(1,1,-1),G=v(1,1,1),H=v(-1,1,1);
  this.quad(A,B,C,D,c,ao*.85).quad(E,H,G,F,c);
  this.quad(D,C,G,H,c,ao,ao,1,1).quad(B,A,E,F,c,ao,ao,1,1);
  this.quad(A,D,H,E,c,ao,ao,1,1).quad(C,B,F,G,c,ao,ao,1,1);
  if(this.chip)this.wood(first,o,w,h,d,X,Y,Z);
  return this;
 }
 wood(first,o,w,h,d,X=AX,Y=AY,Z=AZ){
  if(!this.chip)return;
  // Local coordinates and a stable board ID. Long axis is in metres, width
  // is normalized so the natural seams of a hinoki plank cannot cross it.
  const index=w>=h&&w>=d?0:h>=d?1:2;
  const axes=[X,Y,Z],extent=[w,h,d];
  const U=axes[index],j=(index+1)%3,k=(index+2)%3,F=axes[j],G=axes[k];
  const key=((first*1697+13)%953)/952+.01;
  const a=scratchU,b=scratchN,lo=Math.max(extent[j],.00001),hi=Math.max(extent[k],.00001);
  let out=this.chip;
  for(let i=first;i<this.p.length/3;i++){
    a.fromArray(this.p,3*i).sub(o);b.fromArray(this.n,3*i);
    const f=a.dot(F)/lo,g=a.dot(G)/hi;
    let e=Math.abs(b.dot(U))>.93;
    out[4*i]=e?f:a.dot(U);
    out[4*i+1]=e?g:Math.abs(b.dot(F))>.64?g:f;
    out[4*i+2]=(e?-1:1)*key;
    out[4*i+3]=e?lo/hi:Math.abs(b.dot(F))>.64?hi:lo;
  }
 }
 bar(a,b,w,d,c,ref=AY){
  const z=b.clone().sub(a),len=z.length();if(len<1e-5)return this;z.multiplyScalar(1/len);
  const x=V().crossVectors(Math.abs(z.dot(ref))>.999?AZ:ref,z).normalize();
  return this.box(a.clone().lerp(b,.5),w,d,len,c,x,V().crossVectors(z,x),z);
 }
 pole(a,b,r,R,c,N=8,cap=true,ao=.92){
  const y=b.clone().sub(a); if(y.lengthSq()<1e-9)return this;
  y.normalize();const x=V().crossVectors(Math.abs(y.x)<.9?AX:AZ,y).normalize(),z=V().crossVectors(x,y);
  let p=a.clone().addScaledVector(x,r),q=b.clone().addScaledVector(x,R);
  for(let i=1;i<=N;i++){
   const d=i*tau/N,ax=x.clone().multiplyScalar(Math.cos(d)).addScaledVector(z,Math.sin(d));
   const l=a.clone().addScaledVector(ax,r),h=b.clone().addScaledVector(ax,R);
   if(R)this.quad(p,q,h,l,c,ao,1,1,ao);else this.tri(p,b,l,c,ao,1,ao);
   if(cap){if(R)this.tri(b,h,q,c);this.tri(a,p,l,c,ao);}
   p=l;q=h;
  }return this;
 }
}
export class Batch extends Blocks{
 geo(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  if(this.chip){
   const map=new Float32Array(this.p.length/3*4);
   this.chip.forEach((e,i)=>{map[i]=e});
   g.setAttribute('woodLine',new T.BufferAttribute(map,4));
   this.chip=null;
  }
  if(this.st.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.st,2));
  g.setIndex(this.i);g.computeBoundingSphere();return g;
 }
 send(parent,m=standard(),cast=true,receive=true){
  if(!this.i.length)return;
  const mesh=new T.Mesh(this.geo(),m);mesh.castShadow=cast;mesh.receiveShadow=receive;
  parent.add(mesh);mesh.updateMatrix();mesh.matrixAutoUpdate=false;return mesh;
 }
}
export class Region{
 constructor(scene){this.scene=scene;this.items=[]}
 add(obj,max=1e5,min=-1,reflect=true,profile=null){
  if(!obj)return;let b=new T.Box3().setFromObject(obj),p=b.getCenter(V()),r=p.distanceTo(b.max);
  if(!reflect)layerTree(obj,1);
  const low=obj.userData.lowIndex,item={obj,p,r,max,min,profile};
  if(profile){profile.box=b;profile.full=obj.geometry}
  if(low?.length&&obj.geometry.index&&low.length<obj.geometry.index.count){
    const near=obj.geometry,far=new T.BufferGeometry();
    for(const [k,v] of Object.entries(near.attributes))far.setAttribute(k,v);
    far.setIndex(ArrayBuffer.isView(low)?new T.BufferAttribute(low,1):low);
    if(!near.boundingSphere)near.computeBoundingSphere();
    far.boundingBox=near.boundingBox;far.boundingSphere=near.boundingSphere;
    item.tier={near,far,box:b,range:reflect?9:6.5};
  }
  delete obj.userData.lowIndex;
  this.items.push(item);return obj;
 }
 update(cam,state){
  const zoom=Math.max(1,63/cam.fov);
  for(const {obj,p,r,max,min,tier,profile} of this.items){
   const d=cam.position.distanceTo(p)-r;
   obj.visible=d<max&&(min<0||d>=min);
   if(profile&&obj.visible){
     const reach=state?.cpu?profile.cpu:state?.fast?profile.auto:Infinity;
     const limit=reach*zoom-(obj.geometry===profile.far||profile.hidden?1.2:0);
     const far=profile.box.distanceToPoint(cam.position)>limit;
     if(profile.far)obj.geometry=far?profile.far:profile.full;
     else{profile.hidden=far;obj.visible=!far}
   }
   if(tier&&obj.visible){
    const near=state?.cpu?-1:tier.range*zoom-(obj.geometry===tier.far?1:0);
    obj.geometry=state?.fast&&tier.box.distanceToPoint(cam.position)>near?tier.far:tier.near;
   }
  }
 }
}
export function label(parent,texture,pos,width,height,yaw,unlit=false){
 const m=new (unlit?T.MeshBasicMaterial:T.MeshLambertMaterial)({map:texture,alphaTest:.2,polygonOffset:true,polygonOffsetFactor:-1});
 const o=new T.Mesh(new T.PlaneGeometry(width,height),m);o.rotation.y=yaw;o.position.copy(pos);o.receiveShadow=true;parent.add(o);return o;
}
export const smooth=(stiff,dt)=>1-Math.exp(-stiff*dt);
export const distXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const white=col(0xffffff);
