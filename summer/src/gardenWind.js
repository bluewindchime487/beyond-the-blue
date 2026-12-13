import * as T from 'three';
import {V,col} from './core.js';
import {herbarium} from './gardenHerbarium.js';

// All of the flowers share this compact interleaved format. Position is stored
// at 40 micrometres, normals are signed bytes and each leaf has its own UVs.
export function specimen(kind,lod){
 const [n,raw]=herbarium[kind][lod],s=atob(raw),b=new Uint8Array(s.length);
 for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
 const g=new T.InstancedBufferGeometry(),p=new Float32Array(n*3),normal=new Int8Array(n*3);
 const ink=new Uint8Array(n*4),uv=new Uint8Array(n*2),d=new Int16Array(b.buffer);
 for(let i=0;i<n;i++){
   const j=14*i;
   for(let a=0;a<3;a++){p[i*3+a]=d[i*7+a]*.00004;normal[i*3+a]=b[j+6+a]}
   uv[i*2]=b[j+9];uv[i*2+1]=b[j+10];
   ink[i*4]=b[j+11];ink[i*4+1]=b[j+12];ink[i*4+2]=b[j+13];ink[i*4+3]=kind;
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true));
 g.setAttribute('pigment',new T.BufferAttribute(ink,4));
 g.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer,14*n),1));return g;
}
export function weather(){
 const u={now:{value:0},breeze:{value:.9},skyDay:{value:1},honey:{value:0},mist:{value:.00077},fogTint:{value:col(0xabecff)},
  sunAxis:{value:V()},rainfall:{value:0},pixelH:{value:900}};
 return {u,update(s){
  u.now.value=s.time;u.breeze.value=(s.wind??.51)*1.78;u.skyDay.value=s.daylight;u.honey.value=s.warmth;u.fogTint.value.copy(s.fog);
  u.mist.value=s.density;u.sunAxis.value.copy(s.sun);u.rainfall.value=s.rain??0;u.pixelH.value=s.pixelH??900;
 }};
}
export const air=`
uniform float now,breeze,skyDay,honey,mist,rainfall,pixelH;
uniform vec3 fogTint,sunAxis;
float zephyr(vec3 root,float seed){
 float k=.43*root.x+.71*root.z;
 float pulse=sin(k-now*1.83+.72*sin(.38*root.x-.27*root.z-.49*now));
 float surge=sin(.274*root.x+.207*root.z-now*.69+.3);
 return breeze*(.489+.26*surge+.556*pulse+.152*sin(2.1*k-3.02*now+seed)+.078*sin(now*4.46+seed*4.));
}
mat2 turn(float a){
 float x=cos(a),y=sin(a);return mat2(x,y,-y,x);
}
`;
// The camera and the sun use the identical deformation. Root stiffness, stem
// bending, head weight and flutter on each petal act on separate scales.
export const plantVertex=air+`
attribute vec3 root,dye;
attribute vec4 stature;
attribute vec4 pigment;
varying vec3 vDye,vPoint,vNormal;
varying vec2 chart;
varying vec4 vInk;
varying vec3 layer;
void grow(out vec3 pos,out vec3 N){
 float height=stature.x,phi=stature.z;
 float seed=phi*1.337+.56*root.z;
 float gust=zephyr(root,seed);
 mat2 yaw=turn(phi+.051*gust);
 vec3 v=position;
 float tissue=pigment.x;
 float floral=step(1.5,tissue)*(1.-step(14.5,tissue));
 float blade=step(15.5,tissue);
 float spring=mix(.082,.229,blade);
 float flex=clamp(v.y,0.,1.11);
 float flutter=sin(4.63*now+seed*2.77+pigment.z*.132);
 float sway=gust*spring+stature.w;
 float tilt=.648*gust*spring+.084*cos(.83*seed)+.055*breeze*sin(now*1.44+root.x-.29*root.z);
 float petal=step(1.5,tissue)*(1.-step(6.5,tissue));
 float leaf=1.-step(.35,abs(tissue-1.));
 float fluttering=(.0038*petal+.012*leaf+.022*blade)*uv.y*uv.y*flutter*breeze;
 vec3 n=normal;
 v.xz=yaw*v.xz*stature.y;
 n.xz=yaw*n.xz;
 v.y+=fluttering;
 n.y*=stature.y;
 v.xz+=vec2(sway,tilt)*flex*flex;
 v.y-=.41*(sway*sway+tilt*tilt)*flex*flex*flex;
 n.y-=dot(n.xz,vec2(sway,tilt))*2.*flex;
 n.xz+=fluttering*vec2(3.,4.);
 pos=root+v*height;
 N=normalize(n+vec3(.0,.0001,.0));
 vPoint=pos;vNormal=N;chart=uv;
 vDye=dye;vInk=vec4(tissue,pigment.y/180.,pigment.z/255.,pigment.w);
 layer=vec3(flex,seed,gust);
}
`;
export function pairedMaterial(u,transform,frag,depth='',opts={}){
 const uniforms=Object.assign(T.UniformsUtils.clone(T.UniformsLib.lights),u);
 const color=new T.ShaderMaterial({
   uniforms,lights:true,side:T.DoubleSide,shadowSide:T.DoubleSide,...opts,
   vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   `+transform+`
   void main(){
    vec3 q,N;grow(q,N);
    vec4 worldPosition=vec4(q,1.);
    vec3 transformedNormal=mat3(viewMatrix)*(dot(N,sunAxis)<0.?-N:N);
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*viewMatrix*worldPosition;
   }`,
   fragmentShader:`
   #include <common>
   #include <packing>
   #include <lights_pars_begin>
   #include <shadowmap_pars_fragment>
   #include <shadowmask_pars_fragment>
   `+air+frag
 });
 const shadow=new T.ShaderMaterial({
   uniforms:u,side:T.DoubleSide,
   vertexShader:transform+`
   void main(){
     vec3 q,N;grow(q,N);
     gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
   }`,
   fragmentShader:`
   #include <packing>
   `+depth+`
   void main(){
     `+(depth?'if(trim())discard;':'')+`
     gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
   }`
 });
 return {color,shadow};
}
export const sunlight=`
vec3 lightSheet(vec3 rgb,vec3 N,vec3 V,float shadow,float petal,float moisture){
 N=faceforward(N,-V,N);
 float cosine=dot(N,sunAxis);
 float diffuse=max(.0,cosine),through=max(.0,-cosine);
 float viewLight=pow(max(.0,-dot(V,sunAxis)),3.);
 float fresnel=pow(1.-abs(dot(N,V)),3.);
 float shine=pow(max(0.,dot(normalize(V+sunAxis),N)),35.);
 vec3 gold=mix(vec3(1.04,1.,.925),vec3(1.36,.623,.272),honey);
 vec3 sky=mix(vec3(.209,.284,.378),vec3(.366,.448,.512),N.y*.5+.5);
 sky+=petal*vec3(.055,.049,.063);
 float wrap=.083+.757*diffuse+.142*through;
 vec3 transmission=mix(vec3(1.13,.948,.44),vec3(1.16,.81,.784),petal)*(.364+.222*petal+.481*viewLight)*through;
 vec3 back=(rgb*gold*(wrap+transmission)+gold*shine*(.06+.103*moisture)+fresnel*(.044+.106*viewLight)*gold)*shadow;
 vec3 warm=rgb*sky+back;
 warm+=rgb*vec3(.017,.04,.037)+vec3(.006,.014,.021);
 vec3 cold=rgb*mix(vec3(.068,.116,.226),vec3(.132,.196,.349),petal);
 cold+=vec3(.008,.014,.036)+vec3(.045,.078,.104)*fresnel*through;
 return mix(cold,warm,skyDay);
}
`;
const petals=sunlight+`
varying vec3 vDye,vPoint,vNormal;
varying vec2 chart;
varying vec4 vInk;
varying vec3 layer;
float stripe(float p,float k){return 1.-smoothstep(k*.45,k+fwidth(p),abs(p));}
void main(){
 vec3 N=normalize(vNormal);
 vec3 eye=cameraPosition-vPoint;
 vec3 V=normalize(eye);
 float d=length(eye);
 float x=chart.x*2.-1.,v=chart.y;
 float family=vInk.x,value=vInk.y,t=vInk.z;
 float petal=step(1.5,family)*(1.-step(8.5,family))+step(9.5,family)*(1.-step(14.5,family));
 float moist=rainfall*.912;
 float near=1.-smoothstep(.026,.116,max(fwidth(x)*.67,fwidth(v)));
 vec3 rgb=vDye;
 if(family<1.5||abs(family-9.)<.35||abs(family-15.)<.35){
   float glint=.5+.5*sin(layer.y*1.27+1.68*t);
   rgb=mix(vec3(.032,.205,.067),vec3(.193,.416,.054),t*.59+.34*glint);
   if(vInk.w>3.5)rgb*=vec3(.69,.879,1.26);
   if(family<.5)rgb=mix(vec3(.061,.154,.039),vec3(.183,.317,.049),layer.x);
   else if(family<1.5||family>14.5){
     float vein=abs(fract(v*6.22-abs(x)*1.642+v*v*.921+.216*x*x+.033*sin(x*8.))-.5);
     float lines=1.-smoothstep(.012,.061+fwidth(vein),vein);
     float rib=stripe(x,.026);
     rgb*=.847+.195*v+.096*abs(x)+.041*sign(x);
     rgb=mix(rgb,rgb*1.62+vec3(.124,.09,.016),near*min(1.,.74*rib+.235*lines));
     rgb+=vec3(.004,.014,.004)*near*cos(51.*x+v*7.);
     moist+=.412;
   }
   rgb*=.305+.687*smoothstep(.04,.946,layer.x);
 }else if(family<6.5||abs(family-10.)<.35){
   float root=1.-smoothstep(.052,.767,v);
   float ankle=1.-smoothstep(.14,.29,v);
   float rim=smoothstep(.846,1.,v);
   float stria=x*(18.6+9.*t)+.7*sin(v*4.4+x*4.33);
   float veins=sin(stria)+.48*sin(stria*2.71+.611*v)+.227*cos(stria*5.18);
   rgb*=mix(vec3(1.12,.935,.885),vec3(.928,.981,1.13),t);
   if(family<2.5||family>9.5){
    vec3 throat=mix(rgb*vec3(.737,.186,.227),vec3(.996,.547,.244),.432*rgb.g);
    rgb=mix(rgb,throat,.786*root);
    rgb=mix(rgb,vec3(1.197,.84,.96),rim*.184+.079*smoothstep(.491,.993,abs(x)));
    rgb*=.979+.174*v-.185*root;
    if(family>9.5)rgb*=vec3(.965,.47,.53);
   }else if(family<3.5){
    rgb=mix(rgb,vec3(.59,.018,.052)+rgb*.258,root*.712);
    rgb+=vec3(.241,.191,.139)*rim*.448;
    rgb*=.953+.136*abs(x);
   }else if(family<4.5){
    rgb=mix(rgb,vec3(.93,.425,.045),.632*root);
    rgb*=.873+.244*v;
   }else if(family<5.5){
    float sector=fract(5.*chart.x+.5)-.5;
    float stripe=1.-smoothstep(.023,.077+pow(1.-v,2.)*.76,abs(sector));
    float light=max(1.-smoothstep(.49,.893,v),.87*stripe*(1.-smoothstep(.6,1.043,v)));
    rgb*=.997+.088*cos(chart.x*62.83)+.061*near*cos(chart.x*282.7);
    rgb=mix(rgb,vec3(1.09,1.,.976),light);
    rgb*=.641+.445*v;
    rgb+=vec3(.143,.161,.174)*smoothstep(.927,1.,v);
   }else{
    rgb=mix(rgb,vec3(.813,.988,1.092),.077+.412*root);
    rgb*=mix(vec3(.801,.973,1.28),vec3(1.42,.879,1.086),t);
    rgb+=vec3(.071,.033,.125)*rim;
   }
   rgb*=1.+near*(.064*veins+.067*stripe(x,.024))*(.42+.58*root);
   rgb*=1.-.147*ankle;
 }else if(family<8.5){
   rgb=mix(vec3(.854,.159,.004),vec3(1.22,.784,.049),clamp(v*.76+t*.38+.14,.0,1.));
   if(family>7.5)rgb*=vec3(.906,.576,.586);
 }else{
   rgb=family<11.5?vec3(1.07,.784,.276):vec3(.992,1.03,1.112);
 }
 float direct=getShadowMask();
 float high=clamp(layer.x,.0,1.);
 float ambient=.926+.077*high+.104*sin(.44*vPoint.x-.178*vPoint.z+now*.487);
 vec3 light=lightSheet(rgb*value*ambient,N,V,direct,petal,moist);
 if(vInk.w>4.5&&family>1.5){
   float central=step(10.5,family);
   float aura=max(central,1.-smoothstep(.0,.491,v));
   float dusk=1.-smoothstep(.087,.871,skyDay);
   float fire=(.71+.29*sin(.95*now+.61*layer.y));
   vec3 neon=mix(vec3(.103,.197,.995),vec3(.319,1.63,2.47),aura);
   if(family>5.5&&family<6.5||central>.5){
      light=mix(light,light+neon*fire*(.286+.771*aura),dusk);
      light+=neon*.132*aura;
   }
 }
 float haze=d*mist;
 gl_FragColor=vec4(mix(fogTint,light,exp(-haze*haze)),1.);
 #include <colorspace_fragment>
}
`;
export function flowerMaterial(u){return pairedMaterial(u,plantVertex,petals)}
