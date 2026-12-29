// Matched camera routes, fixed clock and native linear rendering. Capture without UI
// from the completed buffer before the browser presents a frame.
const check=require('./standalone.cjs'),fs=require('node:fs');
const id=process.env.ID||'before';
const lens=process.env.SET||'migration';
const quality=+(process.env.Q??-1), budget=+(process.env.BUDGET??2);
const sel=process.env.TAGS?process.env.TAGS.split(','):null;
check(async ({hold,page,report,assert})=>{
 await hold(true);
 const init=await page.evaluate(([q,budget])=>{
  const {s,nav,app,prefs}=ART;
  Object.assign(s,{time:0,whaleTime:0,whaleTurn:0,solar:0,recital:0,timeScale:0,force:true,whaleStory:0,dimmer:1,flare:0,skyT:Infinity});
  nav.go('bloom',true);nav.tick(0);
  if(q>=0){prefs.quality=q;app.tuning.choose()}
  else if(s.fast){s.budget=budget;app.resize(innerWidth,innerHeight,0,[.608,.802,s.denseGPU?1:.977][budget])}
  return {q:s.quality,budget:s.budget,gpu:s.gpu,size:[frame.width,frame.height]};
 },[quality,budget]);
 console.log(id,lens,init);
 async function capture(tag,mode,pose,site,age=.01){
   if(sel&&!sel.includes(tag))return;
   const data=await page.evaluate(({tag,mode,pose,site,age})=>{
    const {s,nav,app}=ART,{camera,renderer,migration}=app;
    if(site){nav.go(site,true);ART.tick(age,false)}
    if(typeof mode==='number'){
      s.solar=mode;s.whaleSolar=mode;s.whaleStory=mode===2?34.4:0;
    }
    const t=camera.position.clone();
    if(pose){
     const [x,y,z,a,b,c,lens,local]=pose;
     const convert=(x,y,z)=>{let p=t.clone().set(x,y,z);return local?p.applyQuaternion(migration.whale.quaternion).add(migration.focus):p};
     app.aim(convert(x,y,z),convert(a,b,c),lens||58);
    }
    s.force=true;s.flare=0;
    app.paint();app.paint();
    const {calls,triangles,points}=renderer.info.render;
    const gl=renderer.getContext().getError();
    const img=renderer.domElement.toDataURL('image/jpeg',.961).split(',')[1];
    return {img,gl,tag,calls,triangles,points,programs:renderer.info.programs.length,t:+s.time.toFixed(2),solar:s.solar,mode:s.mode,pos:camera.position.toArray(),whale:migration.focus.toArray(),focus:s.zone};
   },{tag,mode,pose,site,age});
   const {img,...stats}=data;
   fs.writeFileSync('qa/'+id+'-'+tag+'.jpg',Buffer.from(img,'base64'));
   report.stats.push(stats);report.shots.push(tag);
   assert.equal(data.gl,0);assert.ok(data.calls>4&&data.triangles>4000);
 }
 const act=f=>page.evaluate(f),tick=t=>page.evaluate(t=>ART.tick(t,false),t);
 if(lens==='migration'||lens==='all'){
  await capture('hill',0,null,'bloom',1.65);
  const poses={
   side:[0,2,-77,0,0,0,42,true],
   belly:[47,-27,-47,6,-3,-1,58,true],
   profile:[39,5,-30,18,1,-4,54,true],
   eye:[28,1,-15,22,1,-8,56,true],
   brow:[61,13,17,19,0,0,46,true],
   tail:[-52,17,-21,-24,0,.3,55,true],
   fin:[11,-15,-36,6,-6,-11,53,true],
   crown:[20,40,-30,2,1,-4,65,true]
  };
  for(const [key,pose] of Object.entries(poses))await capture(key,0,pose);
  await capture('flight',0,null,'flight',.35);
  await act(()=>{const {s,nav}=ART;nav.go('bloom',true);s.time=0;s.whaleTime=0;s.whaleTurn=0;nav.show()});
  let last=0;
  for(const n of [2,6.2,9,11,12.5,14,15.7,17,19,21.3,23.5,25.8,27,28.7,30,32,34.3]){
    await tick(n-last);last=n;
    await capture('t'+Math.round(n*10));
  }
  for(const [key,pose] of Object.entries(poses).filter(([k])=>['side','profile','eye','tail'].includes(k)))await capture('n'+key,2,pose);
  await act(()=>{ART.nav.go('bloom',true);ART.nav.weatherAt(0);ART.tick(50,false)});
 }
 if(lens==='coast'||lens==='all'){
   for(const [name,pose] of Object.entries({
     panorama:[140,18,64,119,12,0,55],cliffEast:[165,6,36,142,9,18,55],cliffWest:[79,5,47,106,8,17,55],
     drift:[124,2,55,122,8,22,59],lowshore:[99,1.64,37,105,6,14,65],southern:[138,4,34,135,8,17,60],bay:[102,12,41,120,6,20,56],
     plateau:[123,21.2,1,128,6,28,65],head:[118.22,10.88,22,130,7,20,63],pines:[112.1,9,28.7,117,12,17,65],
     door:[155,8.1,-2,142,10,2,62],traverse:[106,8.23,-1.66,116,8.61,-1,65],
     spire:[138,15,41,131,11,7,56],overhead:[129,57,16,122,0,11,63],
     stern:[-29.19,1.36,15.87,-30.23,.576,17.46,49],astern:[-28.26,1.35,14.632,-30.32,.67,17.64,63],
     lip:[-23,1.23,12.79,-22.71,.043,15.04,55],reeds:[-18.44,1.47,16.91,-21,.06,14.01,67],
     tide:[-24.3,2.49,9.25,-26.91,.3,14.13,66],ebbing:[-27.1,1.721,12.3,-28.82,.35,13.82,57],
     sandbar:[-28.4,1.79,14.08,-27,.4,22,65],heel:[-24.3,1.34,18.3,-25.91,.29,21.71,58],
     tideFar:[-36,2.38,11.24,-28,.66,14.71,56]
   }))await capture(name,0,pose,name==='door'||name==='traverse'?'tunnel':'shore',.21);
 }
 if(lens==='sail'||lens==='all'){
  await act(()=>{const {nav,s}=ART;nav.go('shore',true);nav.go('sail',true);ART.tick(.21,false);nav.doAction(0)});
  let last=0;
  for(const n of [1,3,7,11,15,19,25,27,32,36,41,47,55,59,61,74,79,89,97,101]){
   await tick(n-last);last=n;await capture('helm'+n,0);
  }
  await capture('blue',0,null,'dive',1.14);
  await act(()=>ART.nav.doAction(0));await tick(3);await capture('sing',0);await tick(6);await capture('water',0);
 }
 if(lens==='island'||lens==='all'){
  for(const site of ['bloom','tunnel','forest','glade','ruin','station','shore','pier','garden','torii','isle','beacon','cabin']){
   await capture(site,0,null,site,.32);
   if(['glade','forest','torii','tunnel','garden'].includes(site))await capture(site+'N',2);
  }
  for(const [name,pose] of Object.entries({
   aisle:[102,7.86,-1.46,119,8.4,-.8,71],amber:[117.2,7.83,-1.4,120,7.93,-2.4,52],top:[103,22,-1,117,19,2,68],
   turn:[129,8,-1.68,145,8.78,2.4,71],glow:[119.8,7.86,-1.2,124.9,11,2,64],bridge:[10,8,0,44,6.5,4,62],
   gate:[22,1.97,373,10,4,392,58],shallows:[19,1.6,376,16,-.15,379,64],sand:[-25,2,12,-27,0,17,66],
   harbour:[14,21,287,13,15,321,64],cliff:[140,18,64,119,12,0,55],inlet:[38,7,32,18,6,-5,68]
  })){await capture(name,0,pose,['gate','shallows'].includes(name)?'torii':['aisle','amber','turn','glow'].includes(name)?'tunnel':'shore',.25)}
 }
 assert.ok(report.stats.length>0);console.log('checked',report.stats.length,'views');
},{width:1440,height:810,pre:id+'-',report:id+'-'+lens});
