const check=require('./standalone.cjs');
const id=process.env.ID||'wind';
check(async({page,hold,report,shot,assert})=>{
 await hold(true);
 const plan=process.env.PLAN||'ride',sec=+(process.env.SEC||24);
 await page.evaluate((plan)=>{
  const {s,nav,app}=ART;
  nav.go('bloom',true);
  if(plan==='ride'||plan==='rideSun'){nav.go('flight',true);nav.pan(30,4)}
  if(plan==='rideSun'||plan==='hillSun'){nav.weatherAt(2)}
  else nav.show();
  ART.tick(3.8);nav.pan(40,-20);ART.tick(.02);
 },plan);
 const result=await page.evaluate(async(sec)=>{
  const {s,nav,app}=ART;const cam=app.camera,r=app.renderer;
  let data=[],dur=0,last=performance.now(),t=last,start=t,f=ART.frames,lit=cam.quaternion.clone(),p=cam.position.clone(),lens=cam.fov,o=s.bearing;
  ART.hold(false);
  while(t-start<sec*1000&&dur<sec){
   await new Promise(a=>requestAnimationFrame(a));
   if(f===ART.frames)continue;
   f=ART.frames;t=performance.now();
   const rot=cam.quaternion.angleTo(lit)*180/Math.PI;
   data.push([s.whaleStory||s.skyT,t-last,r.info.render.triangles,r.info.render.calls,rot,p.distanceTo(cam.position),cam.fov,s.bearing,s.pitch,s.budget,r.info.render.points,r.info.programs.length]);
   lit.copy(cam.quaternion);p.copy(cam.position);last=t;
  }
  ART.hold(true);
  return {data,firstYaw:o,finalYaw:s.bearing,deltaFov:cam.fov-lens,gl:r.getContext().getError()};
 },sec);
 const all=result.data;
 function summary(lo,hi){
   const set=all.filter(row=>row[0]>=lo&&row[0]<hi);
   if(!set.length)return null;
   const span=k=>set.map(r=>r[k]),p=(k,q)=>+span(k).sort((a,b)=>a-b)[Math.floor((set.length-1)*q)].toFixed(2);
   const mean=k=>span(k).reduce((a,b)=>a+b)/set.length;
   return {period:lo+'-'+hi,n:set.length,hz:+(1e3/mean(1)).toFixed(1),p95:p(1,.95),p99:p(1,.99),max:p(1,1),over50:span(1).filter(a=>a>50).length,polys:Math.round(mean(2)),calls:Math.round(mean(3)),deg:p(4,1),move:p(5,1),fov:p(6,1),budget:p(9,0),maxPoints:p(10,1),programs:p(11,1)};
 }
 report.performance=[[3,6.96],[6.96,10],[10,14.5],[14.5,19],[19,24],[24,28],[28,35],[0,35]].map(a=>summary(...a)).filter(Boolean);
 console.table(report.performance);console.log('yaw',result.firstYaw,result.finalYaw,'deltaFov',result.deltaFov);
 report.spikes=all.slice().sort((a,b)=>b[1]-a[1]).slice(0,10);
 report.motion=all.slice().sort((a,b)=>b[4]-a[4]).slice(0,5);
 report.yawDelta=result.finalYaw-result.firstYaw;report.deltaFov=result.deltaFov;
 await shot('out');assert.equal(result.gl,0);
 if(process.env.FIXED){assert(Math.abs(report.yawDelta)<1e-5);assert(Math.abs(report.deltaFov)<.01)}
},{pre:id+'-',report:id,width:1512,height:945,context:{deviceScaleFactor:1.5}});
