const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert');
const html=path.resolve(process.env.FILE||(fs.existsSync('index.html')?'index.html':'../../outputs/盛夏洄游.html'));
const args=process.env.NATIVE?[]:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--force-color-profile=srgb'];
module.exports=async function check(run,opt={}){
 const browser=await chromium.launch({headless:true,channel:process.env.BROW==='shell'?undefined:process.env.BROW||'msedge',args});
 let report={errors:[],warnings:[],network:[],stats:[],shots:[]};
 try{
  const width=Number(process.env.W)||opt.width||1366,height=Number(process.env.H)||opt.height||768;
  const options={viewport:{width,height},offline:true,locale:'zh-CN',acceptDownloads:true,...(process.env.MOBILE?{hasTouch:true,isMobile:true}:{}),...opt.context};
  const page=await browser.newPage(options);
  page.setDefaultTimeout(22000);
  page.on('pageerror',e=>report.errors.push(e.stack.slice(0,1200)));
  page.on('console',e=>{
   const m=e.text().slice(0,1700);
   if(e.type()==='warning'){if(!m.includes('ReadPixels'))report.warnings.push(m)}
   if(e.type()==='error')report.errors.push(m)
  });
  page.on('request',r=>{if(r.url().startsWith('http'))report.network.push(r.url().slice(0,125))});
  await opt.setup?.(page);
  const start=Date.now();
  await page.goto(pathToFileURL(html).href+(opt.plain?'':'#atelier'),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>document.body.classList.contains('ready')||!document.querySelector('#error').hidden,null,{timeout:55000});
  const loaded=Date.now()-start;
  console.log('load',loaded+'ms');report.load=loaded;
  if(!(await page.evaluate(()=>document.querySelector('#error').hidden)))throw Error('Failed to open');
  await page.waitForFunction(()=>document.querySelector('#loader').hidden);
  const get=()=>page.evaluate(()=>{let {app,s,nav,hud,frames}=ART,a=s.camera.position;return {zone:s.zone,mode:s.mode,x:+a.x.toFixed(2),y:+a.y.toFixed(2),z:+a.z.toFixed(2),sun:+s.solar.toFixed(2),time:+s.time.toFixed(2),active:nav.context().map(t=>t.id),gl:app.renderer.getContext().getError(),f:frames,panel:hud.panel,menu:hud.menu,voice:hud.audio}});
  const key=k=>page.keyboard.press(k);
  const click=async(q,l=350)=>{await page.locator(q).first().click();if(l)await page.waitForTimeout(l)};
  const hold=f=>page.evaluate(f=>ART.hold(f),f);
  const shot=async (name,pause=0)=>{
   if(pause)await page.waitForTimeout(pause);
   if(!opt.plain){let m=await get();report.stats.push(m);if(m.gl)report.errors.push(name+' gl='+m.gl);if(process.env.POSES)console.log(name,m)}
   await page.screenshot({path:'qa/'+(opt.pre||'ui-')+name+'.jpg',quality:94});
   report.shots.push(name);
  };
  const tick=(sec=0)=>page.evaluate(t=>ART.tick(t),sec);
  const jump=(site,wait=.25)=>page.evaluate(([site,t])=>{ART.hud.run(site);ART.tick(t)},[site,wait]);
  await run({page,shot,get,key,click,hold,tick,jump,report,assert});
  if(report.errors.length||report.network.length)process.exitCode=1;
 }catch(e){console.log(e.stack.slice(0,1250));process.exitCode=1}
 finally{
  let name=opt.report||'interface';
  fs.writeFileSync('qa/'+name+'.json',JSON.stringify(report,null,2));
  console.log('frames',report.shots.join(' '),'errors',report.errors.length,'external',report.network.length,'warnings',report.warnings.length);
  if(report.errors.length)console.log(report.errors.slice(0,2).join('\n').slice(0,1900));
  if(report.warnings.length)console.log(report.warnings.slice(0,2).join('\n').slice(0,500));
  await browser.close();
 }
}
