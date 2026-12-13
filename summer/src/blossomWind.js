import * as T from 'three';
import {V,rng,limit,ramp} from './core.js';
import {roses} from './roseGeometry.js';
// Three staggered, curved streams of petals. Their endpoint is a position in
// space. Looking back over one's shoulder shows the petals flying inland.
const wind=`
uniform float now,story,gain;
uniform vec3 nearP,source,forward,sun;
attribute vec3 rest;
attribute vec4 wind;
varying vec3 dye;
varying vec2 st;
varying float phase;
const float pi=3.1415926536;
const float TAU=6.2831853072;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
vec3 fly(vec3 v,vec3 angles){
 v.xy=rot(angles.z)*v.xy;
 v.zy=rot(angles.x)*v.zy;
 v.xz=rot(angles.y)*v.xz;
 return v;
}
void main(){
 vec3 side=normalize(cross(forward,vec3(0.,1.,0.)));
 float o=wind.x*TAU;
 float r=wind.y;
 float seed=wind.z;
 float gust=wind.w;
 float fate=fract(173.16*seed+21.76*r);
 float pass=13.78+4.83*gust+2.47*rest.x+.43*sin(r*8.13)+.312*fate;
 float duration=pass-(8.693+rest.x*3.23+r*1.96);
 float u=(story-pass)/duration+1.;
 float x=clamp(u,.0,1.);
 float after=max(u-1.,0.);
 // Ease out of the body, carry a continuous velocity through the eye plane.
 float k=x*x*(2.531-1.531*x)+after*(.469+.196*after);
 float arch=sin(pi*x);
 float near=smoothstep(.63,1.,x);
 float radius=(.241+gain*(.201+pow(r,.641)*1.33));
 radius+=gain*1.079*abs(u-1.);
 float meridian=3.72*wind.w+.59*now;
 float t=o+.53*now*(.43+fate*.66)+.336*sin(meridian+3.14*seed);
 vec3 start=source-side*rest.x*76.+forward*rest.z*63.+vec3(0.,rest.y*58.,0.);
 vec3 pos=mix(start,nearP,k);
 float spin=-.49+gust*.58;
 float swath=sin(o*.33+u*3.69+gust*1.713);
 pos+=side*(arch*(12.*swath-6.7*sin(2.51*x+4.*gust))+cos(t)*radius*x);
 pos.y+=arch*(17.+12.*r+2.*swath)+sin(t)*radius*x*.647;
 pos.y+=.76*x*sin(.45*now+32.*seed)+.24*near;
 pos.y+=-1.27*after*after+after*2.274*cos(.95*now+2.92*seed);
 pos+=side*after*3.929*sin(t*.65+2.1*seed);
 pos+=forward*x*.67*sin(1.59*now+seed*14.);
 float speed=(1.54+1.25*seed);
 vec3 angles=vec3(speed*.74*now+sin(now*1.97+o)*1.16+39.*fate,
                  o+2.23*sin(.953*now+.72*t+seed*3.6)+speed*.29*now,
                  2.93*r+o+.592*now+.97*sin(.89*now+o+3.*seed));
 float width=(.031+fate*.069+seed*.021)*(.876+.236*gain);
 width*=smoothstep(-.05,.32,u)*(1.-smoothstep(1.34,1.862,u));
 width*=1.+1.09*(1.-near);
 // Keep a clear eye box and bound the angular size of each nearby petal.
 float d=distance(pos,cameraPosition);
 width=min(width,.032*d)*smoothstep(.54,1.48,d);
 vec3 eye=(viewMatrix*vec4(pos,1.)).xyz;
 float rimSpace=smoothstep(.075,.32,length(eye.xy)/max(1.,-eye.z));
 width*=mix(.36+.64*rimSpace,1.,smoothstep(2.,13.,d));
 if(width<.00004){gl_Position=vec4(9.,8.,2.,1.);return;}
 vec3 N=normalize(fly(normal,angles));
 vec3 loc=pos+width*fly(position,angles);
 gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
 vec3 view=normalize(cameraPosition-pos);
 float facing=abs(dot(N,view));
 float rim=pow(max(.0,1.-facing),2.4);
 float wax=pow(clamp(dot(reflect(-sun,N),view),0.,1.),27.);
 vec3 warm=vec3(1.16,.077,.154),ruby=vec3(.673,.009,.079);
 vec3 c=mix(ruby,warm,smoothstep(.03,.46,seed));
 c=mix(c,vec3(1.23,.341,.372),smoothstep(.37,.731,seed));
 c=mix(c,vec3(1.23,.964,.821),smoothstep(.69,.963,seed));
 if(fate>.86)c=mix(vec3(1.10,.186,.026),vec3(1.218,.694,.232),seed);
 float light=.471+.421*abs(dot(sun,N))+.198*max(0.,N.y);
 dye=c*(light+.177*fate)+vec3(1.,.54,.310)*rim*.253+vec3(1.26,.91,.756)*wax*.937;
 st=uv;phase=o;
}`;
const filament=`
varying vec3 dye;varying vec2 st;varying float phase;
void main(){
 vec2 v=clamp(st,vec2(0.),vec2(1.));
 float edge=pow(abs(v.x*2.-1.),5.);
 float rib=(v.x-.5)*2./(.83+.47*v.y)+.034*sin(7.*v.y+phase);
 float fine=1.-smoothstep(.011,.064,fwidth(rib));
 float veins=pow(max(.0,.5+.5*cos(37.*rib+sin(4.*v.y+phase))),8.)*fine;
 float mid=(1.-smoothstep(.002,.040,abs(rib)))*fine;
 vec3 pigment=dye*(.923+.108*v.y-.142*veins-.097*mid+.204*edge);
 pigment+=vec3(.18,.113,.073)*pow(1.-v.y,5.);
 gl_FragColor=vec4(clamp(pigment,vec3(.002),vec3(2.7)),1.);
}`;
export function petalCurrent(scene,seed){
 const rand=rng(6181);
 const flock=new T.Group();flock.name='逆光 · 掠过耳畔的花';scene.add(flock);
 const u={now:{value:0},story:{value:50},nearP:{value:V()},forward:{value:V()},source:{value:V()},sun:{value:V(.5,.2,.76)}};
 for(let j=0;j<6;j++){
   const lod=[1,1,1,2,2,3][j],count=[1320,1280,1440,337,256,104][j],gain=[8.31,5.61,12.1,2.19,1.35,.676][j];
   const base=roses[j%3][lod];
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(base.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(base.n,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(base.t,2));g.setIndex(base.i);
   let pa=[],attr=[];
   for(let i=0;i<count;i++){
     const k=3*Math.floor(rand()*seed.points.length/3);
     pa.push(seed.points[k],seed.points[k+1],seed.points[k+2]);
     attr.push(rand(),rand(),rand(),rand());
   }
   g.setAttribute('rest',new T.InstancedBufferAttribute(new Float32Array(pa),3));
   g.setAttribute('wind',new T.InstancedBufferAttribute(new Float32Array(attr),4));
   const m=new T.ShaderMaterial({uniforms:{...u,gain:{value:gain}},vertexShader:wind,fragmentShader:filament,side:T.DoubleSide});
   const low=roses[j%3][j<3?0:j<5?1:2],light=new T.InstancedBufferGeometry();
   light.setAttribute('position',new T.Float32BufferAttribute(low.p,3));
   light.setAttribute('normal',new T.Float32BufferAttribute(low.n,3));
   light.setAttribute('uv',new T.Float32BufferAttribute(low.t,2));light.setIndex(low.i);
   light.setAttribute('rest',g.attributes.rest);light.setAttribute('wind',g.attributes.wind);
   const o=new T.Mesh(g,m);o.userData.full=g;o.userData.light=light;o.frustumCulled=false;o.layers.set(1);o.userData.max=count;flock.add(o);
 }
 let last=-100,was=0;
 return (s,focus)=>{
   const t=s.whaleStory??s.skyT;flock.visible=t>=6.96&&t<27.4&&s.flowerWind!==0;
   if(!flock.visible)return;
   u.now.value=s.time;u.story.value=t;u.source.value.copy(focus);
   const point=u.nearP.value;
   const elapsed=s.time-last,eye=s.camera.position;
   if(elapsed<0||elapsed>.55||Math.abs(was-t)>.87||point.distanceToSquared(eye)>35*35)point.copy(eye);
   else point.lerp(eye,1-Math.exp(-elapsed*2.36));
   last=s.time;was=t;
   u.forward.value.subVectors(point,focus).setY(0);
   if(u.forward.value.lengthSq()<.09)u.forward.value.set(0,0,-1);
   else u.forward.value.normalize();
   u.sun.value.copy(s.sun);
   for(const o of flock.children){
     o.geometry=(s.fast||s.quality<2)?o.userData.light:o.userData.full;
     o.geometry.instanceCount=Math.ceil(o.userData.max*(s.cpu?.109:s.fast?[.179,.294,.354][Math.min(2,s.budget)]||.354:[.414,.576,.782,.99][s.quality]));
   }
 };
}
