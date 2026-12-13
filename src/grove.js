import * as T from 'three';
import {buildShoals} from './rocks.js';
import {buildCanopy,timber} from './botany.js';
import {V,UP,fbm,rng,tau,col,paint,Batch,canvasTex,standard} from './core.js';
// An atlas of leaf coverage and local shading, painted with groups of tiny leaves at boot.
function clusters(){
 const random=rng(2741139);
 const map=canvasTex(1024,1024,c=>{
  for(let n=0;n<4;n++) {
   c.save();c.translate(256+(n%2)*512,256+Math.floor(n/2)*512);
   c.beginPath();c.ellipse(0,0,141,128,0,0,tau);c.fillStyle='#68857a';c.fill();
   for(let i=0;i<74;i++){
    let a=i*2.399963,t=Math.sqrt(1.-i/75);
    let x=Math.cos(a)*t*(160+random()*37),y=Math.sin(a)*t*(149+random()*45),r=33+random()*31;
    let gain=(.58-.21*y/210)*(.72+random()*.53);
    const leaf=(l,d,w,h,rot,ao)=>{
     c.fillStyle='rgb('+Math.floor(245*gain*ao)+','+Math.floor(255*random())+','+Math.floor(random()*165+65)+')';
     c.beginPath();c.ellipse(l,d,w,h,rot,0,tau);c.fill();
    };
    leaf(x,y,r*.61,r*.38,a,.87);
    for(let j=0;j<71;j++){
     let a=tau*random(),q=r*Math.sqrt(random()),l=Math.cos(a)*q,d=Math.sin(a)*q*.85;
     const w=6+random()*11;
     leaf(x+l,y+d,w,w*(.23+random()*.41),a+1.33*(random()-.5),(.84+.4*random())*(1.-.31*d/r))
    }
   }
   c.restore();
  }
 });
 map.colorSpace=T.NoColorSpace;return map;
}
function leafShader(){
 return new T.ShaderMaterial({
  uniforms:{leaflets:{value:clusters()},t:{value:0},fogTint:{value:col(0)},haze:{value:.00077},sun:{value:V()},day:{value:1},gold:{value:0},
    viewer:{value:V()},reach:{value:V()},wind:{value:1}},
  vertexShader:`
   uniform float t;
   uniform vec3 reach,viewer;
   attribute vec3 offset,form,base;
   varying vec3 hue,world,lv;
   varying vec2 leafUV;
   varying float vHaze;
   void main(){
    vec3 eye=cameraPosition-offset;float dist=length(eye);
    vec3 front=eye/dist;
    vec3 x=normalize(cross(vec3(0.,1.,0.),front)+vec3(.0001,0.,0.));
    vec3 up=cross(front,x);
    float phi=form.z;
    float a=sin(phi)*.28+sin(t*.76+offset.z*.31)*.029;
    vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    vec3 delta=x*v.x*form.x+up*v.y*form.y;
    float end=min(reach.z,reach.x+max(form.x,form.y)*reach.y);
    if(end>0.&&dist<end&&distance(viewer,cameraPosition)<.05)
     delta*=smoothstep(.42,.87,dist/end);
    vec3 pos=offset+delta;
    pos.x+=.116*sin(t*1.81+offset.x*.43+offset.z*.76)*min(1.,form.x*.24);
    pos.z+=.087*cos(offset.z*.52+t*1.29);
    vec4 mv=viewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    vHaze=length(mv.xyz);
    float k=floor(mod(phi,4.));
    leafUV=.5*(vec2(mod(k,2.),floor(k*.5))+(position.xy*.956+.5));
    hue=base;
    world=offset;
    lv=x*v.x*1.91+up*v.y*1.91+front*max(.0,1.-2.81*dot(v,v));
   }`,
  fragmentShader:`
   uniform sampler2D leaflets;uniform vec3 fogTint,sun;
   uniform float t,haze,day,gold;
   varying vec3 hue,world,lv;
   varying vec2 leafUV;
   varying float vHaze;
   void main(){
    vec4 e=texture2D(leaflets,leafUV);
    if(e.a<.38)discard;
    float spark=e.g-.5;
    vec3 N=normalize(lv);
    float diffuse=clamp(dot(N,sun)*.57+.46+.16*spark+.37*(e.r-.43),.0,1.);
    float rim=1.-abs(dot(normalize(cameraPosition-world),N));
    float sunlight=pow(diffuse,1.53)*(.61+.73*e.r);
    float shade=clamp(.83*N.y*.5+.36+.73*(e.r-.44),.05,1.2);
    vec3 core=vec3(.0045,.045,.049)+vec3(.012,.064,.021)*shade;
    vec3 tint=mix(hue,hue*vec3(1.33,.78,.52),gold);
    vec3 light=core+tint*(sunlight*1.12+.18*shade);
    light+=smoothstep(.57,.86,e.r)*diffuse*diffuse*rim*vec3(.19,.16,.028);
    light*=.11+.92*day;
    light*=1.-.126*sin(world.x*.098+world.z*.128+t*.41);
    light+=vec3(.014,.022,.08)*(1.-day);
    float a=haze*vHaze;
    gl_FragColor=vec4(mix(light,fogTint,1.-exp(-a*a)),1.);
    #include <colorspace_fragment>
   }`
 });
}
export function buildGroves(scene,region,ground,towns,line) {
 const rt=rng(25930),r=rng(2932),distantWood=new Batch(),stands=new Map();
 const leaf=leafShader(),centers=[],scales=[],colors=[],nearTrees=[];
 const palettes=[0x9fbb2e,0x5b9733,0x448c3f,0x82ae28,0x96b338,0x709e30,0x3f8053];
 const twigs=standard({side:T.DoubleSide});
 const crown=(p,w,h,c)=>{
  centers.push(p.x,p.y,p.z);scales.push(w,h,1898*r());colors.push(c.r,c.g,c.b);
 }
 function tree(x,z,height,style=0){
  const floor=ground.height(x,z);
  if(floor<1.36||ground.dist(x,z)<5.5||towns.blocked(x,z,1.3))return;
  const H=height*(.9+r()*.2);
  const root=V(x,floor-.4,z),bough=V(x+(.5-r())*.1*H,floor+H*.47,z+(.5-r())*.13*H);
  const width=style===1?.22*H:style===2?.61*H:.51*H;
  const treeColor=paint(style===1?0x407545:palettes[Math.floor(r()*palettes.length)],.65+r()*.39);
  if(ground.dist(x,z)<47&&x>135&&x<394&&z>-442){
   let p=line.frame(line.find(x,z));
   if(p.r.dot(root.clone().sub(p.p))<0) return;
  }
  let near=ground.dist(x,z)<44||((x>-289&&x<-97)&&(z<148&&z>-52));
  const trunk=style===1?.033:.039;
  let knee,fork,woods;
  if(near&&ground.dist(x,z)<80)nearTrees.push([x,z,floor,H,width]);
  ground.shade(x,z,width*1.42,.72);
  ground.shade(x-.29*H,z-.54*H,width*1.46,.53);
  ground.shade(x-.57*H,z-.76*H,width*1.44,.64);
  if(near){
    // The main camera, reflection and shadow frusta see different stands.
    const tile=Math.round(x/256)*64+Math.round(z/256);
    if(!stands.has(tile))stands.set(tile,new Batch());
    woods=stands.get(tile);
    fork=root.clone().lerp(bough,.61).add(V(.027*H*rt(),0,.028*H*rt()));
    knee=root.clone().lerp(fork,.34).add(V(.011*H*Math.sin(z),0,.013*H*Math.cos(x)));
    const leader=root.clone().addScaledVector(UP,H*(style===1?.92:.77));
    const R=trunk*H;
    timber(woods,[root,knee,fork,bough,leader],[1.48*R,.91*R,.82*R,.51*R,.048*R],10,0x614b39,H);
    for(let i=0;i<4;i++){
     let az=rt()*tau;
     const start=root.clone().add(V(Math.cos(az)*H*.097,.13,Math.sin(az)*H*.097));
     const toe=start.clone();toe.y=ground.height(toe.x,toe.z)-.16;
     const heel=toe.clone().lerp(knee,.45).addScaledVector(UP,.046);
     const flare=style===1?.51:.42+rt()*.24;
     timber(woods,[toe,heel,knee],[.20*R,flare*R,.81*R],4,0x5a4739,az);
     if(i<2&&H>3.1&&rt()<.76){
      let p=start.clone().addScaledVector(UP,.47);
      crown(p,H*.4,H*.27,paint(treeColor,.56));
     }
    }
   }else if(style===1){
    // A cypress skirts the ground. Taper into the bottom whorl rather than
    // exposing the top of a column against the fine outer crown.
    const leader=root.clone().addScaledVector(UP,.183*H);
    distantWood.pole(root,leader,.026*H,.0015*H,0x59453b,5,false,.65);
   }else{
    const split=root.clone().lerp(bough,.61);
    const along=V(Math.cos(H),0,Math.sin(H));
    split.addScaledVector(along,-.023*H);
    distantWood.pole(root,split,.039*H,.022*H,0x6b4c3a,5,false,.67);
    distantWood.pole(split,bough.clone().addScaledVector(along,.07*H),.023*H,.005*H,0x654331,4,false,.82);
    if(H>4.2){
     const limb=split.clone().addScaledVector(along,-.162*H).addScaledVector(UP,.21*H);
     distantWood.pole(split,limb,.015*H,.0025*H,0x684736,4,false,.83);
    }
   }
  if(style===1){
   for(let i=0;i<6;i++){
    const h=i/5;
    let p=root.clone().addScaledVector(UP,H*(.26+h*.68));
    let w=width*1.77*(1.12-.59*h);
    crown(p,w,.459*H,paint(treeColor,.74+h*.62));
   }
  }else{
   let n=near?9:4;
   for(let j=0;j<n;j++){
    const a=j*2.4+H,k=r()*.19+.47;
    const off=j===n-1?0:k*width;
    let p=root.clone().add(V(Math.cos(a)*off,H*(.59+j/n*.23+r()*.063),Math.sin(a)*off));
    let w=width*(.77+r()*.49)*(near?1.25:1.56);
    crown(p,w,w*(.61+r()*.29),paint(treeColor,.62+.55*j/n+r()*.18));
    if(near&&j<n-1){
     const d=V(Math.cos(a),0,Math.sin(a)),side=V(-d.z,0,d.x);
     const f=.13*j-.32,joint=fork.clone().lerp(f<0?knee:bough,Math.abs(f));
     const collar=joint.clone().addScaledVector(d,.037*H).addScaledVector(UP,.068*H);
     const bend=joint.clone().lerp(p,.57).addScaledVector(side,.053*H*Math.sin(a*7.))
       .addScaledVector(UP,H*(.015-.072*Math.cos(a*2.)));
     timber(woods,[joint,collar,bend,p],[.023*H,.018*H,.010*H,.0015*H],4,0x5d4a3b,a);
     const spur=bend.clone().lerp(p,.69).addScaledVector(side,(j%2?1:-1)*.097*H);
     woods.pole(bend,spur,.008*H,0,0x594536,4,false,.66);
    }
    if(near&&j%3===0)crown(p.clone().add(V(.05*H,.096*H,.085*H)),w*.72,w*.61,paint(treeColor,1.08));
   }
  }
 }
 // Slender seaside cypress leads into the tower, with lower windswept pines on its exposed side.
 for(let [x,z,H,k] of [[-153,68,6.4,1],[-151,72,8.1,1],[-160,74,5,1],[-188,80,7.6,1],[-194,77,8.6,1],[-149,40,6.7,2],[-142,43,4.7,2],[-187,38,6.31,0],[-159,28,5.2,2],[-202,91,8,1]])tree(x,z,H,k);
 for(let i=0;i<115;i++){
  const a=tau*r(),x=-174+Math.cos(a)*(16+r()*52),z=65+Math.sin(a)*(15+r()*21);
  if(x>-149&&z<67&&z>37)continue;
  tree(x,z,1.4+r()*3.3,r()<.062?1:0)
 }
 for(let p of towns.hubs)for(let i=0;i<3;i++){
  let a=tau*r();tree(p.x+Math.cos(a)*(7.3+r()*4.3),p.z+Math.sin(a)*(7.3+r()*4.3),3.71+r()*7.11,r()<.35?1:0)
 }
 for(let j=0;j<ground.islands.length;j++){
  let [x,z,w,d,angle,h]=ground.islands[j];
  if(j<5||h<7)continue;
  let distant=j>=39;
  let count=Math.min(395,Math.floor(w*d/(distant?51:26)));
  for(let i=0;i<count;i++){
   const t=tau*r(),k=r()**.46;
   const l=Math.cos(t)*w*k,b=Math.sin(t)*d*k;
   const X=x+l*Math.cos(angle)-b*Math.sin(angle),Z=z+l*Math.sin(angle)+b*Math.cos(angle);
   if(ground.dist(X,Z)<9.1)continue;
   if(X>28&&X<82&&Z<45&&Z>-114)continue;
   if(X>-87&&X<242&&Z>411&&Z<526&&ground.dist(X,Z)<39)continue;
   let amount=fbm(X*.025,Z*.025);
   if(amount<.44||r()<.17)continue;
   tree(X,Z,(3.25+r()*6.55)*(distant?1.35:1.)*(.57+amount*.68),r()<.087?1:0);
  }
 }
 for(let s=-73;s<72;s+=2.8){
   let p=line.frame(line.station+s).v(15+r()*4);
   tree(p.x,p.z,4+r()*4.2,r()<.43?1:2);
 }
 buildShoals(scene,region,ground,towns);
 distantWood.send(scene,twigs,true,true);
 for(const stand of stands.values())stand.send(scene,twigs,true,true);
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
 geo.setAttribute('offset',new T.InstancedBufferAttribute(Float32Array.from(centers),3));
 geo.setAttribute('form',new T.InstancedBufferAttribute(Float32Array.from(scales),3));
 geo.setAttribute('base',new T.InstancedBufferAttribute(Float32Array.from(colors),3));geo.instanceCount=centers.length/3;
 geo.setIndex([0,1,2,0,2,3]);
 const grove=new T.Mesh(geo,leaf);grove.frustumCulled=false;grove.name='Saltwind grove';scene.add(grove);
 const canopy=buildCanopy(scene,geo.attributes,leaf.uniforms);
 grove.castShadow=true;leaf.shadowSide=T.DoubleSide;
 grove.customDepthMaterial=new T.ShaderMaterial({
  uniforms:leaf.uniforms,vertexShader:leaf.vertexShader,
  fragmentShader:`
   #include <packing>
   uniform sampler2D leaflets;
   varying vec2 leafUV;
   void main(){
    if(texture2D(leaflets,leafUV).a<.52)discard;
    gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
   }`
 });
 return {nearTrees,trees:centers.length/3,
  update(s){
   const u=leaf.uniforms;
   u.t.value=s.time;u.day.value=s.daylight;u.gold.value=s.warmth;u.sun.value.copy(s.sun);
   u.fogTint.value.copy(s.fog);u.haze.value=s.density;
   canopy(s);
  }
 };
}
