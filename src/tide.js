import * as T from 'three';
import {V,UP,mix,sat,rng,tau,ramp,paint,col,Batch,standard,mod} from './core.js';
const sunWhite=0xfffeef,blue=0x135478,mahogany=0x914f34,yellow=0xffc13d,coral=0xf95834,teal=0x00a3ad;
// Local +Z towards the bow. All the sail panels are individually curved.
function dinghy(code){
 const hull=new Batch(),inks=[blue,coral,teal,0x2d6896,yellow],accent=inks[code%inks.length];
 const sections=[[-3.27,.71,.63],[-2.64,.85,.61],[-1.58,1.02,.59],[.11,.97,.61],[1.32,.823,.646],[2.3,.568,.711],[3.13,.211,.78],[3.59,.016,.823]];
 for(let side of [-1,1]){
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i];
   function point([z,x,h],coeff=1,delta=0){return V(side*x*coeff,h+delta,z)}
   for(let [w,y,W,Y,color] of [[1,0,.982,-.106,mahogany],[.982,-.106,.969,-.178,sunWhite],[.969,-.178,.961,-.311,accent],[.961,-.311,.9,-.62,sunWhite],[.9,-.62,.51,-1.08,0x113e56]]){
    hull.quad(point(a,w,y),point(b,w,y),point(b,W,Y),point(a,W,Y),color,1,1,.78,.78);
   }
   hull.quad(point(a),point(b),point(b,0,-.036),point(a,0,-.036),0xf4deba);
  }
  hull.quad(V(0,-.29,-3.27),V(side*.57,-.29,-3.27),V(side*.71,.63,-3.27),V(0,.63,-3.27),accent);
  hull.bar(V(0,7.16,.5),V(.951*side,.65,-.2),.015,.012,0x405b61);
 }
 hull.box(V(0,.816,-.32),1.42,.55,2.94,sunWhite);
 hull.box(V(0,1.106,-.16),1.219,.39,1.82,blue);
 hull.box(V(0,1.366,-.16),1.383,.15,2.1,sunWhite);
 hull.pole(V(0,.63,.51),V(0,8.61,.51),.067,.036,0xf8f9fa,8);
 hull.pole(V(0,1.675,.47),V(.38,1.73,-2.92),.053,.045,0xdce3e6,6);
 // A genoa set to one side of a narrow mainsail, rippled leech, broad seam stripes.
 for(let side of [-1,1]){
  const y=side===1?1.12:1.78,depth=side===1?2.71:3.41;
  const pt=(u,v)=>{
   let q=(1-v)*u;
   return V((side<0?.37:-.31)*q+Math.sin(u*Math.PI)*(1-v)*.611*side,y+v*(8.043-y-(side>0?.81:0))+.245*q,.5+side*(.075+q*depth+(side>0?1.-v:0)*.13));
  }
  for(let j=0;j<17;j++)for(let i=0;i<6;i++){
   let c=j===10||j===11?(side>0?0xfff8ed:accent):j===13?accent:0xfffdf1;
   const a=i/6,b=(i+1)/6,m=j/17,n=(j+1)/17;
   hull.quad(pt(a,m),pt(a,n),pt(b,n),pt(b,m),c,1.05,1.06,.98,.96)
  }
 }
 hull.tri(V(.016,8.63,.51),V(.014,8.31,.51),V(.24,8.45,-.47),coral);
 return hull.geo();
}
function jetty(g,start,dir,len,width=2.6){
 const axis=V().crossVectors(UP,dir);
 const v=(x,y,z)=>start.clone().addScaledVector(axis,x).addScaledVector(UP,y).addScaledVector(dir,z);
 let c=Math.round(len/.26);
 for(let i=0;i<c;i++)g.box(v(0,1.158,(i+.5)*len/c),width,.145,len/c-.016,i%3===0?0xc39468:0xb7845d,axis,UP,dir);
 for(let s of [-1,1]){
  g.box(v(width*s*.374,1,len*.5),.187,.282,len,mahogany,axis,UP,dir);
  for(let j=0;j<=len;j+=3.6){
   const x=width*.513*s;
   g.pole(v(x,-.56,j),v(x,1.66,j),.13,.124,0x7c573a,8);
   g.pole(v(x,1.48,j),v(x,1.56,j),.143,.145,0xbfa382,8);
  }
 }
}
function stairway(scene,towns,ground){
 let g=new Batch(),f=new Batch();
 const curve=new T.CatmullRomCurve3([[-155,52],[-147,51],[-144,54],[-139,57],[-135,55],[-133,50],[-129,48],[-122,49],[-117,46],[-112,47]].map(([x,z])=>V(x,0,z)));
 let step=Math.ceil(curve.getLength()/.428);
 const last=[null,null];
 for(let i=0;i<step;i++){
   const t=i/step,p=curve.getPointAt(t),q=curve.getPointAt((i+1)/step),dir=q.clone().sub(p).normalize();
   const x=V(dir.z,0,-dir.x),o=p.clone().lerp(q,.5);
   const h=ground.height(o.x,o.z);
   o.y=h+.092;
   const up=.88;
   g.box(o.clone().addScaledVector(UP,-.32),2.068,.74,.51,i%3===0?0xe5d2a9:0xecdcb2,x,UP,dir,.65);
   if(i%5===0){
    towns.reserved.push([o.x,o.z,1.42]);
    for(let k of [0,1]){
     let b=o.clone().addScaledVector(x,(k-.5)*2.21);
     b.y=ground.height(b.x,b.z);const top=b.clone().addScaledVector(UP,1.019);
     f.pole(b.clone().addScaledVector(UP,-.19),top,.062,.062,0xfff9d9,5);
     const hi=top.clone().addScaledVector(UP,-.15);
     if(last[k])f.bar(hi,last[k],.093,.094,0xfff3cb);
     last[k]=hi;
    }
   }
 }
 jetty(g,V(-113.7,0,47),V(1,0,0),21.6);
 jetty(g,V(522.3,0,399),V(-1,0,0),24.8,3.8);
 jetty(g,V(503.2,0,397.4),V(0,0,-1),14.8);
 g.send(scene,standard({side:T.DoubleSide}));
 f.send(scene,standard());
}
export function watercraft(scene,region,ground,towns){
 stairway(scene,towns,ground);
 const prototypes=[0,1,2,3,4].map(dinghy);
 const sails=standard({side:T.DoubleSide,emissive:0x101820});
 const fleet=[],r=rng(7283);
 function ship(x,z,a,size,X=0,Z=0,velocity=.02,scheme=0){
  let s=new T.Mesh(prototypes[scheme],sails);
  s.scale.setScalar(size);s.castShadow=true;s.receiveShadow=true;
  scene.add(s);
  fleet.push({s,x,z,size,X,Z,a,velocity,phase:tau*r()});
 }
 ship(-99,51.1,Math.PI/2,.35);
 ship(-101.4,43.6,-1.63,.41,0,0,0,1);
 ship(-72,134,.22,1.43,23,12,.033,0);
 ship(-249,224,4.09,1.7,24,22,.015,1);
 ship(-124,-22,4.227,1.41,59,29,.022,2);
 ship(-303,-22,.633,1.18,34,27,.017,3);
 ship(128,98,3.55,1.62,58,61,.018,0);
 ship(541,-289,-.23,1.67,52,43,.033,1);
 ship(948,-7,-.23,1.18,64,14,.018,3);
 ship(805,179,.87,1.57,24,33,.029,1);
 ship(509,404.7,.233,.958);ship(501.4,407,-.08,1.047,0,0,0,1);ship(512.13,393,3.5,.9,0,0,0,4);ship(498,387,Math.PI,.946,0,0,0,3);
 ship(429,495,3.95,1.71,57,20,.024,0);
 ship(486,449,2.27,1.31,32,18,.021,2);
 ship(236,390,2.73,1.8,94,30,.023,1);
 ship(11,368,1.33,1.52,31,19,.024,4);
 ship(-162,328,.43,1.22,53,35,.021,3);
 const buoys=new Batch();
 for(let [x,z] of [[-55,23],[-56,62],[-57,101],[-61,142],[462,448],[490,446],[515,442],[112,78],[148,78],[182,78]]){
  let p=y=>V(x,y,z);
  buoys.pole(p(-.32),p(.36),.67,.51,coral,9);
  buoys.pole(p(.36),p(.5),.51,.46,sunWhite,9);
  buoys.pole(p(.5),p(.69),.46,.16,coral,9);
  buoys.pole(p(.69),p(1.39),.051,.047,mahogany,6);
  buoys.pole(p(1.39),p(1.58),.111,.107,yellow,8);
 }
 buoys.send(scene,standard());
 return {
  update(s){
   const t=s.time;
   sails.emissive.setRGB(.012+.258*s.daylight,.012+.221*s.daylight,.027+.162*s.daylight);
   for(let item of fleet){
    const {s:craft,x,z,X,Z,velocity,a,phase,size}=item;
    let A=a+t*velocity;
    craft.position.set(x+X*Math.sin(A),size*.049*Math.sin(t*1.98+phase),z+Z*Math.cos(A));
    craft.visible=craft.position.distanceToSquared(s.camera.position)<1050**2;
    let yaw=X?Math.atan2(X*Math.cos(A),-Z*Math.sin(A)):a+Math.sin(t*.184+phase)*.077;
    craft.rotation.set(.029*Math.sin(1.67*t+phase),yaw,.093+.038*Math.sin(t*.95+phase),'YXZ');
   }
  },fleet
 }
}
