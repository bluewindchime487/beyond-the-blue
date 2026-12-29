import * as T from 'three';
import {V,UP,col,ramp,label,Batch,canvasTex,rng,standard,fbm,tau,limit} from './core.js';
import {tread,wetStone} from './landform.js';
import {passageGate} from './passageGate.js';
import {cornices} from './vaultPortal.js';
import {vaultIvy} from './vaultIvy.js';
import {buildTunnel} from './vaultMasonry.js';
import {makeVaultLight,passageStone,windows,weather} from './skylights.js';
import {makeRoofGardens} from './roofGardens.js';
import {stoneDetail,lensScale} from './passageDetail.js';

import {sculpture,localFrame} from './craft.js';

function wetfloor(scene){
 const u={...weather,motion:{value:V()},eye:{value:new T.Matrix4()},vault:{value:null},night:{value:0},lastStep:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,
 vertexShader:`varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform sampler2D vault;uniform mat4 eye;uniform vec3 motion;
 uniform float now,night,lastStep,awake,evening,rain;
 float h(vec2 v){v=fract(v*.1712);v+=dot(v,v.yx+43.72);return fract(v.x*v.y*12.67);}
 float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){
   // The warm raised kerb and the blue glassy channel are separate surfaces.
   // Keep the same tangent and spacing as the shaft grating above.
   if(p.z>${tread}+.0001){
     vec2 local=vec2(p.x-95.75,p.z-(${tread}));
     float z=local.y;
     float band=smoothstep(1.372,1.39,z);
     float lane=z<.14?0.:z<.894?1.:z<1.39?2.:3.;
     float span=lane==0.?.14:lane==1.?.754:lane==2.?.496:.39;
     vec2 tile=vec2(local.x*(lane==0.||lane==3.?1.24:1.044)+lane*.63,
                   (z-(lane==0.?0.:lane==1.?.14:lane==2.?.894:1.39))/span);
     vec2 block=floor(tile+.0001);
     float variation=h(block+lane*61.);
     float rough=n(local*vec2(4.,7.));
     vec2 cut=min(fract(tile),1.-fract(tile))*vec2(.92,span);
     float aa=min(.072,.45*fwidth(p.x)+.37*fwidth(p.z));
     float dist=min(cut.x,cut.y)+.008*(rough-.63);
     float joint=smoothstep(.003-aa,.014+aa,dist);
     float trim=smoothstep(.009-aa,.014+aa,dist)-smoothstep(.014-aa,.029+aa,dist);
     float wet=smoothstep(.39,.71,n(.92*local+rough*.16))*(.41+.59*rain);
     vec3 slate=mix(vec3(.125,.156,.162),vec3(.297,.278,.221),variation);
     slate=mix(slate,vec3(.344,.338,.298),lane==0.?1.:band*.523);
     slate*=.682+.33*rough+.23*n(local*43.)+.062*sin(39.*z+rough*13.);
     float groove=1.-smoothstep(.009-aa,.014+aa,min(abs(z-1.426),abs(z-1.513)));
     float stud=1.-smoothstep(.014-aa,.029+aa,length(vec2(fract(local.x*.62)-.5,z-.072)));
     slate=mix(slate,vec3(.739,.436,.134),max(groove,.9*stud));
     float width=abs(abs(p.x-120.+1.505)-10.5);
     float sx=abs(width-6.);
     float grating=.8-.17*cos(17.45*sx)-.17*cos(19.635*(z+1.814));
     float sun=(1.-smoothstep(.793,1.781,sx))*(1.-smoothstep(.09,1.11,z))*grating;
     float pool=exp(-.344*sx*sx-.193*z*z);
     float daylight=max(.21,smoothstep(19.,24.5,abs(p.x-120.)));
     vec3 blue=vec3(.324,.923,1.04);
     vec3 light=(.465+.32*daylight)*vec3(.68,.86,.977)+vec3(.269,.158,.037)*pow(1.-abs(sin((p.x-96.)*.5236)),2.);
     light+=blue*(.48*pool+.96*sun)*(1.-.69*rain);
     light*=mix(vec3(1.),vec3(.43,.48,.566),night);
     light+=vec3(.38,.162,.061)*evening*(.53+sun);
     vec3 tileColor=slate*light*(.48+.52*joint+.31*trim)*(.73+.27*smoothstep(.0,.13,z));
     vec4 q=eye*vec4(p,1.);
     vec2 uv=q.xy/q.w;
     vec3 shade=texture2D(vault,clamp(uv,vec2(.002),vec2(.998))).rgb;
     float mask=smoothstep(0.,.05,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     gl_FragColor=vec4(mix(tileColor,shade,(.033+.17*wet)*mask),1.);
     return;
   }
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
   // A thin flood over the irregular slate that meets the two dirt paths.
   // Keep the tread visible at close range, also on the no-reflection tier.
   vec2 stone=(st+.007*slope)*vec2(1.41,1.03);
   stone.x+=mod(floor(stone.y),2.)*.51;
   vec2 mortar=abs(fract(stone)-.5);
   float aa=max(.002,fwidth(stone.x)+fwidth(stone.y));
   float grout=smoothstep(.478-aa*.23,.496+aa*.45,max(mortar.x,mortar.y));
   float tile=.34+.63*h(floor(stone));
   vec3 bed=vec3(.047,.127,.127)*tile*(1.-grout*.86);
   c=mix(c,c*vec3(.654,.911,.888),.54)+bed*(1.-fresnel);
   // Match the sheared light and grating pitch on the wall and water.
   vec2 ripple=p.xz+.048*slope;
   float project=abs(ripple.x-120.+1.505);
   float dz=min(abs(project-4.5),abs(project-16.5));
   float crosswell=(ripple.y+2.644);
   float sky=exp(-.51*dz*dz-.124*crosswell*crosswell);
   float direct=(1.-smoothstep(.901,1.56,dz))*(1.-smoothstep(1.72,2.36,abs(crosswell)));
   float shade=.81-.126*cos(17.45*project)-.162*cos(19.635*crosswell);
   float rippleA=sin(st.x*7.31+.819*t+2.68*g)+sin(st.y*5.36-.926*t+3.*slope.x);
   float rippleB=sin(6.31*st.y+.396*t+1.74*slope.y)+cos(st.x*8.21-.41*t+2.31*g);
   float lens=.042/(.042+rippleA*rippleA+.32*rippleB*rippleB);
   vec3 beam=mix(vec3(.028,.185,.267),vec3(.063,.521,.416),1.-night);
   beam=mix(beam,vec3(.632,.393,.16),evening);
   c+=beam*(.38*sky+direct*.51*shade)*(.628+.481*g+1.05*lens)*(1.-.685*rain);
   float edgeStone=min(ripple.y+3.695,.856-ripple.y);
   c*=(.67+.33*smoothstep(0.,.49,edgeStone))*(.55+.45*smoothstep(.0,.147,-.83-p.z));
   // The five-ring variant in weatherFoot.gallery replaces this expression.
   c+=vec3(.16,.69,.82)*max(0.,wave)*max(0.,1.-d*.44);
   // A reflected sundial of rings wakes below the hanging amber.
   vec2 pin=ripple-vec2(120.,-2.257);
   float r=length(pin);
   float clock=.5+.5*sin(16.*atan(pin.x+.000001,pin.y)+.32*t);
   float wavefront=exp(-27.*abs(r-.415-.138*awake))+.61*exp(-35.*abs(r-.684));
   float wake=exp(-6.*r)+.326*exp(-2.*r);
   float gold=(.3+.85*awake)*wavefront*(.43+.57*clock)+wake*(.427+.64*awake);
   c+=vec3(1.31,.641,.085)*gold;
   gl_FragColor=vec4(c,1.);
 }`});
 const g=new T.BufferGeometry(),vertices=[],indices=[];
 for(const [z,h] of [[-4.007,0],[tread,0],[tread,.043],[.951,.043]]){
   vertices.push(-24.25,-z-1.528,h,24.25,-z-1.528,h);
 }
 for(let i=0;i<6;i+=2)indices.push(i,i+2,i+1,i+1,i+2,i+3);
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
 const o=new T.Mesh(g,mat);
 o.name='天光的河';o.position.set(120,6.228,-1.528);o.rotation.x=-Math.PI/2;
 scene.userData.wetfloor=o;scene.add(o);
 return s=>{
  o.visible=s.camera.position.x>68&&s.camera.position.x<174&&Math.abs(s.camera.position.z-1)<18&&s.camera.position.y>6.251&&s.camera.position.y<14.62;
  u.night.value=1-s.daylight;
  if(s.stepPoint)u.motion.value.copy(s.stepPoint);
  u.lastStep.value=s.stepPoint&&wetStone(s.stepPoint.x,s.stepPoint.z)?s.lastStep:-99;
 };
}
// The amber gives off a few drifting, faceted seeds. Their orbit opens on
// contact and settles slowly back to the normal suspended position.
function amberMotes(parent){
 const b=new Batch(),r=rng(378);
 for(let i=0;i<29;i++){
   const a=tau*i/29,x=Math.cos(a),z=Math.sin(a);
   const h=.318*Math.sin(2.59*a)+.078*(r()-.5),radius=.261+.15*r();
   const p=V(x*radius*.742,h,z*radius),w=.003+.0052*r();
   const top=p.clone().add(V(0,2.72*w,0)),foot=p.clone().add(V(0,-2.72*w,0));
   const c=i%3?0xffb138:0xffe994;
   const ring=t=>p.clone().add(V(Math.cos(t)*w,0,Math.sin(t)*w));
   for(let k=0;k<3;k++){
     const q=ring(k*tau/3),t=ring((k+1)*tau/3);
     b.tri(top,q,t,c,2.32,1.41,.82);b.tri(foot,q,t,c,.38,1.24,.994);
   }
 }
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const o=b.send(parent,m,false,false);o.matrixAutoUpdate=true;o.renderOrder=16;
 o.name='长夏隧道 · 琥珀星屑';
 return (s,p,pulse)=>{
   o.position.copy(p);
   o.rotation.set(.287*Math.cos(s.time*.817),s.time*.487+pulse*.87,.34);
   o.scale.set(.87+pulse*.745,.893+pulse*.65,1.08+pulse*.85);
   m.opacity=.58+.15*Math.sin(s.time*1.679)+.26*pulse;
 };
}
function amberGem(parent){
 const r=rng(30),group=new T.Group();parent.add(group);
 const glints=amberMotes(parent);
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
    vec3 c=mix(vec3(.671,.129,.012),vec3(1.58,.697,.044),e+vein*.11);
    c+=q*vec3(2.51,2.25,1.41)+.17*vein;
    gl_FragColor=vec4(c*(1.+.54*bloom),.24+.56*e+q*.41);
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
   glints(s,group.position,pulse);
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
 let f=new T.Points(g,m);g.boundingSphere=new T.Sphere(V(0,20,-81),25.47);f.renderOrder=11;parent.add(f);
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
 const lighting=makeVaultLight(scene),portalStone=passageStone();
 const detail=stoneDetail(),centres=windows.map(z=>39-z);
 const tunnelVault=buildTunnel(scene,centres,weather),ivy=vaultIvy(scene,ctx,centres,weather);
 const roofGardens=makeRoofGardens(scene,ctx,centres),trim=cornices(scene);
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
    walkway(s);
    hold.visible=cam.z<164&&cam.x>-40;
    const below=cam.x>53&&cam.x<187&&cam.z> -21&&cam.z<26&&cam.y<16.2;
    roofGardens(cam,s);trim(cam);
    const lookingIn=!below&&cam.y<31&&Math.abs(cam.z-1)<7.2
      &&centres.some(x=>Math.abs(cam.x-x)<5.1);
    tunnelVault(below||lookingIn,s);ivy(s,below||lookingIn);
    lining(s,below||lookingIn);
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
     wall.box(V(x,6.166,-3.97+.9*i),.889,.077,.889,col(0x315c65).lerp(col(0x57877f),.61*r()));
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
