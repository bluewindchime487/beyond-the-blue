import * as T from 'three';
import {firstSong} from './noonday.js';
import {life} from './gardenLife.js';
import {weather} from './gardenWind.js';
import {meadow} from './gardenMeadow.js';
import {grove} from './gardenGrove.js';
import {understory} from './gardenUnderstory.js';
import {plantIsland} from './gardenPlan.js';

export function makeGarden(scene,ctx){
 // Fail closed on new buildings or edits to the roads. The packed survey is
 // only a prediction. The actual colliders always win over an old footprint.
 let plan=window.__tideOrchard?.();
 ctx.planted=!!plan&&plan.footprint.length===ctx.obstacles.length&&
    plan.footprint.every((b,i)=>b.every((v,k)=>Math.abs(v-ctx.obstacles[i][k])<=1e-8));
 if(!ctx.planted)plan=plantIsland(ctx.obstacles);
 ctx.obstacles.push(...plan.blocks);
 (ctx.highObstacles??=[]).push(...plan.roof);
 const garden=new T.Group();garden.name='花信坡';scene.add(garden);
 const wind=weather();
 const forest=grove(garden,ctx,wind.u,understory,plan);
 const field=meadow(garden,plan.beds,wind.u);
 const air=life(garden,ctx,wind.u),song=firstSong(garden);
 return {garden,field,update(s){
   wind.update(s);forest.update(s);field.update(s);air.update(s);song(s);
 }};
}
