import * as T from 'three';
import {V,limit} from './core.js';
import {shower} from './weatherSurface.js';
import {windowRain} from './weatherGlass.js';

// Height above which a falling streak is exposed. The bridge follows the
// actual rail curve. The moving train and skiff use oriented local frames
// instead of broadening this grid and leaving a dry wake behind.
function roofField(ctx){
 const w=1024,h=1536,red=new Uint8Array(w*h);
 function box(x0,z0,x1,z1,y){
   const a=limit(Math.floor(2*x0+362),0,w),b=limit(Math.ceil(2*x1+362),0,w);
   const top=limit(Math.floor(2*z0+418),0,h),end=limit(Math.ceil(2*z1+418),0,h);
   const q=Math.ceil(y*5);
   for(let z=top;z<end;z++)for(let i=z*w+a;i<z*w+b;i++)red[i]=Math.max(red[i],q);
 }
 for(let i=0;i<ctx.line.length;i+=.714){
   const p=ctx.line.at(i);
   box(p.x-1.96,p.z-1.96,p.x+1.96,p.z+1.96,6.34);
 }
 for(const [a,b,c,d] of ctx.obstacles){
   if(c-a<3.2||d-b<3.5||c-a>13||d-b>8.1)continue;
   box(a-.42,b-.46,c+.42,d+.62,ctx.height((a+c)/2,(b+d)/2)+6.5);
 }
 box(95.32,-5.4,144.69,8.36,15.2);
 box(27.4,-4.62,82.6,2.42,7.51);box(-7.53,286.62,47.57,293.61,7.51);
 box(47.43,-2.11,63.27,2.16,11.21);box(51.82,-4.46,61.52,-1.32,11.41);
 box(14.33,287.46,25.68,293.21,11.26);
 box(-57,-1,-41,26,2.05);
 for(const dx of [-1,1])for(let j=0;j<3;j++){
   const x=-49+4.55*dx,z=2.7+j*6.4;
   box(x-1.58,z-2.35,x+1.58,z+2.35,5.64);
 }
 box(25.4,-45.24,34.82,-39.23,17.99);
 box(22.05,-37.08,30.1,-32.23,16.58);
 box(33.32,-33.16,35.63,-31.54,15.84);
 box(24.18,319.44,30.92,328.55,15.65);
 box(30,319.75,32.36,322.76,13.47);
 box(-8.61,330.41,-3.42,335.6,40.4);
 const tex=new T.DataTexture(red,w,h,T.RedFormat);
 tex.needsUpdate=true;
 return tex;
}
const occlusion=`
 uniform sampler2D wxRoof;
 uniform vec4 wxCars[3],wxBoat;
 vec2 frameDistance(vec2 p,vec4 frame){
    vec2 f=frame.zw,d=p-frame.xy;
    return abs(vec2(dot(f,d),dot(vec2(f.y,-f.x),d)));
 }
 float ceiling(vec2 p){
    vec2 uv=(2.*p+vec2(362.,418.))/vec2(1024.,1536.);
    return textureLod(wxRoof,uv,0.).r*51.;
 }
 float cover(vec3 p){
    float top=ceiling(p.xz);
    if(p.y<10.33&&p.y>5.83){
       for(int j=0;j<3;j++){
         vec2 d=frameDistance(p.xz,wxCars[j]);
         if(d.x<8.54&&d.y<1.69)top=max(top,10.21);
       }
    }
    if(p.y<2.3){
       vec2 d=frameDistance(p.xz,wxBoat);
       if(d.x<3.43&&d.y<1.39)top=max(top,2.18);
    }
    return top;
 }
`;
const rainVertex=`
 attribute vec3 cellAnchor;
 uniform vec3 sun,wxAir;
 uniform float wxScreen,wxVeil,day,gold;
 varying vec2 ribbon;
 varying vec4 light;
 void main(){
    float wide=cellAnchor.z;
    float span=spacing*mix(1.,2.43,wide);
    vec2 cell=cellAnchor.xy+floor(cameraPosition.xz/span);
    vec4 seed=site(cell+vec2(33.,52.)*wide);
    float period=duration(seed);
    float phase=t/period+seed.w;
    float pitch=16.;
    float index=ceil(phase+(cameraPosition.y-7.)/pitch);
    float age=(phase-index)*period;
    vec2 hit=(cell+jitter(seed,index))*span;
    float h=-age*(pitch/period);
    vec2 windTo=vec2(1.18+1.44*wind,.36+.48*sin(.373*t));
    windTo+=vec2(.367,.183)*sin(.38*hit.x+.523*hit.y-1.73*t);
    windTo+=vec2(.354*seed.b,.468*seed.g)-.19;
    vec2 xz=hit+age*windTo;
    vec3 p=vec3(xz.x,h,xz.y);
    float dist=length(p-cameraPosition);
    float range=mix(17.3,39.7,wide)*mix(.683,1.,smoothstep(.0,2.,quality));
    float density=strength(seed,index)*smoothstep(.507,1.48,dist)*(1.-smoothstep(.58*range,range,dist));
    density*=1.-smoothstep(6.04,7.98,abs(h-cameraPosition.y-1.));
    density*=mix(1.,.617*smoothstep(8.,17.,dist),wide);
    if(h<.023||density<.001){
      gl_Position=vec4(-3.,-3.,2.,1.);return;
    }
    float land=textureLod(chart,xz/chartSpan+.5,0.).r*40.-20.;
    float roof=cover(p);
    if(h<max(land,roof)){
      gl_Position=vec4(-3.,-3.,2.,1.);return;
    }
    if(h<.547&&dist<18.&&land<.19){
      point=vec3(xz.x,0.,xz.y);
      swellAt(length(xz-cameraPosition.xz));
      p.y+=point.y;
    }
    vec3 dir=normalize(p-cameraPosition);
    vec3 velocity=vec3(windTo.x,-pitch/period,windTo.y)-wxAir;
    float trace=(.016+.014*seed.r)*(.76+.24*seed.g);
    vec3 prev=p-velocity*trace;
    if(cover(prev)>prev.y){gl_Position=vec4(-3.,-3.,2.,1.);return;}
    vec3 right=normalize(cross(dir,velocity)+vec3(.0001));
    float focus=abs(dot(dir,normalize(velocity)));
    float pixel=2.*dist/(wxScreen*projectionMatrix[1][1]);
    float breadth=.0019+.0035*seed.y*seed.y;
    float radius=min(2.4*pixel,max(1.013*pixel,breadth));
    vec3 pos=mix(p,prev,position.y)+position.x*radius*right;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    ribbon=position.xy;
    float sparkle=pow(max(0.,dot(dir,sun)),8.);
    float rim=.64+.81*seed.r+1.81*sparkle;
    vec3 hue=mix(vec3(.139,.32,.59),vec3(.822,1.04,1.19),day);
    hue=mix(hue,vec3(1.21,.849,.542),gold*.77);
    float sunlit=smoothstep(.83,1.,seed.g)*day;
    hue+=sunlit*vec3(.538,.522,.349);
    float alpha=.326*min(1.,breadth/radius+.207)*rim*wxVeil;
    alpha*=smoothstep(-.08,.22,h-roof);
    light=vec4(hue,density*alpha*(1.-.376*focus));
 }`;
const rainFragment=`
 varying vec2 ribbon;
 varying vec4 light;
 void main(){
   float x=ribbon.x,y=ribbon.y;
   float body=1.-smoothstep(.004,.98,abs(x));
   float drop=exp(-321.*(y-.105)*(y-.105));
   float trail=smoothstep(.0,.093,y)*(1.-smoothstep(.131,1.,y));
   gl_FragColor=vec4(light.rgb*(1.+.213*drop),light.a*body*(.774*trail+.339*drop));
 }`;

// A small thrown rim, three peaks and a detached bead for each impact.
// Instances use the exact same birth time and coordinates as the thin lens
// on the surface. No rain or reflection pass touches the tunnel floor.
function impactGeometry(){
 const g=new T.InstancedBufferGeometry(),p=[],indices=[];
 for(let i=0;i<=12;i++){
   p.push(i/12,0,0,i/12,1,0);
   let k=i*2;
   if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
 }
 for(let i=0;i<2;i++){
    const k=p.length/3;
    p.push(-1,-1,i+1,-1,1,i+1,1,1,i+1,1,-1,i+1);
    indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 return g;
}
const impactVertex=`
 attribute vec3 cellAnchor;
 uniform float wxScreen,day,gold;
 varying vec4 light;
 varying vec3 bead;
 void main(){
    vec2 cell=cellAnchor.xy+floor(cameraPosition.xz/spacing);
    vec4 seed=site(cell);
    float T=duration(seed);
    float cycle=t/T+seed.w;
    float age=fract(cycle)*T,index=floor(cycle);
    vec2 hit=(cell+jitter(seed,index))*spacing;
    float d=length(hit-cameraPosition.xz);
    float gain=strength(seed,index)*(1.-smoothstep(4.,9.,d));
    if(age>.183||gain<.01||cover(vec3(hit.x,.1,hit.y))>.44||
       textureLod(chart,hit/chartSpan+.5,0.).r>.501){
       gl_Position=vec4(-3.,-3.,2.,1.);return;
    }
    point=vec3(hit.x,0.,hit.y);
    swellAt(d);
    vec3 p=point+vec3(0.,.006,0.);
    float r=age/.119;
    float motion=max(0.,r*(1.-r)*4.);
    float alpha=gain;
    float variation=.496+.614*seed.x;
    float rise=position.y;
    vec3 shade=mix(vec3(.09,.44,.713),vec3(.837,1.207,1.417),day);
    shade=mix(shade,vec3(1.387,.94,.576),gold*.648);
    if(position.z<.5){
      float angle=(position.x+seed.y)*6.283185;
      float jag=.28+.38*pow(.51+.49*sin(angle*3.+seed.z*23.),2.)+.34*pow(.501+.499*cos(angle*5.),3.);
      p.xz+=vec2(cos(angle),sin(angle))*(.019+.022*r+.008*rise*motion)*variation;
      p.y+=mix(-.019,.059*motion*jag*variation,rise);
      alpha*=motion*mix(.12,1.,rise);
      bead=vec3(0.);
    }else{
      float angle=seed.x*7.+position.z*3.262;
      float f=age/(.148+.036*seed.y-.023*(position.z-1.));
      p.y+=f*(1.-f)*.211*variation;
      p.xz+=vec2(cos(angle),sin(angle))*(.012+.037*f);
      float pixel=2.*length(p-cameraPosition)/(wxScreen*projectionMatrix[1][1]);
      p+=vec3(position.xy*max(.0052*variation,.84*pixel),0.)*mat3(viewMatrix);
      alpha*=smoothstep(.04,.22,f)*(1.-smoothstep(.68,1.,f));
      shade*=1.53;
      bead=position;
    }
    light=vec4(shade,.92*alpha);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const impactFragment=`
 varying vec4 light;
 varying vec3 bead;
 void main(){
    float alpha=bead.z<.5?1.:1.-smoothstep(.04,.96,dot(bead.xy,bead.xy));
    gl_FragColor=vec4(light.rgb,light.a*alpha);
 }`;

function cells(radius,farRadius=0){
 const cells=[];
 for(const layer of [0,1]){
   const r=layer?farRadius:radius;
   for(let x=-r;x<=r&&r>0;x++)for(let y=-r;y<=r;y++){
     let d=x*x+y*y;
     if(d<r*r&&(!layer||d>=36))cells.push([x,y,layer,d*(layer?6:1)]);
   }
 }
 cells.sort((a,b)=>a[3]-b[3]);
 return new T.InstancedBufferAttribute(new Float32Array(cells.flatMap(([x,z,i])=>[x,z,i])),3);
}
export function makeRain(scene,ctx,pass){
 const {u,motion}=pass;
 u.wxRoof={value:roofField(ctx)};
 const strips=new T.InstancedBufferGeometry();
 strips.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
 strips.setIndex([0,1,2,0,2,3]);
 function mesh(name,geom,anchors,vert,frag,order){
   const mat=new T.ShaderMaterial({uniforms:u,vertexShader:motion+shower+occlusion+vert,
      fragmentShader:frag,side:T.DoubleSide,depthWrite:false,transparent:true});
   mat.forceSinglePass=true;
   geom.setAttribute('cellAnchor',anchors);
   const o=new T.Mesh(geom,mat);
   o.name=name;o.layers.set(1);o.frustumCulled=false;o.renderOrder=order;o.visible=false;
   scene.add(o);return o;
 }
 const rain=mesh('一阵风过 · 雨脚',strips,cells(36,33),rainVertex,rainFragment,19);
 const drops=mesh('晴雨 · 水面的冠',impactGeometry(),cells(17),impactVertex,impactFragment,12);
 const cars=[0,1,2].map(i=>scene.getObjectByName('HT-31 '+(i+1)));
 const glass=windowRain(cars,u);
 const boat=scene.getObjectByName('海风号');
 const prev=V(),velocity=V();
 let last;
 function frame(o,v){
   const angle=o.rotation.y;
   v.set(o.position.x,o.position.z,Math.sin(angle),Math.cos(angle));
 }
 return function rainUpdate(s){
   const c=s.camera.position,level=u.wxRain.value;
   rain.visible=level>.002&&!s.dive;
   glass(s,rain.visible);
   if(!rain.visible){drops.visible=false;last=undefined;return}
   const veilPart=s.woods??0;
   u.wxVeil.value=(1-.41*veilPart)*(s.cabin?.85:1);
   for(let i=0;i<3;i++)frame(cars[i],u.wxCars.value[i]);
   frame(boat,u.wxBoat.value);
   const dt=s.time-last;
   if(dt>0&&dt<.21&&prev.distanceToSquared(c)<36){
     velocity.copy(c).sub(prev).multiplyScalar(1/dt).clampLength(0,24);
     u.wxAir.value.lerp(velocity,1-Math.exp(-14*dt));
   }else if(dt!==0)u.wxAir.value.set(0,0,0);
   last=s.time;prev.copy(c);
   strips.instanceCount=[2220,4120,6790,1e6][s.quality];
   strips.instanceCount=Math.min(strips.instanceCount,strips.attributes.cellAnchor.count);
   drops.visible=c.y<10.8&&s.quality>0&&s.inTunnel!==1;
   drops.geometry.instanceCount=Math.min(s.quality===1?318:900,drops.geometry.attributes.cellAnchor.count);
 };
}
