import {patterns} from './surfacePatterns.js';

import {paintCarriages} from './trainInk.js';
import {paintStation} from './platformInk.js';
import {paintFestival} from './festivalInk.js';
import {paintHarbour} from './harbourPrints.js';

// Run while the rest of the self-contained HTML is in flight. If workers
// or 2D OffscreenCanvas are unavailable the main thread paints identically.
self.onmessage=({data:{mobile}})=>{
 for(const key of ['fibres','patina','cedar']){
  const [w,h,draw]=patterns[key];
  const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  if(!g)break;
  draw(g,w,h);
  const image=g.getImageData(0,0,w,h);
  postMessage({key,image},[image.data.buffer]);
 }
 if(OffscreenCanvas.prototype.transferToImageBitmap){
  const scale=mobile?.75:1;
  for(const [key,w,draw] of [['car',2048,paintCarriages],['station',3584,paintStation],['festival',2048,paintFestival],['harbour',3456,paintHarbour]]){
   const c=new OffscreenCanvas(w*scale,2048*scale),g=c.getContext('2d');
   if(!g)break;
   g.scale(scale,scale);
   const areas=draw(g,w,2048),bitmap=c.transferToImageBitmap();
   postMessage({key,areas,bitmap},[bitmap]);
  }
 }
 close();
};
