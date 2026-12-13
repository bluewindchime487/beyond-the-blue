import * as T from 'three';
import {workshop} from './festivalCraft.js';
import {fans} from './festivalFans.js';
import {goldfish} from './festivalFish.js';
import {ice,candied,soda,snack} from './festivalGoods.js';
import {makeStalls} from './festivalStalls.js';
import {pier} from './festivalPier.js';
import {morningGlories} from './festivalGarden.js';
import {distantFestival} from './festivalHorizon.js';
import {makeNightGarden} from './festivalNight.js';
export function makeFestival(scene,ctx){
 const root=new T.Group(); root.name='浜辺の夏祭り';root.position.set(-49,2.05,0);scene.add(root);
 const studio=workshop(),walk=pier(root,studio,ctx);
 const counters=new T.Group();root.add(counters);
 const far=distantFestival(root,studio);
 const stalls=makeStalls(counters,studio,walk,[ice,candied,fans,goldfish,soda,snack]);
 morningGlories(counters,studio,walk);
 const deck=walk.finish();
 let now=0;
 const show=makeNightGarden(scene,{boom:(x,y,z,k)=>{studio.flash(x,y,z,k,now);ctx.boom?.(x,y,z,k);}});
 return {update(s){
   now=s.time;show(s);studio.update(s);
   const camera=s.camera.position, d=Math.hypot(camera.x+49,camera.y-3.6,camera.z-12);
   root.visible=d<610;
   deck(s,d);
   counters.visible=d<56;far.visible=!counters.visible;
   if(counters.visible)for(const update of stalls)update(s);
 }};
}
