import * as T from 'three';
import {V,UP,col,ramp,rng,standard,canvasTex,tau,limit,Batch,fbm,noise,mix} from './core.js';
import {natural,rockMaterial} from './quarry.js';
export const windows=[-64.5,-76.5,-85.5,-97.5];
export const positions=[[-1,-60.63],[1,-69.54],[-1,-72.72],[1,-81.34],[-1,-90.43],[1,-93.27],[-1,-102.03]];
export const moon={value:1},sunset={value:0},time={value:0};
export function passageStone(key,gate=false){
 const m=rockMaterial(key,gate?.82:.683);m.side=T.DoubleSide;
 m.roughness=gate?.961:.71;
 m.onBeforeCompile=p=>{
   p.uniforms.age=time;p.uniforms.moon=moon;p.uniforms.sunset=sunset;
   p.vertexShader='varying vec3 archPos;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     archPos=(modelMatrix*vec4(position,1.)).xyz;
     archPos=vec3((archPos.z-1.35)/1.765,(archPos.y-6.019)/1.275+18.,39.-archPos.x);
     vec2 st=(abs(archPos.x)>2.8 && archPos.y<20.22)?vec2(archPos.z,sign(archPos.x)*(4.9637+20.31-archPos.y)):vec2(archPos.z,atan(archPos.x,archPos.y-20.31)*3.16);
     ${gate?'st=archPos.xy+vec2(.22,.47)*archPos.z;':''}
     vMapUv=vNormalMapUv=st*${gate?'.237':'.284'};
   `);
   p.fragmentShader='varying vec3 archPos;uniform float age,moon,sunset;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=archPos;
   float D=abs(v.z+81.);
   float occ=1.-smoothstep(20.7,25.,D);
   float side=v.x;
   float wall=abs(side);
   float under=smoothstep(0.,.65,v.y-18.);
   float k=0.;
   vec3 pigment=diffuseColor.rgb*mix(1.2,1.05,moon);
   ${positions.map(([sg,z])=>`{vec3 d=v-vec3(${(2.895*sg).toFixed(3)},19.76,${z.toFixed(2)});k+=1./(.22+1.98*dot(d,d));}`).join('\n')}
   float light=0.;
   ${windows.map((z,i)=>`{
     float z=v.z-(${z})+.26*(23.-v.y);
     float x=v.x-(${i%2?'-.396':'.393'})*(23.-v.y);
     light+=exp(-.45*z*z-.17*x*x);
   }`).join('\n')}
   float glare=clamp(.18+.61*dot(normal,normalize(vec3(.7,1.,.5))),.073,.79);
   float r=sin(5.11*v.z-1.2*age+sin(3.4*v.x+4.6*v.y+.55*age));
   float wave=.46+.156*cos(v.z*4.24+age+r*1.58)+.228*sin(4.453*v.y+.648*age+.79*r)+.158*r;
   float flash=pow(clamp(wave,0.,1.),8.);
   vec3 blue=vec3(.118,.73,.91);
   vec3 gold=vec3(1.333,.419,.074);
   vec3 daylight=mix(vec3(.31,.47,.75),vec3(1.18,1.31,1.07),moon)*mix(vec3(1.),vec3(1.056,.77,.52),sunset);
   vec3 damp=mix(vec3(.137,.265,.382),vec3(.16,.24,.277),under);
   vec3 wallLight=damp*(.65+.45*moon)+k*gold*.606+light*daylight*1.11;
   float feather=exp(-.89*max(.0,v.y-18.));
   wallLight+=blue*(.22+.423*light+.57*flash)*feather;
   vec3 interior=pigment*wallLight+vec3(.014,.031,.054)*light;
   outgoingLight=mix(outgoingLight,interior,occ);
   outgoingLight+=k*gold*.028;
   outgoingLight*=mix(.67,1.,under);
   ${gate?'outgoingLight*=vec3(1.21,1.22,1.07);':''}
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>key;
 return m;
}
export function makeVaultLight(parent,ctx){
 const R=rng(534),glass=standard({vertexColors:false,color:0xdba25e,emissive:0xffb558}),steel=rockMaterial('lamp',1.);
 steel.color.setHex(0xb2946e);steel.roughness=.436;steel.metalness=.38;
 steel.emissive.setHex(0x231914);
 glass.onBeforeCompile=p=>{
  p.fragmentShader=p.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 vn=normalize(vViewPosition);
   float glassAngle=clamp(dot(normal,vn),0.,1.);
   vec3 view=normalize(vViewPosition);
   vec3 R=reflect(-view,normal);
   float h=pow(abs(dot(normalize(vec3(.59,.58,.32)),R)),22.);
   float bands=pow(max(0.,1.-abs(normal.y)),9.);
   outgoingLight=vec3(1.56,.625,.195)*(.37+glassAngle*.63)*(.78+.46*bands)+vec3(1.,.79,.56)*h*.66;
   #include <opaque_fragment>`);
 };
 const halo=canvasTex(128,128,g=>{let b=g.createRadialGradient(64,64,0,64,64,64);b.addColorStop(0,'#fff2c3');b.addColorStop(.12,'#ffbc647e');b.addColorStop(.44,'#fd871530');b.addColorStop(1,'#f1753600');g.fillStyle=b;g.fillRect(0,0,128,128)});
 let mat=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.47});
 const lamps=[];
 function lamp(x,y,z,a,scale){
    const root=new T.Group();parent.add(root);root.rotation.y=a;root.position.set(x,y,z);root.scale.set(scale*(Math.abs(x)<3.4?1:.721),scale,scale);
    for(let j of [0,1]){
     const body=new T.Mesh(natural('industrial_wall_lamp',j),j?glass:steel);
     root.add(body);body.name='Salt air • wall light';body.receiveShadow=true;
    }
    const glow=new T.Sprite(mat);glow.position.set(0,0,.175);glow.scale.setScalar(1.403);glow.renderOrder=18;root.add(glow);
    lamps.push(root);
 }
 for(const [sg,z]of positions)lamp(3.12*sg,19.64,z,-sg*1.5708,1.34);
 for(let f of [-1,1])for(let s of [-1,1])lamp(s*3.65,19.72,-81+f*24.591,f>0?0:Math.PI,1.61);
 const scapes=[],roots=rockMaterial('roots',.77),creek=rockMaterial('boulders',.53);
 roots.side=T.DoubleSide;roots.color.setHex(0xc5af7f);
 for(let [j,z] of windows.entries()){
   for(let i=0;i<2;i++){
     let s=i===0?-1:1,ob=new T.Mesh(natural('root_cluster_01'),roots);
     ob.scale.set(.617,.433,.37);ob.position.set(s*1.96,23.27,z+.056);ob.rotation.set(Math.PI,i*.58+Math.PI/2,s*.245);
     parent.add(ob);
   }
 }
 const greens=new Batch(),trunks=new Batch(),boulders=[];
 const moss=[0x397a36,0x90bc46,0xb8d23b,0x739a3e,0x2e8144];
 function twine(x,y,z,n,len){
   const phase=R()*tau;
   let last=V(x,y,z),p=V();
   for(let k=1;k<=n;k++){
    const f=k/n,a=phase+f*4.9;
    p=V(x+Math.cos(a)*f*.257,y-f*len,z+.123*Math.sin(a)*f);
    trunks.pole(last,p,.016*(1-f)+.002,.013*(1-f)+.001,0x595d25,4,false);
    let w=.063+R()*.088,u=R()*tau;
    const axis=V(w*Math.cos(u),-.039-w*R()*.233,Math.sin(u)*w);
    const perp=V(-axis.z,.019,axis.x).multiplyScalar(.57);
    let tip=p.clone().addScaledVector(axis,1.76);tip.y-=.054;
    let l=p.clone().add(axis).add(perp),r=p.clone().add(axis).sub(perp),mid=tip.clone().lerp(p,.53);mid.y+=.034;
    let c=moss[Math.floor(R()*5)];
    greens.tri(p,l,mid,c,.5,.9,1).tri(mid,l,tip,c,1,.9,1.14).tri(mid,tip,r,c,.74,1.12,.82).tri(p,mid,r,c,.5,.7,.8);
    last=p;
   }
 }
 for(let z of windows){
   for(let s of [-1,1])for(let j=0;j<22;j++)twine(s*(1.32+R()*.38),23.41,z+(R()-.5)*2.7,7+Math.floor(R()*11),.4+R()**2*2.24);
 }
 for(let i=0;i<2;i++)for(let j=0;j<27;j++){
   let a=R()*3.14-1.57;
   if(Math.abs(a)<.183)continue;
   twine(Math.sin(a)*3.76,20.31+Math.cos(a)*3.96,i?-105.491:-56.5,7+Math.floor(R()*8),.26+R()*.97);
 }
 for(let i=0;i<38;i++){
   let s=i%2?1:-1,z=-57.36-R()*47,sz=.14+.32*R()**2;
   let o=new T.Mesh(natural('rock_moss_set_01',i%6),creek);
   o.position.set(s*(2.64+R()*.3),17.998,z);
   o.scale.set(sz*.69,sz*(.37+R()*.673),sz);o.rotation.y=R()*2;
   parent.add(o);boulders.push(o);
 }
 const leaf=standard({side:T.DoubleSide,emissive:0x192209}),body=standard();
 greens.send(parent,leaf,true,true);trunks.send(parent,body,true,true);
 const shafts=makeRays(parent);
 return s=>{
  time.value=s.time;sunset.value=s.warmth;moon.value=s.daylight;
  glass.emissiveIntensity=1.56+.386*(1.-s.daylight);
  mat.opacity=.393-.151*s.daylight;
  for(let o of lamps)o.visible=o.getWorldPosition(V()).distanceTo(s.camera.position)<65;
  for(let o of boulders)o.visible=o.getWorldPosition(V()).distanceTo(s.camera.position)<20;
  shafts(s);
 };
}
// Integrate shafts as staggered sections through a sheared cylinder. In the
// median section the view of the stone stops the ray behind the observer.
function makeRays(parent){
 let xyz=[],indexes=[],co=[];
 const n=14;
 for(let [i,z]of windows.entries()){
   const dir=i%2?-1:1;
   for(let j=0;j<n;j++){
    const phase=j/(n-1)*2.-1.,w=1.16*Math.sqrt(1.01-phase*phase),b=xyz.length/3;
    for(const [h,e]of [[0,-1],[0,1],[1,1],[1,-1]]){
     xyz.push(.19+dir*h*2.226+e*w*(1.+h*.39),23.58-h*5.533,z+phase*1.13-h*1.961);
     co.push(e,phase,h);
    }
    indexes.push(b,b+1,b+2,b,b+2,b+3);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('seed',new T.Float32BufferAttribute(co,3));g.setIndex(indexes);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:{sunset,time,moon},vertexShader:`attribute vec3 seed;varying vec3 where,st;void main(){where=(modelMatrix*vec4(position,1.)).xyz;st=seed;gl_Position=projectionMatrix*viewMatrix*vec4(where,1.);}`,
 fragmentShader:`varying vec3 st,where;uniform float sunset,moon,time;
  void main(){
    float d=distance(cameraPosition,where);
    float k=clamp(1.-dot(st.xy,st.xy),0.,1.);
    float ray=st.x+.14*st.z+.053*sin(st.y*5.+time*.63);
    float bands=.66+.32*sin(ray*17.+.36*time)+.22*sin(53.*ray-.92*time);
    float fade=exp(-2.47*st.z);
    vec3 warm=mix(vec3(.212,.707,1.18),vec3(1.,1.,.81),moon);
    warm=mix(warm,vec3(1.47,.846,.386),sunset);
    float v=k*fade*(.73+.793*bands)*smoothstep(.31,4.16,d);
    gl_FragColor=vec4(warm*v*.073*(.53+.56*moon),1.);
  }`});
 m.forceSinglePass=true;
 let o=new T.Mesh(g,m);parent.add(o);o.renderOrder=7;
 return s=>{o.visible=s.camera.position.x>75&&s.camera.position.x<166&&Math.abs(s.camera.position.z-1.35)<10};
}
