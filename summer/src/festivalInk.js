import {printing} from './atlas.js';
import {tau,canvasTex,rng} from './core.js';

// All the cloth panels, boxes, bottle labels, paper tags and fans share one
// padded atlas. The cartouches are drawn at start-up in the local typeface.
export const shops=[
 ['かき氷','氷','一杯　三百円','いちご','天然氷','#faf1d7','#175b90','#d13430','#6dcadd',0x317ea3],
 ['りんご飴','飴','一本　二百円','りんご','林檎飴','#bd2d36','#fce9b5','#fff1d5','#f3b34d',0xd54940],
 ['京うちわ','風','一本　五百円','手染め','京団扇','#263e68','#e6b264','#ffefc0','#73bfb6',0x445d87],
 ['金魚すくい','魚','一回　二百円','金魚','金魚','#efe7ce','#327da4','#c83735','#72beba',0x327791],
 ['ラムネ','涼','一本　二百円','サイダー','地ラムネ','#157d94','#98d6d5','#fff5d4','#ffe398',0x2f9d9e],
 ['たこ焼き','丸','六個　五百円','大阪','大たこ','#a63724','#ffbc52','#fff3d6','#ef9359',0xb94329]
];
const selectFont=(size,heavy=true)=>(heavy?'bold ':'')+size+'px KaiTi, STKaiti, "Yu Mincho", "Yu Gothic", "Noto Serif CJK JP", serif';
const circle=(g,x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();};
function blossom(g,x,y,r,c,k=5){
 g.save();g.translate(x,y);g.rotate(x*.31);
 for(let i=0;i<k;i++){
   g.rotate(tau/k);g.fillStyle=c;g.beginPath();
   g.moveTo(0,0);g.bezierCurveTo(-r*.49,-r*.64,-r*.26,-r*1.12,0,-r*.85);
   g.bezierCurveTo(r*.26,-r*1.12,r*.49,-r*.64,0,0);g.fill();
 }
 circle(g,0,0,r*.14,'#f8bd52');
 g.restore();
}
function wave(g,x,y,w,r,bg,fg,rows=3){
 g.save();g.lineWidth=.066*r;
 for(let row=0;row<rows;row++){
   for(let j=-1;j<w/(r*1.44)+1;j++){
     for(let k=0;k<4;k++){
       g.beginPath();g.arc(x+(j+row%2*.5)*r*1.44,y+r*.61*row,r*(1-.23*k),Math.PI,tau);
       if(k===0){g.fillStyle=bg;g.fill();}
       g.strokeStyle=fg;g.stroke();
     }
   }
 }
 g.restore();
}
function carp(g,x,y,r,c,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(r/50,r/50);g.fillStyle=c;
 g.beginPath();g.moveTo(12,1);g.bezierCurveTo(34,1,30,30,64,28);g.quadraticCurveTo(39,18,64,-5);
 g.bezierCurveTo(51,-10,34,-3,30,-40);g.bezierCurveTo(7,-26,29,-14,12,1);g.fill();
 g.beginPath();g.ellipse(-13,1,35,21,.03,0,tau);g.fill();
 for(const side of [-1,1]){
   g.beginPath();g.ellipse(-4,19*side,16,6,side*.71,0,tau);g.fill();
   circle(g,-34,12*side,7.8,c);circle(g,-36,12*side,4.8,'#ffecc2');circle(g,-37,12*side,2.9,'#181b36');
 }
 g.strokeStyle='rgba(255,241,195,.82)';g.lineWidth=2.7;
 for(let i=0;i<3;i++){
   g.beginPath();g.moveTo(-22+i*9,-12);g.quadraticCurveTo(-11+i*9,1,-25+i*9,9);g.stroke();
 }
 g.restore();
}
function hanabi(g,x,y,r,c){
 g.save();g.translate(x,y);
 for(let j=0;j<31;j++){
   g.rotate(tau/31);
   const t=r*(j%2?.71:.99);
   g.strokeStyle=c;g.lineWidth=1.94;g.beginPath();g.moveTo(0,.24*r);g.quadraticCurveTo(0,.72*t,4,.84*t);g.stroke();
   circle(g,5,t,r*.043,j%3?c:'#ffb058');
 }
 blossom(g,0,0,r*.19,'#ed7564',9);g.restore();
}
function crest(g,x,y,r,text,ink,base){
 circle(g,x,y,r,ink);circle(g,x,y,r*.91,base);circle(g,x,y,r*.84,ink);
 g.font=selectFont(1.34*r);g.fillStyle=base;g.fillText(text,x,y+.045*r,1.55*r);
}
function icon(g,j,x,y,r){
 g.save();g.translate(x,y);g.scale(r/80,r/80);
 if(j===0){
   for(let i=-2;i<=2;i++)circle(g,i*19,-5-12*(2-Math.abs(i)),25,i%2?'#85d5e1':'#cef0ed');
   g.fillStyle='#cf313a';g.beginPath();g.moveTo(-47,-23);g.quadraticCurveTo(-11,-89,44,-27);g.lineTo(18,-36);
   g.lineTo(10,-13);g.lineTo(-11,-31);g.fill();
   g.fillStyle='#1e638e';g.beginPath();g.moveTo(-65,0);g.quadraticCurveTo(0,108,65,0);g.fill();
   g.fillStyle='#eef9e9';g.font=selectFont(42);g.fillText('氷',0,24);
   g.fillStyle='#18527b';g.fillRect(-24,52,48,7);
 }else if(j===1){
   g.rotate(.36);g.fillStyle='#ffdc8d';g.fillRect(-3,6,7,73);
   circle(g,0,-18,48,'#ffe2a7');circle(g,0,-19,42,'#e8372f');
   circle(g,-17,-33,11,'#fff7d6');circle(g,-26,-15,4,'#fff7d6');
   g.fillStyle='#6aac6a';g.beginPath();g.ellipse(20,-67,22,7,-.45,0,tau);g.fill();
 }else if(j===2){
   g.rotate(.22);g.fillStyle='#efbe7d';g.fillRect(-3,-28,7,101);circle(g,0,-17,53,'#efbe7d');circle(g,0,-17,49,'#385181');
   hanabi(g,0,-20,42,'#f2e4c2');
 }else if(j===3){
   g.strokeStyle='#85cad0';g.lineWidth=3;
   for(let k=1;k<4;k++){g.beginPath();g.ellipse(0,0,24*k,12*k,-.23,0,tau);g.stroke();}
   carp(g,0,0,64,'#db4029',-.65);
 }else if(j===4){
   g.strokeStyle='#b5f1de';g.lineWidth=3;
   for(let i=0;i<11;i++){g.beginPath();g.arc(53*Math.cos(i*4),48*Math.sin(i*4),6+2*(i%4),0,tau);g.stroke();}
   g.rotate(.23);
   g.fillStyle='#a7e9d5';g.beginPath();g.moveTo(-14,-58);g.lineTo(-11,-23);g.quadraticCurveTo(-35,-5,-19,7);
   g.lineTo(-21,61);g.lineTo(21,61);g.lineTo(19,7);g.quadraticCurveTo(35,-5,11,-23);g.lineTo(14,-58);g.fill();
   circle(g,0,-7,9,'#285273');
   g.fillStyle='#ffe991';g.fillRect(-22,17,44,30);g.fillStyle='#dd5d37';g.fillRect(-19,-66,38,10);
 }else{
   for(let i=0;i<5;i++){
     g.save();g.translate((i%3-1)*36+(i>2?20:0),i>2?-28:7);
     circle(g,0,0,23,'#ffbb58');circle(g,0,-5,18,'#af4e29');
     g.strokeStyle='#ffefc9';g.lineWidth=3;g.beginPath();g.moveTo(-20,0);g.lineTo(10,-16);g.lineTo(-6,6);g.lineTo(17,-4);g.stroke();g.restore();
   }
   g.fillStyle='#f5ddaa';g.beginPath();g.moveTo(-75,14);g.lineTo(-47,49);g.lineTo(49,49);g.lineTo(75,14);g.fill();
 }
 g.restore();
}
export function paperPrints(){
 const {tex:map,areas:keys}=printing('festival',2048,2048,paintFestival);
 return {map,keys};
}
export function paintFestival(g,w,h){
   const keys={},random=rng(468);
   function paint(key,x,y,width,height,fn){
     const pad=5;
     keys[key]=[x+pad,y+pad,width-pad*2,height-pad*2];
     g.save();g.beginPath();g.rect(x,y,width,height);g.clip();
     g.translate(x,y);
     g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineCap='round';
     fn(width,height);
     g.restore();
   }
   shops.forEach(([word,seal,price,sub,title,bg,mid,ink,trim],j)=>{
     paint('cloth'+j,0,j*220,1360,220,(w,h)=>{
       g.fillStyle=bg;g.fillRect(0,0,w,h);
       g.globalAlpha=.32;
       for(let i=0;i<13;i++){
         const x=62+i*110,y=35+random()*143;
         if(j===0||j===3)wave(g,x,y,91,22,bg,trim,2);
         else if(j===4){
           g.lineWidth=1.4;g.strokeStyle=trim;
           for(let l=0;l<4;l++){g.beginPath();g.arc(x+l*22,y+12*Math.cos(x+l),6+l*3,0,tau);g.stroke();}
         }else blossom(g,x,y,7+29*random(),trim,j===2?8:5);
       }
       g.globalAlpha=1;
       if(j===0||j===3)wave(g,0,h-19,w,31,mid,bg,2);
       else{
         g.fillStyle=mid;g.fillRect(0,h-22,w,4);g.fillRect(0,h-13,w,2);
         g.globalAlpha=.66;
         for(let i=0;i<43;i++){
           g.fillStyle=trim;g.beginPath();g.moveTo(i*32,h-22);g.lineTo(i*32+16,h-35);g.lineTo(i*32+32,h-22);g.fill();
         }
       }
       g.globalAlpha=.94;
       g.fillStyle=mid;g.fillRect(0,17,w,3);
       g.setLineDash([4,4]);g.strokeStyle=mid;g.lineWidth=1;g.beginPath();g.moveTo(0,25);g.lineTo(w,25);g.stroke();g.setLineDash([]);
       g.globalAlpha=1;
       const step=w/(word.length+2);
       for(let k=0;k<word.length;k++){
          g.save();g.translate(step*(k+1.5),108);g.rotate((k%2?-.028:.038));
          g.scale(1.16,1);
          g.font=selectFont(word[k]==='氷'?153:137);
          g.lineWidth=7.5;g.strokeStyle=bg;g.strokeText(word[k],0,5,step*.69);
          g.fillStyle=ink;g.fillText(word[k],0,5,step*.69);
          g.restore();
       }
       icon(g,j,step*.5,109,79);
       crest(g,w-step*.5,109,62,seal,ink,bg);
       g.globalAlpha=.77;g.lineWidth=2.6;g.strokeStyle=mid;g.strokeRect(w-step-42,128,28,46);
       g.fillStyle=mid;g.font=selectFont(20);g.fillText('名',w-step-28,141);g.fillText('物',w-step-28,162);
     });
     paint('tag'+j,1360,j*220,288,146,(w,h)=>{
       g.fillStyle='#fff1c9';g.fillRect(0,0,w,h);g.strokeStyle=mid;g.lineWidth=3;g.strokeRect(11,11,w-22,h-22);
       g.strokeStyle=ink;g.lineWidth=1;g.strokeRect(15,15,w-30,h-30);
       g.font=selectFont(46);g.fillStyle='#251f28';g.fillText(word,w*.5,49,w-35);
       g.font=selectFont(35);g.fillStyle='#b5272c';g.fillText(price,w*.5,102,w-40);
     });
     paint('tape'+j,1360,j*220+146,288,74,(w,h)=>{
       g.fillStyle=bg;g.fillRect(0,0,w,h);
       wave(g,0,58,w,21,bg,mid,2);
       g.font=selectFont(34);g.fillStyle=ink;g.fillText(sub,w*.5,26,w*.72);
     });
     paint('label'+j,1648,j*220,200,220,(w,h)=>{
       g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=mid;g.fillRect(0,14,w,4);
       icon(g,j,w*.5,88,82);
       g.fillStyle=ink;g.font=selectFont(42);g.fillText(sub,w*.5,175,w-28);
       g.fillStyle=trim;g.fillRect(0,204,w,3);
     });
     paint('seal'+j,1848,j*220,200,220,(w,h)=>{
       g.fillStyle=bg;g.fillRect(0,0,w,h);
       wave(g,0,204,w,22,bg,mid);
       crest(g,w*.5,99,78,seal,ink,bg);
     });
     for(let type=0;type<2;type++)paint((type?'menu':'flag')+j,type*952+j*158,1584,158,464,(w,h)=>{
       const paper=type?'#feebc8':bg;
       g.fillStyle=paper;g.fillRect(0,0,w,h);
       g.strokeStyle=type?'#b7855d':mid;g.lineWidth=3;g.strokeRect(12,11,w-24,h-22);
       g.lineWidth=1;g.strokeRect(17,16,w-34,h-32);
       if(type){
         const line=[...price].filter(k=>k!=='　');
         line.forEach((k,i)=>{
            g.font=selectFont(i<2?56:65);g.fillStyle=i<2?'#342c2c':'#b33227';
            g.fillText(k,w*.5,79+i*77);
         });
         g.font=selectFont(17);g.fillStyle='#9f6957';g.fillText('夏　祭',w*.5,431);
       }else{
         g.globalAlpha=.9;wave(g,0,421,w,34,bg,mid);g.globalAlpha=1;
         icon(g,j,w*.5,77,59);
         [...title].forEach((k,i)=>{
           g.font=selectFont(title.length===4?62:74);g.fillStyle=ink;
           g.fillText(k,w*.5,143+(i+.5)*248/title.length);
         });
       }
     });
   });
   const flavours=['いちご','ソーダ','レモン','メロン','ぶどう'];
   for(let k=0;k<5;k++)paint('syrup'+k,1906,1584+k*92,142,92,(w,h)=>{
      const c=['#d73348','#146ea2','#e69e18','#388b53','#a83b81'][k];
      g.fillStyle='#fff1d5';g.fillRect(0,0,w,h);g.lineWidth=4;g.strokeStyle=c;g.strokeRect(8,8,w-16,h-16);
      g.font=selectFont(32);g.fillStyle=c;g.fillText(flavours[k],w*.5,43,w-25);
      g.font=selectFont(12);g.fillText('シ ロ ッ プ',w*.5,68,w-34);
   });
   for(let j=0;j<8;j++)paint('fan'+j,256*j,1320,256,264,(w,h)=>{
     const base=['#233763','#ffe8c2','#a4e0db','#c7393f','#4474a3','#efbd5f','#294c60','#f8e8d0'][j];
     g.fillStyle=base;g.fillRect(0,0,w,h);
     if(j%4===0){
       hanabi(g,89,87,62,'#ffbe8c');hanabi(g,179,138,58,'#b2f3d7');hanabi(g,144,51,37,'#fc6282');
       wave(g,0,211,w,27,base,'#e8bd85',4);
     }else if(j%4===1){
       wave(g,0,154,w,31,'#2f6990','#b0dedb',8);
       carp(g,116,85,74,'#cc412a',.53);
       blossom(g,194,76,13,'#e72330');
     }else if(j%4===2){
       for(let i=0;i<15;i++)blossom(g,random()*w,random()*h,10+30*random(),i%3?'#f8f4cf':'#f27770');
       g.strokeStyle='#c26d4e';g.lineWidth=2;
       for(let i=0;i<4;i++){g.beginPath();g.moveTo(47,12);g.bezierCurveTo(236,-29,8,172,122+i*40,248);g.stroke();}
     }else{
       circle(g,169,92,55,j===3?'#ffdb9d':'#c84037');
       wave(g,-12,162,w+24,37,'#2c506f','#b5d5d0',8);
       wave(g,63,121,w,24,'#2e7f9a','#e9e7c5',4);
     }
     g.globalAlpha=.35;g.strokeStyle='#ffeccd';g.lineWidth=1;
     for(let i=-20;i<=20;i++){g.beginPath();g.moveTo(128,232);g.lineTo(128+i*21,-15);g.stroke();}
   });
   g.globalAlpha=.17;
   for(let i=0;i<29800;i++){
     g.fillStyle=i%3?'#e7e2c9':'#332436';
     g.fillRect(w*random(),h*random(),.23+random()*4,.24+.82*random());
   }
   g.globalAlpha=1;
   return keys;
}

export function shadePrint(){
 return canvasTex(512,512,(g,w,h)=>{
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
   for(let k=0;k<2;k++){
      const x=128+k*256;
      const fg=k?'#c13423':'#272337';
      g.fillStyle=fg;
      if(k)crest(g,x,257,101,'祭',fg,'#fff3dc');
      else{
        g.font=selectFont(177);
        g.fillText('祭',x,261,186);
        blossom(g,x+73,153,18,'#332230');
        blossom(g,x-66,365,12,'#332230');
      }
   }
   for(let i=0;i<2;i++)for(let k=0;k<4;k++){
      g.fillStyle=k%2?'#36232b':'#bc5a32';
      g.fillRect(0,i?h-55-k*7:51+k*7,w,k%2?2:4);
   }
 });
}
