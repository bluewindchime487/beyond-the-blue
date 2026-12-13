import {V,col,paint,tau} from './core.js';
import {palette as P} from './harbourWorkshop.js';
import {inset,refinedDoor,bronzeLamp} from './harbourInlay.js';
import {building,stepcase,mullion,potter,slope,color} from './harbourStreet.js';
const {cos,sin,PI}=Math;
// Hand-cut terraces. Each Y is the top of a plinth, not a sampled ground point.
const lanes=[
  ['汐见书房',60.0,7.874,-17,8.50,5.0,5.618,0,0,1],
  ['潮音舍',72.9,8.053,-18.4,9.10,5.4,3.691,1,1,-1],
  ['山茶屋',66.75,16.388,-37,9.83,6.5,5.766,2,0,0],
  ['海风巷 4 番',56.42,17.424,-36,6.64,4.4,3.687,4,1,1,true],
  ['鱼见庄',-55.72,8.524,-17.7,8.41,5.6,5.671,3,1,-1],
  ['松风',-67.69,9.041,-18.74,8.23,5.44,3.805,4,0,1],
  ['海鸟荘',-57.5,18.936,-36.98,9.91,5.96,5.8,5,0,0],
  ['山腰 7 番',-71.8,15.238,-38.45,7.448,5.0,3.845,0,1,1,true]
];

function basketLamp(A,x,Y,z){
  const b=A.mid.block,f=A.near.glaze;
  b.cob(x,Y+.162,z-.084,.089,.271,.069,P.iron);
  b.rod(x,Y+.267,z-.128,x,Y+.267,z+.14,.019,P.iron,7);
  b.rod(x,Y+.262,z+.138,x,Y+.164,z+.138,.012,P.iron,7);
  const h=z+.135;
  A.mid.bulb.turn(x,Y,h,[[-.19,.089],[-.162,.126],[-.1,.164],[0,.192],[.105,.164],[.182,.101],[.189,.084]],0xffc069,15);
  for(const s of [-1,1])b.rod(x,Y+.213*s,h,x,Y+.167*s,h,.108,P.ash,14,.113);
  for(let i=-4;i<=4;i++){
    let t=i*.036;
    f.hoop(x,Y+t,h,.193-.058*Math.abs(i/4)**1.6,.0043,P.walnut,16,4);
  }
  b.rod(x,Y-.201,h,x,Y-.34,h,.011,P.brick,6,.023);
}
function gate(A,center,entry,home){
  const {w,H,id,mid:m,near:n,shell:s,beam:c,P0}=A;
  const b=m.wood,bay=entry*.5;
  const wash=paint(c,1.311);
  s.cob(center,1.182,-.394,w/3,2.364,.788,A.stucco);
  s.cob(center,1.303,.051,entry+.17,2.492,.144,paint(c,.677));
  refinedDoor(A,center,entry,home);
  A.panes.cob(center,1.419,.109,entry,1.758,.048,0x6d918d);
  for(let t of [-1,1]){
    s.cob(center+bay*t,1.31,.134,.119,2.598,.171,c);
    n.block.cob(center+bay*t,.196,.14,.151,.206,.205,P.iron);
    if(id%2===1&&!home){bronzeLamp(A,center+t*(bay+.224),1.942,.192);continue;}
    if(t<0||!home)basketLamp(A,center+t*(bay+.224),1.942,.192);
  }
  n.glass.cob(center,1.457,.139,entry-.096,1.721,.003,P.glass);
  for(let i=0;i<2;i++)b.cob(center,1.813+i*.117,.163,entry,.014,.031,wash);
  stepcase(A,A.ctx,P0,center,.213,entry+.556,.251,2.63);
  if(!home){
    b.board(center,2.417,.212,1.291,.535,.089,.018,P.walnut);
    m.ink.sign('house'+id,center,2.417,.259,1.228,.493);
    // An independent hanging enamel sign, printed on both faces.
    const x=(center<0?1:-1)*(w*.5-.371);
    b.cob(x,2.769,.577,.098,.101,1.048,P.walnut);
    b.beam(x,2.409,.113,x,2.738,.691,.076,.076,P.walnut);
    for(let t of [-1,1]){
      m.block.rod(x,2.73,.682+t*.307,x,2.551,.682+t*.307,.014,P.ink,7);
      m.ink.at(x+t*.052,2.355,.682,0,t*PI*.5,0,o=>o.sign('house'+id,0,0,0,.852,.347));
    }
    b.cob(x,2.355,.682,.094,.408,.921,c);
  }
  // Black ceramic postbox, copper lid and the red postal mark.
  const v=(center<=0?1:-1);
  const x=center+v*(Math.max(bay+.387,w/6-.025));
  n.block.board(x,1.326,.194,.295,.356,.143,.017,0xc74530);
  n.block.at(x,1.51,.214,.3,0,0,o=>o.board(0,0,0,.333,.049,.181,.007,0x923524));
  n.block.cob(x,1.426,.269,.233,.033,.012,P.ink);
  for(let i=0;i<2;i++)n.block.cob(x,1.28+.045*i,.272,.15,.017,.008,P.cream);
  n.block.cob(x,1.245,.272,.02,.085,.008,P.cream);
}

function balcony(A,x,Y,width){
  const {shell:s,mid:m,near:n,beam:c}=A;
  s.cob(x,Y,.549,width+.219,.126,1.142,paint(c,.73));
  s.cob(x,Y+.829,1.024,width+.086,.077,.102,c);
  m.wood.cob(x,Y+.179,1.022,width,.094,.078,c);
  for(let t of [-1,1]){
    const X=x+t*width*.5;
    m.wood.cob(X,Y+.411,1.018,.083,.881,.083,c);
    m.wood.cob(X,Y+.829,.585,.082,.071,.902,c);
    m.wood.beam(X,Y-.461,.121,X,Y-.087,.844,.083,.108,c);
    n.glaze.cob(X,Y+.852,1.019,.099,.084,.098,P.brass);
    for(let j=1;j<=5;j++)m.wood.cob(X,Y+.482,.113+j*.148,.041,.66,.047,c);
  }
  const k=Math.floor(width/.169);
  for(let j=1;j<k;j++)m.wood.cob(x+width*(j/k-.5),Y+.474,1.021,.046,.64,.046,c);
  for(let i=0;i<7;i++)n.wood.cob(x,Y+.071,.069+.15*i,width,.036,.144,0xa86a42);
}
function laundry(A,x,Y,width){
  const {mid:m,near:n}=A;
  const a=x-width*.5,b=x+width*.5,z=1.143;
  const line=t=>V(a+width*t,Y-.161*sin(PI*t),z+.037*sin(PI*t));
  for(let p of [a,b]){
    m.block.rod(p,Y-.318,.04,p,Y+.03,z,.021,P.iron,8);
    m.block.rod(p,Y+.029,z,p,Y+.096,z,.031,P.brass,8);
  }
  m.block.wire(Array.from({length:13},(_,j)=>line(j/12)),.008,P.cream);
  for(let i=0;i<4;i++){
    let from=.106+i*.216,to=from+.172;
    const height=[.855,.552,.716,1.05][i];
    const cotton=i===0||i===3;
    m.ink.patch(cotton?'towel':'cotton',9,8,(u,v)=>{
      let p=line(from+(to-from)*u);
      p.y-=(1.-v)*(height+.037*sin(i+u*4.));
      p.z+=.027*sin(u*13+i)+.055*(1.-v)*cos(u*7+i);
      return p;
    },{flutter:.196,shade:(u,v)=>.851+.106*sin(12*u+i),c:[0xfbf4e4,0xfeb59d,0xc0e3e2,0xe2ede8][i]});
    for(const t of [from+.022,to-.022]){
      let p=line(t);
      n.block.cob(p.x,p.y+.019,p.z+.019,.034,.088,.038,0xe0b27a);
    }
  }
}

function porch(A,center,width,planter,index){
  const {mid:m,near:n,P0,beam:c,rd}=A;
  const plank=m.wood;
  const reach=.782;
  const baseY=.258;
  for(let j=0;j<5;j++)plank.cob(center,baseY-.027,reach*(j+.5)/5,width,.054,reach/5-.004,color(c,rd,.3));
  plank.cob(center,.135,reach-.052,width,.168,.093,c);
  for(let t of [-1,1]){
    let x=center+t*(width*.5-.108),y=P0.foot(x,reach-.111);
    plank.cob(x,(baseY+y)*.5,reach-.095,.102,baseY-y+.159,.112,c);
  }
  P0.block(center-width/2,.13,center+width/2,reach+.056);
  if(planter){
    potter(A,center-.219,baseY,.494,.196,planter,rd);
    potter(A,center+.341,baseY,.471,.158,planter+2,rd);
  }else{
    // A painted wooden geta pair waits outside the sliding screens.
    for(let t of [-1,1]){
      const x=center+t*.078;
      n.wood.at(x,baseY,.492,0,t*.118,0,b=>{
        b.board(0,.047,0,.111,.029,.256,.008,P.bamboo);
        for(let s of [-1,1]){
          b.cob(0,.02,s*.073,.093,.04,.027,P.walnut);
          b.beam(0,.092,.072,.045*s,.073,-.031,.019,.018,P.brick);
        }
      });
    }
  }
  if(index%2===0){
    const b=m.wood;
    b.rod(center-width*.501,2.34,.314,center+width*.501,2.34,.314,.085,0xdab47c,10);
    for(let k=0;k<15;k++)b.cob(center,2.258-k*.029,.322,width,.022,.027,color(P.bamboo,rd,.246));
    for(let t of [-1,1])b.rod(center+t*.371*width,1.828,.336,center+t*.371*width,2.394,.336,.009,P.ash,5);
  }
}
function bay(A,x,w,id,storey){
  const bottom=storey?3.296:.84,windowH=storey?1.433:1.288,Y=bottom+windowH*.5;
  const c=A.beam,m=A.mid,n=A.near;
  if(!storey){
    const selection=[['books','desk'],['desk','pots'],['pots','books'],['pots','desk'],['desk','books'],['books','pots']];
    const kind=selection[A.id][x<0?0:x===0?(A.id%2?0:1):1];
    inset(A,x,w,id,kind);
    porch(A,x,w+.204,id%4===1?0:1+(id%4),id);
    return;
  }
  mullion(A,x,Y,0,0,w,windowH,.161,id%3!==1);
  if(storey||id%2===0){
    // Stitched curtains inside each pane. Folds turn in at the tie.
    for(const s of [-1,1]){
      m.ink.patch('cotton',8,7,(u,v)=>{
        let fit=1.-.438*sin(piClamp(v+.133)*PI);
        let side=u*w*.261*fit;
        return V(x+s*(w*.5-.061-side),bottom+.048+v*(windowH-.081),.079+.009*cos(20*u));
      },{c:[0xffdfb2,0xd5e0d4,0xfbdcc8][id%3],v0:.119,v1:.605,shade:(u,v)=>.65+.16*cos(20*u)+.23*v});
    }
    n.glass.cob(x,Y,.084,w-.042,windowH-.058,.002,P.glass);
  }

}
const piClamp=t=>Math.min(1,Math.max(0,t));

function frontage(A,side,home){
  const {H,w,id,rd,mid:m,shell:s,beam:c,near:n}=A;
  // Three bays with a door on the low side and an offset timber balcony.
  const count=3,bayW=w/count,entry=1.681,center=side*bayW;
  for(let t of [-1,1]){
    s.cob(t*bayW*.5,H*.5,.032,.137,H,.138,c);
    m.block.cob(t*(w*.5-.083),.224,.113,.201,.284,.146,P.ash);
  }
  gate(A,center,entry,home);
  for(let j=-1;j<=1;j++){
    let x=j*bayW;
    if(j!==side){
      const paneW=bayW*.701;
      bay(A,x,paneW,id+(j+1),false);
      for(let i=0;i<6;i++)m.wood.cob(x,.137+i*.113,.046,bayW-.088,.103,.061,color(c,rd,.362));
      for(let k of [-1,1])m.wood.cob(x+k*(paneW*.5+.158),1.501,.078,.097,1.367,.091,c);
    }
    if(H>4.6)bay(A,x,bayW*.711,id+j+2,true);
  }
  if(H>4.6){
    const balconyX=side===0?0:-side*bayW*.498;
    const balconyW=side===0?w-.59:2*bayW-.433;
    balcony(A,balconyX,2.866,balconyW);
    if(id%2===0)laundry(A,balconyX,4.894,balconyW-.259);
    else{
      for(let j=-1;j<=1;j++)potter(A,balconyX+j*.498,2.949,.685,.167,2+j,rd);
      for(let j=-1;j<=1;j++)m.wood.cob(j*bayW,5.056,.15,bayW-.32,.113,.321,c);
    }
    // A separate lean-to shelters the entrance, away from the balcony trusses.
    if(side!==0)slope(A,center,2.737,1.092,0,bayW-.207,.374,1.282,0x3d5563,rd);
  }else{
    const t=id%2===1?-.17:.16;
    slope(A,t,2.781,1.013,0,w-.485,.436,1.264,id%2===0?0x52576a:0x487370,rd);
    for(let k of [-1,1]){
      const x=k*(w/2-.447);
      m.wood.beam(x,2.067,.154,x,2.742,.856,.099,.11,c);
      m.wood.cob(x,2.473,.124,.127,.8,.133,c);
    }
  }
  if(home){
    const x=side*(w*.5+.653),z=-A.d*.54,Y=A.P0.foot(x,z);
    n.wood.at(x,Y,z,0,side*PI*.5,0,b=>{
      for(let k of [-1,1])b.beam(.181*k,-.152,0,.181*k,2.61,-.53,.052,.052,P.bamboo);
      for(let j=0;j<8;j++)b.cob(0,.163+j*.311,-.059-j*.06,.392,.059,.061,P.cedar);
    });
    A.P0.block(x-.17,z-.241,x+.169,z+.26);
  }
}
function antenna(A){
  const {w,d,top,id,mid:m}=A,t=m.block;
  const x=id%3===1?0:-1.37,z=id%3===1?-d*.334:-d*.5,y=top+1.447;
  t.rod(x,top-1,z,x,y+.326,z,.024,P.iron,7,.016);
  t.rod(x-.981,y,z,x+.831,y,z,.022,0x94a7a4,6);
  for(let j=0;j<8;j++){
    let X=x-.911+j*.229,L=.371-j*.024;
    t.rod(X,y,z+L,X,y,z-L,.014,0xa8baca,5);
  }
  for(let k of [-1,1])t.rod(x,top+.91,z,x+k*.544,top-.58,z+k*.653,.006,P.iron,5);
}
function hearth(A){
  const {w,d,H,mid:m,top}=A;
  const x=w*.249,z=-d*.688,y=top-.473;
  m.block.cob(x,H+.392,z,.471,1.85,.455,0xa3704c);
  for(let j=0;j<5;j++)m.block.cob(x,H+.145+j*.235,z,.49,.044,.479,0xe1ccac);
  m.block.cob(x,H+1.307,z,.547,.091,.577,P.walnut);
  m.block.rod(x,H+1.321,z,x,top+.587,z,.127,P.iron,10);
  m.block.rod(x,top+.464,z,x,top+.66,z,.231,P.iron,10,.028);
}
function railings(A,x,z,X,Z){
  const {mid:m,near:n,rd,P0}=A;
  const span=Math.hypot(X-x,Z-z),steps=Math.ceil(span/1.287),height=.827;
  let prev;
  for(let i=0;i<=steps;i++){
    const a=x+(X-x)*i/steps,b=z+(Z-z)*i/steps,y=P0.foot(a,b);
    m.block.cob(a,y+.113,b,.163,.329,.17,0xbbbab1);
    m.wood.cob(a,y+.48,b,.126,.929,.126,P.walnut);
    m.block.cob(a,y+.939,b,.145,.079,.141,0x4b5558);
    if(prev){
      const [p,q,r]=prev;
      for(let k of [height,.312])m.wood.beam(p,r+k,q,a,y+k,b,.087,.112,color(0x9f643d,rd));
      m.block.beam(p,r+.127,q,a,y+.127,b,.168,.266,0xaba69b);
      for(let j=1;j<=6;j++){
        const t=j/7;
        n.wood.cob(p+t*(a-p),r+t*(y-r)+.55,q+t*(b-q),.054,.461,.053,color(0x975834,rd));
      }
    }
    prev=[a,b,y];
  }
  P0.block(x-.094,z-.094,X+.094,Z+.094);
}
function cobbles(A,side){
  const {w,mid:m,rd,P0}=A;
  const x=side*w/3;
  for(let j=0;j<5;j++){
    const z=1.161+j*.568,l=x+(rd()-.5)*.088;
    const pts=(a,b)=>V(l+a,P0.foot(l+a,z+b)+.033,z+b);
    m.block.quad(pts(-.535,.231),pts(.575,.239),pts(.53,-.242),pts(-.558,-.263),color(0xb9b19d,rd,.166),.921,1,1,.847);
  }
}
export function village(shop,ctx){
  for(let [name,x,y,z,w,d,H,id,cross,side,home] of lanes){
    let A=building(shop,ctx,{name,x,y,z,w,d,H,id,cross:!!cross});
    frontage(A,side,home);
    if(id===0||id===3||id===5)antenna(A);else if(id===1||id===2)hearth(A);
    if(!home)cobbles(A,side);
    if((id===0||id===3||id===1)&&!home){
      const a=side>0?-w*.5-.31:w*.5+.29;
      railings(A,a,-d-.037,a,1.721);
      railings(A,Math.min(a,a*.377),1.721,Math.max(a,a*.377),1.721);
    }
    A.flush();
  }
}
