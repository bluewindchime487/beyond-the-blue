import * as T from 'three';
import {V, paint, tau, mix, sat} from './core.js';
import {meshData} from './craft.js';
import {harbourStereo} from './harbourStereo.js';
import {palette as P} from './harbourWorkshop.js';
import {building,stepcase,mullion,potter,transform,slope,color} from './harbourStreet.js';
const pi=Math.PI,cos=Math.cos,sin=Math.sin;

function object(site,parent,data,key,mat,x,y,z,yaw=0,scale=1,range=21){
  const part=site.mesh(parent,data[key],mat,range);
  part.position.set(x,y,z);part.rotation.y=yaw;part.scale.setScalar(scale);return part;
}
function gramophone(shop,A,y){
  const data=meshData(harbourStereo);
  const record=new T.Group(),platter=new T.Group(),bearing=new T.Group(),site=A.site;
  record.name='海风唱片 · SB-17';site.root.add(record);
  record.position.set(0,y,.77);record.scale.setScalar(1.095);record.add(platter,bearing);
  const pivot=V(.178,.221,-.115);
  const turn=object(site,platter,data,'vinyl','vinyl',0,0,0),needle=object(site,bearing,data,'arm','metal',0,0,0);
  needle.name='SB-17 arm';bearing.name='SB-17 bearing';platter.name='SB-17 platter';
  needle.position.copy(pivot).negate();bearing.position.copy(pivot);
  const radio=object(site,record,data,'radio','glaze',0,0,0),led=object(site,record,data,'led','bulb',0,0,0);
  const logo=shop.batch('ink'),disc=shop.batch('ink');
  const theta=.181;
  logo.ink.at(.058,.151+.227*cos(theta)+.049*sin(theta),-.215-.227*sin(theta)+.049*cos(theta),-theta,0,0,
    b=>b.sign('lid',0,0,0,.427,.272));
  disc.ink.at(0,.18073,0,-pi*.5,0,0,b=>b.sign('label',0,0,0,.104,.104));
  site.send(logo,21,0,false,record);site.send(disc,21,0,false,platter);
  let speed=0,lift=0,last=-1;
  return s=>{
    const dt=last<0?0:Math.max(0,Math.min(.145,s.time-last));last=s.time;
    const on=s.recordOn?1:0;
    speed+=(on-speed)*(1.-Math.exp(-dt*(on?6.4:2.15)));
    const delta=sat(dt*1.82);
    lift=Math.max(lift-delta,Math.min(lift+delta,on));
    platter.rotation.y-=dt*(tau*33.333/60)*speed;
    bearing.rotation.y=.444*(1.-lift*lift*(3.-2.*lift));
    bearing.rotation.x=-(.048*(1.-lift)+.101*Math.sin(lift*pi));
    led.material=on?shop.materials.bulb:shop.materials.glaze;
  };
}

function pendant(A,x,y,z,shade){
  const b=A.mid.block,l=A.near.bulb;
  b.rod(x,y,z,x,A.H-.193,z,.009,P.ink,5);
  b.turn(x,y,z,[[-.079,.183],[-.06,.192],[-.022,.122],[.003,.067],[.036,.039],[.091,.033],[.111,.01]],shade,16);
  b.hoop(x,y-.072,z,.184,.009,P.brass);
  l.ball(x,y-.103,z,.082,.103,.082,0xffdc91,16);
}

function sleeve(A,x,y,z,i,side=.311){
  const angle=-.247;
  A.near.wood.at(x,y,z,angle,0,0,b=>b.cob(0,0,0,side+.007,side+.008,.021,P.cream));
  A.near.ink.at(x,y,z,angle,0,0,b=>b.sign('album'+i,0,0,.011,side,side));
}
function stillLife(A,x,y,z,n=5){
  const b=A.near.glaze,rd=A.rd;
  for(let i=0;i<n;i++){
    let u=x+(i-(n-1)*.5)*.121,c=[0x247287,0xc69052,0x538963,0xefcb68,0x8fa482,0x964f45][Math.floor(6*rd())],h=.178+rd()*.057;
    b.turn(u,y,z,[[0,.039],[.007,.042],[h,.042],[h+.021,.036],[h+.047,.018],[h+.114,.018],[h+.118,.02],[h+.139,.02],[h+.142,.01]],c,12);
    b.turn(u,y,z,[[.047,.043],[h-.019,.043]],i%2===0?0xffedd3:0xfae7b9,12);
    b.turn(u,y,z,[[.089,.0438],[.104,.0438]],i%2===0?P.brick:P.jade,12);
    b.turn(u,y,z,[[h+.129,.022],[h+.147,.022],[h+.15,0]],P.brass,12);
  }
}
function bookcase(A,x,y,z,w,h,n){
  const b=A.near.wood,f=A.near.block,rd=A.rd;
  for(const s of [-1,1])b.board(x+s*w/2,y+h*.5,z,.052,h+.071,.286,.007,P.walnut);
  for(let j=0;j<=n;j++){
    const Y=y+j*h/n;
    b.board(x,Y,z,w+.144,.036,.35,.007,0x9d6544);
    if(j===n)break;
    const main=[0xecc6a5,0xcd5540,0xe8ce8f,0x397687,0x2c4a6d,0xf5eed0,0xae5942,0x6c9288,0xc8a37f];
    let u=-w/2+.031;
    while(u<w/2-.08){
      let size=.029+.052*rd(),H=h/n*(.57+.301*rd()),v=x+u+size*.5;
      let c=main[Math.floor(rd()*main.length)],bg=c===0x2c4a6d||c===0x397687?P.cream:P.walnut;
      f.cob(v,Y+.016+H*.5,z+.003,size-.002,H,.214,c);
      for(let k=0;k<2;k++)f.cob(v,Y+.049+k*H*.687,z+.112,size-.005,.007,.003,bg);
      u+=size;
    }
  }
}
function baffle(A,x,y,z){
  const b=A.near.wood,f=A.near.block;
  b.board(x,y+.202,z,.233,.404,.245,.018,0x965533);
  f.board(x,y+.202,z+.122,.204,.355,.015,.006,0x2e2b2d);
  for(const [Y,r]of [[.141,.082],[.285,.047]]){
    f.rod(x,y+Y,z+.13,x,y+Y,z+.14,r,P.brass,28);
    f.rod(x,y+Y,z+.14,x,y+Y,z+.143,r*.873,P.ink,28);
    f.rod(x,y+Y,z+.143,x,y+Y,z+.147,r*.551,0x3d4857,18);
    f.ball(x,y+Y,z+.142,r*.302,r*.302,r*.225,0x171a2a);
  }
  for(let s of [-1,1]){
    b.cob(x+.104*s,y+.202,z+.137,.015,.379,.049,0x965533);
    b.cob(x,y+.202+.183*s,z+.137,.219,.017,.049,0x965533);
  }
  for(let i=0;i<19;i++)f.cob(x+(i-9)*.01034,y+.202,z+.158,.0021,.36,.002,0x9d7c5a);
}
function walls(A,isCoffee){
  const {w,H,shell:b,mid,near,rd,beam:c,P0}=A;
  const frame=mid.wood,metal=mid.block;
  const doorX=-w*.25-1.1;
  const entrance=1.579;
  const Y=.382;
  // Retracted glazed doors reveal the deep counter; the opposite bay stays shut.
  const z=.146;
  for(let j=0;j<2;j++){
    const x=(j===0?1:-1)*doorX;
    b.cob(x,1.421,.033,entrance+.236,2.587,.082,c);
    A.panes.cob(x,1.674,.091,entrance-.107,1.719,.052,0x48787f);
    for(let k=0;k<=2;k++)frame.cob(x+(k-1)*entrance*.5,1.43,z,.088,2.534,.098,paint(c,1.146));
    for(let k=0;k<4;k++)frame.cob(x,[.328,.802,2.217,2.516][k],z,entrance,.113,.126,c);
    for(let k=1;k<10;k++){
      frame.cob(x+entrance*(k/10-.5),1.624,.127,.027,1.772,.05,j?c:0x754131);
      frame.cob(x+entrance*(k/10-.5),.548,.118,.138,.384,.041,color(c,rd,.32));
    }
    for(let k=1;k<4;k++)frame.cob(x,.859+k*.314,.123,entrance,.033,.062,c);
    near.glass.cob(x,1.669,.151,entrance-.078,1.598,.003,0xabcddd);
    if(j===0){
      stepcase(A,A.ctx,P0,x,.2,1.978,Y,1.041);
      for(let t of [-1,1]){
        near.glaze.rod(x+.164*t,1.02,.246,x+.164*t,1.305,.246,.018,P.brass,9);
        for(let L of [1.027,1.301])near.glaze.rod(x+.164*t,L,.16,x+.164*t,L,.24,.017,P.brass,9);
      }
      mid.block.cob(x,1.647,.237,.798,.281,.033,P.ink);
      mid.ink.sign('hours',x,1.647,.255,.761,.254);
      for(let t of [-1,1])mid.block.rod(x+t*.339,1.775,.235,x,2.048,.198,.004,P.brass,5);
    }else{
      mid.wood.cob(x,1.483,.225,.823,1.16,.086,P.walnut);
      mid.ink.sign(isCoffee?'poster':'books',x,1.483,.271,.743,1.071);
      frame.board(x,.492,.489,1.926,.078,.656,.014,P.cedar);
      for(let t of [-1,1])for(let u of [-1,1])frame.cob(x+.767*t,.227,.49+.219*u,.086,.564,.093,P.walnut);
      P0.block(x-.99,.19,x+.99,.841);
      potter(A,x+.531,.531,.493,.182,isCoffee?1:0,rd);
      if(!isCoffee)object(A.site,A.site.root,meshData(harbourStereo),'hat','leaf',x-.245,.538,.536,-.6,1.31);
    }
  }
  P0.block(-w*.5-.123,-.17,w*.5+.123,.465);
  for(let t of [-1,1]){
    const x=t*2.21;
    frame.cob(x,H*.5,.108,.183,H,.238,c);
    metal.cob(x,.21,.121,.222,.315,.26,P.ink);
    frame.beam(x,2.487,.12,x,3.115,.92,.113,.121,0x844d32);
    frame.beam(x,2.606,.13,x+.461*t,3.102,.13,.121,.113,c);
    near.glaze.rod(x,2.526,.212,x,2.526,.257,.032,P.brass,8);
    pendant(A,x*.911,2.177,.538,isCoffee?0x476f79:0xd5492c);
  }
  // Long fascia and a split hand-printed shop curtain.
  frame.cob(0,2.832,.149,w+.085,.204,.177,0x683f2e);
  frame.board(0,2.943,.357,3.458,.812,.151,.026,P.walnut);
  mid.ink.sign('shop'+isCoffee,0,2.943,.437,3.307,.726);
  for(const s of [-1,1])for(const d of [-1,1])near.glaze.rod(1.644*s,2.947+d*.335,.422,1.644*s,2.947+d*.335,.449,.017,P.brass,7);
  metal.rod(-2.275,2.486,.423,2.275,2.486,.423,.026,P.bamboo,10);
  for(let i=0;i<5;i++){
    const x=(i-2)*(isCoffee?.674:.711);
    const cloth=(u,v)=>V(x+(u-.5)*.709+.017*(1.-v)*sin(5*i),2.467-(1-v)*(.504+.039*cos(i*4+.8*u))+.018*sin(4*pi*u)*(1-v),.425+.031*sin(4*pi*u+i*.8)+.048*(1-v));
    mid.ink.patch('cloth'+isCoffee,15,7,cloth,{u0:i*.2+.0015,u1:(i+1)*.2-.0015,flutter:.121,shade:(u,v)=>.884+.132*cos(4*pi*u+i*.8)});
    for(let k=0;k<3;k++)frame.cob(x+.302*(k-1),2.46,.431,.066,.099,.013,isCoffee?P.ink:P.cream);
  }
  // Timber soffit and a pair of rolled reed blinds.
  for(const s of [-1,1]){
    const x=s*(w*.25+1.104);
    frame.rod(x-.91,2.525,.559,x+.91,2.525,.559,.111,0xc78d48,14);
    for(let i=0;i<9;i++)near.wood.cob(x,2.409-i*.028,.554,1.746,.024,.021,color(0xf9c87d,rd,.47));
    for(let k of [-1,1]){
      near.block.rod(x+k*.55,2.167,.579,x+k*.55,2.532,.579,.009,P.walnut,6);
      near.block.at(x+k*.55,2.526,.553,0,0,pi*.5,b=>b.hoop(0,0,0,.115,.016,P.walnut));
    }
  }
}
function indoors(A,coffee,top){
  const {near:n,mid:m,rd,P0}=A;
  // Siberian elm counter with an exposed end-grain edge.
  m.wood.cob(0,(top-.067)*.5,.437,4.159,top-.067,.995,P.walnut);
  for(let j=0;j<26;j++){
    m.wood.cob((j-12.5)*.154,top*.48,.966,.151,top-.105,.062,color(coffee?0x1b5964:0x187277,rd,.248));
  }
  for(let i=0;i<2;i++)m.wood.board(0,.113+i*(top-.226),.997,4.247,.073,.068,.014,0xa15e3d);
  for(let j=0;j<4;j++){
    m.wood.board(0,top-.05,.085+j*.293,4.408,.1,.294,.01,color(0xbd7743,rd,.155));
  }
  m.wood.board(0,top-.046,1.107,4.491,.102,.146,.014,0xd38c53);
  P0.block(-2.226,.109,2.226,1.08);
  m.wood.cob(0,1.46,-1.56,4.36,2.11,.11,0x643d2e);
  for(let i=0;i<29;i++)n.wood.cob((i-14)*.147,1.612,-1.49,.142,1.68,.04,color(0x8e523c,rd,.393));
  m.wood.board(0,.964,-1.272,4.368,.083,.654,.007,P.bamboo);
  m.wood.cob(0,.697,-1.27,4.27,.487,.511,0x7c422b);
  // Chalkboard, low shelves and drinkware inside the hatch.
  m.wood.board(1.373,1.696,-1.341,1.154,.869,.137,.018,P.bamboo);
  m.ink.sign('board'+coffee,1.373,1.696,-1.268,1.031,.792);
  bookcase(A,-1.462,1.026,-1.241,1.137,1.114,3);
  m.wood.board(-.033,1.389,-1.305,1.435,.049,.41,.007,P.walnut);
  stillLife(A,-.06,1.004,-1.148,9);
  stillLife(A,1.444,1.009,-1.128,5);
  if(!coffee){
    for(let i=0;i<3;i++)sleeve(A,-.514+i*.484,1.658,-1.246,i+1,.436);
    sleeve(A,-.8,top+.211,.628,0,.42);
    n.wood.board(-.823,top+.019,.642,.492,.038,.23,.005,P.walnut);
    baffle(A,.644,top,.64);baffle(A,-.456,top,.481);
    m.wood.board(0,.5,1.021,1.053,.388,.047,.005,P.brass);
    m.ink.sign('listen',0,.5,1.046,1.022,.366);
  }else{
    stillLife(A,-.103,1.411,-1.173,7);
    for(let j=0;j<3;j++){
      let u=-.64+.466*j;
      n.glaze.turn(u,top,.648,[[.005,.087],[.026,.114],[.041,.127],[.222,.122],[.248,.114]],0xd88847,18);
      n.glaze.turn(u,top,.648,[[.231,.126],[.261,.124],[.262,0]],P.brass,18);
      n.glaze.turn(u,top,.648,[[.072,.125],[.189,.124]],j===0?P.cream:P.ink,18);
    }
    for(let j=0;j<4;j++){
      const Y=.043*j;
      n.glaze.turn(.772,top+Y,.725,[[0,.075],[.051,.09],[.054,.089],[.054,.01]],j%2?P.cream:0x277082,21);
    }
    object(A.site,A.site.root,meshData(harbourStereo),'hat','leaf',1.588,top+.015,.364,.76,1.189);
    n.glaze.turn(-.329,top,.314,[[0,.156],[.037,.158],[.049,.096],[.18,.084],[.217,.145],[.445,.141],[.455,.16],[.467,.092],[.489,.057]],0xa3b7be,18);
    n.glaze.turn(-.329,top,.314,[[.451,.147],[.47,.037],[.499,.025],[.519,.015]],P.ink,16);
    n.glaze.wire([V(-.436,top+.368,.314),V(-.567,top+.357,.314),V(-.612,top+.223,.314),V(-.565,top+.16,.314),V(-.41,top+.188,.314)],.022,P.walnut);
  }
  const data=meshData(harbourStereo);
  object(A.site,A.site.root,data,'cat','leaf',coffee?-1.478:1.454,top,.732,coffee?.32:-.319,1.38);
  object(A.site,A.site.root,data,'set','glaze',coffee?.133:-1.433,top,.767,-.441,1.379);
  if(!coffee){
    potter(A,1.946,top,.303,.139,1,rd);
    potter(A,-1.954,top,.394,.171,2,rd);
  }
  for(let i=0;i<2;i++)pendant(A,(i?1:-1)*1.203,2.221,-.638,0xdd9357);
}

function canopy(A){
  const {mid:m,near:n,P0}=A;
  const w=m.wood,b=m.block;
  // A striped roll-out shade. Thin painted ribs support scalloped canvas.
  const u0=1.414,width=2.791,count=11,start=.106,length=2.132;
  const fold=(u,v)=>V(u0+width*u,2.958-.595*v-.075*sin(pi*v)-.022*sin(pi*u*count)**2,
    start+length*v);
  for(let i=0;i<count;i++){
    let c=i%2===0?0x21647d:0xffebbc;
    for(let k=0;k<4;k++)for(let j=0;j<5;j++){
      let a=(i+j/5)/count,d=a+1/(5*count),v=k/4,q=v+.25;
      m.leaf.quad(fold(a,v),fold(a,q),fold(d,q),fold(d,v),c,.852,1,1,.852);
      if(k===3){
        const scallop=t=>{const p=fold(t,1);p.y-=.137+.075*sin(pi*(t*count-i));p.z+=.027;return p;};
        m.leaf.quad(scallop(a),scallop(d),fold(d,1),fold(a,1),c,.81,.81,1,1);
        n.glaze.pole(scallop(a),scallop(d),.006,.006,P.brass,5,false);
      }
    }
  }
  for(let u of [0,.5,1]){
    let x=u0+width*u;
    b.cob(x,2.59,.096,.077,.751,.118,P.iron);
    b.rod(x,2.91,start,x,2.309,start+length,.021,P.iron,8);
    b.rod(x,2.026,start,x,2.416,start+length*.743,.023,P.iron,8);
    n.glaze.ball(x,2.416,start+length*.742,.043,.041,.041,P.brass,8,5);
  }
  b.rod(u0-.056,2.29,start+length,u0+width+.053,2.29,start+length,.033,P.brass,10);
  b.rod(u0-.132,2.93,start,u0+width+.069,2.93,start,.069,P.jade,10);
  const X=-3.989;
  w.cob(X,2.901,.74,.111,.102,1.381,P.walnut);
  w.beam(X,2.498,.142,X,2.873,.586,.083,.078,P.walnut);
  w.board(X,2.198,1.05,.124,1.178,.602,.016,P.walnut);
  for(let s of [-1,1]){
    b.rod(X,2.798,1.05+.166*s,X,2.896,1.05+.166*s,.012,P.brass,7);
    m.ink.at(X+.065*s,2.198,1.05,0,s*pi*.5,0,f=>f.sign('island',0,0,0,.52,1.095));
  }
  // Terracotta and shell pavers, individually fitted to the flat levelling pad.
  for(let j=0;j<4;j++)for(let k=0;k<6;k++){
    let x=1.302+k*.509,z=.518+j*.456;
    let y=P0.foot(x,z)+.012;
    m.block.cob(x,y-.026,z,.501,.072,.451,color(j%2===k%2?0xbe9d80:0xd7bd9f,A.rd,.214));
  }
  for(let i=0;i<4;i++)m.ink.sign('foam',(i-1.5)*.954,.394,1.011,.957,.367);
  for(let t of [-1,1])m.wood.board(0,.394+t*.195,1.021,3.932,.041,.051,.008,P.bamboo);
}
function bistro(A){
  const {mid:m,near:n,P0}=A,wood=m.wood,frame=m.block;
  // Two pavement stools and a cast iron table, tucked to the side of the path.
  const x=2.39,z=1.551;
  let y=P0.foot(x,z);
  frame.turn(x,y,z,[[0,.332],[.052,.308],[.082,.083],[.625,.045],[.696,.286]],P.iron,12);
  wood.turn(x,y,z,[[.69,.41],[.708,.43],[.744,.423],[.745,0]],0xab6538,28);
  n.glaze.hoop(x,y+.717,z,.423,.009,P.brass,28);
  potter(A,x+.195,y+.745,z,.086,4,A.rd);
  object(A.site,A.site.root,meshData(harbourStereo),'set','glaze',x-.083,y+.745,z,-.97,.923,9.9);
  for(let s of [-1,1]){
    const X=x+s*.723;
    wood.turn(X,y,z,[[.396,.189],[.405,.206],[.441,.197],[.445,0]],0xba7745,18);
    for(let j=0;j<4;j++){
      const a=j*pi*.5+.811;
      frame.rod(X+.231*cos(a),y-.046,z+.231*sin(a),X+.166*cos(a),y+.416,z+.166*sin(a),.023,P.iron,8);
    }
    frame.hoop(X,y+.161,z,.198,.014,P.iron,18,5);
    const at=(u,v)=>V(X+s*.191*cos(u),y+v,z+.191*sin(u));
    for(let i=0;i<7;i++){
      let a=(i/6-.5)*1.749;
      frame.pole(at(a,.413),at(a,.763),.009,.009,P.iron,6,false);
    }
    for(let v of [.723,.786])frame.wire(Array.from({length:14},(_,i)=>at((i/13-.5)*1.811,v)),v>.75?.018:.009,v>.75?P.cedar:P.iron,6);
  }
  P0.block(x-1,z-.396,x+1,z+.396);
}

export function tea(shop,ctx){
  const court=building(shop,ctx,{name:'听风庭 · 海风唱片',x:30.1,y:13.42,z:-40.5,w:8.739,d:4.21,H:3.776,id:0,retail:true});
  const cafe=building(shop,ctx,{name:'灯屿珈琲',x:30.02,y:10.57,z:324.04,yaw:pi/2,w:8.117,d:5.47,H:3.712,id:2,retail:true});
  const top=.875;
  [court,cafe].forEach((A,i)=>{walls(A,i);indoors(A,i,top);if(i){canopy(A);bistro(A);}A.flush();});
  return gramophone(shop,court,top);
}
