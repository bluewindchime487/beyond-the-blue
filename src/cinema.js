import {createOptics} from './optics.js';
import * as T from 'three';
import {V,col,ramp,limit,mix,UP} from './core.js';
export function createCinema(renderer,camera,scene,sea){
 const half=!!renderer.extensions.get('EXT_color_buffer_float')&&renderer.capabilities.isWebGL2;
 const rt=(w,h,depth=true)=>new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth});
 const image=rt(4,4),reflection=rt(2,2),glow=rt(1,1,false),wide=rt(1,1,false),diffusion=rt(1,1,false);
 const optics=createOptics(camera,image,half);
 const mirror=new T.PerspectiveCamera(),skyUV=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 function size(w,h,q){
   let ms=half&&q>0?Math.min(q>=2?4:2,renderer.capabilities.maxSamples):0;
   if(ms!==image.samples){image.dispose();image.samples=ms}
   image.setSize(w,h);
   let k=[.29,.42,.58,.86][q];reflection.setSize(Math.ceil(w*k),Math.ceil(h*k));
   glow.setSize(Math.ceil(w/4),Math.ceil(h/4));wide.setSize(Math.ceil(w/16),Math.ceil(h/16));
   diffusion.setSize(Math.ceil(w/3),Math.ceil(h/3));
 }
 const fs=(extra)=>new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{pic:{value:image.texture},b1:{value:glow.texture},b2:{value:wide.texture},ps:{value:new T.Vector2()},sunpos:{value:V()},air:{value:V()},grain:{value:0},dimmer:{value:1}},
  vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D pic,b1,b2;uniform vec2 ps;uniform vec3 sunpos,air;uniform float grain,dimmer;
  vec3 blur(sampler2D tex,vec2 stepUV){
   vec3 c=texture2D(tex,v).rgb*4.;
   for(int i=0;i<4;i++){
     vec2 q=vec2((i==0||i==1)?1.:-1.,(i==1||i==2)?1.:-1.);
     c+=texture2D(tex,v+stepUV*q).rgb*1.75;
     c+=texture2D(tex,v+stepUV*q*vec2(2.17,.59)).rgb*.56;
     c+=texture2D(tex,v+stepUV*q*vec2(.59,2.17)).rgb*.56;
   }
   return c/15.48;
  }
  `+extra
 });
 const highlights=fs(`void main(){
   vec3 a=blur(pic,ps*1.34);
   float lum=dot(a,vec3(.2126,.7152,.0722));
   gl_FragColor=vec4(a*smoothstep(.48,1.1,lum),1.);
 }`);
 const softness=fs('void main(){gl_FragColor=vec4(blur(b1,ps*1.78),1.);}');
 // The two out-of-focus highlights have no high-frequency content.
 // Integrating the optical blur here keeps the full-resolution pass small.
 const halo=fs(`void main(){
    vec3 b=blur(b1,ps*5.4);
    vec3 bloom=blur(b2,ps*23.2);
    gl_FragColor=vec4(b*.114+bloom*vec3(.112,.107,.109),1.);
 }`);
 const final=fs(optics.apply+`
  uniform sampler2D radiance;
  vec3 compress(vec3 c){
    vec3 e=max(vec3(0.),c-.752);return min(c,.752)+.254*(1.-exp(-e*3.93));
  }
  void main(){
    vec3 c=texture2D(pic,v).rgb*cavity(v)+ghosts(v)+beaconLight(v);
    c+=texture2D(radiance,v).rgb;
    vec2 xy=v-.5;float att=dot(xy,xy);
    c*=1.024-.221*att;
    c+=vec3(.003,.009,.017)*exp(-15.*c.g);
    c*=mix(vec3(1.),vec3(1.048,1.016,.98),air.y);
    c=max(vec3(0.),c*1.034-.012);
    float l=dot(c,vec3(.22,.66,.12));
    c=mix(vec3(l),c,1.056);
    c=compress(max(vec3(.0),c));
    c=pow(c,vec3(.981));
    gl_FragColor=vec4(c*dimmer,1.);
    #include <colorspace_fragment>
    float vNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+grain));
    gl_FragColor.rgb+=.0048*(vNoise-.5)*dimmer;
  }`);
 Object.assign(final.uniforms,optics.w,{radiance:{value:diffusion.texture}});
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Mesh(new T.PlaneGeometry(2,2),final);
 screen.frustumCulled=false;
 const dir=V(),p=V(),waterLine=new T.Plane(),clip=new T.Vector4(),farCorner=new T.Vector4();
 function reflect(state){
  mirror.position.copy(camera.position);mirror.position.y*=-1;
  camera.getWorldDirection(dir);dir.y*=-1;
  mirror.up.copy(UP).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
  mirror.lookAt(p.copy(mirror.position).add(dir));
  mirror.near=camera.near;mirror.far=camera.far;mirror.aspect=camera.aspect;mirror.fov=camera.fov+2;
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
  skyUV.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  // Use the mirrored water plane as the near plane; submerged pier feet must never appear above their reflection.
  waterLine.set(UP,.043).applyMatrix4(mirror.matrixWorldInverse);
  const cp=waterLine.normal;
  clip.set(cp.x,cp.y,cp.z,waterLine.constant);
  farCorner.set(Math.sign(cp.x),Math.sign(cp.y),1,1).applyMatrix4(mirror.projectionMatrixInverse);
  if(clip.dot(farCorner)>.00005){
   clip.multiplyScalar(2./clip.dot(farCorner));
   const e=mirror.projectionMatrix.elements;e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1.;e[14]=clip.w;
  }
  sea.mesh.visible=false;
  renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
  renderer.shadowMap.autoUpdate=true;
  sea.mesh.visible=true;
  state.reflection=reflection.texture;state.reflectionMatrix=skyUV;
 }
 function quad(mat,dst,w,h){screen.material=mat;mat.uniforms.ps?.value.set(1/w,1/h);renderer.setRenderTarget(dst);renderer.render(screen,ortho)}
 let frames=0;
 function render(s){
  camera.updateMatrixWorld();
  const {width:w,height:h}=image;
  if(s.quality!==0||frames%2===0||s.force)reflect(s);
  sea.update(s);
  renderer.setRenderTarget(image);renderer.render(scene,camera);
  optics.render(s,quad);
  quad(highlights,glow,w,h);
  quad(softness,wide,glow.width,glow.height);
  quad(halo,diffusion,w,h);
  final.uniforms.dimmer.value=s.dimmer??1;
  final.uniforms.air.value.set(s.daylight,s.warmth,0);
  final.uniforms.grain.value=(s.time*.1331)%1;
  quad(final,null,w,h);frames++;
 }
 return {render,size,half,image};
}
export function lighting(scene){
 let hemi=new T.HemisphereLight(0xe5f5ff,0xadafc4,1.9),sun=new T.DirectionalLight(0xffedcd,2.4);
 scene.add(hemi,sun,sun.target);
 sun.castShadow=true;
 sun.shadow.bias=-.00021;sun.shadow.normalBias=.044;sun.shadow.radius=2;
 Object.assign(sun.shadow.camera,{near:.5,far:320,top:62,bottom:-62,left:-62,right:62});
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.camera.updateProjectionMatrix();
 let anchor=V(),light=V(),center=V(),shDir=V(),shUp=V(),shX=V();
 const colors=[['#bcf0fa','#ffd996','#e49587'],['#abdce9','#ffd397','#787799'],['#e6f6ff','#ffdfd0','#8194d6'],['#b6c1d0','#ce9d83','#716d96'],['#fff1d3','#ffad67','#879cdf']].map(k=>k.map(col));
 const sunVectors=[V(.42,.63,.72).normalize(),V(-.47,.115,.89).normalize(),V(-.62,-.223,.81).normalize()];
 return function(s){
  s.cascade=sun.shadow;
  const n=s.quality===3?4096:s.quality===0?1024:2048;
  if(sun.shadow.mapSize.x!==n){
   sun.shadow.map?.setSize(n,n);sun.shadow.mapSize.set(n,n);sun.shadow.needsUpdate=true;
  }
  sun.shadow.normalBias=s.quality===3?.023:.044;sun.shadow.bias=s.quality===3?-.000121:-.00021;
  const t=s.solar;let a=ramp(0,1,t),b=ramp(1,2,t);
  const color=(o,k)=>o.copy(colors[k][0]).lerp(colors[k][1],a).lerp(colors[k][2],b);
  s.daylight=1.-.26*a-.74*b;s.warmth=a*(1.-b);
  s.sun.copy(sunVectors[0]).lerp(sunVectors[1],a).lerp(sunVectors[2],b).normalize();
  s.sun.x+=.022*Math.sin(s.time*.063)*s.daylight;s.sun.z+=.012*Math.sin(s.time*.073)*s.daylight;s.sun.normalize();
  color(s.horizon,0);color(s.fog,1);color(hemi.color,2);color(hemi.groundColor,3);color(sun.color,4);
  s.density=.000765+.00018*a+.00004*b;
  scene.fog.color.copy(s.fog);scene.fog.density=s.density;
  let drift=Math.sin(s.time*.33)*.023+Math.cos(.081*s.time)*.054;
  const front=Math.sin(.0157*s.camera.position.x+.022*s.camera.position.z-s.time*.241)
             +.77*Math.cos(-.027*s.camera.position.x+.0112*s.camera.position.z-s.time*.123);
  const cloud=ramp(-.82,-1.63,front);
  hemi.intensity=(1.94-.43*a-.25*b)*(1.-.039*cloud);
  sun.intensity=(2.59-.29*a-1.45*b)*(1.+drift-.21*cloud*s.daylight);
  const cam=s.camera;
  cam.getWorldDirection(anchor);anchor.multiplyScalar(s.cabin?16:28).add(cam.position);anchor.y=Math.min(anchor.y,20);
  if(s.mode==='follow')anchor.lerp(s.focus,.67);
  if(s.cabin)anchor.copy(s.focus);
  shDir.copy(s.sun);shDir.y=Math.max(.21,shDir.y);shDir.normalize();
  shX.crossVectors(UP,shDir).normalize();shUp.crossVectors(shDir,shX);
  const grid=124/sun.shadow.mapSize.width;
  center.copy(anchor);
  center.addScaledVector(shX,Math.round(anchor.dot(shX)/grid)*grid-anchor.dot(shX));
  center.addScaledVector(shUp,Math.round(anchor.dot(shUp)/grid)*grid-anchor.dot(shUp));
  sun.target.position.copy(center);
  sun.position.copy(center).addScaledVector(shDir,155);
 };
}
