// Geometry batching for the Blue Cape motor train. Distances in metres.
import * as THREE from 'three';
const palette=new Map();
function color(c){
 if(Array.isArray(c))return c;
 if(!palette.has(c))palette.set(c,new THREE.Color(c).toArray());
 return palette.get(c)
}
export const shade=(c,w)=>color(c).map(k=>w*k)
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const basis={x:[0,0,-1,0,1,0],X:[0,0,1,0,1,0],z:[1,0,0,0,1,0],Z:[-1,0,0,0,1,0],y:[1,0,0,0,0,-1],Y:[1,0,0,0,0,1]}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit=(a)=>{let k=1/(Math.hypot(...a)||1);return a.map(v=>v*k)}
const offset=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
function plane(axis){
 const a=typeof axis=='string'?basis[axis]:axis;
 const u=a.slice(0,3),v=a.slice(3,6);
 return [u,v,cross(u,v)]
}
function circle(w,h,r,n){
 if(!r)return [[w/2,h/2],[-w/2,h/2],[-w/2,-h/2],[w/2,-h/2]];
 const p=[],rw=Math.max(0,w/2-r),rh=Math.max(0,h/2-r);
 for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
  const a=(i+j/n)*Math.PI*.5;
  p.push([(i==0||i==3?rw:-rw)+r*Math.cos(a),(i<2?rh:-rh)+r*Math.sin(a)])
 }
 return p
}
export class Batch{
 constructor(){this.pos=[];this.nor=[];this.col=[];this.uv=[];this.idx=[];}
 vert(p,n,c,uv){
  this.pos.push(...p);this.nor.push(...n);this.col.push(...color(c));this.uv.push(...(uv||[0,0]))
 }
 quad(a,b,c,d,col,nd,tex){
  const i=this.pos.length/3,n=nd||unit(cross(sub(b,a),sub(d,a)));
  this.vert(a,n,col,tex?.[0]);this.vert(b,n,col,tex?.[1]);this.vert(c,n,col,tex?.[2]);this.vert(d,n,col,tex?.[3]);
  this.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 box(c,x,y,z,w,h,d,occ=.83){
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,a=z-d*.5;
  const lt=[l,t,f],rt=[r,t,f],lb=[l,b,f],rb=[r,b,f],LT=[l,t,a],RT=[r,t,a],LB=[l,b,a],RB=[r,b,a];
  this.quad(lb,rb,rt,lt,c,Z);
  this.quad(RB,LB,LT,RT,c,[0,0,-1]);
  this.quad(rb,RB,RT,rt,c,X);
  this.quad(LB,lb,lt,LT,c,[-1,0,0]);
  this.quad(lt,rt,RT,LT,shade(c,1.07),Y);
  this.quad(LB,RB,rb,lb,shade(c,occ),[0,-1,0])
 }
 rod(c,A,B,r,n=8,r2=r,closed=true){
  const ax=unit(sub(B,A)),side=unit(cross(ax,Math.abs(ax[1])>.8?Z:Y)),up=cross(ax,side);
  const grad=(r-r2)/(Math.hypot(...sub(B,A))||1);
  const start=this.pos.length/3;
  for(let k=0;k<n;k++){
   const t=2*Math.PI*k/n,v=offset(side.map(j=>j*Math.cos(t)),up,Math.sin(t)),N=unit(offset(v,ax,grad));
   this.vert(offset(A,v,r),N,c);this.vert(offset(B,v,r2),N,c)
   const i=start+k*2,j=start+2*((k+1)%n);
   this.idx.push(i,j,j+1,i,j+1,i+1)
  }
  if(!closed)return;
  const end=this.pos.length/3;
  for(let k=0;k<n;k++){
   this.vert(this.pos.slice(3*(start+2*k),3*(start+2*k)+3),ax.map(j=>-j),shade(c,.95));
   this.vert(this.pos.slice(3*(start+2*k)+3,3*(start+2*k)+6),ax,c);
   if(k>=2)this.idx.push(end,end+2*k,end+2*k-2,end+1,end+2*k-1,end+2*k+1)
  }
 }
 pipe(c,path,r,n=7){
  let last;
  for(let k=0;k<path.length;k++){
   const dir=unit(sub(path[Math.min(path.length-1,k+1)],path[Math.max(0,k-1)])),v=unit(cross(dir,last||((Math.abs(dir[1])>.85)?X:Y))),u=cross(v,dir);
   last=u;
   const s=this.pos.length/3;
   for(let j=0;j<n;j++){
    const t=j*2*Math.PI/n,normal=offset(u.map(a=>a*Math.cos(t)),v,Math.sin(t))
    this.vert(offset(path[k],normal,r),normal,c)
    if(k>0){const l=s+j,m=s+(j+1)%n;this.idx.push(l-n,m-n,m,l-n,m,l)}
   }
  }
 }
 // axis lower case = positive, uppercase = negative, or two basis vectors.
 panel(c,ax,P,w,h,r=0,n=4,tex=[0,0,1,1]){
  const [u,v,N]=plane(ax),i=this.pos.length/3;
  let k=0;
  for(const [x,y] of circle(w,h,r,n)){
   const pos=offset(offset(P,u,x),v,y)
   this.vert(pos,N,c,[tex[0]+(x/w+.5)*(tex[2]-tex[0]),tex[1]+(y/h+.5)*(tex[3]-tex[1])]);
   if(k>=2)this.idx.push(i,i+k-1,i+k);
   k++
  }
 }
 // Loft around a rounded window. The first loop is the outer perimeter.
 trim(c,ax,P,w,h,r,width,depth=.0,n=4,insideR=null){
  const [u,v,N]=plane(ax),O=circle(w,h,r,n),I=circle(w-2*width,h-2*width,insideR??(r?Math.max(.001,r-width):0),n);
  const start=this.pos.length/3,inner=offset(P,N,depth),absW=Math.sqrt(width*width+depth*depth);
  if(absW<1.e-7)return
  for(let k=0;k<O.length;k++){
   const x=O[k][0],y=O[k][1],xx=I[k][0],yy=I[k][1];
   const edge=unit(offset(u.map(j=>j*(x-xx)),v,y-yy))
   const norm=width?offset(N.map(j=>j*width/absW),edge,depth/absW):N;
   this.vert(offset(offset(P,u,x),v,y),norm,c)
   this.vert(offset(offset(inner,u,xx),v,yy),norm,c)
   const i=start+k*2,j=start+2*((k+1)%O.length)
   this.idx.push(i,j,j+1,i,j+1,i+1)
  }
 }
 // Window reveal, flat-sided inset.
 reveal(c,ax,P,w,h,r,depth,n=4){
  const [u,v,N]=plane(ax),O=circle(w,h,r,n),inner=offset(P,N,-depth);
  const a=O.map(([x,y])=>offset(offset(P,u,x),v,y));
  const b=O.map(([x,y])=>offset(offset(inner,u,x),v,y));
  for(let j=0;j<O.length;j++){let k=(j+1)%O.length;this.quad(a[j],a[k],b[k],b[j],c)}
 }
 wall(c,ax,P,w,h,r,W,H,n=4){
  // Surround a rounded aperture with an opaque panel of rectangular boundaries.
  const [u,v,N]=plane(ax),O=circle(w,h,r,n);
  const start=this.pos.length/3
  for(let k=0;k<O.length;k++){
   const [x,y]=O[k],i=start+2*k,j=start+2*((k+1)%O.length);
   this.vert(offset(offset(P,u,Math.sign(x)*W*.5),v,Math.sign(y)*H*.5),N,c)
   this.vert(offset(offset(P,u,x),v,y),N,shade(c,.953))
   this.idx.push(i,j,j+1,i,j+1,i+1)
  }
 }
 // A rolled edge, used for wooden fixtures, upholstery and rounded signage.
 soft(c,ax,P,w,h,d,r,b,n=3){
  const [u,v,N]=plane(ax)
  const rings=[[-d,0,0,.68],[-b,0,0,.875],[-b*.293,b*.293,.707,1.07],[0,b,1,1]]
  const count=4*(n+1)
  for(let j=0;j<rings.length;j++){
   const [z,dr,slope,tint]=rings[j],start=this.pos.length/3
   const pts=circle(w-dr*2,h-dr*2,Math.max(.0001,r-dr),n)
   for(let k=0;k<count;k++){
    const [x,y]=pts[k],ang=Math.PI*.5*(Math.floor(k/(n+1))+k%(n+1)/n)
    const radial=offset(u.map(i=>i*Math.cos(ang)),v,Math.sin(ang))
    const normal=offset(radial.map(i=>i*Math.sqrt(1-slope*slope)),N,slope)
    this.vert(offset(offset(offset(P,u,x),v,y),N,z),normal,shade(c,tint))
    const p=k+start,q=start+(k+1)%count
    if(j>0)this.idx.push(p-count,q-count,q,p-count,q,p)
    if(!j&&k>1)this.idx.push(start,p,p-1)
    if(j===3&&k>1)this.idx.push(start,p-1,p)
   }
  }
 }
 mesh(m,shadow=false){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nor,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.idx)
  g.computeBoundingSphere()
  const obj=new THREE.Mesh(g,m)
  obj.castShadow=shadow; obj.receiveShadow=true;
  return obj
 }
}

