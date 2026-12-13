// Attitude regression for every way to start or interrupt the petal event.
const check=require('./standalone.cjs');
check(async({page,report,assert,hold,shot,key})=>{
 await hold(true);
 let rows=await page.evaluate(()=>{
  const {s,nav,app,prefs}=ART,cam=s.camera,rad=180/Math.PI;
  const tests=[];
  function examine(site,cue,pan,start){
   nav.go('bloom',true);nav.weatherAt(0);ART.tick(63,false);
   if(site==='flight')nav.go('flight',true);
   if(site==='free')nav.soar();
   if(site==='shore')nav.go('shore',true);
   ART.tick(1,false);
   nav.pan(-21,8);nav.zoom(-3.4);ART.tick(1.5,false);
   if(start)nav.whirl();
   let previous=cam.position.clone(),before=cam.quaternion.clone();
   const h=cam.fov;
   if(cue==='show')nav.show();else if(cue==='clock')nav.weatherAt(2);else{s.timeScale=1/60;s.timeDir=1;}
   const frames=cue==='show'?2170:cue==='clock'?2800:5700;
   let maxAngle=0,maxF=0,maxShift=0,firstPan=false,checks=0,peakPitch=0;
   for(let i=0;i<frames;i++){
     let input=pan&&(i===800||i===1035||i===1240||i===1480||i===2021);
     if(input)nav.pan(i%2?-81:57,4);
     nav.tick(1/60);
     const theta=cam.quaternion.angleTo(before)*rad;
     if(!input)maxAngle=Math.max(maxAngle,theta);
     else if(theta>.21){firstPan=true;checks++}
     maxF=Math.max(maxF,Math.abs(cam.fov-h));
     maxShift=Math.max(maxShift,previous.distanceTo(cam.position));
     peakPitch=Math.max(peakPitch,Math.abs(s.pitch));
     if(!Number.isFinite(theta+s.pitch+cam.position.y+cam.fov))throw Error('nonfinite camera');
     previous.copy(cam.position);before.copy(cam.quaternion);
   }
   tests.push({site,cue,pan,start,maxAngle,maxF,maxShift,firstPan,checks,peakPitch});
  }
  prefs.tips=true;
  for(const a of [['bloom','show',false,false],['bloom','show',true,true],['bloom','clock',true,true],['flight','clock',true,true],['flight','show',true,false],['free','show',true,true],['shore','show',false,false],['bloom','natural',false,true],['flight','natural',true,false]])examine(...a);
  return tests;
 });
 report.checks=rows;console.table(rows);
 for(let row of rows){assert(row.maxAngle<.001);assert(row.maxF<.001);assert(row.maxShift<.18);if(row.pan)assert.equal(row.checks,5)}
 await page.evaluate(()=>{const {nav}=ART;nav.go('bloom',true);nav.weatherAt(0);ART.tick(60);nav.show();ART.tick(13.3)});
 await shot('sun');await page.evaluate(()=>ART.tick(2.6));await shot('wind');
 await page.evaluate(()=>ART.tick(4.9));await shot('meteor');await page.evaluate(()=>ART.tick(12.7));await shot('whale');
},{report:'camera',pre:'cam-',width:1400,height:788});
