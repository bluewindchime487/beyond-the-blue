const check=require('./standalone.cjs');
const fs=require('fs');
check(async ({page,shot,get,key,click,tick,hold,jump,report,assert})=>{
 await hold(true);
 // Save the color attachment immediately, before the end of the animation frame.
 async function snap(name){
   const {jpeg,pose,gl,intersects,active,stamp}=await page.evaluate(()=>{
     const {app,s,nav,hud}=ART;
     for(let i=0;i<2;i++)app.paint();
     const a=nav.pos;
     return {jpeg:app.renderer.domElement.toDataURL('image/jpeg',.942).split(',')[1],
       pose:[a.x,a.y,a.z].map(n=>+n.toFixed(2)),gl:app.renderer.getContext().getError(),intersects:s.mode==='walk'&&app.ctx.inside(a.x,a.z,.22),active:nav.context().map(u=>u.id).join(' '),stamp:Object.keys(hud.stamps).length};
   });
   fs.writeFileSync('qa/qa-'+name+'.jpg',Buffer.from(jpeg,'base64'));if(gl)report.errors.push('GL '+name);
   report.stats.push({name,pose,gl,intersects,active,stamp});console.log(name,pose,intersects?'collision':'',active,stamp);
 }
 const act=async (...seq)=>{for(const o of seq)if(typeof o==='number')await tick(o);else if(o[0]==='*')await snap(o.slice(1));else if(o[0]==='@')await jump(o.slice(1));else await key(o)};
 await act(3,'q',3.42,'*barrel',4.4,'@show',4,'*v04',7,'*v11',3.52,'*v14',2.12,'*v16',2,'*v18',3,'*v21',5,'*v26',7.82,'*v34',
 '@tunnel',2.45,'*gate','e',8.82,'*meet',1.26,'*gem','e',1.09,'*touch',
 '@garden',1,'e',1.2,'*bell','r',.6,'1',.3,'3',.3,'5',.3,'4',.31,'*notes','r','@melon',1,'*will','e',.9,'*well','@soda',.9,'e',.8,'3','e',1.39,'e',.79,'e',.82,'*open','r',
 '@station',.53,'e',6,'r',16.66,'*transit',39,'*arrive','e',.6,'*off',
 '@dive',.87,'e',3,'*song','@tower',1,'*climb','e',.71,'*light','e',.61,'*lens','e',
 '@sail',.11,'e',27,'*sail',75.6,'*course',13,'*port','r',
 '@fish',2,'e',.8,'*koi','@fire',13.77,'*bloom',7.1,'@glade',2.31,'e',1.58,'*firefly','@torii',2,'e',2,'*tide',
 '@ruin',2,'e',3.56,'*ruin','@bench',.73,'*seat','e',1,'*wait','r',1.2,'*cab','e',
 '@firework',2,'x',2,'*burst','@disc',1,'*cafe','e',1,'*disc','@rain',2.6,'*rain');
 await jump('shore');
 await page.keyboard.down('w');await tick(.566);await page.keyboard.up('w');await tick(.32);
 assert.equal((await get()).active[0],'shell');
 await act('e',2.518,'*skimming');
 await page.evaluate(()=>{ART.nav.weatherAt(2);ART.tick(12,false)});
 await page.keyboard.down('w');await tick(1.36);await page.keyboard.up('w');await tick(.13);await snap('glitter');
 await act('@cicada',1,'e',.5,'*first-song');
 const book=await page.evaluate(()=>ART.hud.stamps);
 console.log(Object.keys(book).length,'stamps',Object.keys(book));report.book=book;
 assert(Object.keys(book).length===24&&book.shell&&book.plankton&&book.cicada);
},{report:'discover',width:1152,height:648});
