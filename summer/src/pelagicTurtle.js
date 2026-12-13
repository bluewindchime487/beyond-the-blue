import {V,tau,rng,ramp,mix} from './core.js';
import {Shell} from './pelagicWater.js';

// Clip a local region of the carapace against the neighbouring scute generators.
function carve(poly,a,b) {
  const u=b[0]-a[0],v=b[1]-a[1],h=.5*(u*(b[0]+a[0])+v*(b[1]+a[1]));
  const dst=[];
  for(let i=0;i<poly.length;i++){
    const A=poly[i],B=poly[(i+1)%poly.length];
    const d=u*A[0]+v*A[1]-h,e=u*B[0]+v*B[1]-h;
    if(d<=0)dst.push(A);
    if((d>0)!==(e>0))dst.push([mix(A[0],B[0],d/(d-e)),mix(A[1],B[1],d/(d-e))]);
  }
  return dst;
}
function animal(){
  const shape=new Shell(),{sin,cos,sqrt}=Math,random=rng(687);
  function shell(x,z,lift=0){
    const r=x*x+z*z;
    return [-.095+.792*x,.012+.336*sqrt(Math.max(0,1-r))+.017*x+lift,.569*z*(1+.181*x)];
  }
  shape.patch(30,72,(u,v)=>{
    const b=Math.PI*u, a=tau*v, r=sin(b);
    const [x,y,z]=shell(cos(a)*r,sin(a)*r);
    return [x,u<=.5?y:.012+.17*cos(b)+.02*x,z,1,u,v,cos(b)];
  });
  const centers=[],boundary=[];
  for(let i=0;i<84;i++)boundary.push([.992*cos(tau*i/84),.992*sin(tau*i/84)]);
  for(let i=0;i<5;i++)centers.push([-.728+.36*i,0]);
  for(const sign of [-1,1])for(let i=0;i<4;i++){
    const x=-.548+.366*i;
    centers.push([x,sign*(.519-.29*x*x)]);
  }
  for(let i=0;i<23;i++)centers.push([.909*cos(tau*i/23),.909*sin(tau*i/23)]);
  for(let k=0;k<centers.length;k++) {
    const site=centers[k]; let cell=boundary;
    for(const next of centers)if(next!==site)cell=carve(cell,site,next);
    if(cell.length<3)continue;
    const tint=random();
    // Individual armoured plates. Thin gutters expose the darker shell below.
    shape.patch(6,cell.length*4,(u,v,i,j)=>{
      const side=Math.floor(j/4),w=j/4-side;
      const a=cell[side],b=cell[(side+1)%cell.length], f=.979*u;
      const x=mix(site[0],mix(a[0],b[0],w),f),z=mix(site[1],mix(a[1],b[1],w),f);
      const lift=.002+.022*(1-u**3)+.002*sin(19*u);
      return [...shell(x,z,lift),2,u,k,tint];
    });
  }
  // Flared rim and plastron.
  shape.patch(104,10,(u,v)=>{
    const a=tau*u,b=tau*v,r=.986+.021*cos(b)+.008*cos(23*a);
    const [x,,z]=shell(cos(a)*r,sin(a)*r);
    return [x,.024+.031*sin(b)+.017*x+.005*cos(23*a),z,3,u,cos(b),sin(b)];
  });
  // Soft tissue of the neck and the short, curved beak.
  const head=[
    [.391,-.012,.113,.115],[.54,-.034,.147,.159],[.69,-.021,.125,.144],
    [.794,.011,.137,.147],[.902,.041,.188,.183],[1.01,.052,.199,.191],
    [1.125,.041,.151,.152],[1.198,.017,.098,.106],[1.222,-.002,.056,.061],[1.233,-.02,.002,.003]
  ];
  shape.patch(45,32,(u,v)=>{
    const j=Math.min(head.length-2,Math.floor(u*(head.length-1)));
    const t=u*(head.length-1)-j, s=i=>mix(head[j][i],head[j+1][i],t);
    const a=tau*v;
    return [s(0),s(1)+s(2)*sin(a),s(3)*cos(a),4,u,sin(a),cos(a)];
  });
  for(const sign of [-1,1]) {
    // Raised orbital ring and a two-layer dark, reflective eye.
    shape.patch(27,8,(u,v)=>{
      const a=tau*u,b=tau*v, w=.014;
      const x=1.043+(.069+w*cos(b))*cos(a);
      const y=.096+(.055+w*cos(b))*sin(a);
      return [x,y,sign*(.172+w*sin(b)-.278*(x-1.043)-.243*(y-.096)),5,u,v];
    });
    shape.sphere(1.046,.096,.166*sign,.061,.056,.037,[6],12,18);
    shape.sphere(1.057,.098,.191*sign,.042,.042,.019,[7],10,15);
    shape.sphere(1.072,.116,.209*sign,.009,.008,.004,[8],6,8);
    shape.sphere(1.199,.084,.048*sign,.013,.011,.012,[9],6,8);
    // Swept front wings, smaller steering paddles aft.
    shape.patch(34,22,(u,v)=>{
      const a=tau*v, f=Math.sin(Math.PI*(.96*u+.04))**.621;
      const chord=.199*f+.063*(1-u),depth=.056*f+.027*(1-u);
      return [.403+.076*sin(4.27*u)-.69*u*u+chord*cos(a),-.041-.17*u+.121*sin(4.61*u)+depth*sin(a),
              sign*(.298+.837*u-.176*u*u+.061*cos(a)*u),10,u,cos(a),sin(a)];
    });
    shape.patch(24,18,(u,v)=>{
      const a=tau*v,d=sin(Math.PI*u)**.596;
      return [-.523-.487*u+.055*d*cos(a),-.048-.14*u+.067*sin(a)*d,
              sign*(.219+.192*u+.125*cos(a)*d),11,u,cos(a),sin(a)];
    });
  }
  shape.patch(12,10,(u,v)=>[-.694-.248*u,-.081-.034*u+.044*cos(tau*v)*(1-u),
    .052*sin(tau*v)*(1-u),12,u,v]);
  return shape.mesh();
}
const vertex=/* glsl */`
attribute vec4 pigment;
varying vec3 p,n,coord;
varying vec4 ink;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main() {
  vec3 q=position,N=normal;
  float u=pigment.y,kind=pigment.x;
  if(kind>3.5 && kind<9.5){
    float tilt=.107*sin(clockSea*.773+.78)+song*.176;
    float glance=.153*sin(clockSea*.54+.891);
    vec3 neck=vec3(.594,0.,0.);
    q-=neck;
    q.xy=rot(tilt)*q.xy;N.xy=rot(tilt)*N.xy;
    q.xz=rot(glance)*q.xz;N.xz=rot(glance)*N.xz;
    q+=neck;
  } else if(kind>9.5 && kind<11.5) {
    float s=sign(q.z);
    float t=clockSea*1.658-.613*u+s*.134;
    if(kind<10.5) {
      float flap=s*(-.756*sin(t)+.057);
      vec2 root=vec2(-.027,s*.311);
      q.yz=root+rot(flap)*(q.yz-root);
      N.yz=rot(flap)*N.yz;
      float sweep=s*.196*cos(t-.27);
      root=vec2(.42,s*.311);
      q.xz=root+rot(sweep)*(q.xz-root);
      N.xz=rot(sweep)*N.xz;
    }else{
      q.y+=.071*u*sin(t+s*.379);
      q.z+=.072*u*cos(t-s*.817);
    }
  }
  p=(modelMatrix*vec4(q,1.)).xyz;
  n=mat3(modelMatrix)*N;
  ink=pigment; coord=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const skin=/* glsl */`
varying vec3 p,n,coord;
varying vec4 ink;
vec2 mosaic(vec2 uv) {
  vec2 cell=floor(uv), f=fract(uv);
  float near=4., next=4.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
    vec2 k=vec2(float(i),float(j));
    vec3 m=fract(vec3((cell+k).xyx)*vec3(.1223,.1231,.1183));
    m+=dot(m,m.yzx+19.19);
    vec2 r=k+.153+.689*fract((m.xx+m.yz)*m.zy)-f;
    float d=dot(r,r);
    if(d<near){next=near;near=d;}else if(d<next)next=d;
  }
  return vec2(sqrt(near),sqrt(next)-sqrt(near));
}
void main() {
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-p);
  vec3 honey=vec3(.764,.503,.165),dark=vec3(.059,.105,.046);
  vec3 bone=vec3(.959,.846,.51);
  vec3 local=vec3(coord.xy,abs(coord.z));
  float kind=ink.x;
  vec2 st=local.xz+.51*local.y;
  float blot=field(st*.932),grain=field(st*3.71+.058*blot);
  vec3 c=dark;
  if(kind<1.5) {
    c=mix(vec3(.113,.057,.029),bone,smoothstep(.05,.43,-ink.w));
    c*=.76+.27*grain;
  }else if(kind<2.5){
    float edge=ink.y;
    float ribs=sin(39.*edge+blot*3.1);
    float amberBand=smoothstep(.267,.82,ink.w*.54+blot*.36+grain*.32);
    c=mix(vec3(.044,.156,.086),vec3(.495,.241,.047),amberBand);
    c*=.681+.427*grain+.301*blot+.109*ribs;
    c=mix(c,honey,.792*smoothstep(.82,.989,edge));
    if(ink.z>12.5)c=mix(c,honey,.293);
  }else if(kind<3.5){
    c=mix(bone,honey,.5+.5*sin(23.*turn*ink.y));
  }else if(kind<4.5 || kind>9.5) {
    vec2 scaleUV=kind<4.5?local.xy+vec2(.073,.316)*local.z:st;
    vec2 cell=mosaic(scaleUV*13.279);
    float seam=1.-smoothstep(.031,.117,cell.y);
    c=mix(dark,vec3(.267,.338,.106),grain);
    c=mix(c,bone,seam*.81);
    float underside=kind<4.5?local.y-.012:ink.w;
    c=mix(c,bone,1.-smoothstep(-.096,-.047,underside));
    if(kind<4.5){
      float bill=smoothstep(1.072,1.219,local.x);
      c=mix(c,honey,bill*.79);
      float mouth=abs(local.y+.038+.053*sin((local.x-.969)*10.)*.326);
      c=mix(c,dark*.314,(1.-smoothstep(.002,.012,mouth))*smoothstep(.969,1.074,local.x));
    }
  }else if(kind<5.5)c=mix(dark,honey,.316);
  else if(kind<6.5)c=vec3(.395,.211,.039);
  else c=vec3(.003,.007,.009);
  float direct=sat1(dot(N,sunSea)),rim=pow(1.-sat1(dot(N,V)),3.);
  float lace=lightLace(p);
  vec3 lit=c*((.516+.161*N.y)*(1.-moon*.762)+glintColor()*direct*(.831+.846*lace));
  float spec=pow(sat1(dot(N,normalize(V+sunSea))),63.);
  lit+=glintColor()*(.119*rim+.291*spec);
  lit+=vec3(.049,.812,1.342)*(moon+song*.79)*(.25*rim+.279*smoothstep(.908,.997,ink.y));
  if(abs(kind-8.)<.1)lit=vec3(2.7);
  gl_FragColor=vec4(medium(p,lit),1.);
}`;

export function makeTurtle(tide){
  const turtle=tide.draw(animal(),vertex,skin);
  turtle.name='Green sea turtle • thirty-six shell plates';
  turtle.rotation.order='YZX';
  const probe=V();
  function swim(t) {
    const theta=.091+t*.127;
    turtle.position.set(5.313*Math.cos(theta),-5.66+.781*Math.sin(1.826*theta)+.054*Math.sin(t*1.627),5.41*Math.sin(theta));
    turtle.rotation.set(-.347+.281*Math.sin(t*.714),-Math.PI/2-theta,
      .101*Math.cos(theta*1.826)+.069*Math.sin(t*1.653),'YZX');
    turtle.updateMatrixWorld();
  }
  swim(0);
  function avoidTurtle(pos){
    if(turtle.position.distanceToSquared(pos)>2.69)return;
    turtle.worldToLocal(probe.copy(pos));
    let touch=false;
    for(const [x,r] of [[0,.73],[-.48,.539],[.427,.619],[.945,.419]]) {
      const dx=probe.x-x,dy=probe.y*1.36,dz=probe.z;
      const d=Math.hypot(dx,dy,dz);
      if(d<r){
        if(d<.0001)probe.y=r;
        else probe.set(x+dx*r/d,dy*r/(d*1.36),dz*r/d);
        touch=true;
      }
    }
    if(touch)pos.copy(probe.applyMatrix4(turtle.matrixWorld));
  }
  return {swim,avoidTurtle,turtle};
}
