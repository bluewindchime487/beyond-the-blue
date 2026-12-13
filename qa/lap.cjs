const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const [file='test.html',tag='lap',mode='cinema',all='live',w='1920',h='1080',channel='']=process.argv.slice(2);
const target=path.resolve('qa',tag+'.json');
(async()=>{
 const b=await chromium.launch({headless:true,...(channel?{channel}:{}),args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--force-color-profile=srgb']});
 let result={file,tag,mode,errors:[],warnings:[],requests:[],browser:b.version()};
 try{
 const page=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1,offline:true});
 page.on('request',r=>{if(/^https?:/.test(r.url()))result.requests.push(r.url().slice(0,70))});
 page.on('console',m=>{let t=m.text().slice(0,1400);if(m.type()==='warning')result.warnings.push(t);if(m.type()==='error')result.errors.push(t);if(m.type()!=='debug')console.log(t)});
 page.on('pageerror',e=>{result.errors.push(e.message);console.error(e.message)});
 const start=Date.now();await page.goto(pathToFileURL(path.resolve(file)).href+'?qa=live');
 await page.waitForFunction(()=>globalThis.app,null,{timeout:98000});result.bootMs=Date.now()-start;console.log('ready',result.bootMs);
 await page.waitForTimeout(1220);await page.keyboard.press('Space');
 await page.click('#preferences');await page.click('[data-level="3"]');
 await page.click('#cycle');await page.click('[data-audio="music"]');await page.keyboard.press('Escape');
 await page.click('[data-cam="'+mode+'"]');await page.click('#place');await page.click('#landmarks button:first-child');
 await page.waitForTimeout(670);
 await page.evaluate(()=>{app.ui.pause(false)});
 const data=await page.evaluate(([all,mode])=>new Promise((resolve,reject)=>{
  const {renderer,state:s,line,tour,camera,ui,film}=app;
  const ctx=renderer.getContext(),info=ctx.getExtension('WEBGL_debug_renderer_info');
  const gpu=info&&ctx.getParameter(info.UNMASKED_RENDERER_WEBGL);
  let last=0,startTime=-1,frameNo=0,track=0,slot=-1,hiddenFrame=false;
  let intervals=[],cuts=[],section=[],seen={},samples=[],phases=[],tr=[],from=0,lens=[];
  function stat(v){
   let a=v.slice().sort((x,y)=>x-y),N=a.length;
   if(N===0)return null;
   const p=n=>+a[Math.min(N-1,Math.floor(n*N))].toFixed(3);
   return {n:N,hz:+(1000*N/v.reduce((a,b)=>a+b,0)).toFixed(3),p50:p(.5),p90:p(.9),p95:p(.95),p99:p(.99),max:p(1),over25:a.filter(t=>t>25).length,over50:a.filter(t=>t>50).length}
  }
  const pace=all==='sample'?10:all==='fast'?3:1;
  if(pace!==1)s.rate=pace;
  s.travel=0;s.time=0;
  function update(ms){
   if(startTime===-1)startTime=ms;
   if(ms-startTime>368000/pace+8000)return reject(new Error('timeout, last track '+s.track));
   if(document.hidden||!Number.isFinite(camera.position.x+camera.position.z+camera.fov+s.solar))return reject(new Error('hidden or nonfinite'));
   if(s.quality!==3)return reject(new Error('quality unexpectedly changed'));
   if(last>0){intervals.push(ms-last);section.push(ms-last)}
   if(document.body.classList.contains('silent'))hiddenFrame=true;
   const id=mode==='cinema'?s.shot:Math.floor(s.track/145);
   if(id!==slot&&frameNo>0){
     if(slot!==-1)cuts.push({id:slot,start:from,end:+s.track.toFixed(3),timing:stat(section)});
     seen[id]=true;from=+s.track.toFixed(3);section=[];slot=id;
     if(id%4===0)console.log('cut',id,'at',from,'elapsed',((ms-startTime)*.001).toFixed(1),'frames',frameNo);
   }
   if(frameNo%60===0){
    let i=renderer.info;
    samples.push([frameNo,Math.round(s.track),s.shot,i.render.calls,Math.round(i.render.triangles/1e3),i.memory.geometries,i.memory.textures,Math.round(s.solar*100)]);
   }
   if(track>line.length*.95&&s.track<4+pace*2){
     resolve({elapsed:(ms-startTime)*.001,time:s.time,length:line.length,lights:s.solar,gpu,hiddenFrame,shots:Object.keys(seen).length,intervals:stat(intervals),cuts,samples,res:[renderer.domElement.width,renderer.domElement.height],shadow:s.cascade?.map?.width,quality:s.quality,reflection:[s.reflection.image.width,s.reflection.image.height],msaa:film.image.samples,seaTriangles:app.sea.mesh.geometry.index.count/3,anisotropy:app.sea.mesh.material.uniforms.slopes.value.anisotropy,gl:ctx.getError(),audio:ui.soundMode});return
   }
   track=s.track;frameNo++;last=ms;requestAnimationFrame(update);
  }
  requestAnimationFrame(update)
 }),[all,mode]);
 Object.assign(result,data);console.log(JSON.stringify({...data,cuts:undefined,samples:undefined}));
 if(result.errors.length||result.requests.length||result.gl!==0||mode==='cinema'&&result.shots!==35)throw new Error('lap check failed');
 result.pass=true
 }finally{fs.writeFileSync(target,JSON.stringify(result,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
