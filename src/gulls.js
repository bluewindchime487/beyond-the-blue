import * as T from 'three';
import { V,mix,limit,mod,ramp,tau } from './core.js';

// Black-tailed gull. All dimensions are in metres. +Z is the direction of
// flight. Station tables describe the fuselage and airfoils at full span.
function sculpture(detail){
 const p=[],ink=[],joint=[],tri=[];
 const white=0xfffef6, pearl=0xe4ecf4, cream=0xfff9dd, slate=0x849cb5, dark=0x23324a;
 const color=new T.Color();
 function sample(x,y,z,c,id,light=1){
  p.push(x,y,z);color.set(c);
  ink.push(color.r*light,color.g*light,color.b*light);joint.push(id);
 }
 function indices(a,b,c,d,forward=true){
  if(forward)tri.push(a,b,c,a,c,d);else tri.push(d,c,b,d,b,a);
 }
 function ellipse(sections,count,part,baseX=0){
  let start=p.length/3;
  for(let i=0;i<sections.length;i++){
   const [z,y,rx,ry,col,shade=1]=sections[i];
   for(let j=0;j<count;j++){
    let angle=j/count*tau;
    const u=Math.sin(angle),v=Math.cos(angle);
    const mat=part===0&&u>.14&&z<.042?slate:part===0&&u<-.34?white:col;
    sample(baseX+v*rx,y+ry*u,z,mat,part,shade*(.935+.065*u));
    if(i){
     let a=start+(i-1)*count+j,b=start+(i-1)*count+((j+1)%count);
     indices(a,b,b+count,a+count);
    }
   }
  }
 }
 // a continuous breast, neck, and rounded skull
 ellipse([
  [-.218,.003,.002,.002,pearl],[-.167,.009,.027,.024,pearl],
  [-.111,.006,.042,.039,pearl],[-.046,.002,.051,.052,pearl],
  [.023,.001,.054,.059,white],[.069,.003,.049,.051,white],
  [.105,.017,.042,.039,white],[.127,.034,.039,.037,white],
  [.148,.046,.043,.041,white],[.173,.048,.043,.043,white],
  [.199,.046,.034,.034,white],[.22,.042,.017,.021,cream],
  [.229,.04,.002,.002,cream]],detail?16:8,0);
 ellipse([[.203,.041,.017,.018,0xe7972a],[.223,.04,.018,.016,0xffc038],
  [.26,.038,.013,.011,0xffcb29],[.271,.038,.011,.013,0x4a3837],
  [.281,.037,.009,.012,0xf05131],[.29,.031,.006,.01,0xe95024],
  [.296,.024,.002,.002,0xff9938]],detail?10:5,3);
 if(detail)for(const s of [-1,1]){
  const dot=(x,y,z,radius,c)=>{
    const sections=[];
    for(let j=0;j<=6;j++){
      const a=Math.PI*(j/6-.5);
      sections.push([z+radius*Math.sin(a),y,radius*.49*Math.cos(a),radius*Math.cos(a),c]);
    }
    ellipse(sections,9,3,s*x);
  };
  dot(.0407,.055,.1804,.008,0xeb9140);
  dot(.0421,.055,.1804,.006,0x181322);
  dot(.045,.0572,.1822,.0014,0xfffde4);
  dot(.0138,.042,.2423,.00163,0x745237);
  // Tucked tarsi
  ellipse([[-.213,-.011,.0014,.0014,0xa8652c],[-.193,-.014,.009,.005,0xeb9e22],
    [-.177,-.023,.0036,.004,0xffa429],[-.095,-.027,.0045,.005,0xffb634]],7,0,.017*s);
 }
 // Rectrices, separated at their ends, and swept slightly downwards.
 for(let i=0;i<(detail?11:4);i++){
  const count=detail?11:4,k=2*(i+.5)/count-1;
  let offset=p.length/3;
  for(let j=0;j<4;j++)for(let side of [-1,1]){
    const u=[0,.591,.851,1][j];
    const a=k+side*(1.014/count)*(1.-.141*Math.pow(u,4));
    sample(a*(.025+.051*u),.008-.011*u-.014*a*a*u,-.118-u*(.183-.013*k*k),
      j===1||j===2?dark:white,2,.91+.06*side);
    if(j>0&&side>0){
      let m=offset+(j-1)*2;indices(m,m+1,m+3,m+2);
    }
  }
 }
 const stations=[
  [.034,.046,-.131,.006,.029],
  [.097,.041,-.149,.008,.021],
  [.175,.04,-.155,.011,.017],
  [.259,.052,-.145,.015,.015],
  [.348,.074,-.116,.018,.011],
  [.414,.084,-.091,.019,.009],
  [.486,.078,-.073,.019,.008],
  [.543,.055,-.077,.017,.007],
  [.606,.021,-.089,.014,.006],
  [.674,-.02,-.111,.009,.005],
  [.728,-.076,-.137,.005,.003],
  [.776,-.143,-.177,.003,.0018],
  [.803,-.198,-.2,.002,.0006]
 ];
 function part(u){
  const x=u*(stations.length-1),k=Math.min(Math.floor(x),stations.length-2);
  return stations[k].map((a,i)=>mix(a,stations[k+1][i],x-k));
 }
 const N=detail?48:12,K=detail?11:5;
 for(const s of [-1,1]){
  const outer=p.length/3,layer=(N+1)*(K+1);
  for(const side of [1,-1]){
   const base=p.length/3;
   for(let i=0;i<=N;i++){
    const t=i/N,[span,front,back,y,depth]=part(t);
    for(let j=0;j<=K;j++){
      const f=j/K;
      const scallop=.003*(.5+.5*Math.cos(42*Math.PI*t))*f**7*Math.sin(Math.PI*t);
      const z=mix(front,back,f)-scallop;
      const camber=y+.013*Math.sin(f*Math.PI)*Math.sin((.23+t*.72)*Math.PI);
      const thickness=side*depth*Math.sqrt(Math.max(0,4*f*(1-f)));
      let c=side>0?slate:pearl;
      if(f>.84||span<.063)c=white;
      // Dark subterminal band and the isolated white mirrors on the primaries
      if(t>.674+.093*(1-f))c=dark;
      if((t>.89&&t<.95&&f<.53)||(t<.831&&f>.962))c=white;
      const tone=1.-.17*Math.pow(f,4)+.05*Math.sin(35*t)-.105*Math.cos(104*t)*f**3-.128*Math.max(0,1-t*4.);
      sample(span*s,camber+thickness,z,c,1,tone);
      if(i&&j){
        const a=base+(i-1)*(K+1)+j-1;
        indices(a,a+K+1,a+K+2,a+1,s*side>0);
      }
    }
   }
  }
  for(let k=0;k<K;k++){
    const a=outer+N*(K+1)+k;
    indices(a,a+1,a+layer+1,a+layer,s>0);
  }
  if(detail){
   // Slotting on the trailing edge of the hand wing
   for(let j=0;j<9;j++){
    const t=.619+j*.038;
    let start=p.length/3;
    for(let i=0;i<=5;i++){
     const f=i/5;
     for(let sign of [-1,1]){
       const a=t+sign*.0197*(1.-.705*f**4);
       const [x,front,back,y]=part(a);
       const u=f*.032*Math.sin(t*Math.PI);
       sample(s*(x+u*.293),y-.011*f,back+.015-u*1.85,
         f>.93?white:t<.676?0xb7cad9:dark,1,1.+sign*.081);
     }
     if(i){
       const a=start+2*i-2;
       indices(a,a+1,a+3,a+2,s>0);
     }
    }
   }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(ink,3));
 geometry.setAttribute('joint',new T.Float32BufferAttribute(joint,1));
 geometry.setIndex(tri);
 geometry.computeVertexNormals();
 return geometry;
}
const wingVertex=`
attribute float joint;
attribute vec4 pose;
varying vec3 N,C,P;
void main(){
 vec3 p=position,n=normal;
 float ph=pose.x,amp=pose.y,bend=pose.z;
 if(joint==1.){
   float s=sign(p.x);
   float m=abs(p.x)-.034;
   // Continuous arm, wrist and primaries. The hand lags the elbow.
   vec3 angles=vec3(.235+bend,.127+.73*bend,-.318+.28*bend);
   angles+=vec3(.779,.93,1.092)*sin(vec3(ph)+vec3(.05,-.46,-1.06))*amp;
   vec3 arc=clamp(vec3(m,m-.203,m-.408),vec3(.0),vec3(.203,.205,.5));
   vec3 a=sin(angles),b=cos(angles);
   float rot=angles.x+smoothstep(.169,.228,m)*(angles.y-angles.x)
      +smoothstep(.359,.461,m)*(angles.z-angles.y);
   float S=sin(rot)*s,B=cos(rot);
   p.x=s*(.034+dot(arc,b))-p.y*S;
   p.y=dot(arc,a)+p.y*B;
   p.y+=.29*p.z*m*amp*cos(ph-.47);
   p.z-=.174*m*m*amp*(1.-cos(ph));
   n.xy=mat2(B,S,-S,B)*n.xy;
 }else if(joint==2.){
   p.x*=1.+.4*amp;
   p.y+=pose.w*(-p.z-.114);
 }
 p.y-=.018*amp*sin(ph);
 vec4 world=instanceMatrix*vec4(p,1.);
 N=normalize(mat3(instanceMatrix)*n);
 P=world.xyz;
 C=color;
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const plumage=`
uniform vec3 sun,fog;
uniform float daylight,warmth,density;
varying vec3 N,C,P;
void main(){
 vec3 norm=normalize(N);
 if(!gl_FrontFacing)norm=-norm;
 vec3 E=P-cameraPosition;
 float dist=length(E);
 float key=max(.0,dot(norm,sun));
 vec3 ambient=mix(vec3(.372,.492,.688),vec3(.814,.876,.98),.5+.5*norm.y);
 vec3 fill=mix(vec3(.034,.054,.126),ambient,daylight);
 vec3 lit=C*(fill+key*mix(vec3(.54,.47,.355),vec3(1.072,.534,.186),warmth)*daylight);
 float rim=pow(max(.0,1.-abs(dot(norm,E/max(.0001,dist)))),2.);
 lit=mix(lit,vec3(.025,.053,.108),.41*rim);
 lit+=vec3(.132,.119,.087)*key*rim*daylight;
 lit=mix(lit,fog,1.-exp(-density*density*dist*dist*3.1));
 gl_FragColor=vec4(lit,1.);
 #include <colorspace_fragment>
}
`;

// Precompute a smooth clearance envelope on either side of the railway.
// Bank in advance of shoreline houses instead of snapping up on contact.
function clearance(line,ground,side){
 const count=Math.ceil(line.length/4),unit=line.length/count;
 const raw=new Float32Array(count),safe=new Float32Array(count);
 for(let k=0;k<count;k++){
   const f=line.frame(k*unit);
   let top=0;
   for(let i=5;i<=(side===1?33:21);i+=2){
     const y=ground.height(f.p.x+side*i*f.r.x,f.p.z+side*i*f.r.z);
     if(y>.98)top=Math.max(top,17+y);
   }
   if(Math.abs(line.delta(line.station,k*unit))<59)top=Math.max(top,26);
   raw[k]=top;
 }
 for(let k=0;k<count;k++){
  for(let i=-42;i<=42;i++){
    safe[k]=Math.max(safe[k],raw[mod(k+i,count)]*(1.-ramp(9,42,Math.abs(i))));
  }
 }
 const at=i=>safe[mod(i,count)];
 return distance=>{
   const q=distance/unit,k=Math.floor(q),u=q-k;
   const a=at(k-1),b=at(k),c=at(k+1),d=at(k+2);
   return .5*(2*b+u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))));
 };
}
function escort(line,ground,side){
 const floor=clearance(line,ground,side);
 return (point,t,travel)=>{
   const r=side===1;
   const s=travel+(r?1.16+10.9*Math.sin(.214*t)+1.91*Math.sin(.412*t):
     23.63+6.85*Math.sin(t*.237)+4.33*Math.sin(.323*t));
   const sideDistance=r?5.35+10.8*(1.-Math.cos(.164*t))+.64*Math.sin(.361*t):
     12.57+2.62*Math.sin(t*.31)-4.96*Math.sin(.133*t);
   let y=r?8.56+3.14*(1.-Math.cos(.192*t))+.514*Math.sin(.342*t):
     14.46+2.21*Math.cos(.421*t)+2.64*Math.sin(.236*t);
   // Independent arc positions keep both companions outside the rail corridor.
   let f=line.frame(s);
   point.copy(f.p).addScaledVector(f.r,side*sideDistance);
   let base=floor(s)+.721*Math.sin(.35*t);
   // Give the masts in the four outer anchorages a wide vertical berth.
   if(sideDistance>12){
     let sailing=Math.max(
       ramp(99,46,Math.hypot(point.x-805,point.z-179)),
       ramp(94,42,Math.hypot(point.x+72,point.z-134)),
       ramp(122,72,Math.hypot(point.x+162,point.z-328)),
       ramp(68,18,Math.hypot(point.x-498,point.z-387))
     );
     base=Math.max(base,17.58*ramp(12,20,sideDistance)*sailing);
   }
   y=.5*(y+base+Math.hypot(y-base,2.047));
   point.y=y;
 };
}
function coastalOrbit(ground,x,z,radius,axis,height,start,rate,index){
 // local updrafts far beyond the carriage
 const a=radius+index*5,b=axis+index*3;
 const pos=(t,out)=>{
   const theta=start+index*.638+t*rate+.094*Math.sin(.38*t+index*1.82);
   out.x=x+a*Math.cos(theta)+3.66*Math.sin(.312*t+index);
   out.z=z+b*Math.sin(theta)+3.75*Math.cos(.25*t+index);
   out.y=height+2.68*index+3.44*Math.sin(.419*index+.214*t+start);
 };
 // A full orbit determines the altitude above coastal relief
 let lift=0;
 const probe=V();
 for(let k=0;k<64;k++){
   pos(k*tau/(64*rate),probe);
   lift=Math.max(lift,ground.height(probe.x,probe.z)+14.-probe.y);
 }
 return (v,t)=>{pos(t,v);v.y+=lift;};
}
export function createGulls(scene,line,ground){
 const crew=[
   [escort(line,ground,1),1.014,.932],
   [escort(line,ground,-1),1.043,5.26]
 ];
 const locals=[];
 const zones=[
   [-161,55,51,33,32,.13,.193,4],
   [449,282,58,35,19,2.18,-.183,3],
   [625,-143,38,54,12,5.61,.216,3],
   [116,383,68,33,23,.48,.163,3],
   [529,-339,61,39,23,4.97,-.178,2]
 ];
 for(const [x,z,a,b,h,s,r,count] of zones)for(let i=0;i<count;i++)
   locals.push([coastalOrbit(ground,x,z,a,b,h,s,r,i),1.157+.16*Math.sin(i*1.8+s),.413+3.73*i+s]);
 const uniforms={sun:{value:V()},fog:{value:new T.Color()},daylight:{value:1},warmth:{value:0},density:{value:.00072}};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:wingVertex,fragmentShader:plumage,vertexColors:true,side:T.DoubleSide});
 const tmp=new T.Object3D(),a=V(),b=V(),c=V(),direction=V(),h1=V(),h2=V(),cross=V();
 tmp.rotation.order='YXZ';
 function flock(members,close){
  const geo=sculpture(close);
  const motion=new T.InstancedBufferAttribute(new Float32Array(members.length*4),4);
  motion.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('pose',motion);
  const birds=new T.InstancedMesh(geo,mat,members.length);
  birds.name=close?'伴行双鸥':'海岬与港湾的鸥群';
  birds.frustumCulled=false;
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(birds);
  function pose(state){
   const {time:t,travel,speed}=state;
   let k=0;
   for(const [path,size,offset] of members){
    path(b,t,travel);
    if(!close&&state.camera.position.distanceToSquared(b)>555*555)continue;
    const step=.129;
    path(a,t-step,travel-step*speed);
    path(c,t+step,travel+step*speed);
    h1.subVectors(b,a);h2.subVectors(c,b);
    direction.subVectors(c,a);
    const turn=cross.crossVectors(h1,h2).y;
    const horizontal=Math.hypot(direction.x,direction.z);
    const roll=Math.atan2(2.*turn,9.81*step*step*horizontal+.000001);
    const phase=(t*(2.58+.112*Math.cos(offset))%1)*tau+offset;
    const flutter=.58*Math.sin(t*1.073+offset)+.42*Math.sin(.527*t+offset*2.);
    const flap=ramp(.175,.719,flutter);
    const slope=Math.atan2(direction.y,horizontal);
    const drift=.105*Math.sin(offset+t*1.12)+.083*Math.cos(.63*t+.43*offset);
    tmp.position.copy(b);
    tmp.rotation.set(-limit(slope,-.413,.467)-.018*flap*Math.cos(phase),
      Math.atan2(direction.x,direction.z),limit(-roll*.84+drift,-.84,.84),'YXZ');
    tmp.scale.setScalar(size);
    tmp.updateMatrix();
    birds.setMatrixAt(k,tmp.matrix);
    motion.setXYZW(k,phase,flap,.084*Math.cos(offset+.92*t),.093*Math.sin(.978*t+offset)-.23*slope);
    k++;
   }
   birds.count=k;
   motion.needsUpdate=true;
   birds.instanceMatrix.needsUpdate=true;
  }
  return {pose,birds,release(){scene.remove(birds);birds.dispose();geo.dispose();}};
 }
 const escortBirds=flock(crew,true),overWater=flock(locals,false);
 function update(state){
  uniforms.sun.value.copy(state.sun);uniforms.fog.value.copy(state.fog);
  for(const prop of ['daylight','warmth','density'])uniforms[prop].value=state[prop];
  escortBirds.pose(state);
  overWater.pose(state);
 }
 const dispose=()=>{escortBirds.release();overWater.release();mat.dispose();};
 return {update,dispose,near:escortBirds.birds,wild:overWater.birds};
}

