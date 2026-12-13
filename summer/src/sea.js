import * as THREE from 'three';
import {createWakes, wakeGLSL} from './wake.js';

// Every number in the wave atlases is synthesized from a periodic set of
// directional harmonics. No image plates, external assets or video.
// First derivatives bend the reflected rays; the Hessian controls the
// focusing/defocusing of refracted light on the sand.
function waveOptics() {
  const n = 256, count = n*n, tau = 2*Math.PI;
  let seed = 589021;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  const [H, X, Z, XX, XZ, ZZ] = Array.from({length:6}, () => new Float32Array(count));
  const waves = new Set();
  for(let k=0; k<70; k++) {
    const kz = 3+Math.floor(16*random()**1.25);
    const kx = Math.round((random()+random()-1)*(kz*1.28+2));
    const key = kz*100+kx;
    if(waves.has(key)) { k--; continue; }
    waves.add(key);
    const phase = tau*random(), sq = kx*kx+kz*kz;
    const weight = (.46+.54*random()) * Math.exp(-27/sq) / (2+sq);
    const sy = tau*kz/n, sx = tau*kx/n, cs = Math.cos(sx), sn = Math.sin(sx);
    for(let j=0, idx=0;j<n;j++){
      let a=phase+sy*j, c=weight*Math.cos(a), s=weight*Math.sin(a);
      for(let i=0;i<n;i++,idx++){
        H[idx]+=c; X[idx]-=kx*s; Z[idx]-=kz*s;
        XX[idx]-=kx*kx*c; XZ[idx]-=kx*kz*c; ZZ[idx]-=kz*kz*c;
        let p=c*cs-s*sn; s = cs*s + sn*c; c=p;
      }
    }
  }
  const sigma = array => Math.sqrt(array.reduce((a,x)=>a+x*x,0)/count);
  const n1=1/sigma(H), n2=1/sigma(Z), n3=1/sigma(ZZ);
  const noise = new Float32Array(count), cells = new Float32Array(count);
  for(let k=4; k<=128; k*=2) {
    const grid = Float32Array.from({length:k*k},()=>random()*2-1);
    const smooth=t=>t*t*(3-2*t);
    for(let j=0, idx=0;j<n;j++){
      const y=j*k/n, r=Math.floor(y), b=smooth(y-r), r1=(r+1)%k;
      for(let i=0;i<n;i++,idx++){
        const x=i*k/n, f=Math.floor(x), a=smooth(x-f), f1=(f+1)%k;
        let q = ((1-a)*grid[r*k+f]+a*grid[r*k+f1])*(1-b) + ((1-a)*grid[r1*k+f]+a*grid[r1*k+f1])*b;
        noise[idx] += q/Math.sqrt(k);
        if(k>=16) cells[idx] += q/Math.sqrt(k);
      }
    }
  }
  const encode = x => Math.min(255, Math.max(0, Math.round(127.5+37*x)));
  const a=new Uint8Array(4*count), b=new Uint8Array(a.length);
  for(let k=0,j=0;k<count;k++,j+=4) {
    a[j]=encode(X[k]*n2);    a[j+1]=encode(Z[k]*n2);
    a[j+2]=encode(H[k]*n1);  a[j+3]=encode(4*noise[k]);
    b[j]=encode(XX[k]*n3);   b[j+1]=encode(ZZ[k]*n3);
    b[j+2]=encode(XZ[k]*n3); b[j+3]=encode(cells[k]*7.8);
  }
  const tex = data=>{
    const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.magFilter=THREE.LinearFilter;
    t.generateMipmaps=true;
    t.anisotropy=4;
    t.needsUpdate=true;
    return t;
  };
  return [tex(a),tex(b)];
}

// Rounded gaps and beads of air in the swash. The channels are distances
// rather than paint. We shade them separately as each breaker runs out.
function cellularFoam(){
  const n=384, k=24;
  const data=new Uint8Array(n*n*4), points=new Float32Array(k*k*3);
  let seed=527930;
  for(let i=0;i<points.length;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    points[i]=.064+.872*(seed>>>0)/4294967296;
  }
  for(let i=0,h=0;i<n;i++){
    const y=(i+.5)*k/n, j0=Math.floor(y);
    for(let l=0;l<n;l++,h+=4){
      const x=(l+.5)*k/n, i0=Math.floor(x);
      let first=20, second=20, id=0;
      for(let j=j0-1;j<=j0+1;j++){
        for(let m=i0-1;m<=i0+1;m++){
          const off=3*(k*((j+k)%k)+(m+k)%k);
          const dx=m+points[off]-x, dy=j+points[off+1]-y;
          const d=dx*dx+dy*dy;
          if(d<first){second=first;first=d;id=off;}
          else if(d<second){second=d;}
        }
      }
      const f=Math.sqrt(first), gap=Math.sqrt(second)-f;
      const bead=f/(.113+.184*points[id+2]);
      data[h]  =255*Math.exp(-4.15*gap);
      data[h+1]=255*Math.exp(-6.0*(bead-.77)**2);
      data[h+2]=255*points[id+2];
      data[h+3]=255*Math.exp(-6.6*bead*bead);
    }
  }
  const texture=new THREE.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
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

  // Refracted swell slows over the shoals. Small waves reflected by the
  // piers propagate the opposite way. Share the phase between vertex
  // displacement, the optical normal and the swash at the breaking lip.
  float breaker(vec2 p,vec2 bed,float r){
    float h=20.-bed.x*40., foot=bed.y;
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
    if(quality>1.5&&r<42.){
      vec2 bed=texture2D(chart,point.xz/chartSpan+.5).rb;
      point.y+=breaker(point.xz,bed,r);
    }
  }
`;
const vertex = common + surfaceMotion + /*glsl*/ `
  void main(){
    point=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z);
    swellAt(length(position.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;

const fragment = common + /*glsl*/ `
  #include <packing>
  uniform vec3 sun;
  uniform mat4 mirrorProjection,daylightProjection;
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
    float k=.00074+.00052*smoothstep(.18,.62,1.-sun.y);
    vec2 u=vec2(.856,.52)*k,v=vec2(-u.y,u.x);
    float sum=leavesShadow(q,vec2(.0))*2.;
    sum+=leavesShadow(q,u)+leavesShadow(q,-u)+leavesShadow(q,v)+leavesShadow(q,-v);
    float lighting=(.23+.69*smoothstep(-.038,.442,sun.y))*(sum/6.);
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
    float scale=(.069+.081*incidence)*(1.-.67*smoothstep(35.,315.,d))
             *(1.-.812*foot)*(.716+.284*day);
    if(quality>1.5)scale*=(1.+(1.-smoothstep(14.,65.,d))*(.186+.836*foot));
    vec4 flatView=mirrorProjection*vec4(point.x,0.,point.z,1.);
    vec4 q=flatView+mirrorProjection*vec4((R-straight)*d*scale,0.);
    vec2 base=flatView.xy/max(.001,flatView.w);
    vec2 shift=q.xy/max(.001,q.w)-base;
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
    return mix(fallback,bounced,withMirror*step(.01,flatView.w));
  }

  void main(){
    vec3 toEye=cameraPosition-point;
    float d=max(length(toEye),.001);
    vec3 V=toEye/d;
    float inc=one(V.y);
    vec2 p=point.xz;
    // Four wind seas with different headings, phase speeds and wave lengths.
    // A larger, slow-changing field advects all the shorter waves.
    vec2 tide=p*axis;
    vec4 current=roughnessAt(tide*.0067-vec2(.0011,.0039)*t);
    vec4 weatherMap=roughnessAt(p*.00275+vec2(-.0011,.00071)*t);
    vec2 q=tide+.245*current.xy+.94*swell.xy+.48*weatherMap.xy;
    vec4 a=roughnessAt(q/29.-vec2(.009,.052)*t);
    vec4 b=roughnessAt(q*crossSea/18.+vec2(-.023,.078)*t);
    vec2 wake=q+.068*(a.xy+b.xy);
    vec4 c=roughnessAt(wake*crossBack/8.6-vec2(.021,.102)*t);
    vec4 f=roughnessAt(wake/3.86+vec2(.049,.141)*t);
    vec4 g=roughnessAt((wake+.027*f.xy)*crossSea/1.7+vec2(.076,-.133)*t);
    float weather=.817+.615*wind;
    vec2 longWave=(a.xy*.049+crossSea*b.xy*.036+current.xy*.019)*weather;
    vec2 shortWave=(crossBack*c.xy*.031+f.xy*.022+g.xy*.014)*weather;
    vec2 grad=axis*(longWave+shortWave)+swell.xy;
    float footprint=length(fwidth(p));
    float closeWater=1.-smoothstep(.025,.194,footprint);
    vec4 capillary=vec4(0.);
    if(quality>1.5){
      // Ripples disperse downwind and break the edges of reflected objects.
      vec2 r=wake+.031*f.xy+.008*g.xy;
      capillary=roughnessAt(r*crossBack/.82-vec2(.114,.347)*t);
      grad+=axis*crossBack*capillary.xy*(.0106*weather*closeWater);
      if(quality>2.5){
        vec4 bead=roughnessAt((r+.012*capillary.xy)*crossSea/.417+vec2(.207,.46)*t);
        grad+=axis*crossSea*bead.xy*(.00693*wind*(1.-smoothstep(.011,.065,footprint)));
        capillary.z+=bead.z*.39;
      }
    }
    vec4 ship=vec4(0.);
    if(fleetCount>0){
      ship=ships(p,vec4(f.z,g.w,c.x,a.w),footprint);
      grad+=ship.xy;
    }
    vec2 uv=p/chartSpan+.5;
    float surf=0.;
    if(quality>1.5){
      vec2 bed=texture2D(chart,uv).rb;
      float range=length(p-cameraPosition.xz);
      if(range<42.&&(bed.y>.001||bed.x>.453)){
        surf=breaker(p,bed,range);
        // Differentiate in metres. A fixed physical footprint avoids
        // amplifying the quantization of the 8-bit depth chart at 4K.
        vec2 e=vec2(.152,0.), o=e/chartSpan;
        vec2 fwd=vec2(breaker(p+e,texture2D(chart,uv+o).rb,range),
                      breaker(p+e.yx,texture2D(chart,uv+o.yx).rb,range));
        vec2 rev=vec2(breaker(p-e,texture2D(chart,uv-o).rb,range),
                      breaker(p-e.yx,texture2D(chart,uv-o.yx).rb,range));
        grad+=clamp((fwd-rev)/.304,vec2(-.165),vec2(.165));
      }
    }
    vec3 N=normalize(vec3(-grad.x,1.,-grad.y));
    vec3 R=reflect(-V,N);
    float facing=one(dot(N,V));

    // Bathymetry in metres. Read both the surface chart (foam, shadows)
    // and the sand intersection after refraction.
    vec2 margin=min(uv,1.-uv);
    float inMap=smoothstep(.0,.032,min(margin.x,margin.y));
    vec3 mark=texture2D(chart,uv+(1.03*grad+.037*current.xy)/chartSpan).rgb*inMap;
    float h=20.-40.*mark.r;
    float occlusionRange=1.-smoothstep(270.,710.,d);
    float shade=nauticalShade(p,grad,one(mark.g))*occlusionRange, pier=one(mark.b)*occlusionRange;
    float shore=max(-.38,h+point.y*.72);
    vec3 ray=refract(-V,normalize(mix(vec3(0.,1.,0.),N,.536)),.752);
    vec2 sand=p+max(.0,h)*ray.xz/max(.4,-ray.y);
    float hp=20.-40.*texture2D(chart,sand/chartSpan+.5).r*inMap;
    float D=clamp(mix(h,hp,.78),0.,20.);
    if(quality>1.5){
      // Refine the refracted view ray along the local seabed slope.
      sand+=ray.xz*clamp(D-h,-2.,2.)/max(.4,-ray.y);
      if(quality>2.5){
        float depth=20.-40.*texture2D(chart,sand/chartSpan+.5).r*inMap;
        D=clamp(mix(D,depth,.42),0.,20.);
      }
    }
    float turbidity=1.-smoothstep(4.,17.,D);
    float field=1.-smoothstep(55.,190.,d);
    vec4 reef=roughnessAt(sand*.019);
    vec4 shoals=roughnessAt(sand*.053+.15*reef.xy);
    vec4 micro=concentration(sand*.024);
    float sandbar=(.54*reef.w+.23*shoals.w+.19*micro.w+.15*reef.z);
    float benthos=one(.78*sandbar+.26*reef.x+.15*shoals.y);
    float waterLength=max(0.,D*(1.16-.19*inc)+.741*reef.w+.64*weatherMap.w);
    float shelf=exp(-waterLength*.116);
    vec3 deep=vec3(.0009,.046,.275);
    vec3 blue=vec3(.016,.205,.481);
    vec3 cyan=vec3(.034,.571,.584);
    vec3 sandLight=vec3(.191,.811,.667);
    vec3 body=mix(deep,blue,smoothstep(.096,.51,shelf));
    body=mix(body,cyan,smoothstep(.338,.83,shelf));
    body=mix(body,sandLight,smoothstep(.708,1.,shelf));
    vec3 kelp=vec3(.391,.635,.684);
    body*=mix(vec3(1.),kelp,benthos*turbidity);
    body*=1.+.073*sandbar*turbidity+.025*micro.w*turbidity;
    body*=mix(vec3(.224,.128,.386),vec3(1.),day);
    body*=mix(vec3(1.),vec3(1.46,.556,.803),gold*.83);
    // Shallow caustics generated from two independent wave Hessians.
    if(D<15. && d<204. && quality>.2){
      vec2 at=sand*axis+.13*grad+.11*current.xy;
      if(quality>1.5){
        // Trace the sunlight back from the submerged point to its moving
        // entry skin. A low sun shifts the bright lattice across the sand.
        vec3 beam=refract(-sun,vec3(0.,1.,0.),.752);
        at-=(beam.xz*axis)*(D/max(.48,-beam.y));
      }
      vec4 u=concentration(at/22.-vec2(.0042,.044)*t);
      vec4 v=concentration(at*crossBack/13.2+vec2(.028,.042)*t);
      vec3 curvature=.756*u.xyz+.534*v.xyz;
      if(quality>1.5){
        // Rotate the secondary Hessian into the primary basis before adding.
        vec3 c0=v.xyz;
        v.xyz=vec3(.765*c0.x+.235*c0.y+.848*c0.z,
                   .235*c0.x+.765*c0.y-.848*c0.z,
                   .424*(c0.y-c0.x)+.53*c0.z);
        curvature=.756*u.xyz+.534*v.xyz;
      }
      float f0=focus(curvature,.948,.132);
      float f1=focus(v.xyz*.86+u.xyz*.565,1.34,.048);
      float net=pow2(f0)*.885+pow2(f1)*.63+.12*(f0+f1);
      if(quality>1.5){
        // A finer set of folds is brightest in the sunlit shallows.
        vec4 ripple=concentration((at+.072*u.xy)/6.7-vec2(.033,.097)*t);
        float f2=focus(.637*curvature+.568*ripple.xyz,1.12,.151);
        float clear=1.-smoothstep(1.8,8.3,D);
        net=net*.87+clear*closeWater*(.46*pow2(f2)+.14*f2);
        if(quality>2.5){
          float prism=focus(curvature,1.001,.086)-focus(curvature,.891,.086);
          body+=vec3(-.054,.011,.064)*prism*clear*day*field;
          float sandRipple=2.15*reef.w+.37*shoals.z+dot(sand,vec2(4.28,12.54));
          body*=1.+.031*sin(sandRipple)*clear*closeWater;
        }
      }
      body+=vec3(.337,.583,.538)*net*(1.-smoothstep(2.,14.8,D))*field
             *(.14+.86*day)*(.36+.64*inc)*(.81+.21*reef.w);
    }
    float cloudshade=smoothstep(-1.08,1.06,.77*current.w+.22*reef.w+.84*weatherMap.w);
    body*=.731+.361*cloudshade;
    body*=mix(vec3(1.),vec3(.116,.258,.478),shade);
    body*=1.-.731*pier;
    body*=mix(.72,1.04,smoothstep(.009,.31,inc));

    float viewFrost=pow(1.-facing,4.);
    float crest=dot(grad,normalize(sun.xz+vec2(.001)));
    float roll=.034*a.z+.024*b.z+.017*c.z+.154*swell.z;
    body*=clamp(1.+1.625*crest+roll,.47,1.59);
    vec3 sky=reflected(V,d,R,inc,pier);
    // Preserve the structure of silhouettes at shallow viewing angles.
    float fresnel=.032+.63*viewFrost+.093*(1.-inc);
    float blueHour=1.-day;
    float ySky=dot(sky,vec3(.21,.715,.075));
    float cover=1.-smoothstep(.031,.379,ySky);
    float warmLight=smoothstep(.048,.312,sky.r-max(sky.g*.91,sky.b))*(1.-.786*gold);
    float localObject=(1.-smoothstep(66.,208.,d))*(1.-.51*inc);
    float under=cover*localObject*(.49+.51*day);
    vec3 filmTint=mix(vec3(.446,.708,.94),vec3(1.,.872,.973),max(gold*.97,blueHour*.83));
    filmTint=mix(filmTint,vec3(1.08,.973,.968),warmLight);
    float transmission=fresnel*(.78+.115*blueHour)*(1.-.47*shade);
    transmission=mix(transmission,.57+.19*blueHour,warmLight*localObject);
    transmission=mix(transmission,.62,under);
    vec3 sea=mix(body*(1.-.35*under),sky*filmTint,transmission);
    sea+=vec3(.008,.015,.034)*day*(1.-facing)*(1.-under);
    float foldLight=dot(grad,normalize(V.xz+vec2(.0001)))+.022*roll;
    float facet=smoothstep(.025,.19,foldLight);
    sea+=vec3(.072,.146,.208)*day*facet*(1.-.85*shade)*(1.-under);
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
    float smallSun=flash*sparkleEnergy*(4.5+6.*path);
    float scatter=path*(.051+.23*smoothstep(.086,.19,-crest))*(.54+gold);
    sea+=fire*(raySun+smallSun+scatter)*visibility;
    sea+=vec3(.418,.861,.93)*flash*(.078+.314*day)*(1.-.85*shade);

    // Receding threads, swash, and breaking foam around each pier.
    float bank=1.-smoothstep(.28,1.38,shore);
    if((bank+pier+ship.z+ship.w)>.002 && d<627.){
      float amp=.58+.73*wind;
      float fold=.094*a.z+.068*b.z+.075*c.w;
      float drift=t*1.83+current.x*1.24+a.w+fold*1.7;
      float front=shore+.09*sin(drift)+fold*.86;
      float edge=1.-smoothstep(.045,.23,front+.044*f.w);
      float strand=pow2(one(1.-abs(front-.372-.138*sin(drift*.86))/.106));
      float rollIn=smoothstep(.46,.92,cos(7.7*front+drift))*(1.-smoothstep(.33,1.19,shore));
      float wrap=pier+.077*c.z+.04*f.w+.12*sin(t*1.71+3.*pier+current.x);
      float spin=sin(14.*wrap+t*3.36+1.12*c.z+.46*f.w);
      float roller=smoothstep(.756,1.,spin)*smoothstep(.06,.79,pier);
      float backwash=smoothstep(.63,1.,wrap)*.927+roller*.71;
      float lace=smoothstep(.165,.85,.24+.19*a.z+.15*c.z+.45*f.w+.29*b.w+.314*g.z);
      float froth=smoothstep(-.27,.23,f.y-.242*g.z+.45*g.w);
      float wash=edge+.84*strand+.76*rollIn*amp*(.384+.876*lace);
      float foam=one(bank*wash+backwash*(.34+.72*lace+.13*froth));
      float bubblesInAir=0., reticulation=0.;
      if(quality>1.5 && d<170.){
        // A pair of deforming bubble scales rides on the local current.
        // Their smooth edge distances persist into the smallest mip levels.
        vec2 flux=p+.071*b.xy+.034*c.xy+.029*f.xy+vec2(.016,-.037)*t;
        vec4 cell=texture2D(bubbles,flux*crossBack/4.48);
        vec4 bead=texture2D(bubbles,(flux+.016*g.xy)*axis/1.73+vec2(-.021,.049)*t);
        float edgelet=.72*cell.r+.30*cell.g+.26*cell.a+.416*bead.r;
        float clearWater=.58*closeWater+.42*(1.-smoothstep(55.,170.,d));
        float speck=smoothstep(.28,.86,bead.g+cell.a+.36*bead.b);
        reticulation=clearWater*(edgelet-.472);
        bubblesInAir=clearWater*speck;
        float runout=one(bank*(.46*strand+.29*rollIn+.24*edge)+pier*.52);
        float spray=smoothstep(.008,.031,surf+.006*g.z)*(.57+.43*lace);
        float lip=pow2(one(1.-abs(wrap-.436+.04*g.z)/.117))*smoothstep(.088,.35,pier);
        float curl=(.64*spray+.34*lip)*(.41+.46*lace+.44*froth);
        foam=one((foam+curl)*(1.+reticulation)+runout*(.39*bubblesInAir+.092*froth));
      }
      sea*=1.-.31*pow2(pier);
      vec3 foamTint=mix(vec3(.125,.279,.413),vec3(.78,.977,1.01),day);
      foamTint=mix(foamTint,vec3(.906,.637,.44),gold*.65);
      foamTint*=1.-.47*shade;
      float boatFoam=ship.z*(.71+.25*lace+reticulation+.36*bubblesInAir);
      sea=mix(sea,foamTint*vec3(.382,.868,.93),one(ship.w)*.249);
      sea=mix(sea,foamTint,one(foam*(.6+.17*lace+.23*froth)+boatFoam));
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
        float visible=flare*amplitude*smoothstep(-.032,.139,sun.y);
        if(visible<.003){
          gl_Position=vec4(-4.,-4.,2.,1.);gl_PointSize=1.;pulse=vec2(0.);return;
        }
        swellAt(r);
        point.y+=.041;
        vec2 coord=point.xz/chartSpan+.5;
        vec3 mask=texture2D(chart,coord).rgb*step(max(abs(coord.x-.5),abs(coord.y-.5)),.5);
        vec3 dir=normalize(point-cameraPosition);
        float light=pow(max(dot(dir.xz,normalize(sun.xz+vec2(.001))),0.),6.);
        float clear=(1.-smoothstep(.481,.505,mask.r))*(1.-.94*mask.g)*(1.-mask.b);
        float crest=smoothstep(-.078,.091,swell.z);
        float elevation=.15+.85*smoothstep(.018,.148,-dir.y);
        float gain=(.16+1.97*heart*heart)*visible*clear*(.24+.76*crest)*elevation;
        pulse=vec2(gain*(.831+1.418*light)*day,grain);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        gl_Position.z-=.004;
        gl_PointSize=resolution*(.71+.29*flare)*(.535+.282*elevation+.224*smoothstep(88.,125.,114.-r))
                      *(14.+47.*pow(heart,3.52))*(1.+.186*light);
      }
    `,
    fragmentShader:/*glsl*/ `
      varying vec2 pulse;
      uniform float gold;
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
        gl_FragColor=vec4(mix(vec3(.95,1.,1.),vec3(1.,.733,.318),gold)*h,1.);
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

export function createSea({renderer,scene,bathymetry,span}) {
  const [slopes,lens]=waveOptics(), bubbles=cellularFoam();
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
  mesh.frustumCulled=false;
  const sparks=glints(u);mesh.add(sparks);
  let cast=null;
  mesh.onBeforeRender=()=>{
    if(cast?.map?.texture){u.rigDepth.value=cast.map.texture;u.daylightProjection.value.copy(cast.matrix);u.rigStrength.value=u.quality.value>0?1:0}
    else u.rigStrength.value=0;
  };
  return {
    mesh, update(state){
      cast=state.cascade;
      u.t.value=state.time;
      u.resolution.value=Math.max(.64,(renderer.domElement.height||810)/810);
      u.day.value=state.daylight??1;u.quality.value=state.quality??2;
      sparks.visible=u.day.value>.25&&u.quality.value!==0;
      if(u.quality.value===3&&!ultra)ultra=oceanGeometry(384);
      mesh.geometry=u.quality.value===3?ultra:state.cpu?small:state.fast?coarse:regular;
      updateFleet(state);
      const aniso=Math.min(maxAniso,[1,2,4,16][u.quality.value]||1);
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
