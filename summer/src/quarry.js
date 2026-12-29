import {readMesh} from './binary.js';
import * as T from 'three';
import {V,ramp,rng,noise,tau} from './core.js';
import {stoneKit} from './quarryData.js';
import {stoneDetail,portalBatch} from './passageDetail.js';
import lmap from './cove/lamp.webp';
import lnormal from './cove/lamp_n.webp';
import bmap from './cove/boulders.webp';
import bnormal from './cove/boulders_n.webp';
import rmap from './cove/roots.webp';
import rnormal from './cove/roots_n.webp';
import tmap from './cove/tide.webp';
import tnormal from './cove/tide_n.webp';
import mmap from './cove/masonry.webp';
import mnormal from './cove/masonry_n.webp';
import smap from './cove/stone.webp';
import snormal from './cove/stone_n.webp';
import sand from './cove/sand.webp';
import pmap from './cove/patch.webp';
import pnormal from './cove/patch_n.webp';
const waiting=[],maps=new Map(),shapes=new Map();
export function tex(data,srgb=true){
 if(maps.has(data))return maps.get(data);
 let done,reject;waiting.push(new Promise((a,b)=>{done=a;reject=b}));
 let t=new T.TextureLoader().load(data,done,void 0,reject);
 if(srgb)t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;
 maps.set(data,t);return t;
}
// Loading an image alone does not decode or upload its pixels. Request decode
// while the rest of the island is built and submit one texture at a time.
export const allReady=()=>Promise.all(waiting).then(()=>Promise.all(
  [...maps.values()].map(t=>t.image?.decode?.().catch(()=>{}))
));
export function* readyMaps(){
  for(const texture of maps.values())yield texture;
}
const bitmap={lamp:[lmap,lnormal],boulders:[bmap,bnormal],roots:[rmap,rnormal],tide:[tmap,tnormal],masonry:[mmap,mnormal],stone:[smap,snormal],patch:[pmap,pnormal]};
export function rockMaterial(key,gain=1){
 const [im,norm]=bitmap[key];
 const m=new T.MeshStandardMaterial({map:tex(im),normalMap:tex(norm,false),roughness:.924,normalScale:new T.Vector2(gain,gain)});
 return m;
}
export const coastTex=()=>[tex(sand),tex(pmap)];
export function natural(key,i=0){
 const name=key+'_'+i;if(shapes.has(name))return shapes.get(name);
 const [n,lo,scale,b64]=Object.values(stoneKit[key])[i];
 const b=readMesh(b64,n,14),buf=b.buffer;
 const d=new Uint16Array(buf,0,n*7),sn=new Int8Array(buf);
 let pos=new Float32Array(n*3),norm=new Int8Array(n*3),uv=new Uint16Array(n*2);
 for(let i=0;i<n;i++){
   for(let k=0;k<3;k++){pos[3*i+k]=lo[k]+scale[k]*d[7*i+k];norm[3*i+k]=sn[14*i+6+k]}
   if(key==='coast_rocks_02'){
     // The scan has a flat triangulated skirt. Fold it into the seafloor
     // without cutting the UVs or breaking the three shared LOD index sets.
     const x=pos[i*3],z=pos[i*3+2],y=pos[i*3+1];
     const flank=Math.hypot((x-2.6)/13.6,(z-5)/22.63);
     const seam=1.21*noise(x*.137+5.3,z*.171)-.604;
     const rim=ramp(.66,1.07,flank+.172*seam);
     const fissure=.55-Math.abs(noise(.215*x+.31*z,.247*z-1.72)*2.-1.);
     const notch=ramp(.23,.54,fissure)*ramp(1.17,3.44,y);
     pos[i*3+1]=y-4.11*rim-1.73*ramp(1.12,.38,y)+1.04*seam-.63*notch;
   }
   uv[2*i]=d[i*7+5];uv[2*i+1]=d[i*7+6];
 }
 let index=n>=65536?new Uint32Array(buf,n*14):new Uint16Array(buf,n*14);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();
 g.userData.rockShape=kinds[key]?.(i);
 shapes.set(name,g);return g;
}
const kinds={
 rock_moss_set_01:i=>'moss'+i,root_cluster_01:()=> 'root',
 coast_rocks_02:()=> 'reef',industrial_wall_lamp:i=>i?'glass':'lamp'
};
export function reefs(scene,ctx){
 const rock=rockMaterial('boulders',.69),land=rockMaterial('tide',.85),root=rockMaterial('roots',.69);
 rock.color.setHex(0xbcdbac);land.color.setHex(0xf1ffff);
 const r=rng(70);
 const lod=stoneDetail(),tiles=[];
 const mantle=new T.Group();mantle.position.set(39.,6.019-18*1.275,1.35);mantle.rotation.y=-Math.PI/2;mantle.scale.set(1.765,1.275,1);scene.add(mantle);mantle.updateMatrixWorld(true);
 function place(k,x,y,z,sx,sy,sz,a,m,far=118){
   let geom=natural(k,k==='rock_moss_set_01'?Math.floor(r()*6):0);
   const o=new T.Mesh(geom,m);
   o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=a;
   o.castShadow=o.receiveShadow=true;
   if(k!=='coast_rocks_02'){mantle.add(o);o.updateMatrixWorld(true)}else scene.add(o);
   if(k==='coast_rocks_02'){
     o.name=far>500?'洄游 · 远海礁群':'洄游 · 潮间带';
     tiles.push(o);
   }
   ctx.region.add(o,far);return o;
 }
 for(let side of [-1,1]){
   let z=side>0?-57:-105;
   const shoulder=(x,y,depth,sx,sy,sz)=>{
     // The exposed southern end is cut into the terrain. Leave its
     // rock slots empty and preserve the independent downstream seeds.
     if(x>7.43){r();r();return}
     let o=place('rock_moss_set_01',x,y,z+depth*side,sx,sy,sz,side<0?Math.PI:0,rock,86);
     o.rotation.y+=r()*.75;o.rotation.z=x<0?-.41:.41;
     // The arch is elliptical in world space. Fit each irregular shoulder
     // outside the lining in the unscaled portal frame. Do this before the
     // distance batches and the ivy's relief field read these transforms.
     if(Math.abs(x)<6){
       o.updateMatrix();
       const pos=o.geometry.attributes.position,p=V();
       let radius=Infinity,front=Infinity;
       for(let k=0;k<pos.count;k++){
         p.fromBufferAttribute(pos,k).applyMatrix4(o.matrix);
         const dy=Math.max(0,p.y-20.31),d2=p.x*p.x+dy*dy;
         radius=Math.min(radius,d2);
         if((p.z-z)*side>.247)front=Math.min(front,d2);
       }
       const nx=o.position.x,ny=Math.max(0,o.position.y-20.31);
       const clearance=Math.max(0,3.344-Math.sqrt(radius),3.857-Math.sqrt(front));
       if(clearance>0){
         const move=clearance*1.23/Math.max(.001,Math.hypot(nx,ny));
         o.position.x+=nx*move;o.position.y+=ny*move;
       }
     }
     if(x>5.1){
       const world=V().copy(o.position).applyMatrix4(mantle.matrixWorld);
       const bed=ctx.height(world.x,world.z);
       const k=ramp(5.12,7.39,x);
       o.position.y-=k*Math.max(0,world.y-bed+.89)/mantle.scale.y;
       o.scale.x*=1.-k*.43;o.scale.y*=1.-k*.44;
       o.updateMatrixWorld(true);
     }
     return o;
   };
   for(let f of [-1,1]){
     for(let j=0;j<5;j++){
       let x=f*(5.265+j*1.49),ly=18.32;
       shoulder(x+.543*f,Math.min(ly-.14,19.09)+.27*r(),-.76-j*.35,1.32+r()*.618,1.92+1.23*r(),1.43);
       shoulder(x+f*1.21,20.49+j*.34,-1.78,1.25+r(),2.37+r(),1.31);
     }
     for(let j=0;j<4;j++){
       shoulder(f*(4.76-.46*j),21.69+.91*j,-.897,1.31,.92,1.19);
     }
     let o=place('root_cluster_01',f*5.44,22.51,z-.995*side,.57,.61,.67,0,root,55);
     o.rotation.x=side*.622;o.rotation.z=-f*.54;
   }
   for(let j=-3;j<=3;j++){
     let x=1.57*j;
     const taper=side<0?ramp(4.2,.74,Math.abs(x)):0;
     shoulder(x,24.91+.61*r()-.078*x*x,-1.887,(1.3+r()*.75)*(1.-.29*taper),
       (2.3+r()*.76)*(1.-.22*taper),1.96-1.16*taper);
     // Shallow capstones at the portal, below the footpath on the ridge.
     // The eastern lip slopes down where the track leaves the hillside.
     const east=side<0?ramp(2.8,-1.4,x):0;
     shoulder(.845*x,25.42+.34*r()-.037*x*x-1.53*east,-.54,1.1,1.34,.81);
   }
 }
 // Break the tide line into individual outcrops, leaving the berth open.
 const shelf=[[-37.57,-.539,15.49,.202,.441,.142,-.46],[-17,-.30,10,.162,.25,.18,1.3],[-58,-.34,16,.231,.31,.19,.63],[-76,-.85,12,.443,.72,.46,.753],[11,-.62,8,.49,.51,.32,-.45],[44,-1.24,377,.45,.6,.52,.24],[-2,-.45,378,.22,.42,.31,-.3],[39,-.621,380,.232,.385,.14,-.2],[-21,-.376,375,.49,.71,.55,.33],[-43,-1.48,360,.83,.98,.674,1.43]];
 shelf.push([90,-.465,22.84,.347,.663,.223,.72],[116,-.637,30.4,.33,.687,.413,-.23],
 [136,-.588,28.36,.409,.819,.276,2.35],[149,-.616,20.71,.315,.772,.241,1.646]);
 for(let q of shelf)place('coast_rocks_02',...q,land,193);
 for(let i=0;i<9;i++){
   let s=4.3+r()*6;
   const a=.38*i+.15*r();
   let d=515+117*r();
   let x=Math.cos(a)*d,z=Math.sin(a)*d+22;
   if(x<190&&x>-198&&z>387)continue;
   let o=place('coast_rocks_02',x,-5,z,r()*1.33+1.63,s,r()*1.8+1,r()*tau,land,1230);
   o.castShadow=false;o.rotation.z=(r()-.5)*.14;
 }
 mantle.name='长夏隧道 · 洞口岩群';
 const mouths=[[],[],[],[]];
 for(const o of mantle.children){
   const part=lod.add(o);
   if(o.material===rock)mouths[(o.position.z<-81?2:0)+(o.position.x<0?1:0)].push(part);
 }
 for(const o of tiles)lod.add(o);
 const batches=mouths.map(list=>portalBatch(mantle,list));
 ctx.reefDetail=s=>{lod.update(s);for(const draw of batches)draw(s)};
}
