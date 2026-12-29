import * as T from 'three';

// An immutable CPU-side mesh can travel from a worker without copying,
// or it can be created inline for a browser which disallows blob workers.
export function tile(source){
 if(!source.i.length)return null;
 return {
  position:new Float32Array(source.p),normal:new Float32Array(source.n),
  color:new Float32Array(source.c),uv:source.st.length?new Float32Array(source.st):null,
  index:source.p.length>=3*65535?new Uint32Array(source.i):new Uint16Array(source.i)
 };
}
export function meshBuffer(packet){
 const g=new T.BufferGeometry();
 for(const name of ['position','normal','color','uv']){
    if(packet[name])g.setAttribute(name,new T.BufferAttribute(packet[name],name==='uv'?2:3));
 }
 if(packet.woodLine)g.setAttribute('woodLine',new T.BufferAttribute(packet.woodLine,4));
 g.setIndex(new T.BufferAttribute(packet.index,1));
 g.computeBoundingSphere();return g;
}
export function mount(parent,packet,material,cast=true,receive=true){
 if(!packet)return;
 const mesh=new T.Mesh(meshBuffer(packet),material);
 mesh.castShadow=cast;mesh.receiveShadow=receive;
 parent.add(mesh);mesh.updateMatrix();mesh.matrixAutoUpdate=false;
 return mesh;
}
