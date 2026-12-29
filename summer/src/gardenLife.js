import * as T from 'three';
import {V,UP,rng,tau,ramp,Batch} from './core.js';
import {plantingSurvey} from './gardenSoil.js';
import {air} from './gardenWind.js';

// A cabbage white has a pair of broad round hindwings partially tucked
// underneath a pair of tapered forewings. Both hinge on the thorax.
function pieris(){
 const b=new Batch(),ridges=[];
 const ring=z=>V(0,-.009-.044*Math.abs(z),z);
 const dark=0x35322d,ochre=0x868154,ink=0x262526;
 const sections=[[-.397,.007],[-.298,.032],[-.11,.027],[-.079,.037],[.029,.053],[.106,.041],[.121,.029],[.174,.052],[.199,.039],[.218,.012]];
 for(let i=1;i<sections.length;i++){
   const [z,a]=sections[i-1],[Z,c]=sections[i];
   b.pole(ring(z),ring(Z),a,c,i<3?ochre:i===6?ink:dark,8,false);
 }
 for(let s of [-1,1]){
    const a=V(.031*s,.026,.177),m=V(.099*s,.123,.307),p=V(.179*s,.139,.443);
    b.pole(a,m,.006,.004,ink,4,false);b.pole(m,p,.004,.005,dark,4,false);
    b.pole(p,p.clone().add(V(.023*s,0,.035)),.01,.005,ink,5,false);
    b.pole(V(.038*s,-.007,.165),V(.058*s,-.007,.185),.022,.014,ink,7,true);
    for(let i=0;i<3;i++){
      const joint=V(.077*s,-.082,.096-.087*i);
      b.pole(V(.017*s,-.021,.074-.079*i),joint,.007,.003,ink,3,false);
      b.pole(joint,V(.103*s,-.126,.062-.126*i),.005,.002,dark,3,false);
    }
 }
 b.st=new Array(b.p.length/3*2).fill(0);
 for(let i=0;i<b.p.length/3;i++)ridges.push(0,0);
 for(let hand of [-1,1])for(let panel=1;panel<=2;panel++){
    const n=19,m=5;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
       const u=Math.sin(Math.PI*i/(2*n)),v=j/m;
       const bulge=Math.sqrt(Math.max(0,1.-u*u));
       const rim=panel===1?.198+.311*u+.111*u*u+.107*bulge*u:-.053+.091*u;
       const scallop=.007*Math.sin(29*u)*u;
       const depth=panel===1?(.398+.817*u-.518*u*u)*bulge+scallop:(.316+.637*u-.614*u*u)*bulge+scallop;
       const X=(panel===1?.991:.751)*u+.017;
       const Y=(panel===1?.015:-.018)+.039*Math.sin(v*Math.PI)*u+.014*Math.sin(7*v)*u;
       const Z=rim-depth*(1.-v);
       const k=b.p.length/3;
       b.add(V(X*hand,Y,Z),UP,0xffffff);
       b.st.push(u,v);ridges.push(hand,panel);
       if(i&&j)b.i.push(k-m-2,k-1,k,k,k-m-1,k-m-2);
    }
 }
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(b.st,2));
 g.setAttribute('joint',new T.Float32BufferAttribute(ridges,2));
 g.setIndex(b.i);return g;
}
const flight=air+`
attribute vec2 joint;
attribute vec3 color,occurrence;
attribute vec4 posture,speckle;
varying vec3 tint;
varying vec2 chart;
varying float panel,fleck;
void main(){
  vec3 p=position;
  panel=joint.y;fleck=speckle.x;
  chart=uv;
  float glint=1.;
  if(joint.y>.5){
    float phase=speckle.w;
    float rhythm=now*(50.4+13.8*fract(phase))+.91*sin(2.73*now+phase)+phase*6.24;
    float rest=smoothstep(.707,.988,sin(4.13*now+phase));
    float vane=.439+(.921-.703*rest)*sin(rhythm-(joint.y-1.)*.237-.288*uv.x*uv.x);
    float t=vane+.076*sin(rhythm+1.71)*uv.y+.021*joint.x;
    p.xy=turn(joint.x*t)*p.xy;
    glint=.668+.35*abs(cos(t+.415*joint.x));
  }
  p.xy=turn(posture.z)*p.xy;
  p.zy=turn(posture.y)*p.zy;
  p.xz=turn(posture.x)*p.xz;
  vec3 pos=occurrence+p*posture.w;
  tint=mix(color,vec3(1.,.928,.451),speckle.y*step(.5,panel))*glint*speckle.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const scales=air+`
varying vec3 tint;
varying vec2 chart;
varying float panel,fleck;
void main(){
   vec3 pigment=tint;
   if(panel>.5){
     float u=chart.x,v=chart.y;
     float side=1.-v;
     float lines=abs(fract(v*6.14+.481*u+.169*sin(7.*u+4.*v))-.5);
     float f=max(.001,fwidth(u)+fwidth(v));
     float vein=1.-smoothstep(.012,.059+f,lines);
     float mid=abs(v-.52+.16*u-.12*sin(2.7*u));
     vein=max(vein,1.-smoothstep(.003,.017+f,mid));
     float powder=.441+.571*fract(sin(dot(floor(chart*vec2(259.,206.)),vec2(9.31,82.79)))*19171.33);
     float spot=1.-smoothstep(.046,.079+f,length((chart-vec2(.598,.573))*vec2(1.,.93)));
     spot+=fleck*(1.-smoothstep(.04,.072+f,length(chart-vec2(.662,.218))));
     float edge=smoothstep(.946,.996,max(v,side));
     float tip=smoothstep(.843,.897,u+.108*v-.101*side+.024*sin(17.*v));
     float root=1.-smoothstep(.031,.247,u);
     float ink=panel<1.5?max(spot,tip):.394*edge;
     float tissue=(1.-smoothstep(.016,.127,f));
     pigment*=.981-tissue*(.212*vein+.202*edge+.131*(powder-.5))-.514*root;
     pigment*=mix(vec3(.884,.903,.523),vec3(1.,1.,1.),smoothstep(.016,.621,u));
     pigment=mix(pigment,vec3( .022,.023,.027),max(.0,min(ink,1.))*.963);
   }
   pigment*=mix(vec3(.147,.236,.396),mix(vec3(1.067,1.116,1.138),vec3(1.437,.807,.39),honey),skyDay);
   gl_FragColor=vec4(pigment,1.);
   #include <colorspace_fragment>
}`;
function butterflies(parent,ctx,u){
 const r=rng(101966);
 const residents=[];
 function add(x,z,height,radius,speed,phase){
    residents.push({x,z,height,radius,speed,phase,grain:r(),size:.039+.018*r(),yellow:r()<.134?.725:.026+r()*.142});
 }
 add(-1.915,-44.23,1.674,.632,.968,.315);
 add(2.68,-42.953,1.594,.798,1.132,2.283);
 add(4.701,-38.163,1.46,1.826,.846,.364);
 add(-3.173,-39.872,1.29,1.394,.631,4.193);
 const habitats=[[-49,-48,98,33,66],[-34,306,94,49,43],[-11,-122,24,69,27],[85,-19,85,18,29],[-54,-16,122,18,38]];
 for(const [X,Z,w,d,n]of habitats){
   for(let i=0;i<n;i++){
      const x=X+r()*w,z=Z+r()*d;
      if(!ctx.canGrow(x,z,.21)||ctx.height(x,z)>22)continue;
      if(residents.some(e=>(x-e.x)**2+(z-e.z)**2<3.545**2))continue;
      add(x,z,.792+.703*r(),.569+.892*r(),.571+.724*r(),r()*tau);
   }
 }
 const geo=pieris(),mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:flight,fragmentShader:scales});
 const swarm=new T.Mesh(geo,mat);
 swarm.name='白粉蝶';swarm.frustumCulled=false;swarm.layers.set(1);parent.add(swarm);
 const stride=11;
 const flightData=new T.InstancedInterleavedBuffer(new Float32Array(residents.length*stride),stride);
 flightData.setUsage(T.DynamicDrawUsage);
 for(let [name,n,b]of [['occurrence',3,0],['posture',4,3],['speckle',4,7]])geo.setAttribute(name,new T.InterleavedBufferAttribute(flightData,n,b));
 function update(s){
   const activity=ramp(.121,.714,s.daylight)*(1.-ramp(.073,.6,s.rain??0));
   swarm.visible=activity>.01;
   if(!swarm.visible)return;
   let n=0;
   const t=s.time,A=flightData.array,eye=s.camera.position;
   const range=[10,13,17,22][s.quality];
   for(const e of residents){
     const {x,z,phase,radius,speed,grain,size}=e;
     if((x-eye.x)**2+(z-eye.z)**2>(range+1.39)**2)continue;
     const a=t*speed+phase;
     const b=a*1.73+grain*.57;
     const h=2.17*a+.449*Math.sin(.864*a);
     const dx=radius*(Math.cos(a)+.321*Math.sin(1.363*b));
     const dz=radius*(.686*Math.sin(b)+.319*Math.cos(1.226*a));
     const X=x+dx,Z=z+dz;
     const vx=-Math.sin(a)+.757*Math.cos(1.363*b);
     const vz=1.187*Math.cos(b)-.391*Math.sin(1.226*a);
     const lift=.326*Math.sin(h)+.161*Math.sin(3.227*b+.12)+.024*Math.cos(5.334*b);
     const y=ctx.height(X,Z)+e.height+lift;
     const d2=(X-eye.x)**2+(Z-eye.z)**2+(y-eye.y)**2;
     if(d2>range*range)continue;
     const k=n++*stride;
     A[k]=X;A[k+1]=y;A[k+2]=Z;
     A[k+3]=Math.atan2(-vx,vz);
     A[k+4]=.148+.316*Math.cos(h);
     A[k+5]=.392*Math.cos(b+.35)+.212*Math.sin(a);
     A[k+6]=size*activity*(1.-ramp(range**2*.557,range**2,d2));
     A[k+7]=grain>.391?1:0;A[k+8]=e.yellow;
     A[k+9]=.849+.194*grain-.31*ramp(-48,-61,z);
     A[k+10]=grain*4.516;
   }
   geo.instanceCount=n;swarm.visible=n!==0;
   if(!n)return;
   flightData.clearUpdateRanges();flightData.addUpdateRange(0,n*stride);
   flightData.needsUpdate=true;
 }
 return {update};
}
const dustVertex=air+`
attribute vec3 drift;
varying vec3 gold;
varying float shine;
void main(){
  float t=now*(.148+.113*drift.z),phase=drift.x;
  vec3 p=position+vec3(.261*sin(t*2.17+phase)+.92*sin(t+phase),.341*sin(t*2.14+phase)+.038*cos(3.*now+phase),.463*sin(t*1.34+phase));
  p.xz+=vec2(1.,.746)*.293*zephyr(position,phase);
  vec4 v=viewMatrix*vec4(p,1.);
  float d=length(v.xyz);
  gl_Position=projectionMatrix*v;
  float lens=.0047*pixelH*projectionMatrix[1][1]/max(.08,d);
  float pulse=sin(1.48*now+phase)+.611*sin(3.8*now+2.31*phase);
  shine=.481*smoothstep(.08,1.44,pulse)*smoothstep(.26,1.29,d)*(1.-smoothstep(5.,14.,d));
  shine*=smoothstep(.436,.997,skyDay)*(1.-rainfall);
  gold=mix(vec3(1.,.937,.666),vec3(1.,.714,.267),drift.z);
  gl_PointSize=clamp(lens*(1.67+drift.y),2.,8.6);
}`;
const dustSurface=`
varying vec3 gold;
varying float shine;
void main(){
 vec2 q=(gl_PointCoord-.5)*2.;
 float r=dot(q,q);
 float envelope=exp(-5.31*r)+.1*exp(-2.67*r);
 gl_FragColor=vec4(gold,shine*envelope);
 #include <colorspace_fragment>
}`;
export function life(parent,ctx,u){
 const cloud=butterflies(parent,ctx,u),{inside}=plantingSurvey(ctx);
 const r=rng(929331),ps=[],ds=[];
 for(const [x,z,w,d,n]of [[-9,-49,18,13,339],[-42,-44,95,41,2397],[-13,-117,28,67,611],[-22,305,73,51,1574],[83,-21,86,22,617]]){
    for(let j=0;j<n;j++){
      let X=x+r()*w,Z=z+r()*d;
      if(inside(X,Z,.1)||ctx.height(X,Z)<1.9)continue;
      ps.push(X,ctx.height(X,Z)+.584+r()**1.59*2.241,Z);
      ds.push(tau*r(),r(),r());
    }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(ps,3));geom.setAttribute('drift',new T.Float32BufferAttribute(ds,3));
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:dustVertex,fragmentShader:dustSurface});
 const motes=new T.Points(geom,mat);motes.name='向阳坡 · 花粉';motes.layers.set(1);parent.add(motes);
 return {update(s){cloud.update(s);motes.visible=s.daylight>.436&&(s.quality>0||s.woods>.19&&!s.cpu)&&!s.dive;}};
}
