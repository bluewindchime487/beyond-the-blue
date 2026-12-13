import {V,rng,limit} from './core.js';
import {atlas,byId} from './itinerary.js';
import {icon,symbols} from './signs.js';
const pins={
 torii:[38,7],beacon:[62,15],isle:[40,26],
 cabin:[16,36],flight:[48,39],sail:[80,36],dive:[71,49],
 tunnel:[15,66],shore:[57,59],station:[34,57],pier:[80,62],
 garden:[33,73],bloom:[59,69],forest:[70,81],ruin:[42,83],glade:[56,93]
};
export function mapHtml(where){
 let pin='',index='';
 const order=[['汐见岛','bloom','tunnel','forest','ruin','glade','garden','shore','station','pier'],['灯屿','isle','beacon','torii'],['海天之间','cabin','sail','dive','flight']];
 for(const [name,...ids] of order){
   index+='<h3>'+name+'</h3>';
   for(let id of ids){
     const a=byId(id),on=where===id?' here':'';
     let [x,y]=pins[id];
     pin+='<button class="pin'+on+'" data-site="'+id+'" aria-label="前往'+a.name+'" style="left:'+x+'%;top:'+y+'%">'+icon(id)+'<u>'+a.name+'</u></button>';
     index+='<button class="'+on+'" data-site="'+id+'">'+icon(id)+a.name+'<span>'+a.tag+'</span></button>';
   }
 }
 return '<div class="maplayout"><div id="atlas"><canvas aria-hidden="true"></canvas>'+pin+'</div><div id="isleList">'+index+'</div></div><div class="mapfooter"><button data-go="show">看花鲸入夜</button><button data-go="fire">看海上花火</button><button data-go="soda">去汽水柜</button><button data-go="disc">去听唱片</button><small>选一处落脚，或沿路慢慢走。</small></div>';
}
// The chart is an exploded, hand-lettered projection of the islands. Its railway
// and lanes use the exact control points and bearings of the playable world.
export function drawMap(canvas,app){
 const {ctx,s}=app;
 const W=504,H=644;
 const g=canvas.getContext('2d');
 canvas.width=W*2;canvas.height=H*2;
 const rnd=rng(746);
 g.scale(2,2);g.lineCap=g.lineJoin='round';
 const loc=(x,z)=>{
   const k=1.34-.595*Math.max(0,Math.min(1,(Math.min(z-9,281-z)+21)/108));
   return [256-x*k,223.5-((z-186)*.934)];
 };
 function xy(x,z){
   if(z<49)return [265-1.087*x,396-z*1.364];
   if(z>260)return [253-1.56*x,175-1.212*(z-279)];
   return [256-.87*x,388-(z-49)*.956];
 }
 function circle(x,y,r,color){
   g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
 }
 function stroke(points,color,line=1,dash=[]){
   g.beginPath();for(let p of points)g.lineTo(...p);g.strokeStyle=color;g.setLineDash(dash);g.lineWidth=line;g.stroke();g.setLineDash([]);
 }
 function path(d,fill,stroke,w=1){
   let p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 const blue=g.createLinearGradient(0,0,0,H);blue.addColorStop(0,'#5e9ea9');blue.addColorStop(.5,'#80c4c7');blue.addColorStop(1,'#77b6bc');g.fillStyle=blue;g.fillRect(0,0,W,H);
 // Fine hatching and speckles of pigment.
 for(let i=0;i<6100;i++){
   let x=W*rnd(),y=H*rnd();g.fillStyle=rnd()>.5?'#e9fffd35':'#12606a1a';g.fillRect(x,y,.34+rnd()*2,.16+.77*rnd());
 }
 for(let i=0;i<225;i++){
  let x=W*rnd(),y=H*rnd(),w=3+13*rnd();
  stroke([[x-w,y],[x,y-rnd()*1.6],[x+w,y]],'#c9ede970',.35+rnd());
  if(rnd()<.34)stroke([[x+.38*w,y+2],[x+2*w,y+2]],'#ffeabc69',.68);
 }
 for(const [x,y,w]of [[107,396,40],[149,313,13],[303,387,26],[399,76,18],[118,172,13],[318,42,16],[305,621,26],[481,351,33],[10,126,44]]){
   g.save();g.translate(x,y);g.scale(w,w*.48);
   path('M-1 0 Q-.56-1 -.16-.72 Q.54-1.56 1 .12 Q.59 1.14-.13.72 Q-.59 1.21-1 0','#94af7d','#c9e6d4',.15);
   g.restore();
 }
 // The silhouettes are traced from the same mathematical heightfield.
 const island=(x,z,r,size)=>{
   let pts=[];
   for(let j=0;j<=304;j++){
    let angle=2*Math.PI*j/304,u=Math.sin(angle),v=Math.cos(angle);
    let d=0;
    for(let k=r;k>2;k-=1.72)if(ctx.height(x+u*k,z+v*k)>0){d=k;break}
    pts.push(xy(x+d*u,z+d*v));
   }
   const bridge=pts.map(u=>u.join(',')).join('L');
   let bank=new Path2D('M'+bridge+'Z');
   for(const [width,c] of [[39,'#99d8cc5f'],[26,'#a7dfcfae'],[13,'#c6e7cc'],[7,'#fff1c3']]){g.strokeStyle=c;g.lineWidth=width;g.stroke(bank)}
   g.fillStyle='#afc78e';g.fill(bank);g.clip(bank);
   const [X,Y]=xy(x,z);
   for(let i=0;i<63;i++){
     let a=rnd()*6.28,k=size*rnd();
     circle(X+Math.cos(a)*k,Y+Math.sin(a)*k*.861,rnd()*16+11,rnd()<.45?'#638e6659':'#bfd18b8c');
   }
   for(let i=0;i<450;i++){
     let x=X+rnd()*size*2.8-size*1.4,y=Y+(rnd()*2-1)*size*.87;
     let h=4+rnd()*6.35;
     g.fillStyle=rnd()<.4?'#558d6e':'#7ba071';
     g.beginPath();g.moveTo(x-h*.37,y);g.lineTo(x+.11*h,y-h);g.lineTo(x+h*.37,y);g.fill();
     stroke([[x+.11*h,y-h*.55],[x,y+.26*h]],'#3e775ed4',.81);
   }
 };
 for(const a of [[7,-68,179,151],[16,327,68,79]]){g.save();island(...a);g.restore()}
 for(const road of ctx.roads){
    stroke(road.map(a=>xy(...a)),'#fbf1cb',2.67);
 }
 for(let [x,z] of [[70,-25],[59,-33],[48,-26],[-60,-22],[-70,-21],[-78,-26],[-42,-17],[25,331],[38,323],[46,327],[23,319],[15,322],[12,325],[0,318],[38,-44],[30,-44]]){
   const [a,b]=xy(x,z);
   g.save();g.translate(a,b);g.rotate(rnd()*.31-.09);
   path('M-6 1 L-6-6 5-6 5 1Z','#fff0cc','#70634a',.45);
   path('M-8 -5L-5-10 4-10 7-5Z',rnd()<.4?'#af5539':'#49756f','#65503c',.63);
   g.fillStyle='#806142';g.fillRect(-1,-3,2,4);g.restore();
 }
 const track='M68,389 C23,369 18,312 42,272 C59,199 127,170 190,170 L287,170 C383,170 456,216 446,306 C443,336 418,344 375,352 C308,359 302,391 259,391 L85,391 Z';
 path(track,null,'#427676',5.9);path(track,null,'#f7f0cd',3.669);
 g.setLineDash([1,6]);path(track,null,'#376269',4.11);g.setLineDash([]);
 for(let i=0;i<3;i++){
   g.save();g.translate(305+i*15,385);g.rotate(-.17);
   path('M-7-3L6-3 6 4 -7 4Z','#267981','#255263',.9);
   g.fillStyle='#fbedcf';g.fillRect(-6,-2,11,3);g.restore();
 }
 // Island flag and the family of whales.
 g.save();g.translate(209,287);g.rotate(-.27);
 path('M-56-7 Q-49-1-40-4 C-12-5 1-29 29-20 Q52-17 48 1 Q43 13 12 13 L-1 23 L-3 11 Q-33 10-41 1 Q-46 12-61 9 L-51 1Z','#217481','#d7edce',1.5);
 path('M-18 3 Q12 17 48-2 Q47 10 17 13 L0 22 L-3 11Z','#d7e6ba');
 circle(33,-9,1.8,'#fcf4cd');
 for(let j=-1;j<=1;j++)stroke([[15,-19],[15+j*3,-27],[15+j*5,-28+(j===0?-3:0)]],'#fff5d9',1.1);
 g.restore();
 g.fillStyle='#eef9db';g.font='italic 18px Georgia';g.fillText('The Summer Sea',166,335);
 // Compass rose and neatline.
 g.save();g.translate(51,65);
 g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.strokeStyle='#fff6df95';g.lineWidth=1;g.stroke();
 path('M0-26L5 0 0 24-5 0Z','#fff4d7','#365c64',.7);path('M0-26 L0 0-5 0Z','#b9422b');path('M-22 0L0-4 22 0 0 4Z','#fff4d7','#46727c',.766);
 g.font='bold 14px Georgia';g.fillStyle='#fff6dc';g.fillText('N',-5,-30);g.restore();
 g.strokeStyle='#fffbe95a';g.lineWidth=1.27;g.strokeRect(10,10,W-20,H-20);
 g.font='italic 14px Georgia';g.fillStyle='#fffbdadd';g.fillText('Tides of Summer',24,H-24);
 g.font='12px Georgia';g.fillText('S H I O M I',W-103,H-24);
}
