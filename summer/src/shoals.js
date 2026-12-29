import * as T from 'three';
import {rng,V} from './core.js';
import {submergedVertex} from './sea.js';

// The points where fish leave and re-enter the water are evaluated from
// the same arcs as the fish themselves. No extra event queue on the CPU.
const paths=/*glsl*/`
attribute vec4 swim;
uniform float t,after,day,red,breeze;
uniform vec3 sun,bay;
uniform float school;
vec3 leap(float clock,out vec3 speed,out float fraction){
 float wave=swim.x;
 bool going=wave<.49;
 float start=going?1.032+3.31*wave:4.216+4.93*(wave-.49);
 float duration=1.563+.625*swim.z;
 float u=(clock-start)/duration;
 fraction=u;
 // A shallow crescent inside the mooring. Leave 2.2 m to the rail
 // footing and keep the turnaround clear of the rudder at full yaw.
 vec2 a=going?vec2(-20.96+1.334*swim.z,18.987+1.737*swim.w):vec2(-33.526+swim.w*1.904,14.35+.847*swim.z);
 vec2 b=going?vec2(-30.86-1.531*swim.w,14.148+.731*swim.z):vec2(-20.918+1.422*swim.y,18.276+2.556*swim.w);
 vec2 p=mix(a,b,u);
 float amp=.639+1.327*swim.y+.291*swim.w;
 float arc=4.*u*(1.-u);
 p.y+=.466*arc;
 speed=vec3(b.x-a.x,4.*amp*(1.-2.*u),b.y-a.y+.466*4.*(1.-2.*u));
 return vec3(p.x,amp*arc,p.y);
}
`;
const flying=paths+submergedVertex+/*glsl*/`
attribute float region;
attribute vec3 tint;
varying vec4 paint;
varying vec3 viewN;
varying float fin;
varying vec3 ray;
const float pi=3.1415926536;
mat2 rot(float a){
 float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
}
void main(){
 vec3 velocity,centre;
 float beat=18.1*t+swim.y*12.953;
 float airborne=0.,fade=1.;
 float size=.177+.142*swim.w;
 if(school>.5){
   float fraction;
   centre=leap(after,velocity,fraction);
   if(fraction<-.091||fraction>1.091){gl_Position=vec4(3.,4.,5.,1.);return;}
   airborne=smoothstep(-.069,.263,centre.y);
   fade=smoothstep(-.78,-.081,centre.y);
   size=.308+.211*swim.w;
 }else{
   float angle=6.283*swim.x+.672*t+swim.z*.522;
   float channel=swim.w>.56?1.:-1.;
   float rx=2.231+1.54*swim.z,rz=1.225+swim.z*.631;
   float x=rx*sin(angle)+1.64*channel,z=rz*cos(angle)+1.32*swim.y;
   float tide=.72*sin(.59*t+channel*2.14);
   centre=bay+vec3(x+tide,-.153-.285*swim.y+.062*cos(2.*angle+swim.x*14.),z+.245*tide);
   velocity=vec3(rx*cos(angle)+.413*cos(t*.59+channel*2.14),-.168*sin(2.*angle+swim.x*14.),-rz*sin(angle));
   if(bay.z>270.)centre.y=.533*centre.y-.044;
   vec2 push=centre.xz-cameraPosition.xz;
   float clearance=length(push);
   float startle=(1.-smoothstep(.541,2.11,clearance))*(1.-smoothstep(2.01,4.46,cameraPosition.y));
   push/=max(.17,clearance);
   centre.xz+=push*startle*(.493+.423*swim.y);
   velocity.xz+=push*startle*1.307;
   velocity.xz+=vec2(-push.y,push.x)*startle;
   velocity.z+=.796*sin(.886*t+swim.x*12.);
   beat+=1.267*startle;
 }
 vec3 tangent=normalize(velocity);
 vec3 lateral=normalize(cross(tangent,vec3(0.,1.,0.)));
 vec3 vertical=cross(lateral,tangent);
 float bank=.24*sin(beat*.263)+airborne*.435*sin(.627*t+swim.y*5.);
 vec3 across=lateral*cos(bank)+vertical*sin(bank);
 vec3 high=cross(across,tangent);
 vec3 p=position,N=normal;
 if(region>.5){
   // The fins fold flat below the surface and open as the tail clears it.
   float turn=airborne*(.155+.217*sin(beat*.836))+.34*(1.-airborne);
   if(airborne<1.)p.z*=.29+.71*airborne;
   p.yz=rot(-sign(p.z)*turn)*p.yz;
   N.yz=rot(-sign(p.z)*turn)*N.yz;
 }
 float wiggle=smoothstep(-.09,.458,-position.x);
 p.z+=wiggle*(.091-.068*airborne)*sin(beat+position.x*5.68);
 mat3 basis=mat3(tangent,high,across);
 vec3 world=centre+basis*(p*size);
 viewN=normalize(basis*N);
 ray=normalize(cameraPosition-world);
 fin=region;
 float refractAlpha=1.;
 vec4 clip=projectionMatrix*viewMatrix*vec4(world,1.);
 if(world.y<.018){
   vec4 below=submergedClip(world,t,breeze,refractAlpha);
   float under=1.-smoothstep(-.12,.018,world.y);
   clip=mix(clip,below,under);
   refractAlpha=mix(1.,refractAlpha,under);
 }
 gl_Position=clip;
 vec3 ink=tint;
 if(swim.y>.792&&ink.r>.5)ink=vec3(1.,.653,.178);
 if(region>.5)ink=mix(ink,vec3(.276,.463,.538),.36)+vec3(.151,.112,.086)*sin(248.*position.x-121.*abs(position.z));
 float shine=pow(max(0.,sin(29.1*world.x+8.7*world.z+3.1*t+2.*swim.x)),7.);
 ink*=mix(vec3(.361,.841,1.02),vec3(1.),airborne);
 ink+=vec3(.29,.72,.95)*(.082+.684*shine)*(1.-airborne);
 paint=vec4(ink,refractAlpha*fade);
}`;
const silks=/*glsl*/`
varying vec4 paint;
varying vec3 viewN,ray;
varying float fin;
uniform vec3 sun;
uniform float day,red;
void main(){
 vec3 N=normalize(viewN);
 if(!gl_FrontFacing)N=-N;
 vec3 V=normalize(ray);
 float edge=1.-clamp(dot(N,V),0.,1.);
 float spec=pow(max(0.,dot(normalize(V+sun),N)),38.);
 float diffuse=max(0.,.45+.57*dot(sun,N));
 vec3 tint=mix(vec3(1.),vec3(1.32,.773,.497),red);
 vec3 c=paint.rgb*(vec3(.306,.398,.493)+tint*.783*diffuse)+spec*1.873;
 c+=vec3(.094,.351,.438)*pow(edge,2.7);
 vec3 lamp=(vec3(.086,.433,.713)+paint.rgb*.741)*(.72+.364*edge);
 c=mix(lamp,c,day);
 float alpha=paint.a;
 if(fin>.5)alpha*=.593+.296*edge;
 gl_FragColor=vec4(c,alpha);
}`;
const ripples=paths+/*glsl*/`
varying vec2 st;
varying float alpha;
void main(){
  vec3 v;float u;
  vec3 p=leap(after,v,u);
  float age=u>.65?u-1.:u;
  if(age<0.||age>.464){gl_Position=vec4(3.,4.,5.,1.);return;}
  p-=vec3(v.x,0.,v.z)*age;
  p.z-=.466*4.*age*age;
  p.y=.013;
  float visibility;
  p.xz+=position.xy*(.019+.977*age)*(.65+.64*swim.w);
  gl_Position=submergedClip(p,t,breeze,visibility);
  st=position.xy;
  alpha=(1.-smoothstep(.014,.46,age))*(.447+.553*visibility);
}`;
const glint=/*glsl*/`
uniform float day;
varying vec2 st;
varying float alpha;
void main(){
  float d=length(st);
  float r=.784*(1.-smoothstep(.0,.152,abs(d-.78)))+.431*(1.-smoothstep(.0,.107,abs(d-.519)));
  vec3 ink=mix(vec3(.053,.74,1.4),vec3(.76,.949,1.194),day);
  gl_FragColor=vec4(ink,r*alpha);
}`;
const drops=paths+/*glsl*/`
uniform vec3 lip;
uniform float viewHeight;
varying vec3 shine;
void main(){
  vec3 p;
  float life;
  float luck=position.z;
  float a=6.283*position.x;
  if(position.y<.0){
    float phase=after-1.421*swim.x;
    float u=clamp(phase/1.986,.0,1.);
    p=lip;
    p.y+=.183;
    p+=vec3(.121,.0,-.066);
    p.x+=2.1*sin(3.38*u+.91*swim.y)*u+cos(a)*u*1.82;
    p.z+=u*u*6.34+.37*sin(a)*u;
    p.y+=2.346*sin(3.142*u)*(.366+.399*luck);
    float pre=.17+.145*sin(3.87*t+60.13*swim.x);
    life=phase<0.&&luck>.86?pre:smoothstep(.0,.07,u)*(1.-smoothstep(.72,1.,u));
  }else{
    vec3 v;float k;
    p=leap(after,v,k);
    float u=k>.55?k-1.:k;
    float age=(1.563+.625*swim.z)*u;
    if(age<.0||age>.549){gl_Position=vec4(3.,4.,5.,1.);return;}
    p-=vec3(v.x,0.,v.z)*u;
    p.z-=.466*4.*u*u;
    p.xz+=vec2(sin(a),cos(a))*age*(.43+1.357*luck);
    p.xz+=.094*v.xz*age;
    p.y=(.782+1.907*position.y)*age-5.1*age*age;
    life=smoothstep(-.034,.036,p.y)*(1.-smoothstep(.324,.592,age));
  }
  vec4 e=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*e;
  gl_PointSize=clamp(viewHeight*(.011+.029*luck)/max(.5,-e.z),1.,11.);
  shine=mix(vec3(.259,.72,1.172),vec3(1.34,.78,.34),position.y<.0?luck:.18*day);
  shine*=life*(.56+1.49*luck);
}`;
const spray=/*glsl*/`
varying vec3 shine;
void main(){
 vec2 d=gl_PointCoord-.5;
 float v=max(0.,1.-4.*dot(d,d));
 vec3 col=shine*(v*v+.21*v);
 gl_FragColor=vec4(col,1.);
}`;
export function makeShoals(scene,ctx,atlas,assemble,u,shell){
 const common={...u,breeze:{value:.57},bay:{value:V()},viewHeight:{value:740},school:{value:1},lip:{value:shell}};
 const load=(o,name,order)=>{
   o.frustumCulled=false;o.renderOrder=order;o.layers.set(1);o.name=name;o.material.forceSinglePass=true;
   scene.add(o);return o;
 };
 const r=rng(77785);
 function points(n){return new T.InstancedBufferAttribute(Float32Array.from({length:4*n},r),4)}
 const schools=[],base=assemble(atlas,['dart','fin']);
 const routes=[[-23.46,18.58],[16.,381.08]];
 function flock(flight,index){
   const g=new T.InstancedBufferGeometry();
   g.index=base.index;
   for(const [key,buf] of Object.entries(base.attributes))g.setAttribute(key,buf);
   g.instanceCount=flight?27:49;
   g.setAttribute('swim',points(g.instanceCount));
   const [x,z]=routes[index];
   const uniforms={...common,school:{value:+flight},bay:{value:V(x,0,z)}};
   const m=new T.ShaderMaterial({uniforms,vertexShader:flying,fragmentShader:silks,transparent:true,depthWrite:false,side:T.DoubleSide});
   return load(new T.Mesh(g,m),flight?'潮音 · 飞鱼':'浅水 · 银群',flight?-17:-18);
 }
 const migration=flock(true,0);
 for(let i=0;i<routes.length;i++)schools.push(flock(false,i));
 const chart=migration.geometry.attributes.swim;
 for(let i=0;i<chart.count;i++){
    // Interleave high and low glides so that adjacent silhouettes separate.
    chart.setX(i,(i+.16+.65*r())/chart.count);
    chart.setY(i,((i*7)%13+.09+.36*r())/13);
    chart.setZ(i,(11*i%17+.13+.41*r())/17);
 }
 const plane=new T.InstancedBufferGeometry();
 plane.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
 plane.setIndex([0,1,2,0,2,3]);plane.setAttribute('swim',chart);plane.instanceCount=chart.count;
 const additive={uniforms:common,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const rings=load(new T.Mesh(plane,new T.ShaderMaterial({...additive,vertexShader:submergedVertex+ripples,fragmentShader:glint,side:T.DoubleSide})),'破水 · 涟漪',-14);
 const g=new T.BufferGeometry(),loc=[],times=[];
 for(let i=0;i<chart.count;i++){
   for(let j=0;j<18;j++){
     loc.push(r(),r(),r());
     for(let k=0;k<4;k++)times.push(chart.array[i*4+k]);
   }
 }
 for(let i=0;i<95;i++){
   loc.push(r(),-1,r());times.push(r(),r(),r(),r());
 }
 g.setAttribute('position',new T.Float32BufferAttribute(loc,3));g.setAttribute('swim',new T.Float32BufferAttribute(times,4));
 const flecks=load(new T.Points(g,new T.ShaderMaterial({...additive,vertexShader:drops,fragmentShader:spray})),'海螺 · 浪的回信',17);
 return s=>{
   const eye=s.camera.position,seconds=u.after.value;
   common.breeze.value=s.wind;common.viewHeight.value=s.pixelH||800;
   const home=shell.distanceToSquared(eye)<42*42;
   migration.visible=rings.visible=home&&seconds>.93&&seconds<9;
   flecks.visible=home&&seconds<9.4;
   for(let i=0;i<schools.length;i++){
     const o=schools[i],centre=o.material.uniforms.bay.value;
     o.visible=eye.distanceToSquared(centre)<31*31;
     o.geometry.instanceCount=s.cpu?15:s.mobile&&s.fast?31:49;
   }
 };
}
