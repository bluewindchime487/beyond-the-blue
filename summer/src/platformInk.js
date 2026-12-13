import * as T from 'three'
import {printTools,whale,gull,flower,stationNames,travelPrint} from './trainInk.js'
const ink='#173854',sea='#108982',clay='#de6246',paper='#fff8df',milk='#fffcf0',blue='#24628e',gold='#f3be55'
const serif='"Noto Serif SC", "Songti SC", SimSun, serif'
const sans='Bahnschrift, Arial, "Microsoft Yahei", sans-serif'
function timetable(g,stop){
 const {fill,font,round}=printTools(g)
 const accent=stop?blue:sea
 const title=stationNames[1-stop]
 fill(0,0,682,987,paper)
 fill(0,0,682,126,ink)
 font(33,45,53,'列 车 时 刻 表',milk,700,sans,'left')
 font(641,44,27,'TIMETABLE',gold,700,sans,'right')
 font(34,99,24,'夏季运行图   •   SUMMER SERVICE',milk,500,sans,'left')
 fill(19,140,644,83,accent)
 font(45,181,39,title[0]+' 方向',milk,700,sans,'left')
 font(637,182,28,'FOR  '+title[1],paper,700,sans,'right')
 fill(19,233,644,47,'#dcdccc')
 font(69,259,26,'时',ink);font(258,258,24,'分   /   MINUTES',ink)
 font(577,258,23,'全 日',ink)
 for(let j=0;j<15;j++){
  const y=281+39*j
  fill(19,y,644,38,j%2?'#fffbed':'#eeead7')
  fill(19,y,105,38,j%2?ink:'#385774')
  font(69,y+20,27,String(j+6).padStart(2,'0'),milk)
  const first=stop?15:0
  for(let k=0;k<2;k++)font(218+k*128,y+21,29,String(first+30*k).padStart(2,'0'),ink,650)
  if(j===2||j===7||j===11){round(398,y+21,6,clay);font(569,y+21,21,'夏 日 号',clay)}
 }
 fill(19,878,644,3,ink)
 round(36,911,6,clay);font(57,913,23,'周末增挂观景车厢',ink,500,sans,'left')
 font(35,956,19,'HIGH TIDE RAILWAY     /     HT-0'+(stop+1),ink,600,sans,'left')
 whale(g,593,934,116,accent,ink,milk)
}
function guide(g){
 const {fill,font,round,poly,stroke,swell}=printTools(g)
 fill(0,0,629,807,paper)
 fill(12,15,605,784,'#8ad4d4')
 fill(12,15,605,137,ink)
 font(40,63,53,'环岛散步地图',paper,650,serif,'left')
 font(43,123,24,'A WALK ALONG THE COAST',paper,600,sans,'left')
 whale(g,550,89,102,paper,sea)
 for(let j=0;j<31;j++)swell((j*99)%540+14,161+(j*87.14)%582,60,4,'#ddf8dd')
 const pts=[[325,286],[439,290],[529,377],[536,501],[465,584],[286,623],[134,599],[66,502],[82,398],[226,345],[277,290],[325,286]]
 g.lineJoin='round'
 stroke(pts,'#ffe6a1',43);poly(pts,'#90b86b');stroke(pts,'#90b86b',30)
 for(let k=0;k<8;k++){
  const x=273+65*Math.sin(k*5),y=392+15*k
  poly([[x-33,y+34],[x,y-19],[x+36,y+34]],k%2?'#52916d':'#36796c')
  poly([[x-33,y+34],[x,y-19],[x+8,y+34]],'#99bc74')
 }
 stroke([[80,481],[130,501],[306,544],[437,417],[476,312]],'#e9ce8c',9)
 stroke(pts,milk,18);stroke(pts,ink,10)
 for(let [n,x,y] of [[0,354,287],[1,320,612]]){
  round(x,y,22,clay);round(x,y,13,milk)
  let Y=n?654:206
  fill(x-106,Y,212,62,ink);font(x,Y+33,38,stationNames[n][0]+' 站',paper)
 }
 const n=126,t=388
 poly([[n-14,t+7],[n-6,t-66],[n+8,t-66],[n+18,t+7]],milk)
 fill(n-12,t-67,24,19,'#ec7040');fill(n-19,t-70,38,5,ink)
 poly([[n-18,t-71],[n,t-84],[n+18,t-71]],clay)
 font(159,421,28,'灯塔',ink)
 for(let j=0;j<6;j++)flower(g,391+(j%3)*23,472+Math.floor(j/3)*23,14,[milk,clay,gold][j%3],ink)
 font(414,536,26,'花田',ink)
 whale(g,113,678,120,blue,milk)
 gull(g,211,241,33,milk);gull(g,166,216,24,milk)
 fill(12,753,605,46,ink);font(313,778,21,'H I G H    T I D E   •   海 岸 环 线',milk)
}
export function stationInk(){
 const c=document.createElement('canvas');c.width=3584;c.height=2048
 const g=c.getContext('2d',{alpha:true}),areas={}
 function paint(name,x,y,w,h,fn){
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  fn(w,h);g.restore();areas[name]=[x/c.width,1-(y+h)/c.height,(x+w)/c.width,1-y/c.height]
 }
 const {fill,round,font,stroke,poly,swell}=printTools(g)
 for(let i=0;i<2;i++){
  const accent=i?blue:sea,name=stationNames[i],other=stationNames[1-i]
  paint('sign'+i,4,4+i*380,1096,370,(w,h)=>{
   fill(0,0,w,h,ink);fill(6,6,w-12,h-12,paper)
   fill(7,254,w-14,106,accent)
   round(125,128,79,accent);round(125,128,70,paper);round(125,128,65,accent)
   font(125,99,32,'HT',milk);font(125,155,69,'0'+(i+1),milk)
   font(543,103,146,name[0][0]+'   '+name[0][1],ink,700,serif)
   font(544,214,40,name[2]+'    '+name[1],ink,600)
   whale(g,957,133,192,accent,ink,paper)
   font(52,309,36,'海 岸 环 线',milk,600,sans,'left')
   font(709,311,44,other[0],paper,700,sans,'right')
   font(733,311,30,other[1],paper,600,sans,'left')
   stroke([[945,311],[1041,311],[1003,284]],paper,8)
  })
  paint('gable'+i,4,775+i*268,1096,255,(w,h)=>{
   fill(0,0,w,h,ink);fill(9,9,w-18,h-18,gold);fill(14,14,w-28,h-28,ink)
   font(548,96,127,name[0][0]+'  '+name[0][1]+'  站',paper,700,serif)
   font(548,210,38,name[1].split('').join(' ')+'     S T A T I O N',paper)
   for(let x of [124,971]){flower(g,x,118,51,milk,gold);round(x,118,9,clay)}
  })
  paint('time'+i,1113,4+1008*i,682,987,()=>timetable(g,i))
  paint('poster'+i,1810,4+870*i,573,860,(w,h)=>travelPrint(g,w,h,i))
 }
 paint('ticket',4,1315,1096,230,(w,h)=>{
  fill(0,0,w,h,sea);fill(8,9,w-16,h-18,paper);fill(14,15,w-28,h-30,sea)
  font(231,114,104,'售 票 处',milk);font(752,80,64,'きっぷうりば',milk);font(755,166,42,'T I C K E T S',gold)
  fill(459,51,5,127,gold)
 })
 paint('arrow',4,1557,1096,210,(w,h)=>{
  fill(0,0,w,h,ink);fill(7,7,w-14,h-14,milk)
  font(249,104,116,'出口',ink);font(559,107,71,'EXIT',ink)
  stroke([[861,168],[861,43]],ink,20);stroke([[796,103],[861,42],[926,103]],ink,20)
 })
 paint('platform',1810,1744,573,275,(w,h)=>{
  fill(0,0,w,h,ink);fill(10,10,155,h-20,gold);font(89,139,193,'1',ink)
  font(365,95,71,'站 台',paper);font(363,191,50,'PLATFORM',paper)
 })
 paint('guide',2399,4,629,807,()=>guide(g))
 paint('clock',3042,4,510,510,(w,h)=>{
  round(255,255,254,'#4f574e');round(255,255,248,'#f7dfae');round(255,255,242,paper)
  for(let j=0;j<60;j++){
   let a=j*Math.PI/30,x=r=>255+r*Math.sin(a),y=r=>255-r*Math.cos(a)
   stroke([[x(j%5?218:201),y(j%5?218:201)],[x(230),y(230)]],ink,j%5?3:8)
   if(j%5===0)font(x(173),y(173)+3,52,String(j/5||12),ink)
  }
  font(255,177,18,'H I G H   T I D E',ink);whale(g,255,333,85,sea,blue)
  round(255,255,12,ink)
 })
 paint('fare',2399,828,629,664,(w,h)=>{
  fill(0,0,w,h,milk);fill(0,0,w,100,clay);font(309,52,47,'环岛车票    TICKETS',milk)
  font(315,181,68,'汐见   ⇄   灯屿',ink)
  for(let j=0;j<3;j++){
   let y=250+j*89
   fill(24,y,581,3,'#c7c2ac')
   font(45,y+45,36,['单程    单人','往返    单人','一日    通票'][j],ink,500,sans,'left')
   font(587,y+45,48,['¥ 300','¥ 500','¥ 800'][j],ink,700,sans,'right')
  }
  fill(19,526,591,116,sea);font(313,562,31,'末班车请以站内广播为准',paper)
  font(312,609,23,'HIGH  TIDE  RAILWAY',paper)
 })
 paint('notice',2399,1504,629,521,(w,h)=>{
  fill(0,0,w,h,paper);fill(17,17,w-34,h-34,ink)
  flower(g,84,86,40,paper,gold)
  font(354,83,48,'夏 日 公 告',paper)
  fill(43,141,543,4,gold)
  for(let [n,t] of ['候车时请站在黄线内侧。','海风较大，请带好随身物品。','请在列车停稳后上下车。'].entries())font(51,200+68*n,35,t,milk,500,sans,'left')
  font(340,444,34,'海 岸 铁 道   •   环 岛 线',paper)
 })
 paint('post',3043,1077,506,360,(w,h)=>{
  fill(0,0,w,h,'#cc3d2b');font(254,123,117,'〒',milk);font(250,264,67,'P O S T',paper)
 })
 paint('seal',3043,536,517,517,(w,h)=>{
  round(258,258,257,ink);round(258,258,249,paper);round(258,258,241,sea);round(258,258,227,paper)
  whale(g,255,245,378,sea,blue)
  font(259,380,51,'盛 夏 洄 游',ink,700,serif)
 })
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return {tex,areas}
}
