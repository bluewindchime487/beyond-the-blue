const check=require('./standalone.cjs');
check(async({page,shot,jump,report,tick,hold,assert,get})=>{
 const tap=async(q,delay=500)=>{await page.locator(q).first().tap();await page.waitForTimeout(delay)};
 const bounds=async ()=>page.evaluate(()=>{
   const bs=s=>Array.from(document.querySelectorAll(s),a=>{let r=a.getBoundingClientRect();return [a.dataset.site||a.id,r.left,r.top,r.right,r.bottom]});
   const table=bs('#atlas .pin'),overlaps=[];
   for(let a of table)for(let b of table)if(a[0]<b[0]&&a[3]>b[1]&&a[1]<b[3]&&a[2]<b[4]&&a[4]>b[2])overlaps.push(a[0]+'/'+b[0]);
   return [overlaps,bs('#atlas,#panel,#isleList')];
 });
 await shot('opening');
 await tap('#mapBtn');await shot('islands');
 console.log('map',JSON.stringify(await bounds()));
 await tap('#atlas [data-site=garden]',1730);await shot('garden');
 await tap('[data-hint=garden]',1020);await shot('chime');
 await tap('#bookBtn');await shot('book');await tap('[data-stamp=soda]',184);await tap('#stampQuote [data-go=soda]',1146);
 await tap('[data-hint=drink]',1000);await shot('shop');await tap('[data-flavor="3"]',220);
 await tap('[data-hint=buy]',1802);await shot('take');await tap('[data-hint=buy]',900);await tap('[data-hint=buy]',835);await shot('pop');await tap('[data-hint=close]');
 await tap('#helpBtn');await shot('settings');await tap('[data-close]');
 await tap('#mapBtn');await tap('#atlas [data-site=dive]',1485);await shot('dive');
 await page.setViewportSize({width:844,height:390});await shot('wide',760);await tap('#mapBtn');await shot('wide-map');
 console.log('wide-map',JSON.stringify(await bounds()));
 await tap('#isleList [data-site=bloom]',1900);await shot('wide-home');await tap('#bookBtn');await shot('wide-book');
 await tap('[data-close]');await tap('#timeBtn');await shot('wide-menu');
 console.log('done',await get());
},{pre:'t-',report:'touch',context:{hasTouch:true,isMobile:true,deviceScaleFactor:1.6},width:390,height:844});
