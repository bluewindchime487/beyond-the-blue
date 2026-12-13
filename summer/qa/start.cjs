const check=require('./standalone.cjs');
async function setup(page){
 await page.addInitScript(()=>{
  let t0=0,n=0,last=0,label='';
  const traces=window.traces={phase:[],timings:[],events:[],long:[],frames:[],calls:{}};
  function wrap(obj,key){
   const fn=obj?.[key];if(!fn)return;
   obj[key]=function(...args){
     let t=performance.now(),ret=fn.apply(this,args),dt=performance.now()-t;
     if(dt>1.6)traces.timings.push([key,+t.toFixed(2),+dt.toFixed(2)]);
     return ret;
   };
  }
  for(let type of ['OfflineAudioContext','AudioContext']){
    const C=window[type];if(!C)continue;
    window[type]=class extends C {constructor(...args){let t=performance.now();super(...args);traces.timings.push([type,t,performance.now()-t])}}
  }
  for(let item of ['createConvolver','resume','createStereoPanner','decodeAudioData','createBufferSource'])wrap(AudioContext.prototype,item);
  wrap(Element.prototype,'requestPointerLock');
  const record=(key)=>traces.events.push([key,+performance.now().toFixed(2)]);
  for(const k of ['pointerlockchange','pointerdown','pointerup','click','keydown','DOMContentLoaded','load'])window.addEventListener(k,()=>record(k),true);
  new PerformanceObserver(list=>{for(let x of list.getEntries())traces.long.push([+x.startTime.toFixed(1),Math.round(x.duration)])}).observe({type:'longtask',buffered:true});
  function f(t){
    const now=performance.now();
    const text=document.querySelector('#loading')?.textContent||'';
    if(label!==text){label=text;traces.phase.push([label,Math.round(now),Math.round((performance.memory?.usedJSHeapSize||0)/1048576)])}
    if(window.ART&&ART.frames!==n){
     if(last&&now-last>24)traces.frames.push([+now.toFixed(2),+(now-last).toFixed(2)]);
     n=ART.frames;last=now;
    }
    requestAnimationFrame(f);
  }requestAnimationFrame(f);
 });
}
check(async({page,report,assert,get,key})=>{
 await page.waitForTimeout(680);
 await page.mouse.click(620,330);
 await page.waitForTimeout(1360);
 await key('t');await page.waitForTimeout(515);
 await page.locator('#floatMenu [data-go=show]').first().click();
 await page.waitForTimeout(2220);
 report.log=await page.evaluate(()=>({info:ART.s.gpu,programs:ART.app.renderer.info.programs.length,...traces}));
 console.log(report.log);assert((await get()).voice);
},{setup,report:process.env.ID||'start',width:1536,height:960,context:{deviceScaleFactor:1.5}});
