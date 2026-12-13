// Small-scale indirect light loss. Reconstruct view-space positions from
// the resolved depth attachment. Sample only surfaces facing the local
// hemisphere. Nearest-depth bilateral weights keep the horizon luminous.
import * as T from 'three';
export function createOptics(camera,image,half){
 const hasDepth=!!half;
 if(hasDepth)image.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
 const ao=new T.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
   type:half?T.HalfFloatType:T.UnsignedByteType,format:half?T.RGFormat:T.RGBAFormat});
 const w={zBuf:{value:image.depthTexture||null},invSize:{value:new T.Vector2()},invF:{value:new T.Vector2()},
 depthPlanes:{value:new T.Vector2(camera.near,camera.far)},contactMap:{value:ao.texture},
 useAO:{value:0},sensor:{value:new T.Vector2()},sunFilm:{value:new T.Vector3()},lamp:{value:new T.Vector4()},lampDirection:{value:new T.Vector3()}};
 const header=/* glsl */'uniform sampler2D zBuf;uniform vec2 invSize,invF,depthPlanes;float dist(vec2 q){float z=textureLod(zBuf,q,0.).x;return depthPlanes.x/(1.-z+z*depthPlanes.x/depthPlanes.y);}';
 const indirect=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:{zBuf:w.zBuf,invSize:w.invSize,invF:w.invF,depthPlanes:w.depthPlanes},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:header+/* glsl */`varying vec2 p;
  vec3 pos(vec2 v){return vec3((v*2.-1.)*invF,-1.)*dist(v);}
  vec3 edge(vec3 P,vec2 v,vec2 h){vec3 x=P-pos(v-h),y=pos(v+h)-P;return abs(x.z)<abs(y.z)?x:y;}
  void main(){
   vec2 v=(floor(p/invSize)+.5)*invSize;
   vec3 P=pos(v);float D=-P.z;
   if(D>212.){gl_FragColor=vec4(0.,D,0.,1.);return;}
   vec3 B=edge(P,v,vec2(0.,invSize.y)),A=edge(P,v,vec2(invSize.x,0.));
   vec3 N=normalize(cross(A,B)+vec3(.0,.0,.000000001));
   N=mix(N,normalize(-P),.049);
   float radius=clamp(.202+.088*D,.129,3.89);
   float a=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   vec2 walk=vec2(cos(a),sin(a));float lost=0.;
   float scale=clamp(radius*.486/(D*invF.y),4.*invSize.y,.104);
   for(int i=0;i<15;i++){
     float f=(float(i)+1.)*(1./15.);vec2 tap=walk*scale*(.076+.924*f*f);
     tap.x*=invSize.x/invSize.y;vec2 pt=(floor((v+tap)/invSize)+.5)*invSize;
     vec3 d=pos(pt)-P;float l2=max(.00000036,dot(d,d));
     float angle=max(0.,(dot(d,N)-(.00042+.00039*D))*inversesqrt(l2)-.051);
     float mask=max(0.,1.-l2/(radius*radius));lost+=angle*mask*mask;
     walk=mat2(-.737369,-.67549,.67549,-.737369)*walk;
   }
   lost=clamp(lost*(1./9.),0.,.655)*(1.-smoothstep(76.,212.,D));
   gl_FragColor=vec4(lost,D,.0,1.);
  }`
 });
 const apply=header+/* glsl */`uniform sampler2D contactMap;uniform float useAO;uniform vec2 sensor;uniform vec3 sunFilm;uniform vec4 lamp;uniform vec3 lampDirection;
 vec3 cavity(vec2 p){
  if(useAO<.01)return vec3(1.);
  float z=dist(p);if(z>211.)return vec3(1.);
  vec2 o=p*sensor-.5,t=fract(o);vec2 pixel=floor(o)+.5;
  float sum=.015,loss=.0;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){
   vec2 k=vec2(float(x),float(y));vec2 hit=textureLod(contactMap,(pixel+k)/sensor,0.).rg;
   vec2 r=1.-abs(k-t);float W=(.117+r.x*r.y)*exp2(-abs(hit.g-z)/(.008+.0052*z));
   loss+=W*hit.r;sum+=W;
  }
  return 1.-vec3(.785,.702,.61)*loss/sum;
 }
 // Integrate a turning lighthouse beam in view space. A depth test truncates the chord
 // at the foreground crossing so that sea stacks, window frames and rails mask it.
 vec3 beaconLight(vec2 v){
  if(lamp.w<=.001)return vec3(0.);
  vec3 view=vec3((2.*v-1.)*invF,-1.);
  float len=length(view),depth=dist(v)*len;
  vec3 D=view/len,L=lamp.xyz,A=lampDirection;
  float align=dot(D,A),along=dot(L,A),proj=dot(D,L);
  float q=max(.002,1.-align*align);
  float t=(proj-align*along)/q;
  float axis=clamp(t*align-along,0.,208.);
  vec3 target=L+A*axis;
  float nearZ=clamp(dot(target,D),0.,depth);
  vec3 sep=target-D*nearZ;
  float width=.64+axis*.056;
  float rho=dot(sep,sep)/(width*width);
  float attenuation=(1.-smoothstep(33.,205.,axis))*exp(-.0043*axis);
  float halo=(exp(-1.6*rho)+.134*exp(-.197*rho))*attenuation;
  halo*=smoothstep(.36,5.,axis)*(.76+.31*inversesqrt(q+.067));
  float aimed=pow(max(0.,-align),178.);
  float dL=length(L-D*clamp(proj,.0,depth));
  float glow=exp(-.50*dL)*(.132+1.34*aimed)+.031*exp(-.094*dL);
  return lamp.w*vec3(1.,.809,.488)*(glow+halo*(.09+.254*aimed));
 }
 vec3 ghosts(vec2 v){
  if(sunFilm.z<.005)return vec3(0.);
  vec2 l=sunFilm.xy;vec2 stretch=vec2(invSize.y/invSize.x,1.);
  float flux=smoothstep(.85,1.94,textureLod(b1,l,0.).r)*sunFilm.z;
  vec2 d=(v-l)*stretch,q=(v-.5)*stretch,p=(l-.5)*stretch;
  float rim=length(q+p*.51),a=length(q+p*.34),b=length(q+p*.64);
  vec3 g=vec3(.061,.093,.076)*exp(-344.*b*b);
  g+=vec3(.037,.032,.011)*(1.-smoothstep(.063,.068,a));
  g+=vec3(.005,.031,.057)*exp(-83.*abs(rim-.079));
  float w=abs(d.y+.012*d.x);
  g+=vec3(.142,.071,.03)*exp(-w*197.-abs(d.x)*4.7);
  g+=vec3(.088,.049,.031)*exp(-3.28*length(d));
  return flux*g;
 }
`;
 const local=new T.Vector3(),origin=new T.Vector3(-6,39.25,333);
 function render(s,quad){
  const f=camera.projectionMatrix.elements;
  w.useAO.value=hasDepth&&s.quality>=2?1:0;
  w.invSize.value.set(1/image.width,1/image.height);
  w.invF.value.set(1/f[0],1/f[5]);
  local.copy(origin).applyMatrix4(camera.matrixWorldInverse);
  const len=local.length();
  const visibilityLamp=!s.dive&&hasDepth&&s.quality>0?Math.max(0,Math.min(1,(820-len)/390,(len-8)/17))*(1.-s.daylight)**1.65:0;
  w.lamp.value.set(local.x,local.y,local.z,visibilityLamp);
  const beam=.974+s.time*.524;
  w.lampDirection.value.set(Math.cos(beam),-.044,Math.sin(beam)).transformDirection(camera.matrixWorldInverse);
  local.copy(camera.position).addScaledVector(s.sun,4560).project(camera);
  let visibility=s.dive||local.z>1||s.sun.y<.008?0:Math.min(1,Math.max(0,(1.-Math.max(Math.abs(local.x),Math.abs(local.y)))*9));
  w.sunFilm.value.set(.5+.5*local.x,.5+.5*local.y,visibility*(.54+.38*s.warmth));
  if(w.useAO.value){
   ao.setSize(Math.ceil(image.width/2),Math.ceil(image.height/2));w.sensor.value.set(ao.width,ao.height);
   quad(indirect,ao);
  }else ao.setSize(4,4);
 }
 return {w,apply,render};
}
