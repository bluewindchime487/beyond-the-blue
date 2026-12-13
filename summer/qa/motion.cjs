// Headless, offline measurement with continuous movement and changes of scenery.
const check=require('./standalone.cjs'), id=process.env.ID||'motion';
check(async({page,key,assert,report})=>{
 const wait=ms=>page.waitForTimeout(ms);
 await page.mouse.click(552,386);await wait(650);await key('y');
 const sample=await page.evaluate(async()=>{
  const {app,s,nav,input}=ART;let then=performance.now(),seen=ART.frames;
  function record(){
   if(ART.frames===seen)return;
   const now=performance.now(),delta=now-then;
   const a=app.renderer.info;
   running.push([+s.time.toFixed(2),+delta.toFixed(2),a.render.calls,a.render.triangles,a.programs.length,s.budget,+s.whaleStory.toFixed(2),Math.round(performance.memory?.usedJSHeapSize/1048576)||0,s.mode]);
   seen=ART.frames;then=now;
  }
  const groups={};let running=[];
  const test=async(name,duration,doNow,each)=>{
   running=[];groups[name]=running;const t=performance.now();doNow?.();
   let ts=t;
   while(ts-t<duration){
    await new Promise(requestAnimationFrame);record();ts=performance.now();
    each?.((ts-t)/1000);
   }
  };
  const turn=(_,k='ArrowRight')=>window.dispatchEvent(new KeyboardEvent('key'+_,{code:k}));
  const go=spot=>{nav.go(spot,true)};
  await test('hill',8250,()=>turn('down'));
  let sprint=true;
  await test('scatter',11700,()=>{turn('down','KeyW');turn('down','ShiftLeft')},t=>{if(sprint&&t>7){turn('up','KeyW');sprint=false}});
  await test('evening',8200,()=>{turn('up','ShiftLeft');turn('down','KeyV');turn('up','KeyV');turn('down','Space')});
  turn('up','Space');turn('up');
  await test('still',6200);
  for(let spot of ['station','cabin','tunnel','garden','glade','pier','sail','dive','flight','bloom']){
   await test(spot,2400,()=>{go(spot);turn('down')});turn('up');
  }
  return {groups,locked:input.locked,gpu:s.gpu,gl:app.renderer.getContext().getError()};
 });
 report.measures=sample;assert.equal(sample.gl,0);
 const wind=sample.groups.scatter;
 assert.ok(wind.length,'Missing flower sequence');
 const maxPrograms=Math.max(...wind.map(row=>row[4]));
 report.newInWind=maxPrograms-sample.groups.hill[0][4];
 console.log('programs added in wind',report.newInWind);
 for(let [key,rows] of Object.entries(sample.groups)){
   assert.ok(rows.length>0,key);
   rows=rows.slice().sort((a,b)=>b[1]-a[1]);const n=rows.length;
   const p=rows[Math.floor(n*.05)][1],hz=Math.round(n*1000/rows.reduce((s,r)=>s+r[1],0));
   const mx=rows[0].slice(0,6);console.log(key,n,hz+'fps','p95 '+p,rows.filter(r=>r[1]>=25).length+'>=25',mx.join(' '));
 }
},{report:id,width:1536,height:960,context:{deviceScaleFactor:1.5}});
