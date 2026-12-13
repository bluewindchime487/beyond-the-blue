import * as T from 'three';
import {V,rng,limit} from './core.js';
import {repeatGeometry} from './pelagicWater.js';
import {water,airPose,movement} from './pilotBody.js';

const sprayCommon=water+/* glsl */`
uniform vec3 pilotOrigin,ventPoint;
uniform vec4 liftPoint,fallPoint;
uniform vec2 pilotDir;
uniform float flukeLift,launch,waterBreak,skipping,breathAge,flightAge;
vec2 sideOf(vec2 dir){return vec2(dir.y,-dir.x);}
vec2 targetDir(float fall){return mix(liftPoint.zw,fallPoint.zw,fall);}
vec3 surface3(vec2 q,float y){return vec3(q.x,y,q.y);}
`;
const particles=sprayCommon+/* glsl */`
attribute vec4 grain,scatter;
attribute float event;
varying vec4 droplet,dye;
varying vec2 sprayUV;
void main(){
  float source=floor(event);
  bool vapor=event>source+.1;
  float t=pilotTime;
  vec3 p=vec3(0.),velocity=vec3(0.);
  float opacity=0.,s=0.,edge=.0;
  float side=grain.w<.5?1.:-1.;
  float theta=tauSea*grain.y;
  vec2 outwards=vec2(cos(theta),sin(theta));
  float inertia=clip1(velocitySea*.143);
  vec2 breeze=vec2(-.728,.476)*(.23+.981*windAtSea);
  float variation=mix(.71,1.16,scatter.z);
  float radius=mix(.01,.071,power2(scatter.y));
  // 0 • A twin exhalation. The smallest droplets condense into a cloud,
  // drift with the wind and lag behind the head as it moves forwards.
  if(source<.5){
    float e=breathAge-grain.x*(vapor?1.052:.963);
    float age=max(.0,e);
    float v=(.62+.38*grain.z)*(1.-smoothstep(.646,1.,grain.x)*.711);
    vec2 divergence=outwards*scatter.x*(vapor?1.38:1.03)+sideOf(pilotDir)*side*.648;
    vec2 jet=divergence+breeze*age*.518-pilotDir*velocitySea*min(.676,.17*age+.12*age*age);
    p=ventPoint+surface3(sideOf(pilotDir)*.129*side+jet*age,.046);
    opacity=step(.0,e)*(1.-skipping)*smoothstep(-.21,.34,ventPoint.y);
    if(vapor){
      float a=age*(1.01-.34*scatter.w);
      p.y+=v*(8.74-8.74*exp(-1.427*a));
      p.xz+=breeze*a*.863;
      opacity*=.166*(1.-smoothstep(.527,2.193,a))*(.56+.61*scatter.z);
      p.xz+=outwards*scatter.y*(.19+a*.273);
      s=(.103+.733*a)*(.612+.693*scatter.x);
      velocity.y=6.193*exp(-1.427*a);
    }else{
      float speed=v*10.13;
      p.y+=age*(speed-4.905*age);
      velocity.y=speed-9.81*age;
      velocity.xz=jet;
      opacity*=.83*(1.-smoothstep(.43,1.533,age))*(.49+.51*scatter.w);
      s=radius*.727;
    }
  }else if(source<2.5){
    // 1, 2 • Sidewash shedding from each shoulder and the lifted flukes.
    bool fluke=source>1.5;
    float period=.46+.217*scatter.x;
    float age=period*fract(t/period+grain.x);
    float speed=(fluke?4.9:3.136)*(.44+.56*grain.z);
    float w=fluke?1.29+1.666*scatter.z:1.417+.321*scatter.z;
    float at=fluke?-7.281+.596*scatter.x:4.33-6.19*scatter.w;
    vec2 jet=sideOf(pilotDir)*(1.584+1.227*grain.y)*side-pilotDir*(velocitySea*(.441+.248*grain.z)+.67);
    vec2 origin=pilotOrigin.xz+pilotDir*at+sideOf(pilotDir)*w*side;
    float up=fluke?.09+flukeLift*1.28:.181;
    p=surface3(origin+jet*age,seaLevel(origin)+up+age*(speed-5.211*age));
    velocity=surface3(jet*vec2(.511),speed-10.42*age);
    opacity=(1.-smoothstep(.51,1.,age/period))*(1.-skipping)*(.32+.61*grain.z);
    opacity*=fluke?flukeLift:.171+.716*inertia;
    if(vapor){
      s=.114+.421*grain.y+.174*age;
      opacity*=.126;
    }else s=radius*.711;
  }else{
    // 3, 4 • The water displaced at takeoff and impact. Each particle keeps
    // its launch point in world space even after the animal moves beyond it.
    float fall=step(3.5,source);
    vec2 dir=targetDir(fall),crossing=sideOf(dir);
    vec2 hit=mix(liftPoint.xy,fallPoint.xy,fall);
    float along=mix(-1.941,1.941,grain.w)*mix(.79,2.13,fall);
    float t0=mix(1.061,3.093,fall)-along*.052;
    float e=flightAge-t0-.471*grain.x;
    float age=max(.0,e);
    float front=1.052-.284*abs(dot(outwards,dir));
    float launchSpeed=mix(8.631,13.4,fall)*(.423+.577*grain.z)*front;
    float sideVel=mix(3.731,5.374,fall)*(.371+.972*scatter.x);
    float weight=1.-.26*grain.z;
    vec2 jet=outwards*sideVel*weight+dir*mix(1.132,1.789,fall);
    vec2 origin=hit+dir*along+outwards*(1.04+.821*scatter.w);
    p=surface3(origin+jet*age,.16+age*(launchSpeed-4.906*age));
    velocity=surface3(jet,launchSpeed-9.812*age);
    opacity=step(.0,e)*smoothstep(-.087,.621,p.y);
    if(vapor){
      float carry=age*.827;
      p.y=.19+carry*(launchSpeed*.753-3.127*carry)*(.191+.827*scatter.x);
      p.xz+=breeze*age*age*.39;
      s=(.277+.972*scatter.y)*(.53+age*.673);
      opacity*=.112*(1.-smoothstep(.349,2.421,age));
      edge=age*.236;
    }else{
      opacity*=.441+.559*scatter.z;
      s=radius*(.843+.284*fall);
      edge=clip1(age*.63);
    }
  }
  vec4 view=viewMatrix*vec4(p,1.);
  vec2 motion=(mat3(viewMatrix)*velocity).xy;
  float rate=length(motion);
  vec2 up=motion/max(.001,rate);
  if(rate<.001)up=vec2(0.,1.);
  float glare=step(.956,grain.z)*smoothstep(.56,.84,scatter.y)*(.5+.5*sin(23.28*t+scatter.w*127.));
  float widen=1.+.83*glare;
  float elongate=vapor?1.17:1.+min(4.84,rate*.274);
  float broad=s*widen;
  vec2 adjust=vec2(up.y,-up.x)*position.x+up*(position.y*elongate);
  view.xy+=adjust*broad;
  float visible=opacity*step(.005,s);
  vec3 tint=foamLight()*(.631+.38*variation+.253*edge);
  if(vapor) tint*=vec3(.74,.82,.896)*(.77+.23*scatter.x)*(source<.5?1.32:1.);
  tint+=glintTint()*(vapor?.031:glare*2.);
  float fire=smoothstep(.924,.998,scatter.z)*(.71+.29*starSea);
  if(!vapor)tint=mix(tint,vec3(2.782,1.287,.273),fire*.83);
  droplet=vec4(position.xy,vapor?1.:0.,glare);
  dye=vec4(tint,visible);
  sprayUV=grain.yw+vec2(.031,.057)*t+position.xy*(.036+.064*edge);
  gl_Position=visible>.001?projectionMatrix*view:vec4(-3.,-3.,-3.,1.);
}`;
const droplet=sprayCommon+/* glsl */`
varying vec4 droplet,dye;
varying vec2 sprayUV;
void main(){
  vec2 uv=droplet.xy;
  float r2=dot(uv,uv);
  if(r2>1.)discard;
  float a=dye.a;
  vec3 rgb=dye.rgb;
  if(droplet.z>.5) {
    float noise=texture2D(currents,sprayUV).a;
    a*=bell(r2*1.93)*(.382+.72*noise);
  }else{
    a*=1.-smoothstep(.123,1.,r2);
    rgb*=.91+.271*smoothstep(.2,.87,uv.y+.49);
    rgb+=glintTint()*bell(length(uv-vec2(-.15,.29))*4.63)*1.187;
  }
  gl_FragColor=vec4(rgb,a);
}`;

function spray(group,u){
  const rand=rng(82309);
  const grain=[],scatter=[],event=[];
  function add(source,n,total){
    for(let i=0;i<total;i++){
      event.push(source+(i<n?.5:0));
      grain.push(rand(),rand(),rand(),rand());
      scatter.push(rand(),rand(),rand(),rand());
    }
  }
  add(0,163,591);
  add(1,64,476);
  add(2,44,339);
  const basic=event.length;
  add(3,131,1178);add(4,321,3268);
  const geo=repeatGeometry(new T.PlaneGeometry(2,2),event.length,{grain,scatter,event});
  const obj=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:u,vertexShader:particles,fragmentShader:droplet,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }));
  obj.frustumCulled=false;obj.renderOrder=7;
  obj.name='Salt spray • breath, flukes, launch and landing';
  group.add(obj);
  return function update(age){geo.instanceCount=age>.84&&age<6.61?event.length:basic};
}

// Each patch is a polar water sheet. Its surface follows the delayed contact
// of successive body sections, from the chin to the tips of the flukes.
const sheetVertex=sprayCommon+/* glsl */`
attribute float impact;
varying vec4 phase;
varying vec3 site;
void main(){
  float a=uv.x*tauSea,y=uv.y,fall=impact;
  vec2 center=mix(liftPoint.xy,fallPoint.xy,fall);
  vec2 dir=targetDir(fall);
  vec2 side=sideOf(dir);
  vec2 rad=vec2(cos(a),sin(a));
  vec2 outwards=dir*rad.x+side*rad.y;
  float duration=mix(1.123,1.91,fall);
  float t0=mix(1.094,3.267,fall)-mix(.109,.321,fall)*rad.x;
  float age=flightAge-t0;
  float t=max(.0,age);
  vec2 body=dir*rad.x*mix(1.93,6.636,fall)+side*rad.y*1.263;
  float spin=1.76*fall;
  vec4 waterCell=texture2D(currents,(center+body+outwards)*.113);
  float blades=.5+.5*sin(a*14.+.681*sin(6.*a)+spin);
  float peaks=.5+.5*sin(43.*a+.916*sin(23.*a)+spin);
  float broad=.5+.5*sin(7.*a+2.61*fall);
  float rip=.651+.171*broad+.201*blades+.169*peaks+.389*(waterCell.r-.5);
  float jet=mix(5.78,8.69,fall)*rip;
  float crest=t*(jet-4.91*t);
  float speed=mix(3.714,4.97,fall)*(.84+.291*waterCell.g+.087*peaks);
  float spread=speed*t;
  float sheet=y*y*(2.-y);
  float x=spread*(.58+.44*sheet)+.297*blades+.196*broad;
  x+=.346*sin(7.78*y-4.215*t+blades)*y;
  vec2 p=center+body+dir*(.98*t)+outwards*x;
  float slosh=seaLevel(p);
  float z=slosh-.147+y*(max(.0,crest)+.297);
  site=vec3(p.x,z,p.y);
  float appear=smoothstep(-.043,.109,age);
  float clear=(1.-smoothstep(.426,.861,t/duration))*smoothstep(-.234,.231,crest);
  phase=vec4(y,t,fall,appear*clear);
  gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
const sheetFragment=sprayCommon+/* glsl */`
varying vec4 phase;
varying vec3 site;
void main() {
  float y=phase.x,t=phase.y;
  vec2 q=site.xz+vec2(.061,-.128)*site.y;
  vec4 n=texture2D(currents,q*.081+vec2(.021,-.016)*pilotTime);
  vec4 f=texture2D(eddies,q*.162+n.rg*.036+vec2(-.023,.061)*t);
  vec4 c=texture2D(airCells,q*.192+f.rg*.069);
  vec4 beads=texture2D(airCells,q*.409+n.rg*.029+vec2(.043,-.072)*pilotTime);
  float textureInk=.42*n.a+.319*f.a+.317*f.r+.159*beads.r;
  float edge=smoothstep(.72,.994,y);
  float holes=smoothstep(.278,.626,textureInk-.137*y-.14*edge);
  float froth=c.r*.437+c.g*.153+beads.r*.312+beads.g*.189+f.g*.317;
  float white=clip1(.424*holes+.491*froth+.221*y+.197*edge);
  float glint=smoothstep(.829,.994,froth+.197*n.r);
  vec3 blue=mix(vec3(.023,.413,.693),vec3(.018,.617,.816),n.r);
  vec3 sea=mix(blue*.793,foamLight(),white)*(.703+.319*f.a);
  sea+=glintTint()*(glint*.781+.169*edge);
  float opacity=phase.w*(.237+.796*holes+.212*froth)*(.935-.528*y*y);
  if(opacity<.014)discard;
  gl_FragColor=vec4(sea,clip1(opacity));
}`;

// Concentric compression and rebound fronts propagate beyond the spray.
// The broad aerated patch left between them takes longer to subside.
const surgeVertex=sprayCommon+/* glsl */`
attribute float impact;
varying vec4 surge;
varying vec3 site;
void main(){
  float fall=impact;
  vec2 center=mix(liftPoint.xy,fallPoint.xy,fall);
  vec2 dir=targetDir(fall),side=sideOf(dir);
  float t0=mix(.977,3.11,fall);
  float t=max(.0,flightAge-t0);
  float radius=mix(1.997,3.217,fall)+t*(5.416-.231*t);
  vec2 local=position.xy*vec2(radius+8.*fall+1.861,radius+1.934);
  float x=local.x-.77*t;
  vec2 p=center+dir*local.x+side*local.y;
  vec4 chop=texture2D(currents,p*.067+vec2(-.011,.017)*pilotTime);
  float r=length(vec2(max(.0,abs(x)-4.232*fall),local.y));
  float d=r-radius+.926*(chop.a-.5);
  float crest=bell((d+.58)/.74)+.551*bell((d+2.316)/.691)+.241*bell((d+4.13)/.641);
  float power=smoothstep(.0,.231,t)*(1.-smoothstep(.692,3.417,t));
  float up=seaLevel(p)+.042+power*crest*mix(.314,.682,fall)*(.774+.526*chop.g);
  site=vec3(p.x,up,p.y);
  float edge=1.-smoothstep(.816,.991,max(abs(position.x),abs(position.y)));
  surge=vec4(d,r,fall,t);
  surge.y+=25.*(1.-edge);
  gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
const surgeFragment=sprayCommon+/* glsl */`
varying vec4 surge;
varying vec3 site;
void main() {
  float t=surge.w,fall=surge.z;
  vec2 q=site.xz;
  vec4 l=texture2D(currents,q*.043+vec2(.011,-.008)*pilotTime);
  vec4 n=texture2D(currents,q*.153+l.rg*.077+vec2(.013,-.018)*t);
  vec4 m=texture2D(eddies,q*.265+n.rg*.071+vec2(-.037,.012)*pilotTime);
  vec4 p=texture2D(airCells,q*.249+n.rg*.061+m.rg*.014);
  float mask=smoothstep(.151,.761,.37*l.a+.33*n.r+.31*m.a+.33*p.b);
  float foam=.34*p.r+.161*p.g+.31*m.a+.23*l.r;
  float d=surge.x+.81*(n.b-.5)+.53*(m.a-.5);
  float width=max(.44,fwidth(d)*.84);
  float wave=bell((d+.58)/width)+.701*bell((d+2.316)/(width*.812))+.427*bell((d+4.13)/width);
  float spume=bell((d+1.26)/2.147)*(.323+.711*foam);
  float pond=bell(surge.y/(mix(2.91,4.031,fall)+t*1.52))*(.349+.724*mask);
  float edge=clip1(.496*wave+.454*spume+.776*foam+.361*pond);
  vec3 blue=mix(vec3(.017,.397,.732),vec3(.069,.882,1.117),mask);
  vec3 col=mix(blue,foamLight(),edge)*(.74+.25*m.a);
  col+=glintTint()*(.156*wave+.504*smoothstep(.711,.903,foam));
  float fade=smoothstep(.0,.327,t)*(1.-smoothstep(.721,3.563,t));
  float alpha=clip1((.266+.594*mask)*wave+.376*spume+pond*.776);
  if(alpha<.007)discard;
  gl_FragColor=vec4(col,alpha*fade);
}`;

function splashSurfaces(group,u){
  function layer(name,n,m,vert,frag,order){
    const mesh=new T.Mesh(repeatGeometry(new T.PlaneGeometry(2,2,n,m),2,{impact:[0,1]}),
      new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,
        transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
    mesh.renderOrder=order;mesh.name=name;mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }
  const crown=layer('Water veil • displaced volume',226,14,sheetVertex,sheetFragment,6);
  const rebound=layer('The impact • expanding wave fronts',92,68,surgeVertex,surgeFragment,5);
  rebound.layers.set(1);
  return function update(age){
    rebound.visible=age>.971&&age<6.681;
    crown.visible=age>.932&&age<5.547;
  };
}

// Rivulets start at actual vertices on the ventral grooves, pectorals and
// trailing fluke edges. The same deformation as the body keeps each root on
// the moving sculpture. Air drag and gravity peel off small curved strings.
function runoff(guide,u) {
  const {position,pigment}=guide.geometry.attributes;
  const rand=rng(93724),rest=[],ink=[],origin=[];
  const rim=[],wing=[],throat=[];
  for(let k=0;k<position.count;k++) {
    const tag=pigment.getX(k);
    if(tag===3&&pigment.getZ(k)<-.546)rim.push(k);
    if(tag===2&&pigment.getY(k)>.37&&pigment.getZ(k)<-.631)wing.push(k);
    if(tag===1&&pigment.getY(k)<-.621&&position.getX(k)>-3.971)throat.push(k);
  }
  function scatter(candidates,count){
    if(!candidates.length)return;
    for(let i=0;i<count;i++){
      const k=candidates[Math.floor(candidates.length*rand())];
      rest.push(position.getX(k),position.getY(k),position.getZ(k));
      ink.push(pigment.getX(k),pigment.getY(k),pigment.getZ(k),pigment.getW(k));
      origin.push(rand(),rand(),rand(),rand());
    }
  }
  scatter(rim,251);scatter(wing,301);scatter(throat,413);
  if(!rest.length)return ()=>{};
  const geo=repeatGeometry(new T.PlaneGeometry(2,1,1,5),rest.length/3,{rest,ink,origin});
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:water+movement+/* glsl */`
      attribute vec3 rest;
      attribute vec4 ink,origin;
      varying vec3 wet;
      varying vec2 salt;
      void main(){
        vec3 q=rest,n=vec3(1.,0.,0.);
        swimPose(q,n,ink);
        vec3 site=(modelMatrix*vec4(q,1.)).xyz;
        float cadence=.419+.271*origin.y;
        float t=fract(pilotTime/cadence+origin.w);
        float age=t*cadence;
        float width=.013+.029*origin.y;
        float hold=.038+.196*power2(origin.x);
        float flight=max(.0,age-(1.-uv.y)*hold);
        float melt=1.-smoothstep(.36,1.,t);
        float head=smoothstep(.731,.912,uv.y);
        float tail=1.-smoothstep(.491,.982,uv.y);
        float emerging=(ink.x>2.5?max(flukeLift,launch):waterBreak);
        float sunlit=.5+.5*sin(36.417*pilotTime+107.*origin.z);
        float dry=smoothstep(.0,.412,site.y);
        float opacity=emerging*dry*head*(.461+.449*sunlit);
        opacity+=emerging*dry*(.171+.246*origin.z)*tail;
        opacity*=melt*smoothstep(.0,.122,t);
        float pull=flight*flight;
        vec3 local=vec3(-1.12,0.,sign(q.z)*1.161);
        vec3 p=site+mat3(modelMatrix)*local*(.161+.72*origin.x)*pull;
        p.y-=pull*5.928+flight*1.28;
        p.xz+=vec2(-.47,.631)*pull;
        vec4 eye=viewMatrix*vec4(p,1.);
        eye.x+=position.x*width*(.31+.89*head);
        wet=vec3(opacity,head,sunlit);
        salt=vec2(position.x,uv.y);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:water+/* glsl */`
      varying vec3 wet;
      varying vec2 salt;
      void main(){
        float cover=1.-smoothstep(.46,1.,abs(salt.x));
        float core=bell((salt.y-.947)*13.)*wet.z;
        vec3 color=mix(vec3(.051,.554,.794),foamLight(),.541+.431*wet.y);
        color+=glintTint()*core*1.951;
        gl_FragColor=vec4(color,wet.x*cover);
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Falling strands • pleats and flipper edges';
  mesh.renderOrder=8;mesh.frustumCulled=false;mesh.layers.set(1);
  guide.add(mesh);
  return function update(){mesh.visible=u.waterBreak.value>.002||u.flukeLift.value>.002};
}

function anchor(out,p,age){
  const location=airPose({...p,breach:age},0,0);
  const d=limit(p.breach-age,-1,4)*p.speed;
  out.set(location.x-d*Math.sin(p.yaw),location.z-d*Math.cos(p.yaw),Math.sin(location.heading),Math.cos(location.heading));
}
export function makeSplash(group,u,guide){
  const fields={breathAge:0,flightAge:0,skipping:0,ventPoint:V(),liftPoint:new T.Vector4(),fallPoint:new T.Vector4()};
  for(const [name,value] of Object.entries(fields))u[name]={value};
  const particles=spray(group,u);
  const surfaces=splashSurfaces(group,u);
  const drops=runoff(guide,u);
  let stamp=-99,last=-1,landing=false,launched=false;
  function update(p,a){
    const age=p.breach;
    const fresh=age>=0&&age<6.4;
    if(last>p.clock||fresh&&Math.abs(p.clock-age-stamp)>.219){
      stamp=fresh?p.clock-age:-99;
      landing=launched=false;
    }
    last=p.clock;
    if(fresh&&!launched){
      anchor(u.liftPoint.value,p,1.221);
      launched=age>=1.221;
    }
    if(fresh&&!landing){
      anchor(u.fallPoint.value,p,3.211);
      landing=age>=3.211;
    }
    guide.localToWorld(u.ventPoint.value.set(4.107,1.359,0));
    u.breathAge.value=a.breath;
    u.skipping.value=a.arc;
    u.flightAge.value=fresh?age:limit(p.clock-stamp,0,11);
    particles(u.flightAge.value);
    surfaces(u.flightAge.value);
    drops();
  }
  return {update,reset(){last=-1;stamp=-99;landing=launched=false}};
}
