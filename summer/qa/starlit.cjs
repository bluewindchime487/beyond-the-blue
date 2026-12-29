// Day / night footfall response, real movement, no automatic camera changes.
const check=require('./standalone.cjs'),fs=require('node:fs');
const id=process.env.ID||'surf';
check(async({page,hold,report,assert,tick})=>{
 await hold(true);
 const shot=async key=>{
  const {data,...stats}=await page.evaluate(()=>{
   const {app,nav,hud,s}=ART;
   app.paint();app.paint();
   const gl=app.renderer.getContext(),m=app.sea.mesh.material;
   return {gl:gl.getError(),pos:nav.pos.toArray(),bearing:s.bearing,pitch:s.pitch,fov:app.camera.fov,day:s.daylight,
    field:m.uniforms.wxCount?.value||0,star:!!hud.stamps.plankton,programs:app.renderer.info.programs.length,
    data:app.renderer.domElement.toDataURL('image/jpeg',.969).split(',')[1]};
  });
  fs.writeFileSync('qa/'+id+'-'+key+'.jpg',Buffer.from(data,'base64'));
  report.shots.push(key);report.stats.push({key,...stats});
  assert.equal(stats.gl,0);
  return stats;
 };
 const walk=async(t,speed=1)=>{
   await page.evaluate(speed=>ART.nav.move.z=speed,speed);
   for(let j=0;j<t;j++)await tick(.075);
 };
 const aim=(...loc)=>page.evaluate(loc=>{ART.nav.setView(...loc);ART.tick(.033)},loc);
 await aim(-25.2,16.34,-21.96,-.58,16.78,64);
 const bright=await shot('noon');await walk(14);
 const dry=await shot('splash');
 assert(!dry.star&&dry.field>0);
 await walk(1,0);
 await page.evaluate(()=>{ART.nav.weatherAt(2);ART.tick(13.7)});
 await aim(-25.2,16.34,-21.96,-.58,16.78,64);
 const first=await shot('after');
 await walk(13);const night=await shot('spark');
 await walk(1,0);
 await tick(.34);const linger=await shot('trail');
 await tick(.64);await shot('fading');
 await tick(2.31);const late=await shot('foam');
 await aim(-25.2,16.65,-25.06,-.6,17.06,71);
 await walk(8);await shot('atFeet');await walk(1,0);await tick(.29);await shot('hush');
 await aim(-25,10.8,-46,-.65,48,63);await shot('beach');
 await aim(22,369,10,6,392,55);await shot('gate');
 await aim(115.9,-.17,120,6.4,-.24,65);await walk(13);await shot('dry');
 await walk(1,0);await tick(1.4);await aim(115.9,-1.57,120,6.3,-1.57,65);await walk(13);await shot('stone');
 for(let k of ['bearing','pitch','fov']){
   assert.ok(Math.abs(night[k]-first[k])<.006,k);
   assert.ok(Math.abs(linger[k]-first[k])<.006,k);
 }
 assert(night.field&&night.star&&linger.field>0&&!late.field,'starwater did not activate and clear');
 assert.equal(!!first.star,false);
 assert(bright.day>.72&&night.day<.19);
},{width:1440,height:810,report:id+'-foot'});
