import * as T from 'three';
import {V,col,mix,ramp,rng,UP,Batch,standard,tau} from './core.js';
import {chronometer} from './chronometer.js';
import {sculpture,localFrame} from './craft.js';
import {rockMaterial,natural} from './quarry.js';

export const RUIN=[8.32,20.047,-84.311,-.637];
const here=V(...RUIN),ang=RUIN[3],cs=Math.cos(ang),sn=Math.sin(ang);
function local(x,y,z){return V(here.x+x*cs+z*sn,here.y+y,here.z-x*sn+z*cs)}
export const centre=local(0,2.19,.081),watch=local(.72,1.963,5.03);
const env={time:{value:0},sunlight:{value:1},light:{value:0},summon:{value:99},invite:{value:99}};
function overgrowth(key){
 const m=rockMaterial(key,key==='stone'?.806:.543);
 m.vertexColors=true;m.roughness=.895;m.side=T.DoubleSide;
 m.onBeforeCompile=p=>{
  p.uniforms.glow=env.light;p.uniforms.invite=env.invite;
  p.vertexShader='varying vec3 stoneCoord,skyDir;\n'+p.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   stoneCoord=position;
   vec3 ns=abs(normal);
   vec2 plan=position.xz;
   if(ns.y<.563)plan=ns.z>ns.x?position.xy:position.zy;
   skyDir=(modelMatrix*vec4(normal,0.)).xyz;
   vMapUv=vNormalMapUv=(plan+vec2(.109,-.088)*position.z)*.67;
  `);
  p.fragmentShader='varying vec3 stoneCoord,skyDir;uniform float glow,invite;\n'+p.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 v=stoneCoord;
   float f=texture2D(map,v.xy*.28+v.zy*.142).g;
   float h=texture2D(map,v.xy*.81+v.zx*.471).r;
   float moss=smoothstep(.27,.49,f+.31*skyDir.y+(1.-smoothstep(.19,.91,v.y))*.18+.73*h);
   vec3 t=diffuseColor.rgb*5.02*mix(.47,1.35,smoothstep(.008,.19,h));
   vec3 g=mix(vec3(.042,.095,.015),vec3(.199,.313,.036),h*2.45+f);
   diffuseColor.rgb=mix(t,g,.89*moss);
   diffuseColor.rgb*=.8+.2*smoothstep(.09,.56,v.y);
  `).replace('#include <opaque_fragment>',`
   vec3 d=stoneCoord-vec3(.0,2.19,.097);
   float rim=exp(-.64*abs(length(d.xy)-1.11))*(.21+.79*abs(skyDir.z));
   float k=smoothstep(0.,2.6,invite)*(1.-smoothstep(5.,11.,invite));
   outgoingLight+=vec3(.14,.68,.64)*rim*(.031+k*.28)*glow*(.121+.48*diffuseColor.rgb+f*1.23);
   #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=>key+'lichen';
 return m;
}
function oldWall(scene,ctx){
 const site=localFrame(scene,...RUIN);
 const stone=overgrowth('stone'),root=overgrowth('roots');
 const bronze=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.43,side:T.DoubleSide,emissive:0x4c3c1a,emissiveIntensity:.34});
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const {parts}=sculpture(site,chronometer,{masonry:stone,bronze,dial:bronze,jewel:light,root});
 const pivot=localFrame(site,0,2.19,.081);
 for(const piece of [parts.dial,parts.jewel]){
   pivot.add(piece);piece.position.copy(pivot.position).negate();
 }
 const random=rng(816);
 for(let x=-3.82;x<=3.82;x+=.38){
   const a=local(x,0,0);const d=Math.abs(x)>1.2?.492:.29;
   ctx.block(a.x-d,a.z-d,a.x+d,a.z+d);
 }
 const herbs=new Batch(),tree=new Batch();
 const shade=[0x18532e,0x447a21,0x5e841f,0x246434,0x329436,0x8ca327,0x87b639];
 const leaf=(pt,axis,up,sz,c=0x7a9d41)=>{
    const dx=V().crossVectors(axis,up).normalize().multiplyScalar(sz*.354);
    const dz=axis.clone().normalize().multiplyScalar(sz);
    let b=pt.clone().addScaledVector(dz,.43).addScaledVector(up,sz*.131);
    let l=b.clone().add(dx).addScaledVector(up,-sz*.081),r=b.clone().sub(dx).addScaledVector(up,-sz*.092);
    let e=pt.clone().add(dz).addScaledVector(up,-sz*.18);
    herbs.tri(pt,b,l,c,.47,.89,.73).tri(pt,r,b,c,.62,.88,.92).tri(l,b,e,c,.77,1,1).tri(b,r,e,c,.94,.86,1.17);
 };
 function vine(start,length,width,angle){
   let last=start;
   const a=random()*tau;
   for(let i=1;i<=11;i++){
     let u=i/11;
     let p=start.clone().add(V(.068*Math.sin(9*u+a)+angle*u,-u*length,.067*Math.cos(7*u+a)+u*.104));
     tree.pole(last,p,width*(1-u+.121),width*(1-u),0x614f34,5,false);
     let h=i%2===0?-1:1;
     leaf(last,V(h*.9,-.238-random()*.55,.17+random()*.3),V(.11*h,.46,.96),.058+.141*random(),shade[~~(random()*7)]);
     if(i===1||i===2)leaf(last,V(-h,.607,.44),UP,.218,0x629832);
     last=p;
   }
 }
 for(let i=0;i<138;i++){
    const th= -1.15+1.632*random()**1.72,rad=2.348+random()*.056;
    let x=Math.sin(th)*rad,y=2.19+rad*Math.cos(th);
    let p=V(x,y,.53+random()*.206);
    if(i<52)vine(p,.261+1.26*random()*random(),.006+.01*random(),.19*(random()-.5));
    leaf(p,V(random()-.5,.59,.312),V(0,0,1),.212,shade[~~(random()*7)]);
 }
 for(let k=0;k<2;k++){
   let sign=k?1:-1;
   for(let n=0;n<47;n++){
     let h=random()*(k?1.7:2.8);
     let p=V((2.051+random()*.59)*sign,h,.712-.214*random());
     vine(p,.271+random()*.719,.016,sign*random()*.143);
   }
   for(let i=0;i<168;i++){
     let x=sign*(1.44+2.146*random()),z=.36+random()*1.47;
     const w=local(x,0,z);
     let y=Math.max(.3,ctx.height(w.x,w.z)-here.y+.009);
     for(let j=0;j<7;j++)leaf(V(x,y,z),V(random()-.5,.04+random(),random()-.5),UP,.041+.283*random(),shade[~~(random()*6)]);
   }
 }
 for(let i=0;i<57;i++){
   let p=V(random()*2.97-1.88,2.31,.503);
   if(i<40)p=V(-2.52+.413*random(),2.61,.251+random()*.413);else p=V(2.73+random()*.75,1.02,.374);
   let x=p.x;
   leaf(p,V(random()-.64,.823,random()*.52),UP,.21+random()*.287,shade[~~(random()*6)]);
 }
 tree.send(site,standard(),true,true);
 herbs.send(site,standard({side:T.DoubleSide}),false,true);
 // Rubbled stepping stones guide the eye from the main path without blocking it.
 const trail=new Batch();
 for(let [x,z,d,az] of [[1.73,-77.1,.82,.54],[2.49,-77.81,1.08,.71],[3.25,-78.37,.86,.691],[4.15,-79.17,1.23,.49],[5.17,-79.8,.95,.55],[6.01,-80.5,1.03,.314],[6.63,-81.22,1.53,.83],[7.05,-81.87,1.22,.54]]){
   const q=V(x,ctx.height(x,z)-.065,z);
   const dir=V(Math.cos(az),0,Math.sin(az)),front=V(-dir.z,0,dir.x);
   const corners=[];
   const normals=V(ctx.height(x-.31,z)-ctx.height(x+.31,z),.62,ctx.height(x,z-.31)-ctx.height(x,z+.31)).normalize();
   const c=col(0x836e58).lerp(col(0xa1a99d),random());
   for(let j=0;j<9;j++){
     let a=tau*j/9;const v=q.clone().addScaledVector(dir,d*(.53+.264*random())*Math.cos(a)).addScaledVector(front,(.257+.176*random())*Math.sin(a));
     v.y=ctx.height(v.x,v.z)+.031+.041*random();corners.push(v);
   }
   const top=q.clone().addScaledVector(UP,.14);
   for(let j=0;j<9;j++){
     let a=corners[j],b=corners[(j+1)%9];
     trail.tri(top,b,a,c,1,.91,.95);
     trail.quad(a,b,b.clone().addScaledVector(UP,-.168),a.clone().addScaledVector(UP,-.168),c,.8,.84,.55,.55);
   }
 }
 trail.send(site.parent,standard({side:T.DoubleSide}));
 ctx.region.add(site,114,-1,false);
 let phase=0;
 return s=>{
   let t=s.ruinTime??99;
   let k=ramp(0,2.6,t)*ramp(11,5,t);
   pivot.rotation.z=.076*Math.sin(s.time*.353)+.28+tau*ramp(.21,8.94,t);
   light.color.setRGB(1.05+3.96*k,1.14+2.877*k,.734+k);
   bronze.emissiveIntensity=.14+.342*(1.-s.daylight)+.617*k;
 };
}

// The positions alternate between natural clusters above grass and a shoal
// swimming through the ring. Each insect retains its own breath and phase.
function lanterns(scene,ctx){
 const R=rng(8338);
 const spots=[],choices=[],fins=[];
 for(let i=0;i<3584;i++){
   const a=R()*tau,r=Math.sqrt(R()),t=R(),u=R(),v=R(),q=R();
   const atTree=i<1017,atRing=!atTree&&i<1921;
   let x=atTree?Math.sin(a)*r*11.3:atRing?here.x+r*5*Math.sin(a):(R()-.5)*41;
   let z=atTree?-122+Math.cos(a)*r*9.17:atRing?here.z+r*5*Math.cos(a):-52-R()*72;
   let y=ctx.height(x,z)+.25+Math.pow(t,2.5)*(atTree?6.04:atRing?2.37:2.71);
   if(atRing&&t<.32)y+=.41;
   spots.push(x,y,z);
   choices.push(u,v,q,atTree?1:atRing?2:0);
   // Rainbow wrasse. The caudal fin is forked, with orange rims.
   const coord=R(),phi=R()*tau;
   let g=t*.84+.16,half=.233*Math.sin(t*Math.PI)**.64*(1.189-.732*t);
   let X=.458-t*.772,Y=Math.sin(phi)*half,Z=Math.cos(phi)*half*.682;
   if(coord>.821){
     let con=.68+.32*Math.abs(Math.sin(phi));
     X=-.298-.315*g*con;
     Y=Math.sin(phi)*(.018+.257*g**1.328);
     Z=.029*(1-g)*Math.cos(phi);
   }
   if(coord<.148){
     X=.263-.578*t;
     Y=(coord<.083?1:-1)*Math.sin(t*Math.PI)**.96*(.089+.19*R());
     Z=.047*Math.cos(phi);
   }
   fins.push(X,Y,Z);
 }

 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(spots,3));g.setAttribute('habit',new T.Float32BufferAttribute(choices,4));g.setAttribute('dart',new T.Float32BufferAttribute(fins,3));
 const u={...env,height:{value:980},dial:{value:centre}};
 const sh=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,vertexShader:`
  attribute vec4 habit;attribute vec3 dart;
  varying vec3 tint;varying float focus;
  uniform float time,light,summon,invite,height;
  uniform vec3 dial;
  const float tau=6.2831853;
  void main(){
   float x=habit.x,y=habit.y,z=habit.z;
   float swirl=time*(.225+.291*z)+x*78.;
   float theta=swirl+1.7*sin(.413*time+z*42.);
   vec3 p=position;
   vec2 move=vec2(sin(theta+position.z*.29),cos(swirl+3.02*y));
   p.xz+=move*(.291+.79*z);
   p.y+=.264*sin(2.13*swirl+1.31*p.z)+.23*cos(.71*time+y*6.);
   float reach=0.;
   float lit=smoothstep(.12,.91,sin(4.81*swirl+2.3*y))*.916+.047;
   float breath=.56+.44*pow(.5+.5*cos(1.44*time+z*55.),2.);
   vec3 color=mix(vec3(.613,1.36,.113),vec3(1.78,.83,.089),y*.86);
   color=mix(color,vec3(.142,1.166,.877),smoothstep(.71,.85,x)*.69);
   float size=.164+.156*z;
   if(habit.w==0.){
      // Edge swarms lift with the same warm current that moves the boughs.
      float flight=smoothstep(.64,.992,sin(.726*time+position.z*1.117));
      p.y+=flight*(.37+1.617*y);
      p.x+=.364*flight*sin(.671*time+z*23.);
      size+=.067*y;
      lit+=.119*flight;
   }
   if(habit.w==1.){
     float age=summon-(position.y-18.)*.372-x*.71;
     float rise=smoothstep(0.,3.51,age)*(1.-smoothstep(4.,10.,age));
     float a=y*tau+.81*age-1.76*x;
     vec3 f=vec3(sin(a)*(1.6+2.78*z),18.9+4.52*x+2.4*sin(age*.39),-122.+3.42*cos(a));
     p=mix(p,f,rise);
     color=mix(color,vec3(1.07,1.24,.439),rise);
     lit+=rise*.29;
     size+=rise*.056;
   }
   if(habit.w==2.){
     float age=invite;
     float phase=age-.58*y;
     float a=smoothstep(.1,3.67,phase)*(1.-smoothstep(9.,13.41,phase));
     float d=smoothstep(5.47,12.,age);
     vec3 right=vec3(.804,0.,.595),ahead=vec3(.595,0.,-.804);
     float angle=.069*sin(time)+1.42*smoothstep(5.53,7.31,age)+.327*sin(d*13.);
     vec3 horizontal=right*cos(angle)+ahead*sin(angle);
     vec3 lengthwise=ahead*cos(angle)-right*sin(angle);
     vec3 fish=dart;
     float bend=(.51-dart.x);
     fish.z+=sin(time*4.08-6.5*bend)*.194*bend*bend;
     fish.y+=.036*cos(time*2.6-3.*bend);
     vec3 body=fish.x*horizontal+fish.z*lengthwise+vec3(0.,fish.y,0.);
     vec3 at=dial+vec3(.0,.19*sin(time*1.72)+d*3.,0.)+right*(.35*sin(age*1.24)-3.*d)+ahead*(d*11.47-.36);
     vec3 dest=at+body*(1.42+smoothstep(6.,8.,age)*.71);
     p=mix(p,dest,a);
     vec3 iridescence=.50+.49*cos(6.28*(vec3(.0,.672,.336)+vec3(.322+.083*fish.x+fish.y*.941+.121*sin(.72*time))));
     float eye=smoothstep(.026,.061,distance(fish.xy,vec2(.311,.048)));
     color=mix(color,(iridescence+vec3(.054,.039,.061))*(.046+.621*eye),a);
     lit=mix(lit,.73+.27*lit,a);
     size=mix(size,.068+.055*z,a);
     reach=a;
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   float d=max(.071,gl_Position.w);
   float amp=(.32+.72*y)*lit*breath*(1.-smoothstep(26.,61.,d))*smoothstep(.05,.45,d);
   focus=clamp(1.5/d,0.,1.);
   tint=color*(amp*1.81+.23*reach)*light;
   gl_PointSize=clamp(size*height*projectionMatrix[1].y*.557/d,2.7,88.);
  }`,fragmentShader:`
  varying vec3 tint;varying float focus;
  void main(){
    vec2 p=gl_PointCoord-.5;float n=dot(p,p);
    float pixel=exp(-n*431.)*1.65;
    float glow=(.128+.036*focus)*exp(-n*37.)+.043*exp(-n*17.);
    gl_FragColor=vec4(tint*(pixel+glow),1.);
  }`});
 const o=new T.Points(g,sh);o.renderOrder=11;o.layers.set(1);o.frustumCulled=false;o.name='小满 · 逐光的鱼群';scene.add(o);
 return s=>{
   let k=s.camera.position;
   o.visible=env.light.value>.004&&Math.abs(k.x)<55&&k.z<-36&&k.z> -160;
   u.height.value=s.pixelH;
 };
}
function shafts(scene,ctx){
 const geo=new T.BufferGeometry();
 let ps=[],attr=[],ix=[];
 for(let i=0;i<21;i++){
   const [x,z,rad]=[[1.15,-63,1.21],[-3.4,-73.56,1.617],[4.87,-79.658,1.34],[7.47,-84.82,2.36],[11.79,-87.35,2.134],[-6.65,-82.3,2.43],[-.83,-95.214,1.18],[.1,-102,1.73],[4.01,-119.01,2.04],[-7.211,-116,1.49],[.09,-122,1.71],[3.36,-92.74,1.08],[106,-10.41,1.37],[123,-8.14,1.14],[134,-12.32,2.12],[116,6.78,1.69],
     [.433,-78.93,1.694],[-1.425,-91.566,1.649],[3.021,-102.314,1.19],[-3.61,-67.811,1.13],[.172,-58.111,1.25]][i];
   const floor=ctx.height(x,z)-.73;
   for(let j=0;j<11;j++){
     let h=j*1.056;
     for(let n=0;n<2;n++){
       const sign=n?1:-1;
       let w=rad*(1.-.48*h/11);
       ps.push(x+h*.57+sign*w*.91,floor+h,z+h*.341-sign*w*.504);
       attr.push(n,j*.1,i);
       let k=ps.length/3;
       if(j&&n)ix.push(k-4,k-3,k-1,k-1,k-2,k-4);
     }
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('st',new T.Float32BufferAttribute(attr,3));geo.setIndex(ix);
 const mat=new T.ShaderMaterial({uniforms:env,depthWrite:false,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,vertexShader:`
 varying vec3 uvw,vpos;attribute vec3 st;
 void main(){uvw=st;vpos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 uvw,vpos;uniform float light,time,sunlight;
 void main(){
   float x=uvw.x-.5,y=uvw.y,a=uvw.z;
   float d=distance(cameraPosition,vpos);
   float l=exp(-x*x*22.)*smoothstep(.063,.293,y)*(1.-smoothstep(.526,1.,y));
   float w=x+.013*sin(time*.54+a)+.025*sin(.783*time+.38*a);
   float streak=.026+.041*pow(.5+.5*cos(w*38.+2.*sin(w*32.+time*.34+a)),4.);
   streak+=.019*pow(.5+.5*cos(w*116.+.46*sin(w*62.+time*.54+a)),5.);
   streak+=.032*smoothstep(.27,.8,cos(w*25.+a+sin(time*.97+.275*a)));
   l*=streak*smoothstep(.45,3.2,d)*(1.-smoothstep(26.,66.,d));
   vec3 c=mix(vec3(1.29,1.16,.731)*sunlight,vec3(.049,.168,.324),light);
   gl_FragColor=vec4(c*l,1.);
  }`});
 mat.forceSinglePass=true;const ob=new T.Mesh(geo,mat);ob.layers.set(1);ob.renderOrder=9;scene.add(ob);
 return s=>{ob.visible=s.camera.position.z< -29||s.camera.position.x>80&&s.camera.position.z<25&&s.camera.position.y>13};
}
export function makeSylvan(scene,ctx){
 const update=[oldWall,lanterns,shafts].map(fn=>fn(scene,ctx));
 return {update(s){
   env.light.value=Math.max(ramp(1.05,1.813,s.solar),ramp(0,1.2,s.fireflyTime??36)*ramp(14,8,s.fireflyTime??36),ramp(0,1.16,s.ruinTime??36)*ramp(15,9,s.ruinTime??36));env.summon.value=Math.min(35,s.fireflyTime??36);
   env.sunlight.value=(1.-.87*s.rain)*s.daylight;
   env.time.value=s.time;env.invite.value=Math.min(35,s.ruinTime??36);
   for(const fn of update)fn(s);
 }};
}
