// Pigments and lettering dry together on one atlas. Registration boxes are in
// vertical pixels because the shared cloth tessellator uses a 2048-unit square.
import {printing} from './atlas.js';
import {tau} from './core.js';
import {printTools,gull,whale,flower} from './trainInk.js';

const cream='#fff5d9',foam='#fffbe8',navy='#193653',jade='#068987',blue='#175886',gold='#fac667',red='#d95636',amber='#cc8d42';
const serif='"Noto Serif SC", "Yu Mincho", SimSun, serif';
const sans='Bahnschrift, "Microsoft YaHei", Arial, sans-serif';
export function harbourPrints(){
  const {tex:map,areas:keys}=printing('harbour',3456,2048,paintHarbour);
  return {map,keys};
}
export function paintHarbour(g,W,H){
    const keys={};
    const {fill,round,font,stroke,poly,swell}=printTools(g);
    function panel(name,x,y,w,h,draw){
      keys[name]=[x*H/W,y,w*H/W,h];
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
      draw(w,h);g.restore();
    }
    const titles=['汐见小史','花鲸之歌','海上铁道','岛屿通信','星座图鉴','山茶日记','潮汐手札','夏日诗选',
      '邮票图册','灯塔绘本','潮间生物','夜航信号','海鸟图谱','岛上花木','旧时刻表','玻璃工艺'];
    titles.forEach((name,j)=>panel('spine'+j,3076+(j%8)*46,8+Math.floor(j/8)*207,40,196,()=>{
      for(let t=0;t<4;t++)font(20,28+47*t,36,name[t],cream,700,serif);
    }));
    ['杂志','地图','明信片','画册','旧书'].forEach((name,i)=>panel('drawer'+i,3078,443+134*i,356,121,(w,h)=>{
      fill(0,0,w,h,amber);fill(5,5,w-10,h-10,navy);fill(10,10,w-20,h-20,cream);
      font(183,61,64,name,navy,700,serif);
      round(30,61,6,amber);round(w-30,61,6,amber);
    }));
    panel('foam',3078,1902,359,139,(w,h)=>{
      fill(0,0,w,h,cream);
      for(let j=0;j<3;j++)for(let i=-1;i<=5;i++)wave(72*i+(j%2)*36,40+j*40,34,j===2?jade:blue);
    });
    panel('island',3078,1136,359,754,(w,h)=>{
      fill(0,0,w,h,navy);fill(9,9,w-18,h-18,cream);fill(15,15,w-30,h-30,navy);
      cup(180,136,1.842,cream);
      for(let i=0;i<3;i++)font(178,278+i*144,117,'咖啡馆'[i],gold,700,serif);
      font(178,695,33,'C O F F E E',cream);
    });
    panel('port',4,4,964,178,(w,h)=>{
      fill(0,0,w,h,'#1d3546');fill(8,9,w-16,h-18,'#f1be6f');fill(11,12,w-22,h-24,'#1a384e');
      font(482,68,86,'白  昼  灯  塔',cream,700,serif);
      font(482,138,27,'T O M O S H I B I     •     L I G H T H O U S E',gold);
      gull(g,132,83,40,foam);gull(g,810,83,40,foam);
    });
    panel('dial',4,190,480,480,(w,h)=>{
      fill(0,0,w,h,navy);round(240,240,235,gold);round(240,240,231,navy);
      round(240,240,210,cream);
      for(let i=0;i<60;i++){
        const a=tau*i/60;g.save();g.translate(240,240);g.rotate(a);
        fill(-1.9,212,4,i%5===0?18:8,gold);g.restore();
      }
      poly([[170,311],[220,228],[240,83],[260,228],[310,311],[240,261]],red);
      poly([[270,270],[240,374],[210,270],[240,282]],jade);
      poly([[240,240],[220,228],[240,83]],navy);
      font(240,61,32,'N',navy);font(240,416,34,'S',navy);font(60,241,32,'W',navy);font(416,241,32,'E',navy);
      round(240,240,19,navy);round(240,240,14,gold);round(240,240,7,navy);
      for(let i=0;i<3;i++)swell(86,195+i*9,65,2.2,blue);
      gull(g,370,165,21,blue);gull(g,330,193,13,jade);
    });
    panel('table',494,190,750,362,(w,h)=>{
      fill(0,0,w,h,navy);fill(8,8,w-16,h-16,cream);fill(12,12,w-24,h-24,navy);
      font(34,54,34,'白 昼 灯 塔',gold,700,serif,'left');
      font(711,56,21,'TOMOSHIBI   /   04',cream,700,sans,'right');
      fill(34,87,679,3,gold);
      font(34,132,25,'灯 高',cream,600,sans,'left');font(336,132,31,'39.25 m',foam,700,sans,'right');
      font(34,187,25,'灯 质',cream,600,sans,'left');font(336,187,31,'Fl W 12s',foam,700,sans,'right');
      font(34,242,25,'初 点 灯',cream,600,sans,'left');font(336,242,31,'1931',foam,700,sans,'right');
      fill(34,275,679,2,gold);font(375,313,23,'日落以后，每十二秒闪一次白光。',cream,500,serif);
      round(520,166,53,red);for(let j=0;j<3;j++)swell(424,216+14*j,265,7,'#58c1ca');
      poly([[556,226],[571,155],[592,155],[605,226]],cream);fill(563,151,36,7,cream);
      fill(573,132,18,15,gold);poly([[566,129],[582,116],[598,129]],red);gull(g,642,152,24,cream);
    });
    function wave(x,y,r,strokeColor){
      for(let j=0;j<4;j++){
        g.beginPath();g.arc(x,y,r*(.33+.215*j),Math.PI,tau);g.strokeStyle=strokeColor;g.lineWidth=r*.114;g.stroke();
      }
    }
    function cup(X,Y,k,c){
      g.save();g.translate(X,Y);g.scale(k,k);
      round(29,-12,19,c);round(29,-12,11,navy);
      g.beginPath();g.arc(0,-24,34,0,Math.PI);g.fillStyle=c;g.fill();
      fill(-46,17,92,6,c);
      for(let i=0;i<3;i++){
        g.beginPath();g.moveTo(-12+12*i,-31);
        g.bezierCurveTo(-6+12*i,-42,-18+12*i,-42,-12+12*i,-53);
        g.strokeStyle=c;g.lineWidth=3;g.stroke();
      }
      g.restore();
    }
    function record(x,y,r,k=red){
      round(x,y,r,navy);
      for(let j=0;j<6;j++){
        g.beginPath();g.arc(x,y,r*(.397+.095*j),0,tau);g.strokeStyle='#35647a';g.lineWidth=.017*r;g.stroke();
      }
      round(x,y,r*.345,k);round(x,y,r*.076,cream);
    }
    for(let i=0;i<2;i++){
      panel('shop'+i,1256,4+i*269,1124,260,(w,h)=>{
        const bg=i?navy:jade;
        fill(0,0,w,h,bg);fill(9,9,w-18,h-18,cream);fill(13,13,w-26,h-26,bg);
        fill(23,23,w-46,h-46,cream);fill(25,25,w-50,h-50,bg);
        if(i){cup(147,149,1.8,cream);gull(g,999,108,55,cream);gull(g,1015,159,26,gold);}
        else{record(143,130,87);gull(g,986,91,43,cream);gull(g,1014,151,39,gold);}
        font(562,101,109,i?'灯 屿 珈 琲':'海 风 唱 片',cream,700,serif);
        font(562,200,34,i?'TOMOSHIBI    •    COFFEE HOUSE':'SEA BREEZE    •    RECORDS',gold,650,sans);
      });
      panel('cloth'+i,1256,550+i*250,1130,242,(w,h)=>{
        const bg=i?navy:'#fce6ac',fg=i?cream:navy;
        fill(0,0,w,h,bg);fill(0,9,w,5,i?gold:'#b2382d');fill(0,221,w,4,i?gold:'#b2382d');
        for(let j=0;j<5;j++){
          const x=113+226*j;
          if(j===0||j===4){
            if(i)cup(x,125,1.38,cream);else record(x,107,60);
          }else font(x,107,121,[i?'珈琲屋':'唱片屋'][0][j-1],fg,700,serif);
        }
        for(let j=-1;j<17;j++)wave(78*j,233,38,i?'#8aa7b5':'#cb7251');
      });
      panel('board'+i,2393,4+530*i,663,516,(w,h)=>{
        fill(0,0,w,h,navy);
        fill(13,13,w-26,h-26,cream);
        fill(19,19,w-38,h-38,navy);
        font(55,78,51,i?'今日の珈琲':'海 风 茶 室',gold,700,serif,'left');
        font(604,78,32,'M E N U',cream,700,sans,'right');
        fill(56,128,552,4,gold);
        const drinks=i?['手 冲 珈 琲','水 出 珈 琲','白 桃 苏 打','灯 屿 布 丁']:['麦 茶','柚 子 茶','蜂 蜜 柠 檬','青 梅 苏 打'];
        for(let j=0;j<4;j++){
          let y=182+72*j;
          font(58,y,37,drinks[j],cream,600,serif,'left');font(598,y,36,'¥ '+(i?[460,490,510,380]:[200,300,320,380])[j],cream,600,sans,'right');
          for(let x=342;x<476;x+=22)round(x,y,2.2,cream);
        }
        font(334,465,24,i?'T O M O S H I B I    •    自 家 焙 煎':'S H I O M I    •    ご ゆ っ く り',gold);
      });
    }
    panel('label',494,564,424,424,(w,h)=>{
      round(212,212,211,'#dd5133');round(212,212,205,cream);round(212,212,198,red);
      font(212,91,37,'海 风 唱 片',cream,700,serif);
      gull(g,212,148,46,cream);font(108,213,23,'SIDE  A',cream);font(309,213,22,'STEREO',cream);
      round(212,212,36,navy);round(212,212,14,gold);
      font(212,272,29,'听 风 庭',cream,700,serif);
      font(212,310,18,'SUMMER IN SHIOMI',cream);
      font(212,342,15,'33 RPM   /   SB–017',cream);
    });
    panel('cotton',974,6,268,165,(w,h)=>{
      fill(0,0,w,h,foam);
      for(let i=1;i<4;i++)fill(0,111+i*11,w,5,jade);
      fill(0,15,w,5,red);
    });
    panel('towel',930,565,308,427,(w,h)=>{
      fill(0,0,w,h,cream);
      for(let j=0;j<4;j++){fill(0,356+j*12,w,7,j===0?red:jade);fill(0,30+j*12,w,7,j===3?red:jade);}
      whale(g,154,206,184,blue,'#80cdd3');gull(g,215,127,14,jade);
    });
    panel('lid',494,1002,747,478,(w,h)=>{
      fill(0,0,w,h,cream);fill(8,8,w-16,h-16,jade);fill(11,11,w-22,h-22,cream);
      round(377,197,156,gold);round(377,197,147,red);round(377,197,136,cream);round(377,197,129,jade);
      for(let i=-2;i<4;i++)swell(272,197+i*19,199,8,'#54adae');
      whale(g,379,194,179,foam,'#8abdc1',navy);gull(g,194,147,41,red);gull(g,546,228,25,jade);
      for(let i=0;i<3;i++){
        fill(59+i*37,203+i*21,85,6,amber);fill(527+i*37,148+i*21,85,6,amber);
      }
      font(374,384,47,'S E A    B R E E Z E',navy);
      font(374,435,22,'H I G H   F I D E L I T Y    •    S B – 1 7',jade);
    });
    for(let i=0;i<4;i++){
      panel('album'+i,1256+449*(i%4),1070,440,440,(w,h)=>{
        const bg=[jade,red,'#98cdd0','#243950'][i],fg=[cream,gold,navy,'#f09868'][i];
        fill(0,0,w,h,bg);fill(12,12,w-24,h-24,fg);fill(15,15,w-30,h-30,bg);
        if(i===0){
          round(260,216,128,'#fac862');gull(g,149,171,47,foam);gull(g,208,116,21,cream);
          for(let j=0;j<8;j++)swell(45,240+j*12,351,15,j%2===0?navy:cream);
        }else if(i===1){
          record(214,221,131);
          for(let j=0;j<5;j++)flower(g,110+j*58,231+43*Math.sin(j),41,j%2?gold:cream,red);
        }else if(i===2){
          round(144,195,75,red);
          for(let j=0;j<4;j++)swell(46,273+j*16,348,8,blue);
          whale(g,242,243,208,navy,cream,foam);gull(g,312,146,31,foam);
        }else{
          round(287,175,72,cream);round(259,151,77,bg);
          for(let j=0;j<25;j++)round(58+(j*37)%330,98+(j*67)%213,j%2+1.6,cream);
          poly([[114,335],[137,177],[169,177],[194,335]],cream);fill(125,173,57,11,red);fill(143,149,20,20,gold);
          poly([[132,145],[153,129],[173,145]],red);gull(g,274,301,22,red);
        }
        font(220,63,39,['海风穿过八月','花のワルツ','鲸 歌','等 灯'][i],fg,700,serif);
        font(221,387,19,['BREEZE    /    AUGUST','WALTZ OF PETALS','THE WHALE SONG','THE NIGHT WATCH'][i],fg);
      });
    }
    for(let j=0;j<6;j++){
      panel('house'+j,1256+(j%3)*587,1525+Math.floor(j/3)*247,576,232,(w,h)=>{
        const bg=[navy,cream,red,jade,cream,navy][j],fg=j===1||j===4?navy:cream;
        fill(0,0,w,h,bg);fill(10,10,w-20,h-20,fg);fill(16,16,w-32,h-32,bg);
        font(w/2,89,77,['汐见书房','潮 音 舍','山 茶 屋','鱼 见 庄','松  风','海 鸟 荘'][j],fg,700,serif);
        font(w/2,174,26,['S H I O M I   B O O K S','S H I O N   I N N','C A M E L L I A','U O M I   I N N','M A T S U K A Z E','U M I D O R I'][j],fg);
      });
    }
    panel('listen',494,1495,748,270,(w,h)=>{
      fill(0,0,w,h,red);fill(11,11,w-22,h-22,gold);fill(15,15,w-30,h-30,red);
      record(118,133,79);
      font(459,90,60,'今日试听',cream,700,serif);font(461,165,39,'《听风庭》',cream,700,serif);font(461,221,22,'ON THE TURNTABLE   /   SIDE A',gold);
    });
    panel('hours',494,1780,748,253,(w,h)=>{
      fill(0,0,w,h,cream);fill(10,10,w-20,h-20,navy);fill(19,19,w-38,h-38,cream);
      font(373,93,98,'営 業 中',navy,700,serif);font(371,191,36,'O P E N    •    W E L C O M E',red,700,sans);
    });
    // Sleeves in the archive: poster with a still life of the bay.
    panel('poster',4,684,476,719,(w,h)=>{
      fill(0,0,w,h,cream);fill(13,13,w-26,h-26,navy);fill(21,21,w-42,h-42,cream);
      fill(40,40,w-80,484,'#90d6de');round(163,182,96,cream);
      for(let j=0;j<8;j++)swell(95,316+j*21,281,8,j%2?foam:blue);
      gull(g,290,151,37,navy);gull(g,326,113,27,jade);
      poly([[209,343],[227,166],[277,166],[302,343]],foam);fill(222,167,62,21,red);fill(234,123,38,45,navy);
      fill(240,130,26,23,gold);poly([[221,119],[252,94],[284,119]],red);fill(227,204,49,21,jade);
      poly([[70,355],[217,322],[348,345],[398,417],[178,386],[70,390]],jade);
      poly([[199,417],[278,417],[256,448],[217,448]],red);poly([[239,349],[269,410],[239,410]],cream);
      font(239,587,58,'灯 屿 の 夏',navy,700,serif);font(239,658,21,'T O M O S H I B I     /     A U G U S T',jade);
    });
    panel('books',4,1416,476,610,(w,h)=>{
      fill(0,0,w,h,navy);fill(12,12,w-24,h-24,cream);fill(19,19,w-38,h-38,navy);
      round(230,214,156,gold);round(230,214,143,jade);
      whale(g,227,212,249,cream,'#9fdbd8',navy);
      font(238,448,48,'海 洋 文 库',cream,700,serif);font(238,516,25,'O C E A N   L I B R A R Y',gold);
      for(let j=0;j<3;j++)swell(81,549+j*10,318,7,'#93b5c7');
    });
    return keys;
}
