import * as T from 'three';
import {V,limit} from './core.js';
import {specimen,flowerMaterial} from './gardenWind.js';
import {grassTemplate,grassMaterial} from './gardenGrass.js';
export {protectedSite,sanctuary,lanternWindows,roofOpening} from './gardenSoil.js';

import {area} from './gardenBeds.js';
const stride=10;
const names=['滨玫瑰','波斯菊','法兰西菊','朝颜','紫阳花','野青茅','狗尾草','蔓长春花','芒'];
// Stream one contiguous instance buffer per species and level, independent of
// the number of hillsides. A terrain cell can be rejected before any sampling.
export function meadow(parent,beds,u){
 const wild=flowerMaterial(u),grass=grassMaterial(u);
 const pool=[],byKind=[];
 for(const bed of beds){
    const {x,z,low,high}=bed;
    bed.sphere=new T.Sphere(V(x,(high+low)*.5,z),Math.hypot(area*.71+1.35,(high-low)*.5));
 }
 for(let kind=0;kind<names.length;kind++){
   const group=byKind[kind]=[];
   for(let lod=0;lod<4;lod++){
     const flower=kind<5||kind===7;
     let g=flower?specimen(kind===7?5:kind,lod):grassTemplate(lod,kind!==5,kind===8);
     const mat=flower?wild:grass;
     let m=new T.Mesh(g,mat.color);
     m.name=names[kind]+' · '+lod;
     m.frustumCulled=false;m.visible=false;m.layers.set(1);parent.add(m);
     m.customDepthMaterial=mat.shadow;m.castShadow=flower?lod<=2:lod<1&&kind!==5;
     m.receiveShadow=true;
     let n=(kind===5?[1300,7600,17000,32000]:[160,680,3500,9500])[lod];
     const buffer=new T.InstancedInterleavedBuffer(new Float32Array(stride*n),stride);
     buffer.setUsage(T.DynamicDrawUsage);
     for(let [name,size,index] of [['root',3,0],['stature',4,3],['dye',3,7]])g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,index));
     const slot={g,m,buffer,a:buffer.array,count:0,n,kind,lod,size:g.index.count/3};
     pool.push(slot);group.push(slot);
   }
 }
 const clip=new T.Frustum(),proj=new T.Matrix4(),ball=new T.Sphere();
 let primed=false,lastQ=-1,lastF=-1,lastTime=-50;const origin=V(99,198,22),rotation=new T.Quaternion();
 function update(s){
   const camera=s.camera,eye=camera.position;
   const quality=s.quality;
   const same=s.camera.position.distanceToSquared(origin)<.00029&&Math.abs(rotation.dot(camera.quaternion))>.999997;
   if(primed&&!s.force&&lastQ===quality&&Math.abs(lastF-camera.fov)<.114&&same)return;
   origin.copy(eye);rotation.copy(camera.quaternion);lastQ=quality;lastF=camera.fov;lastTime=s.time;
   const zoom=limit(58/camera.fov,.85,1.56);
   const q=(s.cpu?.278:[.48,.72,1.,1.19][quality])*zoom;
   const q2=q*q;
   const extent=s.cpu?19:s.fast?(s.budget<2?33:48):[68,98,128,164][quality];
   const meadowRange=s.cpu?8:s.fast?17:[22,35,49,61][quality];
   const flowerEnd=extent*extent,grassEnd=meadowRange*meadowRange;
   clip.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const slot of pool)slot.count=0;
   for(const cell of beds){
     if(cell.sphere.distanceToPoint(eye)>extent||!clip.intersectsSphere(cell.sphere))continue;
     const row=cell.items;
     for(let i=0;i<row.length;i+=11){
       const x=row[i],y=row[i+1],z=row[i+2],h=row[i+3],flag=row[i+10],k=flag&15;
       const dx=x-eye.x,dy=y+h*.61-eye.y,dz=z-eye.z;
       const d2=dx*dx+dy*dy+dz*dz;
       if(d2>(k===5?grassEnd:flowerEnd))continue;
       const phi=row[i+5],b=row[i+6];
       const rand=phi*.03125-Math.floor(phi*.03125);
       if(s.cpu&&d2>12+rand*135&&k>4)continue;
       let lod;
       if(k===5){
         if(d2>grassEnd*(.091+.9*rand))continue;
         if(d2>82*q2&&rand<.21)continue;
         const t=d2/(q2*(.635+h*.726)**2);
         lod=t<27?0:t<92?1:t<379?2:3;
       }else if(k===6||k===8){
         if(d2>grassEnd*(.42+rand))continue;
         lod=d2<25*q2?0:d2<81*q2?1:d2<312*q2?2:3;
       }else{
         if(d2>flowerEnd*(.11+.89*rand))continue;
         const t=d2/(q2*(.48+.59*h*row[i+4])**2);
         const near=s.dense&&k<4;
         lod=t<(near?11.5:6.73)?0:t<(near?64:49)?1:t<289?2:3;
         if(flag>=16&&!s.cpu&&d2<35*zoom*zoom){
           const hero=(s.dense||quality>=2)&&h>.942&&d2<18*zoom*zoom;
           lod=Math.min(lod,hero?0:1);
         }
       }
       ball.center.set(x,y+h*.563,z);ball.radius=(.821+(k<5?.25:.0))*h+.09;
       if(!clip.intersectsSphere(ball))continue;
       let slot=byKind[k][lod];
       if(slot.count>=slot.n)continue;
       const a=slot.a,j=slot.count++*stride;
       a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=h;a[j+4]=row[i+4];a[j+5]=phi;a[j+6]=b;
       a[j+7]=row[i+7];a[j+8]=row[i+8];a[j+9]=row[i+9];
     }
   }
   for(const slot of pool){
     const {g,m,count,buffer}=slot;
     m.visible=count>0||!primed;g.instanceCount=count;
     if(!count)continue;
     buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*stride);buffer.needsUpdate=true;
   }
   primed=true;
 }
 return {update,pool};
}
