import {V,UP,paint,tau} from './core.js'
import {flowerPot,bunting,stationClock,hangingLights,postbox,bench} from './platformScenery.js'
const chalk=0xffefc9,slate=0x20495f,mint=0x3a918d,gold=0xebbb64,rust=0x8d5032,oak=0xb27246,mahogany=0x603628,iron=0x2e4453,blue=0x376a82,wood=0x815237
const Y=V(0,1,0),Z=V(0,0,1)
function pitched(k,x,h,z,w,d,slope,c,gable=true){
 const {main,fine,rnd}=k
 const a=Math.atan(slope),m=Math.cos(a),n=Math.sin(a)
 for(let j of [-1,1]){
  const X=V(m,-j*n,0),Y=V(j*n,m,0)
  const roof=V(x+j*w*.25,h-w*.25*slope,z)
  main.box(roof,w*.5/m,.156,d,c,X,Y,Z,.74)
  main.box(V(x+j*w*.5,h-w*.5*slope-.069,z),.119,.184,d+.043,slate)
  fine.box(V(x+j*w*.5,h-w*.5*slope-.114,z),.137,.043,d+.067,0xb5d4be)
  for(let side of [-1,1]){
   const edge=z+side*d*.5
   main.box(V(roof.x,roof.y-.055,edge),w*.5/m+.107,.241,.135,gable?chalk:slate,X,Y,Z)
   fine.box(V(roof.x,roof.y-.026,edge+side*.081),w*.5/m+.107,.065,.049,gable?wood:chalk,X,Y,Z)
  }
  const count=Math.round(d/(gable?.169:.48))
  for(let a=0;a<count;a++){
   const zz=z+d*((a+.5)/count-.5)
   let A=V(x,h+.091,zz),B=V(x+j*w*.5,h-w*.5*slope+.092,zz)
   if(gable)fine.pole(A,B,.044,.042,paint(c,.94+.29*rnd()),7)
   else fine.bar(A,B,.031,.037,paint(c,1.3))
  }
  for(let i=0;i<Math.floor(w/.522);i++){
   let t=.158+i*.244
   const P=V(x+j*t,h-slope*t,z)
   if(gable)fine.box(P.clone().addScaledVector(Y,.093),.036,.045,d,paint(c,.733),X,Y,Z)
   fine.box(P.clone().addScaledVector(Y,-.092),.21,.023,d,paint(gable?oak:0x95b9b9,.932+.116*rnd()),X,Y,Z)
  }
 }
 main.pole(V(x,h+.092,z-d*.5-.14),V(x,h+.092,z+d*.5+.14),.102,.102,c,15)
 for(let j of [-1,1]){
  const v=z+j*(d*.5+.142)
  fine.pole(V(x,h+.092,v),V(x,h+.092,v+j*.041),.102,.092,gold,15)
 }
}
function column(k,x,z,h,c){
 const {main,fine,block}=k
 block(x,z,.277,.277)
 main.box(V(x,.159,z),.278,.312,.28,0x9f9e8c)
 main.box(V(x,h*.5+.141,z),.157,h-.23,.162,c)
 main.box(V(x,.516,z),.18,.478,.185,slate)
 for(let y of [.262,.724,.78,h-.184,h-.022]){
  let a=y>2?.233:.205
  fine.box(V(x,y,z),a,.042,a,y>.73?gold:blue)
 }
 for(let u of [-1,1])fine.box(V(x+u*.076,h*.5+.29,z+.068),.019,h-.97,.016,paint(c,.67))
 for(let y of [.438,.64])fine.pole(V(x-.088,y,z),V(x-.104,y,z),.014,.011,0xd2ad72,7)
}
export function placard(k,tex,x,y,z,w,h,col=slate,reverse=false){
 const {main,fine,sign}=k
 main.box(V(x,y,z),.084,h+.119,w+.119,col)
 main.box(V(x-.047,y,z),.035,h+.045,w+.045,0xf0dfbd)
 sign(tex,x-.068,y,z,w,h)
 if(reverse)sign(tex,x+.045,y,z,w,h,'x')
 for(let v of [-1,1])for(let d of [-1,1]){
  const Y=y+v*(h*.5+.037),t=z+d*(w*.5+.037)
  fine.pole(V(x-.041,Y,t),V(x-.063,Y,t),.011,.009,gold,7)
 }
}
export function stationBoard(k,x,z){
 const {main,fine,block}=k
 for(let d of [-1,1]){
  const u=z+d*1.124;block(x,u,.235,.235)
  main.box(V(x,.109,u),.226,.211,.231,0x9ea093)
  main.box(V(x,1.153,u),.102,2.025,.099,slate)
  fine.box(V(x,2.127,u),.126,.067,.129,0xd4d8c0)
  fine.box(V(x,.225,u),.139,.052,.139,blue)
  for(let y of [1.123,1.938])fine.box(V(x,y,u),.127,.06,.135,gold)
 }
 block(x-.08,z,.148,2.619)
 placard(k,'sign'+k.id,x-.096,1.549,z,2.526,.846,slate,true)
 main.box(V(x-.076,2.069,z),.379,.083,2.836,mint)
 fine.box(V(x-.076,2.115,z),.239,.04,2.859,blue)
}
function countertop(k,x,z){
 const {main,fine,light,sign,panes,rnd}=k
 const box=(dx,y,dz,w,h,d,c)=>fine.box(V(x+dx,y,z+dz),w,h,d,c)
 const p=(dx,y,dz)=>V(x+dx,y,z+dz)
 main.box(p(.016,.886,0),.073,.228,2.647,mahogany)
 main.box(p(-.082,.997,0),.596,.083,2.638,oak)
 box(.638,.993,0,1.102,.092,2.694,wood)
 box(2.411,1.054,0,.993,.067,2.829,oak)
 for(let q of [-1,1])box(2.527,1.565,1.231*q,.673,1.012,.082,mahogany)
 box(-.334,1.041,0,.037,.014,2.613,gold)
 box(-.367,1.012,0,.029,.054,2.642,mahogany)
 for(let j of [-1,1]){
  box(-.11,.931,j*1.093,.332,.052,.064,wood)
  fine.bar(p(.003,.646,j*1.088),p(-.264,.92,j*1.088),.039,.046,wood)
 }
 // Service hatch with a low, circular speaking grille in the central pane.
 for(let j=-1;j<=1;j++){
  let t=.842*j
  panes.box(p(.009,1.683,t),.015,.931,.785,0x91d8d2)
  box(0,1.211,t,.082,.041,.841,oak)
  box(.002,2.149,t,.08,.045,.843,wood)
  if(j!==0){
   panes.box(p(.013,1.114,t),.016,.149,.788,0xa0dccc)
   box(.002,1.098,t,.088,.108,.812,oak)
   box(-.02,1.589,t,.025,.028,.814,wood)
  }
 }
 for(let j of [-1.265,-.423,.423,1.265]){
  box(.004,1.601,j,.083,1.185,.054,oak)
  box(-.035,1.605,j,.016,1.147,.029,0xdba766)
 }
 for(let dz of [-.19,.19]){
  box(-.038,1.165,dz,.035,.119,.094,iron)
  box(-.059,1.156,dz,.022,.026,.041,gold)
 }
 const sp=(dx,y=1.619,dz=0)=>p(dx,y,dz)
 fine.pole(sp(.032),sp(-.026),.136,.137,wood,36)
 fine.pole(sp(-.025),sp(-.036),.13,.126,gold,32)
 fine.pole(sp(-.035),sp(-.044),.115,.111,0xc18d4f,32)
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<11){
  const y=1.619+i*.029
  fine.pole(sp(-.043,y,j*.029),sp(-.047,y,j*.029),.008,.008,iron,7)
 }
 // Cash tray, brass service bell, booklets, pen pot and fare stand.
 box(-.215,1.054,0,.219,.018,.328,0xa86b43)
 box(-.215,1.065,0,.197,.008,.307,0x2a6a65)
 for(let j=0;j<6;j++){
  let dx=-.229+rnd()*.092,dz=-.119+rnd()*.189
  fine.pole(p(dx,1.069,dz),p(dx,1.073,dz),.014,.014,j%2?0xca9552:0xb2bfae,12)
 }
 const b=(y)=>p(-.185,y,.397)
 fine.pole(b(1.039),b(1.065),.064,.068,iron,24)
 fine.pole(b(1.064),b(1.113),.059,.034,gold,20)
 fine.pole(b(1.112),b(1.123),.036,.018,0xf9de86,20)
 fine.pole(b(1.121),b(1.143),.008,.008,iron,10)
 fine.pole(b(1.143),b(1.147),.016,.016,gold,12)
 box(-.119,1.199,-.666,.049,.294,.219,0x945d39)
 box(-.132,1.066,-.666,.144,.038,.28,wood)
 sign('fare',x-.148,1.202,z-.665,.201,.231)
 for(let i=0;i<9;i++)box(-.204,1.046+i*.008,.781,.156,.007,.237,paint(i%3?chalk:mint,.92+.12*rnd()))
 sign('poster0',x-.207,1.117,z+.78,.152,.225,'y')
 for(let h of [.107]){
  const q=(u,v=0)=>p(h+.309,u,v)
  for(let j=0;j<2;j++){
   let t=(j?1:-1)*.747
   fine.pole(q(1.041,t),q(1.146,t),.045,.057,j?mint:iron,13)
   for(let i=0;i<8;i++)fine.pole(q(1.096,t),q(1.193+rnd()*.057,t-.061+rnd()*.122),.005,.004,[0xd75236,0xffbe61,0x468395][i%3],6)
  }
 }
 // A shelf of paper ticket stock with individual numbered slots.
 for(let j=0;j<5;j++){
  const y=1.09+j*.191
  box(2.439,y,0,.33,.042,2.439,0x99603e)
  for(let i=0;i<11;i++){
   let t=(i-5)*.212
   box(2.413,y+.094,t,.27,.137,.195,paint([0xa85435,0x754938,0x9e663c,0x975330][Math.floor(rnd()*4)],.815+.26*rnd()))
   box(2.267,y+.093,t,.015,.058,.102,gold)
   box(2.257,y+.095,t,.008,.037,.071,0xffefc7)
   box(2.251,y+.094,t,.006,.009,.042,0x76502e)
  }
 }
 box(2.581,2.059,0,.631,.043,2.53,wood)
 box(2.628,1.506,0,.116,1.131,2.507,mahogany)
 for(let i=0;i<17;i++){
  const z=(i-8)*.084,h=.188+rnd()*.147
  box(2.41,2.081+h*.5,z,.218,h,.072,[0xb74838,0x287779,0xf6cd87,0x52698e,0xc1784b][i%5])
  box(2.298,2.111,z,.011,.021,.069,0xffe0b8)
 }
 light.box(p(.604,2.367,0),.158,.047,1.492,0xffeebb)
}
function booth(k){
 const {main,fine,panes,block,sign,rnd}=k
 const a=5.454,b=8.399,l=1.564,r=7.504,zc=(l+r)*.5,xc=(a+b)*.5
 block(xc,zc,b-a+.111,r-l+.13)
 block(5.258,4.175,.438,2.889)
 main.box(V(xc,.044,zc),b-a,.083,r-l,wood)
 main.box(V(xc,2.87,zc),b-a,.111,r-l,0xd6b386)
 main.box(V(b,1.46,zc),.113,2.87,r-l,0xe9c389)
 for(let d of [a,b]){
  for(let z of [l,r])column(k,d,z,2.88,wood)
  for(let j of [.18,.846,2.312,2.803])main.box(V(d, j,zc),.172,.124,r-l,wood)
 }
 // Tongue and groove planks. The centre of the front wall is open.
 for(let i=0;i<42;i++){
  let z=l+(i+.5)*(r-l)/42,sill=z>2.899&&z<5.584
  for(let x of [a,b]){
   let h=x===b?.884:(sill?.929:2.322)
   if(x===a&&z>5.827&&z<7.138)continue
   let tint=paint(oak,.869+rnd()*.227)
   main.box(V(x+(x===a?-.007:.008),h*.5,z),.128,h,.138,tint)
   fine.box(V(x+(x===a?-.073:.073),h*.5,z-.062),.009,h,.008,paint(tint,.499))
  }
  fine.box(V(a,2.592,z),.141,.52,.134,paint(0xd9a360,.76+.259*rnd()))
 }
 main.box(V(a,2.249,4.175),.113,.16,2.734,wood)
 for(let z of [2.865,5.553,5.831,7.183]){
  main.box(V(a-.031,1.407,z),.14,2.76,.109,wood)
  fine.box(V(a-.096,1.429,z),.023,2.708,.031,gold)
 }
 for(let z of [l,r]){
  const d=z===r?1:-1
  main.box(V(xc,1.455,z),b-a,2.834,.115,0xe8c48e)
  main.box(V(xc,.511,z+d*.055),b-a,1.012,.127,oak)
  for(let j=0;j<21;j++){
   let x=a+(j+.5)*(b-a)/21
   fine.box(V(x,.51,z+d*.132),.135,1,.037,paint(oak,.825+.262*rnd()))
  }
  for(let y of [.117,.974,2.341,2.774])main.box(V(xc,y,z+d*.119),b-a,.121,.154,wood)
  main.box(V(xc,1.638,z+d*.127),2.529,1.216,.08,wood)
  main.box(V(xc,1.638,z+d*.171),2.455,1.126,.028,0x36707a)
  for(let j=0;j<7;j++)fine.box(V(xc+(j-3)*.344,1.638,z+d*.193),.041,1.17,.051,0x966039)
  for(let y of [1.586,1.954])fine.box(V(xc,y,z+d*.201),2.484,.038,.039,oak)
  panes.box(V(xc,1.638,z+d*.183),2.451,1.122,.014,0x91dce5)
  main.tri(V(a,2.834,z),V(b,2.834,z),V(xc,3.671,z),0xe7c895)
  fine.bar(V(a,2.811,z+d*.083),V(xc,3.769,z+d*.083),.096,.091,wood)
  fine.bar(V(b,2.811,z+d*.083),V(xc,3.769,z+d*.083),.096,.091,wood)
  main.box(V(xc,3.174,z+d*.056),.152,.664,.111,wood)
  sign('seal',xc,3.166,z+d*.136,.543,.543,d>0?'z':'Z')
 }
 let door=6.499
 main.box(V(a,1.131,door),.09,2.211,1.302,0x462f28)
 for(let d of [-1,1]){
  let z=door+d*.323
  main.box(V(a-.062,1.138,z),.074,2.184,.632,0x8e5131)
  main.box(V(a-.109,1.432,z),.029,1.189,.537,0x2c4f56)
  panes.box(V(a-.133,1.429,z),.011,1.178,.529,0xbbdfd6)
  for(let j=0;j<5;j++)fine.box(V(a-.144,1.431,z+(j-2)*.102),.025,1.162,.021,oak)
  for(let y of [.165,.794,1.344,1.757,2.067])fine.box(V(a-.163,y,z),.039,.039,.619,oak)
  for(let n=0;n<5;n++)fine.box(V(a-.113,.484,z+(n-2)*.117),.035,.546,.108,paint(oak,.816+rnd()*.222))
  fine.pole(V(a-.182,.919,z-d*.249),V(a-.182,1.216,z-d*.249),.016,.016,gold,10)
 }
 placard(k,'time0',a-.149,1.567,2.194,.765,1.122,wood)
 placard(k,'ticket',a-.143,2.456,4.18,1.722,.347,wood)
 placard(k,'poster1',a-.221,1.475,6.511,.47,.707,wood)
 sign('gable0',b+.096,2.511,zc,2.274,.538,'x')
 for(let n of [-1,1]){
  const z=zc+n*1.407
  main.box(V(b+.081,1.529,z),.068,1.337,.918,wood)
  sign(n>0?'guide':'poster0',b+.12,1.526,z,.853,1.255,'x')
 }
 countertop(k,a,4.175)
 pitched(k,xc,3.834,zc,3.975,6.791,.476,0x356379,true)
 flowerPot(k,5.014,.004,2.007,.226,0,0x157981)
 flowerPot(k,5.017,.005,6.976,.227,0,0xd8754f)
}
function roofTruss(k,z,pivot,reach,level){
 const {main,fine}=k
 const p=(x,y)=>V(x,y,z)
 column(k,pivot,z,level,mint)
 main.bar(p(reach,level-.024),p(pivot+.928,level-.024),.155,.116,slate)
 main.bar(p(pivot,level-.803),p(reach+.218,level),.09,.101,mint)
 main.bar(p(pivot,level-.553),p(pivot+.792,level),.075,.088,mint)
 for(let j=0;j<4;j++){
  const t=(j+1)/5,x=pivot-(pivot-reach-.218)*t
  fine.bar(p(x,level-.803*(1-t)),p(x,level-.058),.036,.036,0xe3c47c)
 }
 for(let dir of [-1,1]){
  main.bar(p(pivot,level-.625),V(pivot,level-.038,z+dir*.659),.083,.083,mint)
  for(let y of [level-.132,level-.557]){
   fine.pole(V(pivot,y,z+dir*.079),V(pivot,y,z+dir*.104),.023,.021,gold,8)
  }
 }
}
function approach(k,stop){
 const {main,fine,sign}=k
 const depth=stop?3.437:3.647
 // Raised headboard directly over the road-to-platform passage.
 placard(k,'gable'+stop,depth,2.586,0,2.374,.557,slate,true)
 for(let s of [-1,1]){
  main.pole(V(depth,2.847,s*.947),V(depth,3.302,s*.947),.017,.017,iron,8)
  fine.box(V(depth,2.873,s*.947),.099,.147,.076,gold)
 }
 const p=stop?6.783:7.116
 for(let s of [-1,1]){
  const z=1.432*s
  main.box(V(p,2.588,z),2.023,.092,.101,mint)
  if(stop||s<0)column(k,p+.494,z,2.581,wood)
 }
 main.box(V(p+.549,2.581,0),.155,.155,3.087,mint)
 main.box(V(p+.547,2.305,0),.155,.471,1.085,slate)
 for(let d of [-1,1])main.bar(V(p+.53,2.51,d*1.134),V(p+.53,2.155,d*1.431),.065,.057,mint)
 placard(k,'arrow',p+.455,2.289,0,1.563,.297,slate)
 sign('platform',p+.637,2.329,0,.971,.46,'x')
}
function mainStop(k){
 const {main,fine,block}=k
 booth(k)
 for(let z of [-6.49,-3.06,1.476,7.139])roofTruss(k,z,5.083,2.489,2.99)
 pitched(k,4.027,3.612,.31,3.719,15.661,.233,0x398580,false)
 main.box(V(2.465,3.035,.31),.141,.179,15.541,slate)
 main.box(V(5.103,3.036,.31),.169,.171,15.549,slate)
 for(let j=0;j<27;j++){
  let z=.31+(j-13)*.573
  fine.box(V(4.033,3.113,z),3.394,.079,.067,0x80a79a)
 }
 for(let z of [-6.44,-2.454,2.396,5.657])hangingLights(k,z,3.544,3.063)
 stationClock(k,3.257,2.436,-3.681)
 for(let z of [-7.004,-1.52,1.614,4.694,7.186])flowerPot(k,2.636,2.192,z,.154,3.043,0xbf7044)
 bunting(k,2.418,2.989,-4.282,5.477,14)
 bunting(k,2.418,2.989,4.381,5.565,15)
 bench(k,5.756,-4.693,2.433)
 main.box(V(6.332,1.171,-4.727),.093,2.229,2.91,0x548b86)
 block(6.312,-4.727,.187,2.93)
 for(let j=0;j<2;j++)column(k,6.279,-4.73+(j-.5)*2.947,2.362,wood)
 placard(k,'guide',6.193,1.469,-5.345,.921,1.201,wood)
 placard(k,'notice',6.193,1.471,-4.03,1.302,1.099,wood)
 postbox(k,5.213,-7.477)
 stationBoard(k,5.68,-11.417)
 stationBoard(k,5.68,12.97)
 approach(k,0)
}
function smallStop(k){
 const {main,fine,block}=k
 for(let z of [-4.956,-1.682,1.682,4.956]){
  column(k,7.455,z,2.931,0xcde0ca)
  roofTruss(k,z,5.069,3.296,2.938)
  main.bar(V(3.286,2.983,z),V(7.591,2.983,z),.12,.123,0xe7e6c9)
  main.bar(V(6.846,2.984,z),V(7.456,2.324,z),.104,.096,0xe2d6b6)
 }
 pitched(k,5.373,3.684,0,5.39,11.084,.25,blue,true)
 main.box(V(3.292,3.02,0),.117,.144,11.087,0x284e70)
 main.box(V(7.436,3.02,0),.113,.148,11.098,0x284e70)
 for(let j=0;j<20;j++)fine.box(V(5.403,3.122,(j-9.5)*.535),4.681,.071,.053,0xaaae90)
 for(let s of [-1,1]){
  let z=s*3.314
  // Lower boarding remains open to the view along the island road.
  for(let j=0;j<7;j++)main.box(V(7.376,.167+.147*j,z),.071,.136,3.216,j%2?0x72a79e:0x85b5ac)
  block(7.385,z,.16,3.284)
  main.box(V(7.366,1.137,z),.132,.117,3.327,slate)
  main.box(V(7.365,2.473,z),.127,.119,3.315,slate)
  bench(k,6.827,z,2.571)
  placard(k,s>0?'sign1':'guide',7.265,1.796,z+(s<0?-.586:0),s>0?2.556:.83,s>0?.881:1.083,slate,true)
  if(s<0)placard(k,'time1',7.265,1.787,z+.618,.782,1.123,slate,true)
  flowerPot(k,4.953,2.106,s*4.494,.148,3.026,0xd88d56)
  flowerPot(k,4.897,2.15,s*1.747,.137,3.031,0xe6c88a)
  flowerPot(k,5.634,.01,s*4.737,.26,0,0x326c83)
  hangingLights(k,s*3.125,4.316,3.051)
  bunting(k,3.286,2.983,s*3.401,3.574,10)
 }
 stationClock(k,4.185,2.511,-1.267)
 stationBoard(k,5.509,-9.575)
 stationBoard(k,5.53,10.04)
 approach(k,1)
}
export function buildings(k){if(k.id)smallStop(k);else mainStop(k)}
