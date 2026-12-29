import * as T from 'three'
import {V,Batch,tau} from './core.js'
import {Batch as Paper} from './trainMesh.js'
import {stationInk} from './platformInk.js'
import {platformMaterials} from './platformMaterials.js'
import {mount} from './tiles.js'
import {stations,platforms} from './platformPlan.js'

function station(scene,ctx,id,mat,areas,plan){
 const [x,z,d]=stations[id],root=new T.Group(),near=new T.Group()
 root.name=id?'灯屿站':'汐见站'
 root.rotation.y=d*Math.PI*.5;root.position.set(x,7.5,z)
 scene.add(root);root.add(near)
 const [main,fine,light,panes,cloth,leaves]=plan.parts
 const paper=new Paper(),anim=[]
 for(const [name,x,y,z,w,h,axis='X'] of plan.signs){
  if(!areas[name])throw new Error('Unknown station sign '+name)
  paper.panel('#ffffff',axis,[x,y,z],w,h,0,1,areas[name])
 }
 for(const rect of plan.blocks)ctx.block(...rect)
 for(const [x,y,z,side] of plan.clocks){
  const p=h=>V(x,y,z+side*h)
  for(let j=0;j<3;j++){
   const b=new Batch()
   b.box(V(0,[.059,.083,.071][j],0),[.019,.012,.005][j],[.142,.199,.268][j],.004,j===2?0xd64e27:0x173043)
   if(!j)b.pole(V(0,0,-.006),V(0,0,.006),.016,.016,0xbd8135,14)
   const hand=b.send(root,mat.hands,false,false)
   hand.matrixAutoUpdate=true
   hand.position.copy(p(.138+.006*j));hand.layers.set(1)
   anim.push(s=>{
    const e=s.time+10*3600+11*60+36
    hand.rotation.z=-side*e*tau/[43200,3600,60][j]
    hand.visible=near.visible
   })
  }
 }
 const shell=mount(root,main,mat.m),bulbs=mount(root,light,mat.bulbs,false,false)
 const detail=mount(near,fine,mat.f,false,true),flowers=mount(near,leaves,mat.leaves,false,true)
 const ribbons=mount(near,cloth,mat.cloth,false,true),glass=mount(near,panes,mat.pane,false,false)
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
export function makePlatforms(scene,ctx,ready){
 ctx.stationsBaked=!!ready
 const plans=ready||platforms()
 const {tex,areas}=stationInk(),mat=platformMaterials(tex)
 const stops=stations.map((_,j)=>station(scene,ctx,j,mat,areas,plans[j]))
 return {stops,update(s){mat.update(s);for(const place of stops)place.update(s)}}
}
