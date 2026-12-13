import * as T from 'three';
import {V,col,paint,Batch,UP,standard,rng,tau,label,canvasTex} from './core.js';
const wood=0xb27441,beam=0x723f2f,linen=0xffedc4,white=0xfff7e4,trim=0x29757c,sea=0x266576,teal=0x10555a,steel=0x193b49,rust=0xb05537,glass=0x355d63;
export function depot(kit,tex,details,line,ground,reserve){
 const [walls,panes,g]=kit,p=line.station,o=line.frame(p),O=o.v(11.26,.878,0);
 const X=o.f,F=o.r.clone().negate(),yaw=Math.atan2(F.x,F.z),r=rng(18446);
 const v=(x=0,y=0,z=0)=>O.clone().addScaledVector(X,x).addScaledVector(UP,y).addScaledVector(F,z);
 const box=(x,y,z,w,h,d,c,k=1,b=g)=>b.box(v(x,y,z),w,h,d,c,X,UP,F,k);
 const plane=(map,x,y,z,w,h)=>label(details,map,v(x,y,z),w,h,yaw);
 const W=11.12,D=3.32,H=4.3,arch=2.302;
 const breeze=0x75aea5,iron=0x4a6661;
 // A timber station with a deep overhanging roof, a tiled plinth and clapboard walls.
 box(0,.064,0,W*2,2*H-.08,D*2,0xefe4c7,.68,walls);
 box(0,-.49,.07,W*2+.43,1.03,D*2+.43,0x969381,.93,walls);
 for(let side of [1,-1]){
  const sd=side*D;
  for(let i=0;i<24;i++){
   const y=i*.178+.111;
   box(0,y,sd+side*.021,2*W,.169,.067,i<5?breeze:linen,.68+.08*r());
  }
  box(0,.873,side*3.419,2*W,.097,.151,sea);
  box(0,.213,side*3.397,2*W,.34,.163,0x597b77);
  box(0,H,sd,2*W+.25,.25,.24,beam);
  for(let x=-5;x<=5;x++){
   let a=side*(x*2.2);
   box(a,2.138,side*3.41,.105,4.26,.144,0x51877d);
   box(a,3.864,side*3.39,.13,.29,.226,trim);
  }
  for(let x=-8;x<=8;x++)g.bar(v(x*1.32,H+.065,side*3.31),v(x*1.32,H-.15,side*4.21),.13,.161,wood);
  const u=v(-W-.76,H-.016,side*4.1),q=v(W+.76,H-.016,side*4.1);
  walls.quad(u,q,v(W+.76,H+arch),v(-W-.76,H+arch),trim);
  box(0,H-.044,side*4.12,W*2+1.61,.21,.23,white);
  box(0,H+.07,side*4.16,W*2+1.57,.062,.26,teal);
  for(let j=-23;j<24;j++)g.bar(v(j*.51,H+arch+.026),v(j*.51,H+.01,side*4.122),.045,.057,teal);
  let a=side*W;
  walls.tri(v(a,H-.18,-D),v(a,H-.18,D),v(a,H+arch+.017),linen);
  for(let k of [1,-1])g.bar(v(side*(W+.782),H+arch+.09),v(side*(W+.782),H-.067,k*4.18),.176,.211,linen);
  box(a,4.89,0,.245,.95,1.3,trim);
  for(let j=0;j<5;j++)box(a+side*.153,4.54+j*.167,0,.075,.064,1.13,steel);
 }
 box(0,H+arch+.07,0,2*W+1.91,.212,.34,teal);
 // Window glazing shares the day-night lighting rig. Real mullions and shaded lintels silhouette the rooms.
 function bay(x,y,z,w,h,count,door=false){
  box(x,y,z,w+.15,h+.21,.183,steel);
  box(x,y,z+.057,w+.067,h+.13,.162,white);
  box(x,y,z+.147,w,h,.06,teal);
  for(let j=0;j<count;j++){
   let a=x+(j-(count-1)*.5)*(w/count),ww=w/count-.071;
   const C=[0x437488,0x316878,0x427782,0x395a78][j%4];
   box(a,y,z+.182,ww,h-.084,.027,C,1,panes);
   box(a,y+.286*h,z+.222,ww,.042,.053,0x6e948f);
   box(a,y-.263*h,z+.222,ww,.044,.053,0x7b9691);
   // A transparent highlight in the upper panes.
   box(a,y+.375*h,z+.207,ww,h*.16,.011,0x6796a7,.77,panes);
   if(!door){
    const height=.37+.31*r();
    box(a,y+h*.49-.5*height,z+.239,ww-.02,height,.024,0xefd69e,.86);
    for(let m=0;m<4;m++)box(a,y+h*.482-m*.102,z+.257,ww-.035,.012,.024,0x846b4b,.61);
    box(a,y+h*.49-height,z+.257,ww,.046,.057,0xb19366);
   }else{
    box(a,y-h*.355,z+.262,ww,.512,.084,0x476f6e);
    box(a,y-h*.355,z+.304,ww-.19,.406,.043,0x326063);
    box(a+(j?-.432:.432),y-.012,z+.261,.059,.373,.1,0xe5a54b);
   }
  }
  box(x,y+h*.5+.12,z+.031,w+.39,.136,.437,sea);
  box(x,y-h*.5-.128,z+.19,w+.264,.127,.428,teal);
  box(x,y-h*.5-.042,z+.251,w+.305,.075,.45,linen);
 }
 bay(-8.4,1.392,D+.13,3.45,2.76,2,true);
 bay(-4.465,1.666,D+.13,3.12,1.46,3);
 bay(-.54,1.636,D+.13,3.61,1.62,4);
 bay(3.9,1.66,D+.13,4.01,1.57,4);
 bay(8.45,1.41,D+.13,2.91,2.71,2,true);
 box(-4.47,.985,D+.53,3.73,.132,.9,wood);box(-4.47,.85,D+.35,3.67,.153,.061,beam);
 for(let k of [-1,1])g.bar(v(-4.47+k*1.17,.511,D+.29),v(-4.47+k*1.17,.93,D+.83),.096,.09,iron);
 const board=(x,y,z,w,h,map,c)=>{
  box(x,y,z,w+.119,h+.1,.102,c);plane(map,x,y,z+.058,w,h);
 };
 board(-4.465,2.901,3.59,2.53,.56,tex.enamel,wood);
 board(.41,3.264,3.7,5.83,.909,tex.header,beam);
 for(let x of [-1.7,2.47])g.bar(v(x,3.7,3.69),v(x,4.11,3.62),.05,.052,iron);
 board(6.63,1.804,3.755,1.121,1.573,tex.timetable,wood);
 board(8.46,3.237,3.658,3.19,1.054,tex.sign,teal);
 // Transom line, low painted skirting and patterned platform.
 for(let i=0;i<13;i++){
  g.bar(v(-10.96+i*1.695,.12,D+.783),v(-10.96+i*1.695,.12,D+1.08),.171,.1,iron);
 }
 box(0,-.095,3.66,23.19,.192,2.119,0xbab4a0);
 const touch=new Batch(),flowers=new Batch();
 const pet=(q,x,d,leaf,hue)=>{
  const p=q.clone().addScaledVector(x,d);
  const side=V().crossVectors(UP,x).normalize().multiplyScalar(leaf?d*.34:d*.6);
  const m=q.clone().lerp(p,.64).addScaledVector(UP,d*(leaf?.274:.18));
  flowers.quad(q,m.clone().add(side),p,m.clone().sub(side),hue,.56,.96,1.19,1.035)
 };
 function hydrangea(x,z,L,red=false){
  const h=.445;
  for(let a of [-.31,.31])box(x+L*a,.093,z,.19,.18,.32,0x64484a);
  box(x,.303,z,L,.398,.475,rust,.85);
  box(x,.5,z,L+.027,.126,.514,0xd7865c);
  box(x,.526,z,L-.07,.115,.425,0x3c3a23);
  box(x,.306,z+.236,L-.041,.071,.041,linen);
  for(let n=0;n<Math.floor(11*L);n++){
   const u=x+(r()-.5)*L*.96,q=v(u,h+.08,z+(r()-.5)*.35),d=.113+.154*r();
   for(let k=0;k<7;k++){
    let a=k*2.4+n*.5;
    pet(q,V(Math.sin(a),.223+r()*1.34,Math.cos(a)).normalize(),d,true,[0x526a21,0x8caf3d,0x49883a,0x28612b][(n+k)%4]);
   }
   if(n%2)continue;
   const b=q.clone().addScaledVector(UP,.155+.24*r());
   flowers.pole(q,b,.012,.008,0x577838,4);
   const shades=red?[0xff6c5b,0xffc5a1,0xef4859,0xff918b]:[0x4a6de3,0x96b3ff,0xcecff8,0x89bddd];
   for(let i=0;i<10;i++){
    let a=i*2.44,radius=.097*Math.sqrt(i/10),origin=b.clone().add(V(radius*Math.cos(a),.039*r()-.029*i*.1,radius*Math.sin(a)));
    const c=shades[(r()*4)|0];
    for(let j=0;j<4;j++){
     let k=1.57*j+.86*i;
     pet(origin,V(Math.sin(k),.18+r()*.66,Math.cos(k)),.052,false,c)
    }
    flowers.tri(origin.clone().add(V(-.017,.016,-.013)),origin.clone().add(V(.014,.015,-.015)),origin.clone().add(V(0,.019,.015)),linen)
   }
  }
 }
 hydrangea(-.34,4.216,3.87);
 hydrangea(4.16,4.236,2.54,true);
 hydrangea(-6.343,4.343,1.218,true);
 hydrangea(10.48,4.236,1.31);
 // Drainpipe, hooks, conduit, sockets and compact porcelain pendants.
 for(let x of [-10.82,-2.62,6.21,10.87]){
  g.pole(v(x,.119,3.6),v(x,4.12,3.6),.048,.048,0x526d66,7);
  for(let h of [.43,1.91,3.7])g.pole(v(x,h,3.6),v(x,h+.07,3.6),.063,.063,0x2c3943,7);
  if(x<-6||x>9){
   box(x,2.723,3.683,.44,.712,.226,0x99a29b);
   for(let i=0;i<4;i++)box(x,2.583-.043*i,3.797,.306,.021,.032,iron);
  }
 }
 for(let x of [-8.5,-4.7,4.44,8.27]){
  g.pole(v(x,3.554,4.057),v(x,4.27,4.057),.024,.024,steel,6);
  g.pole(v(x,3.446,4.057),v(x,3.596,4.057),.26,.078,teal,14);
  panes.pole(v(x,3.37,4.057),v(x,3.456,4.057),.126,.193,0xf7df9d,12);
 }
 // Lateral wall vents and small sash windows.
 for(let side of [-1,1]){
  for(let dz of [-1.56,1.14]){
   box(side*(W+.065),1.676,dz,.155,1.741,1.917,teal);
   for(let x of [-1,1])box(side*(W+.156),1.674,dz+x*.433,.064,1.579,.773,0x395773,1,panes);
   box(side*(W+.177),.822,dz,.426,.158,2.18,white);
  }
 }
 const extra=flowers.send(details,standard({side:T.DoubleSide}),true,true);
 reserve(O,13.12);
}

