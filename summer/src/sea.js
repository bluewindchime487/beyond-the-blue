import * as THREE from 'three';
import {createWakes, wakeGLSL} from './wake.js';
import {surveyShore} from './shoreline.js';
export {submergedVertex} from './shoreline.js';

import {seaPatterns} from './seaPatterns.js';

// Both creation paths share the same optical field. Only the main thread
// creates texture objects; no second WebGL context is required.
function waveOptics(patterns){
  return (patterns||seaPatterns()).map(data=>{
    const side=Math.sqrt(data.length/4);
    const t=new THREE.DataTexture(data,side,side,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.magFilter=THREE.LinearFilter;
    t.generateMipmaps=true;
    t.anisotropy=4;t.needsUpdate=true;
    return t;
  });
}

// A continuous variable-density grid. It is centered beneath the viewer;
// all waves stay in world coordinates even when the train moves quickly.
function oceanGeometry(N=200) {
  const width=N+1;
  const p=new Float32Array(width*width*3);
  const Index=N>254?Uint32Array:Uint16Array;
  const indices=new Index(N*N*6);
  const radius = u=>Math.sign(u)*6.8*(Math.exp(Math.abs(u)*7.4)-1);
  for(let j=0,k=0;j<=N;j++) {
    for(let i=0;i<=N;i++){
      const a=i+width*j, b=a+width;
      p[3*a]   = radius(2*i/N-1);
      p[3*a+2] = radius(2*j/N-1);
      if(i===N||j===N) continue;
      indices[k++]=a;indices[k++]=b;indices[k++]=a+1;
      indices[k++]=a+1;indices[k++]=b;indices[k++]=b+1;
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  g.setIndex(new THREE.BufferAttribute(indices,1));
  return g;
}

const common = /*glsl*/ `
  varying vec3 point;
  varying vec3 swell;
  uniform float t, wind, quality, chartSpan;
  uniform sampler2D chart;

  float depthMetres(vec4 sampleBed){
    float h=20.-40.*sampleBed.r;
    return mix(2.-4.*sampleBed.a,h,smoothstep(1.27,1.82,abs(h)));
  }

  // Refracted swell slows over the shoals. Small waves reflected by the
  // piers propagate the opposite way. Share the phase between vertex
  // displacement, the optical normal and the swash at the breaking lip.
  float breaker(vec2 p,vec2 bed,float r){
    float h=bed.x, foot=bed.y;
    float phase=sin(dot(p,vec2(.843,.62))-.86*t);
    float shore=(1.-smoothstep(.015,1.39,h))*smoothstep(-.42,.031,h);
    float ring=smoothstep(.0,.381,foot)*(1.-.45*smoothstep(.86,1.,foot));
    float roll=sin(5.64*h+2.41*t+.872*phase);
    float echo=sin(11.64*(1.-foot)-3.97*t+phase);
    return (.025*roll*shore+.036*echo*ring)*(.77+.29*wind)*(1.-smoothstep(11.,42.,r));
  }
`;

const surfaceMotion = /*glsl*/ `
  void surge(in vec2 p, in vec2 k, in float w, in float a, in float phase) {
    float ang=dot(p,k)-t*w+phase;
    swell+=a*vec3(k*cos(ang),sin(ang));
  }
  void swellAt(float r){
    swell=vec3(0.);
    surge(point.xz, vec2(-.1127,.1849),1.393,.105,4.13);
    surge(point.xz, vec2(.2654,.0772),1.619,.047,1.73);
    surge(point.xz, vec2(.0976,-.4271),2.062,.052*(1.-smoothstep(32.,134.,r)),5.39);
    surge(point.xz, vec2(-.746,.287),2.81,.033*(1.-smoothstep(15.,65.,r)),.37);
    if(quality>2.5 && r<43.){
      surge(point.xz,vec2(1.18,.944),3.86,.012*(1.-smoothstep(9.,40.,r)),1.64);
      surge(point.xz,vec2(-1.484,2.117),5.04,.006*(1.-smoothstep(5.,19.,r)),5.61);
    }
    swell*=(.52+.66*wind)*(1.-smoothstep(65.,246.,r));
    point.y=swell.z;
    if(r<42.){
      vec4 bed=texture2D(chart,point.xz/chartSpan+.5);
      point.y+=breaker(point.xz,vec2(depthMetres(bed),bed.b),r);
    }
  }
`;
const vertex = common + surfaceMotion + /*glsl*/ `
  uniform mat4 mirrorProjection;
  varying vec3 flatMirror;
  void main(){
    point=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z);
    flatMirror=(mirrorProjection*vec4(point,1.)).xyw;
    swellAt(length(position.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;

const fragment = common + /*glsl*/ `
  #include <packing>
  uniform vec3 sun;
  uniform mat4 mirrorProjection,daylightProjection;
  varying vec3 flatMirror;
  uniform sampler2D rigDepth;
  uniform float rigStrength;
  float leavesShadow(vec3 P,vec2 bias){
    float z=unpackRGBAToDepth(textureLod(rigDepth,P.xy+bias,0.));
    return smoothstep(.00026,.0018,P.z-z);
  }
  // Use the same moving shadow caster pass as the rails. Small jitter comes from
  // wave displacement and tilted water normals, not a screen-space shadow texture.
  float nauticalShade(vec2 p,vec2 grad,float fallback){
    vec2 jac=sun.xz*(5.73/max(.21,sun.y))-vec2(3.35,5.9);
    float chartShade=textureLod(chart,(p+jac+.61*grad)/chartSpan+.5,0.).g;
    float base=max(fallback*.17,chartShade*.84)*smoothstep(-.26,.22,sun.y);
    if(rigStrength<.01)return base;
    vec4 a=daylightProjection*vec4(point+vec3(grad.x,0.,grad.y)*.63,1.);
    vec3 q=a.xyz/a.w;
    float dist=2.*max(abs(q.x-.5),abs(q.y-.5));
    if(dist>.997||q.z<0.||q.z>1.)return base;
    // Interpolate *after* comparing packed depths. This avoids staircase
    // shadows on the torii and bridge in the adaptive 768 px shadow map.
    vec2 dims=vec2(textureSize(rigDepth,0));
    vec2 st=q.xy*dims-.5;
    vec2 weight=fract(st), halfPixel=1./dims;
    vec2 corner=-weight*halfPixel;
    float lo=mix(leavesShadow(q,corner),leavesShadow(q,corner+vec2(halfPixel.x,0.)),weight.x);
    float hi=mix(leavesShadow(q,corner+vec2(0.,halfPixel.y)),leavesShadow(q,corner+halfPixel),weight.x);
    float sum=mix(lo,hi,weight.y);
    float lighting=(.23+.69*smoothstep(-.038,.442,sun.y))*sum;
    return mix(base,max(.146*fallback,lighting),(1.-smoothstep(.635,.997,dist))*rigStrength);
  }
  uniform sampler2D slopes, lens, bubbles, mirrorMap;
  uniform vec3 horizon, fogTint;
  uniform float density, day, gold, withMirror;
  const mat2 axis=mat2(.7601,.6498,-.6498,.7601);
  const mat2 crossSea=mat2(.8746,.4848,-.4848,.8746);
  const mat2 crossBack=mat2(.8746,-.4848,.4848,.8746);
  float one(float x){return clamp(x,0.,1.);}
  float pow2(float x){return x*x;}
  vec4 roughnessAt(vec2 uv){return (texture2D(slopes,uv)-.5)*6.89;}
  vec4 concentration(vec2 uv){return (texture2D(lens,uv)-.5)*6.89;}
  float focus(vec3 h,float strength,float width){
    // Relative flux at a fold of the refracted ray family. The finite size of
    // the solar disc and the pixel footprint keep caustics smooth in motion.
    h*=strength;
    float jac=(1.+h.x)*(1.+h.y)-h.z*h.z;
    if(quality>1.5){
      float footprint=min(1.42,.42*fwidth(jac));
      float radius=sqrt(width*width+footprint*footprint);
      // Finite-width ray bundles. Conserve energy as a caustic collapses to
      // subpixel width, so a folded ray stays luminous and continuous.
      float peak=sqrt(width/radius);
      return peak*radius/(radius+max(0.,abs(jac)-.49*footprint));
    }
    return width/(width+abs(jac));
  }
  ${wakeGLSL}
  vec3 reflected(vec3 V, float d, vec3 R, float incidence, float foot){
    vec3 fallback=mix(horizon, vec3(.068,.413,.865)*(.16+.84*day),smoothstep(0.,.62,R.y));
    if(withMirror<.5)return fallback;
    vec3 straight=vec3(-V.x,V.y,-V.z);
    float scale=(.115+.15*incidence)*(1.-.59*smoothstep(35.,315.,d))
             *(1.-.691*foot)*(.91+.09*day);
    if(quality>1.5)scale*=(1.+(1.-smoothstep(14.,65.,d))*(.186+.836*foot));
    vec3 q=flatMirror+(mirrorProjection*vec4((R-straight)*d*scale,0.)).xyw;
    vec2 base=flatMirror.xy/max(.001,flatMirror.z);
    vec2 shift=q.xy/max(.001,q.z)-base;
    // Smoothly compress offsets towards the edge instead of changing sky
    // colours there. The non-distorted projection stays inside the reflection.
    vec2 free=max(vec2(.001),mix(base,1.-base,step(vec2(0.),shift)));
    shift/=sqrt(vec2(1.)+1.069*shift*shift/(free*free));
    vec2 uv=clamp(base+shift,vec2(.0015),vec2(.9985));
    vec3 bounced=texture2D(mirrorMap,uv).rgb;
    float farWater=smoothstep(54.,320.,d);
    if(quality>.7){
       // Integrate a sliver of the reflected footprint at grazing incidence.
       vec2 w=(.00066+.00147*farWater)*vec2(.7,.94);
       vec3 soft=texture2D(mirrorMap,uv+w).rgb+texture2D(mirrorMap,uv-w).rgb;
       bounced=mix(bounced,soft*.5,.265+.318*farWater);
       if(quality>2.5){
         vec2 ortho=vec2(-w.y,w.x)*vec2(.576,1.32);
         vec3 crossTap=texture2D(mirrorMap,uv+ortho).rgb+texture2D(mirrorMap,uv-ortho).rgb;
         bounced=mix(bounced,crossTap*.5,.176+.164*farWater);
       }
    }
    return mix(fallback,bounced,withMirror*step(.01,flatMirror.z));
  }

  void main(){
    vec3 toEye=cameraPosition-point;
    float d=max(length(toEye),.001);
    vec3 V=toEye/d;
    float inc=one(V.y);
    vec2 p=point.xz;
    // Four wind seas with different headings, phase speeds and wave lengths.
    // A larger, slow-changing field advects all the shorter waves.
    float footprint=length(fwidth(p));
    float closeWater=1.-smoothstep(.025,.194,footprint);
    float field=1.-smoothstep(55.,190.,d);
    vec2 tide=p*axis;
    vec4 current=roughnessAt(tide*.0067-vec2(.0011,.0039)*t);
    vec4 weatherMap=roughnessAt(p*.00275+vec2(-.0011,.00071)*t);
    vec2 q=tide+.249*current.xy+.94*swell.xy+.386*weatherMap.xy;
    vec4 a=roughnessAt(q/29.-vec2(.009,.052)*t);
    vec4 b=roughnessAt(q*crossSea/18.+vec2(-.023,.078)*t);
    vec2 wake=q+.04*(a.xy+b.xy);
    vec4 c=roughnessAt(wake*crossBack/8.6-vec2(.021,.102)*t);
    vec4 f=roughnessAt(wake/3.86+vec2(.049,.141)*t);
    vec4 g=roughnessAt((wake+.021*f.xy)*crossSea/1.7+vec2(.076,-.133)*t);
    float weather=.705+.51*wind;
    vec2 longWave=(a.xy*.048+crossSea*b.xy*.034+current.xy*.019)*weather;
    vec2 shortWave=(crossBack*c.xy*.026+f.xy*.019+g.xy*.011)*weather;
    vec2 grad=axis*(longWave+shortWave)+swell.xy;
    vec4 capillary=vec4(0.);
    if(quality>1.5){
      vec2 r=wake+.019*f.xy+.008*g.xy;
      capillary=roughnessAt(r*crossBack/.82-vec2(.114,.347)*t);
      grad+=axis*crossBack*capillary.xy*(.009*weather*closeWater);
      if(quality>2.5){
        vec4 bead=roughnessAt((r+.012*capillary.xy)*crossSea/.417+vec2(.207,.46)*t);
        grad+=axis*crossSea*bead.xy*(.00693*wind*(1.-smoothstep(.011,.065,footprint)));
        capillary.z+=bead.z*.39;
      }
    }
    vec4 ship=vec4(0.);
    vec4 bubblesAtBoat=vec4(f.z,g.w,c.x,a.w);
    if(fleetCount>0)ship=ships(p,bubblesAtBoat,footprint);
    if(helm.w>.5)ship+=skiffWash(p,bubblesAtBoat,footprint);
    grad+=ship.xy;
    vec2 uv=p/chartSpan+.5;
    vec4 mark=texture2D(chart,uv);
    float h=depthMetres(mark);
    float pier=mark.b;
    // Compute the gradient of the small return wave in screen space.
    // Invert the world-to-screen Jacobian instead of taking four more chart
    // samples and evaluating the same phase harmonics for every neighbour.
    float surf=0.;
    if(d<42.&&(h<1.4||pier>.001))surf=breaker(p,vec2(h,pier),d);
    vec2 dU=dFdx(p), dV=dFdy(p);
    float det=dU.x*dV.y-dU.y*dV.x;
    vec2 rise=vec2(dFdx(surf),dFdy(surf));
    vec2 bankSlope=vec2(dot(rise,vec2(dV.y,-dU.y)),dot(rise,vec2(-dV.x,dU.x)));
    grad+=clamp(bankSlope*sign(det)/max(.000001,abs(det)),vec2(-.083),vec2(.083))*closeWater;
    vec3 N=normalize(vec3(-grad.x,1.,-grad.y));
    vec3 R=reflect(-V,N);
    float facing=one(dot(N,V));

    // A still shallow seabed, seen through a moving refracted ray. Only
    // pixels over the two shelves pay for the sand, caustic and kelp lookups.
    float shore=h+point.y;
    float shelf=1.-smoothstep(8.,16.,h);
    float shade=0.;
    if(d<460.)shade=nauticalShade(p,grad,mark.g)*(1.-smoothstep(245.,460.,d));
    float cloudshade=smoothstep(-1.24,1.22,.77*current.w+.86*weatherMap.w);
    float ribbon=smoothstep(-1.17,1.28,.647*current.z+.77*weatherMap.z+.12*a.w);
    vec3 body=mix(vec3(.005,.068,.297),vec3(.009,.206,.453),ribbon*.72+.18*cloudshade);
    if(h<16.){
      vec3 ray=refract(-V,normalize(mix(vec3(0.,1.,0.),N,.75)),.752);
      vec2 slope=ray.xz/max(.47,-ray.y);
      vec2 sand=p+slope*max(.0,shore);
      float hp=depthMetres(texture2D(chart,sand/chartSpan+.5))+point.y;
      float depth=max(0.,mix(shore,hp,.67));
      sand+=slope*clamp(depth-shore,-1.66,1.66);
      vec4 reef=roughnessAt(sand*.034);
      vec4 shoal=roughnessAt(sand*.132+.013*reef.xy);
      float reefBed=.74*reef.w+.37*shoal.w+.21*reef.z+.22*weatherMap.z;
      float kelp=smoothstep(.46,1.69,reefBed+.46*shoal.x)*smoothstep(.29,1.84,depth);
      float path=depth*(1.13-.10*inc)*clamp(.96+.18*reefBed,.69,1.47);
      vec3 lagoon=mix(vec3(.065,.72,.661),vec3(.012,.409,.596),smoothstep(.42,5.8,path));
      lagoon=mix(lagoon,body,smoothstep(3.6,13.6,path));
      // The last centimetres borrow ochre from the wet sand. Keep this band
      // narrow so the shelves below the shrine read as clear turquoise.
      float beach=1.-smoothstep(.035,.72,path);
      lagoon=mix(lagoon,vec3(.632,.708,.472),beach*.79);
      float clear=(1.-smoothstep(2.8,10.,path))*field;
      lagoon*=mix(vec3(1.),vec3(.398,.64,.684),kelp*clear);
      float grain=.041*reef.w+.039*shoal.w+.031*shoal.y;
      float sandlines=sin(dot(sand,vec2(3.62,14.23))+.49*reef.z+.69*reef.w+.17*shoal.z);
      lagoon*=1.+clear*(grain+.042*sandlines*closeWater);
      if(clear>.001){
        // Sunlight enters the surface upstream from the apparent bottom.
        // A gently warped caustic net remains legible at native phone scale.
        vec3 beam=refract(-sun,vec3(0.,1.,0.),.752);
        vec2 at=(sand+beam.xz*(depth/min(-.48,beam.y)))*axis;
        at+=.036*grad+.046*current.xy;
        vec4 u=concentration(at/22.-vec2(.0042,.044)*t);
        vec4 v=concentration(at*crossBack/13.2+vec2(.028,.042)*t);
        vec2 warp=.138*u.xy+.099*v.yz+.045*a.xy;
        vec4 net=texture2D(bubbles,(at+warp)/20.4+vec2(.0042,-.0064)*t);
        float ridge=focus(.714*u.xyz+.45*v.xyz,.953,.131);
        float caustic=.51*ridge*ridge+(.86*net.r*net.r+.15*net.r)*(.72+.22*v.w+.22*reef.w);
        if(quality>1.5){
          vec3 hessian=vec3(.765*v.x+.235*v.y+.848*v.z,
                           .235*v.x+.765*v.y-.848*v.z,
                           .424*(v.y-v.x)+.53*v.z);
          vec3 curvature=.756*u.xyz+.534*hessian;
          float fine=focus(curvature,1.16,.086);
          caustic+=.38*pow2(fine)*closeWater;
          if(quality>2.5){
            float prism=focus(curvature,1.203,.086)-focus(curvature,1.094,.086);
            lagoon+=vec3(-.042,.008,.051)*prism*day*clear;
          }
        }
        float flux=clear*(.35+.75*inc)*(.44+.59*closeWater)*(.53+.47*smoothstep(.01,.32,depth));
        flux*=.34+.66*day;
        lagoon*=1.-.084*flux;
        lagoon+=vec3(.419,.508,.426)*caustic*flux*(.76+.20*reef.w);
      }
      body=mix(body,lagoon,shelf);
    }
    body*=mix(vec3(.145,.133,.35),vec3(1.),day);
    body*=mix(vec3(1.),vec3(1.35,.619,.823),gold*.83);
    body*=.813+.229*cloudshade;
    body*=mix(vec3(1.),vec3(.193,.378,.601),shade);
    body*=1.-.48*pier;
    body*=mix(.81,1.04,smoothstep(.009,.31,inc));

    float viewFrost=pow2(pow2(1.-facing));
    float crest=dot(grad,normalize(sun.xz+vec2(.001)));
    float roll=.034*a.z+.024*b.z+.017*c.z+.154*swell.z;
    body*=clamp(1.+1.49*crest+roll,.55,1.4);
    vec3 sky=reflected(V,d,R,inc,pier);
    // Preserve the structure of silhouettes at shallow viewing angles.
    float fresnel=.037+.635*viewFrost+.108*(1.-inc);
    float blueHour=1.-day;
    float ySky=dot(sky,vec3(.21,.715,.075));
    float cover=1.-smoothstep(.031,.379,ySky);
    float warmLight=smoothstep(.048,.312,sky.r-max(sky.g*.91,sky.b))*(1.-.786*gold);
    float localObject=(1.-smoothstep(66.,208.,d))*(1.-.66*inc);
    float under=cover*localObject*(.41+.59*day);
    vec3 filmTint=mix(vec3(.446,.708,.94),vec3(1.,.872,.973),max(gold*.97,blueHour*.83));
    filmTint=mix(filmTint,vec3(1.08,.973,.968),warmLight);
    float transmission=fresnel*(.78+.115*blueHour)*(1.-.47*shade);
    transmission=mix(transmission,.56+.25*blueHour,warmLight*localObject);
    transmission=mix(transmission,.57,under);
    transmission*=1.-.48*shelf*smoothstep(.02,.52,inc)*day;
    vec3 sea=mix(body*(1.-.35*under),sky*filmTint,transmission);
    sea+=vec3(.008,.015,.034)*day*(1.-facing)*(1.-under);
    float foldLight=dot(grad,normalize(V.xz+vec2(.0001)))+.022*roll;
    float facet=smoothstep(.025,.19,foldLight);
    sea+=vec3(.061,.162,.203)*day*facet*(1.-.85*shade)*(1.-under);
    // Thin streaks of light from wind ripples. The projected solar reflection
    // has a broad skirt and a close, broken, nearly white core.
    float az=one(dot(-normalize(V.xz+vec2(.001)),normalize(sun.xz+vec2(.001))));
    vec3 mid=normalize(sun+V+vec3(.00007));
    float angle=max(0.,1.-dot(mid,N));
    float def=max(0.,1.-dot(mid,vec3(0.,1.,0.)));
    float visibility=smoothstep(-.075,.104,sun.y)*(1.-.958*shade)*(1.-.287*cloudshade)*(1.-.63*cover);
    vec3 fire=mix(vec3(1.,.988,.796),vec3(1.,.432,.117),gold);
    float beam=exp2(-52.*def);
    float hot=exp2(-1280.*angle);
    float raySun=.265*exp2(-75.*angle)+hot*2.75+.135*beam;
    float path=pow(az,18.)*exp2(-2.23*pow2(inc-sun.y))*(.47+.53*gold);
    float sparkleEnergy=max(.0,(.56+.23*current.z+.32*path)*day+.56*path);
    float glintA=smoothstep(.688,1.48,.645*a.z+.436*b.z+.38*c.z+.43*f.z);
    float pin=mix(g.y,f.y,smoothstep(10.,67.,d));
    pin=mix(pin,c.y,smoothstep(64.,171.,d));
    float glintB=pow2(smoothstep(.899,1.847,pin*.876 +.33*c.x-.28*f.x+.2*b.y));
    float flash=glintA*glintB*(1.24+.15*field);
    if(quality>1.5){
      float bright=pow2(smoothstep(.88,1.82,capillary.z+.25*g.z+.26*f.y));
      float skirt=smoothstep(.366,1.23,.64*c.z+.46*f.z+.37*g.w+.32*b.z);
      float fleck=bright*skirt*(.104+.341*smoothstep(.06,.151,foldLight));
      flash=flash*(1.-.069*closeWater)+fleck*closeWater;
    }
    float smallSun=flash*sparkleEnergy*(1.73+6.*path);
    float scatter=path*(.051+.23*smoothstep(.086,.19,-crest))*(.54+gold);
    sea+=fire*(raySun+smallSun+scatter)*visibility;
    sea+=vec3(.418,.861,.93)*flash*(.056+.216*day)*(1.-.85*shade);
    if(day<.44){
      // Match the crescent in sky.js even when it is smaller than one texel
      // in the low-resolution reflection. A narrow silver train crosses the bay.
      vec3 moon=normalize(vec3(-.822,.233,.568));
      float meridian=dot(-normalize(V.xz+vec2(.0001)),normalize(moon.xz));
      float silver=exp2(-118.*(1.-meridian)-9.8*pow2(inc-.218));
      float light=exp2(-574.*max(0.,1.-dot(N,normalize(V+moon))));
      sea+=vec3(.278,.542,.916)*(silver*(.044+flash*.92)+.36*light)
          *(1.-smoothstep(.01,.44,day))*(1.-shade)*(1.-.41*under);
    }

    // Backwash clings to the moving tide mark. The outer, discontinuous lip
    // peels away from sand or timber, then dissolves into a drifting lace.
    float bank=1.-smoothstep(.19,.86,shore);
    if((bank+pier+ship.z+ship.w)>.002 && d<385.){
      float lace=smoothstep(-.57,.89,.48*a.w+.37*b.w+.28*c.z+.36*f.w);
      float fold=.056*a.z+.036*b.z+.019*c.w+.017*f.w;
      float drift=1.73*t+.75*current.x+.49*a.w+.54*c.w;
      float pulse=sin(drift);
      float front=shore+fold+.041*pulse;
      float edge=1.-smoothstep(.06,.203,front+.018*f.z);
      float contact=1.-smoothstep(.015,.087,shore+.022*c.w+.009*g.z);
      float wave=cos(front*12.8+drift);
      float grit=smoothstep(-.42,.82,.47*f.y+.39*g.w+.42*g.z);
      float fringe=pow2(smoothstep(.59,.991,wave))*smoothstep(.036,.186,front);
      float flank=1.-smoothstep(.093,.38,abs(shore-.14));
      float wash=edge*(.38+.38*lace)+fringe*flank*(.19+.59*lace)+.47*contact;
      float wrap=pier+.056*c.z+.031*f.w+.05*sin(t*1.71+3.*pier+current.x);
      float spin=sin(14.*wrap+t*3.36+1.12*c.z+.46*f.w);
      float roller=smoothstep(.68,1.,spin)*smoothstep(.13,.78,pier);
      float backwash=smoothstep(.73,1.,wrap)*(.29+.75*lace)+roller*(.14+.41*grit);
      float foam=one(bank*wash+backwash);
      float spray=0., wakeLace=1.;
      if(d<108.){
        vec2 flux=p+.046*b.xy+.026*c.xy+.013*f.xy+vec2(.034,-.048)*t;
        vec4 cell=texture2D(bubbles,flux*crossBack/5.83);
        float edgelet=.93*cell.r+.45*cell.g+.39*cell.a;
        float fleck=cell.a+.28*cell.g;
        if(quality>.5){
          vec4 bead=texture2D(bubbles,(flux+.014*g.xy)*axis/2.18+vec2(-.021,.049)*t);
          edgelet+=.41*bead.r-.142;
          fleck+=.51*bead.g+.32*bead.a;
        }
        float mask=(1.-smoothstep(61.,108.,d))*(.29+.71*closeWater);
        float filament=smoothstep(.19,.92,edgelet+.21*grit);
        wakeLace=1.+mask*(.63*filament+.26*cell.b-.435);
        float air=one(bank*flank+pier*.61+ship.z);
        spray=mask*(air*.31*fleck+.47*(filament-.24)*foam);
        foam*=1.-.39*mask*(1.-filament);
      }
      sea*=1.-.26*pow2(pier);
      vec3 foamTint=mix(vec3(.109,.286,.474),vec3(.81,.982,1.02),day);
      foamTint=mix(foamTint,vec3(.947,.68,.472),gold*.65);
      foamTint*=1.-.43*shade;
      float boatFoam=ship.z*(.62+.27*lace+.18*grit)*wakeLace;
      sea=mix(sea,foamTint*vec3(.32,.79,.93),one(ship.w)*.246);
      sea=mix(sea,foamTint,one(foam*(.61+.19*lace+.19*grit)+spray+boatFoam));
      // Luminous plankton follows the breaking lip and the skiff. Small
      // colonies pulse on different phases as the crest passes overhead.
      if(day<.49&&d<108.){
        float blue=(1.-smoothstep(.06,.49,day))*(1.-smoothstep(52.,108.,d));
        float islands=smoothstep(-.54,.69,.48*a.w+.36*b.w+.411*c.z+sin(.79*t+1.73*a.x)*.31);
        float colonies=.081+.919*islands;
        float currentLight=bank*(.072*flank+.73*wash+.43*fringe*flank)+.309*backwash+.61*boatFoam;
        float grain=smoothstep(.213,.721,spray+.237*grit)*closeWater;
        sea+=vec3(.016,.516,1.147)*currentLight*colonies*blue;
        sea+=vec3(.053,1.046,1.538)*blue*grain*(.21+.95*colonies);
      }
    }
    float haze=1.-exp(-pow2(d*density*1.068));
    vec3 air=mix(fogTint,horizon,.48);
    sea=mix(sea,air,haze*.736);
    gl_FragColor=vec4(max(vec3(0.),sea),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;


// Rare, diffraction-shaped flashes, rooted on moving swell crests.
// Points wrap well beyond the visible radius, never in screen coordinates.
function glints(uniforms) {
  let seed=541612;
  const rand=()=>((seed=Math.imul(seed,1103515245)+12345|0)>>>0)/4294967296;
  const pts=new Float32Array(3*3032);
  for(let i=0;i<pts.length;i+=3){
    pts[i]=rand()*230.;pts[i+1]=rand();pts[i+2]=rand()*230.;
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.BufferAttribute(pts,3));
  const mat=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
    vertexShader:common.replaceAll('varying vec3','vec3')+surfaceMotion+/*glsl*/
    `
      varying vec2 pulse;
      uniform float day, gold, resolution;
      uniform vec3 sun;
      void main(){
        float k=position.y;
        float phase=fract(371.284*k);
        float grain=fract(k*479.75);
        float heart=fract(k*11.77);
        vec2 drift=vec2(.26,-.37)*t+vec2(.285,.31)*sin(t*.73+k*21.3);
        vec2 dp=mod(position.xz+drift-cameraPosition.xz+115.,230.)-115.;
        point=vec3(dp.x+cameraPosition.x,0.,dp.y+cameraPosition.z);
        float r=length(dp);
        float amplitude=smoothstep(5.,17.,r)*(1.-smoothstep(61.,111.,r));
        float life=cos(6.283*k+(2.31+1.78*phase)*t);
        float flare=smoothstep(.851,1.,life);
        float star=(1.-smoothstep(.03,.4,day));
        float visible=flare*amplitude*(smoothstep(-.032,.139,sun.y)+.57*star);
        if(visible<.003){
          gl_Position=vec4(-4.,-4.,2.,1.);gl_PointSize=1.;pulse=vec2(0.);return;
        }
        swellAt(r);
        point.y+=.041;
        vec2 coord=point.xz/chartSpan+.5;
        vec3 mask=texture2D(chart,coord).rgb*step(max(abs(coord.x-.5),abs(coord.y-.5)),.5);
        vec3 dir=normalize(point-cameraPosition);
        vec2 source=normalize(mix(sun.xz,vec2(-.822,.568),star)+vec2(.001));
        float light=pow(max(dot(dir.xz,source),0.),6.);
        float clear=(1.-smoothstep(.481,.505,mask.r))*(1.-.94*mask.g)*(1.-mask.b);
        float crest=smoothstep(-.078,.091,swell.z);
        float elevation=.15+.85*smoothstep(.018,.148,-dir.y);
        float gain=(.16+1.97*heart*heart)*visible*clear*(.24+.76*crest)*elevation;
        pulse=vec2(gain*(.469+1.17*light)*(.64+.36*day),grain);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        gl_Position.z-=.004;
        gl_PointSize=resolution*(.71+.29*flare)*(.535+.282*elevation+.224*smoothstep(88.,125.,114.-r))
                      *(12.+37.*pow(heart,3.52))*(1.+.186*light)*(1.-.26*star);
      }
    `,
    fragmentShader:/*glsl*/ `
      varying vec2 pulse;
      uniform float gold,day;
      void main(){
        vec2 xy=gl_PointCoord*2.-1.;
        float a=.194*(pulse.y-.5);
        vec2 q=abs(mat2(cos(a),sin(a),-sin(a),cos(a))*xy);
        float radial=length(q);
        float streak=exp2(-38.*q.y)*pow(1.-min(1.,q.x),2.);
        float spike=exp2(-41.*q.x)*pow(1.-min(1.,q.y*1.36),2.1);
        float sunDisk=exp2(-119.*dot(q,q));
        float halo=exp2(-radial*7.5);
        float h=pulse.x*(2.68*sunDisk+.416*halo+1.64*streak+.827*spike);
        vec3 fire=mix(vec3(.95,1.,1.),vec3(1.,.733,.318),gold);
        gl_FragColor=vec4(mix(vec3(.28,.581,.98),fire,smoothstep(.01,.51,day))*h,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const dots=new THREE.Points(geom,mat);
  dots.renderOrder=-9;
  dots.frustumCulled=false;
  return dots;
}

export function createSea({renderer,scene,bathymetry,span,patterns}) {
  surveyShore(bathymetry,span);
  const [slopes,lens,bubbles]=waveOptics(patterns);
  const maxAniso=renderer.capabilities.getMaxAnisotropy()||1;
  const regular=oceanGeometry(),coarse=oceanGeometry(102),small=oceanGeometry(48);
  let ultra;
  const u = {};
  for (const [key,value] of Object.entries({
    resolution:1, chartSpan:span, chart:bathymetry, slopes, lens, bubbles, t:0, wind:.65, quality:2,
    mirrorProjection:new THREE.Matrix4(), mirrorMap:null, withMirror:0,
    daylightProjection:new THREE.Matrix4(),rigDepth:null,rigStrength:0,
    fogTint:new THREE.Color(0xb7e1ed), horizon:new THREE.Color(0xbcf0fa),
    sun:new THREE.Vector3(.42,.63,.72).normalize(), density:1/1400,
    day:1, gold:0,
  })) u[key]={value};
  const updateFleet=createWakes(u);
  const mat = new THREE.ShaderMaterial({
    uniforms:u, vertexShader:vertex, fragmentShader:fragment,
    side:THREE.FrontSide, depthWrite:true,
  });
  const mesh = new THREE.Mesh(regular,mat);
  mesh.name='Sea • moving shallows';
  // Shade only the water still visible after opaque land, roofs and trains.
  mesh.renderOrder=19;
  mesh.frustumCulled=false;
  const sparks=glints(u);mesh.add(sparks);
  let cast=null;
  mesh.onBeforeRender=()=>{
    if(cast?.map?.texture&&renderer.shadowMap.enabled){u.rigDepth.value=cast.map.texture;u.daylightProjection.value.copy(cast.matrix);u.rigStrength.value=u.quality.value>0?1:.62}
    else u.rigStrength.value=0;
  };
  return {
    mesh, update(state){
      cast=state.cascade;
      u.t.value=state.time;
      u.resolution.value=Math.max(.64,(renderer.domElement.height||810)/810);
      u.day.value=state.daylight??1;u.quality.value=state.quality??2;
      sparks.visible=!state.cpu;
      if(u.quality.value===3&&!ultra)ultra=oceanGeometry(384);
      mesh.geometry=u.quality.value===3?ultra:state.cpu?small:state.fast?coarse:regular;
      updateFleet(state);
      const aniso=Math.min(maxAniso,[1,1,2,4][u.quality.value]||1);
      if(slopes.anisotropy!==aniso){
        slopes.anisotropy=lens.anisotropy=bubbles.anisotropy=aniso;
        slopes.needsUpdate=lens.needsUpdate=bubbles.needsUpdate=true;
      }
      u.wind.value=state.wind??.65;
      u.gold.value=state.warmth??0;
      u.density.value=state.density??1/1400;
      u.sun.value.copy(state.sun);
      if(state.fog)u.fogTint.value.copy(state.fog);
      if(state.horizon)u.horizon.value.copy(state.horizon);
      u.withMirror.value=state.reflection&&state.reflectionMatrix?1:0;
      u.mirrorMap.value=state.reflection??null;
      if(state.reflectionMatrix)u.mirrorProjection.value.copy(state.reflectionMatrix);
    },
    dispose(){
      sparks.geometry.dispose();sparks.material.dispose();
      regular.dispose();coarse.dispose();small.dispose();ultra?.dispose();mat.dispose();
      slopes.dispose();lens.dispose();bubbles.dispose();
    }
  };
}
