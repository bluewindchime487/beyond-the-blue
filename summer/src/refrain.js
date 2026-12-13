import {V,limit} from './core.js';
// A small pentatonic instrument. The spacing between taps is remembered along with
// the pitches. Scene time pauses during a map visit, including while playing back.
export const pitches=[74,76,78,81,83],furin=[4,5,6,7,8];
const n=8;
export function courtyardSong(s,world,ui,event){
 let line=(ui.readSong?.()||[]).slice(0,n).filter(a=>Array.isArray(a)&&a.length===2&&[0,1,2,3,4].includes(a[0])&&a[1]>=.15&&a[1]<=1.2);
 let playback=null,stamp=-10;
 const pulses=new Float64Array(37).fill(-30),m=V();
 s.bellStrikes=pulses;s.score=line;
 function start(){
   s.chiming=true;playback=null;stamp=-10;
   ui.note?.('点玻璃或轻按音符，最多记下八个音。',3);
 }
 function end(){s.chiming=false;playback=null;s.playing=null}
 function ring(k,b=furin[k],tone=0){
   pulses[b]=s.time;
   s.bellNote=k;s.bellAge=s.time;
   event('tone',{k:pitches[k],side:(k-2)*.32,tone});
 }
 function add(k,b=furin[k]){
   if(!s.chiming||s.time-stamp<.078)return;
   if(playback||line.length===n||stamp<0){line.splice(0);playback=null;s.playing=null}
   line.push([k,line.length?+limit(s.time-stamp,.16,1.1).toFixed(3):.37]);
   ring(k,b);stamp=s.time;
   if(line.length>=4){
     ui.writeSong?.(line);
     if(line.length===4)ui.stamp?.('tune');
     if(line.length===8)ui.note?.('曲子收好了。去隧道摸摸琥珀，或潜入海里听它。',4.6);
   }
 }
 function listen(tone=0,delay=0){
   if(line.length<(tone?4:1)){if(!tone)ui.note?.('先拨响一只风铃。');return}
   playback={i:0,at:s.time+delay,tone};s.playing=true;
 }
 function tick(){
   if(!playback||s.time<playback.at)return;
   const a=playback,k=line[a.i]?.[0];
   if(k==null){playback=null;s.playing=null;return}
   ring(k,furin[k],a.tone);
   a.i++;
   if(a.i>=line.length){playback=null;s.playing=null;stamp=-10}
   else a.at+=line[a.i][1]*(a.tone===2?1.6:1);
 }
 function clear(){
   playback=null;s.playing=null;line.splice(0);ui.writeSong?.([]);stamp=-10;
   ui.note?.('留给下一阵风。',1.33);
 }
 function point(x,y){
   if(!s.chiming)return false;
   const pos=world.ctx.glassBells||[],cam=s.camera;
   let d=Infinity,match=-1;
   for(let j=0;j<pos.length;j++){
     const t=pos[j];if(!t)continue;
     for(const p of t){
      const q=m.copy(p).project(cam);
      if(q.z<0||q.z>1||Math.abs(q.x)>1.15)continue;
      const scale=limit(.179/Math.tan(cam.fov*Math.PI/360)/cam.position.distanceTo(p),.065,.241);
      const dist=Math.hypot((q.x-x)*cam.aspect,q.y-y)/scale;
      if(dist<1.14&&dist<d){d=dist;match=j}
     }
   }
   if(match<0)return false;
   add((match+1)%5,match);return true;
 }
 return {start,add,end,listen,tick,point,clear};
}
