import {V, col, paint, tau, mix, rng} from './core.js';
import {roofTrim,rainwater,windowRange} from './harbourInlay.js';
import {palette as P} from './harbourWorkshop.js';
const {sin,cos,PI}=Math;
const roofs=[0x3e5e76,0x297975,0xa34432,0x394d68,0x797365,0x3f6869];
const plaster=[0xfff0d1,0xf0cd9c,0xe3e4c8,0xfaf2df,0xcbd5c7,0xffe5b8];
const sash=[0x753d2a,0x226165,0x854029,0x28536c,0x735345,0x713f2e];

// The frame of reference is the centre of the front sill. On this coast
// local +Z points down the slope, +Y is vertical and the house lies behind it.
function transform(parts,x,y,z,rx,ry,rz,fn){
  for(const [key,b]of Object.entries(parts))b.at(x,y,z,rx,ry,rz,w=>fn(key,w));
}
function oriented(parts,x,y,z,yaw,fn){transform(parts,x,y,z,0,yaw,0,fn);}
function corner(i,w,d){return [[0,0,0,w],[w*.5,-d*.5,PI/2,d],[0,-d,PI,w],[-w*.5,-d*.5,-PI/2,d]][i];}
function color(c,rd,amount=.17){return paint(c,1.+(rd()-.5)*amount);}
const xy=(x,y,z=0)=>V(x,y,z);

function tileRun(near,med,span,L,c,rd){
  const columns=Math.max(3,Math.round(span/.315)),rows=Math.max(2,Math.round(L/.343));
  const pitch=span/columns,run=L/rows,left=-span*.5;
  // Sculpted kawara. The low edge of each tile stands proud of the next row.
  for(let i=0;i<columns;i++){
    let x=left+i*pitch;
    const theme=color(c,rd,.26);
    const nodes=[[0,.057],[.11,.081],[.23,.069],[.347,.029],[.63,.013],[1,.046]];
    const strip=(j,a)=>nodes.map(([u,h])=>V(x+pitch*u,h+a,-j*run));
    let end=strip(0,.029);
    for(let k=0;k<5;k++){
      const u=end[k],v=end[k+1];
      near.quad(u.clone().setY(-.016),v.clone().setY(-.016),v,u,theme,.39,.39,.88,.88);
    }
    for(let j=0;j<rows;j++){
      const low=strip(j,.0285),high=strip(j+1,.005),tile=color(theme,rd,.195);
      for(let k=0;k<5;k++){
        near.quad(low[k],low[k+1],high[k+1],high[k],tile,1.093,1.093,.738,.738);
        if(j)near.quad(end[k],end[k+1],low[k+1],low[k],tile,.45,.45,.851,.851);
      }
      end=high;
    }
    const center=x+.116*pitch;
    near.rod(center,.047,.007,center,.047,.047,.065,theme,10,.063,true);
    near.rod(center,.047,.047,center,.047,.052,.042,paint(theme,.685),8,.035,true);
    const middle=strip(0,.018),ridge=strip(rows,.016);
    for(let k=0;k<5;k++)med.quad(middle[k],middle[k+1],ridge[k+1],ridge[k],theme,1,1,.79,.79);
  }
  for(let i=1;i<rows;i++)med.cob(.0,.058,-i*run,span,.025,.017,paint(c,.72));
}

function slope(A,x,y,z,yaw,span,rise,run,c,rd){
  const pitch=Math.atan2(rise,run),L=Math.hypot(rise,run),left=-span*.5;
  const frame=(b,fn)=>b.at(x,y,z,pitch,yaw,0,fn);
  roofTrim(A,x,y,z,pitch,yaw,span,L,c);
  frame(A.shell,b=>{
    b.cob(0,-.088,-L/2,span,.171,L+.026,paint(c,.64));
    b.cob(0,-.082,-.011,span+.059,.218,.083,paint(P.walnut,.83));
    b.cob(0,-.143,.037,span+.122,.062,.053,0xb97551);
    for(const s of [-1,1])b.cob(s*(left-.015),-.072,-L/2,.1,.244,L+.17,paint(c,.81));
  });
  frame(A.mid.wood,b=>{
    for(let k=0;k<=span/.406;k++){
      let p=left+.114+k*.406;
      if(p< -left-.065){
        b.cob(p,-.236,-.463,.101,.147,1.046,0x724535);
        b.cob(p,-.244,.068,.085,.092,.019,0xebc896);
      }
    }
    for(let i=0;i<4;i++)b.cob(0,-.186,-.19-i*.21,span-.055,.027,.197,color(0xb6794e,rd));
  });
  // The low row and full relief share the same construction axes. The
  // simplified ribs are drawn only after the near mesh disappears.
  frame(A.near.tile,b=>frame(A.ribs.tile,t=>tileRun(b,t,span,L,c,rd)));
  frame(A.mid.block,b=>{
    for(const s of [-1,1]){
      const X=s*(left-.002);
      b.rod(X,.111,-L-.075,X,.111,.037,.096,c,10,.107);
      b.rod(X,.111,.039,X,.111,.097,.101,paint(c,.72),12);
      b.rod(X,.111,.097,X,.111,.106,.064,paint(c,1.18),10);
    }
    b.rod(left,-.177,.092,-left,-.177,.092,.034,0x4d6466,7);
  });
}

function ridgeRoof(A,w,d,H,c,rd,cross){
  const sx=cross?d:w,sz=cross?w:d,yaw=cross?Math.PI*.5:0;
  const over=.56,span=sx+1.022,R=sz*.5+over,pitch=.404+.057*rd(),rise=R*pitch;
  const base=H-over*pitch,top=base+rise;
  const cap=(b,fn)=>b.at(0,0,-d*.5,0,yaw,0,fn);
  for(const s of [-1,1]){
    slope(A,s*R*sin(yaw),base,-d*.5+s*R*cos(yaw),s===1?yaw:yaw+PI,span,rise,R,c,rd);
    cap(A.shell,b=>{
      const x=sx*.5*s;
      const L=xy(x,H-.092,-sz*.5*s),R=xy(x,H-.092,sz*.5*s),peak=xy(x,top-.081,0);
      b.tri(R,L,peak,A.stucco,.823,.823,.665);
      b.beam(x,H-.049,sz*.5,x,top,0,.121,.102,P.walnut);
      b.beam(x,H-.049,-sz*.5,x,top,0,.121,.102,P.walnut);
      b.cob(x,(H+top)/2,0,.157,top-H,.152,A.beam);
    });
    cap(A.mid.wood,b=>{
      for(let k=1;k<sz*.5-.39;k+=.799){
        const height=(sz*.5-k)*pitch;
        for(const t of [-1,1])b.cob(sx*.5*s,H+height*.48,t*k,.091,height,.082,A.beam);
      }
      b.cob(s*(sx*.5+.03),H+.33,0,.103,.45,.776,P.ash);
      for(let j=0;j<5;j++)b.cob((sx*.5+.11)*s,H+.147+.087*j,0,.09,.049,.814,0xba8051);
    });
  }
  cap(A.shell,b=>{
    b.cob(0,top-.051,0,span+.291,.235,.358,paint(c,.737));
    b.cob(0,top+.069,0,span+.318,.068,.399,paint(c,.936));
    b.rod(-span/2-.211,top+.15,0,span/2+.211,top+.15,0,.123,paint(c,1.166),10);
  });
  cap(A.mid.block,b=>{
    for(const s of [-1,1]){
      const x=(span*.5+.182)*s;
      b.cob(x,top+.099,0,.117,.256,.403,c);
      b.rod(x,top+.21,0,x+s*.142,top+.256,0,.161,c,12,.178);
      b.rod(x+s*.141,top+.256,0,x+s*.161,top+.256,0,.119,paint(c,.671),12);
      b.rod(x+s*.163,top+.256,0,x+s*.177,top+.256,0,.083,paint(c,1.169),12);
      for(let u of [-1,1])b.rod(x,top+.141,u*.234,x+s*.111,top+.141,u*.234,.107,paint(c,.91),10);
    }
    for(let i=-span*.5;i<span*.5;i+=.444)b.rod(i,top+.15,0,i+.023,top+.15,0,.133,paint(c,.929),8);
  });
  return top;
}

function mullion(A,X,Y,Z,angle,w,h,depth,shoji,open=false){
  const o=(b,fn)=>b.at(X,Y,Z,0,angle,0,fn);
  const c=A.beam,gap=.054;
  if(!open)o(A.panes,b=>b.cob(0,0,.046,w,h,.059,shoji?0xaad0c8:0x50798d));
  o(A.shell,b=>{
    for(const x of [-1,1]){
      b.cob(x*w*.5,0,.092,.095,h+.198,depth,c);
      b.cob(0,x*h*.5,.092,w+.09,.099,depth,paint(c,x===1?.784:1));
    }
    b.cob(0,-h*.5-.062,.126,w+.241,.074,depth+.172,paint(c,1.136));
    b.cob(0,0,.104,.069,h,.079,c);
  });
  o(A.mid.wood,b=>{
    const n=shoji?Math.max(4,2*Math.round(w/.52)):4;
    for(let j=1;j<n;j++){
      let a=(j/n-.5)*w;
      if(Math.abs(a)>.01)b.cob(a,0,.095,.028,h,.035,c);
    }
    for(let j=1;j<(shoji?6:3);j++)b.cob(0,(j/(shoji?6:3)-.5)*h,.094,w,.033,.031,c);
    if(!shoji)for(let s of [-1,1]){
      b.cob(s*(w*.5+.156),0,.112,.156,h+.021,.076,paint(c,1.16));
      for(let j=0;j<7;j++)b.cob(s*(w*.5+.156),h*(j/7-.434),.159,.147,.025,.021,paint(c,.72));
    }
  });
  if(open)o(A.near.glass,b=>b.cob(0,0,.076,w,h,.003,P.glass));
}

function potter(A,x,y,z,r,plant,rd){
  const b=A.near.glaze,f=A.near.leaf;
  const c=[0xb65839,0x327b8c,0xf3e2bb,0xcd8153,0x546997][plant%5];
  b.turn(x,y,z,[[0,.66*r],[.06*r,.71*r],[1.04*r,.941*r],[1.08*r,r],[1.2*r,r],[1.208*r,.87*r],[1.1*r,.854*r]],c,16);
  b.hoop(x,y+.96*r,z,.922*r,.043*r,plant%2===0?0xf3d295:0xdeb276,18,4);
  b.turn(x,y,z,[[1.11*r,.878*r],[1.11*r,0]],0x51362a,14);
  for(let j=0;j<19;j++){
    const a=j*tau*.382;
    const rad=r*(.561+rd()*.818),h=(1.223+rd()*1.318)*r;
    const base=V(x+.098*cos(a)*r,y+1.11*r,z+.156*r*sin(a));
    const tip=V(x+rad*cos(a),y+h,z+rad*sin(a));
    const leaf=col(0x196c48).lerp(col(0xb2c956),rd()*.852);
    const mid=base.clone().lerp(tip,.62);mid.y+=r*.484;
    const d=V(-.169*r*sin(a),.239*r,.169*r*cos(a));
    const l=mid.clone().add(d),q=mid.clone().sub(d);
    f.tri(base,l,mid,leaf,.53,.78,.94).tri(base,mid,q,leaf,.55,.94,.72);
    f.tri(l,tip,mid,leaf,.74,1.116,.96).tri(mid,tip,q,leaf,.971,1.12,.921);
  }
  const petals=[0xff9361,0xf8ecd8,0xffce38,0xee6565,0xe58bad];
  for(let i=0;i<7;i++){
    const a=i*2.41,stem=r*(2.37+rd()*1.41);
    const p=V(x+r*.738*cos(a),y+stem,z+r*.738*sin(a));
    b.rod(x,y+r,z,p.x,p.y,p.z,.019*r,0x62973b,4,.017*r,false);
    const s=(.121+.151*rd())*r;
    for(let k=0;k<6;k++){
      const pt=(u,v)=>V(p.x+cos(a+tau*u/6)*s*v,p.y+s*(.172*v-.65*sin(a+tau*u/6)),p.z+sin(a+tau*u/6)*s*v*.821);
      f.quad(p,pt(k-.39,.792),pt(k,1.14),pt(k+.39,.792),petals[plant%5],.894,1,1.23,1);
    }
    b.ball(p.x,p.y+.319*s,p.z+.234*s,s*.37,s*.33,s*.37,0xffc549,6,3);
  }
}

function stepcase(A,ctx,P0,x,z,w,dy,depth=2.61){
  const {world,block}=P0;
  const surface=(a,b)=>{const [X,Z]=world(a,b);return ctx.height(X,Z)-P0.y;};
  let n=1,L=.309;
  // Follow the slope until the bottom riser meets the walking surface.
  for(let i=0;i<12;i++){
    let d=dy-surface(x,z+L);
    n=Math.max(1,Math.min(10,Math.ceil(d/.192)));L=Math.min(depth,.309*n);
  }
  let base=Math.min(dy-.074,surface(x,z+L)),rise=(dy-base)/n;
  for(let j=0;j<n;j++){
    let Y=dy-j*rise,Z=z+(j+.5)*L/n,d=L/n;
    const floor=Math.min(surface(x-w/2,Z),surface(x+w/2,Z),base)-.136;
    A.shell.cob(x,(Y+floor)/2,Z,w,Y-floor,d+.002,0xa19a89);
    A.mid.block.cob(x,Y-.017,Z+.023,w+.05,.061,d+.009,0xccc2ac);
    if(n>3)for(let s of [-1,1])A.mid.block.cob(x+s*w*.5,Y-.083,Z,.125,.292,d+.04,0x8a8e88);
  }
  if(n>=4){
    for(let s of [-1,1]){
      const at=t=>[x+s*w*.5,dy-t*(n-1)*rise,z+(.5+t*(n-1))*L/n];
      const a=at(0),b=at(1);
      A.mid.block.rod(a[0],a[1]+.874,a[2],b[0],b[1]+.874,b[2],.026,P.iron,8);
      for(let i=0;i<3;i++){
        let [x,y,z]=at(i/2);
        A.mid.block.rod(x,y-.15,z,x,y+.874,z,.024,P.iron,8);
        A.near.glaze.ball(x,y+.873,z,.039,.039,.039,P.brass);
      }
    }
  }
  block(x-w/2-.147,z-.067,x+w/2+.147,z+L+.017);
}

function building(shop,ctx,opt){
  const {name,x,y,z,yaw=0,w,d,H,id=0,cross=false,retail=false}=opt;
  const rd=rng(22115+Math.round(x*20+z*48));
  const site=shop.site(name,x,y,z,yaw),world=(a,b)=>[x+a*cos(yaw)+b*sin(yaw),z-a*sin(yaw)+b*cos(yaw)];
  const block=(a,b,c,e)=>ctx.block(...world(a,b),...world(c,e));
  const foot=(a,b)=>ctx.height(...world(a,b))-y;
  const P0={world,block,y,foot};
  const main=shop.batch('cladding','pane','stone'),mid=shop.batch('wood','block','pane','ink','leaf','bulb'),near=shop.batch('wood','block','glaze','glass','tile','leaf','ink','bulb');
  const ribs=shop.batch('tile');
  const A={site,P0,shell:main.cladding,panes:main.pane,mid,near,ribs,rd,beam:sash[id],stucco:plaster[id],
    mediumFrames:shop.batch('flat','pane'),closeMarks:shop.batch('ink')};
  const {shell:s,beam:c,stucco:wall}=A;
  const corners=[foot(-w/2,0),foot(w/2,0),foot(-w/2,-d),foot(w/2,-d)];
  const floor=Math.min(...corners,-.161)-.396;
  if(!retail){
    s.cob(0,H/2,-(d+.794)/2,w,H,d-.794,wall,.659);
    for(let u of [-1,1])s.cob(u*(w*.5-.044),H/2,-.402,.088,H,.804,wall,.628);
    s.cob(0,(H+2.364)*.5,-.401,w,H-2.364,.802,wall,.788);
  }
  else{
    const size=(w-4.41)*.5;
    for(const t of [-1,1])s.cob(t*(w*.5-size*.5),H/2,-d/2,size,H,d,wall,.681);
    s.cob(0,H/2,-(d+1.612)*.5,4.439,H,d-1.612,wall,.538);
    s.cob(0,(H+2.56)*.5,-.805,4.441,H-2.56,1.61,wall,.581);
    s.cob(0,.382,-.818,4.477,.764,1.58,0x754536,.72);
    mid.wood.cob(0,2.569,-.7,4.365,.039,2.202,P.walnut,.65);
  }
  main.stone.cob(0,floor*.5,-d*.5,w+.145,-floor,d+.221,0x918b7d,.59);
  s.cob(0,-.066,-d*.5,w+.292,.135,d+.379,0xbbb4a2);
  s.cob(0,.076,-d*.5,w+.187,.151,d+.175,c);
  s.cob(0,H-.111,-d*.5,w+.228,.198,d+.228,c);
  for(const side of [-1,1])for(const end of [0,-d]){
    s.cob(side*w*.5,H*.5,end,.184,H,.184,c,.657);
    mid.block.cob(side*w*.5,.201,end,.215,.274,.213,P.ash);
    mid.block.cob(side*w*.5,H-.156,end,.239,.215,.238,P.brass);
  }
  const top=ridgeRoof(A,w,d,H,roofs[id],rd,cross);
  block(-w/2-.14,-d-.2,w/2+.14,.18);
  // Side and back walls. The high end of a terrace is often buried in soil.
  for(let i=1;i<4;i++){
    const [ox,oz,angle,width]=corner(i,w,d);
    const ax=cos(angle),az=-sin(angle),bx=sin(angle),bz=cos(angle);
    const count=Math.max(2,Math.round(width/2.77)),step=width/count;
    for(let j=0;j<count;j++){
      const u=(j+.5)*step-width*.5,px=ox+ax*u,pz=oz+az*u;
      const ground=Math.max(0,foot(px,pz));
      for(let floor=H>4.5?1:0;floor>=0;floor--){
        let Y=1.467+floor*2.58;
        if(Y<ground+.376)continue;
        mullion(A,px,Y,pz,angle,step*.624,1.217,.141,(i+j+id)%2===1);
      }
      mid.wood.at(px,0,pz,0,angle,0,b=>{
        b.cob(-step*.5,H*.5,.034,.103,H,.11,c);
        for(let l=0;l<6;l++)b.cob(0,.152+l*.107,.048,step,.099,.037,color(c,rd,.398));
        b.cob(0,.788,.058,step,.064,.09,c);
      });
      if(ground<-.15||floor<-.35){
        near.block.at(px,0,pz,0,angle,0,b=>{
          for(let j=0;j<Math.ceil(-floor/.294);j++){
            const n=3+((i+j)%2),stepX=step/n;
            for(let k=0;k<n;k++){
              let X=(k+.5)*stepX-step*.5;
              b.cob(X,-.239-j*.294,.101,stepX-.017,.273,.074,color(0x9c9789,rd,.31));
            }
          }
        });
      }
    }
    for(let end of [-1,1]){
      const u=end*(width/2-.213);
      if(end<0)continue;
      mid.block.at(ox+u*ax,0,oz+u*az,0,angle,0,b=>{
        b.rod(0,groundAt(u)+.03,.199,0,H-.16,.199,.053,0x647a79,9);
        for(let j=.28;j<H-.26;j+=1.154)b.cob(0,j,.148,.126,.064,.211,P.iron);
        b.rod(0,H-.164,.199,0,H-.402,.648,.059,0x506566,8);
      });
      function groundAt(u){return foot(ox+u*ax+.19*bx,oz+u*az+.19*bz);}
    }
  }
  if(H>4.5)s.cob(0,2.696,-d*.5,w+.29,.14,d+.28,paint(c,.818));
  function flush(){
    rainwater(A);
    site.send(A.mediumFrames,1300,windowRange,true);
    site.send(A.closeMarks,windowRange);
    site.send(main,1300,0,true);
    site.send(mid,retail?67:54);
    site.send(ribs,retail?67:54,retail?23:15.1);
    site.send(near,retail?23:15.1);
  }
  return Object.assign(A,{top,flush,w,d,H,id,opt,ctx});
}
export {building,stepcase,mullion,potter,transform,slope,color};
