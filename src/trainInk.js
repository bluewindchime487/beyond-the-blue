// Painted graphics on the vehicles. Atlas is drawn once at launch.
import * as THREE from 'three'
export function lettering(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=2048
 const g=sheet.getContext('2d',{alpha:true})
 const areas={}
 function paint(label,x,y,w,h,ink){
  areas[label]=[x/2048,1-(y+h)/2048,(x+w)/2048,1-y/2048]
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();ink(w,h);g.restore()
 }
 const round=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const font=(x,y,s,t,c,weight='700',family='Bahnschrift, Arial, "Microsoft Yahei", sans-serif')=>{
  g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+s+'px '+family;g.fillStyle=c;g.fillText(t,x,y)
 }
 const stroke=(pts,c,l=2)=>{
  g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineJoin='round';g.lineWidth=l;g.stroke()
 }
 const poly=(pts,c)=>{g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill()}
 function gull(x,y,size,col){
  g.save();g.translate(x,y);g.scale(size,size)
  g.beginPath();g.moveTo(-1,-.24);g.bezierCurveTo(-.77,-.31,-.43,-.12,-.055,.113)
  g.bezierCurveTo(.16,-.03,.68,-.47,1.05,-.303);g.bezierCurveTo(.56,-.297,.19,.18,.009,.33)
  g.bezierCurveTo(-.28,.173,-.55,-.12,-1,-.24);g.closePath();g.fillStyle=col;g.fill();g.restore()
 }
 const cream='#ffefca', navy='#143358',white='#fffbed',ocean='#0465a4',gold='#efbe5c'
 function swell(x,y,w,d,c){
  g.beginPath();g.moveTo(x,y+1.1*d);g.bezierCurveTo(x+.28*w,y-2.1*d,x+.57*w,y+2.44*d,x+w,y-.4*d)
  g.lineTo(x+w,y+1.11*d);g.bezierCurveTo(x+.57*w,y+3.6*d,x+.34*w,y-.19*d,x,y+1.8*d);g.closePath();g.fillStyle=c;g.fill()
 }
 paint('badge',4,4,680,680,()=>{
  round(340,340,339,'#956039');round(340,340,330,cream);round(340,340,315,navy);round(340,340,261,gold);round(340,340,252,ocean)
  round(340,326,153,'#ffac48');round(340,326,133,'#ffd457')
  g.save();g.beginPath();g.arc(340,340,252,0,7);g.clip();fill(60,405,555,227,navy);swell(72,381,541,29,white)
  swell(106,428,494,22,'#33bbda');swell(143,467,412,13,'#aedfed')
  gull(333,296,208,navy);gull(333,280,219,white)
  g.restore()
  const t='BEYOND THE BLUE'
  for(let k=0;k<t.length;k++){g.save();g.translate(340,340);g.rotate((k-(t.length-1)/2)*.14);font(0,-286,35,t[k],white);g.restore()}
  for(let s of [-1,1]){round(340+s*288,340,9,gold);round(340+s*280,407,6,cream)}
  font(340,543,56,'蓝  岬',white,700)
  font(340,624,31,'0 7',gold)
 })
 paint('route',696,4,980,235,(w,h)=>{
  fill(0,0,w,h,'#152e3c');fill(8,8,216,219,'#b7422d')
  font(115,95,80,'急行',cream)
  font(116,181,31,'EXPRESS',white)
  font(601,91,144,'蓝　岬',white)
  font(599,197,42,'B L U E    C A P E',cream,600)
  for(let row=0;row<235;row+=4)fill(0,row,w,1,'rgba(0,0,0,.08)')
 })
 paint('number',690,246,563,175,(w,h)=>{
  font(w*.5,h*.47,164,'BT-07',cream)
 })
 paint('stamp',1263,254,763,162,(w,h)=>{
  gull(90,79,72,cream);font(476,54,64,'BLUE  CAPE',white);font(477,119,37,'C O A S T    R A I L W A Y',cream)
  swell(25,103,126,9,cream)
 })
 for(let q=0;q<3;q++){
  paint('car'+q,1683+q*115,11,104,119,(w,h)=>{fill(0,0,w,h,navy);font(w/2,h/2,92,''+(q+1),white)})
 }
 paint('custom',1693,139,307,91,(w,h)=>{font(w/2,h*.52,71,'12-386',navy)})
 paint('ticket',695,433,815,251,(w,h)=>{
  fill(0,0,w,h,'#f8edce');fill(0,9,w,14,'#417887');fill(0,h-49,w,24,'#387884')
  fill(0,197,w,3,'#417887')
  for(let x=0;x<w;x+=94)for(let y=50;y<197;y+=58)gull(x+(y%39),y,42,'#e0e2c2')
  font(99,64,29,'BLUE CAPE',navy);font(506,67,31,'NO. 0007',navy);font(124,139,57,'晴屿桥',navy)
  font(467,139,65,'蓝 岬',navy);font(284,142,75,'→',navy)
  for(let y=0;y<h;y+=15)fill(609,y,3,8,navy)
  round(715,117,72,'#dd7957');round(715,117,66,cream);round(715,117,61,'#dd7957');gull(715,109,55,cream);font(718,149,24,'BT-07',white)
  font(303,226,19,'B E Y O N D   T H E    B L U E',white)
 })
 paint('soda',1521,433,485,241,(w,h)=>{
  fill(0,0,w,h,'#1b86b6');fill(0,7,w,9,cream);fill(0,221,w,9,cream)
  round(99,124,72,white);round(99,124,67,'#f0bd29');for(let k=0;k<8;k++)stroke([[99,124],[99+67*Math.cos(k*.7854),124+67*Math.sin(k*.7854)]],white,4)
  font(323,88,86,'汽 水',white);font(329,159,32,'S U M M E R',cream)
 })
 paint('line',4,702,2036,334,(w,h)=>{
  fill(0,0,w,h,cream);fill(0,0,w,72,navy)
  font(268,38,38,'BLUE  CAPE    |    BT-07',cream)
  font(1779,38,36,'海　岸　线',cream)
  fill(122,159,1792,26,'#c8533d');round(122,172,13,'#c8533d');round(1914,172,13,'#c8533d')
  const stops=['晴屿桥','蓝岬','风车湾','白帆港','花信坡','灯塔岬']
  for(let k=0;k<6;k++){
   const x=122+358.4*k;round(x,172,24,navy);round(x,172,15,white);font(x,252,43,stops[k],navy)
   if(k===1)poly([[x,131],[x-19,101],[x+19,101]],'#cd4d23')
  }
  fill(0,316,w,18,'#dd7e3f')
 })
 paint('poster',8,1045,680,990,(w,h)=>{
  fill(0,0,w,h,cream);const sun='#ef6d3d',sky='#38b8e2',deep='#075695'
  fill(28,28,624,765,sky);round(384,417,178,'#fff2b7')
  for(let i=0;i<6;i++)gull(124+i*89,174+Math.sin(i*4)*31,39-i*3,'#fff9d7')
  fill(28,506,624,287,deep)
  poly([[28,380],[115,348],[297,505],[329,533],[28,586]],'#1d6b72')
  poly([[653,351],[468,447],[383,517],[653,530]],'#08799a')
  for(let i=0;i<28;i++)fill(260+Math.sin(i*2.51)*(121-i*2),526+8*i,123+Math.cos(i*7)*42,4,'#ffdc7c')
  poly([[355,431],[355,580],[275,580]],white);poly([[365,494],[365,580],[411,580]],sun)
  poly([[264,589],[424,589],[390,605],[311,605]],sun)
  for(let j=0;j<3;j++)swell(28,666+j*39,624,20,j==0?'#35b0cd':white)
  font(w/2,884,80,'蓝　岬  /  07',navy)
 })
 paint('luggage',698,1048,323,194,(w,h)=>{
  fill(0,0,w,h,'#fbd89f');fill(0,21,w,74,'#a1452d');font(w/2,59,51,'BLUE  CAPE',white);font(w/2,135,41,'07 - 328',navy)
 })
 paint('caution',1063,1050,733,157,(w,h)=>{
  fill(0,0,w,h,cream);font(365,51,45,'请 勿 将 身 体 探 出 窗 外',navy);font(365,115,29,'PLEASE STAY INSIDE THE WINDOW',navy,500)
 })
 paint('floral',704,1282,1330,741,(w,h)=>{
  fill(0,0,w,h,'#fff0c8');fill(18,18,w-36,h-36,'#95d7cf')
  round(862,324,197,'#fb7551');poly([[18,398],[721,303],[1143,449],[1312,417],[1312,723],[18,723]],'#3f7a69')
  poly([[18,346],[608,450],[1312,359],[1312,723],[18,723]],'#1b5e55')
  let random=34;function roll(){random=random*16807%2147483647;return random/2147483647}
  for(let i=0;i<430;i++){
   const xx=34+1254*roll(),yy=427+276*roll()
   round(xx,yy,(yy-401)*.08*roll(),[white,'#ffcc68','#ff795c','#ffc5b2'][Math.floor(4*roll())])
  }
  font(327,155,96,'盛 夏',navy);font(333,259,36,'BLUE CAPE    /    07',navy)
  gull(791,124,63,cream);gull(682,205,45,white)
 })
 paint('linen',1806,1039,226,212,(w,h)=>{
  gull(112,78,91,'#397697')
  swell(38,117,138,14,'#c67c3a')
 })
 const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4
 return {areas,tex}
}

