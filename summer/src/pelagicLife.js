import * as T from 'three';
import {V,rng,tau,mix,ramp} from './core.js';
import {Shell,repeatGeometry} from './pelagicWater.js';

// A tapered fusiform body, forked caudal fin, a sail and two swept pectorals.
// The deeper-bodied reef species share the armature but have different profiles.
function tinyFish(detail) {
  const fish=new Shell();
  const xs=detail?[[-.285,.014],[-.245,.031],[-.182,.047],[-.113,.077],[-.041,.099],
       [.08,.121],[.183,.13],[.287,.115],[.346,.093],[.401,.065],[.477,.025],[.489,0]]:
       [[-.269,.011],[-.126,.071],[.123,.129],[.334,.105],[.48,.005]];
  fish.patch(xs.length-1,detail?12:7,(u,v,i)=>{
    const [x,w]=xs[i],a=tau*v;
    return [x,w*Math.sin(a),w*.63*Math.cos(a),0,u,Math.sin(a),v];
  });
  for(const sign of [-1,1]) {
    fish.patch(detail?6:2,1,(u,v)=>{
      const x=mix(-.223-.304*u,-.361-.214*u*u,v);
      return [x,(.205*u-.014)*sign,0,1,u,v];
    },false);
    fish.patch(detail?4:1,1,(u,v)=>{
      const x=mix(.241-.184*u,.127-.124*u,v);
      return [x,-.012-.074*u,sign*(.036+.117*u-.017*v),2,u,v];
    },false);
  }
  fish.patch(detail?4:1,1,(u,v)=>[mix(.197-.251*u,-.127-.047*u,v),.071+.119*u-.029*v,0,3,u,v],false);
  fish.patch(1,1,(u,v)=>[mix(.071-.133*u,-.131-.045*u,v),-.064-.07*u+.02*v,0,3,u,v],false);
  return fish.mesh();
}

const schoolingVertex=/* glsl */`
attribute vec4 pigment,stream,shoal,axes,refrain;
varying vec3 p,n,local;
varying vec4 ink;
varying vec3 breed;

void main(){
  float phase=stream.x;
  float tag=refrain.x;
  float lengthFish=stream.w;
  float species=refrain.y;
  float power=0.;
  vec3 center, forward;
  vec3 up = vec3(0.,1.,0.);
  float wave=sin(clockSea*2.12+tag+stream.x);
  float flick=sin(clockSea*(9.15+1.63*tag)+6.2*position.x+tag*9.82);
  if(refrain.w>.5) {
    // Song response. Two luminous currents braid around the direction of the call.
    float a=phase+1.29*songAge;
    float windup=smoothstep(0.,1.75,songAge-.42*tag);
    float release=smoothstep(5.95,9.52,songAge+.74*tag);
    float radius=(1.754+stream.y*.5+.153*sin(3.*a+.94*songAge))*(1.+.89*(1.-windup)+2.4*release);
    vec3 back=callForward;
    vec3 tangent=callUp;
    float theta=a+1.4*release;
    float h=1.54*sin(theta)+.49*sin(2.*theta+.75*songAge);
    vec3 track=radius*(cos(theta)*callRight+.74*sin(theta)*tangent);
    center=callPoint+callScale*(track+back*(h+stream.z+3.5*(1.-windup)+9.*release)
                     +tangent*((tag-.5)*.32+.28*wave));
    forward=normalize(radius*(-sin(theta)*callRight+.74*cos(theta)*tangent)
                +back*(1.53*cos(theta)+.98*cos(2.*theta+.75*songAge)));
    power=1.;
    lengthFish*=callScale*smoothstep(0.,.84,songAge-.39*tag)*(1.-smoothstep(7.52,9.7,songAge+.53*tag));
  } else {
    float a = shoal.w+phase+axes.z*clockSea+.013*wave;
    float r = stream.y+.174*sin(1.342*clockSea+phase*4.82+tag);
    float h = axes.w*sin(2.*a+refrain.z);
    center=shoal.xyz+vec3((axes.x+r)*sin(a),h+stream.z+.122*wave,(axes.y+r)*cos(a));
    forward=normalize(vec3((axes.x+r)*cos(a),2.*axes.w*cos(2.*a+refrain.z),
                           -(axes.y+r)*sin(a))*sign(axes.z)+vec3(0.,.452*wave,.26*flick));
    vec3 rel = (bodyView*vec4(center,1.)).xyz-vec3(1.33,0.,0.);
    float distHull=length(rel*vec3(.145,.481,.476));
    if(distHull<1.37) {
      vec3 away=normalize(vec3(rel.x*.033,rel.y,rel.z)+vec3(0.,.0001,0.));
      center+=away*mat3(bodyView)*((1.-smoothstep(.23,1.37,distHull))*2.78);
    }
  }
  // A school opens as the diver swims between its ranks.
  vec3 delta = center-cameraPosition;
  float nearCam=length(delta)/mix(1.,callScale,power);
  center+=normalize(delta+vec3(.0001))*.88*(1.-smoothstep(.2,1.96,nearCam));
  lengthFish*=smoothstep(.098,.663,nearCam);
  vec3 side=normalize(cross(forward,up)+.00001);
  vec3 high=normalize(cross(side,forward));
  float tilt=.22*wave+.064*flick;
  mat3 frame=mat3(forward,high*cos(tilt)+side*sin(tilt),side*cos(tilt)-high*sin(tilt));
  vec3 q=position;
  float gain=species<.5?.91:species<1.5?1.64:1.193;
  q.y*=gain;
  if(species>.5 && species<1.5 && pigment.x>2.5)q.x-=pigment.y*.128;
  float sweep=.209*sq(sat1((.187-q.x)*1.39));
  q.z+=sweep*flick;
  vec3 norm=normal;
  norm.x+=flick*sweep*.824*norm.z;
  norm.y/=gain;
  p=center+frame*q*lengthFish;
  n=frame*norm;
  local=position; ink=pigment;
  breed=vec3(species,tag,power);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const schoolingSkin=/* glsl */`
varying vec3 p,n,local;
varying vec4 ink;
varying vec3 breed;
void main(){
  float tag=breed.y;
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(cameraPosition-p);
  float sky=clamp(.54+.52*N.y,0.,1.);
  float shine=sat1(dot(N,normalize(v+sunSea)));
  float incidence=sat1(dot(N,sunSea));
  float side=1.-smoothstep(-.026,.101,local.y);
  vec3 fins=vec3(.055,.24,.361);
  vec3 c=mix(vec3(.013,.076,.186),vec3(.712,.917,.914),side);
  float stripe=1.-smoothstep(.011,.024,abs(local.y-.013));
  if(breed.x<.5){
    fins=mix(fins,vec3(.758,.626,.204),smoothstep(.59,.69,tag));
    c+=stripe*vec3(.158,.584,.667);
    c*=.69+.384*tag;
  }else if(breed.x<1.5){
    float band=.5+.5*sin((local.x+local.y*.27-.44*local.y*local.y)*33.);
    float mask=smoothstep(.61,.725,band);
    vec3 yellow=mix(vec3(1.32,.536,.044),vec3(1.28,.817,.117),tag);
    c=mix(yellow,vec3(1.06,.938,.723),smoothstep(.09,.34,local.x));
    c=mix(c,vec3(.02,.034,.069),mask);
    fins=yellow;
  }else{
    c=mix(vec3(.045,.195,.917),vec3(.229,.851,1.071),side);
    c+=stripe*vec3(.296,.853,.967);
    fins=mix(c,vec3(1.04,.593,.117),.83);
  }
  if(ink.x>.5){
    c=fins*(.77+.26*ink.y+.18*sin(ink.z*21.));
    c+=smoothstep(.753,.984,ink.y)*vec3(.412,.61,.602);
  }else{
    float scale=.5+.5*sin(local.x*171.+1.7*cos(local.y*154.));
    c*=.927+.137*scale;
    float eye=length(local.xy-vec2(.341,.031));
    c=mix(c,vec3(1.12,.927,.642),1.-smoothstep(.028,.039,eye));
    c=mix(c,vec3(.001,.004,.017),1.-smoothstep(.017,.027,eye));
    c+=vec3(1.7)*(1.-smoothstep(.005,.01,length(local.xy-vec2(.345,.038))));
    float gill=abs(local.x-.241-.024*sin(local.y*23.));
    c*=.71+.29*smoothstep(.002,.013,gill);
  }
  vec3 key=glintColor()*(.45+.51*incidence+.467*lightLace(p));
  vec3 lit=c*((.27+.341*sky)*(1.-moon*.72)+key);
  lit+=glintColor()*(2.26*pow(shine,17.)+.17*pow(shine,3.));
  float blink = .5+.5*sin(5.61*clockSea+tag*27.+p.y*2.1);
  vec3 glow=mix(vec3(.064,1.29,1.67),vec3(1.91,.84,.238),smoothstep(.73,.79,tag));
  lit+=glow*(.53*moon+breed.z*1.249)*(.14+.62*blink+.68*stripe+.23*sky);
  gl_FragColor=vec4(medium(p,lit),1.);
}`;

function hatcheries(tide) {
  const random=rng(237), groups=[];
  function school(data) {
    const stream=[],shoal=[],axes=[],refrain=[];
    for(const [count,kind,origin,path,spread,thick,size,call=false] of data){
      const pitch=random()*tau;
      for(let j=0;j<count;j++){
        const r=2*random()-1,seed=random(),d=Math.sqrt(random())*thick*Math.sqrt(Math.max(.06,1-r*r));
        const a=random()*tau,l=size*(.621+.748*random());
        stream.push(call?r*Math.PI:r*spread,d*Math.cos(a),d*Math.sin(a)*.68,l);
        shoal.push(...origin); axes.push(...path);
        refrain.push(seed,kind,pitch,call?1:0);
      }
    }
    return {stream,shoal,axes,refrain};
  }
  // origin = xyz and initial phase. Path = ellipse axes, angular speed, heave.
  function batch(name,detail,sources,call=false){
    const data=school(sources), N=data.stream.length/4;
    const g=repeatGeometry(tinyFish(detail),N,data);
    const mesh=tide.draw(g,schoolingVertex,schoolingSkin);
    mesh.name=name;
    groups.push({mesh,g,N,call});
  }
  batch('Silver drift • nearest',true,[
   [72,0,[1.59,-7.669,.21,.252],[9.4,6.72,-.164,.39],.65,.814,.322],
   [23,1,[-1.65,-9.13,-.99,.209],[6.93,7.36,.139,.63],.53,.93,.351],
   [31,2,[.82,-5.72,-1.89,3.09],[7.63,5.96,.176,.77],.79,.85,.351],
   [28,1,[.63,-4.51,.91,-1.19],[7.39,7.91,.143,.67],.46,.792,.322]
  ]);
  batch('Silver drift • outer streams',false,[
    [183,0,[-1.4,-2.688,1,.028],[23.5,21.7,.074,.936],.94,2.22,.47],
    [108,0,[2.17,-6.24,-2.39,2.92],[18.5,13.5,-.114,1.82],.85,1.97,.421],
    [68,2,[3.41,-6.82,5.87,1.1],[12.36,12.84,.117,1.27],.72,1.12,.39],
    [41,1,[-4.73,-5.8,-2.1,-1.47],[10.48,12.59,-.11,.89],.39,1.23,.384],
    [85,0,[3.66,-3.29,-.78,2.31],[17.87,19,.115,1.36],.59,1.8,.423],
    [116,0,[-.74,-5.13,1.19,-1.51],[24.49,19.5,.068,1.26],.72,1.67,.588],
    [137,0,[1.38,-4.29,2.07,.939],[26.77,22.27,-.087,.83],.74,1.71,.45],
    [69,2,[-1.84,-8.12,1.45,-2.74],[14.81,13.28,.118,.62],.63,1.13,.45]
  ]);
  batch('Whalesong • double spiral',true,[
    [78,0,[0,0,0,0],[1,1,1,1],1,.687,.273,true]
  ],true);
  batch('School along the breakwater',false,[
    [94,0,[0,-3.61,0,1.91],[42.11,43.58,.031,.87],1.86,1.47,.386],
    [117,2,[0,-5.16,0,4.82],[42.81,41.28,-.028,1.28],1.94,1.69,.467]
  ]);
  return (q,songAge)=>{
    for(const {mesh,g,N,call} of groups) {
      mesh.visible=!call||songAge<9.78;
      g.instanceCount=Math.floor(N*[.57,.77,1,1][q]);
    }
  };
}

function bellShape(high) {
  const body=new Shell(), random=rng(383), {sin,cos}=Math;
  // The bell is a scalloped, thin shell. Four horseshoe organs are suspended inside.
  const bell=(u,v)=>{
    const a=v*tau;
    const angle=u*1.87, span=sin(angle)*(.979+.044*cos(8*a)*u*u);
    const height=.231+.628*cos(angle)+(.038*cos(16*a)+.031*cos(8*a))*u**4;
    return [span*cos(a),height,span*sin(a),0,u,v,a];
  };
  body.patch(high?16:9,high?56:27,bell,false);
  for(let j=0;j<4;j++){
    const az=tau*j/4+.27;
    body.patch(high?14:8,high?5:3,(u,v)=>{
      const a=u*Math.PI*1.74+.4, b=tau*v;
      const r=.144+.031*cos(b);
      return [.24*cos(az)-r*cos(az+a),.572+.044*sin(b)+.048*cos(a),.24*sin(az)-r*sin(az+a),1,u,v,az];
    });
    // Oral arms are ruffled ribbons. A second fold turns the outside edge back.
    body.patch(high?24:11,high?4:2,(u,v)=>{
      const theta=az+u*2.193+.271*sin(u*5+az);
      const frill=.136*(1.+.382*sin(22*u+az))*sin(Math.PI*(.93*u+.067));
      const r=.177+.107*sin(6*u+az)+.044*sin(29*u)+frill*(v-.5)*2;
      const w=frill*sin(Math.PI*v)*.77;
      return [r*cos(theta)-w*sin(theta),.44-1.956*u+.042*v*sin(u*17.),
              r*sin(theta)+w*cos(theta),2,u,v,az];
    },false);
  }
  const threads=high?20:12;
  for(let j=0;j<threads;j++){
    const v=j/threads,a=tau*v, len=(j%3?1.71:2.52)*(.65+random()*.79);
    const [x,y,z]=bell(1,v);
    body.patch(high?17:8,1,(u,w)=>{
      const th=a+u*.71;
      const span=1-u*.46+.065*sin(12*u+a);
      const width=(w-.5)*(.014+.009*cos(8*a))*(1-.76*u);
      return [x*span+width*cos(th),y-len*u,z*span+width*sin(th),3,u,w,a];
    },false);
  }
  return body.mesh();
}

const jellyVertex=/* glsl */`
attribute vec4 pigment,site,cycle;
varying vec4 ink;
varying vec3 p,n;
varying vec2 hue;
void main(){
  vec3 q=position;
  ink=pigment;
  float t=clockSea*cycle.y+cycle.x;
  float u=pigment.y, kind=pigment.x;
  float pulse = .5+.5*sin(t-cos(t)*.341);
  float contract = smoothstep(.17,.96,pulse);
  vec3 norm=normal;
  if(kind<.5){
    float fold=contract*(.15+.85*u*u);
    q.xz*=1.-.31*fold;
    q.y+=.157*fold-.128*contract*(1.-u);
    norm.xz*=1.+.36*fold;
  } else if(kind<1.5){
    q.y-=.081*contract;
  } else {
    float delay=t-u*2.83;
    float swing=.5+.5*sin(delay-.34*cos(delay));
    if(kind>2.5) {
      q.xz*=1.-.31*smoothstep(.17,.96,swing);
      q.y+=.157*contract*(1.-u);
    } else {
      q.y-=.047*contract;
    }
    q.xz+=u*vec2(.214*sin(delay+pigment.w+3.4*u)+.198*sin(delay+1.36),
                   .141*cos(delay*.86+pigment.w+u*4.05)+.19*cos(delay));
  }
  float tilt=.237*sin(clockSea*.53+cycle.x)+.19*cycle.z;
  mat2 rotate=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
  q.xy=rotate*q.xy; norm.xy=rotate*norm.xy;
  vec3 drift=vec3(.79*sin(clockSea*.266+cycle.x),
                 .573*sin(clockSea*.441+cycle.x)-.158*cos(t),
                 .61*sin(clockSea*.34+cycle.x*2.17));
  p=site.xyz+drift+q*site.w;
  n=norm;
  hue=vec2(cycle.w,pulse);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const jellySkin=/* glsl */`
varying vec4 ink;
varying vec3 p,n;
varying vec2 hue;
void main(){
  vec3 v=normalize(cameraPosition-p);
  vec3 norm=normalize(n);
  float d=length(cameraPosition-p);
  float u=ink.y, w=ink.z;
  float fresnel=pow(1.-abs(dot(v,norm)),2.);
  vec3 cyan=vec3(.138,1.134,1.41);
  vec3 rose=vec3(1.241,.476,.917);
  vec3 lilac=vec3(.501,.43,1.51);
  vec3 c=mix(cyan,lilac,smoothstep(.14,.537,hue.x));
  c=mix(c,rose,smoothstep(.542,.93,hue.x));
  vec3 white=vec3(.861,1.18,1.17);
  float a=.4;
  if(ink.x<.5){
    float phase=ink.w+.013*sin(26.*u+4.*ink.w);
    float spokes=pow(.5+.5*cos(phase*16.),16.);
    float veins=pow(.5+.5*cos(phase*64.-sin(phase*16.)*2.3),12.);
    float margin=smoothstep(.881,.978,u);
    float rim=smoothstep(.926,.986,u);
    float vein=spokes*smoothstep(.09,.461,u)*.337+veins*margin*.591;
    float shine=pow(abs(dot(reflect(-sunSea,norm),v)),46.);
    float lace=lightLace(p);
    c=mix(c,white,.24+.74*rim+.24*shine);
    c*=.61+.849*fresnel+1.21*vein+.57*rim+.93*shine+.24*lace;
    a=.126+fresnel*.631+vein+.14*margin+.36*rim+.253*shine;
  }else if(ink.x<1.5) {
    c=mix(c,white,.69)*1.41;
    a=.73;
  }else if(ink.x<2.5) {
    float r=abs(w-.5)*2.;
    c=mix(c,white,.13+.456*r)*(.73+.27*sin(48.*u+ink.w));
    a=(.21+.46*r)*(.91-.53*u);
  }else {
    c=mix(c,white,.56);
    a=.69*(1.-u*.748);
  }
  c*=.785+.34*hue.y+.26*moon+.43*song;
  a*=smoothstep(.18,.68,d)*(1.-smoothstep(17.,37.,d));
  gl_FragColor=vec4(medium(p,c),sat1(a));
}`;

function moonGarden(tide) {
  const random=rng(8327), blooms=[];
  function seed(x,y,z,r,color){
    blooms.push({x,y,z,r,color,phase:random()*tau,speed:mix(1.61,2.81,random()),slant:random()*2-1});
  }
  seed(4.48,-5.91,6.07,.465,.17);
  seed(5.43,-4.83,7.26,.271,.846);
  seed(7.53,-6.01,8.62,.39,.431);
  seed(-6.07,-6.62,7.74,.486,.559);
  seed(-8.2,-7.34,9.17,.333,.071);
  seed(-5.13,-7.233,8.29,.191,.248);
  const rings=[[-4,-6,-8],[5,-4,-7],[-13,-4,-2],[12,-6,-1],
               [3,-11,13],[-7,-11,-3],[2,-14,-2],[-16,-5,13],
               [10,-5,21],[3,-6,-23],[-17,-6,-18],[19,-4,-16],[24,-4,5]];
  for(const [x,y,z] of rings)for(let i=0;i<4;i++){
    const a=random()*tau, r=random()*2.21;
    seed(x+r*Math.cos(a),y+(random()-.5)*3.186,z+r*Math.sin(a),.197+random()*.578,random());
  }
  for(let j=0;j<20;j++)for(let i=0;i<2;i++){
    const a=(j+.31*random())*tau/20,r=39.4+random()*4.39;
    seed(r*Math.cos(a),-2.57-random()*3.21,r*Math.sin(a),.325+.417*random(),random());
  }
  function school(near,cap){
    const g=repeatGeometry(bellShape(near),cap,{site:new Float32Array(cap*4),cycle:new Float32Array(cap*4)});
    const mesh=tide.draw(g,jellyVertex,jellySkin,{transparent:true,depthWrite:false,forceSinglePass:true});
    mesh.name='Moon jellies '+(near?'• silk':'• distant');
    mesh.renderOrder=near?9:8;
    const site=g.attributes.site,cycle=g.attributes.cycle;
    return (start,count)=>{
      let k=0;
      for(let i=Math.min(start+count,blooms.length)-1;i>=start;i--) {
        const o=blooms[i];
        if(o.d>38*38)continue;
        site.setXYZW(k,o.x,o.y,o.z,o.r);
        cycle.setXYZW(k,o.phase,o.speed,o.slant,o.color); k++;
      }
      site.needsUpdate=cycle.needsUpdate=true;
      g.instanceCount=k; mesh.visible=k!==0;
    };
  }
  const fine=school(true,8),far=school(false,22);
  let lastQ=-1;
  const prev=V(),dir=V(),aim=V();
  return (camera,q)=>{
    camera.getWorldDirection(aim);
    const p=camera.position;
    if(lastQ===q && prev.distanceToSquared(p)<.36 && dir.dot(aim)>.986)return;
    lastQ=q; prev.copy(p); dir.copy(aim);
    for(const o of blooms){
      const x=o.x-p.x,y=o.y-p.y,z=o.z-p.z;
      const dot=x*dir.x+y*dir.y+z*dir.z;
      o.d=dot< -3?1e6:x*x+y*y+z*z;
    }
    blooms.sort((a,b)=>a.d-b.d);
    const high=[3,5,8,8][q], low=[10,16,20,22][q];
    fine(0,high); far(high,low);
  };
}

export function makeLife(tide) {
  const schools=hatcheries(tide), jellies=moonGarden(tide);
  return function updateLife(camera,q,age) {
    schools(q,age); jellies(camera,q);
  };
}
