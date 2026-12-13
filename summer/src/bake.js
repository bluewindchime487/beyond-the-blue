import {patterns} from './surfacePatterns.js';

// Run while the rest of the self-contained HTML is in flight. If workers
// or 2D OffscreenCanvas are unavailable the main thread paints identically.
if(typeof OffscreenCanvas!=='undefined'){
 for(const key of ['fibres','patina','cedar']){
  const [w,h,draw]=patterns[key];
  const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  if(!g)break;
  draw(g,w,h);
  const image=g.getImageData(0,0,w,h);
  postMessage({key,image},[image.data.buffer]);
 }
}
close();
