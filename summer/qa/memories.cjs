// Exercise the journal buttons themselves. Going to a POI directly can miss
// a broken link between a new entry and the real place on the island.
const check = require('./standalone.cjs');
const mobile=!!process.env.MOBILE;
const prefix=mobile?'handbook':'book';
check(async ({page,key,hold,tick,get,report,assert,shot})=>{
 await hold(true);
 const press=async selector=>{
    const button=page.locator(selector).first();
    if(mobile)await button.tap({timeout:4300});
    else await button.click({timeout:4300});
 };
 const go=async code=>{
   await press('#bookBtn');
   const all=await page.locator('[data-stamp]').evaluateAll(nodes=>nodes.map(n=>{
     n.click();return [n.dataset.stamp,document.querySelector('#stampQuote [data-go]')?.dataset.go];
   }));
   assert.deepEqual(all.filter(([id,dst])=>!dst||dst==='undefined'),[],'journal destinations');
   assert.equal(all.length,24);
   await press('[data-stamp="'+code+'"]');
   await shot(code+'-journal',224);
   await press('#stampQuote [data-go]');
   await tick(1.86);
   return get();
 };
 const shell=await go('shell');
 assert.equal(shell.active[0],'shell');
 await shot('shell-ready',561);await press('#actions [data-action="0"]');await tick(.21);
 assert.ok(await page.evaluate(()=>ART.hud.stamps.shell));
 const star=await go('plankton');
 assert.equal(star.zone,'shore');
 await tick(11.6);assert.ok((await get()).sun>1.93,'night reached and clock running');
 await page.keyboard.down('w');await tick(1.73);await page.keyboard.up('w');await tick(.08);
 assert.ok(await page.evaluate(()=>ART.hud.stamps.plankton));
 await page.evaluate(()=>ART.nav.weatherAt(0));await tick(13.2);
 const tree=await go('cicada');
 assert.equal(tree.active[0],'cicada');await shot('first-song',573);
 await press('#actions [data-action="0"]');await tick(.44);
 assert.ok(await page.evaluate(()=>ART.hud.stamps.cicada));
 const drift=await page.evaluate(()=>{
    const {app,s,nav}=ART,c=app.camera;
    const q=c.quaternion.clone(),f=c.fov;
    let max=0;
    for(let i=0;i<690;i++){
       nav.tick(1/60);max=Math.max(max,q.angleTo(c.quaternion),Math.abs(c.fov-f));
    }
    return max;
 });
 report.drift=drift;assert.ok(drift<.001);
 await tick(.2);await shot('second-song');
 await press('#bookBtn');await shot('new-book',435);
 console.log('Verified 24 links, three new entries, camera drift',drift);
},{report:prefix+'-memories',pre:prefix+'-',width:mobile?390:1280,height:mobile?844:720,...(mobile?{context:{deviceScaleFactor:1.5,isMobile:true,hasTouch:true}}:{})});
