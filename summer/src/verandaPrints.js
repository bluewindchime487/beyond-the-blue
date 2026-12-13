import {canvasTex,tau,rng} from './core.js';
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
const milk='#fff6d9',gold='#f6b83c',pink='#ec4274',red='#fa3f1e',teal='#006c7b',navy='#153879',sky='#65ddd8',blue='#3152d6',ink='#213344',leaf='#358847';

// One atlas for reverse painting on the glass and for the seven strips
// of hand-printed washi. All motifs are drawn here at full resolution.
export function enamel(){
 const rd=rng(6018);
 return canvasTex(2048,2048,g=>{
   g.lineCap='round';g.lineJoin='round';
   function at(x,y,s,a,body){
     g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);body();g.restore();
   }
   function dot(x,y,r,c){
     g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
   }
   function line(d,c,w){
     g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
   }
   function fill(d,c){g.fillStyle=c;g.fill(new Path2D(d))}
   function stroke(x,y,r,c,w){
     g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();
   }
   function fish(x,y,s,a,c=red,flip=false){
     at(x,y,s,a,()=>{
       if(flip)g.scale(-1,1);
       fill('M16 0C44 -8 39 -36 82 -34Q61 -29 69 -14Q63 0 48 2Q77 9 74 32Q47 31 32 13Z',c);
       fill('M20 0C13 -7 22 -29 1 -36Q-31 -40 -33 -12Z',c);
       fill('M-34 -9C-9 -39 20 -14 31 3Q-4 34 -36 14Q-53 1 -34 -9Z',c);
       fill('M-7 8Q20 13 21 37Q7 34 -4 31Q-12 24 -7 8',c);
       line('M36 -2Q54 -5 61 -22M41 8Q58 11 67 24',milk,1.6);
       line('M-10 14Q-2 17 11 26M-23 -14Q-12 -25 0 -22',milk,2.1);
       dot(-30,-1,6.3,milk);dot(-31,-1.3,3.7,ink);dot(-32,-2.1,1.4,milk);
       for(let i=0;i<3;i++)line('M'+(i*7-16)+' -7q5 4 0 8',gold,1.83);
     });
   }
   function morning(x,y,s,c=blue){
     at(x,y,s,.18,()=>{
       g.beginPath();
       for(let i=0;i<125;i++){
         const a=tau*i/125,r=48-1.7*cos(a*5)-2.45*cos(a*10);
         g.lineTo(r*cos(a),r*sin(a));
       }
       g.closePath();g.fillStyle=c;g.fill();
       for(let i=0;i<5;i++)at(0,0,1,i*tau/5,()=>{
         fill('M-7 0Q-8 -8 -44 -7Q-12 0 -6 9L4 4Z',milk);
       });
       dot(0,0,13,milk);dot(0,0,7,gold);dot(-1,-1,3,leaf);
     });
   }
   function leaves(x,y,s,a){
     at(x,y,s,a,()=>{
       fill('M0 0Q-37 -17 -36 8Q-38 25 1 51Q31 32 35 3Q34 -15 0 0',leaf);
       line('M0 3L0 33M0 13L-18 8M0 16L19 10',milk,1.7);
     });
   }
   function chrysanthemum(x,y,s,c){
     at(x,y,s,.2,()=>{
       for(let i=0;i<18;i++)at(0,0,1,i*tau/18,()=>{
         g.fillStyle=c;g.beginPath();g.ellipse(0,-29,4.5,18,0,0,tau);g.fill();
       });
       dot(0,0,17,ink);dot(0,0,13,gold);
       for(let j=0;j<7;j++)dot(cos(j*2.4)*9,sin(j*2.4)*9,2,ink);
     });
   }
   function shoal(x,y,s,c=teal){
     at(x,y,s,0,()=>{
       for(let j=0;j<2;j++)for(let i=-1;i<=1;i++){
         let X=i*102-(j%2)*51,Y=j*39;
         for(let r=51;r>6;r-=11){
           g.beginPath();g.arc(X,Y,r,pi,tau);g.strokeStyle=c;g.lineWidth=5;g.stroke();
         }
       }
     });
   }
   function bird(x,y,s,a,c=milk){
     at(x,y,s,a,()=>{
       fill('M0 12Q-14 -13 -42 -14Q-17 -27 2 -2Q16 -24 45 -17Q16 -10 0 12',c);
     });
   }
   function sparkle(x,y,s,c){
     at(x,y,s,0,()=>fill('M0 -28Q0 -3 -17 0Q0 2 0 28Q0 3 17 0Q0 -3 0 -28',c));
   }
   function firework(x,y,s,c){
     at(x,y,s,.29,()=>{
       for(let i=0;i<16;i++)at(0,0,1,i*tau/16,()=>{
         line('M0 -12L0 -39',i%2?gold:c,3.2);
         dot(0,-51,3.7,i%2?gold:c);
       });
       dot(0,0,4,milk);
     });
   }
   function melon(x,y,s){
     at(x,y,s,.16,()=>{
       fill('M-65 0A65 65 0 0 0 65 0Z',teal);
       fill('M-59 0A59 59 0 0 0 59 0Z',milk);
       fill('M-52 0A52 52 0 0 0 52 0Z',red);
       for(let j=0;j<5;j++)dot(cos(.3+j*.61)*33,sin(.3+j*.61)*33,2.7,ink);
     });
   }
   function print(i){
     if(i===0){
       fish(0,6,1.39,-.247,red);stroke(-69,-19,8,milk,3);stroke(-85,-37,5,milk,3);
       fish(146,-8,.621,.76,gold,true);fish(-129,49,.687,-.24,red,true);
     }else if(i===1){
       line('M-144 27C-33 -75 94 42 146 -9',leaf,4.2);
       leaves(54,3,.86,-.43);leaves(-37,-22,.97,.65);
       morning(-4,5,1.06,blue);morning(-81,39,.63,pink);morning(115,-11,.87,milk);
     }else if(i===2){
       firework(0,0,1.08,milk);firework(102,33,.697,red);firework(-96,-32,.694,sky);
     }else if(i===3){
       dot(25,-12,36,gold);bird(-19,0,1.24,.29);bird(-93,-42,.78,-.293);bird(108,6,.749,-.3);
       shoal(0,89,.886,navy);
     }else if(i===4){
       leaves(-51,13,.857,.84);chrysanthemum(0,4,1.21,'#ffba25');chrysanthemum(112,-14,.71,milk);chrysanthemum(-99,-14,.67,gold);
     }else if(i===5){
       fish(-4,-3,1.248,.28,milk,true);fish(-122,39,.782,-.44,red);stroke(84,-21,11,sky,2.7);
     }else if(i===6){melon(0,-27,1.12);sparkle(-91,11,.943,gold);sparkle(96,6,.87,milk)}
     else{
       morning(0,0,1.08,pink);leaves(54,13,.87,-.016);morning(-94,-21,.811,milk);morning(123,3,.783,'#d9317d');
     }
   }
   for(let k=0;k<8;k++){
     g.save();g.translate(k%2*1024,Math.floor(k/2)*307);g.beginPath();g.rect(0,0,1024,307);g.clip();
     for(let j=-1;j<=1;j++)at(512+j*341.333,156,.985,.02*sin(k),()=>print(k));
     for(let i=0;i<119;i++){
       const u=rd()*1011+5,v=26+rd()*243;
       let c=i%3===0?gold:milk;
       dot(u,v,.94+rd()**2*3.58,c);
     }
     for(let i=0;i<6;i++)sparkle(i*169+53+rd()*41,i%2?221:86,.321+rd()*.32,milk);
     g.restore();
   }
   const colors=[['#fff2d6',teal],['#18559c',milk],['#132d53',milk],['#e66238',milk],['#f6d48c',navy],['#0b7082',milk],['#fff6d3',teal],['#e99cbd',navy]];
   const names=['金魚','朝顔','花火','汐風','向日葵','涼風','西瓜','夕立'];
   for(let i=0;i<8;i++){
     const [bg,c]=colors[i];
     g.save();g.translate(256*i,1232);g.beginPath();g.rect(0,0,256,816);g.clip();
     g.fillStyle=bg;g.fillRect(0,0,256,816);g.strokeStyle=c;g.lineWidth=3.4;g.strokeRect(12,12,232,792);
     line('M19 31L237 31M19 781L237 781',c,2);
     for(let j=0;j<6;j++){dot(24+42*j,22,3,c);dot(24+42*j,793,3,c)}
     stroke(128,63,12,c,4);
     if(i===0||i===5)fish(i===0?105:149,228,1.567,i===0?-.245:.272,i===0?red:milk,i===5);
     else if(i===1||i===7){
       leaves(67,191,1.12,.831);morning(139,218,1.625,i===1?'#637df2':pink);morning(74,267,.84,i===1?pink:milk);
     }else if(i===4)chrysanthemum(129,215,1.864,gold);
     else if(i===2)firework(129,211,1.891,milk);
     else if(i===6)melon(142,159,1.386);
     else at(128,218,1.251,-.237,()=>print(i));
     g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
     g.font='bold 91px "KaiTi","Yu Mincho","SimSun",serif';
     [...names[i]].forEach((w,j)=>g.fillText(w,123,422+(j-(names[i].length-2)*.5)*98));
     g.strokeStyle=red;g.lineWidth=4;g.strokeRect(169,596,51,58);g.fillStyle=red;
     g.font='bold 46px "SimSun",serif';g.fillText('夏',194,629);
     shoal(123,729,1.198,c);
     for(let j=0;j<1875;j++){
       let shade=rd();g.fillStyle=shade<.32?'rgba(70,45,33,.097)':'rgba(253,223,180,.091)';
       g.fillRect(rd()*256,rd()*816,.58+rd()*1.35,rd()**2*11+.3);
     }
     g.restore();
   }
 });
}
