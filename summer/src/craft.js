import * as T from 'three';
import {V,col} from './core.js';
const store=new WeakMap(),color=new T.Color();
export function meshData(entries){
 if(store.has(entries))return store.get(entries);
 const data={};
 for(const [name,[n,lo,unit,encoded]] of Object.entries(entries)){
  const str=atob(encoded),bin=new ArrayBuffer(str.length),bytes=new Uint8Array(bin);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  const fp=new Float32Array(n*3),normal=new Int8Array(n*3),rgb=new Float32Array(n*3);
  const d=new Uint16Array(bin,0,6*n),sn=new Int8Array(bin);
  for(let i=0;i<n;i++){
   let j=3*i,k=12*i;
   for(let q=0;q<3;q++){fp[j+q]=lo[q]+unit[q]*d[i*6+q];normal[j+q]=sn[k+6+q]}
   color.setRGB(bytes[k+9]/255,bytes[k+10]/255,bytes[k+11]/255,T.SRGBColorSpace).toArray(rgb,j);
  }
  let idx=n>=65536?new Uint32Array(bin,n*12):new Uint16Array(bin,n*12);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(fp,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true));g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();data[name]=g;
 }
 store.set(entries,data);return data;
}
export function sculpture(parent,entries,materials={}){
 const group=new T.Group(),parts={};
 let standard=materials.base??new T.MeshStandardMaterial({vertexColors:true,roughness:.62});
 for(const [name,g]of Object.entries(meshData(entries))){
   const material=materials[name]??standard;
   const o=new T.Mesh(g,material);o.name=name;o.castShadow=!material.transparent;o.receiveShadow=true;
   group.add(o);parts[name]=o;
 }
 parent?.add(group);return {group,parts};
}
export function localFrame(root,x,y,z,yaw=0){
 let group=new T.Group();root.add(group);group.position.set(x,y,z);group.rotation.y=yaw;return group;
}
