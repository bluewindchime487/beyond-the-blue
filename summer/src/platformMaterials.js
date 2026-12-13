import * as T from 'three'
import {joinery} from './joinery.js'
import {rng,standard} from './core.js'
const grain=`
 uniform sampler2D saltNoise;
 uniform float stationDay;
 varying vec3 stopLocal;
 varying vec3 stopN;
 varying vec3 paintTone;
 void coat(inout vec3 c,float glazeAngle){
  vec3 p=stopLocal,n=abs(stopN);
  vec2 uv=n.x>.69?p.zy:(n.y>.69?p.xz:p.xy);
  vec3 rough=texture2D(saltNoise,uv*.23).rgb-.5;
  vec3 noise=texture2D(saltNoise,uv*1.023).rgb-.5;
  float day=stationDay;
  float plank=float(paintTone.r>paintTone.g*1.48 && paintTone.b<paintTone.g*.8);
  float height=1.-smoothstep(.014,.032,p.y);
  float facing=smoothstep(.65,.942,n.y);
  if(height>.9 && facing>.7 && p.x>1.55){
   // Salt-weathered slabs, receding joints, fine sand and the real tactile strip.
   vec2 k=p.xz+vec2(.01,.6);
   const float pi=3.14159265;
   vec2 st=fract((k-vec2(1.56,0.))/vec2(1.18,1.2));
   vec2 t=min(st,1.-st);
   vec2 fw=fwidth(k);
   vec2 joint=(1.-smoothstep(vec2(.0006),fw+vec2(.0023),t))*(1.-smoothstep(.004,.093,fw));
   float score=max(joint.x,joint.y);
   float stain=texture2D(saltNoise,k*vec2(.33,.064)).r-.5;
   float salt=texture2D(saltNoise,k*vec2(.024,.08)).g-.5;
   float tactile=float(abs(p.x-2.112)<.156);
   if(tactile>.0){
    vec2 q=vec2(p.x-1.962,p.z);
    vec2 q2=fract(q/.30),border=min(q2,1.-q2);
    vec2 dome=(fract(q/.06)-.5)*2.;
    float d=length(dome);
    float view=1.-smoothstep(.003,.024,max(fw.x,fw.y));
    float contact=1.-smoothstep(.21,.49,d);
    float domeShade=1.-smoothstep(.2,.51,length(dome+vec2(.189,.108)));
    float rim=1.-smoothstep(.02,.19,abs(d-.423));
    float dots=1.-smoothstep(.336,.432,d);
    c*=1.+view*(dots*.134+.29*contact-.44*domeShade-.21*rim+.18*dome.y*dots);
    c*=1.-.283*(1.-smoothstep(.005,.022,min(border.x,border.y)))*(1.-smoothstep(.009,.031,fw.y));
   }else{
    c*=(1.-score*.252)*(1.+stain*.102+salt*.129);
   }
   c*=1.+noise.r*.127+rough.r*.082+noise.b*.123;
   float shadow=1.-smoothstep(.0,.612,abs(p.x-5.49));
   c*=1.-.18*shadow*(1.-smoothstep(3.74,4.62,abs(p.z)));
   vec2 m=vec2(p.x-6.248,abs(p.z)-17.351);
   vec2 m1=vec2(p.x-6.827,abs(p.z)-3.314);
   vec2 m2=vec2(p.x-5.756,p.z+4.693);
   vec2 sd=min(min(max(vec2(0.),abs(m)-vec2(.172,1.18)),max(vec2(0.),abs(m1)-vec2(.21,1.07))),max(vec2(0.),abs(m2)-vec2(.178,1.051)));
   float feet=exp(-86.*dot(abs(m)-vec2(.22,1.162),abs(m)-vec2(.22,1.162)));
   c*=1.-.364*exp(-dot(sd,sd)*7.44)-.266*feet;
  }else if(plank>.5){
   float horizontal=float(abs(p.x-5.49)<.1||p.y>2.7||n.y>.61);
   vec2 w=mix(uv.yx,uv,horizontal);
   if(n.y>.68)w=p.zx;
   float line=texture2D(saltNoise,vec2(.28,5.29)*w).r-.5;
   float streak=texture2D(saltNoise,vec2(.11,1.02)*(w+.014*line)).b-.5;
   c*=1.+.146*line+.116*streak+.052*noise.r;
  }else{
   c*=1.+.056*noise.g+.051*rough.r;
  }
  // Warm pools under lamp heads, the ticket hatch, and shaded canopy.
  float ends=1.-smoothstep(.0,4.1,abs(abs(p.z)-19.8));
  float side=1.-smoothstep(.0,3.75,abs(p.x-4.9));
  float centre=1.-smoothstep(2.6,9.2,abs(p.z));
  float pool=max(ends,centre)*side;
  float hatch=(1.-smoothstep(1.43,3.3,abs(p.z-.81)))*(1.-smoothstep(.0,2.9,abs(p.x-5.7)));
  float lit=max(.0,1.-.221*abs(p.y-1.52));
  c+=paintTone*(.318*pool+.385*hatch)*vec3(1.,.578,.231)*lit*(1.-day);
  c+=paintTone*vec3(.113,.137,.16)*(.47+.53*day)*(.27+.73*max(.0,n.x));
  bool seaGreenSeat=p.y>.385&&p.y<1.038&&p.x>5.1&&p.x<7.46&&paintTone.g>paintTone.r*1.82;
  if(plank>.5||seaGreenSeat){
    vec2 natural=n.y>.64?p.zx:n.x>.65?p.zy:p.xy;
    vec3 fibres=grainFactor(boardID,natural,.0);
    c*=mix(vec3(1.),fibres,seaGreenSeat?.748:.88);

    float grazing=pow(1.-clamp(glazeAngle,.0,1.),3.);
    float edge=smoothstep(.361,.48,abs(boardID.y));
    c+=mix(vec3(.086,.079,.054),vec3(.127,.175,.216),grazing)*(.116+.31*edge+.416*grazing)*day;
  }else if(height>.868&&facing>.68&&p.x>1.54&&abs(p.x-2.115)>.157)c*=mix(vec3(1.),plaster(p.xz,.637),.467);
 }`
const clothMotion=`
 float breeze=sin(position.z*1.271+stationTime*2.07+position.x*.744)+.35*sin(4.76*stationTime-position.x*2.77);
 transformed.x+=uv.x*breeze*.162;
 transformed.z+=uv.x*.055*cos(stationTime*2.03+position.z*1.98);
 transformed.y+=uv.x*(.014+.039*breeze*breeze);
`
export function platformMaterials(tex){
 const n=256,data=new Uint8Array(n*n*4),rnd=rng(608998)
 for(let j=0;j<n*n;j++){
  data[j*4]=rnd()*256;data[j*4+1]=rnd()*256;data[j*4+2]=rnd()*256;data[j*4+3]=255
 }
 const tile=new T.DataTexture(data,n,n,T.RGBAFormat)
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.magFilter=T.LinearFilter
 tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.needsUpdate=true
 const uniforms={saltNoise:{value:tile},stationDay:{value:1},stationTime:{value:0}}
 const m=standard({side:T.DoubleSide}),f=standard({side:T.DoubleSide}),cloth=standard({side:T.DoubleSide})
 for(let mat of [m,f]){
  mat.customProgramCacheKey=()=> 'island-stop-wood'
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,uniforms)
   sh.vertexShader='varying vec3 stopLocal;varying vec3 stopN;varying vec3 paintTone;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstopLocal=position;stopN=normal;paintTone=color;')
   sh.fragmentShader=grain+'\n'+sh.fragmentShader.replace('#include <opaque_fragment>','coat(outgoingLight,abs(dot(normalize(vViewPosition),normal)));\n#include <opaque_fragment>')
   joinery(sh,true,true)
  }
 }
 cloth.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='uniform float stationTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+clothMotion)
 }
 const pane=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.136,shininess:74,side:T.DoubleSide,depthWrite:false})
 const print=new T.MeshBasicMaterial({map:tex,alphaTest:.27})
 const bulbs=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const hands=new T.MeshBasicMaterial({vertexColors:true})
 const leaves=standard({side:T.DoubleSide})
 return {m,f,cloth,pane,print,bulbs,hands,leaves,update(s){
  const d=s.daylight??1
  uniforms.stationDay.value=d;uniforms.stationTime.value=s.time
  print.color.setRGB(.651+.349*d,.551+.449*d,.413+.587*d)
  bulbs.color.setRGB(2.072-.976*d,1.671-.588*d,1.036-.161*d)
 }}
}
