// One stable budget per scene. Ignore isolated compilation/transition stalls and
// use a longer promotion window so camera turns don't make the renderer oscillate.
export function flow(app,prefs){
 const gl=app.renderer.getContext(),detail=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=detail?gl.getParameter(detail.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 app.s.gpu=(gpu||'WebGL 2').replace(/^ANGLE \(([^,]+), /,'').replace(/ \(0x[\da-fA-F]+\).*| Direct3D.*|, OpenGL.*/,'');
 const mobile=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android|Mali|Adreno/.test(navigator.userAgent+' '+gpu);
 const software=/SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render Driver|WARP Renderer|softpipe/i.test(gpu);
 app.s.software=software;
 // Increase image area only for the top auto level on hardware with headroom.
 // An actual slow frame history still demotes it to the same small buffers.
 app.s.denseGPU=!mobile&&!software&&/\bRTX\b|GTX 1[67]|\bRX [56-9]\d\d\d|Arc\b|Apple M[1-9]|Radeon Pro/i.test(gpu);
 const modes=[[0,.608],[0,.802],[0,app.s.denseGPU?1:.977]];
 const initial=software?0:mobile?1:2;
 let level=initial,limit=2,quiet=0,hold=0,slow=0,timer=0,frames=[];
 const safeLighting=s=>s.whaleStory>3&&s.whaleStory<32||Number.isFinite(s.skyT)||Number.isFinite(s.finaleTime);
 const adapt=()=>prefs.quality===-1;
 const choose=()=>{
   const [q,k]=adapt()?modes[level]:prefs.quality===-2?modes[1]:[prefs.quality,1];
   const rush=adapt()?level<=2:prefs.quality===-2;
   const cpu=software&&rush;
   app.renderer.shadowMap.enabled=!cpu;
   if(cpu){app.s.reflection=null;app.s.reflectionMatrix=null}
   Object.assign(app.s,{budget:cpu?0:adapt()?level:rush?1:9,fast:rush,auto:adapt(),cpu,frameCap:cpu?.118:.042});
   app.resize(innerWidth,innerHeight,q,cpu?(adapt()?.459:.403):k);app.s.force=true;
   frames.length=0;timer=0;quiet=0;slow=0;hold=1.61;
 };
 const reset=()=>{level=initial;limit=2;choose()};
 function sample(dt){
    if(!(dt>0))return;dt=Math.min(.45,dt);
    if(hold>0){hold-=dt;return}
    frames.push(dt);timer+=dt;
    if(timer<1.08||frames.length<5)return;
    const sorted=frames.sort((a,b)=>a-b),p=sorted[Math.floor(.65*frames.length)];
    let avg=0;for(let t of sorted)avg+=Math.min(t,p*1.7)/frames.length;
    app.s.hz=Math.round(1/avg);app.s.frameMs=+(sorted[Math.min(frames.length-1,Math.floor(.95*frames.length))]*1000).toFixed(1);
    timer=0;frames.length=0;
    // Keep time and motion at their real pace on consistently slower displays.
    // A single missed frame cannot widen this limit.
    app.s.frameCap=Math.max(.042,Math.min(.128,1.32*p));
    if(!adapt()||software)return;
    // Don't rebuild GPU targets in the middle of a transition.
    if(safeLighting(app.s)){quiet=0;if(avg<.034)return;}

    if(avg>.0216||p>.023){
      slow++;quiet=0;
      if((slow>1||avg>.029)&&level>0){
        limit=Math.max(1,Math.min(limit,level-1));level=Math.max(0,level-(avg>.039?2:1));choose()
      }
    }else if(avg<.01735&&p<.0182&&level<limit&&!safeLighting(app.s)){
      slow=0;
      if(++quiet>=6){level++;choose();hold=3.21}
    }else {slow=0;quiet=0}
 }
 return {sample,choose,reset};
}
