import * as T from 'three';
import {life} from './gardenLife.js';
import {weather} from './gardenWind.js';
import {meadow} from './gardenMeadow.js';
import {grove} from './gardenGrove.js';
import {understory} from './gardenUnderstory.js';
export function makeGarden(scene,ctx){
 const garden=new T.Group();garden.name='花信坡';scene.add(garden);
 const wind=weather();
 const forest=grove(garden,ctx,wind.u,(site,trees)=>understory(garden,ctx,wind.u,site,trees));
 const field=meadow(garden,ctx,wind.u);
 const air=life(garden,ctx,wind.u);
 return {garden,field,update(s){
   wind.update(s);forest.update(s);field.update(s);air.update(s);
 }};
}
