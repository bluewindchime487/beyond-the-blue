import {limit} from './core.js';
const $=s=>document.querySelector(s);
export function wireInput(app,nav,ui,prefs,sound){
 const canvas=app.renderer.domElement,body=document.body,{s}=app;
 const keys=new Set(),touches=new Map(),stick=$('#pad'),nub=$('#nub');
 let aiming=false,stickId=null,running=false,locked=false,up=0,down=0,ax=0,az=0,pinch=0,grabbed=false;
 let soft=false,dx=0,dy=0,ignoreUntil=0,requesting=false,lastEsc=-2000,autoRun=false;
 const touch=()=>prefs.controls==='touch'||prefs.controls!=='mouse'&&body.classList.contains('touch');
 function tap(e){if(e.pointerType==='touch'&&prefs.controls==='auto')body.classList.add('touch')}
 function presentation(){
   const on=locked||soft;
   body.classList.toggle('exploring',on);body.classList.toggle('floatingMouse',soft);
   dx=dy=edgeX=edgeY=0;
 }
 function release(){
   requesting=false;soft=false;
   if(document.pointerLockElement===canvas)document.exitPointerLock();
   else locked=false;
   lastEsc=performance.now();presentation();
 }
 function queue(x,y){if(Number.isFinite(x+y)){dx+=x;dy+=y}}

 function look(x,y){
   if(!ui.controlsFree()||!isFinite(x+y))return;
   nav.pan(x*prefs.sensitivity,y*prefs.sensitivity*(prefs.invert?-1:1));ui.engage();ui.cursor();
 }
 function separate(){const [a,b]=touches.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
 const released=()=>{
   aiming=touches.size>0;
   canvas.classList.toggle('grabbing',aiming);
   if(touches.size<2)pinch=0;
 };
 function center(){
   ax=az=0;autoRun=false;stickId=null;nub.style.transform='none';
 }
 function clear(){
   dx=dy=0;touches.clear();released();keys.clear();running=false;up=down=0;nav.zoomHold(false);
   center();Object.assign(nav.move,{x:0,z:0,y:0,pitch:0,yaw:0,run:false});
   for(let q of document.querySelectorAll('#mobileTools button'))q.classList.remove('on');
 }
 function step(dt=0){
   if(soft&&dt>0&&!s.vendor&&!s.chiming)queue(623*edgeX*dt,469*edgeY*dt);
   if(!ui.controlsFree())return;
   if((locked||soft)&&(s.vendor||s.chiming))release();
   if(dx||dy){
     const cap=dt>0?Math.max(95,Math.min(280,dt*8700)):180;
     const x=limit(dx,-cap,cap),y=limit(dy,-cap,cap);
     look(x,y);dx=limit(dx-x,-cap,cap);dy=limit(dy-y,-cap,cap);
   }
   const K=k=>keys.has(k)?1:0;
   Object.assign(nav.move,{
     x:limit(K('KeyD')-K('KeyA')+ax,-1,1),
     z:limit(K('KeyW')-K('KeyS')+az,-1,1),
     y:limit(up-down+K('Space')-Math.max(K('ControlLeft'),K('ControlRight'),K('KeyC')),-1,1),
     yaw:K('ArrowLeft')-K('ArrowRight'),pitch:(K('ArrowUp')-K('ArrowDown'))*(prefs.invert?-1:1),
     run:!!(running||autoRun||K('ShiftLeft')||K('ShiftRight'))
   });
 }
 const commands={
   KeyY:()=>{if(!Number.isFinite(s.skyT))nav.show()},KeyV:()=>nav.soar(),KeyM:()=>ui.map(),KeyJ:()=>ui.album(),KeyB:()=>ui.mute(),KeyP:()=>ui.photo(),
   KeyH:()=>ui.clean(),KeyT:()=>ui.float('time'),Slash:()=>ui.help(),F1:()=>ui.help(),KeyO:()=>ui.help(),
   KeyE:()=>ui.act(0),KeyR:()=>ui.act(1),KeyQ:()=>ui.act(2),KeyG:()=>nav.whirl?.(),KeyX:()=>nav.scatter?.(),KeyL:()=>requestLock(),
   Digit0:()=>nav.resetZoom(),Numpad0:()=>nav.resetZoom()
 };
 const mutable=new Set('KeyW KeyA KeyS KeyD ArrowUp ArrowDown ArrowLeft ArrowRight Space ControlLeft ControlRight ShiftLeft ShiftRight KeyC KeyF'.split(' '));
 function keyDown(e){
   if(!body.classList.contains('ready'))return;
   const key=e.code;
   if(key==='Escape'){
     if(!ui.controlsFree()){ui.close();e.preventDefault();return}
     if(locked||soft){release();e.preventDefault();return}
     if(performance.now()-lastEsc<266)return;
     if(ui.hidden){ui.clean(false);return}
     if(!nav.back())ui.help();e.preventDefault();return;
   }
   if(e.altKey||e.metaKey||e.ctrlKey&&!['KeyW','KeyA','KeyS','KeyD','ControlLeft','ControlRight'].includes(key))return;
   if(e.target.tagName==='INPUT'&&!['KeyM','KeyJ','F1','Slash','KeyO'].includes(key))return;
   if(e.target.tagName==='BUTTON'&&(key==='Enter'||key==='Space'&&e.target.matches(':focus-visible')))return;
   if(!mutable.has(key)&&!(key in commands)&&!/^Digit[1-6]$/.test(key))return;
   if(!ui.controlsFree()&&!['KeyM','KeyJ','Slash','KeyO','F1','KeyT','KeyB','KeyH'].includes(key))return;
   e.preventDefault();
   if(e.repeat)return;
   ui.start(true);ui.cursor();
   if(s.chiming&&/^Digit[1-5]$/.test(key)){nav.song.add(+key.slice(5)-1);ui.sync(true);return}
   if(key==='Space'&&['walk','cabin','tower'].includes(s.mode)){nav.jump();return}
   if(s.vendor?.step==='pick'){
      if(key==='ArrowLeft'||key==='KeyA'||key==='ArrowRight'||key==='KeyD'){
         nav.changeFlavor(s.vendor.key+(['ArrowLeft','KeyA'].includes(key)?-1:1));return;
      }
      if(/^Digit[1-6]$/.test(key)){nav.changeFlavor(+key.slice(5)-1);return}
   }
   if(commands[key]){commands[key]();return}
   if(mutable.has(key)){
     if(!s.bench&&s.vendor)return;
     if(s.bench&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyF'].includes(key))nav.back();
     if(key==='KeyF')nav.zoomHold(true);
     else {keys.add(key);step()}
   }
 }
 window.addEventListener('keydown',keyDown);
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyF')nav.zoomHold(false);step()});
 window.addEventListener('blur',()=>{clear();if(locked||soft)release()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();sound.pause(document.hidden||ui.paused)});
 document.addEventListener('focusin',e=>{if(e.target.tagName==='BUTTON'&&!e.target.matches(':focus-visible')&&ui.controlsFree())e.target.blur()});
 function fallback(){
   if(locked||!requesting||!ui.controlsFree())return;
   requesting=false;soft=true;clear();presentation();ui.engage();
   ui.note('移到边缘可持续转动，Esc 退出。',1.85);
 }
 function requestLock(){
   if(s.vendor||s.chiming||!ui.controlsFree())return;
   if(locked||soft){release();return}
   if(requesting)return;
   requesting=true;canvas.focus({preventScroll:true});
   if(!canvas.requestPointerLock){fallback();return}
   try{canvas.requestPointerLock()?.catch(fallback)}
   catch{fallback()}
 }
 document.addEventListener('pointerlockerror',fallback);
 document.addEventListener('pointerlockchange',()=>{
   locked=document.pointerLockElement===canvas;soft=false;requesting=false;clear();presentation();
   if(locked){ui.engage();ignoreUntil=performance.now()+44;if(prefs.tips)ui.note('Esc 释放鼠标')}
   else{lastEsc=performance.now();ui.cursor()}
 });
 let edgeX=0,edgeY=0;
 document.addEventListener('mousemove',e=>{
   if(locked&&performance.now()>ignoreUntil)queue(e.movementX,e.movementY);
   else if(soft){
     if(e.target===canvas){
       queue(e.movementX,e.movementY);
       edgeX=limit((Math.abs(e.clientX-innerWidth/2)-innerWidth*.451)/(innerWidth*.049),0,1)*Math.sign(e.clientX-innerWidth/2);
       edgeY=limit((Math.abs(e.clientY-innerHeight/2)-innerHeight*.456)/(innerHeight*.044),0,1)*Math.sign(e.clientY-innerHeight/2);
     }else edgeX=edgeY=0;
   }
 });
 document.addEventListener('mouseleave',()=>edgeX=edgeY=0);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{
    if(!ui.controlsFree())return;e.preventDefault();
    if(s.vendor?.step==='pick')nav.changeFlavor(s.vendor.key+(e.deltaY>0?1:-1));
    else if(!s.vendor)nav.zoom(limit(e.deltaY*(e.deltaMode?.77:.0167),-4.5,4.5));
    ui.cursor();
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{
   if(!ui.controlsFree())return;
   tap(e);
   if((locked||soft)&&e.pointerType==='mouse'){
     e.preventDefault();
     if(s.vendor||s.chiming){release();return}
     const i=e.button===0?0:e.button===2?1:2;
     if(i===0&&s.zone==='pier'&&s.solar>1.56&&s.pitch>.14)nav.scatter();
     else if(nav.context()[i])ui.act(i);
     return;
   }
   if(e.button!==0)return;
   if(e.pointerType==='mouse'&&!touch()&&!s.vendor&&!s.chiming&&!prefs.drag){
      ui.start(true);requestLock();return;
   }
   canvas.focus({preventScroll:true});canvas.setPointerCapture?.(e.pointerId);
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY,total:0,pair:touches.size>0});
   if(touches.size>1){pinch=separate();for(let t of touches.values())t.pair=true}
   released();ui.cursor();
 });
 canvas.addEventListener('pointermove',e=>{
   if(locked||soft)return;
   const pt=touches.get(e.pointerId);if(!pt)return;
   const dx=e.clientX-pt.x,dy=e.clientY-pt.y;pt.x=e.clientX;pt.y=e.clientY;
   pt.total+=Math.hypot(dx,dy);
   if(touches.size>1){let r=separate();if(pinch>0)nav.zoom((pinch-r)*.123);pinch=r}
   else if(pt.total>2.1){
     const scale=e.pointerType==='touch'?limit(1040/innerWidth,1.17,2.24):1;
     queue(dx*scale,dy*scale);
   }
 });
 function upCanvas(e){
   let pt=touches.get(e.pointerId);touches.delete(e.pointerId);released();
   if(!pt||pt.pair||e.type!=='pointerup'||pt.total>=5||!ui.controlsFree())return;
   if(s.chiming){
     nav.song.point(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ui.sync(true);
   }else if(s.vendor?.step==='pick'){
     const box=canvas.getBoundingClientRect();
     nav.pickAt((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);
   }else if(s.zone==='pier'&&s.solar>1.55&&e.clientY<innerHeight*.57)nav.scatter?.(e.clientX/innerWidth,e.clientY/innerHeight);
   else if(s.zone==='bloom'&&s.mode==='walk'&&s.skyT===Infinity&&nav.context().some(t=>t.id==='whirl')){
     const m=app.migration.focus.clone().project(s.camera);
     if(m.z<1&&Math.abs(e.clientY/innerHeight-.5+.5*m.y)<.145&&Math.abs(e.clientX/innerWidth-.5-.5*m.x)<.248)nav.whirl();
   }
   else if(s.mode==='walk'&&!s.vendor&&nav.context().length===1&&Math.abs(e.clientX/innerWidth-.5)<.157&&Math.abs(e.clientY/innerHeight-.5)<.186)ui.act(0);
 }
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,upCanvas);
 function control(e){
   if(stickId!==e.pointerId)return;
   let b=stick.getBoundingClientRect(),x=(e.clientX-b.left-b.width*.5)/(b.width*.393),y=(e.clientY-b.top-b.height*.5)/(b.height*.393);
   let m=Math.hypot(x,y);autoRun=m>1.26&&!s.cabin&&prefs.edgeSprint;if(m>1){x/=m;y/=m}
   ax=Math.abs(x)>.098?x:0;az=Math.abs(y)>.098?-y:0;
   nub.style.transform='translate('+Math.round(x*b.width*.328)+'px,'+Math.round(y*b.height*.328)+'px)';
   step();
 }
 stick.addEventListener('pointerdown',e=>{
   if(stickId!=null)return;
   e.preventDefault();stick.setPointerCapture(e.pointerId);stickId=e.pointerId;ui.start(true);control(e);
 });
 stick.addEventListener('pointermove',control);
 for(let name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,e=>{if(stickId===e.pointerId){center();step()}});
 $('#jump').addEventListener('pointerdown',e=>{e.preventDefault();ui.start(true);nav.jump()});
 for(let [k,fn]of [['rise',n=>up=n],['sink',n=>down=n],['jog',n=>running=!!n]]){
   let b=$('#'+k);
   b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('on');fn(1);step()});
   for(let name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>{b.classList.remove('on');fn(0);step()});
 }
 return {step,clear,requestLock,release,get locked(){return locked||soft}};
}
