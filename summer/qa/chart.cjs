// The worker and inline paths must generate byte-identical shore and rail buffers.
const check=require('./standalone.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const key=process.env.ID||'chart';
check(async({hold,page,report})=>{
  await hold(true);
  report.survey=await page.evaluate(async()=>{
    const {app,s}=ART;
    const {scene,ctx}=app;
    const spans=ctx.region.items.filter(e=>e.max===1550||e.max===182||e.max===44);
    const nodes=spans.flatMap(({obj,profile})=>[obj.geometry,profile?.far]).filter(Boolean);
    scene.traverse(o=>{
      if(o.geometry?.attributes.uv&&o.geometry.attributes.normal&&o.material?.onBeforeCompile?.toString().includes('groveDay'))nodes.push(o.geometry);
    });
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const buffers=await Promise.all(nodes.map(g=>Promise.all([g.index?.array,...Object.values(g.attributes).map(a=>a.array)].filter(Boolean).map(sha))));
    const stops=[];
    for(const name of ['汐见站','灯屿站']){
      scene.getObjectByName(name).traverse(o=>{
        const g=o.geometry;
        if(g)stops.push([o.name,g.index?.array,...Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)).map(v=>v[1].array)]);
      });
    }
    const platforms=await Promise.all(stops.map(([name,...arr])=>Promise.all([name,...arr.filter(Boolean).map(sha)])));
    const optics=app.sea.mesh.material.uniforms;
    const ocean=await Promise.all(['slopes','lens','bubbles'].map(k=>sha(optics[k].value.image.data)));
    return {ocean,platforms,baked:!!ctx.stationsBaked,prepared:!!ctx.prepared,sectors:spans.length,tiles:nodes.length-spans.length-spans.filter(e=>e.profile?.far).length,buffers};
  });
  const {prepared,sectors,tiles}=report.survey;
  console.log({prepared,sectors,tiles,platforms:report.survey.platforms.length,parallel:report.survey.baked});
  if(process.env.STATIONS)assert.equal(report.survey.baked,!process.env.NO_WORKER,'platform modelling did not overlap the download');
  assert.ok(sectors>25&&tiles>45);
  if(process.env.COMPARE){
    const ref=JSON.parse(fs.readFileSync('qa/'+process.env.COMPARE+'-chart.json','utf8')).survey;
    for(let i=0;i<ref.buffers.length;i++)assert.deepEqual(report.survey.buffers[i],ref.buffers[i],'different buffer group '+i);
    assert.equal(report.survey.buffers.length,ref.buffers.length);
    assert.deepEqual(report.survey.ocean,ref.ocean,'optical field differs');
    assert.deepEqual(report.survey.platforms,ref.platforms,'station mesh or clock changed');
    assert.equal(prepared,!process.env.NO_WORKER);
  }
},{report:key+'-chart',setup:async page=>{if(process.env.NO_WORKER)await page.addInitScript(()=>{window.Worker=undefined})}});
