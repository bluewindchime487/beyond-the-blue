import * as T from 'three';
import {C} from './festivalCraft.js';
import {V,col,mix,paint,tau} from './core.js';
const {sin,cos,PI}=Math;
const cream=0xffefd3,dark=0x642f25,metal=0x435362;
export function tray(o,x,y,z,w,d,c=0x752822){
 const b=o.props.solid;
 b.board(x,y+.02,z,w,.037,d,.007,c);
 for(const s of [-1,1]){
   b.cob(x,y+.041,z+s*(d*.5-.01),w,.031,.017,c);
   b.cob(x+s*(w*.5-.01),y+.041,z,.017,.031,d,c);
   o.detail.glaze.cob(x,y+.052,z+s*d*.5,w,.006,.003,C.gold);
 }
}
export function tag(o,x,y,z,j=o.j){
 const b=o.props.solid;
 b.cob(x,y+.067,z,.249,.133,.01,dark);
 b.cob(x,y+.012,z-.035,.213,.023,.084,C.rail);
 o.props.print.sign('tag'+j,x,y+.067,z+.006,.24,.124);
 o.detail.glaze.rod(x-.083,y+.015,z+.009,x+.083,y+.015,z+.009,.004,C.brass,6);
}
export function wrapLabel(b,name,x,y,z,w,h,r,R=r){
 b.patch(name,10,1,(u,v)=>{
    const t=(u-.5)*w;
    return V(x+sin(t)*mix(r,R,v),y+h*v,z+cos(t)*mix(r,R,v));
 });
}
export function slatBox(o,x,y,z,w,h,d,tone=C.pine){
 const m=o.props.solid;
 m.cob(x,y+.019,z,w,.037,d,0x8a5941);
 for(const a of [-1,1]){
   for(const b of [-1,1]){
     m.cob(x+a*(w*.5-.035),y+h*.5,z+b*(d*.5-.036),.049,h,.047,C.cedar);
     for(let i=0;i<3;i++){
       const Y=y+(i+.5)*h/3;
       o.detail.glaze.rod(x+a*(w*.5-.047),Y,z+b*(d*.5+.002),x+a*(w*.5-.047),Y,z+b*(d*.5+.004),.007,metal,7);
     }
   }
   for(let i=0;i<3;i++){
     const Y=y+(i+.5)*h/3;
     m.cob(x+a*(w*.5-.011),Y,z,.02,h*.27,d-.041,tone);
     m.cob(x,Y,z+a*(d*.5-.012),w,h*.27,.024,tone);
   }
   m.cob(x+a*(w*.5-.014),y+h*.809,z,.039,h*.126,d*.4,dark);
 }
}
export function pot(o,x,y,z,count,c=0x326285){
 const b=o.props.solid;
 b.turn(x,y,z,[[0,.052],[.01,.057],[.118,.071],[.133,.069],[.135,.061],[.018,.054],[.018,0]],c,16);
 b.hoop(x,y+.113,z,.068,.006,cream,16,4);
 for(let i=0;i<count;i++){
   const a=i*2.39996,s=.018+.064*o.random(),h=.24+.07*o.random(),p=x+s*sin(a),q=z+s*cos(a);
   b.rod(x+.4*s*sin(a),y+.045,z+.4*s*cos(a),p,y+h,q,.0048,C.bamboo,5,.0063);
 }
}
function hangingGlass(o){
 const {mid,ticks,studio}=o;
 const chime=new T.Group(),strip=new T.Group();
 mid.add(chime);chime.add(strip);
 chime.position.set(0,2.578,.552);
 const bell=studio.batch(),wish=studio.batch();
 const a=bell.glaze,b=bell.solid;
 o.props.solid.rod(0,2.574,.338,0,2.574,.598,.014,C.brass,8);
 o.props.solid.hoop(0,2.584,.553,.026,.0052,C.rope,10,5);
 b.rod(0,0,0,0,-.625,0,.0034,C.red,6);
 a.turn(0,-.593,0,[[0,.027],[.014,.025],[.026,.009],[.039,.002]],C.brass,13);
 bell.glass.turn(0,-.754,0,[[0,.064],[.008,.078],[.021,.089],[.07,.102],[.10,.099],[.13,.084],[.153,.054],[.166,.02],[.166,0]],0xb5f2ff,24);
 a.hoop(0,-.751,0,.071,.0045,0x329cb1,25,5);
 a.hoop(0,-.749,0,.071,.0017,C.gold,25,4);
 // A painted little fish on the outer glass, with a trailing brush stroke.
 for(let j=0;j<2;j++){
   a.at(0,-.676,0,0,PI*j+.21,.0,m=>{
     m.ball(-.011,.005,.102,.024,.013,.004,0xf24537,12,7);
     m.ball(-.021,.009,.107,.003,.003,.002,0x102b38,8,5);
     m.tri(V(.006,.001,.102),V(.038,-.023,.096),V(.032,.013,.097),0xed3a26);
     m.tri(V(.006,.001,.102),V(.039,.006,.096),V(.028,.021,.097),0xe0502d);
     for(const [x,y,r] of [[-.049,.024,.004],[-.059,.034,.003],[-.044,.041,.006]]){
       m.ball(x,y,Math.sqrt(.0105-x*x-y*y),r,r,.0025,cream,7,4);
     }
   });
 }
 b.rod(0,-.571,0,0,-.817,0,.0028,C.ink,6);
 a.ball(0,-.753,0,.019,.021,.019,C.brass,10,7);
 strip.position.y=-.777;
 wish.solid.rod(0,0,0,0,-.08,0,.0017,C.red,5);
 wish.print.patch('flag3',4,9,(u,v)=>V((u-.5)*.089,-.334+.27*v,.017*sin(4*v)),{flutter:.058});
 wish.glaze.ball(0,-.074,.0,.0053,.005,.007,C.brass,8,5);
 studio.send(chime,bell,1,false,'風鈴 · ');studio.send(strip,wish,1,false,'短冊 · ');
 ticks.push(s=>{
    const t=s.time,a=Number.isFinite(s.chimeTime)?Math.max(0,s.chimeTime):120;
    const force=Math.exp(-.88*a);
    chime.rotation.x=-.058-.033*sin(1.49*t)-.078*force*sin(6*a);
    chime.rotation.z=.043*sin(t*1.48)+.017*sin(t*2.49)+.221*force*sin(7.2*a);
    chime.rotation.y=.27*sin(t*1.71)+.56*force*sin(5.1*a);
    strip.rotation.x=-.23-.099*cos(2.17*t)-.43*force*cos(7.2*a);
    strip.rotation.y=.51*sin(t*2.3)+.62*force*sin(a*10.3);
    strip.rotation.z=.22*sin(1.49*t-.4)+.51*force*sin(7.*a+.41);
 });
}
function icePress(o,x,z){
 const body=o.props.glaze,brass=o.detail.glaze,white=o.props.solid;
 const iron=0x177e81,brown=0x6f322a,trim=0xe8b059;
 const y=1;
 body.board(x,y+.04,z,.485,.075,.367,.016,iron);
 body.board(x,y+.083,z,.45,.024,.343,.009,0x83c8c0);
 brass.cob(x,y+.043,z+.184,.464,.011,.005,trim);
 for(const s of [-1,1]){
    const u=x+s*.171;
    body.turn(u,y+.082,z,[[0,.053],[.032,.049],[.052,.033],[.119,.027],[.431,.026],[.46,.039],[.51,.046],[.539,.044],[.549,.029],[.551,.001]],iron,12);
    for(const h of [.12,.184,.44,.54])brass.hoop(u,y+h,z,.033,.0077,trim,12,4);
    body.wire([V(u,y+.56,z),V(u,y+.71,z),V(x+.115*s,y+.755,z),V(x,y+.772,z)],.022,iron,8);
    for(const a of [-1,1])brass.ball(u,y+.101,z+a*.124,.013,.008,.013,trim,7,4);
 }
 body.turn(x,y,z,[[.32,.051],[.351,.133],[.389,.15],[.414,.153],[.421,.145],[.422,.002]],iron,21);
 brass.hoop(x,y+.393,z,.148,.008,trim,24,5);
 white.turn(x,y,z,[[.422,.113],[.438,.116],[.597,.112],[.602,.109],[.602,0]],0xc5efee,16);
 o.detail.glass.turn(x,y,z,[[.421,.126],[.626,.126],[.634,.119]],0x9ee8e9,22);
 body.turn(x,y,z,[[.608,.118],[.629,.136],[.637,.126],[.641,.044],[.668,.033],[.67,0]],0x8aaca6,20);
 body.rod(x,y+.632,z,x,y+.863,z,.018,0xbac6c3,10);
 body.rod(x-.102,y+.85,z,x+.104,y+.85,z,.012,brown,9);
 for(const s of [-1,1])body.ball(x+.109*s,y+.85,z,.022,.022,.023,iron,8,5);
 for(let i=0;i<11;i++)brass.hoop(x,y+.659+i*.0148,z,.021,.0034,metal,11,4);
 // Flywheel, its stepped hub, crank and spindle extend past the frame.
 body.rod(x+.187,y+.455,z,x+.296,y+.455,z,.027,metal,10);
 body.at(x+.284,y+.455,z,0,.356,-PI*.5,b=>{
   b.hoop(0,0,0,.196,.017,iron,29,6);
   b.turn(0,0,0,[[-.03,.042],[.021,.043],[.045,.024],[.052,.001]],trim,12);
   for(let j=0;j<6;j++){
     const a=tau*j/6;
     b.rod(0,0,0,.19*sin(a),0,.19*cos(a),.014,iron,6,.009);
   }
   b.rod(.131,0,.14,.131,.125,.14,.014,trim,10);
   b.turn(.131,.048,.14,[[0,.016],[.01,.022],[.071,.027],[.087,.026],[.093,.013],[.095,0]],brown,12);
 });
 body.cob(x,y+.718,z+.036,.269,.11,.039,iron);
 brass.cob(x,y+.718,z+.059,.236,.086,.012,trim);
 o.props.print.sign('tape0',x,y+.718,z+.066,.221,.069);
 body.turn(x,y,z,[[.096,.045],[.106,.048],[.163,.105],[.19,.121],[.197,.119],[.197,.11],[.125,.057],[.115,0]],cream,19);
 body.hoop(x,y+.185,z,.118,.005,0x449bb8,19,5);
 white.ball(x,y+.203,z,.108,.075,.101,0xc9f2ff,14,7);
}
function snowCup(o,x,y,z,flavour,i){
 const {props,detail,random}=o;
 const cup=props.solid;
 cup.turn(x,y,z,[[0,.058],[.012,.061],[.125,.112],[.139,.118],[.14,.113]],cream,18);
 props.glaze.hoop(x,y+.135,z,.115,.007,0x5eabc1,16,5);
 wrapLabel(props.print,'seal0',x,y+.025,z,1.25,.103,.07,.115);
 const tone=col(flavour),frost=col(0xe2faff);
 const rings=[[.135,.103],[.149,.113],[.17,.11],[.194,.099],[.223,.082],[.248,.061],[.257,.034],[.261,0]];
 const n=18,k=cup.p.length/3;
 for(let r=0;r<rings.length;r++)for(let j=0;j<n;j++){
    const a=tau*j/n,wobble=sin(4*a+i)+.58*cos(9*a),h=rings[r][0],rad=rings[r][1]*(1+.04*wobble);
    const lift=sin(r*.19);
    const c=frost.clone().lerp(tone,Math.min(1,Math.max(0,(h-.166)*12+.225*wobble+.23*random())));
    cup.add(V(x+rad*sin(a),y+h+.003*wobble,z+rad*cos(a)),V(sin(a)*(1.1-lift),lift,cos(a)*(1.1-lift)).normalize(),c,.91+random()*.16);
    if(!r)continue;
    const l=k+r*n+j,p=k+r*n+(j+1)%n;
    cup.i.push(l-n,p-n,l,l,p-n,p);
 }
 // Small crystalline shoulders follow the dome. More appear at arm's length.
 for(let j=0;j<76;j++){
    const a=tau*random(),q=random()*.94,r=.106*cos(q*1.49),R=.0025+.0056*random();
    const c=frost.clone().lerp(tone,Math.min(1,Math.max(.0,1.91*q-.53+.38*random())));
    const p=x+r*sin(a),Y=y+.153+.106*sin(q*1.49),Q=z+r*cos(a),spark=c.multiplyScalar(.87+.35*random());
    detail.solid.tri(V(p-R,Y,Q),V(p+R,Y,Q),V(p,Y+R,Q+R),spark);
    detail.solid.tri(V(p,Y+R,Q+R),V(p+R,Y,Q),V(p,Y,Q-R),spark);
    detail.solid.tri(V(p,Y+R,Q+R),V(p,Y,Q-R),V(p-R,Y,Q),spark);
 }
 const side=i%2?1:-1;
 const q=x+side*.112;
 props.solid.rod(x+side*.04,y+.176,z-.037,q,y+.338,z-.065,.006,cream,7);
 props.solid.ball(q,y+.336,z-.066,.012,.016,.007,cream,8,4);
 if(i%3===0){
   props.glaze.ball(x+.014,y+.262,z+.016,.031,.026,.032,0xc61e35,10,7);
   detail.solid.wire([V(x+.021,y+.28,z+.016),V(x+.017,y+.304,z+.016),V(x+.028,y+.325,z+.021)],.002,0x5d813c,4);
 }
}
function syrup(o,x,y,z,shade,small){
 const b=o.props.glaze;
 const r=small?.056:.069;
 b.turn(x,y,z,[[0,.92*r],[.012,r],[.211,r],[.256,r*.91],[.29,.023],[.331,.021],[.352,.024],[.353,0]],shade,12);
 o.detail.glass.turn(x,y,z,[[0,r],[.016,r+.004],[.241,r+.003],[.272,r*.745],[.294,.026],[.331,.024]],0xbcdede,14);
 b.turn(x,y,z,[[.324,.026],[.329,.028],[.362,.026],[.364,.005]],cream,9);
 o.detail.glaze.hoop(x,y+.34,z,.027,.0035,shade,12,4);
 o.props.solid.rod(x,y+.354,z,x,y+.397,z,.008,0xc4cfbe,7);
 o.props.solid.rod(x,y+.391,z,x+.03,y+.384,z+.067,.009,cream,7);
 const flavour=[0xf83457,0x36d3db,0xffcb47,0x69c256,0xe44496].indexOf(shade);
 wrapLabel(o.props.print,'syrup'+flavour,x,y+.05,z,1.62,.127,r+.005);
}
export function ice(o){
 hangingGlass(o);icePress(o,-1.3,-.251);
 tray(o,.071,1,.012,1.72,.358);
 const sweet=[0xf83457,0x36d3db,0xffcb47,0x69c256,0xe44496];
 for(let j=0;j<5;j++)snowCup(o,-.579+j*.329,1.043,.009,sweet[j],j);
 o.props.solid.board(.447,1.065,-.435,2.342,.125,.394,.014,dark);
 for(let j=0;j<7;j++)syrup(o,-.568+.227*j,1.13,-.409,sweet[(j+1)%5],false);
 for(let j=0;j<7;j++)syrup(o,-.925+.284*j,.953,-1.932,sweet[j%5],true);
 for(const x of [1.22,1.446]){
   const q=o.props.solid;
   q.turn(x,1.13,-.453,[[0,.056],[.106,.093],[.318,.094],[.321,.086],[.216,.053],[.209,0]],cream,16);
   for(let i=0;i<9;i++)q.hoop(x,1.238+i*.026,-.453,.094,.006,i%2?cream:0x549bb4,14,4);
 }
 for(const s of [-1,1]){
   o.props.solid.cob(.507*s,1.657,-2.049,.363,1.022,.037,C.pine);
   o.props.print.sign('flag0',.507*s,1.657,-2.023,.332,.986);
 }
 tag(o,1.196,1,.096);pot(o,1.662,1,-.006,13);
}


function leaf(o,x,y,z,a,size=.082){
 const p=V(x,y,z),u=V(cos(a),.35,sin(a)),v=V(-sin(a),.65,cos(a));
 const middle=p.clone().addScaledVector(u,.47*size).add(V(0,.022,0)),end=p.clone().addScaledVector(u,size);
 const l=middle.clone().addScaledVector(v,.26*size),r=middle.clone().addScaledVector(v,-.26*size);
 for(const q of [l,r]){
    o.props.solid.quad(p,q,end,middle,0x669542,.61,.85,1,.74);
    o.props.solid.quad(middle,end,q,p,0x48805a,.75,1,.94,.82);
 }
 o.detail.solid.wire([p,middle,end],.0013,0x8dac49,4);
}
function apple(o,x,y,z,r,c,stick=true,decor=false){
 const {random,props,detail}=o;
 const b=stick?props.glaze:props.solid;
 const n=stick?16:9,m=stick?10:6,k=b.p.length/3;
 const shift=tau*random();
 const deep=col(c),gold=col(0xff9b39);
 for(let i=0;i<=m;i++){
   const t=i/m,h=t*PI,w=sin(h);
   for(let j=0;j<n;j++){
     const a=tau*j/n,fold=cos(a*5+shift);
     const radius=r*w*(.91+.25*t+.035*fold);
     const u=sin(a)*radius,v=cos(a)*radius;
     const p=-cos(h)*r*(.962+.041*fold-.22*Math.pow(1-w,4));
     const tint=deep.clone().lerp(gold,stick?.02+.14*fold*fold*t:.051+.245*t+.047*fold);
     b.add(V(x+u,y+p,z+v),V(sin(a)*w,-cos(h),cos(a)*w).normalize(),tint,.62+.49*t);
     if(!i)continue;
     const A=k+i*n+j,B=k+i*n+(j+1)%n;
     if(i>1)b.i.push(A-n,B-n,A);
     if(i<m)b.i.push(A,B-n,B);
   }
 }
 if(stick){
   b.rod(x,y-r*.53,z,x,y-.281,z,.0077,C.bamboo,7,.0082);
   detail.glaze.hoop(x,y-r*.847,z,.019,.006,0x971e23,10,4);
   const a=.46+random()*.36;
   detail.solid.ball(x-.58*r,y+.44*r,z+.655*r,.081*r,.108*r,.077*r,paint(0xffedcc,1.6),9,5);
   detail.solid.ball(x-.4*r,y+.66*r,z+.597*r,.052*r,.05*r,.055*r,cream,7,4);
   if(decor){
      for(let i=0;i<23;i++){
         const q=random()*tau,u=.18+random()*.64,w=Math.sqrt(1-u*u)*r*(1.06+.026*cos(q*5+shift));
         const p=x+w*sin(q),d=z+w*cos(q),h=y-.96*u*r;
         const f=[0xfdd673,0xfe97b6,0x48caae,0xffeed2][i%4];
         detail.solid.rod(p,h,d,p+.011*sin(i),h+.006*cos(i),d+.002,.0028,f,4);
      }
   }
 }else{
   props.solid.rod(x,y+r*.55,z,x-.014,y+r*1.125,z,.0038,dark,5);
   if(random()>.39)leaf(o,x-.012,y+r,z,shift,r*1.12);
 }
}
export function candied(o){
 const b=o.props.solid;
 const red=[0xc1071e,0xa90d2d,0xe61b17,0xc31435,0xe52c1b];
 const tones=[0x752523,0x6c382d,0x243950];
 for(let row=0;row<3;row++){
   const x=.368,z=.064-row*.283,y=1.075+.121*row;
   b.board(x,1+(y-1)*.5,z,2.225,y-1,.282,.008,tones[row]);
   b.board(x,y,z,2.241,.024,.28,.005,0xe8a966);
   b.cob(x,y-.025,z+.14,2.24,.013,.006,C.gold);
   for(let j=0;j<9;j++){
      const X=x+(j-4)*.236+(row%2?.037:-.02);
      const h=y+.219+.008*o.random();
      b.rod(X,y+.012,z,X,y+.022,z,.023,dark,9);
      apple(o,X,h,z,.073+o.random()*.017,red[(j+row*3)%5],true,row===2&&j%2===1);
   }
 }
 for(const [x,z,y,w,d] of [[-1.178,-.37,1,.823,.468],[-.54,-1.923,.954,.849,.385],[.53,-1.923,.954,.891,.385]]){
   slatBox(o,x,y,z,w,.25,d);
   for(let j=0;j<9;j++){
     const a=x+(j%3-1)*.212,k=z+((j/3|0)-1)*.113;
     apple(o,a+(j>=3&&j<6?.071:0),y+.213+(j>=3&&j<6?.078:0),k,.084,red[j%5],false);
   }
   o.props.print.sign('tape1',x,y+.127,z+d*.5+.002,.39,.093);
 }
 tray(o,-1.167,1,.056,.914,.286);
 for(let j=0;j<3;j++){
   const x=-1.411+j*.238;
   apple(o,x,1.119,.074,.077,red[j],false);
   b.rod(x,1.133,.074,x-.065,1.337,.104,.0049,C.bamboo,6);
 }
 tag(o,1.707,1,.114);
 pot(o,1.712,1,-.18,19,0x973223);
 // Red silk knots and looped packing strings on the paper carrier bags.
 for(let k=0;k<5;k++){
   const x=-.879+k*.438;
   const y=1.481,z=-2.048;
   b.rod(x,y+.44,z,x,2.201,z,.005,C.rope,5);
   b.cob(x,y+.193,z,.32,.381,.117,cream);
   o.props.print.sign('label1',x,y+.192,z+.059,.284,.342);
   for(const s of [-1,1]){
     const loop=Array.from({length:9},(_,j)=>V(x-.076*cos(j*PI/8),y+.366+.073*sin(j*PI/8),z+.048*s));
     b.wire(loop,.006,0xa32d3d,5);
     o.detail.solid.ball(x+s*.077,y+.369,z+.058,.012,.012,.01,C.brass,7,5);
   }
 }
}
function ramune(o,x,y,z,liquid,cap,full=true){
 const b=o.props.glaze;
 const pal=col(liquid).lerp(col(0x5eebf1),.157);
 const bottle=[[0,.037],[.007,.047],[.031,.048],[.142,.048],[.158,.043],[.167,.034],[.178,.038],
    [.189,.046],[.212,.044],[.234,.033],[.261,.021],[.286,.02],[.289,.024],[.301,.023]];
 b.turn(x,y,z,bottle,pal,full?14:9);
 b.turn(x,y,z,[[.284,.024],[.291,.029],[.309,.029],[.318,.027],[.318,.008],[.314,.001]],cap,full?13:9);
 if(full){
   const g=o.detail.glass,h=o.detail.glaze;
   g.turn(x,y,z,bottle.map(([t,r])=>[t,r+.004]),0xbaf1e6,14);
   h.hoop(x,y+.016,z,.049,.0037,0x52acb5,14,4);
   h.hoop(x,y+.145,z,.048,.0037,0x80ccce,14,4);
   h.hoop(x,y+.291,z,.03,.0026,0xf5fcda,12,4);
   for(let j=0;j<8;j++){
      const a=tau*j/8;
      h.rod(x+.029*sin(a),y+.294,z+.029*cos(a),x+.029*sin(a),y+.309,z+.029*cos(a),.0018,cap,4);
   }
   h.ball(x,y+.198,z+.038,.017,.017,.012,0x08789d,9,6);
   o.detail.solid.ball(x-.006,y+.203,z+.048,.005,.005,.003,0xd9fcf3,7,4);
   for(let k=0;k<7;k++){
     const a=sin(k*2.48),Y= k*.016,r=.0018+.0023*o.random();
     o.detail.solid.ball(x+.021*a,y+.046+Y,z+.044,r,r,r,0xb7ffea,5,3);
   }
 }
 wrapLabel(o.props.print,'label4',x,y+.04,z,1.952,.093,.0533);
}
export function soda(o){
 const {random}=o;
 const blue=[0x269cb8,0x51c5ba,0x47adc4,0x39b0c3,0x36ae9b],caps=[0xffcb53,0x76e0e0,0x207bc1,0x4dc59b];
 for(const [x,z,k] of [[-.897,-.303,0],[.693,-.358,1]]){
    slatBox(o,x,1,z,1.12,.237,.57,k?0x4f9891:0xc68948);
    o.props.print.sign('tape4',x,1.127,z+.289,.612,.142);
    o.props.solid.cob(x,1.191,z,1.044,.052,.512,0xaddef0);
    for(let i=0;i<48;i++){
       const p=x+(random()-.5)*.921,q=z+(random()-.5)*.42;
       o.detail.glass.at(p,1.249+random()*.017,q,.68*random(),random()*PI,.37*random(),b=>b.cob(0,0,0,.088,.082,.078,0xa0e4e8));
    }
    for(let j=0;j<12;j++){
       const X=x+((j%6)-2.5)*.161,Z=z+(j<6?-.127:.084);
       ramune(o,X,1.163+random()*.042,Z,blue[(j+k)%5],caps[(j+k*2)%4],j>=6);
    }
 }
 for(let i=0;i<4;i++){
   slatBox(o,(i-1.5)*.55,.953,-1.946,.51,.176,.293,0xc39d65);
   for(let j=0;j<3;j++)ramune(o,(i-1.5)*.55+(j-1)*.129,1.036,-1.954,blue[(j+i)%5],caps[(i+j)%4],false);
 }
 tray(o,-.111,1,.104,.857,.224,0x336a70);
 for(let j=0;j<5;j++)ramune(o,-.111+(j-2)*.145,1.046,.116,blue[j],caps[j%4],true);
 tag(o,.635,1,.136);
 const b=o.props.solid;
 for(const s of [-1,1]){
    const x=s*1.346;
    const disks=17;
    b.turn(x,1.023,.132,[[0,.069],[.026,.071],[.206,.079],[.209,.072],[.069,.065],[.067,0]],cream,disks);
    for(let j=0;j<9;j++){
      b.hoop(x,1.075+j*.021,.132,.076,.005,j%2?0x5e9cbe:cream,13,4);
    }
 }
 for(let i=0;i<3;i++){
    const x=(i-1)*.518;
    b.cob(x,1.801,-2.029,.32,.967,.016,C.cedar);
    o.props.print.sign(i===1?'menu4':'flag4',x,1.801,-2.019,.308,.942);
 }
}
function cake(o,x,y,z,j,done=true){
 const c=[0xd6862e,0xdd8733,0xbe6328,0xcb7525][j%4];
 const b=o.props.glaze,d=o.detail.solid;
 b.ball(x,y,z,.054,.049,.054,c,10,7);
 if(done){
   b.ball(x,y+.024,z,.047,.031,.048,0x8f361f,11,5);
   const cream=[];
   for(let k=0;k<16;k++){
      const a=(k/15-.5)*.079,h=sin(k*1.19+j*.48)*.027;
      cream.push(V(x+a,y+.035+.024*Math.sqrt(Math.max(.01,1.-(a*a+h*h)/.00256)),z+h));
   }
   d.wire(cream,.0038,0xffdf97,4);
   for(let k=0;k<11;k++){
      const a=k*2.4,r=.007+.027*o.random(),u=x+r*sin(a),v=z+r*cos(a),h=y+.047+.011*cos(r*33.);
      d.tri(V(u-.006,h,v),V(u+.004,h+.003,v+.007),V(u+.003,h,v-.004),k%3?0x568235:0xffb96f);
   }
 }
}
export function snack(o){
 const b=o.props.solid,m=o.props.glaze;
 const x=-.74,z=-.286;
 b.board(x,1.088,z,1.202,.174,.743,.019,metal);
 b.board(x,1.192,z,1.244,.053,.763,.012,0x23212a);
 for(let i=0;i<3;i++){
    const X=x+(i-1)*.391;
    m.rod(X,1.088,.076,X,1.088,.121,.049,C.ink,10,.038);
    b.cob(X,1.09,.121,.018,.057,.014,C.rail);
    m.ball(X+.112,1.101,.091,.009,.009,.005,0xf04725,7,4);
 }
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const X=x+(i-3.5)*.145,Z=z+(j-2)*.139;
    m.hoop(X,1.22,Z,.055,.005,0x434349,12,4);
    if(i+j!==1)cake(o,X,1.222,Z,i*3+j,j===4);
 }
 for(let j=0;j<4;j++){
   const X=.49+(j%2)*.631,Z=j>1?.034:-.381;
   tray(o,X,1,Z,.552,.351,0x982b28);
   // Folded paper boat with pinched corners, wide enough for six bites.
   b.board(X,1.061,Z,.401,.039,.237,.005,cream);
   for(const side of [-1,1]){
     b.at(X,1.089,Z+side*.12,side*.37,0,0,v=>v.cob(0,0,0,.403,.054,.009,cream));
     b.at(X+side*.205,1.089,Z,0,0,-side*.41,v=>v.cob(0,0,0,.009,.057,.244,cream));
   }
   for(let k=0;k<6;k++){
     const u=X+(k%3-1)*.115,v=Z+(k<3?-.057:.057);
     cake(o,u,1.122,v,k+j);
   }
   b.rod(X-.123,1.126,Z-.057,X-.193,1.355,Z-.093,.0039,C.bamboo,5,.007);
 }
 pot(o,-1.676,1,-.287,23,C.red);
 tag(o,1.561,1,.083);
 for(const X of [-.998,-.65,-.311,0,.311,.65,.998]){
    const color=X>0?0xecd08b:0xb03527;
    m.turn(X,.958,-1.907,[[0,.076],[.014,.088],[.249,.086],[.304,.066],[.318,.026],[.38,.011],[.38,0]],color,11);
    wrapLabel(o.props.print,'seal5',X,1.021,-1.907,1.38,.113,.09);
 }
 for(let i=-1;i<=1;i++){
    const X=.672*i;
    o.props.print.sign(i===0?'flag5':'menu5',X,1.825,-2.031,.298,.856);
    b.rod(X,2.194,-2.046,X,2.296,-2.046,.008,C.ink,6);
 }
 steam(o,x,z);
}
function steam(o,x,z){
 const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1,1,6);
 g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);
 const drifts=[];
 for(let j=0;j<18;j++)drifts.push(x+o.random()-.5,z+(o.random()-.5)*.56,o.random(),.69+o.random()*.21);
 g.setAttribute('steam',new T.InstancedBufferAttribute(new Float32Array(drifts),4));g.instanceCount=18;
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:o.studio.clock},
  vertexShader:`
   attribute vec4 steam;
   uniform float time;
   varying vec3 veils;
   void main(){
     float u=fract(steam.z+time*.358*steam.w);
     vec3 p=vec3(steam.x,1.249+u*.593,steam.y);
     p.x+=.177*u*u+.039*sin(6.*u+steam.z*29.);
     vec4 q=modelViewMatrix*vec4(p,1.);
     q.xy+=position.xy*vec2(.092+u*.21,.182+u*.296);
     q.x+=.023*sin(time*1.86+uv.y*4.+steam.z*17.);
     gl_Position=projectionMatrix*q;
     veils=vec3(2.*uv-1.,u);
   }`,
  fragmentShader:`
   varying vec3 veils;
   void main(){
     float t=veils.z;
     float a=exp(-4.*dot(veils.xy,veils.xy))*sin(t*3.14159)*(1.-t);
     gl_FragColor=vec4(.98,.91,.83,.187*a);
   }`
 });
 const mesh=new T.Mesh(g,m);mesh.name='湯気';mesh.layers.set(1);
 g.boundingSphere=new T.Sphere(V(x,1.5,z),1.21);o.mid.add(mesh);
}
