// The swimmer crosses a pale sand channel between several raised patch reefs.
// Positions, collision height and shading all use the same bank functions.
import * as T from 'three';
import {V,mix,ramp,sat,noise,fbm,rng,tau} from './core.js';
import {Shell,repeatGeometry} from './pelagicWater.js';

const banks = [
 // x, z, horizontal radii, relief
 [11.7,13.7,10.1,9,8.97],[-11.1,14.6,9.2,10.6,8.26],
 [17.6,20.5,8.3,10.5,10.63],[-18.6,17.1,11.4,14.3,9.08],
 [5.2,22.6,6.4,7.5,4.57],[-7.6,24.8,10.7,12.7,4.41],
 [2.3,-14.7,11.2,9.1,5.98],[-9.8,-14.5,7.6,10.2,7.44],
 [-17.4,-8.3,9.1,8.2,6.6],[15.2,-7.6,10.2,9.4,7.16],
 [-19.7,3.7,12.4,8.2,7.65],[26.8,6.9,14.7,11.2,11.36],
 [-27.5,-16.2,10.3,15.5,13.04],[-25.4,22,12.2,10.7,12.71],
 [17.3,-21.6,14.3,9.4,10.89],[3.8,-28.4,9.4,9.8,8.41],
 [25.6,28.5,11.2,16.7,11.98],[31.7,-13.1,12.4,10.7,12.38],
 [-8.5,-33.6,13.6,13.2,11.17],[-35.5,.4,15.6,11.1,9.65],
 [-12.4,34.2,9.7,10.2,6.79],[10.3,37.5,11.3,11.7,8.39],
 [-1.9,1.8,7.29,8.17,2.17],[8.4,3.24,4.97,5.9,3.81],
 [-7.1,-6.2,6.19,8.04,3.01],[-9.2,6.7,6.1,5.1,3.89]
];
function reefBed(x,z) {
  const r=Math.hypot(x,z);
  const a=x+1.61*(noise(x*.22,z*.22)-.5), b=z+1.59*(noise(z*.262,x*.262)-.5);
  let shelf=0;
  for(let i=0;i<banks.length;i++){
    const m=banks[i], dx=(a-m[0])/m[2], dz=(b-m[1])/m[3], k=dx*dx+dz*dz;
    if(k>1)continue;
    const p=m[4]*(.65*(1-k)**1.55+.35*ramp(.81,.087,k));
    shelf = Math.max(shelf,p)+.064*Math.min(shelf,p);
  }
  const texture=fbm(x*.265,z*.265);
  const beach=.74*Math.sin(x*.341+z*.096)+.43*Math.sin(z*.51+.8*noise(x*.58,z*.58));
  let height=-20.32+beach*.68+shelf+(.58+2.13*ramp(.36,4,shelf))*(texture-.5);
  height-=2.21*ramp(14.3,19.6,r)*ramp(24.7,20.,r)*ramp(6.8,1.,Math.abs(z-2.01))*ramp(-12.,-18.,x);
  // Further ridges frame the lagoon beyond the playable radius.
  const crest = 7.3 + 11.6*fbm(a*.123,b*.123);
  height += ramp(38,52,r)*Math.max(0,crest-shelf);
  height += 3.42*ramp(56,79,r);
  return Math.min(-1.6,height);
}

const bedFrag=/* glsl */`
uniform sampler2D seabedShadow;
varying vec3 p,n;
void main() {
  vec3 normal = normalize(n);
  vec2 bed = p.xz;
  float rocks = texture2D(seabedShadow,bed/104.+.5).r;
  float crest = field(bed*.044);
  float fleck = field(bed*.219+.137*crest);
  float grain = field(bed*1.23+fleck*.03);
  float shelf = smoothstep(-18.8,-14.8,p.y+2.4*(crest-.5));
  float reef = smoothstep(.37,.92,.68*shelf+1.29*(1.-normal.y)+.38*fleck+.14*grain+.16*crest);
  float ripple = (bed.x*.51+bed.y*.86)*17.2+crest*4.84+fleck*1.05;
  float sandWaves = sin(ripple)+.33*sin(2.*ripple+.7);
  float visibility = 1.-smoothstep(.75,2.98,fwidth(ripple));
  float shimmer = (1.-reef)*visibility;
  normal.xz+=.125*vec2(.44,.89)*sin(ripple+1.57)*shimmer;
  vec3 sand = mix(vec3(.48,.52,.418),vec3(.927,.891,.665),.58*crest+.42*fleck);
  float closeUp=1.-smoothstep(1.8,8.,length(cameraPosition-p));
  vec2 crag=vec2(bed.x+.48*p.y,bed.y-.77*p.y);
  float gravel=field(crag*3.81+.022*grain)*.61+field(crag*8.53)*.39;
  sand *= .798+.184*grain+.114*sandWaves*shimmer+.167*gravel;
  vec3 bedrock = mix(vec3(.059,.119,.168),vec3(.213,.412,.351),.68*crest+.32*grain);
  bedrock *= .47+.61*fleck+.39*grain+.32*gravel;
  float erosion=smoothstep(.248,.77,field(crag*.752+grain*.038));
  bedrock=mix(bedrock,bedrock*vec3(1.365,1.108,.888),erosion);
  vec3 c = mix(sand,bedrock,reef);
  float AO=1.-rocks*.816;
  float incidence = clamp(dot(normal,sunSea),.0,1.);
  float caustic = lightLace(p);
  float shadow = shadowOfWhale(p);
  vec3 fill = vec3(.084,.213,.334)*(.71+.27*normal.y)*(1.-moon*.74);
  float height = smoothstep(-21.,-7.,p.y);
  vec3 key = mix(vec3(.245,.695,.697),vec3(.74,.893,.86),height);
  key *= mix(vec3(1.),vec3(1.24,.743,.612),amber)*(1.-.91*moon);
  key *= .764+caustic*1.37;
  c = c*AO*(fill + key*incidence*shadow);
  c*=1.+closeUp*(gravel-.41)*.31;
  c += vec3(.013,.046,.104)*moon*(.31+.69*caustic);
  gl_FragColor=vec4(medium(p,c),1.);
}`;

const gardenVertex=/* glsl */`
attribute vec4 site,tint,pigment;
attribute vec2 grade;
uniform sampler2D rootHeights;
varying vec3 vw,vn,space;
varying vec4 local;
varying vec2 wash;
void main() {
  local=pigment; space=position; wash=tint.zw;
  vec3 p=position, n=normal;
  float size=site.w;
  float theta=tint.x;
  mat2 spin=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
  if(pigment.x<.5) {
    vec2 s=sin(vec2(p.y*5.1+p.z,p.y*4.3-p.x)+tint.w*13.);
    p.xz+=.079*s;
    p.x*=.87+.31*tint.w;
  }
  if(pigment.x>4.5 && pigment.x<5.5) {
    float phase=clockSea*1.13+tint.w*7.58+pigment.w;
    p.xz+=pigment.y*pigment.y*vec2(.23*sin(.91*phase-pigment.y),.102*cos(phase-.34*pigment.y));
    n.y+=pigment.y*.14*sin(phase);
  }
  if(pigment.x>1.5 && pigment.x<3.5) {
    p.z+=.042*sin(clockSea*.72+tint.w*15.+p.x)*p.y*p.y;
  }
  p.y*=tint.y; n.y/=tint.y;
  p.xz=spin*p.xz; n.xz=spin*n.xz;
  float follow=.0;
  if(pigment.x<.5)follow=.42;
  else if(pigment.x>3.5 && pigment.x<4.5)follow=.694;
  else if(pigment.x>4.5 && pigment.x<5.5)follow=1.-.63*pigment.y;
  else if(pigment.x>5.5)follow=1.;
  p.y+=follow*dot(grade,p.xz);
  n.xz-=n.y*follow*grade;
  vw=site.xyz+p*size; vn=n;
  // Embed every individual blade and trumpet into the exact slope beneath it.
  if(pigment.x>3.5 && pigment.x<5.5 && pigment.y<.39 && max(abs(vw.x),abs(vw.z))<51.8){
    float bottom=-24.*texture2D(rootHeights,vw.xz*(511./(512.*104.))+.5).r;
    vw.y=mix(min(vw.y,bottom-.084),vw.y,smoothstep(0.,.39,pigment.y));
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(vw,1.);
}`;

const gardenFrag=/* glsl */`
varying vec3 vw,vn,space;
varying vec4 local;
varying vec2 wash;
vec3 polyp(float t) {
  vec3 color=vec3(1.,.151,.103);
  if(t<.19) color=vec3(.936,.484,.131);
  else if(t<.28) color=vec3(.201,.847,.773);
  else if(t<.426) color=vec3(.661,.268,.832);
  else if(t<.646) color=vec3(1.,.286,.462);
  else if(t<.781) color=vec3(.89,.122,.152);
  else if(t<.91) color=vec3(1.,.492,.32);
  else color=vec3(.422,.652,.965);
  return color;
}
float pores(vec2 surface,float s) {
  vec2 t=surface*s;
  float fade=1.-smoothstep(.158,.573,max(fwidth(t.x),fwidth(t.y)));
  t.x+=mod(floor(t.y),2.)*.5;
  float f=length(fract(t)-.5);
  return fade*(smoothstep(.14,.31,f)-smoothstep(.32,.493,f)-.32);
}
void main(){
  vec3 n=normalize(vn)*(gl_FrontFacing?1.:-1.);
  vec3 v = normalize(cameraPosition-vw);
  float kind=local.x,h=local.y,j=local.z,t=local.w;
  vec2 uv = vec2(space.x+.35*space.y,space.z+.79*space.y);
  float a = field(uv*.27+wash.x);
  float b = field(uv*.69+vec2(.017*a,wash.y));
  float g = field(uv*2.32+b*.071);
  float l = a*.46+b*.34+g*.2;
  float emission=0.,ao=.95;
  vec3 tint = polyp(wash.x);
  vec3 c = tint;
  if(kind<.5) {
    // Sponge-encrusted limestone. Coralline patches follow local high points.
    vec3 basalt = mix(vec3(.042,.076,.098),vec3(.39,.446,.413),.36*b+.64*l);
    vec3 mats = mix(vec3(.068,.253,.206),vec3(.421,.37,.102),wash.x);
    float seaweed = smoothstep(.33,.66,.21*n.y+.42*l+.28*b);
    c=mix(basalt,mats,seaweed);
    c=mix(c,tint*.51,smoothstep(.678,.802,l+n.y*.147));
    c*=.525+.48*a+.44*g+.13*b;
    ao=smoothstep(-.51,.76,h)*.86+.24;
    float strata=smoothstep(.31,.934,field(uv*vec2(.43,1.46)+.036*l));
    c*=.739+.36*strata+.21*field(uv*6.87+.022*a);
  } else if(kind<1.5) {
    // Fused plates with radiating calices and pale growth margins.
    float ridge=.5+.5*sin(j*turn*37.+2.*a);
    float spot=pores(space.xz+.022*vec2(a,b),34.);
    c=mix(tint*.421,tint*1.04,h);
    c=mix(c,vec3(1.,.941,.768),smoothstep(.794,1.04,h+.057*l));
    c*=.67+.23*l+.17*ridge+.44*spot+.23*g;
    emission=.07+.41*smoothstep(.85,1.,h);
    ao=.55+.45*t;
  } else if(kind<2.5) {
    c=mix(tint*.36,tint*1.14,h);
    c=mix(c,vec3(1.,.843,.598),smoothstep(.733,.995,h+b*.09));
    c*=.72+.31*b+.23*g;
    ao=.38+.62*h;
    emission=h*h*.49;
  } else if(kind<3.5) {
    c=mix(tint*.425,tint*.97,h);
    c=mix(c,vec3(1.,.771,.696),smoothstep(.782,.987,h+g*.069));
    c*=.97+.41*pores(uv+.04*vec2(a,b),38.);
    emission=.06+.61*pow(h,4.);
    ao=.56+.44*h;
  } else if(kind<4.5) {
    float lip=smoothstep(.897,.998,h);
    float detail=pores(vec2(j*.87,h)+.017*vec2(a,g),23.);
    c=mix(tint*.533,tint,h);
    c=mix(c,vec3(1.,.795,.462),lip);
    c*=.68+.31*l+.24*g+.49*detail;
    ao=t*(.45+.55*h);
    emission=.49*lip+.08;
  } else if(kind<5.5) {
    c=mix(vec3(.039,.164,.099),vec3(.431,.743,.273),wash.x);
    c=mix(c,vec3(.476,.89,.536),smoothstep(.62,1.,h)*.51);
    float vein=exp(-81.*j*j);
    float line=.5+.5*cos(14.6*j+sin(h*9.61+t));
    c*=.59+.27*b+.34*abs(j)+.38*vein+.117*line;
    ao=.24+.76*h;
    emission=.22*h;
  } else {
    c=mix(tint*.815,vec3(.955,.705,.398),smoothstep(.27,.92,abs(j)));
    c*=1.+.48*pores(uv+.013*vec2(a,b),32.);
    ao=.76+.22*h; emission=.21;
  }
  float sky=sat1(n.y*.5+.5);
  float direct=sat1(.15+.86*dot(n,sunSea));
  float rim = pow(1.-sat1(dot(n,v)),3.);
  float lace=lightLace(vw);
  float shade=shadowOfWhale(vw);
  vec3 fill=mix(vec3(.136,.231,.296),vec3(.452,.51,.579),sky)*(1.-.86*moon);
  vec3 key=mix(vec3(.735,.885,.816),vec3(1.046,.591,.372),amber)*(.57+1.24*lace);
  key*=direct*(1.-.9*moon)*shade;
  vec3 lit=c*ao*(fill+key);
  lit+=rim*vec3(.038,.101,.123)*sky*ao;
  lit+=glintColor()*pow(sat1(dot(normalize(v+sunSea),n)),44.)*.145*lace*ao;
  lit+=c*vec3(.87,1.49,2.37)*emission*(.13+1.16*moon+.86*song)
        *(.71+.25*sin(clockSea*1.53+vw.x+vw.z));
  gl_FragColor=vec4(medium(vw,lit),1.);
}`;

// The same branching axes and growth pattern are used for both tessellations.
function pillar(type,near) {
  const shell=new Shell(), random=rng(801+type);
  const patch=(m,n,fn,wrap)=>shell.patch(m,n,fn,wrap);
  const {sin,cos}=Math;
  if(type===0){
    patch(near?13:5,near?23:9,(u,v)=>{
      const a=tau*v, b=Math.PI*(u-.5);
      const l=cos(b)*(.97+.103*cos(4*a+.9*b)+.094*sin(7*a-.63*b)+.049*cos(11*a+.84*b));
      const x=l*cos(a), z=l*sin(a);
      const y=.61*sin(b)+cos(b)*(.085*sin(a*3)+.086*cos(7*a+4*b));
      return [x+.21*y,y,z*.789,0,y,u,v];
    });
  } else if(type===1){
    const bowls=[[0,.24,0,1],[.428,.555,.137,.687],[-.283,.753,-.196,.521]];
    for (const [x,y,z,r] of bowls) {
      const count=near?64:14;
      // From a narrow basal stalk, out across the lower wall, then inward to the cupped centre.
      const bands=near?[[0,-.51,.21],[.174,-.22,.411],[.628,-.084,.67],[.927,-.026,.76],
             [1,.011,1],[.948,.045,1],[.681,.027,1],[.342,.037,.84],[0,.048,.73]]:
             [[0,-.52,.32],[.162,-.1,.7],[1,.021,1],[.523,.017,.82],[0,.058,.71]];
      patch(bands.length-1,count,(u,v,i)=>{
        const [span,raise,ao]=bands[i], a=v*tau;
        const rim=(1+.121*sin(5*a+y*11)+.064*sin(8*a+y*6)+.043*cos(13*a));
        const rad=r*span*rim;
        const curl=rad*(.035*cos(13*a)+.112*sin(4*a+y)+.063*cos(7*a)+.017*sin(31*a));
        return [x+rad*cos(a),y+raise*r+curl+.14*rad*rad,z+rad*sin(a)*.861,1,span,v,ao];
      },false);
    }
  } else if(type===2 || type===3) {
    // Flexible fan corals spread in a plane. Staghorns branch around a crown.
    const fan=type===2, levels=fan?5:3;
    const emit=(o,p,r,R,k,m)=>{
      const e=p.clone().sub(o).normalize(), axis=V(e.y,-e.x,0).normalize();
      const depth=V().crossVectors(e,axis).normalize();
      patch(near?2:1,near?5:3,(u,v)=>{
        const a=tau*v, w=mix(r,R,u), w1=w*cos(a),w2=w*sin(a);
        return [mix(o.x,p.x,u)+axis.x*w1+depth.x*w2,
          mix(o.y,p.y,u)+axis.y*w1+depth.y*w2,
          mix(o.z,p.z,u)+axis.z*w1+depth.z*w2,type,mix(k,m,u),v,r];
      });
    };
    function grow(o,theta,yaw,len,r,level) {
      const s=sin(theta)*len;
      const p=o.clone().add(V(cos(yaw)*s,cos(theta)*len,s*sin(yaw)));
      p.z+=(random()-.5)*len*.37;
      const tip=level>=levels;
      if(near || level<=levels-2) {
        const end=tip||(!near&&level===levels-2);
        const k=level/(levels+1), m=end?1:(level+1)/(levels+1);
        emit(o,p,r,end?.002:r*.72,k,m);
        if(near&&end) shell.sphere(p.x,p.y,p.z,r,r*1.39,r,[type,1,0],3,4);
      }
      if(tip)return;
      if(fan){
        const span=.26+random()*.33;
        grow(p,theta*.81+span,yaw+.29*(random()-.5),len*(.71+.24*random()),r*.788,level+1);
        grow(p,theta*.87-span,yaw+.29*(random()-.5),len*(.72+.21*random()),r*.766,level+1);
      } else {
        grow(p,theta*.62+.41,yaw+.32+random()*.29,len*.758,r*.71,level+1);
        grow(p,theta*.44+.29,yaw+2.3+random()*1.26,len*.654,r*.66,level+1);
      }
    }
    if(fan){
      grow(V(0,-.14,0),.112,0,.435,.068,0);
      grow(V(0,.045,0),-.924,.057,.308,.04,1);
      grow(V(0,.057,0),.87,-.14,.324,.042,1);
    } else {
      const n=7;
      for(let i=0;i<n;i++) {
        const a=tau*i/n;
        grow(V(.139*cos(a),-.13,.139*sin(a)),.39+.31*random(),a,.438+.18*random(),.067,0);
      }
    }
  } else if(type===4) {
    const tubes=[[0,-.13,1.29,.217],[.324,.068,.962,.154],[-.249,.151,.78,.159],
      [-.312,-.356,.889,.134],[.088,.359,.692,.213],[.396,-.281,.633,.124]];
    for(const [x,z,H,w] of tubes) {
      const profile=near?[[0,.76,.64],[.217,1.08,.89],[.56,.95,.96],[.821,.88,1],[.939,.94,1],
          [1,1.065,1],[.998,.785,.84],[.975,.718,.72],[.86,.72,.32],[.57,.64,.05],[.36,0,0]]:
          [[0,.76,.61],[.64,.948,1],[1,1,1],[.932,.65,.41],[.51,0,0]];
      patch(profile.length-1,near?16:6,(u,v,i)=>{
        const [k,r,ao]=profile[i],a=tau*v;
        const rad=w*r*(1+.053*cos(5*a-2*k)+.048*sin(3*a+.81*k));
        return [x*(1+.59*k)+rad*cos(a),H*k-.106+w*.089*k*sin(a*4+.32),z*(1+.65*k)+rad*sin(a),4,k,v,ao];
      },false);
    }
  } else if(type===5) {
    for(let i=0;i<14;i++) {
      const a=random()*tau,b=random()*.51,h=.42+random(),flex=(random()-.37)*.72;
      const width=.029+.037*random(), twist=.73+random();
      if(!near && i>=7)continue;
      patch(near?10:4,near?2:1,(u,v)=>{
        const k=v*2-1, w=width*k*(.19+.81*sin(Math.PI*u**1.12))*(1-ramp(.84,1,u));
        const l=b+flex*u*u+.089*sin(7*u+a), theta=a+twist*u;
        return [l*cos(a)+w*cos(theta),-.141+h*.865*u+.018*Math.abs(k)*sin(Math.PI*u),
          l*sin(a)+w*sin(theta),5,u,k,a];
      },false);
    }
  } else {
    patch(near?7:3,near?65:20,(u,v)=>{
      const a=tau*v,j=.5+.5*cos(5*a),d=(.341+.661*j*j)*u;
      return [d*cos(a),.047+.153*(1-u*u)+.03*j,d*sin(a),6,u,j,v];
    });
  }
  return shell.mesh();
}

function nursery(tide,type,highCap,lowCap,radius) {
  const items=[], names=['Limestone','Table coral','Sea fans','Staghorn','Trumpet sponges','Eelgrass','Sea stars'];
  function level(near,cap) {
    const g=repeatGeometry(pillar(type,near),cap,{site:new Float32Array(4*cap),tint:new Float32Array(4*cap),grade:new Float32Array(2*cap)});
    const mesh=tide.draw(g,gardenVertex,gardenFrag);
    mesh.name=names[type]+(near?' • near':' • distance');
    const a=g.getAttribute('site'), b=g.getAttribute('tint'), grade=g.getAttribute('grade');
    a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); grade.setUsage(T.DynamicDrawUsage);
    return {g,push(i,o){
      a.setXYZW(i,o.x,o.y,o.z,o.size); b.setXYZW(i,o.spin,o.stretch,o.hue,o.variation);
      grade.setXY(i,o.gx,o.gz);
    },finish(count) {
      grade.needsUpdate=a.needsUpdate=b.needsUpdate=true;g.instanceCount=count;mesh.visible=count>0;
    }};
  }
  const high=level(true,highCap), low=level(false,lowCap);
  const rank=[];
  function lod(camera,q,dir) {
    const p=camera.position;
    const e=camera.matrixWorld.elements;
    const vertical=1/camera.projectionMatrix.elements[5]+.067;
    const horizontal=1/camera.projectionMatrix.elements[0]+.083;
    const maxR=radius*[.6,.81,1,1.08][q];
    const budget=[.39,.64,.91,1][q];
    rank.length=0;
    for(let i=0;i<items.length;i++) {
      const o=items[i], x=o.x-p.x, y=o.y-p.y, z=o.z-p.z;
      const d=x*x+y*y+z*z;
      if(d>maxR*maxR)continue;
      const depth=dir.x*x+dir.y*y+dir.z*z;
      const pad=1.2+2.29*o.size;
      const dx=Math.abs(e[0]*x+e[1]*y+e[2]*z), dy=Math.abs(e[4]*x+e[5]*y+e[6]*z);
      if(depth< -pad || dx>depth*horizontal+pad || dy>depth*vertical+pad)continue;
      o.d=d/Math.max(.71,Math.min(1.67,o.size*1.13)); rank.push(o);
    }
    rank.sort((a,b)=>a.d-b.d);
    let h=0,l=0;
    const near=14.75*budget;
    for(let i=0;i<rank.length;i++) {
      const o=rank[i];
      if(o.d<(near+o.size*1.7)**2 && h<highCap*budget)high.push(h++,o);
      else if(l<lowCap*budget)low.push(l++,o);
      else break;
    }
    high.finish(h); low.finish(l);
  }
  return {add:o=>items.push(o),lod};
}

export function makeReef(tide) {
  const random=rng(3521), n=512, shadows=new Uint8Array(n*n);
  // Bake footprint occlusion into a small map once. Stems and rocks stay grounded
  // even on hardware where the compositor has no depth-based ambient occlusion.
  function occlusion(x,z,r,gain) {
    const X=(x/104+.5)*n-.5, Z=(z/104+.5)*n-.5, R=r*n/104;
    for(let j=Math.max(0,Math.floor(Z-R));j<Math.min(n,Z+R);j++)
      for(let i=Math.max(0,Math.floor(X-R));i<Math.min(n,X+R);i++){
        const k=j*n+i, a=sat(1-((i-X)**2+(j-Z)**2)/(R*R));
        shadows[k]+=Math.round((255-shadows[k])*gain*a*a);
      }
  }
  const ao=new T.DataTexture(shadows,n,n,T.RedFormat);
  ao.minFilter=ao.magFilter=T.LinearFilter;
  tide.uniforms.seabedShadow={value:ao};
  const ground = new T.PlaneGeometry(2,2,222,222);
  const pos=ground.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i),v=pos.getY(i);
    // The final row extends into complete extinction beyond the swim volume.
    const x=u*(55+29*u*u+(Math.abs(u)>.9999?174:0)),z=-v*(55+29*v*v+(Math.abs(v)>.9999?174:0));
    pos.setXYZ(i,x,reefBed(x,z),z);
  }
  ground.computeVertexNormals();
  // Invert the nonuniform mesh coordinates. Match the diagonal in each actual
  // render triangle so colonies on steep banks cannot hover above the ground.
  function cell(x){
    let t=x/61;
    for(let i=0;i<4;i++)t-=(t*(55+29*t*t)-x)/(55+87*t*t);
    return Math.max(0,Math.min(221.9999,111*(1+t)));
  }
  function surface(x,z){
    const a=cell(x), b=cell(z), i=Math.floor(a), j=Math.floor(b), k=i+j*223;
    const t=a-i,u=b-j;
    if(t+u<1)return (1-t-u)*pos.getY(k)+t*pos.getY(k+1)+u*pos.getY(k+223);
    return (t+u-1)*pos.getY(k+224)+(1-t)*pos.getY(k+223)+(1-u)*pos.getY(k+1);
  }
  const grid=new Float32Array(n*n), scale=(n-1)/104;
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++)grid[k]=surface(i/scale-52,j/scale-52);
  const rootHeights=new T.DataTexture(Uint8Array.from(grid,v=>Math.round(-v*255/24)),n,n,T.RedFormat);
  rootHeights.minFilter=rootHeights.magFilter=T.LinearFilter;
  rootHeights.needsUpdate=true;
  tide.uniforms.rootHeights={value:rootHeights};
  function cover(x,z,r,top){
    const X=(x+52)*scale,Z=(z+52)*scale,R=r*scale;
    for(let j=Math.max(0,Math.floor(Z-R));j<Math.min(n,Z+R);j++)for(let i=Math.max(0,Math.floor(X-R));i<Math.min(n,X+R);i++){
      const k=j*n+i,a=ramp(1,.534,((i-X)**2+(j-Z)**2)/(R*R));
      if(top>grid[k])grid[k]+=a*(top-grid[k]);
    }
  }
  function clearance(x,z) {
    const a=Math.max(0,Math.min(n-1.0001,(x+52)*scale)), b=Math.max(0,Math.min(n-1.0001,(z+52)*scale));
    const i=Math.floor(a),j=Math.floor(b),k=i+n*j;
    return Math.max(surface(x,z),mix(mix(grid[k],grid[k+1],a-i),mix(grid[k+n],grid[k+n+1],a-i),b-j));
  }
  const floor=tide.draw(ground,/* glsl */`
    varying vec3 p,n;
    void main(){p=position; n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
    `,bedFrag,{side:T.FrontSide});
  floor.name='Lagoon • sand and reef walls';
  const caps=[[28,382,54],[8,112,39],[7,87,41],[7,116,35],[9,81,32],[34,282,26],[7,32,19]];
  const gardens=caps.map((c,i)=>nursery(tide,i,...c));
  function seed(type,x,z,size,hue,stretch=1,offset=0) {
    let y=surface(x,z)+offset;
    const e=.357*size;
    const gx=(surface(x+e,z)-surface(x-e,z))/(2*e), gz=(surface(x,z+e)-surface(x,z-e))/(2*e);
    if(type!==0 && type!==6)y-=.084*size;
    gardens[type].add({x,y,z,size,hue,gx,gz,spin:random()*tau,stretch,variation:random()});
    const reach=size*[1.41,1.57,1.46,1.64,1.23,1.32,1.12][type]+.38;
    const top=y+stretch*size*[.727,.913,1.649,1.134,1.24,1.083,.231][type];
    cover(x,z,reach,top);
    const R=size*[1.91,1.43,.76,.97,1.15,.85,.91][type];
    occlusion(x-.14*size,z-.17*size,R,[1,.81,.61,.66,.73,.41,.39][type]);
  }
  function colony(x,z,s) {
    const palette=random(), types=[1,2,3,4];
    const primary=types[Math.floor(random()*types.length)];
    const base=s*(.56+.49*random());
    seed(0,x,z,base,palette,.84+random()*.74,-.19*s);
    for(let i=0;i<5;i++) {
      const a=random()*tau,k=(.6+random()*.81)*s;
      seed(0,x+k*Math.cos(a),z+k*Math.sin(a),s*(.21+.54*random()),random(),.57+.77*random(),-.09*s);
    }
    for(let i=0;i<6;i++){
      const a=random()*tau,k=(.46+random()*1.27)*s;
      const type=i<3?primary:types[Math.floor(random()*types.length)];
      const scale=(.435+.59*random())*s*[0,.8,.86,.67,.83][type];
      seed(type,x+k*Math.cos(a),z+k*Math.sin(a),scale,(palette+random()*.227)%1,.83+random()*.42);
    }
    for(let i=0;i<6;i++) {
      const a=random()*tau,k=(.83+random()*1.76)*s;
      seed(5,x+k*Math.cos(a),z+k*Math.sin(a),(.34+.63*random())*s,random(),.65+.67*random());
    }
  }
  for(const [x,z,w,d,relief] of banks) {
    const count=Math.round(3+w*d*.053);
    for(let i=0;i<count;i++) {
      const a=tau*random(),k=Math.sqrt(random())*.89;
      colony(x+Math.cos(a)*k*w,z+Math.sin(a)*k*d,(.72+.74*random())*(relief>7?1.29:.84));
    }
  }
  for(let i=0;i<363;i++) {
    const a=random()*tau,r=Math.sqrt(random())*44,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(i%4===0)seed(6,x,z,.197+random()*.247,.49+.3*random());
    else seed(5,x,z,.26+.76*random(),random(),.67+random()*.48);
  }
  for(let i=0;i<194;i++){
    const a=random()*tau,r=41.49+random()*11.93,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const y=surface(x,z);
    if(y< -3.9)colony(x,z,.849+.767*random());
  }
  ao.needsUpdate=true;
  let previousQuality=-1;
  const oldPos=V(),oldDir=V(),dir=V();
  function updateReef(camera,q) {
    camera.getWorldDirection(dir);
    if(q===previousQuality && camera.position.distanceToSquared(oldPos)<.36 && dir.dot(oldDir)>.997)return;
    previousQuality=q; oldPos.copy(camera.position); oldDir.copy(dir);
    for(const zone of gardens) zone.lod(camera,q,dir);
  }
  return {floor:clearance,ground:surface,updateReef};
}
