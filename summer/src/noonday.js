import * as T from 'three';
import {V,ramp} from './core.js';
import {meshData} from './craft.js';
import {noon} from './noon.js';

// Sunward face of the first old camphor on the left. Measured on the
// 12-sided stem, on the straight strip between two buttress roots.
export const perch=V(-4.369,21.029,-68.3764);
const barkNormal=V(.6423,.0028,.7664).normalize();
// Chitin gets a warm reflection from a canopy opening at the left and
// a broad cool reflection from the sky. Only the membrane transmits light.
// The wing's thin-film colour follows the view as the hinge opens.
const shellVertex=/*glsl*/`
 varying vec3 surface,world,N,pigment;
 void main(){
   surface=position;
   world=(modelMatrix*vec4(position,1.)).xyz;
   N=transpose(mat3(viewMatrix))*normalMatrix*normal;
   pigment=color;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const shellFragment=/*glsl*/`
 varying vec3 surface,world,N,pigment;
 uniform float daylight,mode,song,glaze;
 void main(){
   vec3 V=normalize(cameraPosition-world);
   vec3 n=normalize(N);
   if(dot(n,V)<.0)n=-n;
   float view=max(.0,dot(V,n));
   vec3 beam=normalize(vec3(-.158,.844,.631));
   vec3 fill=normalize(vec3(.851,.14,-.397));
   float sky=.5+.5*n.y;
   float honey=max(.0,dot(beam,n));
   float edge=pow(1.-view,3.);
   float wet=pow(max(.0,dot(normalize(V+beam),n)),43.);
   float rim=pow(max(.0,dot(normalize(V+fill),n)),13.);
   vec3 key=vec3(1.19,.978,.674);
   vec3 blue=vec3(.284,.736,1.);
   vec3 c=pigment*(vec3(.14,.19,.164)+key*honey*.76+blue*sky*.391);
   c+=key*(wet*.349+.04*honey*honey)+blue*(.177*rim+.067*edge);
   float alpha=1.;
   if(mode>1.5){
      float r=1.-view;
      vec3 bottom=normalize(vec3(.31,-.87,.54));
      float pool=pow(max(0.,dot(n,bottom)),2.);
      c=mix(vec3(.321,.046,.006),vec3(1.41,.541,.032),pool+.54*r);
      c+=.561*vec3(1.,.77,.16)*smoothstep(.32,.819,r);
      c+=vec3(.264,.087,.014)*smoothstep(.35,.92,sky);
      c+=vec3(2.31,1.84,1.49)*pow(max(.0,dot(normalize(V+beam),n)),118.);
      c+=blue*.39*rim+key*.627*wet;
   }else if(mode>.5){
      float span=surface.x*9.;
      vec3 tint=.62+.38*cos(8.44*view+vec3(.73,2.39,4.68)+span*3.4+.98*song+surface.y*54.);
      c=mix(pigment,pigment*tint,.74)+.432*wet*key+.45*rim*blue;
      c=mix(vec3(.714,.419,.146),c,smoothstep(.022,.73,span));
      alpha=glaze*(.18+.18*edge+.129*span+.113*honey+.28*wet);
   }
   c*=mix(vec3(.112,.225,.331),vec3(.997,.947,.855),daylight);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`;
export function firstSong(parent){
 const geometry=meshData(noon);
 const u={daylight:{value:1},song:{value:0},glaze:{value:1}};
 const layer=mode=>{
    const glass=mode===1;
    const m=new T.ShaderMaterial({uniforms:{...u,mode:{value:mode}},
     vertexShader:shellVertex,fragmentShader:shellFragment,vertexColors:true,
     transparent:glass,depthWrite:!glass,side:T.DoubleSide});
    m.forceSinglePass=true;return m;
 };
 const lacquer=layer(0),silk=layer(1);
 const root=new T.Group(),bug=new T.Group();
 root.position.copy(perch);root.quaternion.setFromUnitVectors(V(0,0,1),barkNormal);
 root.name='初蝉 · 一秒钟的寂静';
 root.add(bug);parent.add(root);
 const tissue=(base,g,m)=>{
   const o=new T.Mesh(g,m);o.receiveShadow=true;base.add(o);return o;
 };
 const belly=tissue(bug,geometry.belly,lacquer);
 tissue(bug,geometry.body,lacquer);
 const wings=[-1,1].map(sign=>{
   const socket=new T.Group(),wing=new T.Group();
   socket.position.set(sign*.0082,.019,.041);
   socket.scale.set(sign,1,1);
   wing.scale.y=-1;
   socket.add(wing);bug.add(socket);
   tissue(wing,geometry.glass,silk);tissue(wing,geometry.veins,lacquer);
   return wing;
 });
 // Sap is the beginning of amber. The pendant drop stays behind when
 // the cicada rises. The reflected glint makes the small perch legible.
 const resin=layer(2);
 const curve=[[0,-1],[.46,-.882],[.839,-.59],[.973,-.169],[.89,.28],[.56,.811],[.411,1.326],[.331,2.096],[.25,2.41],[0,2.68]];
 const bead=new T.LatheGeometry(curve.map(([x,y])=>new T.Vector2(x,y)),18);
 for(const [x,y,a,b,z] of [[.064,-.071,.0108,.0122,-.164],[.051,-.051,.0039,.0031,-.067],[.084,-.047,.0023,.0022,-.186]]){
   const drop=tissue(root,bead,resin);
   drop.scale.set(a,b,a);drop.position.set(x,y,a*.168);drop.rotation.z=z;
 }
 const path=new T.CatmullRomCurve3([
   V(),V(.014,.154,.253),V(.597,.35,.737),V(1.57,.796,1.388),
   V(2.02,1.43,2.68),V(1.143,2.15,3.92),V(-.238,2.126,4.29),
   V(-.63,1.567,3.42),V(.367,.59,2.16),V(.448,-.018,.95),V(.074,-.098,.293),V()
 ]);
 const rest=new T.Quaternion().setFromAxisAngle(V(0,0,1),-.087);
 const up=V(0,1,0),p=V(),n=V(),q=new T.Quaternion();
 const unitZ=V(0,0,1);
 return s=>{
   const dist=root.position.distanceToSquared(s.camera.position);
   root.visible=dist<14*14;
   if(!root.visible)return;
   const age=s.cicadaTime??Infinity;
   const phase=ramp(1.33,1.72,age)*ramp(8.78,8.43,age);
   const t=Math.max(0,Math.min(1,(age-1.49)/7.16));
   const call=.5+.5*Math.sin(2.353*s.time+.63*Math.sin(3.14*s.time));
   const opening=age<1.4 ? ramp(0,1.4,age) : 0;
   const pulse=(1-phase)*(.047+.77*call**3)*s.daylight;
   bug.position.set(0,0,0);bug.quaternion.copy(rest);
   if(t>0&&t<1){
     path.getPoint(t,bug.position);
     path.getPoint(Math.max(0,t-.001),p);
     path.getPoint(Math.min(1,t+.001),n);
     n.sub(p).normalize();bug.quaternion.setFromUnitVectors(up,n);
     bug.quaternion.multiply(q.setFromAxisAngle(up,-.57*Math.sin(8.6*t)));
     bug.quaternion.slerp(rest,1.-ramp(0,.063,t)*ramp(1,.934,t));
   }
   bug.position.z+=.0008;
   bug.quaternion.multiply(q.setFromAxisAngle(unitZ,.033*pulse));
   belly.scale.y=1+.069*pulse*Math.sin(48.*s.time);
   const lift=-1.438+1.39*phase+.067*opening+.012*pulse;
   const beat=(.021*pulse+.795*phase)*Math.sin(63.1*s.time);
   for(let i=0;i<2;i++){
     wings[i].rotation.set(.775-.86*phase,beat+.032+.105*phase*(i?1:-1),lift,'ZYX');
   }
   u.glaze.value=.94-.311*phase;
   u.daylight.value=s.daylight;u.song.value=pulse;
 };
}
