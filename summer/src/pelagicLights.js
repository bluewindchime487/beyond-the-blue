// Drift particles, spring vents and the submerged continuation of the meteor shower.
import * as T from 'three';
import {rng,tau,ramp} from './core.js';
import {repeatGeometry} from './pelagicWater.js';

const sparks=/* glsl */`
varying vec2 patchUV;
varying vec4 flare;
float aura(vec2 t) {
  float r=dot(t,t);
  return exp(-5.4*r)*.19+exp(-31.*r)*.56+exp(-157.*r)*.77;
}
void main() {
  float star=flare.a;
  float a=aura(patchUV);
  if(star>.0){
    vec2 b=abs(patchUV);
    float crosslight=exp(-5.*min(b.x,b.y)*10.-3.6*max(b.x,b.y));
    a+=.59*crosslight;
  }
  gl_FragColor=vec4(flare.rgb*a,1.);
}`;

function snow(tide) {
  const random=rng(882), seeds=[], tune=[];
  const count=5940;
  for(let i=0;i<count;i++) {
    const a=random()*tau,r=1+random()**.62*49;
    seeds.push(r*Math.cos(a),-random()*19,r*Math.sin(a),random());
    tune.push(random()*tau,random(),random(),random());
  }
  const g=repeatGeometry(new T.PlaneGeometry(2,2),count,{site:seeds,tune});
  const mesh=tide.draw(g,/* glsl */`
    attribute vec4 site,tune;
    varying vec2 patchUV;
    varying vec4 flare;
    void main() {
      patchUV=position.xy;
      vec3 p=site.xyz;
      float wave=clockSea*.49+tune.x;
      p.xz+=vec2(.56*sin(wave*.59+p.z*.173),.429*cos(wave*.78+p.x*.23));
      p.y+=.374*sin(wave+tune.z*4.1);
      vec4 view=viewMatrix*vec4(p,1.);
      float distanceEye=length(view.xyz);
      float near=smoothstep(.29,1.46,distanceEye);
      float far=1.-smoothstep(9.,30.,distanceEye);
      float twinkle=pow(.5+.5*sin(wave*(1.61+tune.y)+p.z),4.);
      float bright=.077+.227*site.w+.69*twinkle;
      float lit=(1.-smoothstep(-.76,-.01,p.y))*near*far*bright;
      float r=(.021+.058*sq(tune.w))*(1.+.43*twinkle);
      vec3 color=mix(vec3(.61,1.01,1.32),vec3(.87,1.23,1.83),tune.y);
      color=mix(color,vec3(1.61,.94,.156),smoothstep(.79,.993,tune.y)*(.26+.74*moon));
      flare=vec4(color*lit*(.67+.75*moon+.39*song),tune.w>.952?1.:-1.);
      view.xy+=position.xy*r;
      gl_Position=projectionMatrix*view;
    }`,sparks,{side:T.FrontSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  mesh.name='Marine snow'; mesh.renderOrder=17;
  return q=>{g.instanceCount=Math.floor(count*[.33,.59,.89,1][q])};
}

function ventBubbles(tide,floor) {
  const random=rng(8211), vent=[], roll=[];
  const vents=[[-4.7,5.9],[8.45,10.34],[.15,20.61],[-12.9,12.1],
               [7.73,-5.15],[-.89,-12.4],[-14,-4.61],[-23,-8.12],
               [20.7,-10.63],[21,14.2],[5.7,-24.6],[-24,17.46],[11.3,26.31]];
  for(let j=0;j<29;j++)for(const [x,z] of vents){
    vent.push(x,floor(x,z),z,random());
    roll.push((random()-.5)*.522,(random()-.5)*.536,random()*tau,random());
  }
  const N=vent.length/4;
  const g=repeatGeometry(new T.PlaneGeometry(2,2),N,{vent,roll});
  const mesh=tide.draw(g,/* glsl */`
    attribute vec4 vent,roll;
    varying vec2 disk;
    varying vec3 shade;
    void main(){
      disk=position.xy;
      float height=fract(vent.w+clockSea*(.54+.59*roll.w)/(-vent.y));
      float t=clockSea*1.93+roll.z;
      vec3 p=vent.xyz;
      p.y*=1.-height;
      p.xz+=roll.xy*(.511+height*2.19)+
        vec2(.085*sin(t)+.324*sin(1.52*p.y+vent.z*.38+clockSea*.33),
             .068*cos(t)+.241*cos(1.17*p.y+vent.x*.33+clockSea*.47));
      vec4 view=viewMatrix*vec4(p,1.);
      float radius=(.011+.053*pow(roll.w,3.))*(.76+.39*height);
      float dist=length(view.xyz);
      shade=vec3(smoothstep(.29,1.16,dist)*exp(-.053*dist)*smoothstep(.03,.17,-p.y),roll.w,t);
      view.xy+=position.xy*radius*vec2(1.,.93+.071*cos(2.4*t));
      gl_Position=projectionMatrix*view;
    }`,/* glsl */`
    varying vec2 disk;
    varying vec3 shade;
    void main(){
      float r=length(disk);
      float cover=1.-smoothstep(.89,1.,r);
      float rim=smoothstep(.461,.95,r);
      float catchlight=exp(-38.*sq(length(disk-vec2(-.37,.47))));
      float glow=exp(-26.*sq(length(disk-vec2(.23,-.64))));
      vec3 c = mix(vec3(.027,.172,.278),vec3(.49,1.05,1.29),rim);
      c+=glintColor()*(catchlight*1.82+glow*.71);
      float alpha=cover*(.37+.36*rim+.77*catchlight+.48*glow);
      gl_FragColor=vec4(c,shade.x*sat1(alpha));
    }`,{side:T.FrontSide,transparent:true,depthWrite:false});
  mesh.name='Air rising from the reef'; mesh.renderOrder=14;
  return q=>{g.instanceCount=Math.floor(N*[.48,.71,.87,1][q])};
}

// Each descending trail is a strip sampled along its actual curved trajectory.
// After the surface flash, drag slows the light and the tide carries its fragments.
const starMotion=/* glsl */`
attribute vec4 skySeed,orb;
uniform float starFall;
float ageOfStar() { return fract(skySeed.w + clockSea*orb.y); }
vec3 drop(float age) {
  float t=sat1(age);
  float depth=1.-(1.-t)*(1.-t)*(1.-t);
  vec3 p=skySeed.xyz;
  p.y*=depth;
  p.x+=p.y*(.168+.046*orb.z)+.79*t*sin(1.34*clockSea+orb.x*.713+t*3.11);
  p.z+=p.y*.086+.49*t*cos(.87*clockSea+orb.x+t*.67);
  return p;
}
vec3 starColor(float age) {
  vec3 warm=mix(vec3(2.93,1.269,.35),vec3(1.94,1.83,.827),orb.z);
  vec3 cool=mix(vec3(.07,1.71,2.52),vec3(.59,.629,2.21),orb.z);
  return mix(warm,cool,smoothstep(.01,.54,age+.36*orb.w));
}
`;

function starShower(tide) {
  const random=rng(46582), skySeed=[],orb=[];
  function start(x,z,phase=random()){
    skySeed.push(x,-6.47-random()*10.06,z,phase);
    orb.push(random()*tau,.078+.082*random(),random(),random());
  }
  for(const [x,z,w] of [[4.34,7.9,.115],[-3.27,10.3,.11],[7.3,12.17,.052],[-8.18,14.3,.026],[-3.39,5.7,.459],[4.97,-8.3,.159]])start(x,z,w);
  for(let i=0;i<190;i++) {
    const a=random()*tau, r=Math.sqrt(random())*46;
    start(r*Math.cos(a),r*Math.sin(a));
  }
  const N=skySeed.length/4;
  const streaks=repeatGeometry(new T.PlaneGeometry(2,1,1,8),N,{skySeed,orb});
  const trails=tide.draw(streaks,starMotion+/* glsl */`
    varying vec2 ribbon;
    varying vec3 tint;
    void main() {
      float age=ageOfStar();
      float v=position.y+.5;
      float behind=age-v*(.044+.042*orb.w);
      vec3 p=drop(behind);
      vec3 direction=drop(behind+.004)-drop(behind-.004);
      vec3 axis=normalize(cross(direction,cameraPosition-p)+.000001);
      float radius=(.055+.062*orb.z)*(1.-.471*v);
      float d=length(cameraPosition-p);
      ribbon=vec2(position.x,v);
      float gain=starFall*smoothstep(.0,.036,age)*(1.-smoothstep(.13,.59,age));
      gain*=smoothstep(1.05,3.,d)*exp(-.049*d);
      tint=starColor(age)*gain;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+axis*position.x*radius,1.);
    }`,/* glsl */`
    varying vec2 ribbon;
    varying vec3 tint;
    void main(){
      float density=exp(-49.*sq(ribbon.x))+.151*exp(-4.41*sq(ribbon.x));
      gl_FragColor=vec4(tint*sq(1.-ribbon.y)*density,1.);
    }`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,forceSinglePass:true});
  trails.name='Starlight refracting through the surface'; trails.renderOrder=15;
  const grains=[],orbits=[],spread=[];
  for(let i=0;i<N;i++)for(let j=0;j<11;j++) {
    grains.push(...skySeed.slice(i*4,i*4+4));
    orbits.push(...orb.slice(i*4,i*4+4));
    spread.push(j/10,random()-.5,random()-.5,random());
  }
  const stars=repeatGeometry(new T.PlaneGeometry(2,2),N*11,{skySeed:grains,orb:orbits,fleck:spread});
  const down=tide.draw(stars,starMotion+/* glsl */`
    attribute vec4 fleck;
    varying vec2 patchUV;
    varying vec4 flare;
    void main() {
      patchUV=position.xy;
      bool head=fleck.x<.01;
      float age=ageOfStar();
      float t=age-fleck.x*.141;
      vec3 p=drop(t);
      float width=fleck.x*(.24+t*2.79);
      p.xz+=fleck.yz*width;
      p.y+=.22*width*(fleck.w-.5);
      vec4 view=viewMatrix*vec4(p,1.);
      float d=length(view.xyz);
      float radius=head?.29+.19*orb.z:.036+.078*fleck.w;
      float a=starFall*smoothstep(.0,.026,t)*(1.-smoothstep(.44,1.,age));
      a*=smoothstep(.91,2.34,d)*exp(-.051*d);
      float pulse=.71+.28*sin(4.23*clockSea+orb.x+fleck.w*12.);
      a*=head?1.28:pulse*.86;
      flare=vec4(starColor(age)*a,head?1.:-1.);
      view.xy+=position.xy*radius*(1.-.47*age);
      gl_Position=projectionMatrix*view;
    }`,sparks,{side:T.FrontSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  down.name='Falling and scattering stars'; down.renderOrder=16;
  return (q,on)=>{
    trails.visible=down.visible=on;
    const count=Math.floor(N*[.43,.65,.89,1][q]);
    streaks.instanceCount=count; stars.instanceCount=count*11;
  };
}

function chorus(tide) {
  const random=rng(6151), seeds=[],N=416;
  for(let i=0;i<N;i++)seeds.push(random()*tau,random()-.5,random()-.5,random());
  const g=repeatGeometry(new T.PlaneGeometry(2,2),N,{seed:seeds});
  const mesh=tide.draw(g,/* glsl */`
    attribute vec4 seed;
    varying vec2 patchUV;
    varying vec4 flare;
    void main() {
      patchUV=position.xy;
      vec3 up=vec3(0.,1.,0.);
      vec3 back=callForward;
      vec3 vertical=callUp;
      float release=smoothstep(5.93,9.43,songAge+.74*seed.w);
      float gather=smoothstep(.0,1.73,songAge-.43*seed.w);
      float angle=seed.x+1.27*songAge+1.4*release;
      float rad=(1.784+seed.y*.66+.153*sin(3.*angle+.94*songAge))*(1.+.89*(1.-gather)+2.4*release);
      float y=1.54*sin(angle)+.49*sin(2.*angle+.75*songAge);
      vec3 p=callPoint+callScale*(rad*(cos(angle)*callRight+.74*sin(angle)*vertical)
             +back*(y+seed.z+3.5*(1.-gather)+9.*release)+vertical*(seed.w-.5)*.51);
      vec4 view=viewMatrix*vec4(p,1.);
      vec3 c=mix(vec3(.13,1.738,2.194),vec3(2.36,.941,.143),smoothstep(.75,.91,seed.w));
      float pulse=.55+.42*sin(3.1*clockSea+seed.z*19.);
      float a=song*pulse*smoothstep(.46,1.3,length(view.xyz)/callScale);
      bool large=seed.w>.949;
      flare=vec4(c*a,large?1.:-1.);
      view.xy+=position.xy*(large?.147:.033+.039*seed.w)*callScale;
      gl_Position=projectionMatrix*view;
    }`,sparks,
    {side:T.FrontSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  mesh.name='Whalesong • suspended sparks'; mesh.renderOrder=18;
  return age=>{mesh.visible=age<9.7};
}

export function makeLights(tide,floor) {
  tide.uniforms.starFall={value:0};
  const dust=snow(tide), air=ventBubbles(tide,floor), stars=starShower(tide), echo=chorus(tide);
  return (quality,solar,voice)=>{
    const strength=ramp(1.012,1.57,solar);
    tide.uniforms.starFall.value=strength;
    dust(quality); air(quality); stars(quality,strength>.001); echo(voice);
  };
}
