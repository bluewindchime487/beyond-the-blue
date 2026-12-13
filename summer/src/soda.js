import * as T from 'three';
import {V,col,rng,canvasTex,mix,ramp,limit,tau,mod,label} from './core.js';
import {sculpture,meshData,localFrame} from './craft.js';
import {ramuneCase} from './ramuneCase.js';
import {ramuneBottle} from './ramuneBottle.js';
import {whale,flower} from './trainInk.js';

export const flavors=[
 ['青柠','LIME',0x89cd2b,0x84e08a,'微酸。风从叶子的背面来。'],
 ['蜜桃','WHITE PEACH',0xf46888,0xffb9ac,'像晚霞留在舌尖的一小块。'],
 ['海盐','SEA SALT',0x078bc5,0x47e5f4,'海浪退下去，留下了一口蓝。'],
 ['橘子','MIKAN',0xf79521,0xffae2e,'剥开一瓣，正好是落日的弧度。'],
 ['山葡萄','GRAPE',0x7456ae,0xba77c7,'天还没黑，夜色已经熟了。'],
 ['西瓜','MELON',0xe54548,0xff7677,'井水很凉，蝉声很长。']
];
export const places=[[52.813,7.5,-1.974,0],[26.586,7.5,291.923,Math.PI],[38.9,13.35,-38.2,-.3]];
const cC=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
function sign(){
 return canvasTex(1536,320,(g,w,h)=>{
  g.fillStyle='#fff7de';g.fillRect(0,0,w,h);g.fillStyle='#055782';g.fillRect(3,2,w-6,h-4);
  for(let i=0;i<11;i++){
   g.beginPath();g.moveTo(-20,210+i*11);g.bezierCurveTo(290,120+i*10,405,357+i*8,841,251+i*10);
   g.bezierCurveTo(1108,160+i*10,1356,247+i*11,1570,161+i*11);g.strokeStyle='#0d80a8';g.lineWidth=4;g.stroke();
  }
  whale(g,1316,156,258);flower(g,146,148,93,'#ffd35c','#fff5bc');
  for(let i=0;i<18;i++)cC(g,1180+17*i,63+41*Math.sin(i*1.69),2.5+i%5,'#ceeef3');
  g.fillStyle='#fff5d7';g.textAlign='center';g.font='bold 152px "SimSun",serif';g.fillText('汐 见 汽 水',725,181);
  g.font='bold 41px Georgia';g.fillText('S H I O M I    •    S O D A    C L U B',726,252);
 });
}
function band(k){
 const [zh,en,hue]=flavors[k];
 return canvasTex(768,276,(g,w,h)=>{
   g.fillStyle='#'+hue.toString(16).padStart(6,'0');g.fillRect(0,0,w,h);
   const ink='#fff9df';
   for(let j=0;j<5;j++){
    g.beginPath();for(let x=0;x<=w;x+=3)g.lineTo(x,208+j*10+13*Math.sin(tau*x/w*4));g.strokeStyle='#ffffff7a';g.lineWidth=2;g.stroke();
   }
   g.fillStyle=ink;g.fillRect(0,0,w,7);g.fillRect(0,h-10,w,5);g.textAlign='center';g.font='bold 68px "SimSun",serif';g.fillText('汐见汽水',384,86);
   whale(g,384,153,138,'#fff3d9','#99deea');flower(g,248,139,47,'#ffefa5','#ffb622');flower(g,522,139,40,ink,'#ffdf56');
   g.font='bold 26px Georgia,serif';g.fillText(en+'    /    '+zh,384,241);g.font='bold 23px Georgia';
   g.fillText('SUMMER',90,60);g.fillText('200 mL',669,60);
   const R=rng(3817);for(let i=0;i<55;i++){let x=42+648*R();if(x>180&&x<590)continue;cC(g,x,82+132*R(),2.8+5*R(),ink)}
 });
}
function smallMark(text,bg='#102844',color='#fff4c9'){
 return canvasTex(512,112,(g,w,h)=>{
   g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=color;g.font='bold 72px "SimSun",serif';g.textAlign='center';g.fillText(text,w/2,79);
 });
}
const metal=(cfg={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.23,...cfg});
const glow=(c=0xffffff)=>new T.MeshBasicMaterial({vertexColors:true,color:c});
function bottleLibrary(){
 const glass=metal({transparent:true,depthWrite:false,opacity:.229,roughness:.15,side:T.FrontSide,metalness:.26});
 glass.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float e=clamp(dot(normalize(vViewPosition),normal),0.,1.);
     float w=pow(1.-e,3.);
     vec2 t=normal.xy;
     float tall=exp(-184.*pow(abs(t.x+.57),2.))+ .52*exp(-280.*pow(abs(t.x-.45),2.));
     outgoingLight=mix(outgoingLight,vec3(.816,1.028,1.136),min(1.,w+.55*tall));
     diffuseColor.a+=.52*w+.446*tall;
     #include <opaque_fragment>`)
 };
 const marble=metal({roughness:.078,emissive:0x163b4a});
 return flavors.map(([nm,en,accent,dye],i)=>({
  glass,marble,
  liquid:metal({color:dye,emissive:col(dye).multiplyScalar(.25),metalness:.042,roughness:.19}),
  cap:metal({color:accent,roughness:.22,emissive:col(accent).multiplyScalar(.066)}),
  sticker:new T.MeshLambertMaterial({map:band(i),emissive:0x151719}),
 }));
}
const wrap=new T.CylinderGeometry(.03786,.03837,.081,48,1,true);
function bottle(root,lib,id){
 const {group,parts}=sculpture(root,ramuneBottle,lib[id]);
 const sticker=new T.Mesh(wrap,lib[id].sticker);group.add(sticker);sticker.position.y=.075;
 sticker.rotation.y=Math.PI;sticker.receiveShadow=true;
 parts.glass.renderOrder=12;
 return {group,parts,sticker,set(k){
   parts.liquid.material=lib[k].liquid;parts.cap.material=lib[k].cap;sticker.material=lib[k].sticker;
 }};
}
function machine(scene,ctx,p,index,lib,inks){
 const [x,y,z,yaw]=p,g=localFrame(scene,...p);g.name='汐见汽水 · '+index;
 const lamp=glow(0xdcf3ff);
 const {parts}=sculpture(g,ramuneCase,{base:metal({metalness:.08,roughness:.49}),metal:metal(),lamp});
 ctx.block(x-.68,z-.49,x+.68,z+.49);
 label(g,inks.header,V(0,1.775,.402),1.072,.219,0,true);
 label(g,inks.price,V(.39,.609,.427),.185,.045,0,true);
 const flap=localFrame(g,-.139,.564,.466);
 flap.add(parts.flap);parts.flap.position.set(.139,-.564,-.466);
 label(flap,inks.handle,V(0,-.083,.016),.385,.079,0,true);
 const detail=new T.Group();g.add(detail);
 const fine=new T.Group();detail.add(fine);
 const keys=[];
 for(let row=0;row<2;row++)for(let i=0;i<6;i++){
   const x=(i-2.5)*.172,y=.798+row*.409;
   let id=(i+row*3)%6;
   let b=bottle(fine,lib,id);b.group.position.set(x,y+.065,.408);
   b.group.rotation.y=.25*Math.sin(12*x+row*5);
   const key=label(detail,inks.labels[id],V(x,y-.003,.478),.085,.029,0,true);
   keys.push({key,id,x,y});
 }
 const glass=new T.Mesh(new T.PlaneGeometry(1.058,.819),new T.MeshBasicMaterial({color:0xc1f3ff,opacity:.047,transparent:true,depthWrite:false}));glass.position.set(0,1.208,.46);glass.renderOrder=13;
 detail.add(glass);
 const selector=new T.Mesh(new T.BoxGeometry(.114,.044,.014),new T.MeshBasicMaterial({color:col(0xffd35a).multiplyScalar(1.63)}));
 detail.add(selector);
 const tray=bottle(fine,lib,0);tray.group.rotation.z=-Math.PI/2;
 const right=V(1,0,0).applyQuaternion(g.quaternion),out=V(0,0,1).applyQuaternion(g.quaternion);
 const aim=(dy,dz,dx=0)=>g.position.clone().addScaledVector(out,dz).addScaledVector(right,dx).add(V(0,dy,0));
 g.traverse(o=>o.layers.set(1));
 const root=g;
 function update(s){
  const v=s.vendor,active=v?.station===index;
  const dist=s.camera.position.distanceTo(root.position);
  root.visible=dist<52;
  if(!root.visible)return;
  lamp.color.setRGB(.62+(1-s.daylight)*.34,.82,.89);
  fine.visible=dist<13;detail.visible=dist<25;
  selector.visible=active&&v.step==='pick';
  let k=active?v.key:0;
  selector.position.set(keys[k].x,keys[k].y-.003,.470);
  selector.material.color.setRGB(1.13+.64*Math.sin(s.time*4),.64,.066);
  if(!active){
    flap.rotation.x=0;tray.group.visible=false;return;
  }
  const age=v.age;
  const dropping=v.step==='drop'||v.step==='take';
  let t=v.step==='take'?3:age;
  const a=ramp(.23,1.1,t);
  tray.group.visible=dropping&&a>.08;
  if(dropping){
    tray.set(v.flavor);
    tray.group.position.set(-.276,.394+.209*(1-a)+.047*Math.abs(Math.sin(13*(t-1.1)))*ramp(1.75,1.1,t)*ramp(1.1,1.2,t),.419+.043*a);
    tray.group.rotation.set(-.48+.054*Math.sin(t*9)*(1.-a),0,-1.57+.61*(1-a));
    flap.rotation.x=-1.34*ramp(.04,.61,t);
  }else flap.rotation.x=-1.34*ramp(.67,.08,age)*(v.step==='hold'||v.step==='open'?1:0);
 }
 return {aim,root,out,keys,update,flavor:i=>keys[i].id};
}

export function makeVending(scene,ctx){
 const lib=bottleLibrary();
 const inks={header:sign(),price:smallMark('WELCOME','#b5ffc6','#154445'),handle:smallMark('取 物 口  ↓','#29465d'),labels:flavors.map(f=>smallMark(f[0],'#f4f9f9','#194366'))};
 const spots=places.map((p,i)=>machine(scene,ctx,p,i,lib,inks));
 const held=new T.Group();scene.add(held);
 const hero=bottle(held,lib,2);held.traverse(t=>{t.layers.set(1);t.castShadow=false;t.receiveShadow=false});
 const R=rng(7582),N=128,pearls=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshBasicMaterial({color:0xedffff,transparent:true,opacity:.71,depthWrite:false}),N);
 pearls.layers.set(1);pearls.renderOrder=16;pearls.frustumCulled=false;hero.group.add(pearls);
 const seed=Array.from({length:N},()=>[R(),R(),R(),R()]),obj=new T.Object3D();
 return {spots,update(s){
  for(let m of spots)m.update(s);
  const v=s.vendor;
  held.visible=v!=null&&['hold','open'].includes(v.step);
  if(!held.visible)return;
  held.position.copy(s.camera.position);held.quaternion.copy(s.camera.quaternion);
  hero.set(v.flavor);
  const age=v.age,t=v.step==='open'?age:0;
  const pop=ramp(0,.24,t),up=v.step==='open'?1:ramp(0,.63,age);
  const angle=1.2*Math.sin(t*.97)*ramp(.68,2.71,t);
  hero.group.position.set(.04+.017*Math.cos(s.time*1.8),-.135-.34*(1-up)+.01*Math.sin(s.time*1.54)-.013*pop,-.476+.016*pop);
  hero.group.rotation.set(.09*Math.cos(s.time*.86),angle+(v.spin??0),.217-.71*(1-up)+.044*Math.sin(s.time));
  hero.parts.cap.visible=t<.61;hero.parts.cap.position.set(.123*pop,.14*pop-.741*Math.max(0,t-.23)**2,0);
  if(t>0&&t<.61){
    const a=-pop*.92;hero.parts.cap.rotation.z=a;
    hero.parts.cap.position.x+=.255*Math.sin(a);hero.parts.cap.position.y+=.255*(1-Math.cos(a));
  }else hero.parts.cap.rotation.z=0;
  hero.parts.marble.position.y=-.127*ramp(.027,.34,t);
  for(let j=0;j<N;j++){
    const [a,b,c,d]=seed[j],A=tau*a;
    let y=.012+.11*b,r=.0379,h=.00049+.0015*d**4;
    if(j>=65){
      const u=Math.max(0,t-b*.37);
      h*=t>0?1.31*ramp(.63,.24,u):0;
      y=.245+u*(.65+.669*d)-2.21*u*u;r=.014+u*.22*c;
    }
    obj.position.set(Math.cos(A)*r,y,Math.sin(A)*r);obj.scale.set(h,h*(1.1+.3*b),h);
    obj.updateMatrix();pearls.setMatrixAt(j,obj.matrix);
  }
  pearls.instanceMatrix.needsUpdate=true;
 }};
}
