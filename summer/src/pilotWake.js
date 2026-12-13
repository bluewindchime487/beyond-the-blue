import * as T from 'three';
import {V,mix,ramp,limit} from './core.js';
import {water} from './pilotBody.js';

// The trail is an arc-length record of the path the guide actually swam.
// It stays on a bend when the animal turns, or when it waits for the boat.
function history() {
  const stride=.438,count=252;
  const xs=new Float32Array(count),zs=new Float32Array(count);
  let base=0,then=-1;
  function record(p){
    const sn=Math.sin(p.yaw), cs=Math.cos(p.yaw);
    let dx=p.x-xs[base],dz=p.z-zs[base],travel=Math.hypot(dx,dz);
    if(then<0||p.clock<then||travel>28){
      for(let i=0;i<count;i++){
        const j=(base+i)%count;
        xs[j]=p.x-i*stride*sn;zs[j]=p.z-i*stride*cs;
      }
      travel=0;
    }
    then=p.clock;
    while(travel>=stride){
      const k=(count+base-1)%count;
      xs[k]=xs[base]+stride*dx/travel;
      zs[k]=zs[base]+stride*dz/travel;
      base=k;
      travel-=stride;
      dx=p.x-xs[base];dz=p.z-zs[base];
    }
    return travel;
  }
  function behind(p,travel,d,out) {
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    if(d<=travel) return out.set(p.x-d*s,0,p.z-d*c);
    const n=limit((d-travel)/stride,0,count-2),first=Math.floor(n),k=(base+first)%count;
    return out.set(mix(xs[k],xs[(k+1)%count],n-first),0,mix(zs[k],zs[(k+1)%count],n-first));
  }
  return {record,behind,reset(){then=-1}};
}

const trailVertex=water+/* glsl */`
uniform float waitingSea,launch,waterBreak,flukeLift;
attribute vec3 route;
varying vec3 wavePoint;
varying vec4 flow;
void main() {
  float age=route.z,x=position.y;
  float aft=max(0.,age);
  float forward=clip1((age+5.62)/5.62);
  float traveling=clip1(velocitySea*.129);
  float theta=pilotTime;
  vec2 p=position.xz+route.xy*x;
  vec4 sprig=texture2D(currents,p*.119+vec2(.009,.021)*theta);
  float bow=1.14+.228*(age+5.62)+.69*(sprig.a-.5);
  bow+=(.18+.013*aft)*sin(.714*age+.58*theta+3.15*sprig.g+1.1*x);
  float b=abs(x)-bow;
  float envelope=forward*(1.-smoothstep(3.,27.,aft));
  float skirt=bell(b/.671)*(.701+.31*sprig.r)
              +bell((b+1.38)/.61)*.436+bell((b+2.61)/.77)*.217;
  float crest=skirt*envelope*(.118+.187*traveling);
  float spume=flukeLift*bell((age-7.75)/2.36)*bell((abs(x)-2.29)/.861);
  float swell=seaLevel(p);
  wavePoint=vec3(p.x,swell+.023+crest+spume*.226,p.y);
  flow=vec4(x,age,b,crest);
  gl_Position=projectionMatrix*viewMatrix*vec4(wavePoint,1.);
}`;
const trailFragment=water+/* glsl */`
uniform float waitingSea,launch,waterBreak,flukeLift;
varying vec3 wavePoint;
varying vec4 flow;
void main(){
  float s=flow.x,d=flow.y,aft=max(.0,d);
  float travel=clip1(velocitySea*.129);
  float intro=smoothstep(-5.44,.41,d), falloff=1.-smoothstep(51.,99.,d);
  float t=pilotTime;
  vec2 uv=wavePoint.xz;
  vec4 swirl=texture2D(currents,uv*.049+vec2(.007,.013)*t);
  vec4 stripe=texture2D(eddies,uv*.102+swirl.rg*.059-vec2(.017,.019)*t);
  vec4 grain=texture2D(currents,uv*.311+stripe.rg*.072+vec2(.016,.036)*t);
  vec2 q=uv+swirl.rg*.267+stripe.rg*.166+grain.rg*.077;
  vec4 rims=texture2D(airCells,q*.183+vec2(.006,-.029)*t);
  vec4 froth=texture2D(airCells,q*.413-vec2(.021,.041)*t);
  float foam=clip1(rims.r*.71+rims.g*.27+froth.r*.531+froth.a*.31);
  float holes=smoothstep(.271,.767,stripe.a*.34+swirl.a*.28+grain.b*.31+rims.b*.19);
  float flicker=swirl.r*.54+stripe.g*.28+grain.r*.18;
  float shift=(swirl.b-.5)*.782+(stripe.a-.5)*.698+(grain.b-.5)*.236;
  float ridge=flow.z+shift*.951;
  float foot=max(fwidth(ridge),.061);
  float width=.271+.011*aft+.13*flicker+.23*foot;
  float roll=bell(ridge/width);
  float second=bell((ridge+1.296+.48*shift)/(.266+.016*aft+.163*foot));
  float third=bell((ridge+2.461+.56*shift)/(.187+.007*aft+.199*foot));
  float shell=roll+.46*second+.166*third;
  float broken=smoothstep(.281,.917,swirl.a*.77+stripe.g*.21+grain.b*.38);
  float vWake=shell*(.133+.313*holes+.74*foam)*(.24+.83*broken)*(1.-smoothstep(4.,37.,d));
  float foaminess=(.58+.42*travel)*(.79+.21*intro);
  float stern=bell((d-7.218)/4.33)*bell((abs(s)-1.394)/1.497);
  float bores=stern*(.341+.603*flukeLift)*(.273+.54*holes+.714*foam);
  float whitecap=clip1((vWake+bores)*foaminess)*intro;
  // The central turbulent stripe is a succession of wakes and eddies, with
  // indigo-biased margins and a travelling warm reflection from each fluke stroke.
  float center=s+shift*1.396+.449*sin(.42*d-.71*t)+.32*sin(.223*d+1.76*t);
  float distance=abs(center);
  float spread=1.009+.31*sqrt(aft+.431);
  float u=distance/spread;
  float silver=bell(u*.98)*(.314+.47*holes+.41*foam);
  float boils=bell((u-.74)/.263)+.56*bell((u-1.16)/.191);
  float bubbles=bell(u*.781)*smoothstep(.326,.961,froth.g*.431+rims.a+grain.g*.116);
  float cycle=sin(.683*d+2.42*t+.87*shift+.26*flicker);
  float stir=.371+.629*smoothstep(-.27,.926,cycle);
  float thread=exp(-3.8*u*u)*stir;
  float pulse=smoothstep(.586,.887,flicker+.239*rims.b);
  float amber=clip1((.042*thread+.713*pulse*thread+.353*bubbles)*(.24+holes)*(.33+broken));
  float streaks=clip1(.43*silver+.217*boils*holes+.237*bubbles);
  float glitter=smoothstep(.721,.963,grain.r*.432+stripe.g*.241+froth.b*.301+rims.g*.161);
  float guide=smoothstep(.37,5.41,d)*falloff;
  float trace=guide*clip1(streaks+amber*.89+thread*.221);
  vec3 sea=mix(vec3(.009,.581,.963),vec3(.093,1.129,1.343),stir);
  sea*=.689+.109*starSea+.116*waitingSea;
  vec3 fire=vec3(2.59,1.15,.143)*(1.04+.193*starSea);
  vec3 color=mix(sea,fire,smoothstep(.096,.527,amber));
  color=mix(color,foamLight(),whitecap);
  color+=glintTint()*(glitter*1.552+roll*.101+thread*.061);
  float alpha=clip1(whitecap+trace*.86+.111*bores*foam);
  alpha*=smoothstep(-4.863,-2.156,d)*(1.-smoothstep(73.,96.,d));
  if(alpha<.006)discard;
  gl_FragColor=vec4(color,alpha);
}`;

export function makeTrail(group,uniforms){
  const tracks=history(), n=210,w=40;
  const g=new T.PlaneGeometry(2,2,w,n), pos=g.attributes.position;
  const route=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  g.setAttribute('route',route);
  route.setUsage(T.DynamicDrawUsage);pos.setUsage(T.DynamicDrawUsage);
  const mat=new T.ShaderMaterial({
    uniforms,vertexShader:trailVertex,fragmentShader:trailFragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  });
  const trail=new T.Mesh(g,mat);
  trail.name='Tidal path • recorded turns';
  trail.frustumCulled=false; trail.layers.set(1); trail.renderOrder=3;
  group.add(trail);
  const p0=V(),p1=V(),axis=V(),center=V();
  function update(p){
    const delta=tracks.record(p);
    for(let i=0,k=0;i<=n;i++){
      const d=-5.62+102.4*i/n;
      tracks.behind(p,delta,d-1.61,p0);
      tracks.behind(p,delta,d+1.61,p1);
      axis.subVectors(p0,p1).normalize();
      tracks.behind(p,delta,d,center);
      const half=3.43+.254*limit(d+5.62,0,39.47);
      for(let j=0;j<=w;j++,k++) {
        const f=j*2/w-1;
        pos.setXYZ(k,center.x,half*f*(.685+.315*Math.abs(f)),center.z);
        route.setXYZ(k,axis.z,-axis.x,d);
      }
    }
    pos.needsUpdate=route.needsUpdate=true;
  }
  return {update,reset:tracks.reset};
}

export function makeCrest(group,uniforms){
  // The raised lip around the moving shoulders. Lower it as the animal leaves
  // the water and let the two expanding impact disturbances take over.
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:water+/* glsl */`
      uniform vec3 pilotOrigin;
      uniform vec2 pilotDir;
      uniform float launch,waterBreak;
      varying vec3 waterPt;
      varying vec2 q;
      void main() {
        q=position.xy;
        vec2 p=pilotOrigin.xz+pilotDir*q.x+vec2(pilotDir.y,-pilotDir.x)*q.y;
        float w=length(vec2((q.x-1.37)*.207,q.y*.527));
        float swell=seaLevel(p);
        float turbulence=texture2D(currents,p*.297+vec2(-.032,.051)*oceanTime).b;
        float froth=bell((w-1.01)*3.1)*(.04+.14*clip1(velocitySea*.154)+.09*turbulence);
        waterPt=vec3(p.x,swell+.026+froth*(1.-launch),p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(waterPt,1.);
      }`,
    fragmentShader:water+/* glsl */`
      varying vec3 waterPt;
      varying vec2 q;
      uniform vec3 pilotOrigin;
      uniform float launch,waterBreak;
      void main(){
        vec2 v=waterPt.xz;
        vec4 n=texture2D(currents,v*.176+vec2(.009,-.026)*oceanTime);
        vec4 c=texture2D(airCells,v*.297+n.xy*.067);
        vec4 f=texture2D(eddies,v*.326+n.xy*.061-vec2(.041,.034)*oceanTime);
        float body=length(vec2((q.x-1.37)*.207,q.y*.527));
        float edge=body+(n.b-.5)*.221+(f.a-.5)*.13;
        float bubbles=.27+c.r*.603+c.g*.142+c.a*.083+f.r*.327;
        float ring=bell((edge-1.023)/.289)+.522*bell((edge-1.35)/.131);
        float brim=clip1(ring*bubbles*(.317+.387*clip1(velocitySea*.271)+.389*n.a))*(1.-launch);
        float shade=bell(body*.875)*.61*(1.-smoothstep(.271,4.81,pilotOrigin.y));
        float flush=bell((body-.81)/.683)*(.072+.229*n.a)*(1.-launch);
        vec3 c0=mix(vec3(.002,.041,.126),vec3(.04,.861,.994),clip1(1.-shade*1.745));
        gl_FragColor=vec4(mix(c0,foamLight(),brim),clip1(shade+flush+brim));
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(20,12,56,32),mat);
  mesh.name='Bow shoulder and underwater shadow';
  mesh.layers.set(1);mesh.frustumCulled=false;mesh.renderOrder=4;
  group.add(mesh);
}
