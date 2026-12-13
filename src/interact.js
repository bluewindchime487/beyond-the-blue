import {limit} from './core.js';
export function gestures(canvas,w,platform){
 const {tour,state:s}=w;
 const {hidden,toggle,dirty,reset,panel,showSettings,toast}=platform;
 const touches=new Map(),pad=tour.walk.pad;
 let path=0,touchMark=0,lastPoint=null,changed=false,blind=false;
 const length=()=>{
  if(touches.size!==2)return 0;
  let [a,b]=[...touches.values()];
  return Math.hypot(a.x-b.x,a.y-b.y);
 };
 let traveled=false;
 // Claim the canvas gesture at its start. Otherwise a fast swipe can leave
 // synthetic scrolling active, swallowing the next tap on a camera button.
 // All canvas taps, including double taps, are handled by the pointer path.
 canvas.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!touches.size){
   traveled=false;path=0;changed=false;blind=hidden();
   if(panel()){changed=true;showSettings('')}
  }
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  canvas.setPointerCapture(e.pointerId);
  if(touches.size>1)traveled=true;
 });
 canvas.addEventListener('pointermove',e=>{
  const it=touches.get(e.pointerId);
  if(!it)return;
  const dx=e.clientX-it.x,dy=e.clientY-it.y,old=length();
  it.x=e.clientX;it.y=e.clientY;
  path+=Math.hypot(dx,dy);if(path>4)traveled=true;
  if(s.mode==='cinema'||!traveled)return;
  if(touches.size===1)tour.drag(dx,dy);
  else if(touches.size===2&&old>11&&length()>11)tour.zoom(Math.log(old/length())*851);
  dirty();
 });
 function up(e){
  if(!touches.has(e.pointerId))return;
  touches.delete(e.pointerId);
  if(e.type!=='pointerup'||traveled||changed||touches.size!==0)return;
  if(blind){toggle(false);touchMark=0;return}
  if(e.pointerType!=='mouse'){
   const now=performance.now();
   if(now-touchMark<365&&lastPoint&&Math.hypot(lastPoint.x-e.clientX,lastPoint.y-e.clientY)<32){
    reset();touchMark=0;
   }else{
    touchMark=now;lastPoint={x:e.clientX,y:e.clientY};
   }
  }
 }
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,up);
 canvas.addEventListener('dblclick',e=>{if(e.pointerType==='mouse'||!e.sourceCapabilities?.firesTouchEvents)reset()});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(s.mode==='cinema')return;
  tour.zoom(limit(e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?100:1)*(e.ctrlKey?4:1),-360,360));dirty();
 },{passive:false});
 function control(el,move,end){
  let id=null;
  el.addEventListener('pointerdown',e=>{
   if(id!==null)return;
   id=e.pointerId;el.setPointerCapture(id);move(e);e.preventDefault();
  });
  el.addEventListener('pointermove',e=>{if(id===e.pointerId)move(e)});
  for(let ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(id===e.pointerId){id=null;end()}});
 }
 const joy=document.getElementById('stick'),nub=joy.firstElementChild;
 control(joy,e=>{
  const box=joy.getBoundingClientRect(),dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
  const r=Math.max(30,Math.hypot(dx,dy));
  pad.x=dx/r;pad.z=-dy/r;nub.style.transform='translate('+(pad.x*25)+'px,'+(-pad.z*25)+'px)';dirty();
 },()=>{pad.x=pad.z=0;nub.style.transform='';dirty()});
 for(let b of document.querySelectorAll('[data-fly]'))control(b,()=>{pad.y=+b.dataset.fly;dirty()},()=>{pad.y=0;dirty()});
 function clean(){
  tour.walk.keys.clear();touches.clear();pad.setScalar(0);nub.style.transform='';
  s.scrub=false;dirty();
 }
 const movement=['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','ShiftLeft','ShiftRight','ControlLeft','ControlRight'];
 const inside=target=>target?.closest('button,a,summary,input');
 document.addEventListener('keydown',e=>{
  const code=e.code;
  if(platform.busy())return;
  if(code==='Escape'){
   if(panel()){showSettings('');return}
   if(hidden()){toggle(false);return}
   return;
  }
  if(e.metaKey||e.altKey||e.ctrlKey&&!code.startsWith('Control'))return;
  if(e.target.tagName==='INPUT'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(code))return;
  if(s.mode==='free'&&movement.includes(code)){
   e.preventDefault();tour.walk.keys.add(code);dirty();return
  }
  if(e.repeat)return;
  if(code==='Space'&&inside(e.target)&&e.target.matches(':focus-visible')&&document.body.classList.contains('keyboard'))return;
  const act=platform.actions[code];
  if(act){e.preventDefault();act()}
 });
 document.addEventListener('keydown',e=>{if(e.code==='Tab')document.body.classList.add('keyboard')},true);
 document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard'),true);
 document.addEventListener('keyup',e=>{tour.walk.keys.delete(e.code);if(s.mode==='free')dirty()});
 window.addEventListener('blur',clean);
 document.addEventListener('visibilitychange',clean);
 let timeout=0;
 function cursor(){
  clearTimeout(timeout);document.body.classList.remove('noCursor');
  timeout=setTimeout(()=>document.body.classList.toggle('noCursor',hidden()||s.mode==='cinema'),2390);
 }
 document.addEventListener('pointermove',cursor,{passive:true});
 document.addEventListener('pointerdown',cursor,{passive:true});
 document.addEventListener('keydown',cursor);
 return {clean,cursor}
}
