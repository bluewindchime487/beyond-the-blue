import * as T from 'three';
import {V,UP,col,rng,noise,tau} from './core.js';
import {timber} from './botany.js';
import {roofOpening,lanternWindows} from './gardenSoil.js';

// Old branches follow the light across the track. Each link is specified
// relative to a planted trunk. A missing tree can never leave a floating limb.
export function coppice(ctx,trees,wood,site,tree){
 const r=rng(245063),hooks=[];hooks.shoots=[];
 // Low, windswept camphors close the two bare rims behind the tunnel.
 // The railway has no new obstacles. Keep the skylights open to the sun.
 for(const [x,z,h]of [
   [97.7,-.3,6.23],[98.6,6.85,7.38],[100.3,-9.22,8.16],
   [107.8,9.4,5.24],[112.3,-13.7,6.32],[120.12,9.26,6.34],
   [125.2,-7.6,7.97],[130.76,7.85,7.5],[138.14,-11.3,6.92],
   [140.12,7.87,6.47],[142.72,3.96,7.36],[141.75,-4.95,6.15],
   [97.4,-4.72,6.28],[106.04,-12.19,7.76],[128.72,-12.61,6.1]
 ]){
   if(roofOpening(x,z,.74)||trees.some(([a,b])=>(x-a)**2+(z-b)**2<2.62**2))continue;
   if(z>6&&lanternWindows.some(q=>Math.abs(x-.5833*(z-1.35)-q)<3.62))continue;
   tree(x,z,h,1.19,0,false,true);
 }
 for(let j=0;j<109;j++){
    const x=86.4+r()*63.8,z=-6.45-r()*19.45;
    const h=ctx.height(x,z);
    if(h<7.73||roofOpening(x,z,1.45)||ctx.pathDist(x,z)<2.17)continue;
    if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<3.97**2))continue;
    if(Math.abs(ctx.height(x,z+1)-ctx.height(x,z-1))>3.76)continue;
    tree(x,z,4.93+4.412*r(),1.07+.234*r(),0,j%6===3,true);
 }
 // Broad groups of evergreen ground cover step down the seaward lip.
 const green=[0x2b8451,0x569635,0x82b02e,0x388454,0x479436].map(col);
 for(let j=0;j<190;j++){
   const x=96.2+47.58*r(),z=7.962+5.69*r(),h=ctx.height(x,z);
   if(h<6.14||noise(x*.284,z*.128)<.332)continue;
   const w=1.346+2.553*r();
   const p=V(x,h+.131*w,z);
   site(p,w,w*(.67+.57*r()),green[j%5]);
 }
 for(let j=0;j<124;j++){
   const x=89+61*r(),z=-6.49-15.23*r(),y=ctx.height(x,z);
   if(y<6.34||ctx.pathDist(x,z)<2.324||noise(.21*x,.19*z)<.387)continue;
   const w=1.57+r()*2.196;
   site(V(x,y+.187*w,z),w,w*.86,green[j%5]);
 }
 // Irregular secondary scaffolds articulate the negative space above the
 // walk. Higher branches reach further. Lower ones trail along the verges.
 function lateral(from,z,tx,tz,rise,mass){
   const pick=trees.find(([x,q,h])=>Math.sign(x)===from&&Math.abs(q-z)<.03&&h>7.9);
   if(!pick)return;
   const [x,q,,R,,shaft]=pick;
   const trunk=wood(x,q),y=ctx.height(x,q);
   const origin=shaft.getPoint(.279+.127*r());
   const tip=V(tx,Math.max(y+rise,ctx.height(tx,tz)+4.17),tz);
   const out=V(tx-x,0,tz-q).normalize(),across=V(-out.z,0,out.x);
   const p=origin.clone().lerp(tip,.242).addScaledVector(UP,.567+r()*.33);
   const n=origin.clone().lerp(tip,.526).addScaledVector(across,.8-r()*1.2).addScaledVector(UP,.501);
   const e=origin.clone().lerp(tip,.824).addScaledVector(UP,-.311);
   const limb=new T.CatmullRomCurve3([origin,p,n,e,tip]);
   const curve=limb.getPoints(11);
   const bark=0x664f39;
   timber(trunk,curve,curve.map((_,i)=>R*(.48*(1.-i/11)**1.41+.031)),8,bark,r()*tau);
   const hue=green[Math.floor(5*r())];
   hooks.push([p,n,e,tip]);
   for(let j=0;j<7;j++){
     const side=j%2?-1:1,f=.28+j*.109;
     const anchor=limb.getPoint(f),scale=(1.-.44*f);
     const head=anchor.clone().addScaledVector(across,side*(.83+1.967*r())*scale)
      .addScaledVector(out,.42+.81*r()).addScaledVector(UP,.311+1.572*r());
     const knee=anchor.clone().lerp(head,.574).addScaledVector(UP,.423*r()-.164)
      .addScaledVector(out,Math.sin(1.631*j+q)*.293);
     const twig=new T.CatmullRomCurve3([anchor,knee,head]).getPoints(4);
     const radius=R*scale*(.146+.089*r());
     timber(trunk,twig,[radius,radius*.863,radius*.64,radius*.327,.011],5,bark,r()*tau);
     const size=(1.47+.89*r())*mass;
     site(head,size,size*(.394+.371*r()),hue.clone().multiplyScalar(.761+.458*r()));
     for(let i=0;i<3;i++){
        const point=twig[1+i],dir=i%2?1:-1;
        const bud=point.clone().addScaledVector(out,dir*(.331+.569*r())).addScaledVector(across,side*(.37+.572*r())).addScaledVector(UP,-.173+.741*r());
        const rest=point.clone().lerp(bud,.413).addScaledVector(UP,.126);
        timber(trunk,[point,rest,bud],[.031,.014,.003],4,bark,r()*tau);
        if(i===1||j%3===0)hooks.shoots.push([point,rest,bud]);
        const size=(.73+r()*1.07)*mass;
        site(bud,size,size*(.587+.279*r()),hue.clone().multiplyScalar(.531+.474*r()));
     }
   }
   site(tip,mass*1.78,mass*1.33,hue);
 }
 for(const arm of [
    [-1,-55.6,-.41,-59.45,5.44,1.33],
    [ 1,-60.67,1.83,-57.2,5.15,1.21],
    [ 1,-65.81,-.65,-69.5,6.01,1.36],
    [-1,-68.494,-.464,-73.83,4.67,1.04],
    [-1,-75.791,1.141,-77.21,6.081,1.37],
    [-1,-83.18,-1.44,-81.09,4.63,1.14],
    [-1,-89.993,1.929,-93.28,5.914,1.22],
    [-1,-96.559,-1.483,-97.83,4.218,1.19],
    [ 1,-99.62,.072,-103.62,6.42,1.14]
 ])lateral(...arm);
 // New shoots under the old firefly camphor are anchored to the main
 // lateral boughs. Height varies to keep the sea and sky visible below.
 for(const [x,z,y,h] of [[-1.44,-122.04,21.64,1.25],[1.72,-122.02,21.8,1.12],[-1.08,-122.26,21.62,.96]]){
   const s=Math.sign(x),o=V(x,y,z),end=V(x+s*(2.17+1.72*r()),y+.72+r()*.47,z+1.72*r());
   const limb=new T.CatmullRomCurve3([o,o.clone().lerp(end,.384).addScaledVector(UP,-.137),end]).getPoints(7);
   const b=wood(0,-122);
   hooks.push([limb[1],limb[2],limb[4],end]);
   timber(b,limb,limb.map((p,i)=>.134-.017*i),7,0x5e4931,r()*tau);
   for(let k=0;k<7;k++){
     const start=limb[k+1],bud=start.clone().add(V(s*(.38+.54*r()),-.369+.787*r(),(k%2?-1:1)*(.344+.651*r())));
     timber(b,[start,bud],[.043,.005],4,0x564632,r()*tau);
     site(bud,h*(.84+.714*r()),h*.89,green[k%5]);
   }
 }
 // Break the horizon just behind each portal cap. These clusters are
 // low and stop well before the glass grilles in the footpath.
 for(const x0 of [97.19,142.91]){
   for(let i=0;i<26;i++){
     const x=x0+r()-.5,z=-6.23+r()*14.33;
     const w=.81+1.99*r(),y=ctx.height(x,z);
     if(ctx.pathDist(x,z)<1.41||roofOpening(x,z,.369))continue;
     site(V(x,y+.126*w,z),w,w*(.636+.391*r()),green[i%5]);
   }
 }
 return hooks;
}
