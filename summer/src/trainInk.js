// Enamel and paper ephemera for the summer service. All vector art is drawn
// once into an atlas and shared by the three carriages.
import * as THREE from 'three'

const cream='#ffefca', navy='#13365c', white='#fffbea', ocean='#155d98', gold='#efbd60',jade='#078784',coral='#eb6141'
export const stationNames=[['汐见','SHIOMI','しおみ'],['灯屿','TOMOSHIBI','ともしび']]

export function flower(g,x,y,r,col=white,heart=gold){
 g.save();g.translate(x,y);g.scale(r,r)
 for(let k=0;k<5;k++){
  g.beginPath();g.moveTo(0,0)
  g.bezierCurveTo(-.89,-.52,-.31,-1.22,0,-.928)
  g.bezierCurveTo(.31,-1.22,.89,-.52,0,0)
  g.fillStyle=col;g.fill();g.rotate(1.256637)
 }
 g.fillStyle=heart;g.beginPath();g.arc(0,0,.23,0,6.29);g.fill();g.restore()
}
export function whale(g,x,y,size,ink=white,belly='#88ded7',eye=navy){
 g.save();g.translate(x,y);g.scale(size/200,size/200)
 // A rising right whale and its fluke.
 g.beginPath();g.moveTo(-54,-16)
 g.bezierCurveTo(-19,-12,8,-57,66,-43)
 g.bezierCurveTo(89,-38,109,-23,95,-4)
 g.bezierCurveTo(64,43,-17,61,-65,4)
 g.bezierCurveTo(-84,-23,-66,-35,-101,-46)
 g.bezierCurveTo(-80,-53,-69,-48,-61,-41)
 g.bezierCurveTo(-57,-57,-47,-63,-32,-63)
 g.bezierCurveTo(-39,-50,-56,-44,-54,-16)
 g.fillStyle=ink;g.fill()
 g.beginPath();g.moveTo(96,-6);g.bezierCurveTo(75,33,14,54,-30,31)
 g.bezierCurveTo(18,37,31,-4,96,-6);g.fillStyle=belly;g.fill()
 g.beginPath();g.moveTo(19,4);g.bezierCurveTo(13,29,-6,36,-27,38)
 g.bezierCurveTo(-13,29,-14,14,-16,9);g.fillStyle=ink;g.fill()
 g.beginPath();g.arc(53,-13,3.1,0,Math.PI*2);g.fillStyle=eye;g.fill()
 g.beginPath();g.moveTo(17,-40);g.bezierCurveTo(7,-58,-12,-65,-16,-56)
 g.bezierCurveTo(-21,-44,-4,-55,17,-40)
 g.moveTo(19,-40);g.bezierCurveTo(16,-65,25,-77,33,-72)
 g.bezierCurveTo(41,-65,22,-64,19,-40);g.fillStyle=ink;g.fill()
 g.restore()
}
export function gull(g,x,y,size,col){
 g.save();g.translate(x,y);g.scale(size,size)
 g.beginPath();g.moveTo(-1,-.24);g.bezierCurveTo(-.77,-.31,-.43,-.12,-.055,.113)
 g.bezierCurveTo(.16,-.03,.68,-.47,1.05,-.303);g.bezierCurveTo(.56,-.297,.19,.18,.009,.33)
 g.bezierCurveTo(-.28,.173,-.55,-.12,-1,-.24);g.closePath();g.fillStyle=col;g.fill();g.restore()
}
export function printTools(g){
 const round=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const font=(x,y,s,t,c,weight=700,family='Bahnschrift, Arial, "Microsoft Yahei", sans-serif',align='center')=>{
  g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+s+'px '+family;g.fillStyle=c;g.fillText(t,x,y)
 }
 const stroke=(pts,c,l=2)=>{
  g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineJoin='round';g.lineWidth=l;g.stroke()
 }
 const poly=(pts,c)=>{g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill()}
 function swell(x,y,w,d,c){
  g.beginPath();g.moveTo(x,y+1.1*d);g.bezierCurveTo(x+.28*w,y-2.1*d,x+.57*w,y+2.44*d,x+w,y-.4*d)
  g.lineTo(x+w,y+1.11*d);g.bezierCurveTo(x+.57*w,y+3.6*d,x+.34*w,y-.19*d,x,y+1.8*d);g.closePath();g.fillStyle=c;g.fill()
 }
 return {round,fill,font,stroke,poly,swell}
}
// Two different travel posters used at the stops and as souvenir book covers.
export function travelPrint(g,w,h,type=1){
 g.save();g.scale(w/600,h/900)
 const {fill,round,font,poly,swell,stroke}=printTools(g)
 const paper=type?'#fff3d7':'#ffedbb',ink=type?'#204976':'#164f55'
 fill(0,0,600,900,paper)
 g.save();g.beginPath();g.rect(20,20,560,720);g.clip()
 const bg=g.createLinearGradient(0,0,0,520)
 bg.addColorStop(0,type?'#276db6':'#26a7b3');bg.addColorStop(1,type?'#addfec':'#ffde99')
 fill(20,20,560,720,bg);round(type?357:197,323,142,type?'#ffe7a4':'#ff9e54')
 for(let j=0;j<11;j++){
  let x=35+((j*71)%500),y=235+Math.sin(j*1.7)*69
  poly([[x-130,y],[x+80,y-3],[x+109,y-12],[x+141,y+3],[x-146,y+3]],'#ffffdf88')
 }
 for(let j=0;j<4;j++)gull(g,106+j*104,149-72*Math.sin(j*1.04),34-4*j,paper)
 fill(20,427,560,316,type?'#1484ac':'#0d838c')
 for(let j=0;j<50;j++)fill(28+(j*149.32)%577,431+j*5.67,8+j*1.63,1+j*.05,j%4?'#ffefb7':'#fffcef')
 if(type){
  poly([[0,439],[94,382],[188,396],[236,423],[349,433],[386,455],[0,458]],'#60887b')
  poly([[600,282],[520,322],[450,365],[392,374],[325,428],[249,480],[265,504],[600,500]],'#295476')
  poly([[588,284],[415,329],[350,372],[302,422],[234,463],[264,481],[403,428],[490,419],[600,390]],'#46826d')
  const x=417
  poly([[x-52,367],[x-26,175],[x+26,175],[x+52,357]],paper)
  poly([[x,185],[x+26,175],[x+52,357],[x+20,361]],'#ffc18b')
  fill(x-37,159,74,24,ink);fill(x-29,126,58,35,paper);fill(x-19,131,38,24,'#ffc53e')
  poly([[x-41,125],[x,97],[x+41,125]],coral);fill(x-3,81,6,26,ink)
  for(let k=0;k<3;k++)fill(x-9,201+k*61,13,22,ink)
  stroke([[x-62,160],[x-62,141],[x+62,141],[x+62,160]],ink,4);fill(x-68,159,136,7,ink)
  for(let k=0;k<2;k++){const xx=299+61*k;fill(xx,353-14*k,59,37,paper);poly([[xx-7,354-14*k],[xx+24,327-15*k],[xx+66,354-14*k]],coral)}
  whale(g,218,583,263,paper,'#90d5c9')
  for(let k=0;k<4;k++)swell(5,605+30*k,589,13,k%2?'#76cfcd':paper)
 }else{
  poly([[0,425],[107,401],[204,437],[375,477],[411,485],[0,526]],'#729560')
  poly([[595,361],[479,416],[392,451],[310,519],[595,577]],'#327266')
  g.save();g.translate(337,498);g.rotate(-.125)
  for(let j=-2;j<3;j++){
   fill(j*188-83,22,31,234,ink)
   fill(j*188-121,-76,186,100,paper);fill(j*188-121,-11,186,35,jade)
   for(let k=0;k<6;k++)fill(j*188-115+k*29,-69,25,46,ink)
   fill(j*188-127,-82,198,10,ink)
  }
  fill(-525,24,962,25,ink)
  g.restore();poly([[0,569],[220,614],[580,568],[610,770],[0,770]],'#205856')
  for(let k=0;k<27;k++){
   const x=21+(k*145.44)%573,y=606+146*((k*5%27)/27)
   stroke([[x-16,y+71],[x,y]],'#7fba79',7)
   flower(g,x,y,17+k*.57,[paper,coral,'#ffc646'][k%3],ink)
  }
 }
 g.restore()
 font(300,800,71,type?'灯 屿 之 夏':'汐 见 花 期',ink,700,'"Noto Serif SC", SimSun, serif')
 font(300,860,25,type?'T O M O S H I B I    •    H T   0 2':'S H I O M I    •    H T   0 1',ink)
 g.restore()
}

export function lettering(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=2048
 const g=sheet.getContext('2d',{alpha:true})
 const areas={}
 function paint(label,x,y,w,h,ink){
  areas[label]=[x/2048,1-(y+h)/2048,(x+w)/2048,1-y/2048]
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();ink(w,h);g.restore()
 }
 const {fill,round,font,poly,swell,stroke}=printTools(g)
 paint('badge',4,4,590,590,()=>{
  const C=295
  round(C,C,294,'#97613e');round(C,C,289,cream);round(C,C,282,navy);round(C,C,234,gold);round(C,C,227,jade)
  g.save();g.beginPath();g.arc(C,C,227,0,7);g.clip()
  round(C+46,C-42,137,'#f5944b');round(C+46,C-42,119,'#ffd076')
  fill(32,316,530,241,ocean)
  whale(g,299,280,378,white,'#86d7d1')
  swell(67,357,463,19,'#69c6be');swell(71,377,471,13,cream)
  fill(80,415,445,129,ocean)
  font(C,451,49,'盛 夏 洄 游',white)
  g.restore()
  const t='HIGH  TIDE  RAILWAY'
  for(let k=0;k<t.length;k++){g.save();g.translate(C,C);g.rotate((k-(t.length-1)/2)*.127);font(0,-258,36,t[k],white);g.restore()}
  for(let s of [-1,1]){
   flower(g,C+s*244,373,25,cream,coral);flower(g,C+s*201,454,19,coral,cream)
   flower(g,C+s*129,516,17,cream,coral)
  }
  font(C,551,33,'H T – 3 1',gold)
 })
 paint('route',600,4,1016,244,(w,h)=>{
  fill(0,0,w,h,'#102c3d');fill(8,8,211,228,jade)
  font(114,96,77,'环线',cream)
  font(114,182,37,'LOOP',white)
  font(412,96,135,'汐见',white);font(832,96,135,'灯屿',white)
  stroke([[569,90],[675,90],[647,68]],gold,9);stroke([[675,118],[569,118],[597,140]],gold,9)
  font(408,204,43,'SHIOMI',cream,600);font(826,204,43,'TOMOSHIBI',cream,600)
  for(let row=0;row<244;row+=4)fill(0,row,w,1,'rgba(0,0,0,.065)')
 })
 paint('number',600,255,466,136,(w,h)=>font(w*.5,h*.51,123,'HT-31',cream))
 paint('stamp',1091,255,928,196,(w,h)=>{
  whale(g,124,105,194,cream,'#ffca6d',jade)
  flower(g,286,92,25,gold)
  font(594,60,85,'盛 夏 洄 游',white);font(594,152,36,'H I G H   T I D E   R A I L W A Y',cream)
  flower(g,891,92,25,gold)
 })
 for(let q=0;q<3;q++){
  paint('car'+q,1624+q*130,8,120,119,(w,h)=>{fill(0,0,w,h,navy);font(w/2,h*.53,89,''+(q+1),white)})
 }
 paint('custom',1624,137,353,101,(w,h)=>font(w/2,h*.52,76,'HT 031',navy))
 paint('arrow',600,400,167,66,(w,h)=>{fill(0,0,w,h,navy);font(w/2,h*.53,42,'自动门',white)})
 paint('end',600,486,474,102,(w,h)=>{fill(0,0,w,h,navy);font(w/2,h*.51,39,'驾驶室  CREW ONLY',white)})
 paint('door',1090,466,477,131,(w,h)=>{
  fill(0,0,w,h,navy);font(w/2,42,51,'请 当 心 间 隙',cream);font(w/2,98,33,'MIND THE GAP',white)
 })
 paint('caution',1579,466,460,96,(w,h)=>{
  fill(0,0,w,h,cream);font(230,32,32,'请勿将身体探出窗外',navy);font(230,73,23,'KEEP HEAD AND ARMS INSIDE',navy)
 })
 paint('ticket',4,608,784,247,(w,h)=>{
  fill(0,0,w,h,'#fff1c7');fill(0,8,w,11,jade);fill(0,h-47,w,29,jade)
  for(let x=0;x<w;x+=105)for(let y=48;y<197;y+=58)flower(g,x+(y%39),y,21,'#ebdfb9','#ffedc8')
  font(152,53,33,'环 岛 乘 车 券',navy);font(466,53,31,'No. 0310',navy)
  font(129,125,72,'汐 见',navy);font(457,125,72,'灯 屿',navy);font(290,119,86,'→',navy)
  font(128,181,21,'S H I O M I',navy);font(456,181,21,'T O M O S H I B I',navy)
  for(let y=0;y<h;y+=15)fill(586,y,3,8,navy)
  round(681,112,77,coral);round(681,112,72,cream);round(681,112,67,coral);whale(g,681,108,108,cream,white,coral);font(681,154,21,'HT-31',white)
  font(301,217,21,'H I G H    T I D E    R A I L W A Y',white)
 })
 paint('soda',798,608,487,244,(w,h)=>{
  fill(0,0,w,h,'#167bb3');fill(0,7,w,9,cream);fill(0,221,w,9,cream)
  round(99,124,72,white);round(99,124,67,'#f0bd29');for(let k=0;k<8;k++)stroke([[99,124],[99+67*Math.cos(k*.7854),124+67*Math.sin(k*.7854)]],white,4)
  font(324,89,77,'汐 汽 水',white);font(324,161,33,'SHIOMI SODA',cream)
 })
 paint('luggage',1296,608,326,196,(w,h)=>{
  fill(0,0,w,h,'#fbd89f');fill(0,21,w,74,jade);font(w/2,59,51,'SHIOMI',white);font(w/2,135,41,'31 - 082',navy)
 })
 paint('linen',1634,608,245,224,(w,h)=>{
  whale(g,121,109,203,jade,ocean,cream);swell(31,151,186,13,'#d08d42')
 })
 paint('line',4,865,1742,278,(w,h)=>{
  fill(0,0,w,h,'#fff2d1');fill(0,0,w,71,navy)
  font(292,37,39,'HT-31   •   HIGH TIDE RAILWAY',cream)
  font(1511,37,38,'环 岛 线   /   LOOP',cream)
  fill(321,149,1100,18,jade)
  for(let j=0;j<2;j++){
   const x=321+j*1100
   round(x,158,31,jade);round(x,158,18,white)
   font(x+(j?135:-135),138,66,stationNames[j][0],navy)
   font(x+(j?135:-135),207,31,stationNames[j][1],navy)
  }
  for(let j=0;j<2;j++){
   const x=528+j*684
   poly([[x-20,128],[x-20,188],[x+23,158]],jade)
  }
  fill(670,90,402,140,'#fff2d1');whale(g,870,162,172,ocean,jade,cream)
  for(let x of [712,1033])flower(g,x,158,27,coral)
  fill(0,262,w,16,'#eda350')
 })
 paint('poster',4,1150,608,888,(w,h)=>travelPrint(g,w,h,1))
 paint('floral',620,1154,1394,648,(w,h)=>{
  fill(0,0,w,h,'#fff0c8');fill(18,18,w-36,h-36,'#95d7cf')
  round(872,274,173,'#ff8a51');poly([[18,320],[721,251],[1153,329],[1376,327],[1376,630],[18,630]],'#3f7a69')
  poly([[18,284],[601,392],[1376,318],[1376,630],[18,630]],'#1b5e55')
  let random=34;function roll(){random=random*16807%2147483647;return random/2147483647}
  for(let i=0;i<251;i++){
   const xx=41+1304*roll(),yy=381+216*roll()
   flower(g,xx,yy,5+(yy-362)*.107*roll(),[white,'#ffcc68','#ff795c','#ffc5b2'][Math.floor(4*roll())],gold)
  }
  font(319,132,85,'汐 见 花 期',navy);font(317,221,36,'SHIOMI   •   HT-31',navy)
  gull(g,791,114,63,cream);gull(g,661,185,45,white)
 })
 for(let t=0;t<=1;t++)paint('ad'+t,621,1812+t*116,1367,109,(w,h)=>{
  fill(0,0,w,h,t?'#1e697c':'#fff0c8')
  if(t){whale(g,99,63,124,white);font(692,56,63,'海上来信       •       灯 屿 夏 日 邮 局',white);whale(g,1261,63,124,white)}
  else{for(let j of [69,144,1219,1294])flower(g,j,53,32,j%2?coral:jade)
   font(684,55,65,'汐 见 柠 檬 汽 水      SHIOMI  SODA',navy)}
 })
 for(let j=0;j<6;j++)paint('row'+j,1761+j%3*93,871+Math.floor(j/3)*136,87,128,(w,h)=>{
  fill(0,0,w,h,navy);fill(3,3,w-6,h-6,gold);fill(6,6,w-12,h-12,navy)
  font(43,49,73,''+(j+1),cream);font(43,101,22,'A  B',gold)
 })
 const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
 return {areas,tex}
}
