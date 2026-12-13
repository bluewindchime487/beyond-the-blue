import * as T from 'three';
import {V,limit} from './core.js';

// The two sides are formed in the image plane. Coverage is integrated over
// the pixel rather than switching to GL lines as a wire recedes into the sky.
export function cableFinish(){
 const material=new T.ShaderMaterial({
   uniforms:{pixelH:{value:900},day:{value:1},amber:{value:0}},
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
   uniform float pixelH;
   attribute vec3 tangentAt;
   attribute float halfGauge;
   varying vec3 contour;
   void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    vec4 clip=projectionMatrix*mv;
    vec3 d=mat3(modelViewMatrix)*tangentAt;
    vec2 t=d.xy*clip.w+mv.xy*d.z;
    vec2 perpendicular=vec2(-t.y,t.x)*inversesqrt(max(dot(t,t),1.e-10));
    float h=max(1.,pixelH),depth=max(.035,clip.w),range=length(mv.xyz);
    float width=abs(halfGauge)*.5*h*projectionMatrix[1][1]/depth;
    float bound=mix(.43,.055,smoothstep(13.,92.,range));
    float core=max(bound,width),side=sign(halfGauge)*(core+.79);
    vec2 aspect=vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
    clip.xy+=perpendicular*side*aspect*depth*(2./h);
    contour=vec3(side,core,1.-smoothstep(97.,145.,range));
    gl_Position=clip;
   }`,
   fragmentShader:`
   uniform float day,amber;
   varying vec3 contour;
   void main(){
    float d=abs(contour.x);
    float coverage=clamp(contour.y+.5-d,0.,1.)-max(0.,.5-contour.y-d);
    vec3 ink=mix(vec3(.003,.006,.015),vec3(.026,.045,.061),day);
    ink+=amber*vec3(.032,.012,.006);
    float face=clamp(contour.x/max(.25,contour.y),-1.,1.);
    float rim=exp(-16.*(face+.58)*(face+.58));
    float detail=smoothstep(.61,1.78,contour.y);
    ink*=1.-detail*(.27+.31*face);
    ink+=vec3(.047,.057,.064)*rim*day*detail;
    gl_FragColor=vec4(ink,coverage*contour.z);
    #include <colorspace_fragment>
   }`
 });
 material.forceSinglePass=true;
 return material;
}
export function cableBundle(){
 const vertices=[],tangents=[],sizes=[],indices=[],wires=[];
 function span(a,b,sag,radius,kind){
   const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
   const m=Math.ceil(limit(L*1.95,13,36));
   const at=t=>{
     const p=a.clone().lerp(b,t);
     p.y-=4*sag*t*(1.-t);
     return p;
   };
   for(let i=0;i<=m;i++){
     const t=i/m,p=at(t),j=sizes.length;
     for(const s of [-1,1]){
       vertices.push(p.x,p.y,p.z);sizes.push(s*radius);
       tangents.push(dx,b.y-a.y+(8*t-4)*sag,dz);
     }
     if(i)indices.push(j-2,j-1,j+1,j-2,j+1,j);
   }
   wires.push({a,b,sag,radius,kind});
   return at;
 }
 function draw(scene,ctx,material){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   g.setAttribute('tangentAt',new T.Float32BufferAttribute(tangents,3));
   g.setAttribute('halfGauge',new T.Float32BufferAttribute(sizes,1));
   g.setIndex(indices);g.computeBoundingSphere();
   const o=new T.Mesh(g,material);o.name='Utility · copper and telephone drops';
   scene.add(o);ctx.region.add(o,147,-1,false);
 }
 return {span,draw,wires};
}
