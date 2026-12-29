// Capture source footprints for the predictive garden worker and compare
// every generated planting batch with the synchronous path.
const check=require('./standalone.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const id=process.env.ID||'plots';
check(async({page,report,hold})=>{
 await hold(true);
 const {land,stats}=await page.evaluate(async()=>{
   const {app,nav,s}=ART,ctx=app.ctx;
   const boundary=ctx.obstacles.findIndex(o=>o[0]===-.963&&o[1]===-122.96);
   const land=ctx.obstacles.slice(0,boundary);
   nav.go('bloom',true);Object.assign(s,{time:0,solar:0,force:true});
   nav.tick(0);app.paint();
   const rows=[];
   app.scene.getObjectByName('花信坡').traverse(o=>{
     const g=o.geometry;
     if(!g?.index||!o.name)return;
     if(!/^(?:樟树林|常绿林|长夏 · |樟树 · |林泉|滨玫瑰|波斯菊|紫阳花|朝颜|法兰西菊|野青茅|狗尾草|蔓长春花|芒)/.test(o.name))return;
     const a=g.attributes,seq=[g.index.array,...Object.values(a).filter(q=>!q.isInterleavedBufferAttribute).map(q=>q.array)];
     if(a.root?.data?.array&&g.instanceCount)seq.push(a.root.data.array.slice(0,g.instanceCount*10));
     rows.push([o.name,seq]);
   });
   const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(x=>x.toString(16).padStart(2,'0')).join('');
   const meshes=await Promise.all(rows.map(async ([n,arrays])=>[n,await Promise.all(arrays.map(digest))]));
   const stats={prepared:!!ctx.prepared,plants:!!ctx.planted,boundary,collision:await digest(new Float64Array(ctx.obstacles.flat())),meshes};
   return {land,stats};
 });
 if(process.env.BAKE&&stats.boundary>50)fs.writeFileSync('src/footprints.json',JSON.stringify(land)+'\n');
 report.grove=stats;
 console.log('footprints',stats.boundary,'batches',stats.meshes.length,'worker',stats.plants);
 assert.ok(stats.boundary>50&&stats.meshes.length>68);
 if(process.env.COMPARE){
    const prior=JSON.parse(fs.readFileSync('qa/'+process.env.COMPARE+'-grove.json','utf8')).grove;
    assert.equal(stats.collision,prior.collision);
    for(let j=0;j<prior.meshes.length;j++)assert.deepEqual(stats.meshes[j],prior.meshes[j],prior.meshes[j][0]);
    assert.equal(stats.meshes.length,prior.meshes.length);
    assert.equal(stats.plants,!process.env.NO_WORKER);
 }
},{report:id+'-grove',setup:async page=>{if(process.env.NO_WORKER)await page.addInitScript(()=>{window.Worker=undefined})}});
