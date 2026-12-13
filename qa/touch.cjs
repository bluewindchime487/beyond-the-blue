// Desktop Chromium's touch emulation. These checks do not stand in for phone GPU tests.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const file=process.argv[2]||'Beyond-the-Blue.html';
(async()=>{
 const b=await chromium.launch({headless:true,args:['--enable-gpu','--use-angle=d3d11','--force-color-profile=srgb']});
 const report={browser:b.version(),simulated:true,errors:[],requests:[]};
 try{
 const pg=await b.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline:true});
 pg.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,280))});
 pg.on('pageerror',e=>report.errors.push(e.message));
 pg.on('request',r=>{if(/^https?:/i.test(r.url()))report.requests.push(r.url())});
 const touch=await pg.context().newCDPSession(pg);
 const press=(type,...p)=>touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:p.map(([x,y],i)=>({x,y,id:i+1,radiusX:2,radiusY:2,force:1}))});
 const debug=process.argv.includes('--events');
 const point=async(x,y)=>{await press('Start',[x,y]);await delay(72);await press('End')};
 const tap=async q=>{
   const t=pg.locator(q);
   if(debug)console.log(q,await t.boundingBox());
   await t.waitFor({state:'visible',timeout:5000});
   await delay(182);
   let b=await t.boundingBox();
   await point(b.x+b.width/2,b.y+b.height/2);
 },delay=ms=>pg.waitForTimeout(ms);
 const read=()=>pg.evaluate(()=>({type:app.state.mode,s:app.state.track,paused:app.state.paused,cam:app.camera.position.toArray(),fov:app.camera.fov,shot:app.state.shot,level:app.state.quality,size:[innerWidth,innerHeight],gl:app.renderer.getContext().getError()}));
 await pg.goto(pathToFileURL(path.resolve(file)).href+'?qa=live');
 await pg.waitForSelector('body[data-ready=yes]',{timeout:95000});await delay(990);
 if(debug){
   pg.on('console',m=>{if(m.type()==='log')console.log(m.text())});
   await pg.evaluate(()=>{
    for(let ev of ['pointerdown','pointerup','pointercancel','mousedown','mouseup','click','dblclick','touchstart','touchend'])window.addEventListener(ev,e=>console.log(Math.round(performance.now()),ev,e.pointerType,e.target.tagName,e.target.id||e.target.parentElement?.id||e.target.dataset.cam||'',e.clientX,e.clientY,document.body.dataset.camera,document.body.className),true)
   })
 }
 if(debug){await tap('[data-cam=cabin]');await delay(312);await tap('[data-cam=follow]');await delay(391)}
 await tap('#pause');await delay(142);let first=await read();report.start=first;assert.ok(first.paused);
 await press('Start',[157,389]);for(let i=1;i<=6;i++)await press('Move',[157+i*18,389-i*8]);await press('End');
 await delay(170);const move=await read();assert.notDeepEqual(first.cam,move.cam);
 await tap('[data-cam=cabin]');await delay(182);
 const inside=await read();if(debug)await pg.screenshot({path:'qa/tch.jpg',type:'jpeg',quality:90,scale:'css'});assert.equal(inside.type,'cabin');
 await press('Start',[156,373],[242,373]);for(let j=1;j<=9;j++)await press('Move',[156-9*j,373-j*2],[242+9*j,373+j*2]);await press('End');
 await delay(340);const pinch=await read();report.zoom=[inside.fov,pinch.fov];assert.ok(pinch.fov<inside.fov-4);
 await tap('#place');await tap('#landmarks button:nth-child(2)');await delay(160);
 const stop=await read();assert.ok(Math.abs(stop.s-546.2)<.15);
 await tap('[data-cam=cinema]');const film=await read();await point(172,310);await delay(54);await point(173,311);
 await delay(358);const cut=await read();report.cut=[film.shot,cut.shot];assert.equal(cut.shot,film.shot+1);
 await tap('[data-cam=free]');await delay(310);
 const pos=await read();assert.equal(pos.type,'free');
 const pad=await pg.locator('#stick').boundingBox();
 const x=pad.x+.5*pad.width,y=pad.y+.5*pad.height;
 await press('Start',[x,y]);await press('Move',[x+18,y-27]);await delay(465);await press('End');await delay(296);
 const end=await read();report.moved=+Math.hypot(...pos.cam.map((v,i)=>v-end.cam[i])).toFixed(3);assert.ok(report.moved>1);
 await pg.setViewportSize({width:852,height:393});await delay(644);await tap('[data-cam=follow]');await tap('#preferences');await tap('[data-rate=".6"]');
 await tap('#cycle');assert.equal(await pg.getAttribute('#cycle','aria-checked'),'true');
 await tap('#options [data-close]');await delay(140);assert.equal(await pg.getAttribute('#preferences','aria-expanded'),'false');await tap('#pause');await delay(421);report.end=await read();
 assert.ok(!report.end.paused);assert.equal(report.end.type,'follow');assert.equal(report.end.gl,0);assert.equal(report.errors.length+report.requests.length,0);
 report.pass=true;
 }finally{console.log(report);fs.writeFileSync('qa/touch.json',JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
