import {V,rng,tau,col} from './core.js';
import {Craft,C} from './festivalCraft.js';
const {sin,cos,PI}=Math;

// Morning glories train themselves around thin bamboo hoops. Each little
// trumpet is a folded, five-lobed surface with a pale star in the throat.
export function morningGlories(parent,studio,walk){
 const random=rng(700311),pot=new Craft(),bloom=new Craft();
 const colors=[0x678afa,0xc05be0,0x819aff,0xf180a5,0x6192ec];
 function flower(a,o,r,color){
   const face=V(sin(a),.28+random()*.58,cos(a)).normalize();
   const left=V(cos(a),0,-sin(a)),up=V().crossVectors(face,left);
   const k=bloom.p.length/3,n=20;
   const blue=col(color),white=col(0xffffeb);
   const rings=[[0,.118],[.48,.18],[.78,.41],[1.,.838],[.978,1]];
   for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
     const t=tau*i/n,fold=.5+.5*cos(t*5.);
     const axis=left.clone().multiplyScalar(cos(t)).addScaledVector(up,sin(t));
     const [h,w]=rings[j];
     const p=o.clone().addScaledVector(axis,r*w*(.96+.085*fold)).addScaledVector(face,r*(h-.11*fold*w));
     const tint=white.clone().lerp(blue,[.06,.19,.61,1,.86][j]*(i%4===0?.58:1));
     const normal=face.clone().lerp(axis,-.84*(1.-w)).normalize();
     bloom.add(p,normal,tint,.76+.092*j);
     if(!j)continue;
     const l=k+j*n+i,q=k+j*n+(i+1)%n;
     bloom.i.push(l-n,l,q-n,q-n,l,q);
   }
   const p=o.clone().addScaledVector(face,r*.735);
   bloom.pole(o,p,.002,.003,C.gold,5);
 }
 function leaves(o,a,r){
   const dir=V(sin(a),.18+.36*random(),cos(a)),slant=V(cos(a),.18,-sin(a));
   const m=o.clone().addScaledVector(dir,r*.56),e=o.clone().addScaledVector(dir,r).add(V(0,-.065,0));
   const green=[0x458753,0x477d3e,0x66a94c,0x579267][random()*4|0];
   for(const side of [-1,1]){
     const p=o.clone().addScaledVector(slant,.278*r*side).add(V(0,.011,0));
     const q=m.clone().addScaledVector(slant,.391*r*side).add(V(0,-.019,0));
     bloom.tri(o,m,p,green,.5,.88,.79);bloom.tri(m,q,p,green,.88,1.25,.79);
     bloom.tri(m,e,q,green,.89,1.18,1.06);
   }
 }
 function plant(x,z,size,mode){
   walk.block(x,z,.438,.442);
   const blue=mode%2?0x35566b:0x873f32;
   pot.turn(x,0,z,[[0,.131],[.019,.15],[.249,.192],[.263,.208],[.307,.207],[.319,.187],[.299,.171],[.283,0,0x443327]],blue,18);
   for(const h of [.265,.308])pot.hoop(x,h,z,.204,.006,0xf3d28c,20,4);
   for(let j=0;j<3;j++){
     const a=tau*j/3;
     pot.rod(x+.104*sin(a),.275,z+.104*cos(a),x+.161*sin(a),size+.074,z+.161*cos(a),.007,C.bamboo,5);
   }
   for(let i=1;i<=2;i++)pot.hoop(x,.28+(size-.28)*i*.5,z,.11+i*.024,.006,C.bamboo,14,4);
   for(let j=0;j<2;j++){
     const phase=j*PI+mode*.62,curve=[];
     for(let k=0;k<=26;k++){
       const u=k/26,a=u*tau*1.52+phase,h=.286+(size-.24)*u,r=.13+.04*u+.031*sin(3*a);
       const p=V(x+r*sin(a),h,z+r*cos(a));curve.push(p);
       if(k%2===0)leaves(p,a+.34*cos(k),.096+.07*random());
       if(k%7===4)flower(a,p,.061+.034*random(),colors[(mode+j*2)%5]);
     }
     bloom.wire(curve,.004,0x689448,4);
   }
 }
 for(const s of [-1,1]){
    plant(s*3.577,-.204,.937,s===1?0:3);
    plant(s*3.414,5.958,.693,s===1?1:2);
    plant(s*3.527,12.273,.812,s===1?3:4);
    plant(s*3.527,18.161,.924,s===1?2:1);
 }
 studio.send(parent,{solid:pot},1,true,'朝顔 · ');
 const flowers=bloom.send(parent,studio.materials.vine,false,true);
 flowers.layers.set(1);flowers.name='朝顔 · 蔓と花';
}
