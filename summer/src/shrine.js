import * as T from 'three';
import {tideGate} from './tideGate.js';
import {makeLighthouse} from './lighthouse.js';
import {sculpture,localFrame} from './craft.js';
import {V,col,rng,standard,label,canvasTex,fbm,noise,tau,ramp} from './core.js';
export function makeShrine(scene,ctx){
 const lightstation=makeLighthouse(scene,ctx);
 const yaw=-Math.atan2(.47,.89);
 const g=localFrame(scene,10,0,392,yaw);
 const time={value:0},material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.63,metalness:.013});
 const bronze=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.392,metalness:.24});
 const paper=standard({side:T.DoubleSide});
 paper.onBeforeCompile=s=>{
   s.uniforms.time=time;
   s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float a=position.x*.73+time*2.73;
     float age=clamp(6.412+position.x*position.x*.0504-position.y,.0,.94);
     float breeze=sin(a)+.25*cos(2.21*a-position.y*8.);
     transformed.x+=.20*age*(1.11+.55*breeze);
     transformed.z+=(.057+.286*breeze)*age;
     transformed.y+=age*.065*abs(breeze);
   `);
 };
 const samples=new Uint8Array(256*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const k=(256*j+i)*4;samples[k]=fbm(i*.065,j*.07)*255;samples[k+1]=noise(i,j)*255;samples[k+2]=fbm(i*.53,j*.041)*255;samples[k+3]=255;
 }
 const marks=new T.DataTexture(samples,256,256);marks.wrapS=marks.wrapT=T.RepeatWrapping;marks.magFilter=T.LinearFilter;marks.minFilter=T.LinearMipmapLinearFilter;marks.generateMipmaps=true;marks.needsUpdate=true;
 for(let m of [bronze,material]){
  m.onBeforeCompile=p=>{
   p.uniforms.patina={value:marks};
   p.vertexShader='varying vec3 timber;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;');
   p.fragmentShader='uniform sampler2D patina;varying vec3 timber;\n'+p.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 v=timber;
    vec2 st=vec2(v.x+v.z*.643,v.y+.21*v.z);
    vec3 grit=texture2D(patina,st*.748).rgb;
    vec3 wood=texture2D(patina,(v.y>8.?st.yx:st)*vec2(.823,.18)+grit.x*.003).rgb;
    float coat=smoothstep(.27,.8,grit.z+grit.r*.288);
    diffuseColor.rgb*=.816+.13*grit.y+.34*wood.b+.131*coat;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.092,.081),.4*(1.-smoothstep(.23,.54,v.y+.26*grit.x)));
    diffuseColor.rgb+=vec3(.08,.048,.024)*smoothstep(.48,.0,v.y)*smoothstep(.69,.84,grit.x);
   `);
  };
 }
 const {parts}=sculpture(g,tideGate,{paint:material,metal:bronze,paper,straw:standard({side:T.DoubleSide})});
 const ins=canvasTex(384,768,(ctx,w,h)=>{
   ctx.textAlign='center';ctx.fillStyle='#f9ce78';ctx.font='bold 224px "KaiTi","SimSun",serif';
   ctx.fillText('潮',192,331);ctx.fillText('生',192,611);
   ctx.strokeStyle='#c88b3c';ctx.lineWidth=4;ctx.strokeRect(13,18,w-26,h-36);
 });
 for(let s of [-1,1]){
  label(g,ins,V(0,9.378,s*.421),.867,1.58,s>0?0:Math.PI,true);
  for(let z of [0,2.09,-2.09]){
   const p=V(s*4.59,0,z).applyQuaternion(g.quaternion).add(g.position),r=z===0?.635:.232;
   ctx.block(p.x-r,p.z-r,p.x+r,p.z+r);
  }
 }
 // Flying sea swallows, each pair of wings flaps around its own shoulder.
 const R=rng(1159),n=29,xyz=[],basis=[];
 for(let j=0;j<n;j++)for(let side of [-1,1]){
  let phase=j*5.1334;
  for(const [a,b,c]of [[0,0,.13],[0,0,-.163],[.31,.092,0],[0,0,-.163],[.33,.065,-.12],[.31,.092,0],[.31,.092,0],[.33,.065,-.12],[.647,.091,-.238],[.0,.015,.163],[.037,.0,-.194],[.097,.006,-.416]]){
    xyz.push(a*side,b,c);basis.push(phase,j/n,j%4);
  }
 }
 const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(xyz,3));m.setAttribute('cycle',new T.Float32BufferAttribute(basis,3));
 const u={time,calling:{value:0},light:{value:1}};
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
    uniform float time,calling,light;attribute vec3 cycle;varying vec3 tint;
    void main(){
      float t=time,q=cycle.x;
      float a=q*.118+t*(.181+cycle.z*.019)+calling*1.71;
      float rad=7.+1.21*cycle.z+3.6*sin(q*3.6);
      float b=sin(1.863*t+q)*.3+sin(q*5.+5.79*t)*.35;
      vec3 p=position*.57;
      p.y+=abs(p.x)*b;
      p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
      p+=vec3(sin(-a)*rad,8.8+cycle.y*7.4+sin(t*.463+q)*2.71+calling*4.,-cos(a)*rad);
      p+=vec3(10.,0.,392.);
      tint=mix(vec3(.018,.035,.057),vec3(.82,.859,.91),light*light)*(.79+.21*cos(q+time*3.1));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'});
 const birds=new T.Mesh(m,mat);birds.frustumCulled=false;scene.add(birds);
 return {update(s){
  lightstation.update(s);
  time.value=s.time;u.light.value=s.daylight;
  u.calling.value=ramp(0,3.7,s.shrineTime)*ramp(11,5,s.shrineTime);
  const d=g.position.distanceTo(s.camera.position);
  g.visible=!!s.preflight||d<364;parts.straw.visible=parts.paper.visible=!!s.preflight||d<90;birds.visible=!!s.preflight||d<190;
 }};
}
