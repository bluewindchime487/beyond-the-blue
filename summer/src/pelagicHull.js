import {readMesh} from './binary.js';
import * as T from 'three';
import {V,rng,mix,ramp,tau,limit} from './core.js';
import {Shell,repeatGeometry} from './pelagicWater.js';
import {sculpt} from './pelagicSculpt.js';

// Monotone cubic Hermite interpolation through the transverse sections.
// Columns after the station are height of the jawline, crown, keel and beam.
function sections(stations) {
  const derivative = stations.map((s,i)=>{
    const prev=stations[Math.max(0,i-1)], next=stations[Math.min(stations.length-1,i+1)];
    return s.map((v,j)=>{
      const a=(v-prev[j])/(s[0]-prev[0]), b=(next[j]-v)/(next[0]-s[0]);
      if(!i)return b;
      if(i===stations.length-1)return a;
      return a*b>0?2*a*b/(a+b):0;
    });
  });
  return x=>{
    let i=0; while(i<stations.length-2 && x>stations[i+1][0]) i++;
    const a=stations[i], b=stations[i+1], len=b[0]-a[0], t=limit((x-a[0])/len,0,1);
    return a.map((v,j)=>mix(v,b[j],t*t*(3-2*t))+len*t*(1-t)*((1-t)*derivative[i][j]-t*derivative[i+1][j]));
  };
}

const profile = sections([
  [-6.92,.025,.072,.065,.04],[-6.68,.041,.29,.27,.318],[-6.19,.051,.387,.348,.323],
  [-5.43,.048,.54,.417,.327],[-4.29,.065,.79,.586,.448],[-3.62,.051,.94,.743,.544],
  [-3,.044,1.016,.869,.684],[-1.54,.011,1.174,1.15,.995],
  [.20,-.018,1.35,1.398,1.397],[1.67,-.032,1.497,1.49,1.571],
  [2.84,-.048,1.53,1.447,1.572],[3.79,-.038,1.416,1.331,1.518],
  [4.5,-.149,1.314,1.104,1.409],[5.17,-.158,1.046,.952,1.306],
  [6.22,-.063,.682,.767,1.115],[6.92,.051,.447,.686,.915],
  [7.47,.111,.326,.476,.644],[7.68,.138,.205,.318,.433],
  [7.792,.159,.085,.163,.197],[7.815,.171,.002,.003,.001]
]);
function hull(x,b) {
  const [,y,top,bottom,beam]=profile(x), sb=Math.sin(b), cb=Math.cos(b);
  const face=ramp(3.73,4.16,x)*ramp(7.812,7.64,x);
  const pleat = Math.cos(Math.acos(-sb)*44);
  const fluting=ramp(-2.94,1.38,x)*ramp(-.105,-.58,sb)*ramp(7.78,7.35,x);
  const lip=face*(.024*Math.exp(-82*(sb+.133)**2)-.022*Math.exp(-571*sb*sb));
  const ridge=.015*fluting*pleat;
  const height=(top*(sb>=0)+bottom*(sb<0))*(1+ridge);
  const crown=sb>0?.083*ramp(4.69,5.61,x)*ramp(7.77,7.51,x)*Math.exp(-36*cb*cb):0;
  return [x,y+sb*height+crown,cb*(beam*(1+lip+ridge))];
}

export function makeCalfCage() {
  const shape = new Shell(), random=rng(41204);
  shape.patch(139,144,(u,v)=>{
    const x=mix(-6.92,7.815,.5-.5*Math.cos(Math.PI*u)), b=tau*v;
    return [...hull(x,b),1,Math.sin(b),Math.cos(b),0];
  });
  // Dorsal fin, swept back from a shallow ridge above the caudal peduncle.
  const dorsal=sections([[0,-2.013,-4.31,.217],[.33,-2.977,-4.08,.167],[.65,-3.43,-3.968,.105],
                         [.9,-3.76,-4.018,.038],[1,-4.036,-4.043,.001]]);
  shape.patch(24,20,(u,v)=>{
    const [,fore,aft,wide]=dorsal(u), x=mix(aft,fore,.5+.5*Math.cos(tau*v));
    return [x,.792+u*.914,-Math.sin(tau*v)*wide,4,u,v];
  });
  const wing=sections([[0,2.95,2.06,.236],[.07,3.111,1.16,.292],[.234,2.968,.935,.225],
    [.48,2.35,.58,.162],[.65,1.66,.189,.119],[.805,.713,-.354,.09],
    [.947,-.378,-.871,.052],[1,-1.115,-1.15,.003]]);
  const tail=sections([[0,-5.73,-7.16,.239],[.113,-5.771,-7.52,.283],[.32,-5.946,-7.71,.214],
    [.62,-6.383,-7.891,.132],[.868,-6.983,-8.036,.074],[.965,-7.717,-8.065,.026],[1,-8.154,-8.166,.003]]);
  for(const sign of [-1,1]) {
    // Each wing has an uneven row of tubercles along its leading edge.
    shape.patch(86,24,(u,v)=>{
      let [,fore,aft,depth]=wing(u);
      const a=tau*v, w=Math.cos(a);
      fore += ramp(.09,.17,u)*ramp(1,.83,u)*(.093*Math.cos(59*u+.4*Math.cos(13*u))+.023*Math.sin(115*u));
      aft += .025*Math.sin(u*128)*Math.sin(Math.PI*u);
      return [mix(aft,fore,.5+.5*w),
        -.37-u*2.88+.395*Math.sin(3.4*u)-.318*u*u-.292*w*Math.sin(Math.PI*u)+depth*Math.sin(a)*(1+w*.39),
        sign*(1.07+4.53*u-.62*u*u),2,u,w,Math.sin(a)];
    });
    shape.patch(76,24,(u,v)=>{
      let [,fore,aft,depth]=tail(u);
      const a=tau*v, w=Math.cos(a);
      aft+=ramp(0,.07,u)*ramp(1,.9,u)*(.042*Math.cos(u*85+.61*Math.sin(18*u))+.019*Math.cos(u*162));
      return [mix(aft,fore,.5+.5*w),.063+.442*u*u-.218*Math.sin(Math.PI*u)
              +depth*Math.sin(a)*(1+.386*w),sign*(u*3.02),3,u,w,Math.sin(a)];
    });
    // The eye is nested in a curved socket rather than painted onto the flank.
    for(const [rx,ry,w,ink] of [[.233,.14,.031,8],[.167,.123,.022,9],[.134,.101,.024,7]]) {
      shape.patch(32,8,(u,v)=>{
        const a=tau*u,b=tau*v;
        const x=3.672+(rx+w*Math.cos(b))*Math.cos(a);
        const y=.133+(ry+w*Math.cos(b))*Math.sin(a)*(.64+.36*Math.abs(Math.sin(a)))-.126*(x-3.672);
        const [,c,h]=profile(x);
        const z=hull(x,Math.asin((y-c)/h))[2];
        return [x,y,sign*(z+(ink===8?-.012:.002)+w*Math.sin(b)),ink,u,v];
      });
    }
    const eyeZ=hull(3.672,.149)[2];
    shape.sphere(3.672,.133,sign*(eyeZ+.017),.131,.102,.077,[10],20,32);
    shape.sphere(3.703,.172,sign*(eyeZ+.09),.023,.018,.007,[11],8,12);
    shape.sphere(3.662,.182,sign*(eyeZ+.083),.011,.01,.005,[11],6,9);
    for(let k=0;k<3;k++) {
      // Blowholes and raised rims.
      const [x,y,z]=hull(4.10,1.49);
      shape.patch(12,12,(u,v)=>{
        const t=tau*v, l=u-.5, X=x+l*.421;
        const Y=hull(X,1.49)[1];
        const rw=(k===0?.034:.062)*Math.sin(Math.PI*u);
        return [X,Y+(k===0?.031:.007)+rw*.38*Math.sin(t),
          sign*(z-l*.104+rw*Math.cos(t)+(k-1)*.034),k===0?5:8,u,v];
      });
    }
    // Tubercles on the rostrum and smaller barnacles under the lower lip.
    for(const [where,n] of [[.53,12],[-.28,15],[-.5,8]])for(let k=0;k<n;k++){
      const t=(k+.5*random())/n, x=mix(where<0?5.02:4.74,7.73,t);
      const b=where+(random()-.5)*.168;
      const [X,Y,Z]=hull(x,b), s=(.042+.068*random())*(1-.4*t)*(where<0?.611:.854);
      shape.sphere(X,Y,sign*Z,s*1.34,s,s*.77,[where<0?13:12,random()],8,12);
      if(where<0 && random()<.62)shape.sphere(X-s,Y-.8*s,sign*Z,s*.49,s*.47,s*.33,[13,random()],6,9);
    }
  }
  for(let i=0;i<12;i++){
    const x=4.82+.245*i, s=mix(.079,.052,i/12);
    const [X,Y,Z]=hull(x,Math.PI*.5);
    shape.sphere(X,Y,Z,s*1.41,s*.76,s,[12,random()],8,12);
  }
  return shape;
}

function sculptedWhale() {
  const shape=makeCalfCage(), start=shape.p.length/3;
  if(sculpt.cage!==start)throw new Error('Calf topology changed. Rebuild the sculpture with node atelier/pelagic.cjs.');
  const decode=(s,width=0)=>new DataView(readMesh(s,width?-1:0,width).buffer);
  const relief=decode(sculpt.relief,5), pts=decode(sculpt.points,8), idx=decode(sculpt.facets);
  for(let i=0;i<relief.byteLength;i+=5){
    const off=relief.getUint16(i,true)*3;
    for(let j=0;j<3;j++)shape.p[off+j]+=relief.getInt8(i+2+j)/3200;
  }
  for(let i=0;i<pts.byteLength;i+=8){
    for(let j=0;j<3;j++)shape.p.push(pts.getInt16(i+j*2,true)/4000);
    shape.c.push(pts.getUint8(i+6),pts.getUint8(i+7)/255,0,0);
  }
  for(let i=0;i<idx.byteLength;i+=2)shape.i.push(start+idx.getUint16(i,true));
  return shape.mesh();
}

const whaleSkin=/* glsl */`
varying vec3 wp, wn, local;
varying vec4 ink;
float plankton(vec2 uv) {
  vec2 cell=floor(uv);
  vec3 q=fract(vec3(cell.xyx)*vec3(.1211,.1099,.0931));
  q+=dot(q,q.yzx+29.31);
  vec3 r=fract((q.xxy+q.yzz)*q.zyx);
  vec2 delta=fract(uv)-(.15+.70*r.xy);
  float pulse=.52+.47*sin(r.x*11.4+clockSea*1.68);
  float size=.024+.072*r.z;
  float d=length(delta);
  float spot=1.-smoothstep(size*.24,size+min(.106,fwidth(d)),d);
  return (spot+exp(-76.*d*d)*.14)*pulse*smoothstep(.31,.59,r.z);
}
void main() {
  vec3 n = normalize(wn)*(gl_FrontFacing?1.:-1.);
  vec3 v = normalize(cameraPosition-wp);
  vec3 l = local; l.z=abs(l.z);
  vec2 uv = vec2(l.x-.19*l.z,l.y+.73*l.z);
  mat2 skew=mat2(.601,.799,-.799,.601);
  float big = field(skew*uv*.078);
  uv += .12*texture2D(folds,uv*.121+.017*big).rg;
  float dapple = field(uv*.219+.027*big);
  float grit = field(skew*uv*.921+vec2(.018*dapple,.037*big));
  float speckle = field(uv.yx*1.823+.13*vec2(big,dapple));
  float flaws = (grit-.5)*.57+(dapple-.5)*.33+(speckle-.5)*.31;
  float ivory = 0., crease = 0., scars = 0., mouth=0.;
  float facingUp = sat1(.48 + n.y*.52);
  float flank = .52+.29*big+.17*dapple+.12*flaws;
  vec3 slate = mix(vec3(.009,.017,.048),vec3(.065,.146,.255),flank*(.23+.73*facingUp));
  vec3 pale = vec3(.672,.855,.85);
  vec3 material = slate;
  if(ink.x<1.5) {
    float above = ink.y;
    float head = smoothstep(2.98,5.34,l.x);
    float keel = -above-.721+.543*head+.116*sin(l.x*1.64+.43);
    float blaze = keel+flaws*.34+(big-.5)*.29;
    ivory=smoothstep(-.083,.097,blaze);
    float lip=smoothstep(3.693,3.871,l.x);
    mouth=lip*(1.-smoothstep(.019,.044,abs(above)*(1.-.68*smoothstep(5.,7.78,l.x))));
    float channel=acos(clamp(-above,-1.,1.))*44.;
    float line=.5-.5*cos(channel);
    float pleat = smoothstep(-3.12,.91,l.x)*(1.-smoothstep(-.61,-.089,above));
    crease=pleat*(.111*line+.309*smoothstep(.683,.982,line))*(1.-smoothstep(1.77,4.96,fwidth(channel)));
    float chin=head*(1.-smoothstep(-.36,.13,above));
    scars += chin*.36*smoothstep(.51,.725,dapple+flaws);
    scars += .24*smoothstep(.793,.976,speckle)*smoothstep(.66,.87,dapple+grit*.32);
    scars += .13*smoothstep(.321,.45,flaws)*smoothstep(.273,.499,big);
  } else if(ink.x<2.5) {
    float edge = .59*ink.z+.83*ink.y+.29-.49*ink.w+.47*flaws+.51*(big-.5);
    ivory=smoothstep(.063,.219,edge);
    scars=.31*smoothstep(.44,.88,grit+flaws);
  } else if(ink.x<3.5) {
    float edge = ink.w+.35*ink.y+.24*ink.z-.53*flaws-.27*dapple;
    ivory=1.-smoothstep(-.217,.01,edge);
    scars=.43*smoothstep(.59,.803,grit+flaws);
  } else if(ink.x<4.5) {
    ivory = 0.;
  } else if(ink.x<5.5) {
    material=vec3(.001,.003,.014);
  } else if(ink.x<6.5) {
    material=mix(slate,pale,.28+.23*ink.y);
  } else if(ink.x<7.5) {
    material=slate*.44;
  } else if(ink.x<8.5) {
    material=slate*1.07;
  } else if(ink.x<9.5) {
    material=slate*.36;
  } else if(ink.x<10.5) {
    float ring=length((l.xy-vec2(3.672,.133))*vec2(9.1,10.2));
    float iris=smoothstep(.52,.64,ring)*(1.-smoothstep(.72,.91,ring));
    material=mix(vec3(.002,.004,.011),vec3(.463,.223,.064),iris);
  } else if(ink.x<11.5) {
    material=vec3(4.);
  } else if(ink.x<12.5) {
    material=slate*(1.14+.63*ink.y);
  } else if(ink.x<13.5) {
    material=mix(slate,pale,.17+.76*ink.y);
  } else if(ink.x<14.5) {
    material=mix(slate*.49,vec3(.754,.797,.758),ink.y);
  } else {
    material=slate*(.64+.47*ink.y);
  }
  material = mix(material,pale,ivory+scars*(.84-ivory))*(1.-crease);
  material *= 1.+.29*flaws+.17*(big-.5);
  float nl = dot(n,sunSea);
  float edge = pow(1.-sat1(dot(n,v)),3.);
  float direct = sat1((nl+.18)*.91);
  float lace = lightLace(wp);
  vec3 fill = mix(vec3(.137,.286,.433),vec3(.471,.693,.853),facingUp);
  vec3 key = glintColor()*(.77+1.12*lace)*direct;
  vec3 lit = material*(fill*(1.-.68*moon)+key);
  float shine = sat1(dot(normalize(v+sunSea),n));
  float sheen = pow(shine,25.)*.124 + pow(shine,154.)*(.186+lace*.83);
  if(abs(ink.x-10.)<.3)sheen=.132*edge+1.26*pow(shine,37.);
  if(abs(ink.x-11.)<.3)lit=material;
  lit += glintColor()*(sheen+lace*direct*.176+edge*(.019+facingUp*.148));
  lit += vec3(.022,.119,.198)*edge*(1.-facingUp);
  float signal = moon+.64*song;
  float stars = smoothstep(1.199,1.344,grit+.68*speckle)*smoothstep(.384,.595,big);
  float bow = smoothstep(.843,.973,field(uv*.27+vec2(.014*clockSea,.0)));
  lit += signal*vec3(.047,.85,1.28)*(.41*edge+.123*stars+.028*bow)*(1.-.66*ivory);
  if(signal>.001 && ink.x<4.5) {
    vec2 atlas=ink.x<1.5?vec2(l.x,l.y+.349*l.z):vec2(l.x,l.z+.283*l.y);
    float stream=sin(.831*l.x+.56)+.72;
    float region=exp(-1.92*sq(1.172*l.y+.64*stream-1.17));
    float pin=plankton(atlas*2.893)+.58*plankton(skew*atlas*5.234);
    float wake=exp(-.863*sq(l.x-9.+songAge*2.17))*song;
    vec3 c=mix(vec3(.22,1.9,2.56),vec3(2.29,1.33,.49),smoothstep(.57,.8,grit));
    lit+=signal*c*pin*(.073+region+flaws*.13+wake)*(1.-.56*ivory);
    lit+=vec3(.019,.294,.413)*wake*(.11+.59*big+lace*.627);
  }
  lit=mix(lit,vec3(.002,.004,.013),mouth);
  gl_FragColor = vec4(medium(wp,lit),1.);
}`;

const whaleVertex=/* glsl */`
uniform vec2 pectoral;
attribute vec4 pigment;
varying vec3 wp,wn,local;
varying vec4 ink;
mat2 spin(float angle) { float c=cos(angle),s=sin(angle);return mat2(c,s,-s,c); }
void main() {
  vec3 p=position,n=normal; ink=pigment; local=p;
  // Longitudinal phase lag increases towards the flukes. Keep the head nearly
  // steady. Transport the section normals with the tangent to the moving spine.
  float k = clamp((1.08-p.x)/7.63,0.,1.);
  float f = 1.42*clockSea+2.83-1.925*k;
  float wave = 1.476*k*k*sin(f);
  float slope = (-2.952*k*sin(f)+2.8413*k*k*cos(f))/7.63;
  if(p.x< -6.55) {
    slope -= .241*cos(f);
    wave += slope*(p.x+6.55);
  }
  if(abs(ink.x-2.)<.1) {
    float t = .824*clockSea+.72*sign(p.z)-ink.y*.87;
    float flap = .328*sin(t)+.123-(p.z<0.?pectoral.x:pectoral.y);
    vec2 root=vec2(-.36,sign(p.z)*1.27);
    p.yz=root+spin(flap*sign(p.z))*(p.yz-root);
    n.yz=spin(flap*sign(p.z))*n.yz;
  }
  p.x-=p.y*slope*.84;
  p.y+=wave;
  n.xy=spin(atan(slope))*n.xy;
  p.z-=p.x*p.x*.016;
  n.xz=spin(-.032*p.x)*n.xz;
  wp=(modelMatrix*vec4(p,1.)).xyz; wn=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;

export function makeWhale(tide) {
  const whale=tide.draw(sculptedWhale(),whaleVertex,whaleSkin);
  whale.name='The summer calf';
  whale.rotation.order='YZX';
  const shelters=[];
  for(let i=0;i<=39;i++){
    const x=mix(-6.721,7.772,i/39), [,y,up,down,wide]=profile(x);
    shelters.push({x,y,z:0,r:Math.max(wide,up,down)+.29,u:0});
  }
  shelters.push({x:-3.608,y:1.14,z:0,r:.817,u:0});
  for(const sign of [-1,1]) {
    for(let j=0;j<=12;j++) {
      const u=j/12;
      shelters.push({x:2.36-3.4*u*u,y:-.37-u*2.88+.395*Math.sin(3.4*u)-.318*u*u,
        z:sign*(1.07+4.53*u-.62*u*u),r:1.261-.785*u*u,u});
      shelters.push({x:-6.62-1.284*u*u,y:.063+.442*u*u-.218*Math.sin(Math.PI*u),
        z:sign*3.02*u,r:1.19-.626*u*u,u:0});
    }
  }
  const point=V(),center=V(),sep=V();
  let now=0;
  const lift=new T.Vector2();
  tide.uniforms.pectoral={value:lift};
  function avoidCalf(pos) {
    if(pos.distanceToSquared(whale.position)>129)return;
    point.copy(pos).applyMatrix4(tide.uniforms.bodyView.value);
    let touched=false;
    for(const {x,y,z,r,u} of shelters) {
      if(Math.abs(point.x-x)>r+.61)continue;
      center.set(x,y,z);
      const k=limit((1.08-x)/7.63,0,1),f=1.42*now+2.83-1.925*k;
      let wave=1.476*k*k*Math.sin(f);
      let slope=(-2.952*k*Math.sin(f)+2.8413*k*k*Math.cos(f))/7.63;
      if(x<-6.55){slope-=.241*Math.cos(f);wave+=slope*(x+6.55)}
      if(u) {
        const sign=Math.sign(z),a=sign*(.328*Math.sin(.824*now+.72*sign-u*.87)+.123-(sign<0?lift.x:lift.y));
        center.y=(y+.36)*Math.cos(a)-(z-sign*1.27)*Math.sin(a)-.36;
        center.z=(y+.36)*Math.sin(a)+(z-sign*1.27)*Math.cos(a)+sign*1.27;
      }
      center.x-=center.y*slope*.84; center.y+=wave; center.z-=center.x*center.x*.016;
      sep.subVectors(point,center);
      const d=sep.length();
      if(d<r){
        if(d<1e-6)sep.set(0,0,1);else sep.multiplyScalar(1/d);
        point.addScaledVector(sep,r-d);
        touched=true;
      }
    }
    if(touched)pos.copy(point).applyMatrix4(whale.matrixWorld);
  }
  function pose(t,song,floor) {
    now=t;
    const a=t*.064, b=a+.237;
    whale.position.set(-1.58+16.52*Math.sin(a),-5.39+.755*Math.sin(t*.164+.58)+.091*Math.sin(t*1.42),.51+12.88*Math.cos(b));
    whale.rotation.set(.04+.244*Math.sin(t*.461+.225)+song*.107,
      Math.atan2(12.88*Math.sin(b),16.52*Math.cos(a)),
      .115*Math.cos(t*.164+.58)+.032*Math.sin(t*1.42+.21),'YZX');
    // Fold the appropriate wing over a projecting shelf. Probe a band ahead
    // of each tip, in the whale's own heading, including the bank of its body.
    for(const sign of [-1,1]) {
      let highest=-30;
      const cs=Math.cos(whale.rotation.y),sn=Math.sin(whale.rotation.y);
      if(floor)for(let x=-1.5;x<3.1;x+=.75)for(let j=1.25;j<6.6;j+=.75){
        const X=whale.position.x+cs*x+sn*sign*j, Z=whale.position.z-sn*x+cs*sign*j;
        highest=Math.max(highest,floor(X,Z)-.127*Math.abs(x)-.108*Math.abs(j-4.2));
      }
      const stroke=.328*Math.sin(.824*t+.72*sign-.813)+.123;
      const risk=ramp(7.97,3.06,whale.position.y-highest);
      const raise=Math.max(0,stroke+.782+sign*whale.rotation.x)*risk;
      if(sign<0)lift.x=raise;else lift.y=raise;
    }
    whale.updateMatrixWorld();
    tide.uniforms.bodyView.value.copy(whale.matrixWorld).invert();
  }
  pose(0,0);
  return {whale,pose,avoidCalf};
}

function mantaGeometry() {
  const skin=new Shell(),{sin,cos}=Math;
  const wing=sections([[0,1.136,-1.134,.349],[.16,1.125,-.982,.279],
    [.235,1.057,-.834,.197],[.349,.783,-.742,.165],[.57,.411,-.749,.104],
    [.77,.059,-.877,.074],[.929,-.506,-1.031,.027],[1,-1.117,-1.121,.002]]);
  for(const sign of [-1,1]) {
    skin.patch(46,36,(u,v)=>{
      const [,front,rear,depth]=wing(u),a=v*tau;
      const x=mix(rear,front,.5+.5*cos(a));
      const y=sin(a)*depth*(1+.32*cos(a))+.078*u*u;
      return [x,y,2.72*sign*u,0,u,cos(a),sin(a)];
    });
    // Rolled cephalic lobes and the outside of each eye.
    skin.patch(22,15,(u,v)=>{
      const a=tau*v, w=sin(Math.PI*(.167+.83*u));
      return [.849+.853*u,-.009-.253*u+.088*sin(4.3*u)+.147*w*sin(a),
        sign*(.406+.129*sin(3.42*u)+.126*w*cos(a)),1,u,cos(a),sin(a)];
    });
    skin.sphere(.888,.054,.636*sign,.131,.084,.092,[2],10,14);
    skin.sphere(.917,.057,.718*sign,.067,.056,.032,[3],9,14);
    skin.sphere(.944,.078,.744*sign,.017,.013,.008,[4],5,9);
    skin.patch(13,12,(u,v)=>{
      const a=tau*v;
      return [-.89-.371*u+cos(a)*.194*(1.-u),.045+.385*u,
              sign*(.079+.045*sin(a)*(1.-u)),2,u];
    });
  }
  skin.patch(31,8,(u,v)=>{
    const r=(1-u)*.067+.003;
    return [-.96-u*2.84,r*sin(tau*v)-.29*u,r*cos(tau*v),5,u,v];
  });
  return skin.mesh();
}

const mantaVertex=/* glsl */`
attribute vec4 pigment;
varying vec4 ink;
varying vec3 p,n,local;
mat2 roll(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 q=position;
  vec3 norm=normal;
  float t=clockSea*1.679+modelMatrix[3].x*.217;
  float z=abs(q.z);
  float span=smoothstep(.39,3.21,z);
  float phase=t-span*1.27+q.x*.423;
  float theta=-sign(q.z)*(.58*sin(phase)+.071)*span;
  q.yz=roll(theta)*q.yz;
  norm.yz=roll(theta*(1.39+.71*(1.-span)))*norm.yz;
  if(pigment.x>4.5){
    q.y+=pigment.y*.159*sin(1.473*t-pigment.y*3.91);
    q.z+=pigment.y*.253*cos(t-pigment.y*3.81);
  }
  n=mat3(modelMatrix)*norm;
  p=(modelMatrix*vec4(q,1.)).xyz;
  ink=pigment; local=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const mantaSkin=/* glsl */`
varying vec4 ink;
varying vec3 p,n,local;
void main(){
  vec3 norm=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(cameraPosition-p);
  float rim=pow(1.-sat1(dot(norm,v)),3.);
  vec3 inkBlue=vec3(.018,.049,.124);
  vec3 milk=vec3(.694,.865,.873);
  vec3 c=inkBlue;
  float x=local.x, z=abs(local.z), kind=ink.x;
  float grit=field(local.xz*1.37);
  float wash=field(local.xz*.337);
  float spots=smoothstep(.827,.925,grit*.72+wash*.43);
  float gill=0.;
  if(kind<.5) {
    float pale=1.-smoothstep(-.396,.025,ink.w+.116*wash);
    float saddle=smoothstep(.16,.35,z-.517*x)*(1.-smoothstep(.74,1.04,z+.13*x));
    saddle*=smoothstep(-.079,.194,x-.31*z+.251*wash);
    float eyeStripe=exp(-152.*sq(x+.457*z-1.132));
    float shoulder=.814*saddle+.27*eyeStripe+.32*spots;
    float mouth=smoothstep(.995,1.,ink.z)*(1.-smoothstep(.287,.421,z));
    float slits=1.-smoothstep(.011,.029,abs(fract((x+.31*z)*6.29)-.5)*.161);
    gill=slits*smoothstep(.117,.26,z)*(1.-smoothstep(.41,.58,z))
      *smoothstep(-.03,.09,x)*(1.-smoothstep(.67,.827,x))*pale;
    c=mix(inkBlue,milk,max(shoulder,pale*(1.-.41*spots)));
    c=mix(c,vec3(.015,.021,.076),max(mouth,gill));
  } else if(kind<1.5) {
    c=mix(inkBlue,milk,smoothstep(.201,.86,-ink.w));
  } else if(kind>2.5 && kind<3.5) c=vec3(.004,.007,.02);
  c*=.78+.19*grit+.21*wash;
  float gate=sat1(dot(norm,sunSea));
  vec3 lit=c*((.41+.21*norm.y)*(1.-.54*moon)
            +glintColor()*gate*(.92+1.18*lightLace(p)));
  lit+=glintColor()*(.127*rim+.217*pow(sat1(dot(norm,normalize(sunSea+v))),36.));
  lit+=vec3(.038,.689,1.21)*(moon+song*.82)*(.69*spots+.213*rim);
  if(abs(kind-4.)<.25)lit=vec3(2.3);
  gl_FragColor=vec4(medium(p,lit),1.);
}`;

export function makeRays(tide) {
  const g=mantaGeometry();
  const rays=[1,.728].map((s,i)=>{
    const o=tide.draw(g,mantaVertex,mantaSkin);
    o.scale.setScalar(s); o.name='Reef manta '+(i+1); o.rotation.order='YZX';
    return o;
  });
  let now=0;
  function updateRays(t){
    now=t;
    for(let i=0;i<rays.length;i++){
      const o=rays[i],a=t*.122-.22-.42*i,r=8.41+2.14*i;
      o.position.set(-r*Math.sin(a)-.48,-3.89-i*.91+.729*Math.sin(a*2.18+.67*i)-.124*Math.sin(t*1.68),-r*Math.cos(a));
      o.rotation.set(.497*Math.cos(t*.527+i*1.93),Math.PI+a,.123*Math.cos(2.18*a+i*.67),'YZX');
      o.updateMatrixWorld();
    }
  }
  const near=V(),tmp=V();
  function avoidRays(pos){
    for(const o of rays) {
      if(o.position.distanceToSquared(pos)>16)continue;
      o.worldToLocal(near.copy(pos));
      const t=now*1.679+o.position.x*.217;
      let changed=false;
      for(let i=-9;i<=9;i++) {
        const z=i*.297,k=Math.abs(i)/9,bend=ramp(.39,3.21,Math.abs(z));
        const front=1.38-2.38*k*k, aft=-1.26+.331*Math.sin(Math.PI*k);
        const x=limit(near.x,aft,front);
        const a=-Math.sign(z)*(.58*Math.sin(t-bend*1.27+x*.423)+.071)*bend;
        const y=.078*k*k;
        const r=.48-.233*k;
        tmp.set(x,y*Math.cos(a)-z*Math.sin(a),z*Math.cos(a)+y*Math.sin(a));
        const d=near.distanceTo(tmp);
        if(d>=r)continue;
        near.sub(tmp);
        if(d<1e-7)near.set(0,1,0);
        near.setLength(r).add(tmp);changed=true;
      }
      if(changed)pos.copy(near.applyMatrix4(o.matrixWorld));
    }
  }
  updateRays(0);
  return {updateRays,avoidRays};
}
