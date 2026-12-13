const check=require('./standalone.cjs'),fs=require('fs');
const name=process.env.ID||'opening',screen=Number(process.env.W||1536),h=Number(process.env.H||960);
const setup=page=>page.addInitScript(()=>{
 let seen=0,previous=0,start=0,yaw=0,pitch=0;
 const times=window.timeline=[],pauses=window.pauses=[];
 new PerformanceObserver(list=>{for(let entry of list.getEntries()){
   pauses.push([+entry.startTime.toFixed(1),+entry.duration.toFixed(1),entry.name])
 }}).observe({type:'longtask',buffered:true});
 const sample=ts=>{
  if(window.ART&&ART.frames>seen){
    const {s,app}=ART,{info}=app.renderer;
    const now=performance.now();if(!start)start=now;
    if(previous)times.push([now-start,now-previous,s.time,s.whaleStory,s.budget,info.render.calls,info.render.triangles,info.render.points,info.programs.length,s.bearing,s.pitch,s.camera.fov,Math.abs(yaw-s.bearing),Math.abs(pitch-s.pitch),s.mode,now-ts]);
    seen=ART.frames;previous=now;yaw=s.bearing;pitch=s.pitch;
  }
  requestAnimationFrame(sample);
 };requestAnimationFrame(sample);
});
check(async({page,report,assert,key,click,shot,get})=>{
 const data=await page.evaluate(()=>({focus:document.hasFocus(),vis:document.visibilityState,gpu:ART.s.gpu,ms:ART.s.time,pre:ART.app.renderer.info.programs.length,quality:ART.prefs.quality,scale:[frame.width,frame.height],count:ART.frames}));
 console.log(data);report.device=data;
 await page.mouse.click(screen*.42,h*.43);await page.waitForTimeout(2000);
 await page.mouse.move(screen*.53,h*.458,{steps:26});await page.waitForTimeout(300);
 await page.mouse.move(screen*.42,h*.43,{steps:26});await page.waitForTimeout(1500);
 if(process.env.DIRECT){
   await key('y');await page.waitForTimeout(212);
   assert(await page.evaluate(()=>ART.input.locked&&Number.isFinite(ART.s.skyT)));
 }else{
   await key('t');await page.waitForTimeout(315);
   await click('#floatMenu [data-go=show]',245);
 }
 await page.waitForFunction(()=>ART.s.skyT>34||!Number.isFinite(ART.s.skyT),null,{timeout:68000});
 const {timeline,pauses,device}=await page.evaluate(()=>({timeline,pauses,device:ART.s.gpu}));
 const n=timeline.length;
 const range=(lo,hi)=>{
  let e=timeline.filter(x=>x[3]>=lo&&x[3]<hi),total=e.length;
  if(!total)return {};
  const mean=k=>e.reduce((sum,x)=>sum+x[k],0)/total;
  const at=(k,q)=>+e.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor((total-1)*q)].toFixed(3);
  return {period:lo+'-'+hi,n:total,hz:Math.round(1e3/mean(1)),p50:at(1,.5),p95:at(1,.95),p99:at(1,.99),max:at(1,1),over25:e.filter(x=>x[1]>25).length,over50:e.filter(x=>x[1]>50).length,avgTri:Math.round(mean(6)),maxTri:at(6,1),avgCalls:Math.round(mean(5)),programs:at(8,1),turn:at(12,1),pitch:at(13,1),zoom:at(11,1)-at(11,0)};
 };
 report.windows=[[0,.01],[.01,6.94],[6.94,13],[13,19],[19,27.41],[27.41,35],[0,35]].map(([a,b])=>range(a,b));console.table(report.windows);
 report.slowest=timeline.slice().sort((a,b)=>b[1]-a[1]).slice(0,14);report.longTasks=pauses;
 console.log('latest',pauses.slice(-3),'slowest',report.slowest[0]?.slice(0,10));
 fs.writeFileSync('qa/'+name+'-pacing.json',JSON.stringify(timeline));
 await shot('night');
 assert(n>350);assert(report.windows.slice(1,6).every(w=>w.turn===0&&w.pitch===0&&w.zoom===0));assert((await get()).voice);
},{setup,pre:name+'-',report:name,width:screen,height:h,context:{deviceScaleFactor:1.5}});
