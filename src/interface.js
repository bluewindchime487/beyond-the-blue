import {createPost} from './post.js';
import {gestures} from './interact.js';
import {limit,mod} from './core.js';
const id=k=>document.getElementById(k),all=q=>[...document.querySelectorAll(q)];
const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const attr=(el,key,v)=>{if(el.getAttribute(key)!==v+'')el.setAttribute(key,v)};
const icon=(el,name,text,hint)=>{
 el.querySelector('use').setAttribute('href','#'+name);el.setAttribute('aria-label',text);el.dataset.tip=hint||text;
};
const mark=(elements,predicate)=>elements.forEach(el=>attr(el,'aria-pressed',predicate(el)));
const fmt=n=>String(n).padStart(2,'0');
export function kiosk(world,sound,engine){
 const {state:s,tour,line,paint,renderer}=world;
 const {dirty,quality,setQuality}=engine;
 const body=document.body,hud=id('hud'),cam=renderer.domElement;
 const routes=id('landmarks'),progress=id('progress'),track=id('timeline'),sun=id('sun');
 let shown='',immersive=false,contentTimer=0,frozen=false,cyclic=false,sunPhase=0,soundMode='off';
 let lastView='',awayAt=performance.now()+5500;
 function activity(){
  awayAt=performance.now()+5300;
  if(body.classList.contains('silent'))body.classList.remove('silent');
 }
 for(let e of ['pointermove','pointerdown','keydown','wheel','focusin'])document.addEventListener(e,activity,{passive:true,capture:true});
 let last=-1,lastSkip=-1,lastDrag=false,lastClock=-1,still='';
 function toast(value,ms=2040){
  clearTimeout(contentTimer);const note=id('toast');note.classList.remove('in');
  if(!value)return;
  put(note,value);note.classList.add('in');contentTimer=setTimeout(()=>note.classList.remove('in'),ms);
 }
 const anchors=line.stops;
 const nearest=(m)=>anchors.reduce((i,a,j)=>Math.abs(line.delta(a.s,m))<Math.abs(line.delta(anchors[i].s,m))?j:i,0);
 const locate=()=>anchors[nearest(s.track)];
 function showSettings(name=''){
  shown=name===shown?'':name;
  id('options').hidden=shown!=='options';id('route').hidden=shown!=='route';
  attr(id('preferences'),'aria-expanded',shown==='options');attr(id('place'),'aria-expanded',shown==='route');
  id('skip').hidden=s.mode!=='cinema'||shown!=='';
  if(shown==='options'&&!id('manual').open)id('options').scrollTop=0;
 }
 for(let a of all('[data-close]'))a.onclick=()=>showSettings();
 document.addEventListener('pointerdown',e=>{
  if(!shown||e.target.closest('.panel,#place,#preferences')||e.target===cam)return;
  showSettings();
 },true);
 id('preferences').onclick=()=>showSettings('options');
 id('place').onclick=()=>showSettings('route');
 id('manual').addEventListener('toggle',()=>{if(id('manual').open)id('options').scrollTop=id('options').scrollHeight});
 function toggle(hide=!immersive){
  immersive=hide;showSettings();activity();hud.inert=hide;body.classList.toggle('hidden',hide);toast('');
  if(!hide)update();
  if(hide){cam.focus({preventScroll:true});if(!still)toast('轻点画面或按 H 唤回界面',1560);still='seen'}
  pads?.cursor();
 }
 id('immerse').onclick=()=>toggle(true);
 function fullscreenUI(){
  const now=document.fullscreenElement||document.webkitFullscreenElement;
  const text=now?'退出全屏':'全屏';icon(id('full'),now?'exit':'enter',text,text+'  F');engine.resize();
 }
 async function full(){
  const el=document.documentElement,open=el.requestFullscreen||el.webkitRequestFullscreen,exit=document.exitFullscreen||document.webkitExitFullscreen;
  if(!open){toggle(true);return}
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await exit.call(document);
   else await open.call(el);
  }catch(e){toast('浏览器限制了全屏，可按 H 隐藏界面')}
 }
 for(let e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,fullscreenUI);
 if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled){
  icon(id('full'),'watch','隐藏界面');id('full').onclick=()=>toggle(true);
 }else id('full').onclick=full;
 function syncAudio(mode,notice=true){
  if(!sound.set(mode)){toast('当前浏览器无法开启声音');return}
  soundMode=mode;
  const button=id('audio');
  const [name,next,text]={
   off:['muted','打开配乐','已静音'],
   music:['music','只听海风','海风与配乐'],
   nature:['waves','静音','海风与车轮']
  }[mode];
  icon(button,name,next,next+'  M');button.classList.toggle('lit',mode!=='off');
  mark(all('[data-audio]'),b=>b.dataset.audio===mode);
  if(notice)toast(s.paused&&mode!=='off'?'继续行车后响起 · '+text:text,1640);
 }
 function audioNext(){syncAudio(({off:'music',music:'nature',nature:'off'})[soundMode])}
 id('audio').onclick=audioNext;
 for(let el of all('[data-audio]'))el.onclick=()=>syncAudio(el.dataset.audio,false);
 function pause(p=!s.paused){
  s.paused=p;activity();icon(id('pause'),p?'playmark':'pausemark',p?'继续':'暂停',(p?'继续':'暂停')+'  空格');
  sound.update(s);dirty()
 }
 id('pause').onclick=()=>pause();
 const post=createPost(cam,()=>{s.force=true;paint()},locate,f=>{
  frozen=f;showSettings();toast('');
  sound.update(f?{...s,paused:true}:s);engine.wake()
 },toast);
 id('capture').onclick=post.take;
 function setCycle(on){
  cyclic=on;attr(id('cycle'),'aria-checked',on);
  if(on)sunPhase=Math.acos(limit(1-s.solar,-1,1));
 }
 function adjust(n){
  setCycle(false);s.solar=limit(n,0,2);s.force=true;dirty();update();
 }
 sun.oninput=()=>adjust(+sun.value/100);
 for(let el of all('[data-hour]'))el.onclick=()=>adjust(+el.dataset.hour);
 id('cycle').onclick=()=>setCycle(!cyclic);
 for(let el of all('[data-rate]'))el.onclick=()=>{
  s.rate=+el.dataset.rate;mark(all('[data-rate]'),b=>+b.dataset.rate===s.rate);dirty();
 };
 for(let el of all('[data-level]'))el.onclick=()=>{
  setQuality(+el.dataset.level);mark(all('[data-level]'),b=>+b.dataset.level===quality());
 };
 const modes=['follow','cabin','cinema','free'],cs=all('[data-cam]');
 function active(){
  activity();
  mark(cs,b=>b.dataset.cam===s.mode);body.dataset.camera=s.mode;
  id('skip').hidden=s.mode!=='cinema'||!!shown;
  if(s.mode!=='cinema')body.classList.remove('noCursor');
 }
 function switchTo(m,hint=true){
  showSettings();
  pads?.clean();tour.setMode(m);active();dirty();update();
  if(!hint)return;
  const touch=matchMedia('(pointer:coarse),(hover:none)').matches;
  const notes=touch?
   {follow:'滑动环顾 · 双指缩放',cabin:'滑动环顾车厢 · 双击回到窗边',cinema:'自动运镜 · 双击切换下一镜',free:'左手移动 · 右手环顾 · 箭头升降'}:
   {follow:'拖动环顾 · 滚轮缩放 · 双击复位',cabin:'拖动环顾车厢 · 双击回到窗边',cinema:'自动运镜 · 双击切换下一镜',free:'WASD 移动 · 拖动环顾 · Q E 升降 · Shift 加速'};
  if(!immersive)toast(notes[m],m==='free'?4150:2080);
 }
 function reset(){
  if(s.mode==='cinema'){tour.nextShot();dirty();update()}
  else switchTo(s.mode,false);
 }
 cs.forEach(el=>el.onclick=()=>switchTo(el.dataset.cam));
 id('skip').onclick=reset;
 function seek(m){
  if(s.mode==='free'||s.mode==='follow')tour.home();
  tour.seek(m);active();dirty();update();
 }
 const waypoints=anchors.map(({name,en,s:pos},k)=>{
  const el=document.createElement('button');
  el.innerHTML='<i></i><b>'+name+'</b><small>'+en+'</small><span>'+fmt(k+1)+'</span>';
  el.onclick=()=>{showSettings();seek(pos);cam.focus({preventScroll:true})};
  routes.append(el);
  return el;
 });
 for(let pos of [...anchors.map(a=>a.s),line.length]){
  const dot=document.createElement('i');dot.className='port';dot.style.left=(100*pos/line.length)+'%';progress.append(dot);
 }
 function preview(e){
  if(!e.isPrimary)return;
  const rect=progress.getBoundingClientRect(),x=limit(e.clientX-rect.left,0,rect.width);
  const dist=x/rect.width*line.length,near=anchors[nearest(dist)];
  const bubble=id('balloon');bubble.hidden=false;
  bubble.style.left=limit(x,48,rect.width-48)+'px';
  put(bubble,near.name+' · '+(dist*.001).toFixed(2)+' km');
 }
 function move(){
  const dist=+track.value/10000*line.length;
  const near=anchors[nearest(dist)].s;
  const t=s.scrub&&Math.abs(line.delta(dist,near))<line.length*5/progress.offsetWidth?near:dist;
  seek(t);
 }
 track.oninput=move;track.onpointermove=preview;
 track.onpointerleave=()=>{id('balloon').hidden=true};
 track.onpointerdown=e=>{s.scrub=true;lastDrag=true;preview(e);dirty()};
 function release(){
  if(!lastDrag)return;lastDrag=s.scrub=false;id('balloon').hidden=true;
  dirty();update();engine.wake();
 }
 for(let e of ['pointerup','pointercancel','blur'])window.addEventListener(e,release);
 const actions={KeyH:()=>toggle(),KeyF:full,KeyP:post.take,KeyM:audioNext,Space:()=>pause(),KeyR:reset};
 modes.forEach((m,i)=>actions['Digit'+(i+1)]=()=>switchTo(m));
 const pads=gestures(cam,world,{hidden:()=>immersive,toggle,dirty,reset,panel:()=>shown,showSettings,toast,busy:post.isOpen,actions});
 function update(){
  if(shown==='options'){
   const detail=(quality()===-1?['流畅','均衡','精细','超清'][s.quality]+' · ':'')+cam.width+' × '+cam.height;
   if(lastView!==detail){put(id('readout'),detail);lastView=detail}
  }
  if(!immersive&&s.mode==='cinema'&&!s.paused&&!s.scrub&&!shown&&performance.now()>awayAt&&!body.classList.contains('keyboard')){
   if(!body.classList.contains('silent'))body.classList.add('silent');
  }
  if((immersive||body.classList.contains('silent'))&&!s.force)return;
  const place=nearest(s.track);
  if(place!==last){
   const station=anchors[place];put(id('stop'),station.name);put(id('en'),station.en);
   attr(id('place'),'aria-label',station.name+'，选择沿途风景');
   waypoints.forEach((el,k)=>attr(el,'aria-current',k===place));last=place;
  }
  const pct=s.track/line.length;
  progress.style.setProperty('--at',(100*pct).toFixed(4)+'%');
  if(!s.scrub)track.value=Math.round(pct*10000);
  attr(track,'aria-valuetext',anchors[last].name+'附近，'+(s.track*.001).toFixed(2)+' 公里');
  if(s.shot!==lastSkip){
   lastSkip=s.shot;put(id('skip').firstElementChild,fmt(s.shot+1)+' / '+tour.edit.length);
   attr(id('skip'),'aria-label','下一镜，当前第 '+(s.shot+1)+' 镜');
  }
  let k=Math.round(s.solar*100);
  if(k!==lastClock){
   lastClock=k;sun.value=k;attr(sun,'aria-valuetext',k<46?'晴昼':k<81?'午后':k<126?'黄昏':k<165?'暮色':'蓝夜');
  }
 }
 function time(dt){
  if(!cyclic||s.paused||s.scrub)return;
  sunPhase=mod(sunPhase+dt*s.rate*Math.PI/135,Math.PI*2);
  s.solar=1-Math.cos(sunPhase);
 }
 active();update();
 return {update,time,toggle,isFrozen:()=>frozen,toast,adjust,switchTo,seek,pause,get soundMode(){return soundMode}};
}
