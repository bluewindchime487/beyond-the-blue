const check=require('./standalone.cjs');
check(async({page,shot,get,key,click,hold,tick,jump,report,assert})=>{
 const inputs=()=>page.evaluate(()=>({lock:!!document.pointerLockElement,soft:document.body.classList.contains('floatingMouse'),active:ART.input.locked,yaw:ART.s.bearing,pitch:ART.s.pitch,jump:ART.s.jump,quality:ART.s.quality,level:ART.s.budget,fast:ART.s.fast,device:ART.s.gpu,rate:ART.s.hz,mode:ART.s.mode,ui:ART.hud.panel}));
 const size=page.viewportSize();
 await shot('first');
 await page.mouse.click(size.width*.37,size.height*.46);
 await page.waitForTimeout(220);
 const a=await inputs();console.log(a);assert(a.active);
 await page.mouse.move(size.width*.63,size.height*.44,{steps:11});await page.waitForTimeout(222);
 let b=await inputs();console.log('yaw diff',b.yaw-a.yaw);assert(Math.abs(a.yaw-b.yaw)>.06);
 await key('Space');await page.waitForTimeout(194);b=await inputs();assert(b.jump>.08);
 await key('m');await shot('map',410);assert(!(await inputs()).active);
 await click('#isleList [data-site="garden"]',955);
 await page.mouse.click(450,335);await page.waitForTimeout(160);
 await key('r');await shot('song',755);console.log('song',await inputs());
 await click('[data-note="4"]',185);await click('[data-note="1"]',220);await key('5');await key('r');
 await key('o');await shot('prefs',518);await click('[data-quality="-2"]',130);await key('Escape');
 await click('#mapBtn',420);await click('#atlas [data-site=bloom]',1105);await shot('fast');
 console.log('reduced',await inputs());
 await key('v');await page.keyboard.down('w');await page.keyboard.down('Shift');await page.keyboard.down('ArrowLeft');
 const perf=await page.evaluate(async()=>{
  const D=[],counts=[];const t0=performance.now();let f=ART.frames,t=t0;
  while(performance.now()-t0<4650){
   await new Promise(r=>requestAnimationFrame(r));
   if(ART.frames>f){const a=performance.now();D.push(a-t);t=a;f=ART.frames;counts.push(ART.app.renderer.info.render.triangles)}
  }
  const mean=arr=>arr.reduce((a,b)=>a+b)/arr.length,p=(a,q)=>a.sort((a,b)=>a-b)[Math.floor(a.length*q)];
  return {avgHz:Math.round(1000/mean(D)),p50:p(D,.5),p95:p(D,.95),worst:p(D,.9999),over50:D.filter(v=>v>50).length,polys:Math.round(mean(counts)),frames:D.length};
 });
 report.movement=perf;console.log('motion',perf);
 await page.keyboard.up('w');await page.keyboard.up('Shift');await page.keyboard.up('ArrowLeft');
 await key('m');await click('#isleList [data-site=tunnel]',1244);await shot('tunnel');await key('e');await page.waitForTimeout(600);await hold(true);await tick(10.6);await shot('gem');
 await jump('bloom',1);await tick(72);await shot('fastwhale',844);
 await tick(26);await shot('petal');await tick(50);await shot('faststars');
},{pre:'hand-',report:'hands',width:1360,height:765,context:{deviceScaleFactor:1.5}});
