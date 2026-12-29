import {wetStone} from './landform.js';
import * as T from 'three';
import {V,rng,tau} from './core.js';

// A shoe displaces the water mainly to its sides, then kicks a thinner sheet
// forwards. Its stretched lip breaks into individual free-flying drops. Use
// the same local contour for the sheet and the take-off point of each drop.
const contact=`
 attribute float slot;
 uniform vec4 wxMarks[5],wxHeading[5];
 uniform float wxScreen,day,gold;
 uniform vec3 sun;
 varying vec3 wPos;
 varying vec4 shape;
 vec2 origin,along,across;
 float age,boost,seed,foot,inside;
 void start(){
    vec4 stepAt=wxMarks[int(slot)],frame=wxHeading[int(slot)];
    origin=stepAt.xy;age=stepAt.z;
    along=frame.xy;across=vec2(-along.y,along.x);
    seed=frame.z;foot=frame.w;boost=abs(stepAt.w);
    inside=stepAt.w<0.?1.:0.;
 }
 vec3 rim(float a,float h,float age0,float sub){
    a+=.073*h*sin(3.*a-seed)+.019*h*sin(11.*a+seed);
    float x=cos(a),z=sin(a);
    float forward=max(.0,z);
    float uneven=.56*sin(3.*a+seed)+.24*sin(7.*a-seed)+.20*cos(13.*a+seed);
    float lobe=.5+.5*sin(8.*a+.968*seed+2.1*uneven);
    float peak=pow(lobe,4.);
    float web=.5+.5*cos(17.*a+seed*1.37);
    float kick=.475+.405*abs(x)+.28*forward+.11*foot*x;
    float lift=.886+.44*uneven+.59*peak+.35*web*web;
    float vel=lift*kick*boost*(1.-.26*sub);
    float peel=smoothstep(.082,.231,age0);
    float height=max(0.,age0*(vel-age0*6.047))*(1.-.41*peel);
    float toe=age0*boost*(.517+.587*forward+.181*uneven);
    float base=age0*(.47+.081*uneven)*boost;
    float curl=sin(h*3.78+.373)-.439;
    float spread=base+toe*h*h*(.58+.396*peak)*(1.-.61*peel)+(.011-.016*boost)*h
                  -curl*(.017+.024*peak)*smoothstep(.0,.066,age0)+.067*sub;
    vec2 d=across*x*(.062+spread)+along*(z*(.114+spread)+toe*.597+.052*forward);
    d+=across*.028*foot*sin(2.*a+seed)*h;
    d+=vec2(.014,.007)*sin(20.*a+3.*h+seed)*h*h;
    d+=along*.034*uneven;
    float top=height*h-.025*(1.-h)*(1.-h);
    return vec3(d.x,top,d.y);
 }
 vec3 onWater(vec3 diff){
    vec2 p=origin+diff.xz;
    point=vec3(p.x,6.228,p.y);
    if(inside<.5)swellAt(length(p-cameraPosition.xz));
    return point+vec3(0.,diff.y,0.);
 }
`;
const crownVertex=`
 void main(){
    start();
    float a=position.x;
    float h=position.y;
    float secondary=position.z;
    float phase=max(.0,age-.018*secondary);
    vec3 offset=rim(a,h,phase,secondary);
    wPos=onWater(offset);
    float thinning=1.-smoothstep(.147,.28,phase);
    shape=vec4(a,h,inside,thinning*(1.-.47*secondary)*smoothstep(.0,.023,offset.y));
    gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
 }`;
const lighting=`
 uniform mat4 mirrorProjection,wxVaultEye;
 uniform sampler2D mirrorMap,wxVault;
 uniform vec3 sun;
 uniform float day,gold;
 varying vec3 wPos;
 varying vec4 shape;
 vec3 ice(){
    vec3 c=mix(vec3(.141,.446,.772),vec3(.931,1.087,1.173),day);
    c=mix(c,vec3(1.14,.816,.537),gold*.684);
    return mix(c,vec3(.497,1.089,1.14),shape.z*.69);
 }
 vec3 sky(vec3 p,vec2 shift){
   vec4 q;
   if(shape.z<.5)q=mirrorProjection*vec4(p.x,0.,p.z,1.);
   else q=wxVaultEye*vec4(p.x,6.228,p.z,1.);
   vec2 st=clamp(q.xy/max(.001,q.w)+shift,vec2(.002),vec2(.998));
   return shape.z<.5?texture2D(mirrorMap,st).rgb:texture2D(wxVault,st).rgb;
 }
`;
const crownFragment=lighting+`
 void main(){
   vec3 V=normalize(cameraPosition-wPos);
   vec3 N=normalize(cross(dFdx(wPos),dFdy(wPos)));
   if(dot(N,V)<.0)N=-N;
   float x=shape.x,h=shape.y;
   float facing=abs(dot(V,N));
   float fresnel=pow(1.-facing,2.7);
   vec3 ray=reflect(-V,N);
   float shimmer=pow(max(0.,dot(ray,sun)),27.)*day;
   float wriggle=.46+.32*sin(32.*x+13.*h)+.22*cos(16.*x-6.*h);
   float veins=.5+.28*sin(17.*x+4.673*h+3.*wriggle)+.22*cos(39.*x-5.*h);
   vec3 pearl=ice(),back=sky(wPos,ray.xz*(.111+.051*veins));
   float edge=smoothstep(.917,.992,h);
   float band=pow(.5+.5*sin(11.*h+5.*x+2.81*wriggle),5.);
   float shine=.096+.281*fresnel+.747*edge+.165*band+.254*max(.0,ray.y);
   vec3 water=mix(vec3(.014,.088,.136),vec3(.013,.227,.376),day);
   vec3 c=mix(water,back,.473)+pearl*(shine*(.413+.789*wriggle)+1.79*shimmer+.25*pow(veins,4.));
   float alpha=shape.w*(.244+.267*fresnel+.386*edge+.084*band+.338*shimmer);
   c+=vec3(.014,.791,1.96)*(1.-shape.z)*(1.-smoothstep(.02,.46,day))*(.053+.54*edge+.43*band+.371*veins);
   alpha*=.64+.56*smoothstep(.07,.92,veins);
   gl_FragColor=vec4(c,min(1.,alpha));
 }`;

const beadVertex=`
 attribute vec4 fleck;
 varying vec3 axis;
 void main(){
    start();
    float a=position.z+seed;
    float release=.018+.082*fleck.w;
    float flight=age-release;
    if(flight<0.){
      gl_Position=vec4(-3.,-3.,2.,1.);return;
    }
    vec3 rimAt=rim(a,1.,release,0.);
    float outward=(.215+1.171*fleck.y)*boost;
    float vy=(.395+1.671*fleck.x)*boost;
    vec2 speed=(across*cos(a)+along*sin(a))*outward+along*(.58+.473*fleck.w)*boost;
    vec3 delta=rimAt+flight*vec3(speed.x,vy-4.905*flight,speed.y);
    if(delta.y<.0){
      gl_Position=vec4(-3.,-3.,2.,1.);return;
    }
    wPos=onWater(delta);
    vec3 velocity=mat3(viewMatrix)*vec3(speed.x,vy-9.81*flight,speed.y);
    vec2 up=normalize(velocity.xy+vec2(.000001));
    vec2 right=vec2(up.y,-up.x);
    float elongation=1.+.531*min(1.,length(velocity.xy)*.559);
    float radius=(.00133+.0063*pow(fleck.z,2.86))*boost;
    vec4 eye=viewMatrix*vec4(wPos,1.);
    float pixel=-eye.z*2./(wxScreen*projectionMatrix[1][1]);
    float width=max(pixel*.86,radius);
    eye.xy+=width*(right*position.x+up*position.y*elongation);
    float fade=smoothstep(.0,.021,flight)*smoothstep(.0,.014,delta.y)*min(1.,radius/width);
    shape=vec4(position.xy,inside,fade);
    axis=vec3(up,elongation);
    gl_Position=projectionMatrix*eye;
 }`;
const beadFragment=lighting+`
 varying vec3 axis;
 void main(){
   float rr=dot(shape.xy,shape.xy);
   if(rr>1.)discard;
   float z=sqrt(max(.0,1.-rr));
   vec2 up=axis.xy;
   vec2 delta=vec2(up.y,-up.x)*shape.x+up*shape.y;
   vec3 N=normalize(vec3(delta,z));
   vec3 light=normalize((mat3(viewMatrix)*sun)*.741+vec3(-.349,.67,.336));
   vec3 halfRay=normalize(light+vec3(0.,0.,1.));
   float spark=pow(max(0.,dot(halfRay,N)),54.);
   float lens=pow(max(0.,dot(N,normalize(vec3(-light.xy,.524)))),7.);
   float edge=smoothstep(.24,.94,rr);
   vec3 color=ice(),bent=sky(wPos,delta*.052);
   vec3 c=.461*bent+color*(.167+.671*edge+2.638*spark+1.52*lens+.24*N.y);
   c+=vec3(.122,1.056,1.903)*(1.-shape.z)*(1.-smoothstep(.02,.46,day))*(.182+edge+.614*spark);
   float alpha=min(1.,.386+.539*edge+.66*spark+.419*lens)*shape.w;
   gl_FragColor=vec4(c,alpha*(1.-smoothstep(.862,1.,rr)));
 }`;

function sheet(){
 const g=new T.InstancedBufferGeometry(),p=[],i=[];
 const angular=250,rows=9;
 for(let layer=0;layer<2;layer++)for(let j=0;j<=angular;j++)for(let n=0;n<=rows;n++){
   let k=p.length/3;
   p.push(j/angular*tau,n/rows,layer);
   const b=k-rows-1;
   if(j&&n)i.push(b-1,k-1,k,b-1,k,b);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);
 return g;
}
function spray(){
 const g=new T.InstancedBufferGeometry(),p=[],v=[],i=[],rnd=rng(5612334);
 for(let j=0;j<109;j++){
   const k=p.length/3,a=rnd()*tau;
   const r=[rnd(),rnd(),rnd(),rnd()];
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     p.push(x,y,a);v.push(...r);
   }
   i.push(k,k+1,k+2,k,k+2,k+3);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('fleck',new T.Float32BufferAttribute(v,4));
 g.setIndex(i);
 return g;
}
// The gallery has a planar mirror of its own. Reuse its moving reflections
// and replace the single luminous ring while there are footsteps to trace.
function gallery(floor,u,variants){
 const regular=floor.material;
 const spiral=`
   vec2 pulse=vec2(0.);
   float wave=0.;
   vec2 wavelet=vec2(n(st*4.7+t),n(st*6.2-.928*t))-.5;
   for(int i=0;i<5;i++){
     if(i>=wxMarkCount)break;
     vec4 foot=wxMarks[i];
     if(foot.w>0.)continue;
     float age=foot.z;
     vec2 offset=p.xz-foot.xy+.029*wavelet;
     float d=length(offset);
     float phase=d-.067-1.57*age+.344*age*age;
     float fade=smoothstep(0.,.038,age)*(1.-smoothstep(.0,1.21,age));
     float u=phase/(.021+.013*age);
     float f=sin(2.12*u)*exp2(-.288*u*u);
     float g=sin(2.51*(u+4.2))*exp2(-.64*(u+4.2)*(u+4.2));
     float front=(f+.463*g)*fade;
     pulse+=vec2(offset.y,-offset.x)*front/max(d,.021);
     wave+=front*(.323+.692*wavelet.y);
   }`;
 const frag=regular.fragmentShader
    .replace('void main()', 'uniform int wxMarkCount; uniform vec4 wxMarks[5];\n void main()')
    .replace(/vec2 stepVec=[\s\S]*?(?=vec2 st2=)/,spiral)
    .replace('slope+=stepVec/max(d,.02)*wave;', 'slope+=pulse*2.7;')
    .replace(/c\+=vec3\(\.16,\.69,\.82\)[^;]+;/,
     'c+=vec3(.097,.347,.417)*wave*(.771+.42*g);');
 const wet=new T.ShaderMaterial({uniforms:{...regular.uniforms,wxMarkCount:u.wxMarkCount,wxMarks:u.wxMarks},
   vertexShader:regular.vertexShader,fragmentShader:frag});
 wet.name='天光的河 · 涟漪';
 variants.push(new T.Mesh(floor.geometry,wet));
 return active=>{
   if(active)floor.material=wet;
   else if(floor.material===wet)floor.material=regular;
 };
}
export function makeFoot(scene,pass){
 const {u,motion}=pass;
 const mirror=scene.userData.wetfloor.material.uniforms;
 u.wxVault=mirror.vault;u.wxVaultEye=mirror.eye;
 u.wxMarks={value:Array.from({length:5},()=>new T.Vector4())};
 u.wxHeading={value:Array.from({length:5},()=>new T.Vector4())};
 u.wxMarkCount={value:0};
 const wetGallery=gallery(scene.userData.wetfloor,u,pass.variants);
 function batch(name,geom,vert,frag,order){
   geom.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array([0,1,2,3,4]),1));
   const mat=new T.ShaderMaterial({uniforms:u,vertexShader:motion+contact+vert,
     fragmentShader:frag,side:T.DoubleSide,transparent:true,depthWrite:false});
   mat.forceSinglePass=true;
   const m=new T.Mesh(geom,mat);
   m.name=name;m.renderOrder=order;m.layers.set(1);m.frustumCulled=false;m.visible=false;scene.add(m);
   return m;
 }
 const crown=batch('踏浪 · 水裙',sheet(),crownVertex,crownFragment,14);
 const beads=batch('踏浪 · 飞珠',spray(),beadVertex,beadFragment,16);
 let last=-Infinity;
 const footfalls=[],heading=V();
 function land(s){
   const p=s.stepPoint,gate=p.y>5;
   if(gate&&!wetStone(p.x,p.z))return;
   if(!gate&&p.y>.085)return;
   const previous=footfalls[0],dt=s.lastStep-(previous?.time??-10);
   const d=previous?Math.hypot(p.x-previous.x,p.z-previous.z):9;
   if(dt<.124||d>3.45)footfalls.length=0;
   if(dt>.125&&dt<.87&&d>.43&&d<3.45)heading.set(p.x-previous.x,0,p.z-previous.z);
   else s.camera.getWorldDirection(heading);
   heading.y=0;heading.normalize();
   const amp=(gate?-.813:1.)*(dt>.13&&dt<.293?1.128:1.);
   const sign=s.footId?1:-1;
   const ahead=gate?.056:.211,side=sign*(gate?.062:.102);
   const X=p.x+heading.x*ahead-heading.z*side,Z=p.z+heading.z*ahead+heading.x*side;
   const phase=(s.lastStep*2.61+sign*.917)%tau;
   footfalls.unshift({x:p.x,z:p.z,X,Z,time:s.lastStep,amp,dx:heading.x,dz:heading.z,phase,sign});
   if(footfalls.length>5)footfalls.pop();
 }
 return function feet(s){
   const linger=s.solar>1.41?1.94:1.26;
   const fresh=s.splashTime<linger&&s.stepPoint&&Number.isFinite(s.lastStep)&&
     Math.abs(s.time-s.lastStep-s.splashTime)<.022;
   if(s.mode!=='walk'||s.dive||!(s.splashTime<linger)){
     footfalls.length=0;last=-Infinity;
   }else if(fresh&&last!==s.lastStep){
     last=s.lastStep;land(s);
   }
   let n=0,liquid=0,air=0;
   const cam=s.camera.position;
   for(let i=0;i<footfalls.length;i++){
     const q=footfalls[i],age=s.time-q.time;
     if(age>linger||age<0||Math.abs(q.x-cam.x)>10||Math.abs(q.z-cam.z)>10){
       footfalls.length=i;break;
     }
     if(q.amp>0)u.wxSteps.value[n++].set(q.X,q.Z,age,q.amp);
     u.wxMarks.value[i].set(q.X,q.Z,age,q.amp);
     if(age>.609)continue;
     u.wxHeading.value[i].set(q.dx,q.dz,q.phase,q.sign);
     air++;
     if(age<.298)liquid++;
   }
   u.wxMarkCount.value=footfalls.length;
   wetGallery(footfalls.length>n);
   u.wxCount.value=n;
   crown.visible=liquid>0;crown.geometry.instanceCount=liquid;
   beads.visible=air>0;beads.geometry.instanceCount=air;
   return n;
 };
}
