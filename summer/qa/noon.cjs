const check=require('./standalone.cjs'),fs=require('node:fs');
const id=process.env.ID||'noon';
check(async({page,hold,jump,tick,key,assert,report})=>{
 await hold(true);await jump('cicada');await tick(1.53);
 const here=await page.evaluate(()=>{const {nav,app}=ART,p=nav.pos;return {feet:p.toArray(),eye:app.camera.position.toArray(),collides:app.ctx.inside(p.x,p.z,.22)}});
 console.log(here);report.spawn=here;
 const capture=async (tag,pose)=>{
   const data=await page.evaluate(([tag,pose])=>{
      const {app,s,nav}=ART;
      const v=(x,y,z)=>app.camera.position.clone().set(x,y,z);
      if(pose)app.aim(v(...pose),v(...pose.slice(3)),pose[6]||39);
      app.paint();app.paint();
      const gl=app.renderer.getContext().getError();
      return {gl,buf:app.renderer.domElement.toDataURL('image/jpeg',.969).split(',')[1]};
   },[tag,pose]);assert.equal(data.gl,0);
   fs.writeFileSync('qa/'+id+'-'+tag+'.jpg',Buffer.from(data.buf,'base64'));report.shots.push(tag);
 };
 await capture('perch');
 await capture('eye',[-4.156,21.072,-68.091,-4.369,21.021,-68.3764,31]);
 await capture('profile',[-3.972,21.026,-68.29,-4.369,21.028,-68.3764,34]);
 await capture('sap',[-4.039,20.954,-68.091,-4.369,20.983,-68.3764,31]);
 await page.evaluate(()=>ART.nav.tick(1/60));await key('e');
 let t=0;
 for(const j of [.56,1.35,1.606,1.761,1.87,2.18,2.52,3.07,7.83,8.45,9.01]){
   await tick(j-t);t=j;await capture('wing'+Math.round(j*100));
 }
 await page.evaluate(()=>ART.nav.weatherAt(2));await tick(12);
 await capture('dark');
 assert.ok(!here.collides);
 assert.ok(await page.evaluate(()=>ART.hud.stamps.cicada));
},{report:id+'-tree',width:1280,height:720});
