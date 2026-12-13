// Start with a cold page on a local file, assert behaviour via the real UI.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const [file='test.html',test='live',channel]=process.argv.slice(2);
const QA=path.resolve('qa');
(async()=>{
 const b=await chromium.launch({headless:true,...(channel?{channel}:{}),args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--force-color-profile=srgb']});
 const errors=[],warnings=[],outside=[],tests={suite:test,browser:b.version()};
 try{
 const context=await b.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1,acceptDownloads:true,offline:true});
 const page=await context.newPage();
 page.setDefaultTimeout(9500);
 page.on('request',r=>{if(/^https?:/.test(r.url()))outside.push(r.url().slice(0,70))});
 page.on('pageerror',e=>{console.error('JS error',e.message);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){
   let msg=m.text().slice(0,1800);console.log(m.type(),msg);(m.type()==='error'?errors:warnings).push(msg)
 }});
 const action=(selector)=>page.locator(selector).click();
 const key=k=>page.keyboard.press(k);
 const wait=ms=>page.waitForTimeout(ms);
 const shot=n=>page.screenshot({path:path.join(QA,test+'-'+n+'.jpg'),quality:91});
 const camera=()=>page.getAttribute('body','data-camera');
 const state=()=>page.evaluate(()=>{const {state:s,camera:c,ui:u,renderer:r}=app;
  return {mode:s.mode,travel:s.travel,track:s.track,solar:s.solar,paused:s.paused,scrub:s.scrub,quality:s.quality,rate:s.rate,cam:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov,shot:s.shot,time:s.time,audio:u.soundMode,res:[r.domElement.width,r.domElement.height],gl:r.getContext().getError(),msaa:app.film.image.samples}
 });
 async function move(a,b,c,d,n=8){
  await page.mouse.move(a,b);await page.mouse.down();await page.mouse.move(c,d,{steps:n});await page.mouse.up();
 }
 async function ready(){
  const tt=Date.now();
  await page.goto(pathToFileURL(path.resolve(file)).href+'?qa=live');
  await page.waitForSelector('body[data-ready=yes]',{timeout:98000});tests.boot=Date.now()-tt;
  await wait(880);tests.start=await state();assert.equal(tests.start.mode,'follow');assert.equal(tests.start.gl,0);
  tests.gpu=await page.evaluate(()=>{let gl=app.renderer.getContext();let a=gl.getExtension('WEBGL_debug_renderer_info');return a?gl.getParameter(a.UNMASKED_RENDERER_WEBGL):null});
  console.log('boot',tests.boot,tests.start.res,tests.gpu);await shot('hero');
 }
 await ready();
 await key('Space');await wait(200);let a=await state();
 assert.equal(a.paused,true);await wait(217);assert.equal((await state()).time,a.time);
 await move(895,429,727,461);await wait(414);let a1=await state();assert.notDeepEqual(a1.cam,a.cam);
 await page.mouse.wheel(0,-121);await wait(263);assert.notDeepEqual((await state()).cam,a1.cam);
 await page.mouse.dblclick(615,310);await wait(118);assert.deepEqual((await state()).cam,a.cam);
 await action('[data-cam=cabin]');await wait(185);assert.equal(await camera(),'cabin');
 const cab=await state();await move(604,316,967,366);await wait(284);assert.notDeepEqual((await state()).q,cab.q);
 await page.mouse.wheel(0,113);await wait(208);assert.ok((await state()).fov>cab.fov);
 await key('r');await wait(80);assert.ok(Math.abs((await state()).fov-cab.fov)<.01);
 await action('#place');await action('#landmarks button:nth-child(2)');await wait(300);tests.station=await state();
 assert.ok(Math.abs(tests.station.track-546.2)<.1);await shot('booth');
 for(let i=0;i<6;i++){
  await action('#place');await action('#landmarks button:nth-child('+(i+1)+')');await wait(91);
  let u=await state();assert.equal(u.mode,'cabin');
  assert.equal(await page.textContent('#stop'),['晴屿桥','蓝岬','风车湾','白帆港','花信坡','灯塔岬'][i]);
 }
 await key('3');assert.equal(await camera(),'cinema');const shot1=(await state()).shot;
 await action('#skip');assert.notEqual((await state()).shot,shot1);
 await key('4');await wait(133);let v=await state();assert.equal(v.mode,'free');
 await page.keyboard.down('w');await wait(333);await page.keyboard.up('w');
 await page.keyboard.down('e');await wait(284);await page.keyboard.up('e');
 let v2=await state();assert.ok(Math.hypot(...v2.cam.map((x,i)=>x-v.cam[i]))>3);tests.free=[v.cam,v2.cam];
 await action('#place');await action('#landmarks button:first-child');assert.equal(await camera(),'follow');
 const bar=await page.locator('#timeline').boundingBox();const y=bar.y+bar.height*.5;
 await move(bar.x+bar.width*.065,y,bar.x+bar.width*.49,y,12);
 let k=await state();assert.ok(Math.abs(k.track-2917.89*.49)<12);assert.equal(k.scrub,false);tests.scrub=k.track;
 await action('[data-hour="2"]');assert.equal((await state()).solar,2);
 await action('[data-hour="0"]');assert.equal((await state()).solar,0);
 const light=await page.locator('#sun').boundingBox();await page.mouse.click(light.x+light.width*.5,light.y+light.height*.5);await wait(237);
 assert.ok(Math.abs((await state()).solar-1)<.025);
 await action('#preferences');await action('[data-rate="1.5"]');assert.equal((await state()).rate,1.5);
 await action('#cycle');await wait(160);assert.equal(await page.getAttribute('#cycle','aria-checked'),'true');
 tests.quality=[];
 for(let q of [0,1,2,3,-1]){
  await action('[data-level="'+q+'"]');await wait(168);const s=await state();
  tests.quality.push([q,s.quality,s.res,s.msaa,s.gl]);if(q!==-1)assert.equal(q,s.quality);assert.equal(s.gl,0);
 }
 await action('#manual summary');await wait(145);await shot('settings');await key('Escape');
 await key('Space');await wait(523);k=await state();assert.ok(!k.paused&&k.solar>1);
 await action('#audio');await wait(701);assert.equal((await state()).audio,'music');
 await key('m');assert.equal((await state()).audio,'nature');await key('m');assert.equal((await state()).audio,'off');
 await action('#preferences');await action('[data-audio=music]');await key('Escape');
 await key('h');assert.ok(await page.locator('#hud').getAttribute('inert')!==null);await wait(404);
 await page.mouse.click(810,226);assert.equal(await page.locator('#hud').getAttribute('inert'),null);
 await key('f');await wait(334);tests.fullscreen=await page.evaluate(()=>!!document.fullscreenElement);
 if(tests.fullscreen){await key('f');await wait(334);assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false)}
 await action('#capture');await page.waitForSelector('#memory[open]');await wait(350);
 let capture=(await state()).time;await wait(100);assert.equal((await state()).time,capture);
 await shot('print');tests.captures=[];
 for(let name of ['savePlain','saveCard']){
  const [dl]=await Promise.all([page.waitForEvent('download'),action('#'+name)]);
  const save=path.join(QA,test+'-'+name+'.png');await dl.saveAs(save);const bytes=fs.readFileSync(save);
  assert.equal(bytes.readUInt32BE(0),0x89504e47);assert.ok(bytes.length>30000);
  tests.captures.push([name,bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes.length])
 }
 assert.ok(tests.captures[0][1]<tests.captures[1][1]);await key('Escape');await wait(313);assert.ok((await state()).time>capture);
 await action('[data-hour="0"]');await page.setViewportSize({width:390,height:845});await wait(720);await shot('narrow');
 await page.setViewportSize({width:865,height:395});await wait(530);await shot('compact');
 await page.setViewportSize({width:1920,height:1080});await wait(1044);tests.last=await state();await shot('full');
 assert.equal(outside.length,0);assert.equal(errors.length,0);assert.equal(tests.last.gl,0);
 console.log('passed',tests.quality,tests.captures,'fullscreen',tests.fullscreen,'errors',errors.length,'external',outside.length);
 tests.pass=true;
 }finally{
  fs.writeFileSync(path.join(QA,test+'-accept.json'),JSON.stringify({...tests,outside,errors,warnings},null,2));await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});
