import * as T from 'three';
import {V} from './core.js';
import {Craft,Printed,C} from './festivalCraft.js';
import {shops} from './festivalInk.js';

// Two small merged meshes retain the roof stripes, flags, cloth lettering
// and glints of the hardware at train distance. Individual objects disappear
// before the narrowest part of a prop becomes smaller than a pixel.
export function distantFestival(root,studio){
 const group=new T.Group(),b=new Craft(),signs=new Printed(studio.paper.keys);
 group.name='浜辺 · 远眺';root.add(group);
 b.cob(0,-.182,12.5,16,.359,27,0xb38157);
 for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      for(const q of [3.63,7.64])b.cob(s*q,-1.93,-.6+3.72*i,.403,3.48,.417,0x835443);
    }
    b.cob(7.84*s,.913,12.5,.093,.092,26.72,C.rail);
    for(let j=0;j<=12;j++)b.cob(7.84*s,.491,-.82+26.66*j/12,.139,1.03,.139,C.cedar);
    for(const z of [19.98,24.82]){
       b.cob(s*6.36,.84,z,.172,1.69,.172,C.rail);
       b.cob(s*6.36,2.423,z,.622,.093,.615,C.rail);
    }
    for(const [z,h] of [[.21,4.75],[5.42,4.29],[11.85,4.41],[18.13,4.45]]){
       b.cob(s*3.009,h*.5,z,.123,h+.32,.123,0x944932);
    }
    b.cob(s*4.638,1.924,-.41,.074,3.849,.074,C.bamboo);
    signs.sign('flag'+(s===1?0:1),s*4.133,2.502,-.407,-.791,2.21);
    b.cob(s*4.66,.427,21.74,2.49,.105,.674,C.pine);
 }
 for(let j=0;j<6;j++){
    const s=j%2? -1:1,z=2.7+6.4*Math.floor(j/2);
    const shift=(t,fn)=>t.at(3.5*s,0,z,0,-s*Math.PI/2,0,fn);
    shift(b,m=>{
       const tint=shops[j][9];
       m.cob(0,.502,-1.098,4.32,.913,2.534,tint);
       m.cob(0,.944,-.243,4.52,.093,.956,0xc38759);
       m.cob(0,1.34,-2.177,4.13,2.54,.066,0xca9976);
       for(const x of [-2.04,2.04])m.cob(x,1.431,-.103,.133,2.862,.134,C.rail);
       const tip=-1.16,H=3.5+(j%3)*.062;
       m.cob(0,H,tip,4.796,.132,.127,C.rail);
       for(let i=0;i<14;i++){
          const x=(i-6.5)*4.52/14;
          for(const end of [.41,-2.48])m.bar(V(x,H,tip),V(x,2.745,end),4.52/14,.076,i%2?0xffebbf:tint);
       }
    });
    shift(signs,p=>{
       p.sign('cloth'+j,0,2.237,.391,4.37,.666);
       for(const a of [-1,1])p.patch('flag'+j,1,1,(u,v)=>V(a*2.142,.938+1.461*v,-.646-a*(u-.5)*.561));
    });
 }
 studio.send(group,{solid:b,print:signs},0,true,'遠景 · ');
 return group;
}
