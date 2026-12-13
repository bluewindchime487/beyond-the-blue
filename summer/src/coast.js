import * as T from 'three';
import {V,col,Batch,ramp,noise,hash,fbm,mix,standard,sat,limit,UP,rng,tau} from './core.js';
import {SPAN} from './track.js';

import {maps,stoneHeader} from './joinery.js';
import {coastTex} from './quarry.js';
import {terrainDetail} from './terrainDetail.js';
// Two narrow islands encircle a sunken caldera. One coordinate is one metre.
export const roads=[
 [[0,-112],[-1.5,-103],[0,-93],[.94,-85],[0,-76],[-1.2,-68],[.64,-58],[0,-48],[-1,-42],[-5,-34],[-6,-25],[-12,-18],[-19,-13],[-21,-5],[-22,1],[-26,8],[-25,12]],
 [[0,-44],[7,-40],[18,-35],[25,-35],[32,-34],[39,-32],[45,-24],[48,-16],[55,-11],[55,-4]],
 [[-5,-28],[-15,-29],[-24,-27],[-32,-22],[-42,-16],[-49,-9],[-49,3]],
 [[-41,-16],[-35,-11],[-27,-10],[-20,-9],[-12,-10],[-2,-14],[10,-16],[24,-15],[36,-13],[53,-10]],
 [[-4,-35],[3,-30],[12,-27],[22,-20],[31,-14]],
 [[0,-111],[-1,-118],[-5,-122],[-3,-127],[3,-128],[8,-124],[7,-118],[0,-112]],
 [[20,291],[20,301],[18,307],[9,314],[1,319],[-5,326],[-6,333]],
 [[20,301],[29,307],[33,315],[34,327],[30,335],[21,342],[12,342],[0,335],[-5,330]],
 [[34,327],[44,332],[52,332],[57,329],[64,328]],
 [[21,342],[21.6,349],[24,356],[24,363],[22,369],[20,374],[16,380],[10,392]],
 [[55,-11],[65.9,-13],[66,-23],[64.7,-30],[65,-32.8]],
 [[-49,-9],[-61.6,-13.4],[-61.6,-23],[-63.1,-31],[-61,-33]],
 [[55,-10],[67,-9],[80,-8],[85,-6],[91,-2],[97,-1.47],[145,-1.47],[151,-2],[158,-5],[164,-8]],
 [[78,-9],[88,-15],[102,-19],[118,-18],[134,-20],[148,-14],[159,-7]],
 [[110,-18],[112,-9],[115,-5],[119,0],[124,1],[131,-4],[137,-11],[141,-16]],
 [[0,-76],[3.4,-78.5],[6,-80.4],[10,-80.4],[12,-84],[9.5,-88.7],[5.7,-88.7],[2.9,-90.6],[0,-93]]
];
export const lightPos=V(-6,39.25,333);
const rect=(x,z,a,b,c,d,k=4)=>ramp(a-k,a,x)*ramp(c+k,c,x)*ramp(b-k,b,z)*ramp(d+k,d,z);
const oval=(x,z,c,d,a,b)=>Math.sqrt(((x-c)/a)**2+((z-d)/b)**2);
const bump=(x,z,a,b,w,d)=>Math.exp(-((x-a)**2/w**2+(z-b)**2/d**2));
export function height(x,z){
 if(z>155){
  if(z<264||z>402||x< -68||x>102)return -24;
  const r=oval(x,z,16,332,56,48),n=fbm(x*.048,z*.051)-.49;
  let land=Math.min(12+2.3*n+2.4*Math.sin(x*.084+.32*z*.1)+5.4*bump(x,z,-10,342,19,22),(.978-r+.159*n+.035*Math.sin(x*.174+z*.089))*35);
  land=mix(land,15.2,rect(x,z,-13,326,1,339,13));
  land=mix(land,10.4,rect(x,z,27,320,40,335,9));
  land=mix(land,7.495,rect(x,z,-10,291,50,301,10));
  land=Math.min(land,7.49+Math.max(0,z-302)*1.2-3.4*Math.max(0,292.93-z));
  if(z>339){
    const foot=24-.455*Math.max(0,z-362);
    const bank=Math.abs(x-foot);
    let y=12.7-11.2*ramp(341,364,z)-1.82*ramp(363,378,z)-.28*ramp(380,396,z);
    y+=(n-.1)*mix(.86,.34,ramp(356,366,z));
    land=mix(land,y,ramp(341,346,z)*ramp(23,6,bank)*ramp(400,396,z));
  }
  return land;
 }
 if(z>54||z< -184||x< -152||x>205)return -24;
 let r=oval(x,z,0,-68,117,87);
 let n=fbm(x*.052,z*.044)-.46,grain=fbm(x*.19,z*.17)-.5;
 let ridge=ramp(0,1,(-z+2)/66),y=1.24+18.4*ridge;
 y+=3*n+.45*grain+1.27*Math.sin(x*.057-.27)*ridge+2.28*Math.pow(Math.abs(x)/83,2);
 y+=4.6*bump(x,z,64,-48,20,23)+6.4*bump(x,z,-66,-51,33,24);
 y+=ramp(-47,-74,z)*ramp(-132,-91,z)*(8+19*(n+.46));
 y=Math.min(y,37*(1.075+.14*n+.025*Math.sin(x*.24+z*.09)-r));
 const beach=(13.6+Math.sin(x*.22)*1.3+6.5*n-z)*(.14+.11*ramp(5,-8,z));
 y=Math.min(y,beach+19*ramp(-5,-54,z));
 // Bench for the wind chimes, ledge beneath the tunnel, an old well, and the lantern wharf.
 y=mix(y,18,rect(x,z,-5,-58,5,-46,8));
 y=mix(y,13.35,rect(x,z,21,-39,40,-30,9));
 y=mix(y,2.045,rect(x,z,-57.6,-7,-40.4,-.5,6));
 y=mix(y,Math.min(y,1.828),rect(x,z,-57.55,-.47,-40.45,8,.77));
 y=mix(y,7.495,rect(x,z,25,-13,85,-4,13));
 y=mix(y,Math.min(y,7.49+1.2*Math.max(0,-13-z)-4.8*Math.max(0,z+4.1)),ramp(11,23,x));
 y=mix(y,18,rect(x,z,-9,-128,10,-106,7));
 // Forest road behind the summer hill.
 const woods=rect(x,z,-14,-106,14,-57,20);
 y=mix(y,18+Math.sin(ramp(-54,-113,z)*Math.PI)*(2.75+1.62*n+.72*Math.cos(.41*x)),woods);
 if(x>72&&z> -58){
   const edge=oval(x,z,121,-11,59,41);
   let hill=(1-edge+.082*n+.022*grain)*31;
   let roof=17.41+3.34*n+.39*grain+1.086*Math.sin(.145*x+.174*z);
   hill=Math.min(hill,roof);
   hill=mix(hill,roof,rect(x,z,96,-9,144,9,5.3));
   let trail=6.21+1.285*ramp(96,85,x);
   // Approaches converge, maintaining a continuous public footpath alongside rail.
   let flat=mix(5.97,trail,ramp(1.85,-1.,z));
   if(x<96||x>144){
     let dist=x<96?96-x:x-144;
     let nearGate=ramp(-7.7,-3.95,z)*ramp(10.4,7.35,z)*ramp(25,15,dist);
     hill=mix(hill,flat,nearGate);
   }
   hill=mix(hill,trail,rect(x,z,78,-9,85,-4.35,5.9));
   hill=mix(hill,6.193,rect(x,z,148,-10,163,-1,7));
   y=mix(y,hill,ramp(74,85,x)*ramp(-52,-39,z));
   if(x>82&&x<96){
     let lane=mix(-7.,-1.42,ramp(82,92,x));
     y=mix(y,trail,ramp(5.,1.94,Math.abs(z-lane)));
   }
 }
 return y;
}
export const stationAt=(x,z)=>x>27.42&&x<82.58&&z>=-4.62&&z<2.42?0:x>-7.58&&x<47.58&&z>286.58&&z<=293.62?1:-1;
export function floorAt(x,z){
 if(stationAt(x,z)>=0)return 7.5;
 if(x>-57&&x< -41&&z>=-1.04&&z<=26.02)return 2.05;
 if(x>=95.5&&x<=144.5&&z>=-4.31&&z<1.51)return 6.228;
 if(x>82.2&&x<95.5&&z> -4&&z<1.6)return 6.21+1.285*ramp(96,85,x);
 return height(x,z);
}
const pathSegments=roads.map(r=>new T.CatmullRomCurve3(r.map(p=>V(p[0],0,p[1])),false).getSpacedPoints(Math.max(20,r.length*5)));
// Index the same 11 m search windows once. Terrain, plants and collision
// queries only inspect the road samples that could actually affect this cell.
const trackCells=new Map(),cell=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*1024;
for(const path of pathSegments)for(let j=1;j<path.length;j++){
 const a=path[j-1],b=path[j],u=b.x-a.x,v=b.z-a.z;
 const seg={x:a.x,z:a.z,u,v,len:u*u+v*v};
 for(let i=Math.floor((a.x-11)/8);i<=Math.floor((a.x+11)/8);i++){
  for(let k=Math.floor((a.z-11)/8);k<=Math.floor((a.z+11)/8);k++){
   const id=i+k*1024;
   if(!trackCells.has(id))trackCells.set(id,[]);
   trackCells.get(id).push(seg);
  }
 }
}
export function pathDist(x,z){
 const items=trackCells.get(cell(x,z));
 if(!items)return 1000;
 let best=1e6;
 for(let j=0;j<items.length;j++){
  const a=items[j];
  if(x<a.x-11||x>a.x+11||z<a.z-11||z>a.z+11)continue;
  const dx=x-a.x,dz=z-a.z,t=sat((dx*a.u+dz*a.v)/a.len);
  best=Math.min(best,(dx-a.u*t)**2+(dz-a.v*t)**2);
 }
 return Math.sqrt(best);
}
export function createCoast(scene,region,line){
 const obstacles=[];
 const block=(a,b,c,d)=>obstacles.push([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)]);
 const inside=(x,z,e=0)=>obstacles.some(([a,b,c,d])=>x>a-e&&x<c+e&&z>b-e&&z<d+e);
 const canGrow=(x,z,g=.1,site=null)=>{
  if((z>349&&Math.abs(x-21)<12)||(site?.y??height(x,z))<1.54||(site?.dist??pathDist(x,z))<1.14+g||(site?.occupied??inside(x,z,g)))return false;
  if(x>=-59-g&&x<=-39+g&&z> -7-g&&z<27)return false;
  if(z> -14-g&&z<5&&x>24-g&&x<87+g||z<303+g&&z>285&&x> -12-g&&x<52+g)return false;
  if(x>20-g&&x<41+g&&z> -40-g&&z< -29+g||x>87-g&&x<169+g&&z> -5-g&&z<7.7+g)return false;
  if((x+6)**2+(z-333)**2<(6+g)**2||Math.abs(x)<4+g&&Math.abs(z+122)<5+g)return false;
  return true;
 };
 // Real collision around the reinforced parapets, not a camera path.
 block(82.4,1.287,177,12.72);
 for(const [x,z,dir] of [[55,4,1],[20,285,-1]]){
   block(x-27.7,z-1.74*dir,x+27.7,z+1.65*dir);
   block(x-28,z-1.8*dir,x-27.3,z-8.4*dir);block(x+27.3,z-1.8*dir,x+28,z-8.4*dir);
 }
 for(let k=0;k<line.count;k++){
  let p=line.at(line.pier(k));
  if(height(p.x,p.z)>-2&&height(p.x,p.z)<4.5)block(p.x-1.33,p.z-1.33,p.x+1.33,p.z+1.33);
 }
 function waterMap(n=2048){
  const step=SPAN/n,m=new Uint8Array(n*n*4);
  for(const [a,b,c,d] of [[-145,-180,205,45],[-65,260,94,401]]){
   for(let j=Math.floor(b/step+n/2);j<=d/step+n/2;j++)for(let i=Math.floor(a/step+n/2);i<=c/step+n/2;i++){
    m[(j*n+i)*4]=Math.round(sat(.5+height((i+.5-n/2)*step,(j+.5-n/2)*step)/40)*255);
   }
  }
  function stamp(x,z,r,inset,t,gain){
   const y=(z/step+n/2),u=x/step+n/2,q=r/step;
   for(let j=Math.floor(y-q);j<=y+q;j++)for(let i=Math.floor(u-q);i<=u+q;i++){
    const k=(j*n+i)*4+t,d=Math.sqrt((i+.5-u)**2+(j+.5-y)**2)*step;
    m[k]=Math.max(m[k],Math.round(gain*ramp(r,inset,d)));
   }
  }
  for(let s=0;s<line.length;s+=.56){const p=line.at(s);stamp(p.x-3.35,p.z-5.9,3.68,1.13,1,233);stamp(p.x,p.z,3.76,0,1,61)}
  for(let i=0;i<line.count;i++){let p=line.at(line.pier(i));stamp(p.x,p.z,4.8,1.58,2,255)}
  const texture=new T.DataTexture(m,n,n);texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
 }
 return {height,floor:floorAt,waterMap,block,inside,obstacles,canGrow,pathDist,region,line,roads};
}

// Close to the camera the footpath changes from yellow granite to shell sand.
// All frequencies are world-locked. Their slope is used for the raking-light relief.
const groveTime={value:0},groveDay={value:1};
const landByCamera=new WeakMap();
export function loamLight(s){
 groveTime.value=s.time;groveDay.value=s.daylight;
 landByCamera.get(s.camera)?.update(s);
}
function loam(){
 const m=standard({side:T.DoubleSide});
 const d=new Uint8Array(512*512*4);
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   const k=(j*512+i)*4;
   d[k]=Math.round(255*hash(i,j));d[k+1]=Math.round(255*noise(i/4,j/4));
   d[k+2]=Math.round(255*noise(i/12,j/12));d[k+3]=255;
 }
 const tx=new T.DataTexture(d,512,512);tx.wrapS=tx.wrapT=T.RepeatWrapping;
 tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipMapLinearFilter;tx.anisotropy=6;tx.generateMipmaps=true;tx.needsUpdate=true;
 m.onBeforeCompile=p=>{
   Object.assign(p.uniforms,maps);
   p.uniforms.dirt={value:tx};p.uniforms.groveTime=groveTime;p.uniforms.groveDay=groveDay;
   const [sand,rock]=coastTex();p.uniforms.coast={value:sand};p.uniforms.cliff={value:rock};
   p.vertexShader='varying vec3 loc; varying vec2 walk;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n loc=position;walk=uv;');
   p.fragmentShader=stoneHeader+'uniform float groveTime,groveDay;uniform sampler2D dirt,coast,cliff; varying vec3 loc; varying vec2 walk;\n'+p.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 st=loc.xz+loc.y*vec2(.28,.56);
    vec3 n=texture2D(dirt,st*.251).rgb;
    vec3 k=texture2D(dirt,st*.056).rgb;
    vec3 f=texture2D(dirt,st*.014+loc.zy*.0015).rgb;
    float grain=(n.x-.5)*.38+(n.g-.5)*.127;
    float bank=smoothstep(.0,1.0,1.85-loc.y+.36*k.g);
    float track=1.-smoothstep(.775,1.35,walk.x+.26*(k.g-.5)+.19*(n.b-.5)+.59*(f.b-.5));
    vec3 gravel=mix(vec3(.66,.435,.218),vec3(.934,.786,.54),f.g*.53+k.b*.41);
    float grit=smoothstep(.785,.94,k.x)*.58+smoothstep(.76,.88,n.g)*.47;
    gravel+=grit*vec3(.16,.18,.16)-smoothstep(.75,.97,1.-k.g)*.071;
    vec3 dune=mix(vec3(.94,.798,.565),vec3(.706,.507,.24),k.b*.58);
    dune*=mix(vec3(.46,.55,.65),vec3(1.),smoothstep(.09,.63,loc.y+.114*k.g));
    vec3 gritN=texture2D(ph_gritN,st*.281).xyz*2.-1.;
    vec3 dirtA=texture2D(ph_sandstone,st*.236).rgb;
    vec3 dirtB=texture2D(ph_grit,st*.218+.111).rgb;
    float sharp=dirtB.g-.21;
    float seam=smoothstep(.32,1.25,walk.x);
    float accents=.76+.283*f.g+.686*seam;
    float textureG=clamp(.806+(dirtA.g-.39)*2.33+accents*(sharp*.981+.122*gritN.x-.16*gritN.y),.286,1.72);
    gravel*=vec3(1.04,1.,.968)*textureG;
    float gravelBits=smoothstep(.271,.534,dirtB.r+.093*(n.r-.5));
    gravel=mix(gravel,mix(vec3(.153,.172,.155),vec3(.775,.719,.62),dirtB.g*1.577),gravelBits*(.38+.4*seam));
    float rimmed=clamp(track+.44*(k.g-.5)*seam+.26*seam*(dirtA.r-.5),.0,1.);
    vec3 c=mix(diffuseColor.rgb*(1.+.69*(dirtA.g-.393)),gravel,rimmed);
    dune*=vec3(.63)+texture2D(coast,st*.217).rgb*1.26;
    c=mix(c,dune,bank);
    float slope=1.-smoothstep(.348,.706,walk.y+.26*(f.b-.5));
    vec3 rock=mix(vec3(.091,.112,.123),vec3(.311,.29,.23),.5*k.g+.5*f.x);
    rock=mix(rock,texture2D(cliff,st*.158).rgb,.71);
    c=mix(c,rock,slope);
    float wood=(1.-smoothstep(16.,39.,abs(loc.x)))*smoothstep(48.,64.,-loc.z)*(1.-smoothstep(125.,146.,-loc.z));
    wood=max(wood,(1.-smoothstep(17.,32.,abs(loc.x-120.)))*(1.-smoothstep(12.,29.,abs(loc.z+3.)))*smoothstep(11.,14.,loc.y));
    if(wood>.002){
      float t=groveTime;
      vec2 drift=.00123*vec2(sin(t+.33*loc.z),cos(.47*t+.71*loc.x));
      float light=texture2D(dirt,loc.xz*.011+drift).g*.47+.39*texture2D(dirt,st*.044-2.*drift).b+.14*texture2D(dirt,st*.096).b;
      float speck=smoothstep(.57,.735,light);
      float opening=1.-smoothstep(.0,5.,length(loc.xz-vec2(8.4,-83.94)));
      float moss=smoothstep(.43,.69,k.b);
      c=mix(c,vec3(.067,.153,.107)*(.5+f.b),wood*moss*.42);
      c*=mix(vec3(1.),vec3(.306,.479,.57)+vec3(.89,.768,.463)*(speck*.79+opening*.27),wood);
      c+=wood*vec3(.01,.044,.079)*(1.-groveDay);
    }
    diffuseColor.rgb=c*max(.38,1.+grain+.22*(k.b-.5)+.26*(f.x-.5));
   `);
 };
 return m;
}
export function drawTerrain(scene,ctx){
 const detail=terrainDetail();
 if(ctx.camera)landByCamera.set(ctx.camera,detail);
 const mat=loam(),low=col(0x478944),high=col(0xb3cf51),green=col(0x77b14b);
 for(const [x0,z0,x1,z1] of [[-128,-170,196,41],[-52,271,88,392]]){
  const L=32;
  for(let x=x0;x<x1;x+=L)for(let z=z0;z<z1;z+=L){
   // Separate axis spacing keeps adjacent edges identical. Retain the
   // original half-metre samples across all tunnel portals and skylights.
   const dx=ctx.mobile&&(x<64||x>=160)?1:.5,dz=ctx.mobile&&z!==-10?1:.5;
   const n=Math.min(L,x1-x)/dx+1,m=Math.min(L,z1-z)/dz+1;
   let b=new Batch(),p=V(),norm=V(),c=col(0);
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    let X=x+i*dx,Z=z+j*dz,Y=height(X,Z);
    p.set(X,Y,Z);
    norm.set(height(X-.28,Z)-height(X+.28,Z),.56,height(X,Z-.28)-height(X,Z+.28)).normalize();
    c.copy(low).lerp(high,sat(fbm(X*.125,Z*.124)*1.72-.28)).lerp(green,.31*noise(X*.44,Z*.44));
    let d=Y<-.7?3:Math.min(3,pathDist(X,Z));
    let o=b.p.length/3;
    const ao=1-.176*ramp(26,12,Math.abs(X))*ramp(-48,-65,Z)*ramp(-118,-102,Z);
    b.add(p,norm,c,ao);b.st.push(d,norm.y);
    if(X>95.5&&X<145&&Z>-4.73&&Z<7.98){
     if(X===96||X===144.5)continue;
     if(Math.abs(Z-1.35)<2.5&&[103.5,115.5,124.5,136.5].some(q=>Math.abs(X-q)<1.286))continue;
    }
    if(i&&j&&(Y>-.125||b.p[(o-1)*3+1]>-.125||b.p[(o-n)*3+1]>-.125||b.p[(o-n-1)*3+1]>-.125))b.i.push(o-n-1,o-1,o,o-n-1,o,o-n);
   }
   if(b.i.length)detail.tile(b.send(scene,mat,true,true),n,m);
  }
 }
 const rd=rng(355),small=new Batch();
 for(let t=0;t<18540;t++){
   const ribbon=pathSegments[t%pathSegments.length],j=Math.floor(rd()*(ribbon.length-1)),k=rd();
   let x=mix(ribbon[j].x,ribbon[j+1].x,k)+(rd()-.5)*3.22;
   let z=mix(ribbon[j].z,ribbon[j+1].z,k)+(rd()-.5)*3.22;
   if(z>-2&&z<5&&x>17||z<293&&z>276)continue;
   let y=height(x,z);if(y<-.08)continue;
   let r=.012+.034*rd()**2,p=V(x,y+.015,z),u=rd(),c=col(0x987050).lerp(col(0xfff3cb),u);
   const a=V(x-r,y-.004,z+r*.7),b=V(x+r,y,z+r*.57),d=V(x+.37*r,y-.003,z-r),e=V(x-r,y-.002,z-r*.63);
   small.tri(a,b,p,c,.8,.8,1).tri(b,d,p,c).tri(d,e,p,c,.85,.9,1).tri(e,a,p,c);
 }
 const stones=small.send(scene,standard(),false,true);
 ctx.region.add(stones,82,-1,false);detail.setStones(stones);
 detail.setHills(distantIslands(scene));
}
function distantIslands(scene){
 const R=rng(175),g=new Batch();
 for(let l=0;l<21;l++){
  const angle=tau*(l+.33*R())/21,dist=850+1100*R(),w=182+470*R();
  const f=V(Math.sin(angle),0,Math.cos(angle)),r=V(f.z,0,-f.x);
  const H=(.33+.67*R())*(f.z>.67?69:203);
  if(f.z>.77&&R()<.6)continue;
  for(let row=0;row<3;row++){
   const ink=col(['#418798','#275e75','#2d6468'][row]);
   const A=ink.clone().lerp(col('#a1ccce'),.53);
   for(let j=0;j<=163;j++){
    let d=2*j/163-1,s=fbm(d*11,l*26+row*.22),h=H*(1-d**2)*(s*1.18+.18)*[1,.68,.38][row];
    let p=f.clone().multiplyScalar(dist-row*65+23*s).addScaledVector(r,w*d);
    let i=g.p.length/3;
    g.add(p.clone().setY(-1),UP,A);g.add(p.clone().setY(h*.41),UP,ink.clone().lerp(A,s*.84));g.add(p.setY(h),UP,ink,.8+.43*s);
    if(j)g.i.push(i-3,i-2,i-1+2,i-3,i+1,i,i-2,i-1,i+2,i-2,i+2,i+1);
   }
  }
 }
 return g.send(scene,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),false,false);
}
