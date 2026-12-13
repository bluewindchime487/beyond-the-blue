const check=require('./standalone.cjs');
check(async({page,shot,get,key,click,hold,tick,jump,assert})=>{
 await shot('home');
 console.log('open',await get());
 await click('#mapBtn',617);await shot('map');
 await click('#isleList [data-site="garden"]',842);await shot('garden');await key('e');await shot('ring',997);
 await key('Escape');await page.waitForTimeout(236);
 await key('m');await page.waitForTimeout(485);await click('[data-go="soda"]',899);
 await shot('soda');await click('[data-hint=drink]',730);await shot('bottles');await click('[data-flavor="4"]',188);await key('e');await shot('tray',1779);
 await key('e');await shot('pop',860);await key('e');await shot('open',586);await key('r');await page.waitForTimeout(892);
 console.log('drink',await get());
 await key('t');await shot('time',250);await click('[data-solar="2"]',2453);await shot('dark');await key('j');await shot('journal',549);
 await key('Escape');await key('/');await shot('settings',561);await key('Escape');
 await key('m');await page.waitForTimeout(475);await click('[data-site=sail]',743);await shot('ship',870);await key('e');await shot('follow',1417);await key('r');await shot('shore',777);
 await key('m');await page.waitForTimeout(482);await click('[data-site=station]',1131);await key('e');await shot('rail',732);
 const u=await get();assert.equal(u.mode,'cabin');assert(u.voice);
 console.log('cabin',u);
},{report:'accept'});
