import {createWorld} from './world.js';
import {compose} from './journey.js';
import {createSound} from './sound.js';
import {kiosk} from './interface.js';
const $=key=>document.getElementById(key);
const screen=$('world'),curtain=$('curtain'),load=curtain.querySelector('.loadTrack');
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const qa=new URLSearchParams(location.search).get('qa');
async function progress(p){
 const text=p<12?'迎着海风出发':p<32?'风起云涌':p<49?'铺开群岛':p<72?'接上海上铁道':p<87?'让山野开满花':p<94?'点亮车窗':'晴屿桥 · 夏日始发';
 $('loadingText').textContent=text;
 load.setAttribute('aria-valuenow',p);load.firstElementChild.style.width=p+'%';
 await next();await next();
}
function failure(err){
 console.error(err.stack||err);
 curtain.classList.remove('away');curtain.setAttribute('aria-hidden','false');
 $('hud').inert=true;$('failure').hidden=false;$('loadingText').hidden=load.hidden=true;
}
async function launch(){
 let lost=false;
 screen.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;failure(new Error('WebGL context lost'));
 });
 screen.addEventListener('webglcontextrestored',()=>location.reload());
 await progress(5);
 const w=await createWorld(screen,progress);
 const {state:s,renderer}=w,gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 if(!renderer.capabilities.isWebGL2)throw new Error('WebGL 2 required');
 const info=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'';
 const software=/SwiftShader|llvmpipe|Microsoft Basic Render/i.test(info);
 const mobile=matchMedia('(pointer:coarse)').matches&&Math.min(innerHeight,innerWidth)<961;
 const fastGPU=/RTX [2-6][0-9]{3}|Radeon RX [6-9]\d{3}|Apple M[2-9].*(Pro|Max|Ultra)/i.test(info);
 const preferred=software?0:mobile||/Intel.*UHD|HD Graphics/.test(info)?1:fastGPU&&renderer.capabilities.maxTextureSize>=8192?3:2;
 let choice=-1,autoLevel=preferred,scale=software?.73:1;
 let frames=0,cost=0,wait=70,last=0,awake=0,refresh=false;
 const clean=()=>{awake=72};
 const wake=()=>{last=0;clean();frames=cost=0;wait=35};
 const resize=()=>{refresh=true;wake()};
 const engine={wake,dirty:clean,resize,quality:()=>choice,setQuality(q){choice=q;if(q===-1){autoLevel=preferred;scale=software?.73:1}resize()}};
 function layout(){
  const q=choice===-1?autoLevel:choice;
  w.resize(innerWidth,innerHeight,q,choice===-1?scale:1);
  refresh=false;
 }
 const tour=compose(w);w.tour=tour;
 const sound=createSound();
 Object.assign(s,{rate:1,paused:false,scrub:false});
 layout();
 // Train interior and platform use a few extra GPU programs. Warm them before the opening dissolve.
 s.cabin=true;w.view(w.line.station,0,0,-32,6,43,4.9,39);
 await progress(94);
 Object.assign(s,{cabin:false,travel:0,time:0,solar:0,force:true});w.setTrack();
 tour.setMode('follow');w.paint();sound.update(s);
 const ui=kiosk(w,sound,engine);
 await progress(100);
 window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',wake);
 window.addEventListener('pageshow',wake);
 if(lost)return;
 if(innerWidth/innerHeight!==w.camera.aspect){layout();tour.focus(0,true);w.paint()}
 document.body.classList.remove('launch');$('hud').inert=false;
 curtain.classList.add('away');curtain.setAttribute('aria-hidden','true');
 document.body.dataset.ready='yes';
 function adapt(dt){
  if(choice>=0||s.paused||s.scrub||document.hidden)return;
  if(wait>0){wait--;return}
  cost+=Math.min(dt,.15);frames++;
  if(cost<2.15&&frames<142)return;
  const avg=cost/frames;
  if(avg>1/(autoLevel===3?40:33)&&autoLevel>0){
   autoLevel--;resize();wait=106;
  }else if(avg>1/20&&autoLevel===0&&scale>.7){
   scale=.68;resize();wait=166;
  }
  cost=frames=0;
 }
 function frame(ms){
  if(lost)return;
  requestAnimationFrame(frame);
  if(document.hidden||ui.isFrozen()){last=0;return}
  if(refresh)layout();
  if(s.paused&&awake<=0&&!s.force&&tour.walk.keys.size===0&&tour.walk.pad.lengthSq()===0){last=0;return}
  let elapsed=last?(ms-last)/1000:1/60;last=ms;
  const dt=Math.min(.075,Math.max(0,elapsed));
  awake=Math.max(0,awake-1);adapt(elapsed);ui.time(dt);
  tour.advance(dt);w.paint();sound.update(s);ui.update();
 }
 if(qa)globalThis.app=Object.assign(w,{ui,engine,sound,software});
 if(qa!=='1')requestAnimationFrame(frame);
}
launch().catch(failure);
