// Light transport in the lagoon. Coordinates and attenuation lengths are in metres.
import * as T from 'three';
import {V, tau, rng, sat} from './core.js';

// A periodic field of capillary waves. Scatter refracted light into the same tile,
// accumulating energy in the folds where the map from surface to reef inverts.
function refractionTile() {
  const n = 256, bits = n - 1, random = rng(1082);
  const pixels = new Uint8Array(n*n*4);
  const nx = new Float32Array(n*n), ny = new Float32Array(n*n);
  const h = new Float32Array(n*n), light = new Float32Array(n*n);
  const lut = Array.from({length:n}, (_,i)=>Math.sin(tau*i/n));
  for (let k=0;k<38;k++) {
    const a = k*2.39996323, f = 2 + 13*random();
    const x = Math.round(f*Math.cos(a)), y = Math.round(f*Math.sin(a));
    const gain = .05 + .027*random(), phase = random()*n | 0;
    for(let j=0,p=0;j<n;j++) for(let i=0;i<n;i++,p++) {
      const b = x*i + y*j + phase, s = gain*lut[b&bits];
      nx[p] += s*x/f; ny[p] += s*y/f; h[p] += gain*lut[(b+64)&bits]*5/f;
    }
  }
  for(let j=0,p=0;j<n;j++) for(let i=0;i<n;i++,p++) {
    pixels[p*4] = 255*sat(.5+1.35*nx[p]); pixels[p*4+1] = 255*sat(.5+1.35*ny[p]);
    pixels[p*4+3] = 255*sat(.5+1.34*h[p]);
    const r = j*n + ((i+1)&bits), b = ((j+1)&bits)*n+i, d = ((j+1)&bits)*n+((i+1)&bits);
    for(let v=0;v<3;v++) for(let u=0;u<3;u++) {
      const a = u/3, c = v/3, m = (1-a)*(1-c), e = a*(1-c), g = (1-a)*c, l = a*c;
      const X = i+a-24*(m*nx[p]+e*nx[r]+g*nx[b]+l*nx[d]);
      const Y = j+c-24*(m*ny[p]+e*ny[r]+g*ny[b]+l*ny[d]);
      const I = Math.floor(X), J = Math.floor(Y), U = X-I, W = Y-J;
      light[(J&bits)*n+(I&bits)] += (1-U)*(1-W);
      light[((J+1)&bits)*n+(I&bits)] += (1-U)*W;
      light[(J&bits)*n+((I+1)&bits)] += U*(1-W);
      light[((J+1)&bits)*n+((I+1)&bits)] += U*W;
    }
  }
  for(let p=0;p<light.length;p++) pixels[p*4+2] = 255*Math.sqrt(sat(light[p]/60));
  const map = new T.DataTexture(pixels,n,n,T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// A patch writer shared by the body, fins, mantle and polyp geometry.
// Each vertex carries four local coordinates for the animal's own pigment shader.
export class Shell {
  constructor() { this.p=[]; this.c=[]; this.i=[]; }
  patch(n,m,sample,wrap=true) {
    const off = this.p.length/3, cols = wrap?m:m+1;
    for(let i=0;i<=n;i++) for(let j=0;j<cols;j++) {
      const q = sample(i/n,j/m,i,j);
      this.p.push(q[0],q[1],q[2]); this.c.push(q[3]||0,q[4]||0,q[5]||0,q[6]||0);
      if(i===n || j===m) continue;
      const a = off+i*cols+j, b = off+i*cols+(j+1)%cols;
      this.i.push(a,a+cols,b,b,a+cols,b+cols);
    }
    return this;
  }
  sphere(x,y,z,rx,ry,rz,ink,n=8,m=12){
    return this.patch(n,m,(u,v)=>{
      const a = Math.PI*(u-.5), b = tau*v, w = Math.cos(a);
      return [x+rx*Math.sin(a),y+ry*w*Math.sin(b),z+rz*w*Math.cos(b),...ink];
    });
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('pigment',new T.Float32BufferAttribute(this.c,4));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}

export function repeatGeometry(base,instances,arrays) {
  const g = new T.InstancedBufferGeometry();
  g.index = base.index;
  for (const [name,attr] of Object.entries(base.attributes)) g.setAttribute(name,attr);
  for(const [name,data] of Object.entries(arrays)) {
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),data.length/instances));
  }
  g.instanceCount = instances;
  return g;
}

export const params = /* glsl */`
uniform float clockSea, amber, moon, song, songAge, qualitySea;
uniform vec3 sunSea, callPoint, callRight, callUp, callForward;
uniform float callScale;
uniform sampler2D folds;
uniform mat4 bodyView;
const float pie = 3.14159265359;
const float turn = 6.28318530718;
float sat1(float f) { return clamp(f,0.,1.); }
float sq(float a) { return a*a; }
vec3 glintColor() {
  return mix(mix(vec3(.78,1.05,1.),vec3(1.48,.795,.405),amber),vec3(.17,.37,1.),moon);
}
`;
export const optics = /* glsl */`
${params}
float field(vec2 p) { return texture2D(folds,p).a; }
vec2 projectSun(vec3 p) { return p.xz-p.y*sunSea.xz/sunSea.y; }
float lightLace(vec3 p) {
  vec2 st = projectSun(p);
  vec2 drift = clockSea*vec2(.012,.017);
  vec2 off = texture2D(folds,st*.042+drift*.31).rg-.5;
  vec2 a = st*.119+off*.036+.016*sin(st.yx*.591+off*.83);
  float x = texture2D(folds,a+drift).b;
  float y = texture2D(folds,a.yx*1.282-drift*.87).b;
  float b = x*x + y*y;
  return max(b-.235,0.)*(1.15 + smoothstep(.44,.8,b)*.54);
}
// Water gradually loses the red end of the spectrum with depth and distance.
vec3 blue(vec3 d) {
  float high = smoothstep(-.52,.57,d.y);
  float incidence = sat1(dot(d,sunSea));
  vec3 lower = mix(vec3(.009,.042,.171),vec3(.018,.055,.186),amber);
  vec3 upper = mix(vec3(.009,.557,.818),vec3(.135,.350,.550),amber);
  vec3 water = mix(lower,upper,high*high);
  water += vec3(.002,.057,.135)*high;
  water += glintColor()*pow(incidence,4.)*mix(vec3(.123,.254,.305),vec3(.45,.32,.17),amber);
  water = mix(water,vec3(.006,.012,.059)+vec3(.012,.067,.21)*high*high
                +vec3(.012,.085,.18)*pow(incidence,6.),moon);
  return water*mix(1.,.48,smoothstep(4.,24.,-cameraPosition.y));
}
vec3 medium(vec3 p,vec3 lit) {
  vec3 ray = p-cameraPosition;
  float dist = max(.0001,length(ray));
  vec3 tr = exp(-dist*(vec3(.054,.028,.024)+.00062*dist));
  return mix(blue(ray/dist),lit,tr);
}
vec3 reefLight(float above,float caustic) {
  return mix(vec3(.27,.51,.68),vec3(.79,1.,1.),above)
       * (mix(vec3(1.),vec3(1.08,.72,.72),amber)*(1.-moon*.83)
       + glintColor()*caustic*(1.-moon*.73));
}
float shadowOfWhale(vec3 p) {
  vec3 a = (bodyView*vec4(p,1.)).xyz;
  vec3 ray = (bodyView*vec4(sunSea,0.)).xyz;
  vec3 q = a - ray*(a.y/max(.05,ray.y));
  float r = sq((q.x-1.5)*.165) + sq(q.z*.55);
  float wing = sq((q.x-2.2+abs(q.z)*.52)*.89) + sq(q.z*.198);
  return 1.-.71*smoothstep(.32,2.7,-a.y)*(1.-smoothstep(.35,1.48,min(r,wing)));
}
`;

export function makeTide(scene) {
  const uniforms = {
    clockSea:{value:0}, qualitySea:{value:2}, amber:{value:0}, moon:{value:0},
    song:{value:0}, songAge:{value:60},
    callPoint:{value:V()}, callRight:{value:V(1,0,0)},callUp:{value:V(0,1,0)},
    callForward:{value:V(0,0,1)},callScale:{value:1},
    sunSea:{value:V(.39,.76,.57).normalize()}, folds:{value:refractionTile()},
    bodyView:{value:new T.Matrix4()}
  };
  function draw(geometry,vert,frag,options={}) {
    const material = new T.ShaderMaterial({
      uniforms, vertexShader:params+vert, fragmentShader:optics+frag, side:T.DoubleSide, ...options
    });
    const object = new T.Mesh(geometry,material);
    scene.add(object); object.frustumCulled=false;
    return object;
  }

  // Look through the real direction of the viewing ray to the refracting boundary.
  // Ripples bend Snell's window, with total internal reflection around its rim.
  const skin = draw(new T.PlaneGeometry(2,2),/* glsl */`
    varying vec3 line;
    void main() {
      line = vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,/* glsl */`
    varying vec3 line;
    void main() {
      vec3 d = normalize(line);
      float dist = -cameraPosition.y/max(.003,d.y);
      vec3 c = blue(d);
      if(d.y>.013 && dist<159.) {
        vec2 p = cameraPosition.xz + d.xz*dist;
        vec2 flow = clockSea*vec2(.016,.008);
        vec4 swell = texture2D(folds,p*.069+flow);
        vec4 ripples = texture2D(folds,p.yx*.152-flow*1.3+swell.rg*.054);
        vec4 cap = texture2D(folds,p*.353+flow*1.67+ripples.rg*.049);
        vec2 slope = (swell.rg-.5)*.448 + (ripples.gr-.5)*.321 + (cap.rg-.5)*.163;
        vec3 n = normalize(vec3(slope.x,1.,slope.y));
        float s = sat1(dot(d,n));
        float window = smoothstep(.616,.678,s);
        vec3 l = normalize(sunSea+.86*vec3(slope.x,0.,slope.y));
        float distSun = max(.0,dot(d,l));
        float rims = smoothstep(.29,.64,s);
        float silver = smoothstep(.485,.667,s);
        float spec = pow(distSun,58.);
        vec3 mirror = mix(vec3(.008,.082,.217),vec3(.033,.495,.664),rims);
        mirror += (rims*.22+silver*.39+spec*1.55)*glintColor();
        mirror += glintColor()*.61*smoothstep(.53,.96,ripples.b+cap.b*.39)*rims;
        vec3 sky = mix(vec3(.124,.662,.978),vec3(.95,.385,.239),amber);
        float cloud = smoothstep(.365,.83,field((d.xz+slope*.45)*.175-.036*flow));
        sky += cloud*glintColor()*.47;
        vec3 surface = mix(mirror,sky,window);
        surface = mix(surface,surface*vec3(.132,.155,.265),moon);
        surface += (pow(distSun,5.)*.142+spec*1.03+pow(distSun,614.)*6.)*glintColor();
        float visible = exp(-.045*dist)*smoothstep(.011,.207,d.y);
        c = mix(c,surface,visible);
      }
      gl_FragColor=vec4(c,1.);
    }`,{depthWrite:false,side:T.FrontSide});
  skin.name = 'Snell window'; skin.renderOrder=15;

  // Finite shafts, suspended in world space. Cross-sections face the line of sight.
  const random = rng(17931), sites=[], tuning=[];
  function shaft(x,z,w,lum,depth=22) {
    sites.push(x,z,w,lum);
    tuning.push(random()*tau,depth,.013+.039*random(),random());
  }
  for(const [x,z,w,l] of [[-3,14,1.6,1.28],[6,17,2,1.2],[9,11,.9,.9],[4,7.6,.72,.39],[-5,8,.92,.44]]) {
    shaft(x,z,w,l); shaft(x+.46*w,z+.3,.28*w,.77*l); shaft(x-.78*w,z,.13*w,.94*l);
  }
  for(let i=0;i<73;i++) {
    const r=9+Math.sqrt(random())*57, a=random()*tau;
    const x=r*Math.cos(a), z=r*Math.sin(a), w=.4+2.1*random(), l=.39+.8*random();
    shaft(x,z,w,l); shaft(x-w*.7,z+.4,w*.21,l*.81); shaft(x+w*.69,z-.22,w*.12,l*.51);
  }
  const shaftGeometry = repeatGeometry(new T.PlaneGeometry(2,1,1,2),sites.length/4,{site:sites,tune:tuning});
  const shafts = draw(shaftGeometry,/* glsl */`
    attribute vec4 site,tune;
    varying vec4 hint;
    varying vec3 waterPoint;
    void main(){
      float v = position.y+.5;
      vec3 origin = vec3(site.x,0.,site.y);
      origin.xz += vec2(sin(clockSea*.37+tune.x),cos(clockSea*.293+tune.x))*tune.w*.47;
      vec3 core = origin-sunSea*(v*tune.y/sunSea.y);
      vec3 toward = normalize(cameraPosition-core);
      vec3 sideVector = normalize(cross(toward,sunSea)+vec3(.00001));
      float width = site.z + v*tune.y*tune.z;
      waterPoint = core + sideVector*position.x*width;
      float alignment = dot(toward,sunSea);
      hint = vec4(position.x,v,site.w*(.81+.19*sin(clockSea*.88+tune.x)),tune.x);
      hint.z *= smoothstep(.023,.36,1.-alignment*alignment);
      gl_Position=projectionMatrix*viewMatrix*vec4(waterPoint,1.);
    }`,/* glsl */`
    varying vec4 hint;
    varying vec3 waterPoint;
    void main(){
      float r=hint.x, t=hint.y, dist=length(waterPoint-cameraPosition);
      float c = exp(-6.*r*r)*(.64+.25*cos(14.*r+hint.w)+.11*sin(29.*r+hint.w));
      c *= smoothstep(.001,.087,t)*(1.-smoothstep(.37,1.,t))*exp(-3.7*t);
      c *= smoothstep(.61,4.4,dist)*exp(-.038*dist)*hint.z;
      gl_FragColor=vec4(c*mix(vec3(.125,.42,.52),vec3(.51,.37,.189),amber)
               *mix(vec3(1.),vec3(.086,.21,.53),moon),1.);
    }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide});
  shafts.name = 'Curtains of sunlight'; shafts.renderOrder=12;
  const N=sites.length/4;
  function updateWater(q) {
    shaftGeometry.instanceCount = [78,135,N,N][q]||N;
  }
  return {uniforms,draw,updateWater};
}
