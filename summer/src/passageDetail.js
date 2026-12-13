import * as T from 'three';
import {V,limit} from './core.js';
import {passageIndices} from './passageIndices.js';

// These variants share all vertex buffers, including the original scan's
// UV seams. Only the triangle lists differ. There is one copy per asset.
const variants=new WeakMap();
export function reindex(g,index){
  const alt=new T.BufferGeometry();
  for(const [name,a] of Object.entries(g.attributes))alt.setAttribute(name,a);
  alt.setIndex(new T.BufferAttribute(index,1));
  if(!g.boundingSphere)g.computeBoundingSphere();
  alt.boundingSphere=g.boundingSphere;
  alt.boundingBox=g.boundingBox;
  return alt;
}
function levels(g,key){
  if(!variants.has(g)){
    const all=[g];
    for(const encoded of passageIndices[key]){
      const packed=atob(encoded),bytes=new Uint8Array(packed.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=packed.charCodeAt(i);
      all.push(reindex(g,new Uint16Array(bytes.buffer)));
    }
    variants.set(g,all);
  }
  return variants.get(g);
}

// Reduce the effective distance for a narrow field of view, including
// binoculars. Do not let portrait layout or changing pixel ratio force
// excessive level changes. All distances in the hot loop are squared.
export function lensScale(s){
  const aperture=Math.tan(s.camera.fov*Math.PI/360)*1.73205;
  return limit(aperture,.107,1.34)*(s.budget<2?1.08:1.);
}
export function chooseLevel(prev,d2,limits){
  let i=prev;
  while(i<limits.length&&d2>limits[i]*(i===prev?1.12:1))i++;
  while(i>0&&d2<limits[i-1]*(i===prev?.86:1))i--;
  return i;
}

// The geometry and transforms registered here are stationary. Moving
// lantern glows and animated plants continue to use the regular scene.
export function stoneDetail(){
  const parts=[];
  let active=false;
  function add(o,key=o.geometry.userData.rockShape){
    if(!key)return;
    const g=o.geometry;
    o.updateWorldMatrix(true,false);
    if(!g.boundingSphere)g.computeBoundingSphere();
    const centre=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
    const size=V().setFromMatrixScale(o.matrixWorld);
    const r=g.boundingSphere.radius*Math.sqrt((size.x*size.z+size.y*(size.x+size.z))/3);
    const ranges=key==='span'||key==='bay'?[8.35]:
      key==='gate'?[8.62,44]:
      key==='lamp'||key==='glass'?[2.86,7.6,18.2]:
      key==='reef'?[1.68*r,3.73*r,8.4*r]:
      [1.83*r,5.13*r,11.6*r];
    const part={o,g,key,centre,ranges:ranges.map(v=>v*v),lod:0};
    parts.push(part);return part;
  }
  function update(s){
    if(!s.fast){
      if(active)for(const p of parts){p.lod=0;p.o.geometry=p.g}
      active=false;return;
    }
    active=true;
    const eye=s.camera.position,scale=lensScale(s)**2;
    for(const p of parts){
      const d2=eye.distanceToSquared(p.centre)*scale;
      const lod=chooseLevel(p.lod,d2,p.ranges);
      if(lod===p.lod)continue;
      p.lod=lod;
      p.o.geometry=lod?levels(p.g,p.key)[lod]:p.g;
    }
  }
  return {add,update};
}

// Batch only the two distant levels. They contain exactly the same faces
// as the individual rocks would use. An unchanged selection costs no upload.
export function portalBatch(parent,rocks){
  const positions=[],normals=[],uv=[],p=V(),m=new T.Matrix3();
  const items=[];
  let capacity=0;
  for(const part of rocks){
    const {o,g,key}=part;
    const remap=new Uint32Array(g.attributes.position.count);
    const variants=levels(g,key),sets=[];
    const a=g.attributes;
    m.getNormalMatrix(o.matrix);
    for(const lod of [2,3]){
      const src=variants[lod].index.array,out=new Uint32Array(src.length);
      for(let i=0;i<src.length;i++){
        const k=src[i];
        if(!remap[k]){
          remap[k]=positions.length/3+1;
          p.fromBufferAttribute(a.position,k).applyMatrix4(o.matrix);
          positions.push(p.x,p.y,p.z);
          p.fromBufferAttribute(a.normal,k).applyMatrix3(m).normalize().multiplyScalar(127).round();
          normals.push(p.x,p.y,p.z);
          uv.push(a.uv.array[k*2],a.uv.array[k*2+1]);
        }
        out[i]=remap[k]-1;
      }
      sets[lod]=out;
    }
    capacity+=Math.max(sets[2].length,sets[3].length);
    items.push({part,sets,previous:0});
  }
  const g=new T.BufferGeometry();
  const Type=positions.length/3<65535?Uint16Array:Uint32Array;
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
  g.setAttribute('uv',new T.Uint16BufferAttribute(uv,2,true));
  g.setIndex(new T.BufferAttribute(new Type(capacity),1).setUsage(T.DynamicDrawUsage));
  g.computeBoundingSphere();
  const proxy=new T.Mesh(g,rocks[0].o.material);
  proxy.name='远景';proxy.visible=false;
  proxy.receiveShadow=rocks[0].o.receiveShadow;proxy.castShadow=rocks[0].o.castShadow;
  parent.add(proxy);
  return s=>{
    if(!s.fast&&!proxy.visible)return;
    let dirty=false;
    for(const item of items){
      // The world updates Region before the passage on every frame.
      const {o,lod}=item.part,level=s.fast&&o.visible&&lod>=2?lod:0;
      if(item.previous!==level){item.previous=level;dirty=true}
      if(level)o.visible=false;
    }
    if(!dirty)return;
    let n=0;
    for(const {sets,previous} of items)if(previous){
      const indices=sets[previous];
      g.index.array.set(indices,n);n+=indices.length;
    }
    proxy.visible=n>0;
    g.setDrawRange(0,n);
    if(n){
      g.index.clearUpdateRanges();g.index.addUpdateRange(0,n);g.index.needsUpdate=true;
    }
  };
}

// The vault plants have four triangular leaf facets and four stem sides
// per growing node. Thin entire trailing vines in staggered groups. No leaf
// or stem is ever split and the near portions keep their original density.
export function vaultPlants(frame){
  const plants=frame.children.filter(o=>o.isMesh&&o.material.vertexColors&&o.geometry.hasAttribute('color'));
  const leaves=plants.find(o=>o.material.side===T.DoubleSide),stems=plants.find(o=>o.material.side===T.FrontSide);
  if(!leaves||!stems)return ()=>{};
  const leaf=leaves.geometry,stem=stems.geometry;
  const a=leaf.attributes.position,count=a.count/12;
  if(!Number.isInteger(count)||leaf.index.count!==count*12||stem.index.count!==count*24)return ()=>{};
  const bins=new Map();
  let vine=-1,bin;
  const prev=V(),p=V();
  for(let j=0;j<count;j++){
    p.fromBufferAttribute(a,j*12);
    if(!j||p.y>prev.y||prev.distanceToSquared(p)>.48){
      vine++;
      const band=(vine*7)%5,cell=Math.round(p.z/3);
      const id=cell*8+band;
      if(!bins.has(id)){
        const r=[1e5,16,22,32,47][band];
        bins.set(id,{at:V(39-p.z,12.63,1.35),r:r*r,show:true,from:[]});
      }
      bin=bins.get(id);
    }
    bin.from.push(j);
    prev.copy(p);
  }
  const layers=[[leaves,leaf,12],[stems,stem,24]].map(([mesh,g,n])=>{
    const coarse=reindex(g,new Uint16Array(g.index.count));
    coarse.index.setUsage(T.DynamicDrawUsage);
    return {mesh,g,n,coarse};
  });
  let running=false;
  return s=>{
    if(!s.fast){
      if(running)for(const o of layers)o.mesh.geometry=o.g;
      running=false;return;
    }
    let dirty=!running;running=true;
    const scale=lensScale(s)**2;
    for(const bin of bins.values()){
      const on=s.camera.position.distanceToSquared(bin.at)*scale<bin.r*(bin.show?1.08:.91);
      if(on!==bin.show){bin.show=on;dirty=true}
    }
    if(!dirty)return;
    for(const {mesh,g,n,coarse} of layers){
      const a=coarse.index,src=g.index.array;
      let length=0;
      for(const b of bins.values())if(b.show)for(const j of b.from){
        const start=j*n;
        for(let k=start;k<start+n;k++)a.array[length++]=src[k];
      }
      a.clearUpdateRanges();a.addUpdateRange(0,length);a.needsUpdate=true;
      coarse.setDrawRange(0,length);mesh.geometry=coarse;
    }
  };
}
