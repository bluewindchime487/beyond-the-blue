import * as T from 'three';
import {V,mix,ramp,mod,tau,limit} from './core.js';
const N=28,size=78,seg=size*.04;
const sin=Math.sin,cos=Math.cos;
// Parallel sections in the moving vertebral frame. Rotations are evaluated
// from the same wave for the petal surface, starlight and the wake.
export function spineUniforms(){
 const marks=()=>({value:Array.from({length:N+1},()=>V())});
 return {axes:marks(),upAxis:marks(),outAxis:marks(),hinge:{value:new T.Vector2()},rollCycle:{value:0}};
}
export const bends=`
uniform vec3 axes[29],upAxis[29],outAxis[29];
uniform vec2 hinge;
uniform float rollCycle;
void spine(inout vec3 p,inout vec3 n){
 float span=abs(p.z);
 if(coat.y==1.&&span>.075){
   float dir=sign(p.z);
   float lever=clamp((span-.072)*3.382,0.,1.);
   float bank=(dir>0.?hinge.x:hinge.y)*smoothstep(.01,.71,lever);
   mat2 fan=turn(bank*dir);
   p.yz=vec2(-.026,.072*dir)+fan*(p.yz-vec2(-.026,.072*dir));
   n.yz=fan*n.yz;
   float sweep=.163*sin(.663*clock+dir*.75+lever*1.05);
   mat2 scull=turn(sweep*dir*lever);
   p.xz=vec2(.197,.072*dir)+scull*(p.xz-vec2(.197,.072*dir));
   n.xz=scull*n.xz;
 }
 if(coat.y==5.){
  float tip=.246*cos(.948*clock-5.14);
  mat2 flick=turn(tip*smoothstep(.36,.50,-p.x));
  p.xy=vec2(-.389,0.)+flick*(p.xy+vec2(.389,0.));
  n.xy=flick*n.xy;
  p.y+=.0097*sin(clock*1.28+9.*span)*span*5.1;
 }
 float w=clamp(p.x*25.+15.,.0,27.9998);
 int lo=int(w);float k=fract(w);
 vec3 c1=axes[lo],c2=axes[lo+1];
 vec3 up=normalize(mix(upAxis[lo],upAxis[lo+1],k));
 vec3 right=normalize(mix(outAxis[lo],outAxis[lo+1],k));
 vec3 forward=cross(up,right);
 p=mix(c1,c2,k)+up*p.y+right*p.z;
 n=normalize(mat3(forward,up,right)*n);
}
`;
export const fanManta=/*glsl*/`
void silk(inout vec3 p,inout vec3 n){
 float a=abs(p.z)*1.8182,period=clock*1.53-2.31*a+1.8*p.x;
 float stroke=sin(period),turning=cos(period);
 float offset=a*a*.228*stroke;
 float slope=.4145*a*(2.*stroke-2.31*a*turning)*sign(p.z);
 n=normalize(vec3(n.x-.41*a*a*turning*n.y,n.y,n.z-slope*n.y));
 p.y+=offset;
 p.z*=1.-.158*a*stroke*stroke;
 // The tail moves several beats behind the shoulders.
 if(coat.y==4.){
   float tail=smoothstep(.18,.78,-p.x);
   p.z+=.104*tail*sin(.973*clock+6.3*p.x);
   p.y+=.068*tail*sin(1.48*clock+5.9*p.x);
 }
}`;
function smoother(k){return k*k*k*(k*(6*k-15)+10)}
// A full turn flows from the head to the flukes. Zero velocity and acceleration
// at the endpoints avoid any discontinuity on repeated circuits.
function roll(ph){
 const k=mod(ph,31.4);
 return tau*smoother(limit((k-4.23)/11.2,0,1));
}
export function choreograph(){
 const orbit=new T.CatmullRomCurve3([[-9,37,65],[22,41,64],[56,51,79],[74,49,111],[56,31,158],[17,30,175],[-32,43,171],[-73,50,143],[-83,37,107],[-62,31,78],[-35,33,69]].map(p=>V(...p)),true,'catmullrom',.48);
 orbit.arcLengthDivisions=2048;orbit.updateArcLengths();
 const L=orbit.getLength();
 const C=V(),p=V(),before=V(),after=V(),go=V(),step=V(),dir=V(),D=[];
 const at=(d,out)=>orbit.getPointAt(mod(d,L)/L,out);
 const spin=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ');
 const fin=new T.Quaternion(),section=new T.Quaternion(),vertical=V(0,1,0);
 const current=(d,offset)=>at(d+offset+4.2,after).sub(at(d+offset-4.2,before)).normalize();
 const localAngle=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
 for(let i=0;i<N+1;i++)D.push(V());
 let stay=0;
 return (s,w,f)=>{
   const t=s.time,seq=s.whaleStory??s.skyT;
   const st=s.recital??0;
   if(Number.isFinite(seq))stay=seq;
   const flightTime=s.whaleTime??t;
   const distance=flightTime*5.6+.83*sin(flightTime*.47)+2.71*sin(flightTime*.19);
   at(distance,C);go.copy(current(distance,0));
   // On phones the same arc recedes along Z at the second crest,
   // leaving room for the flukes without turning or zooming the camera.
   const recede=s.mobile?ramp(5.,23.,stay):0.;
   const x=mix(C.x,-20.77+stay*(1.29-.682*recede),st);
   const z=mix(C.z,66.62+5.*sin(stay*.143)+13.2*recede,st);
   const y=mix(C.y,38.47+4.21*sin(stay*.31+.14)-10.51*ramp(10,18,stay)*ramp(29,21,stay),st)+1.43*sin(t*.522);
   const yaw=Math.atan2(-go.z,go.x),pitch=Math.asin(go.y);
   let angle=yaw+localAngle(yaw,.211*sin(stay*.335)+.173)*st;
   const tilt=mix(pitch,.157*cos(.268*stay)+.053,st)+.048*cos(.61*t);
   w.group.position.set(x,y,z);w.group.rotation.set(0,angle,tilt,'YXZ');
   const u=w.uniforms,U=u.upAxis.value,R=u.outAxis.value,A=u.axes.value;
   const exposure=s.whaleTurn??t;
   const wave=.942*t+.294*sin(.17*t);
   const t0=exposure;
   const base=.151+.174*cos(t*.363)+.143*sin(t*.531);
   const twirl=t-(s.twirlAt??-30);
   const arc=part=>twirl>=7.14?0:tau*smoother(limit((twirl-.46+part*.72)/6.15,0,1));
   const bank=roll(t0)+base+arc(0);
   u.rollCycle.value=bank;
   u.hinge.value.set(.327*sin(.958*t-.426)+.146*cos(t*.429)-.036,.367*sin(.968*t+.328)+.122*cos(t*.344+.28)-.089);
   for(let j=0;j<=N;j++){
     const fraction=.04*j-.60,tail=.47-fraction;
     const side=current(distance,fraction*size*.811);
     const yawB=localAngle(yaw,Math.atan2(-side.z,side.x))*.851*(1.-st);
     const pitchB=(Math.asin(side.y)-pitch)*.51*(1.-st);
     const f0=ramp(.22,.94,tail),q=sin(wave-4.86*tail);
     const stroke=.061*sin(.75*t-3.69*tail)+.365*q*f0+.083*f0*sin(1.587*t-6.37*tail);
     const brace=base+roll(t0+.961*fraction)+arc(fraction)+.163*f0*sin(.71*t-5.01*tail);
     const sway=.069*sin(.471*t+3.412*tail)+.149*f0*cos(.63*t-5.184*tail);
     section.setFromEuler(e.set(0,yawB+sway,pitchB,'YXZ'));
     fin.setFromEuler(e.set(brace,0,stroke,'XZY'));section.multiply(fin);
     D[j].set(1,0,0).applyQuaternion(section);
     U[j].set(0,1,0).applyQuaternion(section);
     R[j].set(0,0,1).applyQuaternion(section);
   }
   A[15].set(0,0,0);
   for(let j=16;j<=N;j++)A[j].copy(A[j-1]).addScaledVector(D[j-1],.02).addScaledVector(D[j],.02);
   for(let j=14;j>=0;j--)A[j].copy(A[j+1]).addScaledVector(D[j+1],-.02).addScaledVector(D[j],-.02);
   // A companion ray uses its own path below the whale, banking gently away
   // when their two silhouettes overlap from the meadow.
   let rise=sin(.216*t-.21);
   // A second depth plane on the first pass leaves negative space between
   // the pale belly and the companion even on a tall phone held upright.
   const close=s.mobile?1.-ramp(1.8,7.8,flightTime):0.;
   p.set(-45.-6.95*cos(t*.29)+close*14.6,-11.21+6.2*rise-4.96*close,
     6.4-8.8*cos(t*.153)+17.65*close).applyAxisAngle(vertical,angle);
   f.group.position.copy(w.group.position).add(p);
   f.group.position.y=Math.max(f.group.position.y,10.7);
   const twirlRay=tau*smoother(limit((mod(t+4.96,23.15)-10.3)/5.64,0,1));
   f.group.rotation.set(-.753+.276*sin(t*.39)+twirlRay,angle-.21+.287*cos(t*.24),.283*sin(.416*t+.35),'YXZ');
 };
}
