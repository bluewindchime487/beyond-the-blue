import * as T from 'three'
import {V,UP,Batch,rng,paint} from './core.js'
import {Batch as Paper} from './trainMesh.js'
import {stationInk} from './platformInk.js'
import {platformMaterials} from './platformMaterials.js'
import {buildings} from './platformArchitecture.js'
import {bench,flowerPot,streetLamp} from './platformScenery.js'

const cobalt=0x365f74,cream=0xffefc8,blue=0x3d8385,gold=0xf1bb57,iron=0x354957
const stations=[[55,4,1],[20,285,-1]]
function foundation(k){
 const {main,fine,rnd}=k
 // Platform is 1.56 to 8.60 metres from track centre, top 1.10 above rail.
 main.box(V(5.092,-.263,0),7.016,.526,55.186,0xc5bfac)
 main.box(V(5.264,-.584,0),6.498,.184,55.168,0x7e8a87)
 main.box(V(1.616,-.176,0),.108,.343,55.179,0xb6ac93)
 main.box(V(1.598,-.104,0),.078,.074,55.197,0xffe7b1)
 main.box(V(1.593,-.157,0),.071,.027,55.19,0x397e7e)
 main.box(V(2.112,.003,0),.301,.006,55.165,0xf8b736)
 main.box(V(2.348,.002,0),.059,.004,55.159,cream)
 for(let j=-46;j<46;j++){
  let z=j*.60+.30
  main.box(V(1.738,.001,z),.347,.005,.592,paint(0xe0d9c3,.902+.113*rnd()))
  fine.box(V(1.602,.005,z),.046,.005,.594,0xfff9da)
  fine.box(V(1.901,.002,z),.011,.005,.59,0x837f71)
  if(j%3===0){
   fine.box(V(1.576,-.233,z),.032,.095,.391,cobalt)
   for(let i=-1;i<=1;i++)fine.box(V(1.559,-.234,z+.109*i),.014,.07,.081,gold)
  }
 }
 for(let j=-5;j<=5;j++){
  let z=j*5.16
  main.box(V(5.103,-.794,z),6.036,.405,.51,0x9a9f97)
  for(let x of [2.603,6.545]){
   main.box(V(x,-4.817,z),.527,8.34,.473,0x819697)
   main.box(V(x,-1.327,z),.736,.72,.716,0xadada1)
   main.bar(V(x,-2.563,z),V(x+(x<4?1.578:-1.64),-.871,z),.303,.325,0x758a91)
   main.box(V(x,-6.854,z),.597,.141,.52,0x3b656d)
  }
 }
 for(let j of [-1,1])for(let offset of [-16.4,0,16.4]){
  let z=offset+j*5.8
  for(let side of [-1,1]){
   let zz=z+.734*side
   fine.box(V(2.789,.006,zz),.719,.007,.048,0xfff4de)
   fine.box(V(3.171,.006,zz-side*.117),.049,.007,.281,0xfff4de)
  }
  fine.tri(V(2.534,.009,z-.115),V(2.534,.009,z+.115),V(2.716,.009,z),0xffefcc)
  fine.box(V(2.824,.007,z),.261,.006,.066,0xffefd1)
 }
 for(let s of [-1,1]){
  const z=s*27.449
  for(let i=0;i<6;i++){
   const x=1.891+i*1.279
   main.box(V(x,.521,z),.088,1.036,.085,cobalt)
   fine.box(V(x,.058,z),.211,.106,.207,iron)
   for(let y of [.562,.703])fine.box(V(x,y,z),.092,.059,.093,gold)
  }
  for(let y of [.215,.527,1.017])main.box(V(5.093,y,z),6.487,.051,.058,y<1?blue:cream)
  for(let i=0;i<6;i++){
   const v=s*(27.405-i*1.517)
   main.box(V(8.329,.471,v),.081,.924,.085,cobalt)
   fine.box(V(8.329,.073,v),.141,.127,.167,iron)
   if(i<5)for(let y of [.284,.58,.907])main.box(V(8.329,y,v-.761*s),.058,.047,1.537,y<.71?blue:cream)
  }
  k.block(8.33,s*23.637,.166,7.763)
  streetLamp(k,19.8*s)
  bench(k,6.248,s*17.351,2.711)
  for(let j=0;j<3;j++)flowerPot(k,6.036+j*.248,.01,s*(15.617-j*.41),.192+j*.04,0,j===1?0x34888b:0xbe6844)
  for(let j=0;j<3;j++)flowerPot(k,7.191,.01,s*(24.634+j*.73),.233+j*.036,0,j===1?0x4b8197:0xc27650)
 }
}
function station(scene,ctx,id,mat,areas){
 const [x,z,d]=stations[id],root=new T.Group(),near=new T.Group()
 root.name=id?'灯屿站':'汐见站'
 root.rotation.y=d*Math.PI*.5;root.position.set(x,7.5,z)
 scene.add(root);root.add(near)
 const [main,fine,light,panes,cloth,leaves]=Array.from({length:6},()=>new Batch())
 const paper=new Paper(),anim=[]
 const sign=(name,x,y,z,w,h,axis='X')=>{
  if(!areas[name])throw new Error('Unknown station sign '+name)
  paper.panel('#ffffff',axis,[x,y,z],w,h,0,1,areas[name])
 }
 function block(dx,dz,width,depth){
  const X=x+dz*d,Z=z-dx*d
  ctx.block(X-depth*.5,Z-width*.5,X+depth*.5,Z+width*.5)
 }
 const k={id,main,fine,light,panes,cloth,leaves,root,near,sign,block,mat,anim,rnd:rng(1789+id*61)}
 foundation(k)
 buildings(k)
 const shell=main.send(root,mat.m),bulbs=light.send(root,mat.bulbs,false,false)
 const detail=fine.send(near,mat.f,false,true),flowers=leaves.send(near,mat.leaves,false,true)
 const ribbons=cloth.send(near,mat.cloth,false,true),glass=panes.send(near,mat.pane,false,false)
 const graphics=paper.mesh(mat.print)
 graphics.name='Station enamel & posters'
 root.add(graphics)
 near.traverse(obj=>obj.layers.set(1))
 detail.name='Joinery & fittings';flowers.name='Flowerpots';ribbons.name='Pennants';if(glass)glass.name='Kiosk glass'
 shell.name='Platform canopy and slab';bulbs.name='Hanging lamps'
 return {root,update(s){
  const dist=Math.hypot(s.camera.position.x-x,s.camera.position.z-z)
  root.visible=dist<685;near.visible=dist<(s.quality>=2?63:42)
  graphics.visible=dist<141
  for(const f of anim)f(s)
 }}
}
export function makePlatforms(scene,ctx){
 const {tex,areas}=stationInk(),mat=platformMaterials(tex)
 const stops=stations.map((_,j)=>station(scene,ctx,j,mat,areas))
 return {stops,update(s){mat.update(s);for(const place of stops)place.update(s)}}
}
