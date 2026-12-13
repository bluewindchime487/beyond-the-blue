import {flow} from './flow.js';
import {createWorld} from './world.js';
import {traveller} from './traveller.js';
import {onScreen,loadPrefs,isTouch} from './notebook.js';
import {wireInput} from './input.js';
import {makeMusic} from './music.js';
const $=s=>document.querySelector(s);
const canvas=$('#frame'),loader=$('#loader'),label=$('#loading'),bar=$('.loadline i');
let canceled=false;
const waitFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const names=[[5,'等候第一声蝉鸣'],[14,'铺开海上的铁道'],[23,'把阳光交给海浪'],[34,'循着海风找鲸'],[50,'点亮纸灯笼'],[62,'沿石阶走进树荫'],[79,'等花开满山坡'],[95,'正在准备光影'],[100,'风从海上来了']];
async function progress(n){
 label.textContent=names.find(x=>x[0]>=n)?.[1]||'夏天到了';
 const scene=Math.round(.6*n);
 bar.dataset.scene=scene;
 bar.style.width=(Number(bar.dataset.assets||0)+scene)+'%';await waitFrame();
}
function failed(e){
 canceled=true;
 console.error(e);
 $('#error').hidden=false;loader.hidden=true;
 $('#error p').textContent=e?.message?.includes('WebGL')?'没有连接到 WebGL。请在支持硬件加速的新版 Edge 或 Chrome 中打开。':'场景未能加载完毕。请检查文件是否完整，然后重新打开。';
}
async function main(){
 const prefs=loadPrefs();
 if(prefs.controls==='touch'||prefs.controls!=='mouse'&&isTouch)document.body.classList.add('touch');
 const music=makeMusic();
 music.set(prefs.sound);
 await progress(1);
 music.prepare();
 const app=await createWorld(canvas,progress,{boom:(...args)=>music.boom(...args)});
 const hud=onScreen(app,music,prefs),nav=traveller(app,music,hud,prefs),input=wireInput(app,nav,hud,prefs,music);
 const s=app.s;
 const tuning=flow(app,prefs);app.tuning=tuning;
 const adjust=tuning.choose;
 adjust();hud.cursor();hud.init(nav,input);await progress(81);
 let resizeId=0;
 window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(()=>{adjust();if(hud.paused)app.paint()},89)});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed(new Error('WebGL context lost'))});
 const test=location.hash==='#atelier';
 let freeze=false;
 nav.tick(0);
 // Submit actual draw calls behind the loading screen. This also warms
 // depth, reflection, post, meteor trails and the two whale materials.
 const initial={solar:s.solar,whaleStory:s.whaleStory,whaleSolar:s.whaleSolar,flowerWind:s.flowerWind};
 Object.assign(s,{preflight:true,solar:1.58,whaleStory:17.4,whaleSolar:1.314,flowerWind:1,force:true});
 await app.prepare();await progress(93);
 app.paint();await progress(95);
 await app.prime();await progress(97);
 Object.assign(s,initial,{preflight:false,force:true});
 nav.tick(0);app.paint();await progress(99);
 // Warm HUD layout and let the outstanding draws finish before the reveal.
 hud.sync();document.body.classList.add('priming');
 canvas.focus({preventScroll:true});
 // Let the compositor allocate the layers behind the fading cover as well.
 loader.style.opacity='.996';
 app.paint();await progress(99);
 await document.fonts.ready;
 for(let i=0;i<(s.mobile?1:5);i++){app.paint();await waitFrame()}
 await progress(100);
 hud.cursor();document.body.classList.replace('priming','ready');loader.style.opacity='0';loader.style.pointerEvents='none';
 setTimeout(()=>loader.hidden=true,1030);
 let last=performance.now(),reports=0,nextUI=-1,unfocused=0,carry=0;
 const resetTiming=()=>{last=performance.now();unfocused=carry=0};
 window.addEventListener('blur',()=>{unfocused=performance.now()});
 window.addEventListener('focus',resetTiming);
 document.addEventListener('visibilitychange',resetTiming);
 const draw=(dt,paint=true)=>{
   input.step(dt);
   const n=Math.max(1,Math.ceil(dt*53));
   for(let i=0;i<n;i++)nav.tick(dt/n,i===n-1);
   if(paint){app.paint();reports++}
   if(nextUI<=s.time||!paint){hud.sync();nextUI=s.time+.081}
 };
 function frame(now){
   if(canceled)return;
   const delta=Math.max(.0,(now-last)*.001);
   if(!document.hidden&&!hud.paused&&!freeze){
      const background=unfocused&&now-unfocused>1600&&!document.hasFocus()&&!document.fullscreenElement;
      if(delta<(background?.076:prefs.quality<0?.00925:0)){requestAnimationFrame(frame);return}
      if(!background)tuning.sample(delta);
      // Catch up gradually on isolated long frames instead of jumping the
      // eye and nearby petals in one update.
      const dt=background?Math.min(.1,delta):Math.min(s.frameCap,delta+Math.min(.0035,carry));
      carry=background?0:Math.min(.075,Math.max(0,carry+delta-dt));
      draw(dt);
   }
   last=now;
   requestAnimationFrame(frame);
 }
 if(test)window.ART={app,s,nav,input,hud,prefs,music,get frames(){return reports},
   hold(value){freeze=value;last=performance.now()},
   tick(seconds,render=true){
    let frames=Math.round(seconds*60);for(let i=0;i<frames;i++)nav.tick(1/60,i===frames-1);
    if(render){app.paint();reports++}
    hud.sync();last=performance.now();
   }};
 requestAnimationFrame(frame);
}
main().catch(failed);
