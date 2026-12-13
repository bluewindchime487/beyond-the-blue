// A second rig for the editable Blender humpback. The two environments share
// the static vertex and pigment buffers, but have independent skin and motion.
import * as T from 'three';
import {V, tau, ramp, mix, limit, mod} from './core.js';
import {makeWhale} from './pelagicHull.js';

export const water = /* glsl */`
uniform float oceanTime,windAtSea,pilotTime,daySea,warmSea,qualitySea,starSea,velocitySea;
uniform vec3 sunSea,hazeSea,skySea,eyeSea;
uniform sampler2D currents,airCells,eddies;
const float piSea=3.141592653589793, tauSea=6.28318530718;
float clip1(float a){return clamp(a,.0,1.);}
float power2(float a){return a*a;}
float bell(float d){return exp(-d*d);}
vec3 glintTint(){return mix(mix(vec3(1.,.986,.849),vec3(1.41,.666,.19),warmSea),vec3(.41,.691,1.),starSea);}
vec3 foamLight(){
  vec3 c=mix(vec3(.181,.486,.876),vec3(.92,1.124,1.246),daySea);
  return mix(c,vec3(1.308,.882,.551),warmSea*.826);
}
// Keep floating geometry on the same directional swell as the main sea grid.
// Range comes from the main eye even during the reflected pass.
float seaLevel(vec2 p) {
  float d=length(p-eyeSea.xz),t=oceanTime;
  float q=.105*sin(dot(p,vec2(-.1127,.1849))-1.393*t+4.13)
        +.047*sin(dot(p,vec2(.2654,.0772))-1.619*t+1.73)
        +.052*sin(dot(p,vec2(.0976,-.4271))-2.062*t+5.39)*(1.-smoothstep(32.,134.,d))
        +.033*sin(dot(p,vec2(-.746,.287))-2.81*t+.37)*(1.-smoothstep(15.,65.,d));
  if(qualitySea>2.5&&d<43.){
    q+=.012*sin(dot(p,vec2(1.18,.944))-3.86*t+1.64)*(1.-smoothstep(9.,40.,d));
    q+=.006*sin(dot(p,vec2(-1.484,2.117))-5.04*t+5.61)*(1.-smoothstep(5.,19.,d));
  }
  return q*(.52+.66*windAtSea)*(1.-smoothstep(65.,246.,d));
}
`;
export const movement=/* glsl */`
uniform float whaleBeat,flukeLift,slipWing,launch,waterBreak;
mat2 turnAngle(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void swimPose(inout vec3 q,inout vec3 n,vec4 tag) {
  float k=clip1((.94-q.x)/7.44);
  float phase=whaleBeat-k*1.98;
  float undulate=.52*sin(phase)+.296*cos(phase*.73);
  float z=mix(-.847+undulate,1.21*sin(phase),launch)+2.206*flukeLift;
  float bend=z*k*k;
  float slope=-.2688*k*z+k*k*.149*cos(phase);
  if(q.x< -6.5) {
    float hinge=-.847*flukeLift+.13*cos(phase)+launch*.34;
    float a=atan(slope)+hinge;
    vec2 rel=q.xy-vec2(-6.5,0.);
    q.xy=turnAngle(a)*rel+vec2(-6.5,z);
    n.xy=turnAngle(a)*n.xy;
  }else{
    q.x-=q.y*slope*.74;
    q.y+=bend;
    n.xy=turnAngle(atan(slope))*n.xy;
  }
  if(abs(tag.x-4.)<.01) q.y+=.183*tag.y*tag.y;
  if(abs(tag.x-2.)<.01){
    float side=sign(q.z);
    float sweep=side*(slipWing+.156*sin(.689*whaleBeat-tag.y*.973+.51*side))+.149*launch;
    vec2 root=vec2(-.37,side*1.19);
    q.yz=root+turnAngle(sweep)*(q.yz-root);
    n.yz=turnAngle(sweep)*n.yz;
  }
  float pull=sin(.518*whaleBeat)*.225;
  q.z+=k*k*pull;
  n.xz=turnAngle(-.27*k*pull)*n.xz;
}
`;
const vertex=water+movement+/* glsl */`
attribute vec4 pigment;
varying vec4 mark;
varying vec3 worldPt,normalAt,rest,worldDown;
void main(){
  vec3 q=position,n=normal;
  swimPose(q,n,pigment);
  worldPt=(modelMatrix*vec4(q,1.)).xyz;
  normalAt=mat3(modelMatrix)*n;
  worldDown=vec3(0.,-1.,0.)*mat3(modelMatrix);
  rest=position;
  mark=pigment;
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPt,1.);
}`;

const fragment=water+/* glsl */`
varying vec4 mark;
varying vec3 worldPt,normalAt,rest,worldDown;
uniform float waterBreak,launch,flukeLift;
float stipple(vec2 p) {
  vec3 v=fract(floor(p).xyx*vec3(.1311,.1277,.1583));
  v+=dot(v,v.yzx+19.09);
  vec3 h=fract((v.xxy+v.yzz)*v.zyx);
  vec2 delta=fract(p)-(.13+.74*h.xy);
  float d=length(delta);
  float w=.026+.072*h.z;
  return (1.-smoothstep(w*.27,w+min(.14,fwidth(d)),d))*
           smoothstep(.3,.64,h.z)*(.62+.38*sin(h.y*13.47+pilotTime*2.17));
}
void main(){
  vec3 p=worldPt, q=rest;
  vec3 n=normalize(normalAt)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(cameraPosition-p);
  vec3 keyLight=normalize(mix(sunSea,vec3(-.252,.651,.732),starSea));
  float altitude=p.y-seaLevel(p.xz);
  if(altitude<-.26)discard;
  vec2 skinUV=vec2(q.x-.224*abs(q.z),q.y+.685*abs(q.z));
  float t=pilotTime;
  vec4 hide=texture2D(currents,skinUV*.076);
  vec4 chips=texture2D(eddies,skinUV*.326+.047*hide.rg);
  vec4 dots=texture2D(currents,skinUV.yx*1.029+.041*chips.rg);
  float mottle=.43*hide.a+.34*chips.a+.23*dots.b;
  float flaws=chips.a*.37+dots.b*.63;
  vec3 black=mix(vec3(.003,.008,.024),vec3(.038,.086,.139),mottle);
  vec3 pearl=vec3(.817,.887,.876);
  vec3 skin=black;
  float flare=0., white=0., throat=0., mouth=0., iris=0.;
  float id=mark.x;
  if(id<1.5) {
    float below=-mark.y;
    float chin=smoothstep(2.99,5.16,q.x);
    float belly=below-.759+.525*chin+.116*sin(1.64*q.x+.43);
    white=smoothstep(-.087,.113,belly+.309*(flaws-.5)+.27*(hide.a-.5));
    float slot=abs(mark.y)*(1.-.64*smoothstep(5.06,7.76,q.x));
    mouth=smoothstep(3.693,3.86,q.x)*(1.-smoothstep(.014,.041,slot));
    float channel=acos(clamp(below,-1.,1.))*44.;
    float groove=.5-.5*cos(channel);
    throat=(.14*groove+.311*smoothstep(.68,.986,groove))*smoothstep(-3.,1.,q.x)
            *smoothstep(.103,.573,below)*(1.-smoothstep(1.74,4.7,fwidth(channel)));
    flare=.28*smoothstep(.695,.91,flaws)*smoothstep(.247,.639,hide.a)+.16*smoothstep(.81,.941,dots.a);
  } else if(id<2.5) {
    float span=.427*mark.z+.38*mark.y+.232-.32*mark.w;
    float edge=1.-smoothstep(.887,.995,mark.y);
    white=smoothstep(.114,.526,span+.94*(flaws-.5)+.91*(hide.a-.5))*(.42+.58*edge);
    flare=.18*smoothstep(.614,.851,flaws);
  } else if(id<3.5) {
    float ink=mark.w+.763*mark.y-.38*mark.z-1.02*(flaws-.5)-.69*(hide.a-.5);
    white=1.-smoothstep(-.591,-.143,ink);
    white*=.52+.48*smoothstep(-.968,-.491,mark.z);
    flare=.38*smoothstep(.63,.854,flaws);
  } else if(id<4.5) {
    skin=black*.881;
  } else if(id<5.5) {
    skin=vec3(.001,.002,.006);
  } else if(id<9.5) {
    skin=black*(.63+.098*sin(mark.y*6.283));
  } else if(id<10.5) {
    float ring=length((q.xy-vec2(3.672,.133))*vec2(9.1,10.2));
    iris=smoothstep(.47,.63,ring)*(1.-smoothstep(.721,.91,ring));
    skin=mix(vec3(.001,.003,.009),vec3(.613,.274,.043),iris);
  } else if(id<11.5)skin=vec3(3.);
  else if(id<12.5)skin=black*(.92+.73*mark.y);
  else if(id<13.5)white=.224+.591*mark.y;
  else if(id<14.5)white=mark.y;
  else skin=black*.91;
  skin=mix(skin,pearl,white+flare*(1.-white))*(1.-throat);
  skin*=.854+.296*mottle;
  skin=mix(skin,vec3(.001,.003,.007),mouth);
  // A film drains vertically off the rolling body. The wet highlight and the
  // thin white runnels share a direction, including on the underside of a fluke.
  vec2 sideUV=vec2(q.x-.283*abs(q.z),q.y+.327*q.z);
  vec2 fall=normalize(vec2(worldDown.x-.287*worldDown.z,worldDown.y+.33*worldDown.z)+vec2(.001));
  vec2 map=vec2(dot(vec2(fall.y,-fall.x),sideUV),dot(fall,sideUV)-t*.792);
  vec4 rivulet=texture2D(eddies,map*vec2(.396,.071)+hide.rg*.023);
  float wet=smoothstep(.39,.996,rivulet.a);
  n=normalize(n+(vec3(rivulet.r-.5,dots.r-.5,rivulet.g-.5))*.052);
  vec3 sky=mix(vec3(.217,.362,.571),vec3(.783,.917,1.18),.53+.47*n.y);
  vec3 seaBounce=vec3(.053,.252,.358)*(.56-.442*n.y);
  float up=clip1(.45+.55*n.y);
  float edge=pow(1.-clip1(dot(v,n)),3.);
  float lambert=clip1(.136+.864*dot(keyLight,n));
  float shine=clip1(dot(n,normalize(v+keyLight)));
  float sunGloss=.59*pow(shine,69.)+2.76*pow(shine,492.);
  float facing=clip1(reflect(-v,n).y);
  float band=pow(1.-abs(2.*facing-1.),3.);
  vec3 fill=(sky*.67+seaBounce)*(1.-starSea*.74);
  vec3 result=skin*(fill+glintTint()*lambert*(.979-.52*starSea));
  result+=glintTint()*(sunGloss*(.78+.74*wet)+edge*(.084+.21*up));
  result+=mix(vec3(.004,.031,.083),skySea,.213*facing)
          *(.481+.39*wet+.166*band)*(.78-.47*white)*(1.-.55*starSea);
  result+=vec3(.025,.097,.141)*smoothstep(.521,.832,edge)*(.56+.44*wet);
  float strand=smoothstep(.726,.966,rivulet.a)*smoothstep(.496,.801,hide.a+dots.a*.18);
  result+=foamLight()*strand*(waterBreak*.57+.19*flukeLift)*(.51+.49*edge);
  if(id<4.5){
    float galaxy=stipple(skinUV*3.6)+.51*stipple(skinUV.yx*7.82);
    vec3 fire=mix(vec3(.18,1.126,1.87),vec3(1.95,.687,.145),smoothstep(.566,.818,dots.a));
    result+=(galaxy*.95+.212*edge)*fire*(.065+starSea+launch*.29)*(1.-white*.73);
  }
  float foam=texture2D(airCells,p.xz*.372+rivulet.rg*.032).r;
  float line=1.-smoothstep(.0,.204+.149*dots.b,altitude);
  result=mix(result,foamLight(),clip1(line*(.31+.73*foam+.311*wet)));
  float d=distance(p,cameraPosition);
  result=mix(result,hazeSea,1.-exp(-.0000028*d*d));
  gl_FragColor=vec4(result,1.);
}`;

export function makeGuide(group,ctx,uniforms){
  // Ask the underwater sculpt generator for its unmodified rest cage only
  // if this host hasn't instantiated the underwater environment yet.
  const geometry=ctx.pelagic?.whale?.geometry || makeWhale({
    uniforms:{bodyView:{value:new T.Matrix4()}},draw:g=>new T.Mesh(g)
  }).whale.geometry;
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
  const guide=new T.Mesh(geometry,material);
  guide.name='Whalesong • guide at the surface';
  guide.customDepthMaterial=new T.ShaderMaterial({
    uniforms,vertexShader:vertex,side:T.DoubleSide,
    fragmentShader:/* glsl */`
      #include <packing>
      varying vec3 worldPt;
      void main(){
        if(worldPt.y<-.08)discard;
        gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
      }`
  });
  guide.castShadow=true;
  guide.frustumCulled=false;
  guide.scale.set(1.079,1.148,1.153);
  guide.rotation.order='YZX';
  group.add(guide);
  return guide;
}

function trajectory(keys,t) {
  let i=0;
  while(i<keys.length-2&&t>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1],duration=b[0]-a[0],u=limit((t-a[0])/duration,0,1);
  return mix(a[1],b[1],u*u*(3-2*u))+duration*u*(1-u)*mix(a[2],-b[2],u);
}
// The exposed interval follows a near-ballistic arc. Entry and exit blend
// into drag-dominated motion as the breast and the tail meet the water.
const altitude=[[0,-.48,0],[.38,-1.88,-5.36],[.79,-4.16,0],[1.09,-2.31,10.99],
  [2.32,5.18,0],[3.46,-1.217,-10.29],[4.09,-5.79,0],[4.59,-4.613,3.39],[5.62,-1.2,1.17],[6.4,-.61,0]];
const pitchKeys=[[0,0,0],[.367,-.247,0],[.791,.325,2.106],[1.306,1.089,0],
  [1.964,.896,-.431],[2.413,.618,-.843],[3.31,-.327,-.847],[3.916,-.611,0],
  [4.856,.198,.288],[5.37,.239,-.122],[6.4,0,0]];
const bankKeys=[[0,0,0],[.61,-.256,0],[1.32,-.091,.36],[2.318,.938,.931],
  [3.246,1.304,.545],[3.83,1.411,-.346],[5.273,.273,-.623],[6.4,0,0]];
const slideKeys=[[0,0,0],[.63,-.085,0],[1.31,.052,.292],[3.487,1.,.28],
                  [4.071,1.063,0],[5.65,0,0],[6.4,0,0]];
export function offsetAt(age) {return age>6.4?0:trajectory(slideKeys,age)}
export function airPose(p,waiting,rise) {
  const clock=p.clock,age=p.breach;
  const active=age>=0&&age<6.4;
  const lift=active?ramp(.23,1.22,age)*ramp(5.23,3.82,age):0;
  const arc=active?ramp(0,.381,age)*ramp(6.4,5.23,age):0;
  const breath=mod(clock+.172,7.58);
  const fluke=ramp(3.24,4.55,breath)*ramp(5.901,4.716,breath)*(1.-.721*waiting)*(1.-arc);
  const roll=.194*Math.sin(1.089*clock+.573)+.086*Math.sin(1.77*clock);
  const heel=.096*Math.cos(.829*clock-.71)-.117*fluke;
  const high=-.626+.319*Math.cos(clock*.829-.69)+.16*Math.sin(clock*1.86+.763)+.103*waiting;
  const turn=waiting*(.661+.167*Math.sin(.71*clock))+.371*Math.sin(.731*clock+.961);
  const shift=offsetAt(age);
  const side=4.82*shift, advance=3.04*shift;
  const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw);
  const extra=active?ramp(.13,1.537,age)*ramp(5.414,3.62,age)*(p.finish?1.269:1.126):0;
  return {
    x:p.x+sx*advance+sz*side,z:p.z+sz*advance-sx*side,
    y:mix(high+(rise||0),active?trajectory(altitude,age):0,arc),
    bank:mix(roll,active?trajectory(bankKeys,age):0,arc),
    pitch:mix(heel,active?trajectory(pitchKeys,age):0,arc),
    heading:p.yaw+mix(turn,extra,arc),
    flap:mix(.117+.11*Math.sin(clock*.841),active?-.572+.139*Math.sin(2.67*age):0,lift),
    beat:clock*1.799+1.785*lift,
    fluke,breath,arc,lift
  };
}
