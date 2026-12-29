import * as T from 'three';
import {V,col,Batch,noise,hash,fbm,mix,standard,UP,rng,tau} from './core.js';
import {SPAN} from './track.js';

import {maps,stoneHeader} from './joinery.js';
import {coastTex} from './quarry.js';
import {leafMask,rainShadow,filteredSun,sunOnGravel} from './gardenLight.js';
import {terrainDetail} from './terrainDetail.js';
import {terrainLimits,roads,height,floorAt,pathDist,depths,terraces} from './landform.js';
import {mount} from './tiles.js';
export {roads,lightPos,height,floorAt,pathDist,stationAt} from './landform.js';

export function createCoast(scene,region,line){
 const {obstacles,block,inside,canGrow}=terrainLimits();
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
 function waterMap(n=2048,precomputed=null){
  const m=precomputed??depths(line,n,SPAN);
  const texture=new T.DataTexture(m,n,n);texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
 }
 return {height,floor:floorAt,waterMap,block,inside,obstacles,canGrow,pathDist,region,line,roads};
}

// Close to the camera the footpath changes from yellow granite to shell sand.
// All frequencies are world-locked. Their slope is used for the raking-light relief.
const groveTime={value:0},groveDay={value:1},surfWind={value:.5};
const landByCamera=new WeakMap();
export function loamLight(s){
 groveTime.value=s.time;surfWind.value=s.wind;groveDay.value=s.daylight;rainShadow.value=s.rain??0;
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
   p.uniforms.leafMask=leafMask;p.uniforms.rainShadow=rainShadow;
   p.uniforms.dirt={value:tx};p.uniforms.groveTime=groveTime;p.uniforms.groveDay=groveDay;
   const [sand,rock]=coastTex();p.uniforms.surfWind=surfWind;p.uniforms.coast={value:sand};p.uniforms.cliff={value:rock};
   p.vertexShader='varying vec3 loc; varying vec2 walk;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n loc=position;walk=uv;');
   p.fragmentShader=stoneHeader+'uniform float groveTime,groveDay,rainShadow,surfWind;uniform sampler2D dirt,coast,cliff,leafMask; varying vec3 loc; varying vec2 walk;\n'+p.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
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
    // On upright faces the old top-down projection stretched every
    // stone into a thin stripe. Choose a second projection along the wall.
    vec3 faceNormal=abs(cross(dFdx(loc),dFdy(loc)));
    vec2 planar=faceNormal.x>faceNormal.z?loc.zy:loc.xy;
    vec2 ledges=vec2(loc.x-.31*loc.z,loc.y+.08*loc.x+.19*f.z);
    float shelf=smoothstep(79.,90.,loc.x)*smoothstep(9.,14.,loc.z)*(1.-smoothstep(32.,49.,loc.z));
    float incline=1.-smoothstep(.51,.934,walk.y+.163*(k.b-.5)+.098*(f.x-.5));
    vec2 cut=mix(planar,ledges,shelf);
    vec3 cliffTint=texture2D(cliff,cut*vec2(.109,.159)).rgb;
    float seamLine=.58+.383*sin(1.284*loc.y+.423*f.b+.08*loc.x+.243*k.z)+.067*k.z;
    rock=mix(rock,cliffTint,.592)*mix(vec3(.978,.936,.923),vec3(1.136,1.316,1.489),shelf)*(.796+.437*seamLine);
    slope=max(slope,shelf*incline);
    c=mix(c,rock,slope);
    vec3 skim=vec3(0.);
    if(loc.y<.59&&slope<.812){
      // The sand keeps a thin film after the sea recedes. Use the same
      // primary waves at the dry edge and finer air pockets on that film.
      vec2 p=loc.xz;
      float time=groveTime;
      vec4 angles=vec4(dot(p,vec2(-.1127,.1849)),dot(p,vec2(.2654,.0772)),
                       dot(p,vec2(.0976,-.4271)),dot(p,vec2(-.746,.287)))
                  -time*vec4(1.393,1.619,2.062,2.81)+vec4(4.13,1.73,5.39,.37);
      float height=dot(sin(angles),vec4(.105,.047,.052,.033))*(.52+.66*surfWind);
      float u=loc.y+.067*(k.z-.5)+.098*(f.z-.5)+.022*(n.y-.5);
      float runup=.076+.043*sin(1.223*time+.73*p.x+1.611*p.y);
      float ahead=u-height;
      float wet=1.-smoothstep(.104,.352,u-.26*height);
      float cover=1.-smoothstep(.016,runup+.077,ahead);
      float lip=1.-smoothstep(.003,.038,abs(ahead-.51*runup));
      float salt=smoothstep(.534,.756,n.z*.791+.379*k.y-.13*n.y);
      float bubbles=smoothstep(.31,.803,.56*n.y+.41*n.x+.27*k.z);
      float wash=clamp((.37+.62*bubbles)*cover+.43*lip+.36*salt*wet*wet,0.,1.);
      float damp=wet*(1.-slope);
      vec3 view=normalize(cameraPosition-loc);
      float fresnel=pow(1.-clamp(view.y,0.,1.),3.);
      vec3 brown=c*vec3(.876,.796,.718);
      vec3 blue=vec3(.109,.346,.538)*(.52+.577*cover);
      c=mix(c,mix(brown,blue,.13+.21*fresnel+.36*cover),damp);
      c=mix(c,vec3(.841,1.,1.),wash*damp);
      float grainLight=smoothstep(.69,.853,n.r*.58+.42*k.z);
      skim=groveDay*(blue*fresnel*.332+vec3(.941,.998,1.044)*(.115*wash+.65*grainLight*grainLight*(.181+fresnel)))*damp;
    }
    float wood=(1.-smoothstep(16.,39.,abs(loc.x)))*smoothstep(48.,64.,-loc.z)*(1.-smoothstep(125.,146.,-loc.z));
    wood=max(wood,(1.-smoothstep(17.,32.,abs(loc.x-120.)))*(1.-smoothstep(12.,29.,abs(loc.z+3.)))*smoothstep(11.,14.,loc.y));
    ${filteredSun}
    diffuseColor.rgb=c*max(.38,1.+grain+.22*(k.b-.5)+.26*(f.x-.5));
   `).replace('#include <opaque_fragment>','outgoingLight+=skim;'+sunOnGravel);
 };
 return m;
}
export function drawTerrain(scene,ctx,ready){
 const detail=terrainDetail();
 if(ctx.camera)landByCamera.set(ctx.camera,detail);
 const mat=loam();
 const {tiles,pebbles}=ready??terraces(ctx.mobile);
 for(const [info,n,m] of tiles)detail.tile(mount(scene,info,mat),n,m);
 const stones=mount(scene,pebbles,standard(),false,true);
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
