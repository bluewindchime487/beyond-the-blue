import {atlas,byId,photos,count} from './itinerary.js';
import {mapHtml,drawMap} from './chart.js';
import {icon} from './signs.js';
import {flavors} from './soda.js';
import {limit} from './core.js';
const $=s=>document.querySelector(s);
const id=x=>document.getElementById(x);
const storage=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
export const isTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const key='tides-of-summer-2';
const save=(k,data)=>{try{localStorage.setItem(k,JSON.stringify(data))}catch{}};
export const loadPrefs=()=>Object.assign({controls:'auto',hand:false,buttonSize:1,edgeSprint:true,drag:false,rate:1/120,tips:false,quality:-1,sound:'full',motion:true,sensitivity:1,invert:false,view:0,assist:false,autowalk:false},storage(key+'-prefs',{}),{quality:storage(key+'-render-v3',-1)});
const shortcuts={shell:'shell',plankton:'plankton',cicada:'cicada',tune:'tune',lens:'tower',bench:'bench',roll:'bloom',spark:'firework',disc:'disc',petal:'show',amber:'tunnel',melon:'melon',soda:'soda',ticket:'station',song:'dive',tower:'tower',goldfish:'fish',light:'fire',firefly:'glade',shrine:'torii',rain:'rain',ruin:'ruin',bell:'garden',sail:'sail'};
const times=[['sun','晴昼',0],['dusk','夕照',.843],['dusk','暮色',1.395],['night','星夜',2]];
const moods=[['wave','原声与音乐','full'],['quiet','只听环境','ambient'],['off','静音','mute']];
const qnames=['轻盈','均衡','精细','极致'];
const set=(node,content)=>{if(node.textContent!==content)node.textContent=content};
const setHTML=(node,content)=>{if(node._html!==content){node.innerHTML=content;node._html=content}};
const buttons=(list,sel,field)=>list.map(([i,n,value])=>'<button data-'+field+'="'+value+'" class="'+(sel===value?'on':'')+'" aria-pressed="'+(sel===value)+'">'+(i?icon(i):'')+n+'</button>').join('');
const actions=id('actions'),guide=id('guide'),vendor=id('vending'),sign=id('sign'),panel=id('panel'),content=id('content'),shade=id('overlay'),menu=id('floatMenu'),title=id('panelTitle'),quote=id('quote'),touchPad=id('pad');
export function onScreen(app,sound,prefs){
 const s=app.s,canvas=app.renderer.domElement;
 for(let el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
 let nav,held,menuKind='',panelKind='',stampEnd=-1,hintEnd=-1,manual=0,prior='',lastCmd='',clean=false,locked=false,after=null,tip='';
 let unlocked=storage(key+'-album',{}),touched=false,started=false,audioUp=false;
 function remember(){save(key+'-prefs',prefs);save(key+'-render-v3',prefs.quality)}
 function note(text,seconds=2.54){set(id('hint'),text);id('hint').classList.add('on');hintEnd=s.time+seconds}
 function countIt(){set(id('count'),Object.keys(unlocked).filter(k=>photos.some(x=>x[0]===k)).length+' / '+count)}
 function stamp(code,override){
   const a=photos.find(row=>row[0]===code);if(!a)return;
   if(unlocked[code]&&(!override||unlocked[code]===override))return;
   unlocked[code]=override||a[3];save(key+'-album',unlocked);
   countIt();if(prefs.tips){set(id('stampName'),'夏日回声　·　'+a[1]);set($('#poem p'),unlocked[code]);id('poem').classList.add('on');stampEnd=s.time+4.9}
   else{id('bookBtn').animate([{opacity:1,transform:'translateY(-3px)'},{opacity:.72,transform:'none'}],{duration:880})}
 }
 function reveal(el,duration=.6,background=''){
   el.getAnimations?.().forEach(a=>a.cancel());
   if(background)el.style.background=background;
   el.animate([{opacity:.968},{opacity:0}],{duration:duration*1000,easing:'cubic-bezier(.18,.56,.35,.98)'});
 }
 function cut(style=''){
   reveal(id('curtain'),prefs.motion?.669:.214,style==='blue'?'#0a536c':'#fdf8e9');
   hintEnd=stampEnd=-1;id('poem').classList.remove('on');id('hint').classList.remove('on');
 }
 function startAudio(){
   if(prefs.sound==='mute'||audioUp)return;
   sound.start().then(active=>{audioUp=!!active;if(!active)note('声音尚未启动，点右上角的声音按钮可再试。',4)});
 }
 function start(moving=false){
   started=true;
   if(moving)engage();
   startAudio();
 }
 function engage(){
   touched=true;document.body.classList.add('moving');
 }
 function cursor(){manual=performance.now()}
 function active(n,m){id(n).classList.toggle('active',m);id(n).setAttribute('aria-expanded',String(m))}
 function pointerFree(){held?.release()}
 function closeFloat(){menu.hidden=true;menuKind='';active('timeBtn',false);active('audioBtn',false)}
 function close(){
   closeFloat();
   if(shade.hidden)return;
   shade.hidden=true;panelKind='';held?.clear();
   sound.pause(document.hidden);canvas.focus({preventScroll:true});
   if(typeof after==='function'){const f=after;after=null;f()}
 }
 function controlsFree(){return !menuKind&&!panelKind}
 function pause(fn){
   if(menuKind)closeFloat();
   if(!panelKind){held?.clear();pointerFree();sound.pause(true)}
   fn();
 }
 const declare=(h,en,kind)=>{
   panelKind=kind;set(title,h);set(id('panelEn'),en);shade.hidden=false;panel.className='paper '+kind;
   panel.scrollTop=0;panel.querySelector('[data-close]').focus({preventScroll:true});
 };
 function map(){
   if(panelKind==='map'){close();return}
   pause(()=>{
     declare('旅行地图','TWO ISLANDS   /   ONE SUMMER','map');
     content.innerHTML=mapHtml(s.zone);drawMap($('#atlas canvas'),app);
   });
 }
 function album(){
   if(panelKind==='album'){close();return}
   pause(()=>{
     declare('夏日回声','A COLLECTION OF MOMENTS','album');
     content.innerHTML='<div id="album">'+photos.map(([code,h])=>'<button type="button" class="stamp '+(unlocked[code]?'earned':'')+'" data-stamp="'+code+'">'+icon(code)+'<b>'+h+'</b><small>'+(unlocked[code]?'已留印':'尚未寻见')+'</small></button>').join('')+'</div><div id="stampQuote"></div>';
     readStamp(photos.find(p=>!unlocked[p[0]])?.[0]||photos[0][0]);
   });
 }
 function readStamp(code){
   for(let button of content.querySelectorAll('[data-stamp]'))button.classList.toggle('on',button.dataset.stamp===code);
   const a=photos.find(x=>x[0]===code),area=id('stampQuote');
   if(!a)return;
   area.innerHTML='<div><b></b><div class="helper"></div></div><button data-go="'+shortcuts[code]+'">去看看</button>';
   set(area.querySelector('b'),unlocked[code]||a[1]);set(area.querySelector('.helper'),a[2]);
 }
 function setSound(v){
   prefs.sound=v;remember();sound.set(v);if(v!=='mute'){startAudio();sound.event('click')}
   if(menuKind==='audio')float('audio',true);
 }
 function record(){setSound('full')}
 function mute(){setSound(prefs.sound==='mute'?'full':'mute');note(prefs.sound==='mute'?'静音':'音乐与环境声已开启')}
 function float(kind,force=false){
   if(panelKind)close();
   if(menuKind===kind&&!force){closeFloat();return}
   held?.clear();pointerFree();menuKind=kind;menu.hidden=false;
   const daylight=kind==='time';
   active('timeBtn',daylight);active('audioBtn',!daylight);
   if(daylight){
    let t=times.reduce((a,b)=>Math.abs(a[2]-nav.timeGoal)<Math.abs(b[2]-nav.timeGoal)?a:b);
    menu.innerHTML='<h3>时光与天气</h3><div class="choices timeChoices">'+buttons(times,t[2],'solar')+'</div><button data-weather class="menuAction '+(nav.rainGoal?'on':'')+'">'+icon('rain')+(nav.rainGoal?'等雨停':'下一场太阳雨')+'<i>'+icon(nav.rainGoal?'check':'next')+'</i></button><button class="menuAction" data-go="show">'+icon('whale')+'从花开到星落 <i>34 秒</i></button><button class="menuAction" data-whirl="yes">'+icon('flower')+'邀鲸翻身<i>'+icon('next')+'</i></button><div class="speedLabel">昼夜流速</div><div class="choices rate">'+buttons([['','停留',0],['','慢流',1/240],['','自然',1/120],['','快进',1/60]],s.timeScale,'rate')+'</div>';
   }else{
    menu.innerHTML='<h3>听见盛夏</h3><div class="choices soundChoices">'+buttons(moods,prefs.sound,'sound')+'</div><p>鸟鸣、海浪与列车声会随脚步远近变化。戴上耳机，能听清风从哪一侧吹来。</p>';
   }
 }
 function help(force=false){
  if(panelKind==='help'&&!force){close();return}
  const old=force?panel.scrollTop:0;
  const opts=[['sensitivity','转向灵敏度',.28,2.4,.04],['view','视野宽度',-12,12,1]];
  const touch=document.body.classList.contains('touch');if(touch)opts.push(['buttonSize','按键大小',.85,1.19,.01]);
  const keys=touch?[['移动',prefs.hand?'右侧摇杆':'左侧摇杆'],['转动视角',prefs.hand?'左侧滑动':'右侧滑动'],['放大','双指捏合'],['互动','点下方按钮'],['跳跃或升降',prefs.hand?'左下角':'右下角'],['自由飞行','右上纸飞机'],['加速','按住快跑']]:
    [['移动 · 加速','W A S D  /  Shift'],['跳跃 · 自由飞行','空格  /  V'],['环顾','移动鼠标  /  方向键'],['进入游戏视角','单击画面'],['根据提示互动','E  /  R  /  Q'],['放大 · 拉近','滚轮  /  F'],['上浮 · 下潜','空格  /  Ctrl'],['地图 · 回声册','M  /  J'],['拍照 · 隐藏界面','P  /  H'],['时光 · 声音','T  /  B'],['看花鲸入夜','Y'],['邀鲸翻身 · 烟花','G  /  X'],['释放鼠标 · 返回','Esc'],['切换鼠标视角','L']];
  pause(()=>{
   declare('漫游设置','THE WAY YOU TRAVEL','help');
   content.innerHTML='<h3>画面精度</h3><div class="choices opts">'+buttons([['','自动',-1],['','畅玩',-2],...qnames.map((n,i)=>['',n,i])],prefs.quality,'quality')+'</div><p id="qualityNote" class="helper">'+(prefs.quality===-2?'优先保证连贯转向与移动。':prefs.quality===-1?'自动匹配画面精度，优先保持流畅。': ['适合轻量设备，降低反射与阴影分辨率。','平衡场景细节和流畅度。','高精度阴影、实时倒影和抗锯齿。','最高约 830 万像素，精细阴影和多重采样。'][prefs.quality])+(s.hz?'　约 '+s.hz+' 帧 / 秒':'')+'</p><div id="deviceLine"></div>'+
   '<div class="ioModes"><h3>操控</h3><div class="choices">'+buttons([['','自动','auto'],['','键鼠','mouse'],['','触屏','touch']],prefs.controls,'controls')+'</div></div>'+
   '<div class="sens">'+opts.map(([k,n,a,b,step])=>'<label>'+n+'<input type="range" aria-label="'+n+'" min="'+a+'" max="'+b+'" step="'+step+'" value="'+prefs[k]+'" data-range="'+k+'"><output>'+format(k)+'</output></label>').join('')+'</div>'+
   '<div class="toggles">'+[...(touch?[['hand','互换左右按键'],['edgeSprint','摇杆推远加速']]:[['drag','按住拖动视角']]),['tips','沿途解说与提示'],['motion','行走轻晃'],['invert','反转纵向视角'],['assist','登船后自动掌舵']].map(([k,h])=>'<label><input type="checkbox" data-pref="'+k+'" '+(prefs[k]?'checked':'')+'>'+h+'</label>').join('')+'</div>'+
   '<h3>如何探索</h3><div class="instructions">'+keys.map(([h,k])=>'<div>'+h+'<kbd>'+k+'</kbd></div>').join('')+'</div>'+
   '<p class="helper">'+(touch?'摇杆可以和转向、跳跃同时使用。空中的上下键控制升降，飞到岸边可以落地。':'单击场景后，移动鼠标环顾四周。左键互动，右键执行第二个动作。按 Esc 释放光标。')+'</p>'+
   '<div class="extra"><button data-cmd="full">'+icon('full')+(document.fullscreenElement?'退出全屏':'全屏欣赏')+'</button><button data-cmd="clean">'+icon('eye')+'收起界面</button><button data-cmd="reset">恢复默认</button><button data-cmd="credits">关于作品</button></div>';
   set(id('deviceLine'),(s.software?'软件渲染　·　':'')+(s.gpu||'WebGL 2')+'　·　'+canvas.width+' × '+canvas.height);
   panel.scrollTop=old;
  });
 }
 function format(k){return k==='sensitivity'||k==='buttonSize'?prefs[k].toFixed(2)+'×':(prefs[k]>0?'+':'')+prefs[k]+'°'}
 function credits(){
   declare('盛夏洄游','TIDES OF SUMMER','help');
   content.innerHTML='<p class="verse">枝头第一声蝉鸣，<br>那一年的夏天，又在掌心里发烫。</p><p class="helper">一部可以步入的海岛小品。天空、海水、鲸与岛屿都在此刻演算。一路的回声只留在本机浏览器。</p><p class="helper">三维场景由 Blender、Three.js 和 WebGL 制作。原声由浏览器实时演奏。部分岩石、灯具与表面材质采用 Poly Haven 的 CC0 素材。标题与印章文字采用思源宋体系列的 Noto Serif SC 子集。完整署名与许可附在本文件内。</p><div class="extra"><button data-cmd="help">返回设置</button></div>';
 }
 function applyQuality(q){
   prefs.quality=limit(q,-2,3);remember();app.tuning.reset();
   app.paint();if(panelKind==='help')help(true);
 }
 function toggleClean(what=!clean){
   if(what)close();clean=!!what;document.body.classList.toggle('clean',clean);
   if(!clean)cursor();
 }
 function fullscreen(){
   const method=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.({navigationUI:'hide'});
   method?.then(()=>{if(panelKind==='help')help(true)}).catch(()=>note('当前窗口无法进入全屏。'));
 }
 function photo(){
  if(locked)return;
  close();locked=true;
  sound.event('photo');
  try{
   app.paint();reveal(id('flash'),.45);
   const a=byId(s.zone)?.name||'盛夏';
   canvas.toBlob(b=>{
    locked=false;if(!b){note('没有保存成功，请稍后再试');return}
    const dl=document.createElement('a'),url=URL.createObjectURL(b);
    dl.href=url;dl.download='盛夏洄游 · '+a+' '+new Date().toISOString().replace(/[:.]/g,'-')+'.png';
    dl.click();setTimeout(()=>URL.revokeObjectURL(url),7000);
    note('已生成没有界面的明信片');
   },'image/png');
  }catch{locked=false;note('浏览器未能生成明信片')}
 }

 function run(id){
   close();start(true);cursor();
   if(id==='show'){nav.show();return}
   nav.resetZoom();
   if(id==='tune'){nav.listenToWind();return}
   if(id==='fire'){nav.finale();return}
   if(id==='rain'){if(!nav.rainGoal)nav.weatherAt(null);nav.go('bloom');return}
   if(id==='tower'){nav.go('beacon');nav.setView(-6,326.02,-6,20.6,333,69);return}
   if(id==='shell'){nav.go('shore');nav.setView(-26.05,12.66,-27.51,.832,13.68,62);return}
   if(id==='plankton'){nav.go('shore');nav.weatherAt(2);return}
   if(id==='cicada'){nav.go('forest');nav.setView(-3.623,-67.693,-4.369,21.022,-68.3764,34);return}
   if(id==='fish'){nav.go('pier');nav.setView(-50.29,8.23,-51.57,2.85,9.1);return}
   if(id==='soda'){nav.go('station');nav.setView(52.813,-.11,52.813,8.73,-1.55);return}
   if(id==='melon'){nav.go('garden');nav.setView(33.14,-33.41,34.47,13.86,-32.35);return}
   if(id==='disc'){nav.go('garden');nav.setView(30.1,-38.18,30.1,14.6,-39.73);return}
   if(id==='bench'){nav.go('station');nav.setView(72.35,-.71,72.35,8.19,-2.25);return}
   if(id==='firework'){nav.go('pier');nav.setView(-49,18.42,-78,32,119,62);return}
   nav.go(id);
 }
 function act(i){
   if(!controlsFree())return;
   start(true);cursor();const t=nav.doAction(i);
   if(!t&&i===0)note('走近一点，看看这里藏着什么。',1.8);
   if(s.vendor||s.chiming){pointerFree();if(clean)toggleClean(false)}
   sync(true);
 }
 function scheme(){
   const body=document.body;
   const mobile=prefs.controls==='touch'||prefs.controls!=='mouse'&&isTouch;
   body.classList.toggle('touch',mobile);
   body.classList.toggle('southpaw',!!prefs.hand);
   body.style.setProperty('--controlSize',prefs.buttonSize||1);
   body.classList.toggle('draggingOnly',!!prefs.drag);
 }
 function command(k){
   if(k==='full'){fullscreen();return}
   if(k==='clean'){toggleClean();return}
   if(k==='credits'){credits();return}
   if(k==='help'){help(true);return}
   if(k==='reset'){
     Object.assign(prefs,{controls:'auto',buttonSize:1,hand:false,drag:false,tips:false,edgeSprint:true,view:0,sensitivity:1,motion:true,invert:false,assist:false,rate:1/120});s.timeScale=prefs.rate;scheme();
     nav.resetZoom();setSound('full');applyQuality(-1);return;
   }
 }
 function select(e){
   const b=e.target.closest('button');if(!b||!nav)return;
   const d=b.dataset;
   if(d.close!==undefined)close();
   else if(d.stamp)readStamp(d.stamp);
   else if(d.site||d.go)run(d.site||d.go);
   else if(d.sound)setSound(d.sound);
   else if(d.weather!==undefined){nav.weatherAt(null);float('time',true)}
   else if(d.solar){nav.weatherAt(Number(d.solar));closeFloat();engage()}
   else if(d.controls){prefs.controls=d.controls;scheme();remember();help(true)}
   else if(d.quality)applyQuality(+d.quality);
   else if(d.action)act(+d.action);
   else if(d.note){nav.song.add(+d.note);sync(true)}
   else if(d.flavor){nav.changeFlavor(+d.flavor);sync(true)}
   else if(d.cmd)command(d.cmd);
   else if(d.rate){prefs.rate=s.timeScale=+d.rate;remember();float('time',true)}
   else if(d.whirl){nav.whirl();close();engage()}
 }
 function init(traveller,controls){
   nav=traveller;held=controls;scheme();
   document.addEventListener('pointerdown',e=>{
     if(!menu.hidden&&!menu.contains(e.target)&&!id('tools').contains(e.target)){closeFloat();e.stopPropagation()}
     start(false);cursor();
   },true);
   document.addEventListener('pointermove',e=>{if(!held.locked&&(e.movementX||e.movementY))cursor()},{passive:true});
   document.addEventListener('click',select);
   content.addEventListener('input',e=>{
     const range=e.target.dataset.range,pref=e.target.dataset.pref;
     if(range){prefs[range]=+e.target.value;set(e.target.nextElementSibling,format(range))}
     if(pref)prefs[pref]=!!e.target.checked;
     if(range==='buttonSize'||pref==='hand'||pref==='drag')scheme();
     if(pref==='hand')help(true);
     remember();
   });
   for(let [btn,fn] of [['flyBtn',()=>{start(true);nav.soar()}],['mapBtn',map],['bookBtn',album],['timeBtn',()=>float('time')],['audioBtn',()=>float('audio')],['helpBtn',help],['photoBtn',photo],['showUI',()=>toggleClean(false)]]){
     id(btn).onclick=()=>{fn();if(btn!=='photoBtn')sound.event('page')};
   }
   shade.addEventListener('pointerdown',e=>{if(e.target===shade)close()});
   countIt();sync(true);
 }
 function skyId(){
   let x=s.solar;
   return x<.51?0:x<1.175?1:x<1.686?2:3;
 }
 const where=id('area'),place=id('place'),now=id('now'),tools=id('tools'),rise=id('rise'),sink=id('sink'),runButton=id('jog');
 function sync(force=false){
   const ctl=nav.context(),t=s.time;
   const ritual=Number.isFinite(s.skyT)||Number.isFinite(s.finaleTime);
   document.body.classList.toggle('cinematic',ritual);
   document.body.classList.toggle('navigating',ritual&&performance.now()-manual<1733);
   quote.classList.toggle('first',s.finaleTime>14.38&&s.finaleTime<18.7);
   quote.classList.toggle('second',s.finaleTime>15.53&&s.finaleTime<18.7);
   if(t>stampEnd)id('poem').classList.remove('on');
   if(t>hintEnd)id('hint').classList.remove('on');
   const info=byId(s.zone)||byId('bloom');
   let a=info.isle===0?'汐见岛':info.isle===1?'灯屿':'洄游之海';
   if(s.mode==='free')a='海拔 '+Math.round(s.camera.position.y)+' m';
   if(s.cabin)a='第 '+(s.car+1)+' 车厢';
   if(s.dive)a='水下 '+Math.max(.1,-s.camera.position.y).toFixed(1)+' m';
   const sub=s.mode==='free'?'自由飞行':s.vendor?'汐见汽水':s.mode==='tower'?'灯塔回廊':info.name;
   set(where,a);set(place,sub);
   const i=skyId(),ico=s.wet?'rain':times[i][0];
   setHTML($('#timeBtn i'),icon(ico));set(id('dayName'),s.wet?(i===3?'夜雨':'晴雨'):times[i][1]);
   const soundKind=moods.find(v=>v[2]===prefs.sound);
   setHTML($('#audioBtn i'),icon(soundKind?.[0]||'wave'));
   const hot=ctl.slice(0,3);
   const outside=s.mode==='free',hill=hot[0]?.id==='flight',plain=!prefs.tips;
   const showIdle=performance.now()-manual<3100;
   document.body.classList.toggle('minimal',plain);
   document.body.classList.toggle('quiet',plain&&(!showIdle||held?.locked)&&!document.body.classList.contains('touch')&&!menuKind&&!panelKind&&s.mode!=='sail'&&!s.vendor&&!s.chiming);
   document.body.classList.toggle('atHill',hill);
   document.body.classList.toggle('lens',!!s.scope);
   document.body.classList.toggle('keyboard',!!s.chiming);
   id('flyBtn').hidden=!['free','tower','flight','walk'].includes(s.mode)||!!s.vendor||!!s.chiming;
   id('flyBtn').classList.toggle('active',outside);
   if(id('flyBtn').title!==(outside?'落地  V':'自由飞行  V'))id('flyBtn').title=outside?'落地  V':'自由飞行  V';
   if(s.chiming){
     const keys=['D','E','F♯','A','B'];
     const slate=s.score.map(x=>'<i style="--p:'+x[0]+'">'+keys[x[0]]+'</i>').join('');
     const notes=keys.map((k,i)=>'<button data-note="'+i+'" class="'+(s.bellNote===i&&s.time-s.bellAge<.38?'pressed':'')+'" style="--p:'+i+'"><span>'+k+'</span><small>'+(i+1)+'</small></button>').join('');
     setHTML(id('notes'),'<div class="phrase">'+slate+'</div><div class="musicKeys">'+notes+'</div>');
   }else setHTML(id('notes'),'');
   const header=hot.map((o,j)=>'<button type="button" data-action="'+j+'" data-hint="'+o.id+'" '+(o.id==='buy'&&s.vendor?.step==='drop'?'disabled':'')+'><kbd>'+['E','R','Q'][j]+'</kbd>'+o.title+'</button>').join('');
   setHTML(actions,header);
   let n='',g='';
   if(s.cabin){
     n=s.stop!==-1?(s.stop===0?'汐见站':'灯屿站')+' · '+(s.departure>1?Math.ceil(s.departure)+' 秒后发车':'准备发车'):'开往'+(s.nextStop===1?'灯屿':'汐见')+'　·　约 '+Math.ceil(s.arrival)+' 秒后到站';
     if(s.offQueued)n+='　·　等待下车';
     g=s.aisle?'沿过道前后走，可以穿过三节车厢':'转过身，看看窗外';
   }else if(s.vendor){
     const pick=s.vendor.step==='pick';
     n='';g=pick?(isTouch?'点瓶身选购，或点下方的口味':'点瓶身选购　·　← → 切换口味'):['open','hold'].includes(s.vendor.step)?'左右拖动，转一转瓶子':'';
     setHTML(vendor,pick?flavors.map(([name,,tone],i)=>'<button data-flavor="'+i+'" class="'+(s.vendor.flavor===i?'on':'')+'"><i style="background:#'+tone.toString(16).padStart(6,'0')+'"></i>'+name+'</button>').join(''):'');
   }else if(s.mode==='sail'){
     const r=s.race,h=r.alignment;
     let wind=r.finish?'已抵达　·　'+r.duration.toFixed(1)+' 秒':r.assist?'鲸歌领航':s.pilot.waiting?'鲸在等你':Math.abs(h)>.153?(h<0?'向右转舵 ›':'‹ 向左转舵'):'跟随鲸尾的光';
     n=wind+'　 '+(r.finish?'同游 '+r.score+'%':Math.round(100*r.progress)+'%　 '+Math.round(r.distance)+' m');
     g=r.finish?'风帆归港，鲸重新回到海里。':isTouch?'摇杆左右转舵　·　前推加速，后拉减速':'A D 转舵　·　W S 调速　·　Shift 加速　·　自由环顾';
   }else if(s.dive||s.mode==='flight'||outside){
     g=document.body.classList.contains('touch')?(prefs.hand?'左侧':'右侧')+'箭头控制升降，滑动环顾':'W A S D 移动　·　空格上升　·　Ctrl 下降　·　Shift 加速';
     if(s.mode==='flight'&&!ritual)n='自由环顾，邀请鲸翻身';
   }else if(s.mode==='tower'){
     n='白昼灯塔　·　海拔 37 米';g='沿回廊走一圈，听风从海上来';
   }else{
     if(hot[0]?.sub&&hot[0].id!=='show')n=hot[0].sub;
     if(s.zone==='pier'&&!hot.length)n='经过夜市，走到码头尽头看烟火';
     if(s.zone==='forest'&&!hot.length)n='林道深处，有一座长满青苔的观潮台';
     if(s.zone==='tunnel'&&!hot.length&&s.inTunnel>.07)n='沿着水光往前走';
     if(document.body.classList.contains('touch'))g=prefs.hand?'右侧移动　·　左侧跳跃和滑动环顾':'左侧移动　·　右侧跳跃和滑动环顾';
     else if(!touched&&!started)g='<span><b>W A S D</b> 漫步</span><i></i><span>点击进入游戏视角</span><i></i><span>点击开启声音</span>';
     else if(!hot.length)g='<span><b>W A S D</b> 漫步</span><i></i><span><b>Shift</b> 加速</span><i></i><span>单击进入游戏视角</span>';
     else if(s.inTunnel>0)g='停在琥珀附近，听一声蝉鸣';
     else if(hot[0]?.id==='flight')g='自由环顾　·　滚轮变焦　·　H 收起界面';
     else if(hot.some(o=>o.id==='pop'))g='点一下夜空，为自己放一朵烟花';
     else if(hot[0]?.id==='seatOnLand')g='坐下歇一会儿，看看列车从眼前经过';
     else g='自由环顾　·　M 地图　·　J 回声册';
   }
   if(!s.vendor)setHTML(vendor,'');
   if(plain){g='';if(!s.cabin&&s.mode!=='sail')n=''}
   if(s.scope)n=Math.round(630/s.camera.fov)/10+' ×';
   if(s.chiming)g='';
   set(sign,n);setHTML(guide,g);
   const air=s.dive||s.mode==='flight'||outside;
   id('jump').hidden=!!s.vendor||!!s.chiming||!!s.scope||!!s.bench||air||s.mode==='sail';
   rise.hidden=sink.hidden=!air;
   touchPad.hidden=!!s.chiming||!!s.vendor||!!s.bench;
   runButton.hidden=!!s.chiming||!!s.scope||!!s.vendor||!!s.bench;
   document.body.classList.toggle('altitude',air);
   document.body.classList.toggle('shopping',!!s.vendor);
   document.body.classList.toggle('atSea',s.mode==='sail');
   document.body.classList.toggle('hasActs',hot.length>0);
   document.body.classList.toggle('withTip',!!n);
 }
 return {readSong:()=>storage(key+'-song',[]),writeSong:line=>save(key+'-song',line),init,start,cursor,note,stamp,cut,record,close,closeFloat,engage,controlsFree,sync,photo,map,album,help,mute,float,fullscreen,clean:toggleClean,run,act,applyQuality,
   get panel(){return panelKind},get menu(){return menuKind},get paused(){return !!panelKind},get audio(){return audioUp},get stamps(){return unlocked},get hidden(){return clean}};
}
