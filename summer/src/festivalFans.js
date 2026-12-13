import {C} from './festivalCraft.js';
import {V,tau,mix} from './core.js';
import {slatBox,tag} from './festivalGoods.js';
const {sin,cos,PI}=Math;
const lacquer=[0x6c3126,0x142b3d,0xb54a3c,0x532b2a];

// Uchiwa. The bamboo is split just above the handle and splays out in
// individual ribs across the reverse of the printed paper.
function uchiwa(o,x,y,z,index,roll=0,scale=1){
 const r=.155*scale,h=.17*scale,c=lacquer[index%4];
 const move=(part,fn)=>part.at(x,y,z,-.114,0,roll,fn);
 const sample=(u,v)=>V(r*(.00017+.99983*v)*cos(tau*u),h*(.00017+.99983*v)*sin(tau*u),-.013*v*v+.0013*cos(tau*u*11)*v);
 const root=-h-.031;
 move(o.props.print,b=>{
   b.patch('fan'+index,32,4,sample,{
     mapping:(u,v)=>[.5+.5*cos(tau*u)*v,.5+.5*sin(tau*u)*v],
     shade:(u,v)=>1-.055*v+.027*cos(tau*u*11)
   });
 });
 move(o.props.solid,b=>{
   b.rod(0,root-.159,0,0,root+.074,0,.0093,c,8,.011);
   b.cob(0,root+.021,0,.033,.039,.021,c);
   b.wire(Array.from({length:29},(_,i)=>sample(i/28,1)),.0046,C.bamboo,4);
 });
 move(o.detail.glaze,b=>{
   for(const t of [.038,.048,.139])b.hoop(0,root-t,0,.01,.0023,C.brass,8,4);
   b.ball(0,root-.159,0,.011,.012,.012,C.brass,9,4);
   b.ball(0,root+.021,.011,.0065,.0065,.004,C.gold,7,5);
 });
 move(o.detail.solid,b=>{
   for(let i=0;i<17;i++){
     const s=i/16,end=sample(-.18+.86*s,.986);
     const mid=sample(.628+.247*(1.-s),.814);
     const foot=V((s-.5)*.027,root+.04,-.003);
     b.wire([foot,mid.add(V(0,0,-.006)),end.clone().lerp(foot,.43).add(V(0,0,-.015)),end.add(V(0,0,-.003))],.00127,C.bamboo,4);
   }
   b.wire(Array.from({length:15},(_,i)=>sample(.583+i/42,.834).add(V(0,.002,.006))),.0034,c,4);
   for(const s of [-1,1])b.rod(0,root+.031,0,s*.099,-h*.601,-.002,.0036,C.bamboo,6,.0023);
 });
}
function sensu(o,x,y,z,index,r,tilt){
 const n=28;
 const turn=(part,fn)=>part.at(x,y,z,-.21,0,tilt,fn);
 function point(u,v){
   const a=(u-.5)*2.28,l=r*mix(.432,1,v);
   return V(sin(a)*l,cos(a)*l,cos(PI*u*n)*.009*l/r-.021*l*l/r);
 }
 turn(o.props.print,b=>{
    b.patch('fan'+index,n,3,point,{
       mapping:(u,v)=>{const p=point(u,v);return [.5+.51*p.x/r,(p.y/r-.135)*1.153];},
       shade:(u,v)=>.9+.16*cos(PI*n*u)+.018*v
    });
 });
 turn(o.props.solid,b=>{
   for(let k=0;k<=n;k+=2){
     const p=point(k/n,1),q=point(k/n,.01);
     const outside=k===0||k===n;
     b.bar(V(0,-.012,0),outside?p:q,.0097,.0076,outside?lacquer[index%4]:C.bamboo);
     // The fine ribs below continue past the frame.
   }
   for(const t of [0.,1.])b.wire(Array.from({length:n+1},(_,k)=>point(k/n,t)),.00286,C.bamboo,4);
   b.rod(0,0,-.017,0,0,.022,.017,0x57272b,10);
   b.rod(0,0,.021,0,0,.026,.009,C.gold,9);
 });
 turn(o.detail.solid,b=>{
   for(let i=0;i<=n;i+=2){
     const top=point(i/n,1),root=point(i/n,.02);
     b.bar(top.add(V(0,0,.002)),root.add(V(0,0,.002)),.0024,.002,C.bamboo);
   }
   for(const t of [.087,.906,.959]){
     b.wire(Array.from({length:n+1},(_,i)=>point(i/n,t).add(V(0,0,.002))),.00143,C.gold,4);
   }
 });
}
export function fans(o){
 const {props,detail}=o;
 const b=props.solid;
 for(let k=0;k<3;k++){
   const x=(k-1)*1.033;
   sensu(o,x,1.552,-2.008,[3,0,5][k],.496,(k-1)*.16);
   b.rod(x,1.558,-2.135,x,1.558,-2.015,.024,C.brass,7);
 }
 for(const s of [-1,1]){
   const x=s*.851;
   b.board(x,1.081,-.426,1.501,.156,.425,.013,0x6a3229);
   b.cob(x,1.134,-.21,1.482,.015,.008,C.brass);
   b.cob(x,1.037,-.21,1.482,.011,.006,C.brass);
   for(let j=0;j<4;j++){
     const p=x+(j-1.5)*.36;
     const index=j+(s>0?4:0);
     b.turn(p,1.149,-.391,[[0,.044],[.018,.05],[.043,.031],[.056,.027],[.057,0]],C.rail,10);
     uchiwa(o,p,1.487+(j%2)*.026,-.433,index,(j-1.5)*-.093);
     detail.glaze.hoop(p,1.191,-.391,.031,.0037,C.gold,10,4);
   }
 }
 for(let k=0;k<4;k++){
   const x=(k-1.5)*.72;
   b.board(x,1.032,.056,.379,.058,.202,.009,0x733626);
   for(const s of [-1,1])b.beam(x+.046*s,1.045,.07,x+.134*s,1.151,.026,.019,.034,C.pine);
   sensu(o,x,1.081,.082,[7,2,4,1][k],.344,.062*sin(k*3.61));
   for(const s of [-1,1])detail.glaze.ball(x+.113*s,1.117,.065,.012,.012,.013,C.gold,7,4);
 }
 slatBox(o,-1.762,1,-.188,.284,.135,.426);
 for(let j=0;j<7;j++){
   const x=-1.772+(j%2?-.086:.063);
   const z=-.298+.038*j;
   const r=.072*sin(j*2.17);
   b.rod(x,1.038,z,x+r,1.45,z,.011,C.bamboo,6,.013);
   b.rod(x+r*.36,1.195,z,x+r,1.476,z,.015,lacquer[j%4],8,.026);
   detail.glaze.hoop(x+r*.89,1.396,z,.024,.004,C.brass,8,4);
 }
 tag(o,1.542,1,.122);
}
