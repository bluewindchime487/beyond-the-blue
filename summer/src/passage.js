import * as T from 'three';
import {V,UP,col,mix,ramp,label,Batch,canvasTex,noise,rng,standard,fbm,tau,limit} from './core.js';
import {passageGate} from './passageGate.js';
import {passageWindow} from './passageWindow.js';
import {makeVaultLight,passageStone,windows} from './skylights.js';
import {makeRoofGardens} from './roofGardens.js';
import {stoneDetail,portalBatch,vaultPlants,lensScale} from './passageDetail.js';
import {passageSpan} from './passageSpan.js';
import {sculpture,localFrame} from './craft.js';

function wetfloor(scene){
 const u={now:{value:0},motion:{value:V()},eye:{value:new T.Matrix4()},vault:{value:null},night:{value:0},lastStep:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,
 vertexShader:`varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform sampler2D vault;uniform mat4 eye;uniform vec3 motion;
 uniform float now,night,lastStep;
 float h(vec2 v){v=fract(v*.1712);v+=dot(v,v.yx+43.72);return fract(v.x*v.y*12.67);}
 float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){
   float t=now;
   vec2 st=vec2((p.z+1.51),39.-p.x);
   vec2 stepVec=st-vec2((motion.z+1.51),39.-motion.x);
   float d=length(stepVec),a=t-lastStep;
   float wave=sin((d-1.8*a)*26.)*exp(-pow(abs(d-a*1.8)*3.1,2.))*max(0.,1.-a*.68);
   vec2 st2=st*vec2(3.322,4.87);
   float g=n(st2*.8+vec2(.65,-1.423)*t);
   vec2 slope=vec2(g-.5,n(st2*.7-vec2(.53,.99)*t)-.5);
   slope+=.47*(n(st2*2.44-t*.83)-.5);
   slope+=stepVec/max(d,.02)*wave;
   vec4 refl=eye*vec4(p,1.);
   vec2 uv=refl.xy/refl.w;
   float edge=smoothstep(.0,.05,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   float depth=length(p-cameraPosition);
   vec3 m=texture2D(vault,clamp(uv+slope*vec2(.009,.019)*min(1.,10./depth),vec2(.002),vec2(.998))).rgb;
   float fresnel=pow(1.-abs(normalize(p-cameraPosition).y),2.);
   vec3 c=mix(vec3(.013,.078,.12),m*(vec3(.56,.94,1.02)),edge*(.44+.44*fresnel));
   vec2 stone=vec2(st.x*1.03,st.y*1.86);
   stone.x+=mod(floor(stone.y),2.)*.5;
   float grout=step(min(abs(fract(stone).x-.5),.5),.03);
   float tile=.21+.44*h(floor(stone));
   c+=vec3(.02,.039,.058)*tile*(1.-fresnel);
   float dots=pow(n(st*34.),15.)*(.16+.16*g);
   c+=vec3(.15,.81,.94)*dots*(1.-fresnel);
   float dz=min(abs(abs(st.y+81.)-4.5),abs(abs(st.y+81.)-16.5));
   float sky=exp(-.438*dz*dz);
   float lens=pow(1.-abs(sin(3.*st.x+.642*t+sin(4.*st.y+.95*t)+n(4.63*st+vec2(.59*t,-.28*t))*1.43)),12.);
   c=mix(c,c*vec3(.69,.82,.888),.63);
   c+=sky*vec3(.053,.31,.252)*(.49+.61*g+.496*lens)*(1.-.6*night);
   c+=vec3(.093,.319,.28)*sky*(1.-fresnel)*.48;
   c+=vec3(.16,.69,.82)*max(0.,wave)*max(0.,1.-d*.44);
   gl_FragColor=vec4(c,1.);
 }`});
 const o=new T.Mesh(new T.PlaneGeometry(48.5,4.958),mat);
 o.name='天光的河';o.position.set(120,6.228,-1.528);o.rotation.x=-Math.PI/2;
 scene.userData.wetfloor=o;scene.add(o);
 return s=>{
  o.visible=s.camera.position.x>68&&s.camera.position.x<174&&Math.abs(s.camera.position.z-1)<18&&s.camera.position.y>6.251&&s.camera.position.y<14.62;
  u.now.value=s.time;
  u.night.value=1-s.daylight;
  if(s.stepPoint)u.motion.value.copy(s.stepPoint);
  u.lastStep.value=s.lastStep??-99;
 };
}
function amberGem(parent){
 const r=rng(30),group=new T.Group();parent.add(group);
 const geo=new T.IcosahedronGeometry(.284,6);let p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   p.setXYZ(i,x*(.71+.19*Math.sin(z*8)+y*.22),y*(1+.14*Math.cos(x*20)),z*(.593+.153*Math.sin(x*12+2*y)));
 }
 geo.computeVertexNormals();
 const mat=new T.ShaderMaterial({
  uniforms:{now:{value:0},bloom:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 norm,p,lv;
   void main(){norm=normalMatrix*normal;lv=position;vec4 v=modelViewMatrix*vec4(position,1.);p=-v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float now,bloom;varying vec3 norm,p,lv;
   void main(){
    vec3 V=normalize(p),N=normalize(norm)*(gl_FrontFacing?1.:-1.);
    float e=1.-abs(dot(V,N));
    float q=pow(max(.0,dot(normalize(vec3(-.37,.68,.49)),reflect(-V,N))),34.);
    float j=.36*sin(lv.z*18.+lv.y*10.);
    float vein=pow(.5+.5*sin(58.*(lv.x+lv.y*.56)+j*5.+2.*sin(lv.y*19.)),7.);
    vec3 c=mix(vec3(.821,.179,.021),vec3(1.62,.743,.06),e+vein*.11);
    c+=q*vec3(2.51,2.25,1.41)+.17*vein;
    gl_FragColor=vec4(c*(1.+.72*bloom),.24+.56*e+q*.41);
   }`});
 const o=new T.Mesh(geo,mat);o.renderOrder=15;group.add(o);
 const traced=new Batch(),color=[0xffe2cc,0xffbac1,0xf7746a,0xffb246];
 for(let j=0;j<13;j++){
  const a=j*tau/13,dirs=V(Math.cos(a),Math.sin(a),0);
  let v=V(),w=V();
  for(let k=1;k<=6;k++){
   const t=k/6,s=.037*Math.sin(t*2.9);
   let center=dirs.clone().multiplyScalar((j%2?.109:.128)*t).add(V(.0,.02,.018*Math.sin(t*4.)-.011*j%2));
   let l=center.clone().add(V(s*Math.sin(a),-s*Math.cos(a),s*.31)),d=center.clone().add(V(-s*Math.sin(a),s*Math.cos(a),s*.31));
   traced.quad(v,w,d,l,color[j%4],.64,.75,1,1);
   v=l;w=d;
  }
 }
 for(let j=0;j<68;j++){
   const a=r()*tau,b=r()*.129,h=r()*.42-.21;
   let c=V(Math.cos(a)*b,h,Math.sin(a)*b*.7);
   traced.tri(c,c.clone().add(V(.003,.004,-.001)),c.clone().add(V(.007,-.002,.002)),0xffdc73);
 }
 traced.send(group,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false);
 const halo=canvasTex(256,256,(g)=>{let b=g.createRadialGradient(128,128,0,128,128,128);b.addColorStop(0,'#fff6bb');b.addColorStop(.15,'#ffba5d98');b.addColorStop(.43,'#ff9c4131');b.addColorStop(1,'#f1753600');g.fillStyle=b;g.fillRect(0,0,256,256)});
 const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
 sprite.scale.set(1.87,1.87,1.87);group.add(sprite);sprite.renderOrder=17;
 return s=>{
   let pulse=s.amberTime<4?Math.sin(Math.PI*s.amberTime*.25):0;
   group.scale.set(.573,.81,1);group.rotation.set(.111+.124*Math.cos(s.time*.71),0,.161);
   group.rotation.y=.48*Math.sin(s.time*.5)+Math.min(1,s.amberTime*.29)*tau;
   group.position.set(-2.044,19.26+.107*Math.sin(s.time*1.47)+.38*pulse,-81);
   mat.uniforms.now.value=s.time;mat.uniforms.bloom.value=pulse;
   sprite.material.opacity=.401+.14*Math.sin(s.time*1.3)+.49*pulse;
 };
}
function dust(parent){
 const r=rng(104),g=new T.BufferGeometry(),fp=[];
 for(let j=0;j<1280;j++)fp.push(r(),r(),r());
 g.setAttribute('position',new T.Float32BufferAttribute(fp,3));
 const u={now:{value:0},scale:{value:1080},awake:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float now,scale,awake;varying vec3 glow;
 void main(){
   vec3 h=position;
   float f=h.z*6.283+now*.276;
   vec3 p=vec3((h.x-.5)*4.83,18.21+3.72*h.z,-57.-48.*fract(h.y+now*.011));
   p.x+=.41*sin(f+.39*p.z);
   p.y+=.35*sin(.51*now+p.z*.6);
   float k=1.-smoothstep(0.,14.,abs(p.z+81.));
   p.xy=mix(p.xy,vec2(1.81*cos(f+p.z*.66+now*.19),20.+1.61*sin(f+p.z*.66+now*.19)),k*(.38+.45*awake));
   float a=.49+.43*sin(3.42*now+h.x*97.);
   glow=mix(vec3(.024,.67,1.42),vec3(1.85,.89,.137),smoothstep(.31,.66,h.z))*(a*a+k*.22);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;gl_PointSize=clamp(.067*scale/max(-v.z,.15)*(.313+h.x),1.2,33.);
 }`,
 fragmentShader:`varying vec3 glow;void main(){vec2 q=gl_PointCoord-.5;float n=dot(q,q);gl_FragColor=vec4(glow*(exp(-58.*n)+.134*exp(-13.*n)),1.);}`});
 let f=new T.Points(g,m);f.frustumCulled=false;f.renderOrder=11;parent.add(f);
 return s=>{u.now.value=s.time;u.scale.value=s.pixelH;u.awake.value=ramp(0,1,s.amberTime)*ramp(5,1,s.amberTime)};
}
// Keep the hollow shape at long range. The roof is grass on the outside,
// so a train must be seen against a dark intrados even when stone blocks,
// mortar, and the individual lamps are outside their useful draw distance.
function distantVault(scene,frame){
 const lining=new Batch();
 const base=col(0x293846),shadow=col(0x101f2b),edge=col(0x42515c);
 const at=(i,z,r=3.232)=>{
  const a=Math.PI*(limit(i,0,18)/18-.5);
  return V(r*Math.sin(a),18+(i<0||i>18?-.07:2.31+r*Math.cos(a)),z);
 };
 for(let j=0;j<16;j++){
  const z=-57-3*j,end=z-3,slot=windows.includes(z-1.5);
  const openness=Math.exp(-Math.min(j,15-j)*.785);
  const c=shadow.clone().lerp(base,.31+.51*openness+.17*Number(slot));
  for(let i=-1;i<19;i++){
   if(slot&&i>=6&&i<12)continue;
   const left=i<8?.87:.73;
   lining.quad(at(i,z),at(i+1,z),at(i+1,end),at(i,end),c,left,left,1,1);
   if(i<0||i>=18||j%2===1)continue;
   const arch=end+.256;
   lining.quad(at(i,arch,3.039),at(i+1,arch,3.039),at(i+1,arch-.244,3.039),at(i,arch-.244,3.039),edge,.55,.55,.28,.28);
  }
  lining.quad(at(-1,z),at(-1,end),at(19,end),at(19,z),shadow);
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const proxy=lining.send(scene,mat,false,false);
 proxy.name='长夏隧道 · 远景内壁';
 proxy.position.copy(frame.position);proxy.quaternion.copy(frame.quaternion);proxy.scale.copy(frame.scale);
 proxy.updateMatrix();
 return (state,full)=>{
  proxy.visible=!full;
  mat.color.setRGB(.418+.81*state.daylight,.514+.709*state.daylight,.79+.494*state.daylight);
 };
}
export function makePassage(scene,ctx){
 const hold=new T.Group();hold.name='潮汐回廊';scene.add(hold);
 hold.position.set(39.,6.019-18*1.275,1.35);hold.rotation.y=-Math.PI/2;hold.scale.set(1.765,1.275,1);
 const lining=distantVault(scene,hold);
 const wet=wetfloor(scene),fog=dust(hold),gem=amberGem(hold);
 const fittings=new T.Group();hold.add(fittings);
 const lighting=makeVaultLight(fittings,ctx),quartz=passageStone('masonry'),portalStone=passageStone('patch',true);
 const detail=stoneDetail(),plants=vaultPlants(fittings),banks=[[],[]];
 fittings.traverse(o=>{
   if(!o.isMesh||!o.geometry.userData.rockShape)return;
   const part=detail.add(o);
   if(part.key.startsWith('moss'))banks[+(o.position.z<-81)].push(part);
 });
 const rubble=banks.filter(group=>group.length).map(group=>portalBatch(fittings,group));
 const tunnelVault=new T.Group();hold.add(tunnelVault);
 const roofGardens=makeRoofGardens(scene,ctx,windows.map(z=>39-z));
 const interior={base:quartz,metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.34})};
 for(let i=0;i<16;i++){
   const open=windows.includes(-58.5-3*i);
   let span=sculpture(tunnelVault,open?passageWindow:passageSpan,interior);span.group.position.set(0,18,-58.5-3*i);
   detail.add(span.parts.stone,open?'bay':'span');
   for(let ob of Object.values(span.parts))ob.castShadow=false;
 }
 const sign=canvasTex(1024,250,(g,w,h)=>{
   g.textAlign='center';g.fillStyle='#fff2c0';g.font='bold 136px "SimSun",serif';g.fillText('长  夏  隧  道',w/2,143);
   g.font='34px Georgia,serif';g.fillText('P A S S A G E    O F    A U G U S T',w/2,215);
 });
 for(let i=0;i<2;i++){
   const gate=localFrame(hold,0,18,i?-105:-57,i*Math.PI);
   const portal=sculpture(gate,passageGate,{base:portalStone,metal:standard()});
   detail.add(portal.parts.blocks,'gate');
   label(gate,sign,V(0,5.976,.668),1.88,.478,0,true);
 }
 const walkway=buildWalkway(scene,ctx);
 // Soft grassy shoulders blend both mouths into the escarpment.
 const cap=new Batch(),random=rng(118);
 for(let i=0;i<=50;i++){
   const z=-56.69-i*.973;
   for(let j=0;j<=20;j++){
     const x=(j-10)*.437;
     const y=18+2.32+Math.sqrt(Math.max(0,4.16**2-x*x))-.06;
     let g=cap.p.length/3;
     let c=col(0x57723d).lerp(col(0xa6bb52),fbm(x*.32,z*.31));
     cap.add(V(x,y+.174*random(),z),UP,c);if(i&&j&&!(Math.abs(x)<2.77&&windows.some(k=>Math.abs(k-z)<2.36)))cap.i.push(g-22,g-1,g,g-22,g,g-21);
   }
 }
 cap.send(hold,standard({side:T.DoubleSide}),true,true);
 return {update(s){
    lighting(s);
    const cam=s.camera.position;
    detail.update(s);ctx.reefDetail?.(s);
    for(const draw of rubble)draw(s);
    plants(s);walkway(s);
    hold.visible=cam.z<164&&cam.x>-40;
    const below=cam.x>53&&cam.x<187&&cam.z> -21&&cam.z<26&&cam.y<16.2;
    roofGardens(cam,s);
    // Only the three bays directly under an observer at a roof grate need
    // to be visible from above. Farther away the parapet hides the vault.
    const lookingIn=!below&&cam.y<31&&Math.abs(cam.z-1)<6.4
      &&windows.some(z=>Math.abs(cam.x-39+z)<5.1);
    tunnelVault.visible=below||lookingIn;
    lining(s,below);
    if(tunnelVault.visible)for(const bay of tunnelVault.children){
      bay.visible=below||Math.abs(cam.x-39+bay.position.z)<5.08;
    }
    wet(s);gem(s);fog(s);
 }};
}

function buildWalkway(scene,ctx){
 const wall=new Batch(),iron=new Batch(),glint=new Batch(),r=rng(861);
 const deck=new Batch(),rail=new Batch();
 const road=x=>6.21+1.285*ramp(96,85,x);
 // The pedestrian gallery is cantilevered over the channel on the north side.
 wall.box(V(120,5.92,-1.47),48.68,.492,5.94,0x253943);
 deck.box(V(120,5.92,-1.47),48.68,.492,5.94,0x253943);
 deck.box(V(120,6.166,-1.72),48.6,.077,5.4,0x50666e);
 for(let j=0;j<54;j++){
   const x=95.7+.9*(j+.5);
   for(let i=0;i<6;i++){
     wall.box(V(x,6.166,-3.97+.9*i),.889,.077,.889,col(0x334753).lerp(col(0x86949a),.74*r()));
   }
 }
 const z=1.172,bronze=0x98704a,slate=0x264149;
 for(let i=0;i<=37;i++){
   const x=83.14+i*2.26,y=road(x);
   const A=(h=0,d=0)=>V(x,y+h,z+d);
   wall.box(A(-.113),.36,.486,.43,0x738183);
   deck.box(A(-.113),.36,.486,.43,0x738183);
   rail.pole(A(.118),A(1.16),.066,.052,slate,6,false);
   rail.pole(A(1.123),A(1.207),.086,.022,0xc58d57,6);
   iron.box(A(.135),.187,.072,.176,slate);
   iron.pole(A(.15),A(1.136),.063,.049,slate,12);
   for(let h of [.208,.394,.786,1.062])iron.pole(A(h-.026),A(h+.026),.074,.074,bronze,12);
   iron.pole(A(1.134),A(1.167),.09,.077,bronze,12);
   iron.pole(A(1.167),A(1.207),.073,.025,0xc58d57,12);
   if(i%2===0)glint.box(A(.818,-.064),.052,.033,.011,0xffc56c);
   if(i===37)continue;
   const B=(h=0,d=0)=>V(x+2.26,road(x+2.26)+h,z+d);
   for(const [h,w,c] of [[.276,.014,0x425462],[.537,.014,0x44585e],[.781,.023,0x476268],[1.059,.044,bronze]]){
     iron.pole(A(h),B(h),w,w,c,h>1?10:6,false);
     rail.pole(A(h),B(h),w,w,c,4,false);
   }
   wall.bar(A(-.116),B(-.116),.41,.417,0x535e60);
   wall.bar(A(.092),B(.092),.35,.072,0x9fa39a);
   deck.bar(A(-.116),B(-.116),.41,.417,0x535e60);
   deck.bar(A(.092),B(.092),.35,.072,0x9fa39a);
   for(let k=0;k<3;k++){
    let p=A(.079,-.401).lerp(B(.079,-.401),(k+.5)/3);
    if(x>95&&x<144)wall.box(p,.735,.173,.279,0x798181);
   }
 }
 const a=wall.send(scene,standard());
 const b=iron.send(scene,new T.MeshStandardMaterial({roughness:.41,metalness:.43,vertexColors:true}));
 const c=glint.send(scene,new T.MeshBasicMaterial({vertexColors:true}),false,false);
 a.name='长夏隧道 · 步道';b.name='长夏隧道 · 护栏';c.name='长夏隧道 · 反光片';
 const A=a.geometry,B=b.geometry,D=deck.geo(),R=rail.geo();
 let distant=false;
 return s=>{
   const eye=s.camera.position;
   const d2=(limit(eye.x,83.14,166.76)-eye.x)**2+(eye.y-6.6)**2+(eye.z-1.17)**2;
   const low=s.fast&&d2*lensScale(s)**2>(distant?22**2:26**2);
   if(!!low===distant)return;
   distant=!!low;a.geometry=low?D:A;b.geometry=low?R:B;
 };
}
