// Starts while the browser is still receiving embedded textures and models.
// No GPU resources are created on this thread. No cross-origin isolation needed.
import {createLine,SPAN,bridgePlan} from './track.js';
import {height,depths,terraces} from './landform.js';

import {platforms} from './platformPlan.js';
import {seaPatterns} from './seaPatterns.js';
import {plantIsland} from './gardenPlan.js';
import footprint from './footprints.json';
function deliver(world){
 const buffers=[];
 function stream(v){
  if(ArrayBuffer.isView(v))buffers.push(v.buffer);
  else if(v&&typeof v==='object')for(const part of Object.values(v))stream(part);
 }
 stream(world);
 self.postMessage(world,buffers);
}
self.onmessage=({data:{mobile}})=>{
 const line=createLine();
 deliver({patterns:seaPatterns(),chart:depths(line,mobile?1024:2048,SPAN),ground:terraces(mobile),bridge:bridgePlan(line,{height})});
 deliver({platforms:platforms()});
 // The rail and land can be mounted before the final ferns have grown.
 deliver({garden:plantIsland(footprint)});
 close();
};
