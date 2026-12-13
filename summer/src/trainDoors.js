// Sliding plug doors. A short outward displacement clears the jamb and
// polished handrails before each leaf runs parallel to the body.
import * as T from 'three'
import { Batch } from './trainMesh.js'
const white='#ffffff',honey='#f6be6a',jade='#078c86',ivory='#fff2c9',iron='#263c4a'
function leaf(B,G,A,uv,s,sign,z){
 const outside=s===1?'x':'X',inside=s===1?'X':'x'
 const p=(d,y,c=0)=>[d*s,y,z+c*sign]
 const pane=2.468,w=.455,h=.854,r=.083
 const box=(tint,d,y,b,c,a,t=0)=>B.box(tint,s*d,y,z+t*sign,b,c,a)
 // Recessed glazing and distinct inside / outside enamel.
 B.wall(ivory,outside,p(1.405,pane),w,h,r,.653,1.226,5)
 B.wall('#f1dca7',inside,p(1.356,pane),w,h,r,.653,1.226,5)
 B.trim('#ad885c',outside,p(1.406,pane),w+.055,h+.055,r+.027,.031,.01,5)
 B.trim(iron,outside,p(1.416,pane),w-.006,h-.006,r-.003,.017,-.017,5)
 B.reveal(iron,outside,p(1.401,pane),w-.037,h-.037,r-.018,.041,5)
 B.trim('#e8d7aa',inside,p(1.356,pane),w+.076,h+.076,r+.038,.031,.01,5)
 B.trim('#34485a',inside,p(1.346,pane),w+.014,h+.014,r+.007,.025,-.022,5)
 G.panel(white,outside,p(1.385,pane),w-.032,h-.032,r-.016,5)
 box('#874828',1.378,1.49,.043,.79,.652)
 box(jade,1.401,1.466,.026,.729,.651)
 box(ivory,1.391,1.83,.037,.059,.653)
 box('#186b6d',1.415,1.732,.008,.084,.649)
 box(honey,1.419,1.737,.006,.019,.65)
 box('#ffda85',1.419,1.786,.006,.012,.65)
 box('#265486',1.408,1.157,.015,.115,.65)
 box(honey,1.416,1.216,.008,.013,.648)
 box('#ae7244',1.355,1.485,.021,.748,.651)
 B.trim('#f3ca85',inside,p(1.343,1.486),.55,.607,.026,.011,.001,4)
 B.trim('#87552b',inside,p(1.342,1.493),.516,.558,.02,.007,.002,4)
 B.trim('#0f676b',outside,p(1.415,1.469),.496,.326,.054,.012,.005,4)
 B.panel('#117477',outside,p(1.421,1.469),.474,.301,.044,4)
 for(let j=-2;j<=2;j++){
  box('#13525a',1.422,1.465+.051*j,.004,.027,.406)
  box('#269790',1.43,1.475+.051*j,.017,.012,.412)
 }
 box(iron,1.38,2.08,.063,1.965,.023,-.316)
 box('#d19652',1.41,2.09,.011,1.945,.015,-.294)
 box('#9a6a3c',1.346,2.09,.011,1.945,.013,-.291)
 box('#917b56',1.38,2.088,.052,1.972,.014,.321)
 box('#6c4f40',1.38,1.121,.072,.046,.652)
 box('#e8bd6b',1.38,1.134,.077,.014,.647)
 box('#d0a75a',1.382,3.069,.067,.026,.644)
 for(let q of [-1,1]){
  B.rod('#ebd69a',p(1.335,1.529+.135*q,-.215),p(1.345,1.529+.135*q,-.215),.014,7)
 }
 B.soft('#f2c479',inside,p(1.342,1.788),.426,.127,.016,.014,.003,3)
 A.panel(white,inside,p(1.34,1.788),.408,.112,0,1,uv.door)
 A.panel(white,outside,p(1.412,1.919),.194,.073,0,1,uv.arrow)
}
export function doorModel(materials,uv){
 const group=new T.Group()
 group.name='Carriage doors'
 for(let d of [-1,0,1]){
  const B=new Batch(),G=new Batch(),A=new Batch()
  for(let z of [-5.8,5.8])for(let t of (d?[d]:[-1,1]))leaf(B,G,A,uv,d?1:-1,t,z+t*.329)
  const g=new T.Group()
  g.userData.travelSign=d
  g.name=d?'Sliding door pair':'Opposite doors'
  g.add(B.mesh(materials.shell,true),G.mesh(materials.window),A.mesh(materials.prints))
  group.add(g)
 }
 return group
}
export function slideDoors(group,opening){
 const t=Math.max(0,Math.min(1,opening))
 const raise=Math.min(1,t*5.3)
 const spread=Math.max(0,(t-.115)/.885)
 for(const g of group.children){
  const d=g.userData.travelSign
  if(d)g.position.set(.084*raise*(2-raise),0,d*.682*spread)
 }
}
