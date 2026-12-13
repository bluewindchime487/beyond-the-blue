// No query string and no instrumented application state. Exercise the offline UI.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file='Beyond-the-Blue.html',channel='']=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({headless:true,...(channel?{channel}:{}),args:['--enable-gpu','--use-angle=d3d11','--force-color-profile=srgb']});
 const stats={version:browser.version(),errors:[],external:[],warnings:[]};
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
  page.on('request',req=>{if(/^https?:/i.test(req.url()))stats.external.push(req.url())});
  page.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,340));if(m.type()==='warning')stats.warnings.push(m.text().slice(0,340))});
  page.on('pageerror',e=>stats.errors.push(e.message));
  const begin=Date.now();
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForSelector('body[data-ready=yes]',{timeout:98000});
  stats.boot=Date.now()-begin;
  await page.waitForTimeout(910);
  stats.screen=await page.evaluate(()=>{
   const canvas=document.querySelector('#world');
   return [canvas.width,canvas.height,typeof globalThis.app,document.title]
  });
  assert.equal(stats.screen[2],'undefined');
  await page.screenshot({path:'qa/direct.jpg',quality:96,type:'jpeg'});
  const key=k=>page.keyboard.press(k);
  await key('m');await key('3');
  await page.waitForTimeout(870);
  assert.equal(await page.getAttribute('[data-cam=cinema]','aria-pressed'),'true');
  assert.equal(await page.getAttribute('[data-audio=music]','aria-pressed'),'true');
  await page.waitForSelector('body.silent',{timeout:13000});
  await page.mouse.move(490,443);
  await page.waitForSelector('body:not(.silent)',{timeout:6000});
  await page.click('#preferences');await page.click('#cycle');
  assert.equal(await page.getAttribute('#cycle','aria-checked'),'true');await key('Escape');
  await key('2');await key('Space');await page.waitForTimeout(290);
  assert.equal(await page.getAttribute('[data-cam=cabin]','aria-pressed'),'true');
  stats.webgl=await page.evaluate(()=>document.querySelector('#world').getContext('webgl2').getError());
  assert.equal(stats.webgl,0);assert.equal(stats.errors.length,0);assert.equal(stats.external.length,0);
  stats.pass=true;
 }finally{
  console.log(stats);fs.writeFileSync('qa/direct.json',JSON.stringify(stats,null,2));await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});

