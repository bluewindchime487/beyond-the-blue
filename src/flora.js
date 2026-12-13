import * as T from 'three';
import {V,mix,sat,noise,fbm,ramp,tau,rng,paint,col,UP,limit} from './core.js';
// Seaside cosmos, miniature daisies, buttercups and beach grass.
// The points of each blade and each petal are lifted, cupped and rotated in 3-D.
function prototype(lod){
 const detailed=lod===0,grass=lod===3;
 const position=[],dye=[],ids=[],baseColor=[],r=rng(3449);
 const add=(x,y,z,kind,ink,c)=>{
  position.push(x,y,z);dye.push(kind,ink);baseColor.push(...col(c).toArray());
  return position.length/3-1;
 }
 function strip(a,b,c,d){ids.push(a,b,c,b,d,c)}
 function edge(a,b){strip(a,a+1,b,b+1)}
 const green=0x77a62c;
 if(grass) {
  for(let k=0;k<5;k++){
   const a=k*2.4,dx=.062*Math.cos(a),dz=.062*Math.sin(a),H=.5+r()*.48;
   const base=add(dx+dz*.56,0,dz-dx*.56,0,.36,0x689233);
   add(dx-dz*.56,0,dz+dx*.56,0,.31,0x6b8e31);
   const m=add(2.1*dx+dz*.35,H*.74,2.1*dz-dx*.35,0,.88,green);
   add(2.1*dx-dz*.35,H*.74,2.1*dz+dx*.35,0,.95,green);
   const e=add(3.045*dx+dz*.147,H*.924,3.045*dz-dx*.147,0,.88,0x85ae2c);
   add(3.135*dx-dz*.207,H*.908,3.135*dz+dx*.20,0,1.035,0xa8bd3a);
   const tip=add(5.5*dx,H,5.5*dz,0,1.36,0xc7d658);
   edge(base,m);edge(m,e);ids.push(e,e+1,tip);
  }
 }else if(lod<2) {
  for(let j=0;j<(detailed?2:1);j++){
    let prev;
    for(let k=0;k<=(detailed?4:1);k++){
     let y=k/(detailed?4:1),w=.007*(1.-.43*y);
     let i=add(j?0:-w,y,j?-w:0,0,.37+.53*y,0x698923);
     add(j?0:w,y,j?w:0,0,.56+.47*y,0x608324);
     if(k)edge(prev,i);prev=i;
    }
  }
  for(let k=0;k<(detailed?6:2);k++){
   let a=k*2.399,b=.24+k*(detailed?.102:.28),d=.16+.08*r();
   const dx=Math.cos(a),dz=Math.sin(a);
   let h=.09+.09*r();
   let p=add(0,b,0,0,.48,0x5c7e20),q=add(.36*d*dx+dz*.04,b+h*.74,.36*d*dz-dx*.04,0,.92,green);
   add(.55*d*dx-dz*.026,b+h*.76,.55*d*dz+dx*.026,0,.79,green);
   add(d*dx,b+h,d*dz,0,1.02,0x9cb735);ids.push(p,q,q+1,q,q+1,q+2);
  }
 }
 if(!grass){
   const n=detailed?10:lod===1?7:6;
   for(let j=0;j<n;j++){
    const angle=j*tau/n,dx=Math.cos(angle),dz=Math.sin(angle),p=.127*(1.+r()*.29);
    function pt(l,h,d,tone){
     let i=add(p*(dx*l-dz*d),1+h*p,p*(dz*l+dx*d),1,tone,0xffffff);
     baseColor[i*3]=l;baseColor[i*3+1]=d;baseColor[i*3+2]=j;
     return i;
    }
    if(detailed){
     const u=pt(.058,-.03,.0,.405);
     const H=.214+.385*r();
     const a=pt(.391,H*.26,-.168,.894),b=pt(.427,H*.22,0,.735),c=pt(.401,H*.28,.165,.919);
     const d=pt(.725,H*.608,-.28,1.074),e=pt(.729,H*.593,0,.942),f=pt(.743,H*.663,.27,1.137);
     const g=pt(.906,H+.031,-.248,1.308),w=pt(.943,H-.014,0,1.12),h=pt(.904,H+.044,.237,1.364);
     const j0=pt(1.037,H+.034,-.136,1.27),j1=pt(.981,H+.016,.002,1.146),j2=pt(1.016,H+.039,.143,1.32);
     ids.push(u,a,b,u,b,c);
     strip(a,b,d,e);strip(b,c,e,f);strip(d,e,g,w);strip(e,f,w,h);strip(g,w,j0,j1);strip(w,h,j1,j2);
    }else if(lod===1){
     const a=pt(.05,-.03,0,.55),b=pt(.76,.23,-.32,1.01),c=pt(.81,.28,.305,1.19),d=pt(1.,.26,0,1.31);
     ids.push(a,b,c,b,c,d);
    }else{
     const a=pt(0,0,0,.65),b=pt(.86,.08,-.523,1.18),c=pt(.86,.24,.523,1.18);ids.push(a,b,c);
    }
   }
   if(lod<=1){
    let center=add(0,1.035,0,2,1.012,0xf59510);
    let prev;
    for(let j=0;j<=n;j++){
     const a=tau*j/n;
     const b=add(Math.sin(a)*.036,1.006,Math.cos(a)*.036,2,.92,0xff8c05);
     if(j)ids.push(center,prev,b);prev=b;
    }
    if(detailed)for(let j=0;j<19;j++){
      let a=j*2.39996;
      const v=.029*Math.sqrt((j+1)/20),p=Math.sin(a)*v,z=Math.cos(a)*v;
      let t=add(p-.005,1.018,z,2,1.12,0xffb318);
      add(p+.005,1.018,z,2,.81,0xffbc10);
      add(p,1.04-v*.21,z+.006,2,1.51,0xffe34c);
      add(p,1.038-.21*v,z-.007,2,1.27,0xffde3e);strip(t,t+1,t+3,t+2)
    }
   }
 }
 return {p:new T.Float32BufferAttribute(position,3),d:new T.Float32BufferAttribute(dye,2),c:new T.Float32BufferAttribute(baseColor,3),i:new T.Uint16BufferAttribute(ids,1)};
}
function wildShader(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{t:{value:0},wind:{value:1},day:{value:1},gold:{value:0},fog:{value:col(0)},haze:{value:.00073}},
  vertexShader:`
  attribute vec3 origin,petal,scalePhase,base;attribute vec2 pigment;
  uniform float t,day,gold,wind,haze;
  uniform vec3 fog;
  varying vec3 rgb,blossom;
  void main(){
   float phase=scalePhase.z;
   float gust=sin(.496*origin.x+.181*origin.z-t*2.126)+.52*sin(.576*origin.z+.47*origin.x+1.409*t);
   float buoy=sin(phase+3.5*t)*.044;
   vec3 p=position;
   float a=phase+gust*.167;
   float s=sin(a),c=cos(a);
   float blade=1.-step(.1,pigment.x);
   bool flower=abs(pigment.x-1.)<.5;
   blossom=flower?vec3(base.xy,1.):vec3(0.);
   if(flower)p.y+=base.x*base.x*(.016*sin(phase+base.z*4.512)+.01*gust);
   if(pigment.x>.1){
    p.y-=1.;
    float tilt=.83+.470*sin(phase*1.39)+.14*gust;
    p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz;
    p=p*scalePhase.y;
    p.y+=1.;
   }
   p.xz=mat2(c,s,-s,c)*p.xz;
   float b=clamp(p.y,0.,1.);
   float d=distance(cameraPosition,origin);
   p.xz+=vec2(.186+.21*gust*wind+buoy-.27*s,.186*c+.102*gust)*b*b;
   p.y-=.06*b*b*(.42+.36*gust);
   p*=scalePhase.x;
   p+=origin;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   vec3 color=flower?petal:base*mix(1.,.77+.218*s,blade);
   if(flower){
    float facing=.5+.5*sin(phase+base.z*.62832);
    color*=.811+.214*facing+.072*gust;
    color=mix(color,color*vec3(1.11,.707,.416)+vec3(.045,.018,.004),1.-smoothstep(.09,.64,base.x));
   }
   float light=.89+.16*gust+.22*sin(origin.x*.251+origin.z*.22+t*.417);
   color*=pigment.y*light;
   color+=vec3(.014,.028,.013)*blade;
   color*=mix(vec3(.091,.128,.238),vec3(1.09,1.018,.987),day);
   color*=mix(vec3(1.),vec3(1.42,.802,.56),gold);
   rgb=mix(fog,color,exp(-d*d*haze*haze));
  }`,
  fragmentShader:`
   varying vec3 rgb,blossom;
   void main(){
    vec3 outC=rgb;
    if(blossom.z>.5){
     float vein=blossom.y/(.199+blossom.x*.812);
     float line=sin(vein*69.+.5*sin(blossom.x*5.32));
     float fade=1.-smoothstep(.041,.257,fwidth(vein));
     float inner=1.-smoothstep(.42,.92,blossom.x);
     outC*=1.+fade*(.066*line-.054*cos(vein*27.6))*(.16+.84*inner);
     outC*=1.+.106*smoothstep(.264,.336,abs(vein));
    }
    gl_FragColor=vec4(outC,1.);
    #include <colorspace_fragment>
   }`
 });
}
export function buildFlora(scene,ground,line,towns){
 const rnd=rng(862389),bank=Array.from({length:4},(_,i)=>prototype(i)),mat=wildShader();
 const colors=[0xfffef2,0xffda19,0xff6321,0xff7183,0xffedf0,0x91a3ff,0xf795d4,0x614dda,0xffcf1e,0xffe6a4,0xfffcef,0xff734f,0xff6253].map(col);
 const patches=new Map();
 function sow(x,z,y,size,color,grass){
  const xx=Math.floor(x/14),zz=Math.floor(z/14);
  let key=xx+'.'+zz+'.'+grass;
  if(!patches.has(key))patches.set(key,{o:[],k:[],color:[],grass,center:V((xx+.5)*14,y,(zz+.5)*14)});
  const b=patches.get(key);
  b.o.push(x,y-.096,z);b.k.push(size,.81+rnd()*.67,318*rnd());b.color.push(color.r,color.g,color.b);
 }
 const meadow=(cx,cz,w,d,angle=0,density=1,fine=false)=>{
  for(let i=0;i<Math.floor(3.14*w*d*density*1.43);i++){
    const a=tau*rnd(),k=Math.sqrt(rnd()),u=Math.sin(a)*k*w,v=Math.cos(a)*k*d;
    const x=cx+u*Math.cos(angle)-v*Math.sin(angle),z=cz+u*Math.sin(angle)+v*Math.cos(angle);
    let y=ground.height(x,z);
    if(y<1.64||ground.dist(x,z)<2.83||towns.blocked(x,z,-1))continue;
    const dark=ground.shadow(x,z);if(dark<.53)continue;
    const wisp=noise(x*.123,z*.104),tone=noise(x*.057,z*.088);
    const c=rnd();
    let flower=c<.116+.45*ramp(.28,.68,wisp);
    if(!flower&&!fine&&rnd()<.51)continue;
    let j=0;
    const bank=tone*.56+noise(x*.185,z*.132)*.38+rnd()*.11;
    if(rnd()<.18)j=rnd()<.61?0:1;
    else if(bank<.32)j=rnd()<.76?7:5;
    else if(bank<.434)j=rnd()<.85?1:2;
    else if(bank<.54)j=rnd()<.69?0:9;
    else if(bank<.66)j=rnd()<.77?3:6;
    else j=rnd()<.62?12:2;
    let h=(.76+rnd()*.48)*(.82+.43*wisp);
    let n=flower?1+Math.floor(rnd()*3.5):1;
    if(fine&&!flower)n+=1;
    for(let m=0;m<n;m++){
      let X=x+.56*(.5-rnd()),Z=z+.55*(.5-rnd());
      sow(X,Z,ground.height(X,Z),h*(flower?.69+.38*rnd():.56+.386*rnd()),colors[j],!flower)
    }
  }
 }
 meadow(39,-63,8,48,.045,5.69,true);
 meadow(52.6,-42,13,22,.12,1.35);
 meadow(-160,48,47,36,-.1,1.29);
 meadow(-194,78,46,25,-.1,.81);
 meadow(262,-409,102,32,-.30,2.19);
 meadow(333,-441,66,31,-.32,1.13);
 meadow(170,-413,71,24,-.31,.62);
 meadow(817,-198,39,110,-.27,.77);
 meadow(835,-276,41,44,-.36,1.03);
 meadow(630,323,88,58,-.6,.51);
 meadow(109,513,135,41,.18,1.77);
 meadow(194,524,95,39,-.24,1.17);
 meadow(-50,456,73,40,.53,.97);
 meadow(-10,249,42,57,.52,.58);
 // More exposed on the leeward end: short grass descends well below the wildflowers.
 meadow(41,-105,11,25,.24,2.82,true);
 meadow(59,-85,19,21,.05,.98);
 meadow(30,-75,6.8,44,.04,1.81);
 meadow(279,-393,56,9,-.26,1.03);
 for(let i=0;i<17340;i++){
  const x=24+29*rnd(),z=-127+91*rnd(),y=ground.height(x,z);
  if(y<.74||y>8.15||towns.blocked(x,z,-1))continue;
  const t=noise(x*.32,z*.38);
  if(t<.28)continue;
  sow(x,z,y,.27+.57*t+.11*rnd(),colors[1],true);
 }
 
 const tiles=[];
 for(let b of patches.values()){
   let n=b.o.length/3;if(n<1)continue;
   let attrs=[b.o,b.k,b.color].map(a=>new T.InstancedBufferAttribute(new Float32Array(a),3));
   let meshes=[];
   for(let j of (b.grass?[3]:[0,1,2])){
     let proto=bank[j],g=new T.InstancedBufferGeometry();
     g.setIndex(proto.i);g.setAttribute('position',proto.p);g.setAttribute('pigment',proto.d);g.setAttribute('base',proto.c);
     g.setAttribute('origin',attrs[0]);g.setAttribute('scalePhase',attrs[1]);g.setAttribute('petal',attrs[2]);
     g.instanceCount=n;g.boundingSphere=new T.Sphere(b.center.clone(),15);
     let flowers=new T.Mesh(g,mat);flowers.layers.set(1);flowers.name='Wildflowers '+j;flowers.visible=false;
     scene.add(flowers);meshes.push(flowers);
   }
   tiles.push({p:b.center,m:meshes,n});
 }
 const u=mat.uniforms;
 return {tiles,
  update(s){
   const cam=s.camera.position;
   u.t.value=s.time;u.wind.value=s.wind;u.day.value=s.daylight;u.gold.value=s.warmth;u.fog.value.copy(s.fog);u.haze.value=s.density;
   for(let b of tiles){
    let d=cam.distanceTo(b.p),q=(s.quality+1)/3;
    if(b.m.length===1){
     b.m[0].visible=d<(37+q*45);
     b.m[0].geometry.instanceCount=Math.ceil(b.n*ramp(37+q*45,18+q*25,d));
    }else{
     let level=d<12+q*9?0:d<34+q*18?1:d<216+q*107?2:3;
     for(let i=0;i<b.m.length;i++)b.m[i].visible=i===level;
     if(level<3)b.m[level].geometry.instanceCount=Math.ceil(b.n*ramp(217+q*107,87,d));
    }
   }
  }
 };
}
