import * as T from 'three';
import {V,col,mix,sat,noise,ramp,mod,paint,Batch,UP,rng,tau,rad,standard,canvasTex,label} from './core.js';
import {printWorks} from './stationArt.js';
import {depot} from './depot.js';
import {RAIL} from './track.js';
const ivory=0xfff4da,shell=0xf0e5cd,cool=0xb6d5d2,teal=0x207f89,navy=0x193953,black=0x263a4a,red=0xf24128,wood=0x925539,pine=0x467754;
function palette(src,r){return src[Math.floor(src.length*r())]}
function frame(o,yaw=0){
 const f=V(Math.sin(yaw),0,Math.cos(yaw)),x=V(f.z,0,-f.x);
 const v=(u,y,w)=>o.clone().addScaledVector(x,u).addScaledVector(UP,y).addScaledVector(f,w);
 const box=(g,u,h,w,a,b,d,c,k=1)=>g.box(v(u,h,w),a,b,d,c,x,UP,f,k);
 return {o,yaw,f,x,v,box}
}
function turnScene(c,p,yaw,scene){
 const obj=new T.Group();scene.add(obj);obj.position.copy(p);obj.rotation.y=yaw;c.send(obj);return obj;
}
function markDecal(ctx,px,py,r){
 ctx.save();ctx.translate(px,py);ctx.scale(r,r);
 ctx.beginPath();ctx.arc(0,0,1,0,tau);ctx.fillStyle='#1c566d';ctx.fill();
 ctx.beginPath();ctx.arc(0,-.02,.5,0,tau);ctx.fillStyle='#ffc46b';ctx.fill();
 ctx.lineWidth=.116;ctx.strokeStyle='white';ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-.76,-.22);ctx.quadraticCurveTo(-.44,-.17,-.03,.32);ctx.quadraticCurveTo(.4,-.25,.75,-.31);ctx.stroke();
 ctx.restore();
}
function atlas(){
 const sign=canvasTex(1024,338,(c,w,h)=>{
  c.fillStyle='#edf4eb';c.fillRect(0,0,w,h);c.fillStyle='#164057';c.textAlign='center';
  c.font='bold 111px "Noto Serif SC",serif';c.fillText('蓝  岬',512,126);
  c.font='600 36px Georgia,serif';c.fillText('B L U E    C A P E',512,178);
  c.fillStyle='#116484';c.fillRect(0,200,w,49);
  c.fillStyle='#ed7437';c.fillRect(0,200,36,49);
  c.beginPath();c.moveTo(928,200);c.lineTo(976,200);c.lineTo(1008,224);c.lineTo(976,249);c.lineTo(928,249);c.lineTo(960,224);c.closePath();c.fillStyle='white';c.fill();
  c.fillStyle='#183645';c.font='bold 39px "Noto Sans SC",sans-serif';c.fillText('晴屿桥',135,309);c.fillText('风车湾',885,309);
  markDecal(c,108,100,56);c.fillStyle='#155b76';c.font='bold 36px Georgia';c.fillText('BT 02',908,105);
 });
 const clock=canvasTex(256,256,(c,w,h)=>{
  c.fillStyle='white';c.beginPath();c.arc(128,128,128,0,tau);c.fill();c.translate(128,128);
  c.fillStyle='#12374f';
  for(let i=0;i<60;i++){c.fillRect(-((i%5)?1.35:5),-114,(i%5)?2.7:10,i%5?7:20);c.rotate(tau/60)}
  c.font='bold 28px Georgia';c.textAlign='center';c.textBaseline='middle';
  for(let i of [12,3,6,9])c.fillText(i,76*Math.sin(i*Math.PI/6),-76*Math.cos(i*Math.PI/6));
  c.rotate(1.084);c.fillRect(-6,-66,12,86);c.rotate(.584);c.fillRect(-3,-88,6,106);c.rotate(2.32);
  c.fillStyle='#d63c21';c.fillRect(-1,-100,2,122);c.beginPath();c.arc(0,0,7,0,tau);c.fill();
 });
 const poster=canvasTex(416,644,(c,w,h)=>{
  const l=c.createLinearGradient(0,0,0,h);l.addColorStop(0,'#167ccc');l.addColorStop(.54,'#b5f5fa');l.addColorStop(.544,'#137aa9');l.addColorStop(1,'#04c9ce');
  c.fillStyle=l;c.fillRect(0,0,w,h);c.fillStyle='#fff3df';c.fillRect(0,h-84,w,84);c.fillStyle='#f8d272';c.beginPath();c.arc(312,247,66,0,tau);c.fill();
  c.fillStyle='white';c.textAlign='center';c.font='italic 48px Georgia';c.fillText('Beyond the Blue',208,95);
  c.fillStyle='#f44727';c.fillRect(91,365,253,60);c.fillStyle='ivory';c.fillRect(91,353,253,44);for(let j=0;j<7;j++){c.fillStyle='#13445a';c.fillRect(98+j*35,360,25,27)}
  c.fillStyle='#273d46';c.fillRect(0,427,416,18);c.fillRect(125,427,13,68);c.fillRect(282,427,13,68);
  c.font='bold 29px "Noto Serif SC",serif';c.fillText('向着更远的地方',208,617);
 });
 return {sign,clock,poster,...printWorks()}
}
export function buildTowns(scene,region,line,ground){
 const r=rng(85641),persistent=standard(),walls=standard({side:T.DoubleSide}),blink={value:0},night={value:0};
 const glass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 glass.onBeforeCompile=s=>{
  s.uniforms.dusk=night;
  s.vertexShader='varying vec3 townPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntownPos=position;');
  s.fragmentShader='varying vec3 townPos;uniform float dusk;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float warm=smoothstep(.082,.159,diffuseColor.b);
   vec3 eye=normalize(cameraPosition-townPos);
   float t=townPos.y+eye.y*3.43;
   float glow=.683+.198*cos(townPos.y*2.97)+.094*sin(.84*townPos.x+townPos.z*.52);
   float diagonal=abs(fract(.539*townPos.y+dot(townPos.xz,vec2(.26,-.227))+.7*eye.x)-.5);
   float streak=smoothstep(.39,.47,diagonal)*.022;
   vec3 pane=diffuseColor.rgb*(.922+.218*cos(2.17*t))+
     vec3(.64,.85,.94)*(streak+.119*pow(abs(eye.y),1.52));
   vec3 interior=vec3(1.26,.607,.188)*warm*glow+vec3(.028,.023,.055);
   diffuseColor.rgb=mix(pane,interior,dusk);`);
 };
 const reserved=[],hubs=[],windmills=[],wharf=[],flags=[];
 const reserve=(o,radius,shade=.55)=>{reserved.push([o.x,o.z,radius]);ground.shade(o.x,o.z,radius*1.1,shade)};
 const blocked=(x,z,r)=>reserved.some(([a,b,c])=>(a-x)*(a-x)+(b-z)*(b-z)<(c+r)*(c+r));
 function send(bl,max=1200){
  const group=new T.Group();scene.add(group);
  bl[0].send(group,walls);bl[1].send(group,glass,false,false);
  if(bl[2])bl[2].send(group,persistent);
  region.add(group,max);return group;
 }
 function windows(glaze,g,fr,x,h,z,w,H,paintColor=ivory){
  const {v,box}=fr,sign=Math.sign(z);
  box(g,x,h,z,w+.14,H+.14,.103,paintColor);
  box(glaze,x,h,z+.059*sign,w,H,.012,palette([0x23465b,0x2d6878,0x1a3653,0x416680,0x4c7895],r));
  box(g,x,h,z+.085*sign,.054,H,.068,paintColor);
  box(g,x,h-H*.514,z+.085*sign,w+.3,.092,.305,paintColor,.67);
 }
 function home(kit,x,z,yaw,w,d,h,base=0,scheme=0) {
  const [g,glaze,fine]=kit;
  const y=base||ground.height(x,z)-.12;
  const p=V(x,y,z);
  const {box,v,f,x:across}=frame(p,yaw);
  const chalk=palette([0xffefd9,0xfff9db,0xe0ebd5,0xf4dec1,0xe7e4d6,0xf6f4e6,0xf2c090,0xd3dfcf],r);
  const roof=scheme===1?red:scheme===2?0x2b787c:palette([0xba4734,0x437078,0x395269,0x30576d,0xc35c3b,0x684f41,0x226373],r);
  const trim=palette([0x406378,0x31555c,0xeedcaf,0x477475],r);
  const H=1.6+d*.06,basement=3;
  box(g,0,h*.5-basement*.5,0,w,h+basement,d,chalk,.61);
  box(g,0,-.8,0,w+.14,2.1,d+.16,0x84887d,.69);
  box(g,0,h-.11,0,w+.12,.26,d+.15,wood);
  box(g,0,h+.08,0,w+.76,.19,d+.78,0xffe3bf);
  for(let i of [-1,1]){
   let L=v(0,h+H,0),tip=v(0,h,i*(.5*d+.5));
   g.bar(L,tip,w+.94,.234,roof);

   for(let k of [-1,1]){
    const X=.497*w*k;
    g.tri(v(X,h-.02,-d*.5),v(X,h-.02,d*.5),v(X,h+H,0),chalk,.81,.81,.6);
    fine.bar(v(k*(w*.5+.456),h+H,0),v(k*(w*.5+.456),h,i*(d*.5+.5)),.18,.27,shell);
    fine.box(v(X,h+.64,0),.143,.5,.84,trim,across,UP,f);
   }
   const sideFrame=frame(p,yaw+Math.PI/2);
   for(let j=0;j<(h>5?2:1);j++){
    for(let q of [-1,1])windows(glaze,fine,sideFrame,q*d*.224,1.6+j*2.73,i*w*.5,d*.223,1.18,trim);
    let N=Math.max(2,Math.floor(w/2.58));
    for(let k=0;k<N;k++){
     let u=(k-(N-1)*.5)*w/(N+.24);
     if(k===0&&i===1&&j===0){
      box(g,u,1.32,d/2,1.35,2.5,.16,trim);box(glaze,u,1.71,d/2+.09,.92,1.18,.052,0x195372);
      box(fine,u,2.64,d/2+.34,1.81,.154,.82,roof);
      box(fine,u,.19,d/2+.27,1.72,.31,1.07,smokeColor);
     }else windows(glaze,fine,frame(p,yaw),u,1.64+j*2.75,i*d*.5,Math.min(w/(N+1)*.79,2.07),1.32,trim);
    }
   }
  }
  box(g,0,h+H,.0,w+1.21,.27,.43,paint(roof,1.22));
  if(r()<.59)box(g,w*.344,h+H-.42,1.1,.61,2.54,.7,0x875b49);
  if(h>5)box(g,0,3.13,0,w+.3,.2,d+.34,paint(roof,1.08));
  for(let i=0;i<Math.floor(w*.7);i++){
   let x=(r()-.5)*w;
   fine.bar(v(x,h+H+.124,0),v(x,h+.146,d*.5+.47),.052,.04,paint(roof,.68));
  }
  if(r()<.44){
   const x=-(w*.3);
   fine.bar(v(x,h+H,0),v(x,h+H+2,.0),.052,.055,black);
   for(let j=0;j<3;j++)fine.bar(v(x-.62,h+H+1.91-.185*j,0),v(x+.62,h+H+1.91-.185*j,0),.04,.039,cool);
  }
  reserve(p,.62*Math.max(w,d));return p;
 }
 const smokeColor=0x898f8b;
 // Cape tower. Recessed portholes, two rail galleries, a twelve-sided lantern room.
 const lighthouse=V(-161,15.25,55);
 let glow;
 function beacon(){
  let g=new Batch(),f=new Batch(),glassB=new Batch(),top=lighthouse;
  const O=y=>top.clone().addScaledVector(UP,y);
  const circle=(y,r,a)=>O(y).add(V(r*Math.cos(a),0,r*Math.sin(a)));
  const tower=(a,b,r,R,c,n=30,shade=.87)=>g.pole(O(a),O(b),r,R,c,n,true,shade);
  tower(-1,.53,4.72,4.66,0xa1a9a4);tower(.53,1.1,3.86,3.6,ivory);
  tower(1.1,5.9,3.48,3.06,0xfff6df);tower(5.9,10.38,3.06,2.7,red);
  tower(10.38,15.13,2.7,2.29,ivory);tower(15.13,17.24,2.29,2.12,red);
  tower(17.24,18.12,2.13,3,ivory);tower(18.12,18.44,3.2,3.2,navy);
  tower(18.44,19.09,1.87,1.86,ivory);tower(19.09,19.4,1.95,1.95,navy);
  for(let i=0;i<24;i++){
   let a=i*tau/24,b=(i+1)*tau/24;
   f.pole(circle(18.43,3,a),circle(19.68,3,a),.05,.05,black,6);
   for(let y of [19,19.67])f.pole(circle(y,3,a),circle(y,3,b),.046,.046,black,6,false);
   if(!(i%2)){
    f.pole(circle(19.2,1.79,a),circle(21.88,1.79,a),.062,.062,navy,6,false);
    if(i>6&&i<17)glassB.quad(circle(19.33,1.77,a),circle(21.83,1.77,a),circle(21.83,1.77,a+tau/12),circle(19.33,1.77,a+tau/12),0x245880);
    g.bar(circle(17.28,2.11,a),circle(18.23,2.91,a),.21,.205,ivory);
   }
  }
  tower(21.81,22.05,2.08,2.08,navy);tower(22.05,23.09,2.12,.62,red);
  tower(23.09,23.54,.51,.36,black,15);tower(23.54,25.43,.056,.035,black,8);
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    let a=i*tau/3+.1,y=3+j*2.87,A=circle(y,3.38-j*.239,a),B=circle(y,3.22-j*.239,a);
    f.pole(B,A,.47,.46,ivory,11);
    g.pole(A,circle(y,3.42-j*.239,a),.325,.31,navy,11);
  }
  const m=new T.MeshBasicMaterial({color:0xffffbb});
  glow=new T.Mesh(new T.SphereGeometry(.841,16,12),m);glow.position.copy(O(20.55));glow.scale.y=1.29;scene.add(glow);
  send([g,glassB,f]);reserve(top,6.9);
  const kit=[new Batch(),new Batch(),new Batch()];
  home(kit,-175,57,.42,9,7,4.1,0,1);home(kit,-180,68,1.24,7.51,5,3.78,0,2);send(kit);
  // a white fence tracing the contour
  let fence=new Batch(),last=null;
  for(let i=0;i<=25;i++){
    let theta=-1.91+i*.134;
    const x=top.x+Math.cos(theta)*10.6,z=top.z+Math.sin(theta)*10.6;
    let p=V(x,ground.height(x,z)-.08,z);
    fence.bar(p,p.clone().addScaledVector(UP,1.23),.157,.157,ivory);
    if(last)for(let h of [.54,1.055])fence.bar(last.clone().addScaledVector(UP,h),p.clone().addScaledVector(UP,h),.078,.094,ivory);
    last=p;
  }
  fence.send(scene,persistent);
 }
 beacon();
 function rotor(x,z,H,R,theta){
  const base=V(x,ground.height(x,z),z),g=new Batch(),head=base.clone().addScaledVector(UP,H);
  reserve(base,3.85);
  const f=V(Math.sin(theta),0,Math.cos(theta)),across=V(f.z,0,-f.x);
  const L=head.clone().addScaledVector(f,2.56);
  g.pole(base.clone().addScaledVector(UP,-.78),head,1.48,.773,0xf2f7f4,16);
  g.box(head,2.73,2.32,4.67,ivory,across,UP,f);
  g.box(head.clone().addScaledVector(UP,.764),2.79,.336,4.73,0x3795a3,across,UP,f);
  g.send(scene,walls);
  const blade=new Batch();
  for(let k=0;k<3;k++){
    const t=k*tau/3,along=V(Math.sin(t),Math.cos(t),0),side=V(Math.cos(t),-Math.sin(t),0);
    const args=[[.04,.4,.4,.0],[.17,.71,.54,.12],[.32,1.98,.44,.32],[.67,1.3,.17,.54],[.917,.73,.072,.84],[1,.08,0,1.1]];
    let prev;
    for(let i=0;i<args.length;i++){
      let [h,w,d,o]=args[i],A=along.clone().multiplyScalar(h*R).addScaledVector(side,w-o),B=along.clone().multiplyScalar(h*R).addScaledVector(side,-.78*w-o);
      A.z=d;B.z=-d+.16;
      if(prev)blade.quad(prev[0],A,B,prev[1],i>4?red:0xfdfbf3);
      prev=[A,B];
    }
  }
  blade.pole(V(0,0,-1),V(0,0,.87),1.26,.992,ivory,16);
  blade.pole(V(0,0,.87),V(0,0,1.85),1.02,.021,ivory,16);
  const wind=blade.send(scene,walls);wind.position.copy(L);wind.matrixAutoUpdate=true;wind.rotation.y=theta;
  windmills.push([wind,tau*r(),.37+r()*.36]);
 }
 for(const [x,z,h,a,angle] of [[897,-127,37,22,-1.98],[886,-218,46,27,-1.852],[855,-299,34,21,-1.84],[972,-200,38,23,-1.7],[638,398,29,16,-2.44],[781,354,32,20,-2.25]])if(ground.height(x,z)>4)rotor(x,z,h,a,angle);
 function village(x,z,W,D,count,theta){
   const kit=[new Batch(),new Batch(),new Batch()];
   for(let i=0;i<count;i++){
    let X=x+(r()-.5)*W,Z=z+(r()-.5)*D;
    let w=5.04+r()*5.4,d=4.55+r()*3.9;
    const h=ground.height(X,Z);if(h<3.1||ground.dist(X,Z)<11||blocked(X,Z,.52*Math.max(w,d)))continue;
    let relief=0;
    for(let a of [-1,1])for(let b of [-1,1])relief=Math.max(relief,Math.abs(ground.height(X+a*w/2,Z+b*d/2)-h));
    if(relief>2.16)continue;
    const height=r()<.34?3.61+r()*.53:5.78+r()*.75;
    const c=home(kit,X,Z,theta+(r()-.5)*.58,w,d,height);hubs.push(c);
   }
   send(kit,928);
 }
 reserve(line.frame(line.station).v(11),18);
 village(229,-469,144,79,106,-.36);
 village(287,-481,104,74,77,-.61);
 village(645,345,129,105,127,-2.49);
 village(579,386,68,61,32,-2.81);
 village(879,-223,72,100,24,-1.98);
 village(-60,512,66,37,22,1.84);
 // One small railway station, a narrow canopy following the curve.
 const shopLight=station(scene,region,line,ground,glass,reserve,home,send);
 return {blocked,reserved,hubs,windmills,lighthouse,wharf,flags,
  update(state){
   const t=state.time;
   for(let [blade,phase,spin] of windmills)blade.rotation.z=t*spin+phase;
   night.value=ramp(.79,.22,state.daylight);
   const heading=Math.atan2(state.camera.position.z-glow.position.z,state.camera.position.x-glow.position.x);
   const aligned=Math.max(0,Math.cos(.974+t*.524-heading));
   let gain=1.2+night.value*.8+(1.9+6*night.value)*Math.pow(aligned,116);
   shopLight.emissiveIntensity=.055+.50*night.value;
   glow.material.color.setRGB(gain,.763*gain,.33*gain);
  }
 }
}
function station(scene,region,line,ground,glass,reserve,home,send){
 const kit=[new Batch(),new Batch(),new Batch()],g=kit[0],f=kit[2],glaze=kit[1],p=line.station;
 let dispenser;
 const tex=atlas(),details=new T.Group();scene.add(details);
 depot(kit,tex,details,line,ground,reserve);
 for(let i=-11;i<=10;i++){
   const a=line.frame(p+i*3.61),b=line.frame(p+(i+1)*3.61),s=line.frame(p+(i+.5)*3.61),c=i%2?0xc7c4b0:0xddd9c7;
   const box=(u,v,w,x,y,z,t,ao=1)=>g.box(s.v(u,v,w),x,y,z,t,s.r,UP,s.f,ao);
   const L=(x,y,X,Y,k)=>g.quad(a.v(x,y),b.v(x,y),b.v(X,Y),a.v(X,Y),k,1,1,.96,.96);
   L(1.85,.875,7.88,.875,c);L(1.85,.875,1.85,-2.3,smoke(.83));L(7.88,.875,7.88,-2.3,smoke(.7));
   L(1.84,.88,2.19,.88,ivory);L(2.39,.884,2.74,.884,0xffb439);L(3.21,.884,3.27,.884,ivory);
   for(let j=0;j<5;j++){
    box(2.05,.894,j*.721-1.34,.185,.033,.36,0x515960);
    box(6.16,.878,j*.721-1.34,2.96,.015,.015,0x888d85);
    for(let k=0;k<4;k++)box(2.55,.897,j*.721-.99+k*.153,.24,.021,.077,0xfbbb4d);
   }
   if(i>=-4&&i<=3){
    for(let k of [-1,1]){
     box(4.657,1.308,k*.043,.06,.094,.045,0xa8c2b4);
     box(4.657,3.584,k*.043,.06,.094,.045,0xa8c2b4);
     box(6.45+k*.15,4.95,0,.113,.18,3.618,0x32585c);
    }
    box(4.737,.935,0,.57,.121,.618,0x4c5151);
    box(4.764,1.567,0,.286,.081,.239,0xdae5c3);
    box(4.765,2.682,0,.2,3.7,.18,teal,.69);box(4.765,1.15,0,.34,.69,.32,black);
    for(let k of [-1,1]){
     if(i!==0||k===1)g.bar(s.v(4.72,3.67),s.v(4.72+k*1.961,4.74),.122,.134,teal);
     g.bar(s.v(4.72,4.62),s.v(4.72+k*3.2,5.086),.165,.16,black);
     L(4.72,4.71,4.72+k*3.205,5.17,0x487a81);
    }
    L(1.515,5.23,1.515,4.9,ivory);L(1.50,5.25,1.50,5.13,teal);
    L(3.18,4.92,3.18,4.71,teal);box(3.55,4.65,0,.182,.129,1.62,0xfffff5);
   } else{
    box(7.66,1.45,0,.102,1.35,.113,ivory);
    L(7.7,2.05,7.7,1.96,ivory);
    L(7.7,1.57,7.7,1.5,ivory);
   }
   if([-9,5,10].includes(i)){
    box(3.56,3.19,.817,.103,4.85,.122,black);
    box(3.23,5.63,.817,1,.103,.141,black);box(2.92,5.51,.817,.571,.158,.353,shell);
   }
   if([2,-2,-3,8].includes(i)){
    for(let k of [-.8,.8])box(4.071,1.13,k,.506,.51,.115,black);
    for(let k=0;k<4;k++)box(3.864+.147*k,1.41,0,.135,.106,2.29,wood);
    for(let k=0;k<3;k++)box(4.35+.03*k,1.54+k*.171,0,.096,.154,2.29,wood);
    for(let k of [-.89,.89]){
     box(4.38,1.52,k,.1,.72,.097,black);
     for(let t=0;t<3;t++)g.pole(s.v(4.284+.03*t,1.54+t*.171,k),s.v(4.35+.03*t,1.54+t*.171,k),.026,.027,0xf1c977,7);
     g.bar(s.v(3.87,1.408,k),s.v(3.87,1.658,k),.065,.051,black);
     g.bar(s.v(3.87,1.658,k),s.v(4.354,1.72,k),.076,.059,black);
    }
   }
   if([-7,6].includes(i)){
    box(3.482,2.31,0,.142,1,2.981,navy);let yaw=Math.atan2(-s.r.x,-s.r.z);
    for(let k of [-1,1])box(3.52,1.5,k*1.18,.096,1.319,.073,navy);
    label(details,tex.sign,s.v(3.39,2.31),2.92,.954,yaw);
   }
   if(i===0){
    const yaw=Math.atan2(-s.r.x,-s.r.z);
    // Platform clock sits below the roof truss on its own bracket.
    g.pole(s.v(4.427,3.31),s.v(4.708,3.31),.416,.416,black,38);
    g.pole(s.v(4.412,3.31),s.v(4.449,3.31),.387,.39,0xa9966e,38);
    g.pole(s.v(4.404,3.31),s.v(4.425,3.31),.372,.372,navy,38);
    label(details,tex.clock,s.v(4.396,3.31),.718,.718,yaw);
    const S=1.081;
    box(5.113,1.98,S,1.05,2.067,1.426,0xc1c1b5);
    for(let k of [-1,1]){
      box(4.711,1.013,S+k*.552,.112,.242,.135,0x2e4044);
      box(4.706,2.09,S+k*.705,.24,1.879,.071,0xbebab0);
      box(5.081,2.261,S+k*.714,.891,1.302,.038,0x1d7086);
      box(5.081,2.841,S+k*.715,.9,.071,.046,0xf2b856);
      for(let j=0;j<5;j++)box(5.12,1.28+.039*j,S+k*.715,.682,.024,.047,0x67695f);
    }
    box(5.088,3.026,S,1.097,.057,1.397,shell);
    box(4.594,1.99,S,.095,1.961,1.368,0xf4eee2);
    dispenser=label(details,tex.front,s.v(4.541,2.108,S),1.324,1.812,yaw).material;
    dispenser.emissiveMap=tex.front;dispenser.emissive.setRGB(.86,.95,1.04);
    box(4.524,1.186,S,.087,.192,1.072,0x2c3d3e);
    box(4.487,1.15,S,.02,.084,1.043,0x112125);
    box(4.475,1.068,S,.122,.067,1.092,0x969899);
    box(4.517,1.53,S+.493,.094,.086,.076,0xfd9a42);
    for(let i=0;i<6;i++)box(4.534,1.003+i*.023,S,.056,.014,1.21,0x616d6d);
   }
   if(i===1||i===3){
    const yaw=Math.atan2(-s.r.x,-s.r.z);
    box(4.73,2.57,0,.23,1.81,1.226,navy);
    label(details,i===1?tex.print:tex.poster,s.v(4.597,2.57),1.09,1.71,yaw);
   }
 }
 function smoke(t){return paint(0x9faaa9,t)}
 send(kit,889);
 region.add(details,192,-1,false);
 return dispenser;
}
