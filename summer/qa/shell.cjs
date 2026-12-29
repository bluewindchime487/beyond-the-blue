const check=require('./standalone.cjs'),fs=require('node:fs');
const id=process.env.ID||'foam';
check(async({page,hold,assert,key,tick,jump,get,report})=>{
 await hold(true);
 await jump('shore');
 const shot=async(tag,lens)=>{
  const r=await page.evaluate(([tag,lens])=>{
   const {app,nav,s}=ART;const c=app.camera;
   const vec=(x,y,z)=>c.position.clone().set(x,y,z);
   if(lens)app.aim(vec(...lens),vec(...lens.slice(3)),lens[6]||56);
   app.paint();
   const info=app.renderer.info.render;
   return {gl:app.renderer.getContext().getError(),jpeg:app.renderer.domElement.toDataURL('image/jpeg',.968).split(',')[1],at:nav.pos.toArray(),active:nav.context().map(a=>a.id),yaw:s.bearing,pitch:s.pitch,count:info.triangles,calls:info.calls};
  },[tag,lens]);
  assert.equal(r.gl,0);fs.writeFileSync('qa/'+id+'-'+tag+'.jpg',Buffer.from(r.jpeg,'base64'));
  delete r.jpeg;report.shots.push(tag);report.stats.push(r);
  return r;
 };
 const start=await shot('arrival');
 assert.deepEqual(start.active.slice(0,2),['dive','sail'],'leave sailing and diving at their original keys');
 await page.keyboard.down('w');await tick(.566);await page.keyboard.up('w');await tick(.43);
 const near=await shot('near');
 assert.equal(near.active[0],'shell','missing shell at '+near.at);
 await key('e');await tick(.14);
 assert.ok(await page.evaluate(()=>ART.hud.stamps.shell));
 const from=await shot('signal');
 const angular=await page.evaluate(()=>{
   const {app,nav,s}=ART,cam=app.camera;
   const angle=cam.quaternion.clone(),fov=cam.fov;
   let drift=0;
   for(let i=0;i<650;i++){
     nav.tick(1/60);
     drift=Math.max(drift,cam.quaternion.angleTo(angle),Math.abs(cam.fov-fov));
   }
   s.shellTime=.14;
   return drift;
 });
 assert.ok(angular<.001,'control lost '+angular);report.maxAngle=angular;
 for(const t of [.82,1.37,1.97,2.48,3.59,4.91,6.33,7.55,9.08,10.61]){
   await tick(t-(await page.evaluate(()=>ART.s.shellTime)));
   const r=await shot('f'+Math.round(100*t));
   assert.ok(Math.abs(r.yaw-from.yaw)<.0005&&Math.abs(r.pitch-from.pitch)<.0005,'camera drift');
 }
 await page.evaluate(()=>{ART.s.solar=2;ART.s.timeScale=0;ART.s.shellTime=0;ART.tick(2.36,false)});
 await shot('nightLeap');
 await shot('nightFins',[-23.58,1.51,18.92,-23,-.49,22.18,64]);
 await page.evaluate(()=>{ART.s.solar=0;ART.s.shellTime=.42});
 await shot('spiral',[-27.08,.744,12.759,-27.54,.384,13.43,49]);
 await shot('beach',[-25.86,1.5,12.1,-27.69,.237,13.52,62]);
 await shot('crab',[-26.026,.829,13.04,-25.62,.295,13.96,44]);
 await shot('profile',[-28.,.602,12.79,-27.54,.343,13.46,43]);
 await shot('tips',[-26.2,.491,13.25,-27.61,.343,13.54,63]);
 await shot('little',[-24.48,1.27,18.56,-24.53,-.53,20.57,59]);
 await shot('channel',[-24.42,.947,21.31,-23.35,-.654,23.44,62]);
 await shot('wide',[-25,3.46,11.14,-27.65,.935,17.77,63]);
 await page.evaluate(()=>ART.s.shellTime=2.421);
 await shot('fly',[-24.77,1.1,16.23,-23.98,1.37,21.66,49]);
 await shot('fromSea',[-21,2.5,25,-24,1,18,57]);
 await shot('above',[-23.73,12.45,17.22,-25.43,0,19.46,60]);
}, {report:id+'-shell',width:1440,height:810});
