import * as T from 'three'
import {Batch, V,UP,paint,tau} from './core.js'
const blue=0x24677a,navy=0x224559,gold=0xe8b05f,cream=0xfbf1c8,oak=0xb97748,iron=0x374d56
export function stationClock(k,x,y,z){
 const {main,fine,sign,anim,root,mat}=k
 // Twin faces with independent minute hand and seconds sweep.
 main.box(V(x,y+.543,z),.049,.546,.065,iron)
 main.pole(V(x,y,z-.112),V(x,y,z+.112),.307,.307,navy,40)
 for(let side of [-1,1]){
  let p=h=>V(x,y,z+side*h)
  fine.pole(p(.107),p(.124),.298,.289,gold,36)
  fine.pole(p(.123),p(.132),.276,.281,iron,36)
  sign('clock',x,y,z+side*.134,.555,.555,side===1?'z':'Z')
  for(let j=0;j<3;j++){
   const b=new Batch()
   b.box(V(0,[.059,.083,.071][j],0),[.019,.012,.005][j],[.142,.199,.268][j],.004,j===2?0xd64e27:0x173043)
   if(!j)b.pole(V(0,0,-.006),V(0,0,.006),.016,.016,0xbd8135,14)
   const hand=b.send(root,mat.hands,false,false)
   hand.matrixAutoUpdate=true
   hand.position.copy(p(.138+.006*j));hand.layers.set(1)
   anim.push(s=>{
    const e=s.time+10*3600+11*60+36
    hand.rotation.z=-side*e*tau/[43200,3600,60][j]
    hand.visible=k.near.visible
   })
  }
 }
}
export function hangingLights(k,z,x,h){
 const {main,fine,light}=k
 const p=y=>V(x,h+y,z)
 fine.pole(p(.012),p(-.24),.011,.011,iron,6)
 main.pole(p(-.225),p(-.282),.067,.081,blue,12)
 main.pole(p(-.273),p(-.398),.076,.263,blue,20)
 fine.pole(p(-.392),p(-.41),.259,.268,cream,24)
 light.pole(p(-.411),p(-.523),.088,.067,0xffedbb,16)
 light.pole(p(-.521),p(-.55),.067,.03,0xfff3ce,16)
 fine.pole(p(-.549),p(-.576),.024,.017,gold,12)
}
export function streetLamp(k,z,x=5.33){
 const {main,fine,light,block}=k
 const p=(y,d=0)=>V(x+d,y,z)
 block(x,z,.37,.37)
 main.box(p(.14),.373,.279,.373,0x9b9e90)
 main.pole(p(.244),p(.383),.154,.132,navy,12)
 main.pole(p(.382),p(3.875),.087,.044,blue,12)
 for(let [y,r,c] of [[.52,.095,cream],[.62,.092,cream],[1.1,.087,cream],[3.194,.081,gold],[3.68,.069,gold],[3.89,.085,navy]])fine.pole(p(y),p(y+.053),r,r,c,11)
 let prev=p(3.81)
 for(let i=1;i<=13;i++){
  let a=tau*.5*i/13
  const b=p(3.81+.402*Math.sin(a),-.397+.397*Math.cos(a))
  main.pole(prev,b,.039,.039,blue,8,false);prev=b
 }
 fine.bar(p(3.49),p(4.148,-.546),.025,.029,navy)
 const r=t=>p(t,-.794)
 main.pole(r(3.86),r(3.74),.072,.113,blue,12)
 main.pole(r(3.742),r(3.568),.11,.353,navy,20)
 fine.pole(r(3.57),r(3.552),.351,.348,gold,20)
 light.pole(r(3.553),r(3.378),.224,.165,0xffdda4,18)
 light.pole(r(3.379),r(3.33),.165,.062,0xffebbc,18)
 for(let j=0;j<4;j++){
  const q=j*tau/4
  fine.bar(r(3.569).add(V(.251*Math.cos(q),0,.251*Math.sin(q))),r(3.33).add(V(.069*Math.cos(q),0,.069*Math.sin(q))),.014,.013,blue)
 }
 fine.pole(r(3.341),r(3.309),.089,.077,navy,12)
}
export function bunting(k,x,h,z,w,count){
 const {main,cloth}=k
 const palette=[0xf46c53,0xffdf72,0x32b2ae,0xf8f2d1,0x5491c4,0xed866b]
 const p=t=>V(x,h-.302*Math.sin(Math.PI*t),z+w*(t-.5))
 for(let i=0;i<count;i++){
  main.bar(p(i/count),p((i+1)/count),.009,.009,0xc7b491)
  const a=p((i+.096)/count),b=p((i+.86)/count),mid=p((i+.477)/count)
  const c=mid.clone().add(V(.016,.0,0)),d=mid.clone().add(V(.083,-Math.min(.403,w/count*1.04),.036))
  cloth.tri(a,c,d,palette[i%palette.length],.97,.82,.98)
  cloth.st.push(0,0,0,0,.82,1)
  cloth.tri(c,b,d,palette[i%palette.length],.79,.92,.98)
  cloth.st.push(0,0,0,0,.82,1)
 }
}
function slat(out,o,w,h,d,tint,X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)){
 const first=out.p.length/3,fillet=Math.min(.012,w*.19,h*.19);
 const to=(x,y,z)=>o.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z);
 const section=(z,e)=>{
   let ring=[];
   for(let k=0;k<4;k++){
    const x0=(k===0||k===3?1:-1)*(.5*w-fillet);
    const y0=(k<2?1:-1)*(.5*h-fillet);
    for(let i=0;i<=3;i++){
     const a=(k+i/3)*Math.PI/2;
     ring.push(to(x0+Math.cos(a)*(fillet-e),y0+Math.sin(a)*(fillet-e),z));
    }
   }
   return ring;
 };
 const a=section(-d*.5+fillet,0),b=section(d*.5-fillet,0),c=section(-d*.5,.57*fillet),e=section(d*.5,.57*fillet);
 const l=to(0,0,-d/2),r=to(0,0,d/2);
 for(let j=0;j<16;j++){
    let i=(j+1)%16;
    let sheen=1.+(j%4!==3?.149:0);
    out.quad(a[j],a[i],b[i],b[j],tint,sheen);
    out.quad(a[j],c[j],c[i],a[i],tint,.861);
    out.quad(e[j],b[j],b[i],e[i],tint,.866);
    out.tri(l,c[i],c[j],tint,.731);
    out.tri(r,e[j],e[i],tint,.762);
 }
 if(out.chip)out.wood(first,o,w,h,d,X,Y,Z);
}
export function bench(k,x,z,length=2.5){
 const {main,fine,block}=k
 const seat=k.id?0x5ea0a0:0xba7247,frame=k.id?navy:0x2b655f
 block(x,z,.825,length+.04)
 for(let j=0;j<5;j++){
  const tint=paint(seat,.856+.148*Math.cos(j*2.11))
  slat(main,V(x-.245+.116*j,.435,z),.105,.05,length,tint)
  for(let side of [-1,1])fine.pole(V(x-.245+.116*j,.461,z+side*(length/2-.186)),V(x-.245+.116*j,.465,z+side*(length/2-.186)),.008,.008,gold,8)
 }
 const X=V(.987,-.159,0),Y=V(.159,.987,0),Z=V(0,0,1)
 for(let j=0;j<4;j++){
  const xx=x+.223+.0171*j,yy=.621+.107*j
  slat(main,V(xx,yy,z),.056,.097,length,paint(seat,1.043-.051*j),X,Y,Z)
  for(let s of [-1,1])fine.pole(V(xx-.024,yy,z+s*(length/2-.185)),V(xx-.033,yy,z+s*(length/2-.185)),.009,.009,0xeac576,7)
 }
 for(let s of [-1,1]){
  const end=z+s*(length/2-.184),q=(dx,y)=>V(x+dx,y,end)
  main.bar(q(.201,.03),q(.321,.998),.067,.066,frame)
  main.bar(q(-.238,.031),q(-.177,.391),.068,.067,frame)
  main.box(q(0,.381),.585,.059,.071,frame)
  for(let a of [-.237,.202]){
   fine.box(q(a,.028),.14,.044,.105,navy)
   for(let t of [-.052,.052])fine.pole(q(a+t,.047),q(a+t,.058),.012,.012,iron,6)
  }
  fine.bar(q(.174,.158),q(-.209,.234),.034,.034,frame)
  const pts=[q(.27,.661),q(-.164,.661),q(-.187,.652),q(-.211,.632),q(-.22,.607),q(-.22,.455)]
  for(let u=0;u<pts.length-1;u++)fine.pole(pts[u],pts[u+1],.022,.022,frame,8)
  slat(fine,q(-.013,.682),.078,.033,.313,oak,V(0,0,-1),V(0,1,0),V(1,0,0))
 }
}
export function flowerPot(k,x,y,z,r=.24,hang=0,tint=0xd6784f){
 const {fine,leaves,rnd}=k
 const p=(h,dx=0,dz=0)=>V(x+r*dx,y+r*h,z+r*dz)
 if(!hang)k.block(x,z,2*r,2*r)
 fine.pole(p(.01),p(1.185),.633*r,.947*r,tint,14)
 fine.pole(p(1.04),p(1.267),1.009*r,1.005*r,paint(tint,1.069),14)
 fine.pole(p(1.239),p(1.268),.893*r,.898*r,0x503726,14)
 fine.pole(p(.689),p(.792),.826*r,.858*r,cream,14)
 fine.pole(p(.897),p(.933),.881*r,.895*r,cream,14)
 if(hang){
  for(let k=0;k<3;k++)fine.pole(p(.91,.894*Math.cos(tau*k/3),.894*Math.sin(tau*k/3)),V(x,hang,z),.006,.006,0xe3b26b,5)
 }else{
  fine.pole(p(.01),p(.127),.837*r,.914*r,paint(tint,.91),14)
 }
 const palette=[0xff6464,0xf999a7,0xffdf6d,0xfff3d4,0xe378a4,0x9578d3,0x92b7ed]
 const q1=(rnd()*7)|0
 for(let i=0;i<14;i++){
  const a=i*2.39996,at=j=>V(Math.sin(j),0,Math.cos(j))
  let start=p(1.237,.61*Math.sin(a),.61*Math.cos(a))
  let end=i<10?p(1.95+.81*rnd(),(.15+rnd())*Math.sin(a),(.15+rnd())*Math.cos(a)):p(hang?.349+rnd():1.196+rnd(),1.251*Math.sin(a),1.251*Math.cos(a))
  leaves.bar(start,end,.012,.011,0x528740)
  for(let j=0;j<4;j++){
   const n=a+j*2.02
   let stem=start.clone().lerp(end,.17+j*.189),v=at(n).multiplyScalar((.555+.421*rnd())*r),perp=at(n+Math.PI*.5).multiplyScalar(.249*r)
   let arrow=stem.clone().add(v);arrow.y+=(rnd()-.42)*r
   let center=stem.clone().lerp(arrow,.462);center.y+=.139*r
   let L=center.clone().sub(perp),R=center.clone().add(perp)
   L.y-=.083*r;R.y-=.107*r
   const c=[0x61a95b,0x558b47,0x8db94c,0x83b54c,0x428254][(rnd()*5)|0]
   leaves.tri(stem,L,arrow,c,.51,.83,1.03);leaves.tri(stem,arrow,R,c,.66,1.064,.93)
  }
  if(i>=10)continue
  const blossom=i%4?palette[q1]:palette[(q1+2)%7]
  const normal=V(Math.sin(a),.364+rnd(),Math.cos(a)).normalize(),U=at(a+Math.PI/2),W=V().crossVectors(normal,U).normalize()
  const R=r*(.162+.158*rnd())
  for(let j=0;j<5;j++){
   const b=j*tau/5
   let q=t=>end.clone().addScaledVector(U,R*Math.cos(t)).addScaledVector(W,R*Math.sin(t)).addScaledVector(normal,r*.047)
   const L=q(b-.628),R1=q(b+.628),H=q(b)
   H.addScaledVector(U,.29*R*Math.cos(b)).addScaledVector(W,.29*R*Math.sin(b))
   leaves.quad(end,L,H,R1,blossom,.74,.89,1.19,1.03)
  }
  leaves.pole(end,end.clone().addScaledVector(normal,R*.208),R*.348,R*.332,0xffc432,6)
 }
}
export function postbox(k,x,z){
 const {main,fine,block,sign}=k
 const red=0xd44732,white=0xffe6c1,p=y=>V(x,y,z)
 block(x,z,.565,.565)
 main.pole(p(.005),p(.129),.277,.267,0x888a80,20)
 main.pole(p(.127),p(.346),.138,.119,0x652e28,16)
 main.pole(p(.331),p(.414),.12,.213,red,24)
 main.pole(p(.413),p(1.326),.229,.229,red,24)
 for(let y of [.418,.524,1.253,1.344])fine.pole(p(y),p(y+.017),.237,.237,0xb93627,24)
 main.pole(p(1.326),p(1.403),.232,.276,red,24)
 main.pole(p(1.403),p(1.473),.279,.222,red,24)
 main.pole(p(1.473),p(1.519),.222,.054,red,24)
 fine.pole(p(1.52),p(1.558),.054,.053,0xb83b28,12)
 fine.box(V(x-.226,1.146,z),.051,.157,.354,0xa82b21)
 fine.box(V(x-.255,1.145,z),.02,.089,.309,0x202831)
 fine.box(V(x-.268,1.215,z),.081,.026,.344,white)
 fine.box(V(x-.222,.786,z),.037,.358,.304,0xcc402b)
 sign('post',x-.242,.804,z,.279,.207)
 fine.pole(V(x-.244,.652,z+.102),V(x-.261,.652,z+.102),.02,.017,gold,10)
}
