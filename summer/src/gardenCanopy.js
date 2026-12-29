import * as T from 'three';
import {V,rng,tau,canvasTex,limit,UP} from './core.js';
import {leafMask} from './gardenLight.js';
import {pairedMaterial,air} from './gardenWind.js';

// Cut four different branch silhouettes at runtime. R encodes the way a
// blade folds, G the colour of that flush, B the light on its parent twig.
// They use the same atlas in the moving canopy, reflections and sun pass.
function silhouettes(){
 const r=rng(16018);
 const map=canvasTex(1024,1024,g=>{
   const paint=(v,b,h)=>'rgb('+Math.floor(255*v)+','+Math.floor(255*b)+','+Math.floor(255*h)+')';
   function stem(x,y,X,Y,width){
     g.strokeStyle='rgb(57,39,14)';g.lineWidth=width;
     g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
   }
   function blade(x,y,b,L,w,light,warm,spray){
      g.save();g.translate(x,y);g.rotate(b);
      const l=.41*L;
      g.fillStyle=paint(light,warm,spray);
      g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(l,-w,L*.62,-w*.88,L,0);
      g.bezierCurveTo(L*.669,w*.83,l,w*.92,0,0);
      g.fill();
      g.fillStyle=paint(light*1.17,warm,spray);
      g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(l,-w,L*.62,-w*.88,L,0);
      g.quadraticCurveTo(l,-.18*w,0,0);g.fill();
      g.restore();
   }
   for(let j=0;j<4;j++){
     g.save();g.translate((j%2+.5)*512,(Math.floor(j/2)+.5)*512);
     // Alternating laterals, not a circle of evenly spaced tips. The
     // blades at each end are smaller, younger and more translucent.
     const shoots=[];
     const root=119+31*r();
     const tip=(j===1?.32:j===0?-.28:.09)*116;
     stem(0,root,tip,-153,3);
     for(let k=0;k<19;k++){
       const side=k%2?-1:1,dist=(k+r()*.8)/19;
       const reach=(.53+.47*Math.sin(Math.PI*(.17+.77*dist)))*(113+r()*61);
       const x=tip*dist+side*reach*(k<16?1:.64);
       const y=128-dist*299+(r()-.61)*61;
       const px=tip*dist*.83,py=root-(root+153)*dist*.79;
       const hx=px*.49+x*.51,hy=py*.63+y*.37;
       stem(px,py,hx,hy,2.42);stem(hx,hy,x,y,1.8);
       const flush=.18+.54*r()+.11*dist,reflect=.21+.59*r();
       for(let a=0;a<5;a++){
         const f=(a+.38+.56*r())/5;
         const X=px+(x-px)*f;
         const Y=py+(y-py)*f;
         const A=Math.atan2(y-py,x-px)+((a%2?1:-1)*(.31+1.08*r()));
         const extent=23+r()*35;
         let u=X+Math.cos(A)*extent,v=Y+Math.sin(A)*extent;
         const bound=Math.max(1,Math.abs(u)/192,Math.abs(v)/201);
         u/=bound;v/=bound;
         stem(X,Y,u,v,1.25);
         shoots.push([X,Y,u,v,flush+.19*(r()-.5),reflect+.18*(r()-.5)]);
       }
     }
     for(const [x,y,u,v,flush,warm]of shoots){
       const b=Math.atan2(v-y,u-x);
       for(let i=0;i<11;i++){
         const t=(i+.6*r())/11,s=i%2?-1:1;
         const a=b+s*(.41+.58*r()+.71*(1.-t))+.13*(r()-.5);
         const len=(16+19*r())*(1.-.31*t);
         const z=.196+.543*r()+.159*t;
         blade(x+t*(u-x),y+t*(v-y),a,len,len*(j===2?.239:.309)+.6*r(),z,warm*.854+.144*r(),flush);
       }
     }
     g.restore();
   }
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.colorSpace=T.NoColorSpace;map.anisotropy=2;map.premultiplyAlpha=true;
 return map;
}

function templates(){
 const r=rng(630698),fine={p:[],n:[],t:[],u:[],i:[]},coarse={p:[],n:[],t:[],u:[],i:[]};
 function add(g,q,n,v,w,exposure,seed,tip){
   g.p.push(q.x,q.y,q.z);g.n.push(n.x,n.y,n.z);g.t.push(exposure,seed,tip);g.u.push(v,w);return g.p.length/3-1;
 }
 function stem(a,b,width){
   const N=b.clone().sub(a).normalize();
   const W=V().crossVectors(N,UP).normalize().multiplyScalar(width);
   for(let i=0;i<2;i++){
     let k=add(fine,a.clone().add(W),N,0,0,-1,0,0);
     add(fine,a.clone().sub(W),N,0,0,-1,0,0);add(fine,b,N,0,0,-1,0,0);
     fine.i.push(k,k+1,k+2);
     W.cross(N);
   }
 }
 function leaf(base,L,N,angle,length,width,light){
   const W=V().crossVectors(N,L).normalize().applyAxisAngle(L,angle);
   const face=V().crossVectors(L,W).normalize();
   const head=N.clone().addScaledVector(L,.237).addScaledVector(face,.635).normalize();
   const tilt=.149+.245*r(),lean=.17*(r()-.5),curl=.046+.023*r(),seed=tau*r();
   const point=(x,y,z,scale)=>{
     const P=base.clone().addScaledVector(L,x*length).addScaledVector(W,width*(y+x*x*lean)).addScaledVector(face,length*(z-tilt*x*x));
     const normal=head.clone().addScaledVector(W,.214*y).addScaledVector(L,.17*x);
     return add(fine,P,normal,x,y,scale*light,seed,x);
   };
   const b=point(0,0,0,.786);
   point(.421,-1.12,.024,.91);point(.411,1.038,.027,1.06);
   point(.493,0,curl,1.012);point(1,0,-.039,1.19);
   fine.i.push(b,b+1,b+3,b,b+3,b+2,b+1,b+4,b+3,b+2,b+3,b+4);
 }
 // Bent sprays have a continuous crown even on a phone. First three
 // cover all axes. Later sprays fill the outline with uneven tiers of
 // buds. Only complete whorls are removed from the distant mesh.
 const fan=(a,pitch,roll,d,w,h,c,light)=>{
   const D=V(Math.cos(a),0,Math.sin(a));
   const X=V(-D.z,0,D.x);
   const Y=D.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(UP,Math.sin(pitch));
   X.applyAxisAngle(Y,roll);
   const N=V().crossVectors(X,Y).normalize();
   const mid=Y.clone().multiplyScalar(d);
   const C=N.clone().multiplyScalar(-.193*h);
   const vars=[];
   for(const [x,y]of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
     const P=mid.clone().addScaledVector(X,x*w).addScaledVector(Y,y*h);
     if(y)P.addScaledVector(C,x*.43+y*.274+1.26);
     let axis=P.clone().addScaledVector(Y,.09).addScaledVector(UP,.096).normalize();
     let k=add(coarse,P,axis,(c%2+.503+.493*x)*.5,(Math.floor(c/2)+.503+.493*y)*.5,light+.077*y,a,.353+.311*y);
     vars.push(k);
   }
   for(let i=0;i<4;i++)coarse.i.push(vars[i],vars[(i+1)%4],vars[4]);
 };
 fan(.214,.229,-.14,.048,.511,.546,0,.87);
 fan(1.963,1.122,.47,.027,.478,.491,1,.88);
 fan(3.413,.88,-.732,.059,.524,.481,2,.827);
 for(let j=0;j<15;j++){
   const a=j*2.399963+.19*r(),dip=Math.sin(j*4.04)*.742+.168;
   const span=j<6?.241:.171;
   fan(a,dip,(r()-.5)*1.641,.248+.112*r(),span*(1.+.42*r()),span+.072*r(),j%4,.871+.12*r()+.079*dip);
 }
 // True ridged leaves on curved twig tips sit just outside the layered
 // sprays. Per-leaf flutter keeps the leading edge lively close to the eye.
 for(let j=0;j<21;j++){
   const a=j*2.399963+r()*.218;
   const N=V(Math.cos(a),.25+1.07*Math.sin(j*3.923),Math.sin(a)).normalize();
   const X=V().crossVectors(UP,N).normalize();
   const L=N.clone().addScaledVector(UP,-.12-.436*r()).normalize();
   const tip=N.clone().multiplyScalar(.458+.073*r());
   const knee=tip.clone().addScaledVector(L,-.134);
   const light=.85+.147*N.y+.198*r();
   stem(knee.clone().multiplyScalar(.29),knee,.0035);stem(knee,tip,.0018);
   for(let h=0;h<9;h++){
     const t=(h+.381)*.104,s=h===8?0:h%2?-1:1;
     const p=knee.clone().lerp(tip,t);
     const v=L.clone().addScaledVector(X,s*(.44+r()*1.43)).addScaledVector(UP,.23-.561*r()).normalize();
     const length=.045+.047*r(),width=length*(.197+r()*.112);
     leaf(p,v,N,(r()-.5)*1.521,length,width,light*(.883+.271*r()));
   }
 }
 function geometry(g){
   const geo=new T.InstancedBufferGeometry();
   for(const [name,attr,n] of [['position',g.p,3],['normal',g.n,3],['uv',g.u,2],['tissue',g.t,3]])geo.setAttribute(name,new T.Float32BufferAttribute(attr,n));
   geo.setIndex(g.i);return geo;
 }
 return [geometry(coarse),geometry(fine)];
}
const deform=air+`
attribute vec3 foot,figure,palette,tissue;
uniform vec3 eyePoint;
uniform vec2 span;
varying vec3 vPoint,vNormal,ink;
varying vec2 chart;
varying vec3 gloss;
void grow(out vec3 pos,out vec3 N){
 float a=figure.z;
 mat2 yaw=turn(a);
 vec3 v=position;
 float wind=zephyr(foot,a);
#ifndef DISTANT_FAN
 float distanceToEye=distance(eyePoint,foot);
 float end=span.x+span.y*min(figure.x,3.4);
 v*=1.-.534*smoothstep(.634*end,.994*end,distanceToEye);
#endif
 v.xz=yaw*v.xz;
 N=normal;
 N.xz=yaw*N.xz;
 v.y+=v.x*.114*cos(a)-.091*v.z*sin(a);
 v.x*=1.+.138*cos(a*2.187);v.z*=.952+.127*sin(a*1.387);
 float flutter=sin(4.31*now+tissue.y+a+.58*foot.x+2.14*v.x);
 float after=sin(1.41*foot.z+.97*foot.x-now*3.14+v.z*3.7);
 vec3 p=foot+v*figure.xyx;
 p.xz+=vec2(.055,.036)*wind*min(figure.x,3.1)+vec2(.028,.013)*after*breeze;
 p.y+=.023*wind+.023*breeze*after;
 float tip=tissue.z*flutter*breeze;
 p.xy+=min(figure.x,3.)*vec2(.004,.006)*tip;
 N+=vec3(.13*tip,.129,.051*tip);
 N=normalize(N);
 vPoint=pos=p;vNormal=N;chart=uv;ink=palette;
 gloss=vec3(tissue.x,.68+v.y*.94,.5+.5*sin(a+tissue.y*3.123));
}`;
const surface=`
uniform sampler2D leaves;
varying vec3 vPoint,vNormal,ink;
varying vec3 gloss;
varying vec2 chart;
void main(){
 float light=gloss.x,area=1.,tone=1.;
 float point=gloss.z;
 bool twig=light<.0;
#ifdef DISTANT_FAN
 vec4 sampleLeaf=texture2D(leaves,chart);
 if(sampleLeaf.a<.371)discard;
 area=smoothstep(.356,.736,sampleLeaf.a);
 vec3 blade=sampleLeaf.rgb/sampleLeaf.a;
 light*=.459+.701*blade.r+.254*blade.b;
 point=.61*blade.g+.39*blade.b;
 twig=blade.b<.092;
#else
 if(!twig){
   float side=abs(chart.y);
   float edge=3.79*chart.x*(1.-chart.x)-side+.014*cos(53.*chart.x);
   area=clamp(.5+edge/max(.018,fwidth(edge)),.0,1.);
   if(area<.06)discard;
   float sharp=1.-smoothstep(.05,.25,fwidth(side));
   float midrib=1.-smoothstep(.0,.036+fwidth(side),side);
   float vein=abs(fract(chart.x*6.7-side*.966+chart.x*.111)-.5);
   tone+=sharp*(.165*midrib+.095*(1.-smoothstep(.0,.049+fwidth(vein),vein)));
   tone+=.085*sign(chart.y)+.121*side;
 }
#endif
 vec3 N=normalize(vNormal);
 vec3 view=cameraPosition-vPoint;
 float dist=length(view);
 vec3 V=view/max(.001,dist);
 float height=clamp(gloss.y,.022,1.14);
 float lobe=dot(N,sunAxis);
 float rim=1.-abs(dot(N,V));
 float through=clamp(-dot(V,sunAxis),0.,1.);
 float shadow=dist<54.?mix(getShadowMask(),1.,smoothstep(39.,54.,dist)):1.;
 float wash=clamp(-.048+.681*height+.432*lobe+.523*(light-.78)+.43*(point-.54),.0,1.12);
 // Sunlit leaves grade from jade to citron. A second source comes
 // through the tissue when viewed from the cool side of the crown.
 vec3 leaf=mix(ink*vec3(.651,.823,.94),ink*vec3(1.279,1.054,.72),point);
 vec3 cool=vec3(.005,.042,.041)+vec3(.004,.051,.022)*height;
 vec3 base=cool+vec3(.116,.198,.19)*leaf*(.44+wash);
 float lit=wash*wash*(.312+.769*shadow);
 vec3 sun=leaf*lit*(.464+1.173*light);
 sun+=leaf*through*(.111+.359*rim)*(light+.14)*(.424+.576*shadow);
 sun+=vec3(.372,.296,.028)*lit*(.31+wash)*max(.0,light-.569);
 sun+=vec3(.091,.123,.029)*rim*lit*shadow;
 vec3 lightColor=mix(vec3(1.),vec3(1.714,.823,.448),honey);
 vec3 rgb=base+sun*lightColor;
 rgb*=tone*(.928+.143*cos(.449*vPoint.x+.127*vPoint.z-.417*now));
 if(twig)rgb=vec3(.035,.047,.039)+.139*leaf;
 vec3 moon=vec3(.006,.014,.034)+rgb*vec3(.139,.191,.364);
 rgb=mix(moon,rgb,skyDay)*(1.-.143*rainfall);
 float woods=(1.-smoothstep(16.,42.,abs(cameraPosition.x)))*smoothstep(48.,68.,-cameraPosition.z)*(1.-smoothstep(117.,144.,-cameraPosition.z));
 float haze=(mist+.0091*woods)*dist;
 vec3 atmosphere=mix(fogTint,mix(vec3(.043,.121,.238),vec3(.228,.537,.578),skyDay),woods*.853);
 gl_FragColor=vec4(mix(atmosphere,rgb,exp(-haze*haze)),area);
 #include <colorspace_fragment>
}`;

// The reflected pass and shadow pass retain the whole silhouette. Only the
// traveller's camera resolves it into individual animated branches.
export function canopy(parent,sites,u){
 const tex=silhouettes(),geo=templates(),p=V(),span=new T.Vector2(),clip=new T.Frustum(),proj=new T.Matrix4();
 leafMask.value=tex;
 const active=new T.Sphere();
 const pairs=[0,1].map(i=>{
   const uniforms={...u,leaves:{value:tex},span:{value:span},eyePoint:{value:p}};
   return pairedMaterial(uniforms,(i?'':'#define DISTANT_FAN\n')+deform,(i?'':'#define DISTANT_FAN\n')+surface,
    i?'':'uniform sampler2D leaves;varying vec2 chart;bool trim(){return texture2D(leaves,chart).a<.46;}',{alphaToCoverage:true});
 });
 function batch(i,group,cell=0){
   const pair=pairs[i],g=new T.InstancedBufferGeometry();
   for(const [key,attr] of Object.entries(geo[i].attributes))g.setAttribute(key,attr);
   g.setIndex(geo[i].index);
   let m=new T.Mesh(g,pair.color);
   m.frustumCulled=!i;m.name=i?'木漏れ日 · leaves':'海风林 · '+cell;m.layers.set(i);
   m.castShadow=!i;m.receiveShadow=true;m.customDepthMaterial=pair.shadow;
   const buf=new T.InstancedInterleavedBuffer(new Float32Array(9*group.length),9);
   for(const [k,a]of [['foot',0],['figure',3],['palette',6]])g.setAttribute(k,new T.InterleavedBufferAttribute(buf,3,a));
   if(i)buf.setUsage(T.DynamicDrawUsage);
   parent.add(m);g.instanceCount=i?0:group.length;
   const box=new T.Box3();
   if(!i){
     for(let j=0;j<group.length;j++){
       const site=group[j];
       buf.array.set(site,j*9);box.expandByPoint(V().fromArray(site));
     }
     g.boundingSphere=box.expandByScalar(4.981).getBoundingSphere(new T.Sphere());
   }
   return {g,m,buf,box,group};
 }
 const tiles=new Map(),stands=[];
 for(const site of sites){
   const tile=Math.floor((site[0]+17)/34)+64*Math.floor((site[2]+6)/34);
   if(!tiles.has(tile))tiles.set(tile,[]);
   tiles.get(tile).push(site);
 }
 for(const [cell,group]of tiles){
   const tile=batch(0,group,cell);
   stands.push(tile);
 }
 const high=batch(1,sites);
 const prior=V(1e3,1e3,1e3),priorRot=new T.Quaternion();let prevFov=0,prevQ=-1;
 return {update(s){
   p.copy(s.camera.position);const q=s.quality;
   if(!s.force&&prevQ===q&&prior.distanceToSquared(p)<.0008&&Math.abs(priorRot.dot(s.camera.quaternion))>.999996&&Math.abs(s.camera.fov-prevFov)<.15)return;
   prior.copy(p);priorRot.copy(s.camera.quaternion);prevQ=q;prevFov=s.camera.fov;
   const fast=s.fast,light=s.mobile||s.budget<2;
   for(const t of stands){
     const d=t.box.distanceToPoint(p)*limit(s.camera.fov/58,.56,1.36);
     const fans=s.cpu?(d>26?2:4):fast
      ?(d>77?2:d>36?3:d>15?5:light?6:8)
      :(d>85?4:d>51?6:d>21?8:[10,12,15,18][q]);
     t.g.setDrawRange(0,12*fans);
   }
   const tiny=s.cpu||fast&&light;
   span.set(tiny?1.41:[2.46,3.11,4.12,4.71][q],(tiny?1.02:[1.587,2.02,2.78,3.45][q])*limit(58/s.camera.fov,.87,1.32));
   clip.setFromProjectionMatrix(proj.multiplyMatrices(s.camera.projectionMatrix,s.camera.matrixWorldInverse));
   let count=0;
   const reach=span.x+span.y*3.4;
   for(const t of stands){
     if(t.box.distanceToPoint(p)>reach||!clip.intersectsSphere(t.g.boundingSphere))continue;
     for(const site of t.group){
       active.center.fromArray(site);
       if(active.center.distanceToSquared(p)>(span.x+span.y*Math.min(site[3],3.4))**2)continue;
       active.radius=.707*Math.max(site[3],site[4])+.26;
       if(!clip.intersectsSphere(active))continue;
       high.buf.array.set(site,count++*9);
     }
   }
   high.g.instanceCount=count;
   if(count){
     high.buf.clearUpdateRanges();high.buf.addUpdateRange(0,count*9);high.buf.needsUpdate=true;
   }
 }};
}
