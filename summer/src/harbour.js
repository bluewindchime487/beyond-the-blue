import {dockyard} from './harbourWorkshop.js';
import {lightstation} from './harbourBeacon.js';
import {tea} from './harbourParlour.js';
import {village} from './harbourVillage.js';
export function makeHarbour(scene,ctx){
  const room=dockyard(scene);
  const lamp=lightstation(room,ctx);
  const record=tea(room,ctx);
  village(room,ctx);
  return {update(s){room.update(s);lamp(s);record(s);}};
}
