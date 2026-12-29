// Open flowers use the very same vertebrae as the contour of the whale.
// Sharper accents collect in currents rather than a regular scatter.
import * as T from 'three';
import {rng,tau} from './core.js';
import {bends} from './swim.js';

function corolla(){
 const xyz=[],tone=[],tris=[];
 function v(a,r,z,s){
  xyz.push(r*Math.cos(a),r*Math.sin(a),z);tone.push(s);
 }
 // A slightly ruffled tip folds over the petal immediately below.
 for(let i=0;i<5;i++){
  const a=tau*i/5;
  for(let j=0;j<4;j++){
   const t=j/3;
   const width=[.21,.61,.629,.382][j];
   for(let k=0;k<4;k++){
    const p=k/1.5-1,u=a+width*p-.194*t;
    const radius=.09+.89*t-.158*t*p*p-.048*(1.-Math.abs(p))*t*t+.036*Math.sin(a*7.+p)*t;
    const rim=.113*p*p+.072*Math.sin(p*2.1+a*9.)*t*t;
    const z=.33*Math.sin(1.584*t)-.133*t*t*t+.061*p+rim;
    const idx=tone.length;
    if(k*j)tris.push(idx-5,idx-1,idx,idx-5,idx,idx-4);
    v(u,radius,z,.14+(.72+.08*p)*t+.075*p*p);
   }
  }
 }
 let start=tone.length;
 v(0,0,.253,1.17);
 for(let i=0;i<10;i++){
  v(tau*i/10,i%2?.221:.276,i%2?.182:.14,1.42);
  tris.push(start,start+i+1,start+(i+1)%10+1);
 }
 const geom=new T.InstancedBufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geom.setAttribute('stamen',new T.Float32BufferAttribute(tone,1));
 geom.setIndex(tris);
 return geom;
}
const vtx=/*glsl*/`
attribute float stamen;
attribute vec3 anchor,skyward;
attribute vec4 tone;
uniform float clock,solar,bodySize;
uniform vec3 starSun;
varying vec3 flower;
vec2 coat;
mat2 turn(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
${bends}
void main(){
 coat=vec2(0.,tone.w);
 vec3 p=anchor,n=skyward;
 spine(p,n);
 vec3 ref=vec3(1.,.09,.027);
 vec3 bi=normalize(cross(n,ref)),tang=cross(bi,n);
 float wind=sin(.7*clock+17.*anchor.x+5.*anchor.y+.78*tone.x);
 vec2 u=turn(tone.x+.146*wind)*position.xy;
 // The bloom folds back into the wind as its supporting petals lift.
 float fall=1.-smoothstep(.718,.962,solar-anchor.x*.213+.104*tone.y);
 float rad=tone.z*fall;
 vec3 dis=(tang*u.x+bi*u.y+n*(position.z+.084*wind*u.x))*rad;
 p+=n*.0027+dis;
 vec4 world=modelMatrix*vec4(p*bodySize,1.);
 gl_Position=projectionMatrix*viewMatrix*world;
 float a=tone.y;
 vec3 dark=mix(vec3(.55,.004,.045),vec3(.931,.116,.166),smoothstep(.0,.36,a));
 vec3 light=mix(vec3(1.23,.081,.135),vec3(1.403,.421,.279),smoothstep(.036,.481,a));
 light=mix(light,vec3(1.67,1.261,.803),smoothstep(.497,.91,a));
 light=mix(light,vec3(1.54,.486,.022),smoothstep(.872,.95,a));
 vec3 dye=mix(dark,light,smoothstep(.06,.97,stamen));
 if(stamen>1.)dye=vec3(1.497,.738,.129);
 float lit=dot(normalize(mat3(modelMatrix)*(n+.34*tang*u.x+.34*bi*u.y)),starSun);
 float art=.57+.62*smoothstep(-.721,.975,lit);
 flower=dye*art*vec3(1.,1.-.21*solar,1.-.39*solar);
}`;
export function flowerTide(group,uniforms,seed){
 const g=corolla(),r=rng(4204),tint=[],point=[],normal=[];
 const {points,tones,normal:nn}=seed;
 let count=0;
 for(let k=0;k<seed.data.length/4&&count<432;k++){
   const j=3*k;
   const x=points[j],y=points[j+1],z=points[j+2],part=tones[k*2+1];
   if(part===2||part===8||nn[j+1]<-.27)continue;
   if(part===0&&(x>.21&&y<.042||y<.008&&x>-.234))continue;
   const vein=Math.sin(37*x+17*y+4*Math.sin(z*18+4*x))+Math.cos(y*71+x*29+z*33);
   if(vein<.62||part!==0&&r()<.5)continue;
   const wave=.5+.5*Math.cos(z*47+19*x+.928*Math.sin(y*37));
   const big=r();
   point.push(x,y,z);normal.push(nn[j],nn[j+1],nn[j+2]);
   tint.push(r()*tau,.59*wave+.41*r(),(.0047+.0078*big**1.95)*(part===0?1:.733),part);
   count++;
 }
 for(const [key,data,len] of [['anchor',point,3],['skyward',normal,3],['tone',tint,4]])
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),len));
 g.boundingSphere=new T.Sphere(new T.Vector3(),57);
 const mat=new T.ShaderMaterial({uniforms,vertexShader:vtx,fragmentShader:'varying vec3 flower; void main(){gl_FragColor=vec4(flower,1.);}',side:T.DoubleSide});
 const o=new T.Mesh(g,mat);o.layers.set(1);o.name='一鲸花开';
 group.add(o);
 return s=>{
  const d=group.position.distanceTo(s.camera.position);
  o.visible=(s.preflight||uniforms.solar.value<1.09)&&!s.cpu&&d<178;
  g.instanceCount=Math.min(count,s.fast?(s.budget===0?64:s.mobile?126:252):432);
 };
}
