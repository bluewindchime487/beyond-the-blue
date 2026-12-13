// Blender joinery and rainwater goods. Profiles are assembled here so that
// an element can follow its site's actual frontage, eaves angle and slope.
import * as T from 'three';
import {V,col,paint,tau} from './core.js';
import {meshData} from './craft.js';
import {harbourKawara,binders} from './harbourKawara.js';
import {palette as P} from './harbourWorkshop.js';
const {sin,cos,PI}=Math;
const near=12.1;
const facing=yaw=>V(sin(yaw),0,cos(yaw));
function add(A,key,tag,at,range,opt={}){
  const {yaw=0,scale=V(1,1,1),pitch=0,cast=false,dir=null,from=0,site=false}=opt;
  const m=new T.Mesh(meshData(harbourKawara)[key],A.site.materials[tag]);
  m.name='汐见 · '+key;m.position.copy(at);m.rotation.set(pitch,yaw,0,'YXZ');m.scale.copy(scale);
  m.updateMatrix();m.matrixAutoUpdate=false;A.site.root.add(m);
  A.site.register(m,range,from,false,cast,{at,dir,site});
  return m;
}
function instances(A,key,tag,count,at,dir,range,matrixAt){
  const m=new T.InstancedMesh(meshData(harbourKawara)[key],A.site.materials[tag],count);
  m.name='汐见 · '+key+' × '+count;
  for(let i=0;i<count;i++){
    const [world,tint]=matrixAt(i);m.setMatrixAt(i,world);
    if(tint)m.setColorAt(i,tint);
  }
  m.computeBoundingSphere();A.site.root.add(m);
  A.site.register(m,range,0,false,false,{at,dir});
  return m;
}

export function roofTrim(A,x,y,z,pitch,yaw,span,L,c){
  const at=V(x,y,z),dir=facing(yaw);
  const front=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).setPosition(at);
  const compose=(a,b,d,k=1,t=1,l=1)=>front.clone().multiply(new T.Matrix4().makeScale(k,t,l).setPosition(a,b,d));
  const columns=Math.round(span/.315),rows=Math.round(L/.343),dx=span/columns,dz=L/rows;
  // Only the foremost courses need rolled laps, a moulded underside and a scroll.
  const position=i=>-span*.5+dx*((i%columns)+.5);
  const relief=span>4?8.62:7.2;
  instances(A,'tile','tile',columns*2,at,dir,relief,i=>[
    compose(position(i),.021,-dz*Math.floor(i/columns)+.047,dx/.32,1,dz/.342),paint(c,.948+A.rd()*.248)
  ]);
  instances(A,'crest','tile',columns,at,dir,relief,i=>[
    compose(position(i),.021,.049,dx/.32,1,1),paint(c,1.09+A.rd()*.169)
  ]);
  const beams=Math.floor((span-.179)/.406)+1;
  instances(A,'beam','trim',beams,at,dir,8.7,i=>[
    compose(-span*.5+.114+i*.406,-.242,.086)
  ]);
  const p=V(0,-.153,.131).applyMatrix4(front);
  add(A,'gutter','zinc',p,34,{yaw,dir,scale:V(span,1,1)});
  const out=u=>V(u,-.154,.121).applyMatrix4(front);
  // Dished iron straps wrap under the trough.
  for(let a=-span*.5+.17;a<span*.5;a+=.92){
    let q=out(a);
    A.near.block.at(q.x,q.y,q.z,0,yaw,0,b=>{
      b.wire([V(0,-.045,-.182),V(0,-.031,-.083),V(0,-.08,-.028),V(0,-.086,.031),V(0,-.045,.084),V(0,.002,.094)],.009,0x55483e,5);
    });
  }
  if(L>1.72&&yaw===0)A.scuppers={span,out};
}

export function rainwater(A){
  const {w,d,H,id,P0,mid,near:close}=A;
  if(A.scuppers){
    const hand=id===0&&!A.opt.retail?1:id%2===0?-1:1;
    const p=A.scuppers.out(hand*(A.scuppers.span/2-.341)),at=p.clone();
    const floor=P0.foot(p.x,p.z);
    let n=Math.max(3,Math.round((p.y-floor-.298)/.2)),step=(p.y-floor-.301)/n;
    mid.block.turn(p.x,p.y,p.z,[[-.144,.047],[-.101,.065],[-.079,.107],[-.023,.113]],0x4d776e,10);
    mid.block.rod(p.x,p.y-.117,p.z,p.x,floor+.144,p.z,.007,P.brass,5);
    at.y=(p.y+floor)*.5;
    instances(A,'chain','zinc',n,at,null,8.8,i=>[
      new T.Matrix4().makeScale(1,step/.2,1).setPosition(p.x,p.y-.119-i*step,p.z)
    ]);
    add(A,'basin','glaze',V(p.x,floor-.011,p.z),24,{cast:true});
    mid.block.rod(p.x,floor-.21,p.z,p.x,floor+.024,p.z,.176,0x667776,12);
    P0.block(p.x-.246,p.z-.242,p.x+.249,p.z+.242);
  }
  const side=id===4||id===0?1:-1;
  const x=side*(w*.5+.013),z=-d*.297,Y=Math.max(H>4.5?2.846:2.674,P0.foot(x,z)+.738);
  if(Y<H-.453){
    const dir=V(side,0,0),yaw=side*PI/2;
    add(A,'cooler','zinc',V(x,Y,z),17.22,{dir,yaw,cast:true});
    close.block.at(x,Y,z,0,yaw,0,b=>{
      b.wire([V(.37,.04,.183),V(.525,.056,.193),V(.587,.151,.173),V(.587,.231,.1),V(.587,.244,-.129)],.032,0xe7d6b3,8);
    });
    close.ink.at(x,Y,z,0,yaw,0,b=>b.sign('lid',.305,.114,.395,.119,.075));
  }
  // Sunk limestone blocks, damp at the foot of a terrace.
  const step=.34,cols=Math.ceil(w/.71),ground=P0.foot;
  for(let i=0;i<cols;i++){
    let a=w*((i+.5)/cols-.5);
    const rows=Math.ceil(Math.max(0,-ground(a,.413))/step);
    for(let j=0;j<rows;j++){
      let h=-.267-step*j;
      close.block.cob(a,h,.119,w/cols-.012,.331,.077,paint(0xa59e8d,.776+A.rd()*.386));
      if(j===rows-1)close.block.cob(a,h-.17,.124,w/cols,.201,.096,0x868570);
    }
  }
}

export function inset(A,x,span,index,kind){
  const height=1.464,scale=V(span/2,1,1),at=V(x,height,.034),dir=V(0,0,1);
  const d={dir,scale,site:true};
  for(const [key,mat] of [['jamb','trim'],['catches','metal'],['clear','glazing'],[kind,'casework'],['tungsten','bulb']]){
    add(A,key,mat,at,near,{...d,cast:key==='jamb'});
  }
  const b=A.mediumFrames.flat,p=A.mediumFrames.pane;
  const c=A.beam;
  p.cob(x,height,.037,span,1.302,.063,0x678899);
  for(let q of [-1,1]){
    b.cob(x+q*span*.5,height,.062,.102,1.393,.144,c);
    b.cob(x,height+q*.661,.067,span+.157,.107,.168,c);
    b.cob(x+q*span*.242,height,.099,.028,1.221,.031,c);
  }
  b.cob(x,height,.102,.048,1.332,.042,c);
  b.cob(x,height+.296,.086,span,.047,.057,c);
  if(kind==='books'){
    for(const [j,[u,h,w,H]] of binders.entries())A.closeMarks.ink.sign('spine'+((j+index)%16),x+u*scale.x,height+h,-.316,w*scale.x*.641,H);
    for(let j=0;j<5;j++)A.closeMarks.ink.sign('drawer'+j,x+(j-2)*.373*scale.x,height-.55,-.162,.189*scale.x,.064);
    for(let j=0;j<4;j++){
      A.closeMarks.ink.sign('album'+j,x+(.188+j*.19)*scale.x,height-.2,-.397,.119*scale.x,.163);
    }
  }
  if(kind==='desk'){
    const t=A.closeMarks;
    t.ink.sign('poster',x-.462*scale.x,height+.181,-.652,.379*scale.x,.586);
  }
  // Side columns and the two bands of plaster actually surround a cavity.
  const W=A.w/3,U=(W-1.982*scale.x)*.5;
  for(let s of [-1,1])A.shell.cob(x+s*(W-U)*.5,1.476,-.385,U,1.503,.77,A.stucco,.716);
  A.shell.cob(x,.346,-.385,W,.777,.77,A.stucco,.67);
  A.shell.cob(x,2.299,-.385,W,.294,.77,A.stucco,.707);
}
export function refinedDoor(A,x,span,home){
  const c=A.beam,scale=V(span/1.681,1,1),dir=V(0,0,1),at=V(x,0,.031);
  add(A,'door','trim',at,near,{scale,dir,site:true,cast:true});
  add(A,'handle','metal',at,near,{scale,dir,site:true});
  const b=A.mediumFrames.flat;
  for(let t of [-1,1]){
    b.cob(x+t*.371,1.08,.186,.031,1.801,.065,c);
    b.cob(x,.23,.181,span,.124,.082,c);
  }
  b.cob(x,1.113,.196,.083,1.779,.073,c);
  b.cob(x,.513,.166,span,.423,.08,c);
  for(let j=0;j<3;j++)b.cob(x,1.031+j*.406,.162,span,.034,.07,c);
}
export function bronzeLamp(A,x,y,z){
  const d={dir:V(0,0,1)};
  add(A,'bracket','zinc',V(x,y,z+.017),28.3,d);
  add(A,'light','bulb',V(x,y,z+.017),28.3,d);
}
export const windowRange=near;
