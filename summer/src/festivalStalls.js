import * as T from 'three';
import {V,tau,rng,mix,paint,col} from './core.js';
import {C} from './festivalCraft.js';
import {shops} from './festivalInk.js';

const {sin,cos,PI}=Math;
const beams=[0x87442e,0x783824,0x9e643b,0x7b4130,0x895b42,0x713829];
const bottoms=[0x1f5c78,0x993637,0x394563,0x254562,0x256f77,0x933927];
const cream=0xffebbf,hardware=0x3c3536;

export function makeStalls(root,studio,walk,wares){
 const updates=[];
 for(let j=0;j<6;j++){
   const side=j%2===0?1:-1,center=2.7+6.4*Math.floor(j/2);
   const stand=new T.Group(),mid=new T.Group(),close=new T.Group();
   stand.position.set(3.5*side,0,center);stand.rotation.y=-side*PI/2;
   stand.name=shops[j][0];
   root.add(stand);stand.add(mid,close);
   // In the stall frame, +z is the customer side and +x runs along the bar.
   const lamp=(x,y,z,h,w,p,m,yaw=0)=>walk.lantern((3.5-z)*side,y,center+x*side,h,w,p,m,yaw-side*PI/2);
   const block=(x,z,w,d)=>walk.block((3.5-z)*side,center+x*side,d,w);
   block(0,-1.235,4.54,2.916);
   const base=studio.batch(),props=studio.batch(),detail=studio.batch(),random=rng(1143+j*397);
   const ticks=[];
   const store={stand,mid,close,base,props,detail,random,side,center,j,lamp,block,studio,ticks};
   booth(store);
   wares?.[j]?.(store);
   studio.send(stand,base,0,true,'屋台 · ');
   studio.send(mid,props,1,false,'陳列 · ');
   studio.send(close,detail,1,false,'細工 · ');
   const p=stand.localToWorld(V(0,1.51,-.51));
   updates.push(s=>{
     const d=s.camera.position.distanceTo(p);
     stand.visible=d<235;
     mid.visible=d<(s.quality===0?19:33);
     close.visible=d<[5.6,8.3,11.25,15.7][s.quality];
     if(mid.visible)for(const tick of ticks)tick(s,d);
   });
 }
 return updates;
}

function booth(o){
 const {j,side,base,props,detail,random,lamp}=o;
 const [word,,,,,,,,,tint]=shops[j],slats=bottoms[j],frame=beams[j],edge=0xc48858;
 const post=base.wood,roof=base.solid,print=base.print,hooks=props.solid,bolt=detail.glaze;
 const W=4.52,H=2.83,D=2.883,top=H+.67+(j%3)*.062;
 const cornice=.396,back=cornice-D,tip=cornice-D*.54;
 const dark=0x56352f;
 // Mortised corner posts. Straps, pegs and bamboo lashings follow the load
 // bearing members, and are only drawn inside the neighbouring stands.
 for(const x of [-2.04,2.04]){
   for(const z of [-2.19,-.103]){
     post.cob(x,1.431,z,.128,2.862,.129,frame,.62);
     post.cob(x,.162,z,.196,.324,.192,dark);
     post.cob(x,2.601,z,.158,.237,.159,C.cedar);
     hooks.cob(x,.303,z,.201,.056,.209,hardware);
     hooks.cob(x,2.493,z,.182,.051,.183,hardware);
     for(const a of [2.32,2.358,2.395,2.433]){
        hooks.hoop(x,a,z,.086,.014,C.rope,9,4);
     }
     for(const a of [.303,2.49]){
       bolt.ball(x,a,z+.101,.015,.015,.012,C.brass,8,5);
       bolt.ball(x+.093,a,z,.014,.015,.014,C.brass,8,5);
     }
     post.beam(x,2.15,z,x*.737,2.72,z,.08,.102,C.rail);
     post.beam(x,2.12,z,x,2.72,z+(z< -1?.52:-.55),.084,.088,C.cedar);
   }
   post.cob(x,2.724,tip,.119,.142,D-.055,frame);
   post.cob(x,.238,-1.16,.083,.127,2.18,C.cedar);
   post.cob(x,.922,-1.16,.106,.098,2.18,frame);
   post.cob(x,top-.451,tip,.099,.77,.107,frame);
 }
 post.cob(0,H-.124,cornice-.065,W+.11,.117,.11,frame);
 post.cob(0,H-.089,back+.014,W+.013,.082,.112,dark);
 post.cob(0,top-.042,tip,W+.176,.114,.142,dark);
 // Two gently sagging, stitched halves of the canvas canopy. Ribs follow
 // a lower curve on the underside, and brass caps finish each gable end.
 for(const end of [cornice,back]){
   const front=end===cornice;
   function at(u,v){return V(-W*.5+W*u,mix(top,H,v)-.314*v*(1-v)-.016*sin(PI*u*14),mix(tip,end,v));}
   for(let i=0;i<14;i++){
     const left=i/14,right=(i+1)/14;
     const stripe=i%2?cream:tint;
     for(let k=0;k<6;k++){
       const a=at(left,k/6),b=at(right,k/6),c=at(right,(k+1)/6),d=at(left,(k+1)/6);
       if(front)roof.quad(a,d,c,b,stripe,.86,.98,1,.92);
       else roof.quad(a,b,c,d,stripe,.91,.88,.98,1);
       if(front)roof.quad(b,c,d,a,paint(stripe,.63));
       else roof.quad(d,c,b,a,paint(stripe,.58));
     }
     const p=at(left,1),q=at(right,1);
     const hem=(t)=>p.clone().lerp(q,t).add(V(0,-.08-.075*Math.pow(Math.max(0,sin(PI*t)),.7),0));
     const seam=[];
     for(let k=0;k<6;k++){
       const t0=k/6,t1=(k+1)/6;
       const a=p.clone().lerp(q,t0),b=p.clone().lerp(q,t1),c=hem(t1),d=hem(t0);
       if(front)roof.quad(a,d,c,b,stripe,.98,.91,.91,1);
       else roof.quad(a,b,c,d,stripe,.86,.9,1,.95);
       seam.push(d);
     }
     seam.push(hem(1));hooks.wire(seam,.008,C.bamboo,4);
     if(i%2===0){
        const curve=[];
        for(let k=0;k<=6;k++)curve.push(at(left,k/6).add(V(0,-.043,0)));
        hooks.wire(curve,.025,C.cedar,6);
     }
   }
   for(const s of [-1,1]){
     const x=s*(W*.5-.036);
     const e=V(x,H-.087,end),f=V(x,top-.06,tip);
     post.bar(e,f,.086,.089,frame);
     hooks.cob(x,H-.16,end,.105,.086,.071,hardware);
     hooks.rod(x-.058,H-.159,end,x+.058,H-.159,end,.018,C.brass,8);
   }
 }
 post.rod(-W*.5-.156,top+.013,tip,W*.5+.156,top+.013,tip,.06,C.cedar,9);
 for(const s of [-1,1]){
   hooks.ball(s*(W*.5+.17),top+.013,tip,.082,.078,.079,C.brass,10,6);
   hooks.rod(s*(W*.5+.094),top+.014,tip,s*(W*.5+.129),top+.014,tip,.071,hardware,9);
 }
 // Open sliding screens and a patterned lower wall. The shoji panels are
 // opaque cloth, lit from within, with separate frames and lattice battens.
 const rice=paint(0xffedca,.68);
 roof.cob(0,1.37,-2.179,4.055,2.33,.041,rice);
 // From the beach it is the reverse side that catches the afternoon sun.
 // A timber dado, backlit lattice and three different printed fans.
 post.cob(0,.485,-2.216,4.072,.613,.054,slats);
 for(const h of [.791,1.667,2.542])post.cob(0,h,-2.229,4.09,.062,.061,frame);
 for(let k=-3;k<=3;k++)post.cob(k*.648,1.663,-2.231,.049,1.796,.06,frame);
 for(let k=-2;k<=2;k++)post.cob(k*.805,.465,-2.255,.043,.581,.031,frame);
 const image=[1,0,2,5,4,3][j],y=1.688;
 post.cob(0,y,-2.286,1.356,1.423,.054,frame);
 post.cob(0,y,-2.316,1.253,1.319,.014,C.bamboo);
 print.sign('fan'+image,0,y,-2.329,-1.196,1.26);
 for(const side of [-1,1]){
   const x=side*1.626;
   print.patch('flag'+j,3,4,(u,v)=>V(x-.382*(u-.5),y+1.248*(v-.5),-2.284-.054*Math.sin(v*4.6+.74*side)*(1-v)),{flutter:.011});
   post.cob(x,y+.643,-2.286,.55,.037,.041,edge);
 }
 for(let i=0;i<18;i++){
    const x=(i-8.5)*.223;
    post.cob(x,.55,-2.143,.213,.884,.06,random()>.43?C.cedar:edge,.73);
    if(i%3===0)post.cob(x,1.766,-2.125,.058,1.61,.07,frame);
    else hooks.cob(x,1.77,-2.135,.019,1.66,.041,C.rail);
 }
 for(let i=0;i<7;i++){
    const h=.979+.26*i;
    post.cob(0,h,-2.117,4.091,i%3?.024:.071,.054,i%3?C.cedar:frame);
 }
 for(const s of [-1,1]){
   const x=s*2.04;
   for(let i=0;i<9;i++)post.cob(x,.505,-.22-i*.224,.072,.806,.212,slats,.67);
   for(let i=0;i<8;i++)hooks.cob(x,1.726,-2.051+i*.067,.031,1.574,.04,C.cedar);
   roof.cob(x,1.75,-1.84,.024,1.612,.467,rice);
   for(let i=0;i<6;i++){
     const z=-.424-.184*i;
     post.cob(x,2.242,z,.064,.46,.012,frame);
   }
   post.cob(x,2.014,-.944,.069,.075,1.557,frame);
   post.cob(x,1.463,-1.555,.095,1.087,.089,frame);
   // Side pennants are angled towards the path and flap independently.
   hooks.rod(x-.199*s,2.65,-.78,x+.295*s,2.65,-.78,.017,C.bamboo,7);
   post.cob(x+.094*s,2.42,-.78,.053,.06,1.388,frame);
   print.patch('flag'+j,8,10,(u,v)=>V(x+s*(.102+.035*sin(7*u+1.4*v)),.939+1.465*v,-.647-s*(u-.5)*.562),{flutter:.045});
   for(let k=0;k<3;k++)hooks.cob(x+s*.101,2.406,-.431-k*.215,.033,.095,.044,C.ivory);
   // A real hanging shade near the front pillar and two small pendants
   // above the back shelves close the dark band under each eave.
   lamp(s*1.753,1.854,.021,.594,.393,(j+(s>0?1:0))%2,1,s*.37);
   lamp(s*1.284,2.15,-1.743,.381,.259,1,0);
   hooks.rod(s*1.753,2.133,.021,s*1.753,2.71,.021,.008,C.ink,6);
   hooks.rod(s*1.284,2.342,-1.743,s*1.284,3.066,-1.743,.007,C.ink,6);
 }
 post.board(0,.911,-1.919,3.93,.086,.454,.012,C.pine);
 post.cob(0,.533,-2.019,3.822,.683,.267,dark);
 for(let i=0;i<4;i++){
   const a=(i-1.5)*.931;
   post.cob(a,.57,-1.867,.908,.559,.062,C.cedar);
   hooks.cob(a,.736,-1.814,.138,.038,.069,hardware);
 }
 // A pair of rows of storage bins, subtly uneven rather than a grid.
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     const h=.955+.129*j,x=1.525*s+.028*sin(j*4);
     hooks.cob(x,h+.055,-1.981,.55,.11,.315,j%2?C.pine:C.bamboo);
     hooks.cob(x,h+.107,-1.805,.58,.026,.028,C.cedar);
     hooks.cob(x,h+.056,-1.818,.127,.033,.012,hardware);
   }
 }
 // Stitched split shop curtain. One panel per glyph, plus the seal and
 // the shop's painted emblem. All of the ties can be seen from below.
 const panels=word.length+2,barY=2.573;
 post.rod(-2.285,barY,.354,2.285,barY,.354,.024,C.bamboo,8);
 for(let k=0;k<panels;k++){
   const start=k/panels,end=(k+1)/panels;
   const drift=.02*(random()-.5);
   const x=4.386*(.5*(start+end)-.5),w=4.386/panels-.014;
   const point=(u,v)=>V(x+(u-.5)*w+.019*sin(PI*v*.7+k),
      1.911+v*(barY-1.938)+drift*(1.-v)+.022*(1-v)*cos(tau*u),
      .373+.017*cos(11*u+k)+.017*sin(6*u+2*v+k)+.038*(1.-v)**2);
   print.patch('cloth'+j,10,5,point,{
      u0:start,u1:end,flutter:.084,
      shade:(u,v)=>.98+.069*sin(13*u+k)-.104*v*v
   });
   for(let i=0;i<3;i++)hooks.cob(x+(i-1)*w*.38,barY-.023,.357,.071,.114,.054,i===1?cream:tint);
 }
 // The front cabinetry is completely boarded on all four sides. Two
 // darker wood runners brace the panels and the table edges are rounded.
 for(let k=0;k<20;k++){
    const x=(k-9.5)*.214;
    post.cob(x,.489,.074,.208,.792,.071,paint(slats,.82+random()*.272),.61);
 }
 post.cob(0,.134,.128,4.41,.108,.071,frame);
 post.cob(0,.838,.13,4.41,.117,.074,frame);
 for(const s of [-1,1]){
   post.cob(s*2.109,.459,.144,.106,.897,.098,frame);
   post.cob(s*2.11,.525,-.289,.112,.712,.83,slats,.78);
   for(let i=0;i<3;i++){
     const x=s*(.688+i*.707);
     for(const h of [.137,.823]){
       hooks.rod(x,h,.161,x,h,.175,.022,hardware,7,.016);
       bolt.rod(x,h,.175,x,h,.177,.008,C.brass,6);
     }
   }
 }
 post.board(0,.94,-.242,4.522,.119,.954,.019,edge);
 post.board(0,.989,-.242,4.534,.022,.959,.009,C.pine);
 post.board(0,.922,.248,4.533,.039,.039,.008,C.brass);
 // Lacquered square emblems on the painted aprons beneath the counter.
 for(const s of [-1,0,1]){
    const key=s===0?'seal':'label';
    const x=s*1.41;
    post.cob(x,.482,.128,.544,.54,.031,frame);
    print.sign(key+j,x,.482,.146,.476,.483);
    hooks.cob(x,.736,.162,.552,.026,.033,C.bamboo);
    hooks.cob(x,.229,.162,.558,.027,.033,C.bamboo);
 }
 // Hanging price card and its two punched corner holes, tethered to the beam.
 const m=side*1.341;
 post.cob(m,1.684,.156,.231,.61,.035,frame);
 print.sign('menu'+j,m,1.684,.176,.203,.578);
 for(const s of [-1,1]){
    hooks.rod(m+s*.072,1.952,.191,m+s*.061,2.32,.148,.006,C.rope,5);
    hooks.ball(m+s*.072,1.952,.19,.014,.014,.013,C.brass,8,4);
 }
 // Short and tall footrests on the customer side, with metal ferrules.
 for(const s of [-1,1]){
    post.beam(s*1.785,.266,.166,s*1.785,.266,.258,.056,.059,frame);
    hooks.rod(s*1.768,.265,.252,s*1.819,.265,.252,.046,C.brass,8);
 }
 post.rod(-1.848,.267,.253,1.848,.267,.253,.033,frame,9);
}
