// Folded flexible connections. Every ring interpolates between the *actual*
// poses of the two adjacent car ends. The deck stays continuous on a curve.
import * as T from 'three'
import { Batch } from './trainMesh.js'
export function gangway(front,back,material){
 const B=new Batch()
 const v=(x,y,t)=>[x,y,t]
 const n=14
 // Inner folds, outer folds and ribbed pavement. t runs from one car to the other.
 for(let i=0;i<n;i++){
  const t=i/n,b=(i+1)/n
  const off=i%2?.048:0,h=i%2?0:.048
  for(let d of [-1,1]){
   const x=(.53+off)*d,z=(.53+h)*d
   const X=(.679+off)*d,Z=(.679+h)*d
   B.quad(v(x,1.083,t),v(x,3.058,t),v(z,3.058,b),v(z,1.083,b),i%2?'#4d6570':'#718189',[ -d,0,0 ])
   B.quad(v(X,1.006,t),v(X,3.193,t),v(Z,3.193,b),v(Z,1.006,b),i%2?'#162635':'#364a5b',[d,0,0])
  }
  B.quad(v(-.74,3.201+off,t),v(.74,3.201+off,t),v(.74,3.201+h,b),v(-.74,3.201+h,b),i%2?'#2c3f4d':'#4c6070',[0,1,0])
  B.quad(v(-.597,3.043,t),v(.597,3.043,t),v(.597,3.043,b),v(-.597,3.043,b),i%2?'#c1bd9d':'#a7ab9c',[0,-1,0])
  B.quad(v(-.68,1.101,t),v(.68,1.101,t),v(.68,1.101,b),v(-.68,1.101,b),i%2?'#7d8c91':'#536771',[0,1,0])
  B.quad(v(-.68,1.009,t),v(.68,1.009,t),v(.68,1.009,b),v(-.68,1.009,b),'#303e50',[0,-1,0])
 }
 const mesh=B.mesh(material)
 mesh.name='Articulated bellows & bridge plate'
 const xyz=mesh.geometry.attributes.position
 xyz.setUsage(T.DynamicDrawUsage)
 mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,2.11,-8.2),1.86)
 front.add(mesh)
 const p=new T.Vector3(),q=new T.Quaternion(),b=new T.Vector3()
 return ()=>{
  q.copy(front.quaternion).invert()
  b.subVectors(back.position,front.position).applyQuaternion(q)
  q.multiply(back.quaternion)
  for(let i=0;i<xyz.count;i++){
   const s=i*3,x=B.pos[s],y=B.pos[s+1],t=B.pos[s+2]
   p.set(x,y,7.813).applyQuaternion(q).add(b)
   xyz.setXYZ(i,x+(p.x-x)*t,y+(p.y-y)*t,-7.813+(p.z+7.813)*t)
  }
  xyz.needsUpdate=true
 }
}
