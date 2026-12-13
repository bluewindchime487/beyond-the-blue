// Hand-set coastal rail lettering and platform miniatures, drawn at build-up time.
import * as T from 'three';
import {canvasTex,tau,rng} from './core.js';
const marine='#103d51',cream='#fcf4d9',sun='#ffad3b',red='#df4f2c';
function box(c,x,y,w,h,r,fill,stroke=''){
 c.beginPath();r=Math.min(w*.5,h*.5,r);c.moveTo(x+r,y);
 c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function write(c,str,x,y,font,ink,align='center'){
 c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';c.font=font;c.fillText(str,x,y);
}
function stripe(c,x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
function gradient(c,x,y,v,w,colors){
 let g=c.createLinearGradient(x,y,v,w);
 for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);return g;
}
function dot(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
function gull(c,x,y,scale,color=marine){
 c.save();c.translate(x,y);c.scale(scale,scale);
 c.lineWidth=2.1;c.strokeStyle=color;c.lineCap='round';c.beginPath();c.moveTo(-18,0);c.quadraticCurveTo(-7,-1,0,8);c.quadraticCurveTo(6,-4,17,-6);c.stroke();c.restore();
}
export function printWorks(){
 const header=canvasTex(1536,240,(c,w,h)=>{
  c.lineWidth=6;box(c,0,0,w,h,18,cream);box(c,14,13,w-28,h-26,14,'',marine);
  for(let x of [35,w-35])for(let y of [36,h-36])dot(c,x,y,6,'#a0885d');
  dot(c,167,120,76,marine);dot(c,167,123,39,sun);gull(c,167,110,3.5,cream);
  stripe(c,299,56,4,128,marine);stripe(c,w-299,56,4,128,marine);
  write(c,'蓝　岬　站',768,100,'bold 115px "SimSun","Songti SC",serif',marine);
  write(c,'B  L  U  E      C  A  P  E       •       S  T  A  T  I  O  N',768,184,'bold 30px Georgia',marine);
  write(c,'BT',1367,82,'bold 46px Georgia',red);
  write(c,'02',1367,148,'bold 80px Georgia',marine);
 });
 const enamel=canvasTex(1024,228,(c,w,h)=>{
  stripe(c,0,0,w,h,marine);stripe(c,0,0,83,h,sun);
  write(c,'售票处    Tickets',535,120,'bold 95px "Microsoft YaHei",sans-serif',cream);
 });
 const timetable=canvasTex(512,734,(c,w,h)=>{
  const r=rng(2082);
  stripe(c,0,0,w,h,'#fff9dc');stripe(c,0,0,w,91,marine);
  write(c,'列车时刻表   Timetable',260,47,'bold 34px sans-serif',cream);
  stripe(c,23,129,466,4,marine);
  for(let i=0;i<6;i++)dot(c,40+i*86,131,10,i===1?red:marine);
  for(let j=0;j<16;j++){
   let y=174+j*32;
   stripe(c,14,y,482,31,j%2?'#e5ebde':'#fffdf2');stripe(c,14,y,75,31,j%4===1?red:'#227577');
   write(c,(j+6)+'',50,y+17,'bold 24px Arial',cream);
   for(let k=0;k<(j>13?2:5);k++)write(c,('0'+(Math.floor(4*r())+2+11*k)).slice(-2),135+k*77,y+17,'bold 22px Arial',marine);
  }
  write(c,'海 岸 线   /   C O A S T   L I N E',256,705,'bold 17px Arial,sans-serif',marine);
 });
 const front=canvasTex(768,1100,(c,w,h)=>{
  const R=rng(5617);
  box(c,0,0,w,h,25,gradient(c,0,0,w,0,['#dcd6c7','#fffff4','#eef4e4','#c5c6b4']));
  box(c,12,16,w-24,126,11,gradient(c,0,15,0,120,['#de4832','#f35d3f','#dd3e2a']));
  write(c,'Seabird Soda',315,77,'italic bold 90px Georgia,serif','#ffffe6');
  dot(c,666,81,45,cream);gull(c,666,78,2,red);
  box(c,19,155,w-38,632,19,'#102f3e');
  for(let row=0;row<3;row++){
   let y=169+row*201;
   stripe(c,32,y,704,151,gradient(c,0,y,0,y+151,['#547d8c','#defff6','#b9d6d3']));
   for(let j=0;j<9;j++){
    let x=49+77*j,b=y+141,kind=row===1?'can':'bottle';
    const ink=['#2f97ca','#36c1af','#ed8134','#bc442a','#eef8ef','#f6c03a','#82ad39'][Math.floor(R()*7)];
    const z=kind==='can'?93:106;
    c.save();c.translate(x,b-z);
    box(c,2,5,51,z,9,'#1c3d4c77');
    if(kind==='bottle'){
     box(c,14,-19,23,27,5,'#e6fafa');box(c,12,-26,27,12,4,ink);
     box(c,0,-3,50,z+2,13,gradient(c,0,0,51,0,['#70bed1','#dafaed','#ffffff','#cfedf2','#4f98b1']));
    }else{box(c,0,0,51,z,5,'#f4f7fb')}
    box(c,0,kind==='can'?4:18,51,kind==='can'?84:71,2,ink);
    dot(c,25,53,17,ink==='#eef8ef'?marine:cream);
    gull(c,25,52,.69,ink==='#eef8ef'?cream:ink);
    stripe(c,6,6,6,z-11,'#ffffff6e');stripe(c,41,8,9,z-9,'#09213033');
    c.restore();
    box(c,x-6,b+16,62,23,10,'#184669');
    box(c,x+4,b+20,43,10,4,R()<.058?'#f58a66':'#57ddff');
    stripe(c,x,b+46,50,5,'#c2cfdd');
   }
  }
  c.beginPath();c.moveTo(45,171);c.lineTo(339,171);c.lineTo(135,739);c.lineTo(44,739);c.closePath();c.fillStyle='#ffffff23';c.fill();
  stripe(c,0,833,w,11,marine);
  box(c,42,889,411,122,16,marine);write(c,'汽  水   •   ラ ム ネ',253,936,'bold 34px "Microsoft YaHei",sans-serif',cream);
  write(c,'B E Y O N D   T H E   B L U E',253,982,'bold 18px Arial','#77eeff');
  box(c,506,861,201,209,14,'#758489');box(c,520,875,174,65,4,'#101f26');
  write(c,'¥  1 5 0',602,910,'bold 34px Consolas','#ff693c');
  dot(c,658,987,38,marine);dot(c,658,987,26,'#c1c6bb');stripe(c,653,970,10,32,'#26363c');
  box(c,524,970,74,43,9,'#e1683a');box(c,534,977,53,26,4,'#f8cb66');
  stripe(c,529,1040,153,8,marine);
 });
 const print=canvasTex(600,864,(c,w,h)=>{
  const r=rng(646);
  stripe(c,0,0,w,h,cream);
  stripe(c,20,22,w-40,h-44,gradient(c,0,0,0,830,['#174089','#21b6cf','#ffe8bc','#e8754c']));
  dot(c,390,351,110,'#ffdf85');
  for(let i=0;i<5;i++){
   let y=471+14*i;
   c.beginPath();c.moveTo(20,814);c.lineTo(20,y);
   for(let n=0;n<=20;n++)c.lineTo(20+28*n,y-37*Math.sin(i*1.8+n*.3)-r()*7);
   c.lineTo(580,814);c.closePath();c.fillStyle=['#9aa8aa','#739bab','#5298a5','#2f8b9c','#147b93'][i];c.fill()
  }
  stripe(c,20,557,w-40,278,gradient(c,0,557,0,836,['#87e2d3','#0b8ca3','#08536b']));
  for(let i=0;i<170;i++){
   let Y=563+148*r();stripe(c,390+(r()-.5)*(Y-550)*1.42,Y,15*r(),1+5*r(),'#fff7cdad');
  }
  for(let j=0;j<4;j++)gull(c,100+112*j,289-39*Math.sin(j*.92),1.6-j*.19,cream);
  stripe(c,95,397,58,163,cream);stripe(c,95,439,58,34,red);stripe(c,95,505,58,33,red);
  stripe(c,88,391,72,17,marine);stripe(c,100,350,48,41,cream);
  c.beginPath();c.moveTo(86,353);c.lineTo(126,318);c.lineTo(159,353);c.closePath();c.fillStyle=red;c.fill();
  c.beginPath();c.moveTo(20,520);c.lineTo(174,541);c.lineTo(333,612);c.lineTo(20,662);c.closePath();c.fillStyle=marine;c.fill();
  write(c,'夏 日 灯 塔',300,110,'bold 72px "SimSun",serif',cream);
  write(c,'B E A C O N    P O I N T',300,180,'bold 25px Georgia',cream);
  write(c,'向 着 更 远 的 地 方',300,764,'bold 31px "SimSun",serif',cream);
 });
 return {header,enamel,timetable,front,print};
}
