// Exercise an uncached mobile navigation, including the bytes transferred before
// play, shader work, and a real tap. A full desktop bundle or eager remote scene
// warmup on the mobile route should fail even if the loader eventually disappears.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),http=require('node:http'),zlib=require('node:zlib');
const root=path.resolve(process.env.ROOT||'.'), name=process.env.ID||'mobile';
const mobile=!process.env.DESK,online=!!process.env.URL;
const types={html:'text/html',js:'application/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp',mp3:'audio/mpeg',bin:'application/octet-stream'};
const server=http.createServer((req,res)=>{
 const route=new URL(req.url,'http://127.0.0.1').pathname;
 const file=path.resolve(root,route==='/'?'index.html':'.'+route);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 const ext=file.split('.').at(-1),gzip=['js','css','html'].includes(ext);
 const plain=fs.readFileSync(file),data=gzip?zlib.gzipSync(plain,{level:6}):plain;
 res.writeHead(200,{'Content-Type':types[ext]||types.bin,'Content-Length':data.length,'Cache-Control':'public,max-age=600',...gzip?{'Content-Encoding':'gzip'}:{}});
 res.end(data);
});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  if(!online)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.URL||'http://127.0.0.1:'+server.address().port+'/';
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},deviceScaleFactor:mobile?3:1.5,isMobile:mobile,hasTouch:mobile,locale:'zh-CN'});
  const cdp=await page.context().newCDPSession(page);
  if(!online){
   const rate=Number(process.env.MBPS||10)*125000;
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:rate,uploadThroughput:rate});
  }
  if(process.env.CPU)await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU)});
  if(process.env.TRACE){
   await cdp.send('Profiler.enable');await cdp.send('Profiler.start');
  }
  let bytes=0;const req=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,170)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
  page.on('response',r=>{if(r.url().startsWith('http')){req.push([r.url().split('/').pop().slice(0,80),r.status()]);if(r.status()>=400)errors.push(req.at(-1))}});
  page.on('requestfinished',async r=>{if(r.url().startsWith('http'))try{bytes+=(await r.sizes()).responseBodySize}catch{}});
  await page.addInitScript(()=>{
   const info=window.__profile={phases:[],links:0,patterns:[],overlap:[]};let last='';
   const Base=window.Worker;
   if(Base)window.Worker=class extends Base{
    constructor(...args){super(...args);this.addEventListener('message',e=>{if(e.data?.key)info.patterns.push(e.data.key)})}
   };
   const p=WebGL2RenderingContext.prototype,link=p.linkProgram;
   p.linkProgram=function(...a){info.links++;return link.apply(this,a)};
   const tick=()=>{
    const line=document.querySelector('.loadline i');
    const val=line?.style.width||'';
    if(last!==val&&line)info.overlap.push([Number(line.dataset.scene||0),Number(line.dataset.assets||0)]);
    if(last!==val){info.phases.push([val,Math.round(performance.now()),info.links]);last=val}
    if(document.body?.classList.contains('ready')){info.play=Math.round(performance.now());info.linksAtPlay=info.links;return}
    requestAnimationFrame(tick);
   };requestAnimationFrame(tick);
  });
  await page.goto(base+'#atelier',{waitUntil:'commit',timeout:80000});
  await page.waitForFunction(()=>window.__profile?.play||document.querySelector('#error:not([hidden])'),null,{timeout:145000});
  if(!await page.locator('#error').isHidden())throw Error('Load failed '+JSON.stringify(errors));
  const report=await page.evaluate(()=>({...__profile,gpu:ART.s.gpu,programs:ART.app.renderer.info.programs.length,nav:performance.getEntriesByType('navigation')[0].encodedBodySize,res:performance.getEntriesByType('resource').filter(r=>r.name.startsWith('http')).map(r=>[r.name.split('/').pop().slice(0,72),r.encodedBodySize,Math.round(r.responseEnd)]),gl:ART.app.renderer.getContext().getError(),dim:[frame.width,frame.height]}));
  if(process.env.TRACE){
   const {profile}=await cdp.send('Profiler.stop');
   fs.writeFileSync('qa/'+name+'.cpuprofile',JSON.stringify(profile));
   const lookup=new Map(profile.nodes.map(n=>[n.id,n]));
   function time(n){n.total=n.hitCount+(n.children||[]).reduce((s,k)=>s+time(lookup.get(k)),0);return n.total}
   const total=time(profile.nodes[0]),hot=new Map();
   for(const n of profile.nodes){
    const key=n.callFrame.functionName+'@'+n.callFrame.lineNumber;
    hot.set(key,(hot.get(key)||0)+n.hitCount);
   }
   console.log('hot funcs', [...hot].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>k+' '+(v*100/total).toFixed(2)).join(', '));
  }
  report.bytes=Math.max(bytes,report.nav+report.res.reduce((n,r)=>n+r[1],0));report.requests=req;report.errors=errors;
  await page.waitForFunction(()=>document.querySelector('#loader').hidden);
  await page.screenshot({path:'qa/'+name+'-entry.jpg',quality:90});
  if(mobile){
   await page.locator('#jump').tap();
   await page.waitForFunction(()=>ART.s.jump>.04,null,{timeout:3500});
   await page.waitForTimeout(760);
   await page.locator('#mapBtn').tap();
   await page.locator('[data-site=station]').first().waitFor({state:'visible'});
  }
  fs.writeFileSync('qa/'+name+'.json',JSON.stringify(report,null,2));
  console.log(name,JSON.stringify({ms:report.play,bytes:report.bytes,programs:report.programs,links:report.linksAtPlay,errors,patterns:report.patterns,gpu:report.gpu,dim:report.dim,gl:report.gl,res:report.res}));
  console.log('load stages',JSON.stringify(report.phases));
  assert.deepEqual(errors,[]);assert.equal(report.gl,0);
  if(process.env.EARLY){
    const first=report.phases.find(([,ms,links])=>links>0);
    assert.ok(first&&parseFloat(first[0])<80,'shader work bunched at the end of construction');
  }
  if(process.env.STREAM){
    assert.ok(report.overlap.some(([scene,bytes])=>scene>=26&&bytes<40),'the festival waited for every model and music sample');
  }
  if(mobile){
    assert.ok(report.bytes>0&&report.bytes<8500000,'mobile startup downloaded too much');
    assert.ok(report.linksAtPlay<140,'too many shader programs before mobile play');
    assert.ok(!req.some(([url])=>url.startsWith('detail.bin')),'mobile fetched desktop data');
  }else if(process.env.ROOT||process.env.URL){
    assert.ok(report.res.some(([url,bytes])=>url.startsWith('detail.bin')&&bytes>8000000),'desktop texture pack absent');
  }
 }finally{if(!online)server.close();await browser.close()}
})().catch(e=>{console.error(String(e).slice(0,800));process.exitCode=1});
