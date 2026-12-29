import * as T from 'three';
import {V,UP,rng,ramp,limit,tau,col} from './core.js';
import {meshData} from './craft.js';
import {littoral} from './littoral.js';
import {makeShoals} from './shoals.js';

// A contiguous Blender atlas per moving part. Material IDs are small
// integers so a whole articulated crab can share one draw with its shadow.
function assembly(sculpt,ids){
 let n=0,m=0;
 for(const key of ids){n+=sculpt[key].attributes.position.count;m+=sculpt[key].index.count}
 const pos=new Float32Array(n*3),norm=new Int8Array(n*3),colour=new Float32Array(n*3);
 const idx=new Uint16Array(m),part=new Uint8Array(n);
 let v=0,k=0;
 for(const [j,name] of ids.entries()){
   const a=sculpt[name].attributes;
   pos.set(a.position.array,3*v);norm.set(a.normal.array,3*v);colour.set(a.color.array,3*v);
   part.fill(j,v,v+a.position.count);
   for(const i of sculpt[name].index.array)idx[k++]=i+v;
   v+=a.position.count;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
 g.setAttribute('tint',new T.BufferAttribute(colour,3));g.setAttribute('region',new T.BufferAttribute(part,1));
 g.setIndex(new T.BufferAttribute(idx,1));
 return g;
}
const vertex=/*glsl*/`
uniform float t,after,stepPhase,walk;
attribute vec3 tint;
attribute float region;
varying float id;
varying vec3 pigment,n,world,rest;
uniform float form;
void main(){
 vec3 p=position;
 if(form==1.){
   float sway=sin(stepPhase),scuttle=walk;
   float shift=sign(p.x);
   if(region==1.||region==2.){
     float joint=min(1.,max(0.,(abs(p.x)-.048)*13.7));
     float beat=stepPhase+(region==1.?0.:3.14159);
     p.x+=joint*scuttle*.034*cos(beat);
     p.y+=joint*scuttle*.027*max(0.,sin(beat));
     p.z+=joint*scuttle*.026*shift*sin(beat);
   }else if(region==3.){
     float tap=.52+.48*sin(t*4.7+shift*1.786);
     float claw=.029*tap+.014*(1.-walk)*sin(.82*t);
     p.y+=claw*smoothstep(.035,.072,-p.z);
     p.x-=shift*.011*tap;
   }
   p.y+=.004*scuttle*sway+.0019*sin(t*5.1);
 }
 id=region;rest=position;
 vec4 v=vec4(p,1.);
 vec3 axis=normal;
 pigment=tint;
 #ifdef USE_INSTANCING
   v=instanceMatrix*v;
   axis=mat3(instanceMatrix)*axis;
   pigment*=instanceColor;
 #endif
 world=(modelMatrix*v).xyz;
 n=normalize(mat3(modelMatrix)*axis);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fragment=/*glsl*/`
uniform float t,after,day,red,form;
uniform vec3 sun;
varying float id;
varying vec3 pigment,n,world,rest;
void main(){
 vec3 N=normalize(n),eye=normalize(cameraPosition-world);
 if(!gl_FrontFacing)N=-N;
 float facing=abs(dot(N,eye));
 float rim=pow(1.-clamp(facing,.0,1.),3.);
 float high=clamp(dot(N,normalize(eye+sun)),0.,1.);
 float d=dot(N,sun);
 vec3 a=pigment;
 vec3 sky=mix(vec3(.073,.114,.231),vec3(.497,.559,.687),day);
 vec3 key=mix(vec3(.265,.361,.521),vec3(1.027,.931,.826),day);
 key=mix(key,vec3(1.331,.576,.331),red);
 vec3 light=sky*(.794+.24*N.y)+key*smoothstep(-.217,.954,d);
 vec3 shine=.061*rim*sky+key*.31*pow(high,52.);
 if(form<.5){
   float pulse=(1.-smoothstep(.21,4.,after))*(.61+.39*sin(5.26*t));
   float coil=atan(-rest.z,rest.y-.112);
   float vein=dot(rest,vec3(67.,-13.,51.))+.56*cos(8.46*coil);
   float hair=sin(11.54*vein)*clamp(1.2-5.4*fwidth(vein),0.,1.);
   vec3 nacre=.5+.5*cos(vec3(0.,1.96,4.12)+7.*facing+1.713*coil+.267*vein);
   a*=.933+.063*hair+.127*nacre;
   float gold=smoothstep(.0,.021,rest.y);
   light*=.63+.37*gold;
   if(id<.5){
      float spiral=rest.x+dot(rest.zy,vec2(-.067,.091));
      float theta=coil*14.+spiral*18.+1.41*sin(3.*coil+spiral*9.);
      float ribs=sin(76.*spiral-1.834*cos(coil*6.+spiral*17.));
      float lightBand=smoothstep(-.19,.51,ribs-.57*sin(2.*coil));
      float damask=cos(theta+.377*ribs);
      float zig=smoothstep(-.177,.446,damask+.413*ribs);
      float deep=smoothstep(-.138,.095,spiral);
      a=mix(vec3(.348,.062,.039),vec3(.946,.323,.133),lightBand*.67+.33*deep);
      a=mix(a,vec3(1.034,.768,.451),.19+.77*zig);
      a=mix(a,vec3(1.072,.937,.732),.534*smoothstep(-.11,.19,rest.y)*lightBand);
      float comb=.5+.5*cos(theta*4.+.8*ribs);
      a*=.862+.136*comb+.056*hair;
      shine+=vec3(.863,.524,.297)*rim*.192;
      shine+=nacre*.226*pow(high,13.);
   }else if(id<1.5){
      float mouth=(1.-smoothstep(-.042,.051,rest.z));
      float comb=.52+.46*sin(42.*coil-.19*vein);
      a=mix(vec3(.566,.105,.072),vec3(1.03,.758,.547),mouth);
      a*=.943+.053*comb+.113*hair;
      float seat=1.-smoothstep(.012,.06,distance(rest,vec3(.092,.121,.024)));
      light*=(.507+.387*mouth)*(1.-.54*seat);
      shine=nacre*vec3(.123,.106,.153)*(.643+rim+.068*pulse);
      shine+=vec3(1.,.414,.316)*(.059+.14*pulse);
   }else{
      float up=clamp(.5+.5*N.y,0.,1.);
      a=mix(vec3(.216,.123,.194),vec3(.864,.727,.64),up);
      a=mix(a,vec3(.883,.923,.974),rim);
      a+=nacre*vec3(.072,.154,.181);
      light=vec3(.7+.217*day);
      shine=.284*rim*sky+vec3(.172,.37,.401)*(.215+.441*pulse);
      shine+=vec3(3.16,2.818,2.527)*pow(high,27.);
   }
 }else if(form==1.){
   light*=.55+.45*smoothstep(.016,.054,rest.y);
   shine+=vec3(.132,.088,.076)*pow(high,21.);
 }else{
   a*=.914+.086*cos(701.*length(rest.xz));
   shine+=.065*rim;
 }
 gl_FragColor=vec4(a*light+shine,1.);
}`;
export function makeTidePool(scene,ctx){
 const asset=meshData(littoral);
 const pool=new T.Group();
 pool.name='潮间带 · 贝壳的小小舞台';
 scene.add(pool);
 const u={t:{value:0},day:{value:1},red:{value:0},sun:{value:V()},after:{value:21},walk:{value:0},stepPhase:{value:0}};
 function shader(form){
    const m=new T.ShaderMaterial({uniforms:{...u,form:{value:form}},side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment});
    return m;
 }
 const model=(list,form,count)=>{
    let g=assembly(asset,list);
    let o=count?new T.InstancedMesh(g,shader(form),count):new T.Mesh(g,shader(form));
    o.layers.set(1);o.name='潮汐浅滩 · '+list[0];
    pool.add(o);return o;
 };
 const shell=model(['spire','lip','pearl'],0),crab=model(['crab','stepA','stepB','pinch'],1);
 const fan=model(['fan'],2,27),star=model(['star'],2,9);
 shell.scale.setScalar(1.24);
 const N=V(),tilt=new T.Quaternion(),d=new T.Object3D();
 function pose(o,x,z,spin,pad=0){
   const y=ctx.height(x,z);
   N.set(ctx.height(x-.22,z)-ctx.height(x+.22,z),.44,ctx.height(x,z-.22)-ctx.height(x,z+.22)).normalize();
   tilt.setFromUnitVectors(UP,N);
   o.position.set(x,y+pad,z);
   o.quaternion.setFromAxisAngle(UP,spin).premultiply(tilt);
   o.updateMatrix();
 }
 pose(shell,-27.54,13.43,-.263,.009);
 const mask=new T.PlaneGeometry(2,2);mask.rotateX(-Math.PI/2);
 const glaze=new T.ShaderMaterial({
   transparent:true,depthWrite:false,vertexShader:`varying vec2 coord;
   void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 coord;void main(){
    float dist=dot(coord,coord);float dark=.57*exp(-2.7*dist)+.27*exp(-9.6*dist);
    gl_FragColor=vec4(.045,.016,.019,dark*max(0.,1.-dist));
   }`
 });
 const shade=new T.InstancedMesh(mask,glaze,2+fan.count+star.count);
 shade.frustumCulled=false;shade.layers.set(1);pool.add(shade);
 shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const beach=new T.Object3D();
 function shadow(j,o,w,h){
   beach.position.copy(o.position);beach.position.y=ctx.height(o.position.x,o.position.z)+.009;
   beach.quaternion.copy(o.quaternion);
   beach.scale.set(w,1,h);
   beach.updateMatrix();shade.setMatrixAt(j,beach.matrix);
 }
 shadow(0,shell,.512,.459);
 let j=2;
 const fixed=[[-27.36,13.37],[-28.12,13.61],[-26.97,13.57],[-28.16,12.97],[-27.06,13.86],[-24.81,13.29],[-22.79,14.37]];
 const r=rng(67559);
 for(const mesh of [fan,star]){
   let i=0;
   for(let tries=0;i<mesh.count&&tries<1000;tries++){
     const a=mesh===fan&&fixed[i]||[i===0?-27.985:-31.77+15.21*r(),i===0?13.272:10.87+3.72*r()];
     const [x,z]=a;
     if(ctx.height(x,z)<.077||Math.hypot(x+27.54,z-13.66)<.337)continue;
     const s=i===0?1.06:.312+r()**1.21*.717;
     d.scale.setScalar(s);pose(d,x,z,tau*r(),.0028);
     mesh.setMatrixAt(i,d.matrix);
     mesh.setColorAt(i,col(mesh===fan?(r()<.42?0xffb785:0xfffbeb):(r()<.58?0xff985b:0xffefc2)));
     shadow(j,d,s*(mesh===star?.286:.175),s*(mesh===star?.286:.14));
     i++;j++;
   }
   mesh.count=i;
 }
 shade.count=j;
 const swim=makeShoals(scene,ctx,asset,assembly,u,shell.position);
 let x=-25.645,velocity=0,last=-1,phase=0,side=1;
 crab.scale.setScalar(1.198);
 function update(s){
   const t=s.time,eye=s.camera.position;
   u.day.value=s.daylight;u.sun.value.copy(s.sun);u.t.value=t;u.red.value=s.warmth;
   u.after.value=Math.min(20,s.shellTime??20);
   swim(s);
   const radius=shell.position.distanceToSquared(eye);
   pool.visible=radius<34*34;
   if(!pool.visible)return;
   const close=radius<19*19;
   fan.visible=star.visible=shade.visible=crab.visible=close;
   if(!close)return;
   const dt=limit(t-last,0,.12);last=t;
   const dist=Math.hypot(eye.x-x,eye.z-13.88);
   let target=-25.627+.41*Math.sin(t*.86)+.221*Math.cos(t*.322);
   if(dist<1.573)side=eye.x>x?-1:1;
   if(dist<1.72||u.after.value<4.67)target=side<0?-26.813:-23.869;
   const drive=target-x;
   velocity+=(limit(drive*2.28,-1.48,1.48)-velocity)*(1.-Math.exp(-10.373*dt));
   x+=velocity*dt;
   phase+=Math.abs(velocity)*dt*32.7;
   u.stepPhase.value=phase;
   u.walk.value=ramp(.017,.69,Math.abs(velocity));
   pose(crab,x,13.865+.134*Math.sin(x*3.92),-.15+.138*Math.sin(.624*t),.006);
   shadow(1,crab,.252,.153);shade.instanceMatrix.needsUpdate=true;
 }
 return {update};
}
