// Objects with access points have their own garden beds. Do not seed through
// them even if the island is built before a site's colliders are registered.
export const lanternWindows=[103.5,115.5,124.5,136.5];
export function sanctuary(x,z,gap=0){
  return x>2.06-gap&&x<14.31+gap&&z> -91.36-gap&&z< -76.89+gap;
}
export function roofOpening(x,z,gap=0){
  return Math.abs(z-1.35)<4.9+gap&&lanternWindows.some(slot=>Math.abs(x-slot)<3.3+gap);
}
export function protectedSite(x,z,gap=0){
 if(sanctuary(x,z,gap)||roofOpening(x,z,gap))return true;
 if(z>362)return true;
 if((x+26)**2+(z+2)**2<(3+gap)**2)return true;
 if(Math.abs(x)<.63+gap&&z< -48.1&&z> -111.46)return true;
 return z>-40-gap&&z<-30+gap&&x>21-gap&&x<41+gap;
}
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
