// Survey after the whole scene (including trunks) has registered its solid
// objects. The rules for beaches, roads and entrances remain in coast.js.
// A query may cross into the next 4 m cell, so index expanded boxes and
// still test the original bounds for the requested planting margin.
export function plantingSurvey(ctx){
 const boxes=new Map(),roads=new Map();
 const tile=(i,j)=>i+512*j;
 for(const box of ctx.obstacles){
   const [a,b,c,d]=box;
   for(let i=Math.floor((a-1)/4);i<=Math.floor((c+1)/4);i++){
     for(let j=Math.floor((b-1)/4);j<=Math.floor((d+1)/4);j++){
       const id=tile(i,j);
       if(!boxes.has(id))boxes.set(id,[]);
       boxes.get(id).push(box);
     }
   }
 }
 function inside(x,z,g=.0){
   if(g>1)return ctx.inside(x,z,g);
   const ids=boxes.get(tile(Math.floor(x/4),Math.floor(z/4)));
   if(!ids)return false;
   for(let i=0;i<ids.length;i++){
      const o=ids[i];
      if(x>o[0]-g&&z>o[1]-g&&x<o[2]+g&&z<o[3]+g)return true;
   }
   return false;
 }
 // All bed edge curves have reached full height at 3.24 m. Only cells
 // within one half diagonal of this buffer need per-stem distance queries.
 // The exact lane edges are calculated with the world's own path function.
 const outer=3.5;
 let X=NaN,Z=NaN;
 const site={y:0,dist:0,occupied:false};
 function distance(x,z){
    if(x===X&&z===Z)return site.dist;
    const i=Math.floor(x*.5),j=Math.floor(z*.5),id=tile(i,j);
    let far=roads.get(id);
    if(far===undefined){
       far=ctx.pathDist(i*2+1,j*2+1)>outer+Math.SQRT2;
       roads.set(id,far);
    }
    return far?outer:ctx.pathDist(x,z);
 }
 function canGrow(x,z,g=.1){
    site.dist=distance(x,z);
    site.y=ctx.height(x,z);
    site.occupied=inside(x,z,g);
    X=x;Z=z;
    return ctx.canGrow(x,z,g,site);
 }
 return {inside,canGrow,pathDist:distance,height:(x,z)=>x===X&&z===Z?site.y:ctx.height(x,z)};
}
