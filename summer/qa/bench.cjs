const check=require('./standalone.cjs');
const name=process.env.ID||'profile';
check(async({page,hold,report,assert})=>{
 await hold(true);
 const list=JSON.parse(process.env.TRIALS||'[["bloom",2],["bloom",0],["garden",1],["cabin",1]]');
 for(const [site,quality,sun=0,mul=1] of list){
   const result=await page.evaluate(async([site,q,light,mul])=>{
     const {app,s,nav}=ART,{renderer:r,scene,camera}=app;
     const gl=r.getContext();nav.go(site,true);s.solar=light;
     ART.tick(.11,false);
     app.resize(innerWidth,innerHeight,q,mul);
     const fps=[],cpu=[],polys=[],draws=[];
     const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     for(let i=0;i<6;i++){ART.tick(.016667);await next()}
     const px=new Uint8Array(4);
     let start=performance.now(),last=start,frames=0;
     while(frames<93&&performance.now()-start<1930){
       const before=performance.now();ART.tick(.016667);
       cpu.push(performance.now()-before);polys.push(r.info.render.triangles);draws.push(r.info.render.calls);
       await next();
       let t=performance.now();fps.push(t-last);last=t;frames++;
     }
     const renderTime=last-start;
     const samples=[];let pass=0,previous=r.render;
     const old=[];
     if(site==='bloom'||site==='garden'||site==='cabin'||site==='tunnel'){
      r.render=function(scene,c){pass++;return previous.apply(this,arguments)};
      let group=(obj)=>{let path=[];let z=obj;while(z&&z!==scene){if(z.name)path.unshift(z.name);if(z.parent===scene&&!path.length)path.unshift('root '+scene.children.indexOf(z));z=z.parent}
      return path.join(' ').slice(0,58)||'unlabelled'};
      scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;
        let g=o.geometry;
        for(let hook of ['onBeforeRender','onBeforeShadow']){
          const fn=o[hook];old.push({o,hook,fn});
          o[hook]=function(...a){
            fn?.apply(o,a);g=o.geometry;
            const n=Math.min(g.index?.count||g.attributes.position?.count||0,g.drawRange.count)*(g.isInstancedBufferGeometry?g.instanceCount:(o.isInstancedMesh?o.count:1));
            samples.push([group(o),hook.endsWith('ow')?'S':a[2]===camera?'M':'R',Math.round(n/(o.isMesh?3:1))]);
          }
        }
      });
      s.force=true;app.paint();
      for(let {o,hook,fn}of old)o[hook]=fn;
      r.render=previous;
     }
     const keys={};
     for(const [item,pass,n]of samples){
       let nm=item.replace(/ · \d+$/,'');keys[nm]??=[0,0,0,0];
       const d=keys[nm];d[0]+=n;d[pass==='S'?1:pass==='M'?2:3]+=n;
     }
     let rows=Object.entries(keys).sort((a,b)=>b[1][0]-a[1][0]);
     const ave=x=>Math.round(x.reduce((a,b)=>a+b,0)/x.length),perc=(x,v)=>+x.sort((a,b)=>a-b)[Math.floor(x.length*v)].toFixed(1);
     return {site,q,w:r.domElement.width,h:r.domElement.height,avgHz:+(1000*frames/renderTime).toFixed(1),n:frames,p50ms:perc(fps,.5),p95ms:perc(fps,.95),cpu:perc(cpu,.5),polys:ave(polys),calls:ave(draws),gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),top:rows.slice(0,35),gl:gl.getError()};
   },[site,quality,sun,mul]);
   report.stats.push(result);const {top,gpu,...m}=result;console.log(m);if(process.env.SHOW)console.log(top.slice(0,13));
   assert.equal(result.gl,0);
 }
},{width:1600,height:1000,context:{deviceScaleFactor:1.6},report:name});
