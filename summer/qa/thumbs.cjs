// From work/hightide: node qa/thumbs.cjs
// One offline mobile Edge context. Only screenshot checkpoints paint the WebGL scene.
'use strict';
const check = require('./standalone.cjs');
const portrait = {width:390, height:844}, landscape = {width:844, height:390};
const diff = (a,b) => Math.abs(Math.atan2(Math.sin(a-b), Math.cos(a-b)));
const travel = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const fixed = n => +n.toFixed(4);

check(async ({page,hold,shot,report}) => {
  await hold(true);
  const cdp = await page.context().newCDPSession(page);
  const pause = ms => page.waitForTimeout(ms);
  let orientation, fingers = false;
  Object.assign(report, {checks:[], layouts:{}, poses:{}, input:[], notes:[],
    method:'Offline mobile Chromium emulation. CDP touch input. Frozen clock with input.step + tick. Map interrupt uses M. Blur is a dispatched window focus event.'});
  function verify(condition,what,detail) {
    const label = orientation + '/' + what;
    report.checks.push({label,ok:!!condition,detail});
    if (!condition) report.errors.push(label + ' ' + JSON.stringify(detail ?? 'failed'));
  }
  // Observe trusted pointer events only. No references to private gesture state.
  await page.evaluate(() => {
    const active = new Map(), trace = [];
    window.thumbLog = {active,trace};
    for (const type of ['pointerdown','pointerup','pointercancel','lostpointercapture']) {
      document.addEventListener(type,e => {
        if (e.pointerType !== 'touch') return;
        const el=e.target.closest('button,input,#pad,canvas') || e.target;
        const name=el.id || el.dataset.pref || el.dataset.range || el.getAttribute('aria-label') || el.tagName;
        if (type==='pointerdown') active.set(e.pointerId,name);
        if (type==='pointerup'||type==='pointercancel') active.delete(e.pointerId);
        trace.push([type,e.pointerId,name,e.isTrusted,active.size]);
      },true);
    }
  });
  // Let Chromium deliver coalesced pointer moves before draining the view delta.
  const flush = () => page.evaluate(() => new Promise(done =>
    requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  async function step(seconds=0,paint=false) {
    await page.evaluate(([s,paint])=>{
      ART.input.step(1/60);
      if (!ART.hud.paused) ART.tick(s,paint);
    },[seconds,paint]);
  }
  async function pose(label) {
    const p = await page.evaluate(() => {
      const {s,nav,hud,prefs,input}=ART, f=nav.pos;
      const down=[...window.thumbLog.active.values()];
      const captured=[...document.querySelectorAll('#pad,#frame,#mobileTools button')]
        .filter(el=>[...window.thumbLog.active.keys()].some(id=>el.hasPointerCapture(id))).map(e=>e.id);
      return {mode:s.mode,zone:s.zone,panel:hud.panel,free:hud.controlsFree(),focus:document.activeElement.id,
        touch:document.body.classList.contains('touch'),left:document.body.classList.contains('southpaw'),
        hand:prefs.hand,size:prefs.buttonSize,lock:input.locked,
        x:f.x,y:f.y,z:f.z,yaw:s.bearing,pitch:s.pitch,jump:s.jump || 0,move:{...nav.move},
        grabbing:document.querySelector('#frame').classList.contains('grabbing'),
        nub:document.querySelector('#nub').style.transform,
        on:[...document.querySelectorAll('#mobileTools button.on')].map(e=>e.id),down,captured};
    });
    report.poses[orientation+'-'+label]=p;
    return p;
  }
  function idle(p,physical=true) {
    return !Object.values(p.move).some(Boolean) && !p.grabbing && !p.on.length &&
      (!p.nub || p.nub==='none') && !p.lock && (!physical || (!p.down.length && !p.captured.length));
  }
  async function screen(label,paint=true) {
    if (paint) await step(0,true);
    await shot(orientation+'-'+label);
  }
  // Include action buttons, not just the two fixed control clusters. Check actual
  // hit targets as well as geometry, to catch invisible overlays over a button.
  async function layout(label) {
    const result = await page.evaluate(() => {
      const buttons={},overlap=[],blocked=[],outside=[];
      for (const el of document.querySelectorAll('#hud button, #pad')) {
        const r=el.getBoundingClientRect(), style=getComputedStyle(el);
        if (!r.width || !r.height || style.visibility==='hidden' || style.display==='none') continue;
        const x=r.x+r.width/2,y=r.y+r.height/2;
        const key=el.id || el.dataset.hint || el.getAttribute('aria-label') || el.innerText;
        const top=document.elementFromPoint(x,y);
        if (!el.contains(top)) blocked.push([key,top?.closest('button,#pad')?.id || top?.id || top?.tagName]);
        if (r.x<-.5 || r.y<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5) outside.push(key);
        for (const [id,b] of Object.entries(buttons)) {
          const w=Math.min(r.right,b.r)-Math.max(r.left,b.l),h=Math.min(r.bottom,b.b)-Math.max(r.top,b.t);
          if (w>1 && h>1) overlap.push([key,id,+w.toFixed(1),+h.toFixed(1)]);
        }
        buttons[key]={x,y,w:r.width,h:r.height,l:r.left,t:r.top,r:r.right,b:r.bottom};
      }
      return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,buttons,overlap,blocked,outside};
    });
    report.layouts[orientation+'-'+label]=result;
    const {buttons:b,width,overlap,blocked,outside}=result;
    const air=label==='air',needed=['mapBtn','bookBtn','flyBtn','helpBtn','pad','jog',...(air?['rise','sink']:['jump'])];
    const missing=needed.filter(k=>!b[k]);
    verify(!missing.length && (air?!b.jump:!b.rise&&!b.sink),label+' controls',missing);
    verify(!overlap.length && !blocked.length && !outside.length,label+' hit test',{overlap,blocked,outside});
    const left=await page.evaluate(()=>ART.prefs.hand);
    verify(b.pad && b.jog && (b.pad.x>width/2)===left && (b.jog.x<width/2)===left,
      label+' handedness',{left,pad:b.pad?.x,jog:b.jog?.x});
    return b;
  }
  async function dispatch(type,points=[]) {
    const touchPoints=points.map(({x,y},i)=>({x:Math.round(x),y:Math.round(y),id:i+1,radiusX:3,radiusY:3,force:.78}));
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    fingers=!!points.length;
  }
  const start = (...p) => dispatch('touchStart',p);
  const move = (...p) => dispatch('touchMove',p);
  async function end(cancel=false) {
    if (fingers) await dispatch(cancel?'touchCancel':'touchEnd');
    await flush();await step();
  }
  async function tap(selector,fraction=.5,delay=55) {
    const element=page.locator(selector).first();
    await element.waitFor({state:'visible',timeout:3500});
    if (selector.startsWith('#panel')) {
      await element.evaluate(el => el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
      await flush();
    }
    const target=await element.evaluate((el,part)=>{
      const b=el.getBoundingClientRect(),x=Math.round(b.x+b.width*part),y=Math.round(b.y+b.height/2);
      const hit=document.elementFromPoint(x,y);
      return {x,y,ok:el.contains(hit),hit:hit?.id||hit?.tagName};
    },fraction);
    if (!target.ok) throw new Error('Touch target blocked: '+selector+' '+JSON.stringify(target));
    await start(target);await end();await pause(delay);await step();
  }
  async function closePanel() {
    await tap('#panel [data-close]');
    const p=await pose('closed-'+report.checks.length);
    verify(!p.panel && p.free && p.focus==='frame' && idle(p),'close restores canvas focus and controls',p);
  }
  // One CDP event carries the complete contact set. Finger 1 drives the stick,
  // finger 2 turns on canvas and finger 3 hits a distinct action target.
  async function gesture(b,button,label,seconds=.23) {
    const before=await pose(label+'-before');
    const pad=b.pad, sign=before.left?-1:1;
    const {width,height}=page.viewportSize();
    const look={x:width*(before.left?.43:.57),y:height*.41};
    const lookHere=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,look);
    verify(lookHere==='frame',label+' unobstructed camera area',lookHere);
    await start(pad,look,b[button]);
    for(let i=1;i<=3;i++) {
      const t=i/3;
      // Mirror both axes after swapping hands, so repeated turns leave the
      // horizon in view for the flight screenshots.
      await move({x:pad.x,y:pad.y-pad.w*.35*t},{x:look.x+sign*57*t,y:look.y-sign*22*t},b[button]);
    }
    await flush();await step(seconds);
    const p=await pose(label+'-active');
    const d=travel(before,p),yaw=diff(before.yaw,p.yaw),pitch=Math.abs(before.pitch-p.pitch);
    verify(p.down.length===3 && ['pad','frame',button].every(id=>p.down.includes(id)) && p.grabbing,
      label+' simultaneous touch targets',p.down);
    verify(p.move.z>.6 && d>.12 && yaw>.05 && pitch>.015 && !p.lock,
      label+' movement and look',{distance:fixed(d),yaw:fixed(yaw),pitch:fixed(pitch)});
    if (button==='jump') verify(p.jump>.15 && p.mode==='walk',label+' airborne',p.jump);
    if (button==='jog') verify(p.move.run && p.on.includes('jog'),label+' jog engaged',p.move);
    return p;
  }
  async function run(size) {
    await page.setViewportSize(size);
    await pause(230);
    await page.evaluate(()=>{ART.hud.run('bloom');ART.tick(.25,true)});
    await pause(760);
    const first=await pose('start');
    verify(first.touch && first.mode==='walk' && !first.lock,'touch scheme',first.touch);
    const b=await layout('start');
    const defaults=(p,buttons)=>!p.hand && !p.left && p.size===1 &&
      buttons.pad?.x<size.width/2 && buttons.jump?.x>size.width/2;
    verify(defaults(first,b),'start uses left stick and right jump at 1x',first);
    await screen('start',false);
    const jumping=await gesture(b,'jump','jump');
    verify(defaults(jumping,await layout('jump')),'jump uses left stick and right jump at 1x',jumping);
    await screen('jump');await end();
    await step(.94);
    const landed=await pose('landed');
    verify(idle(landed) && landed.jump<.01,'release and land',landed);

    // First open and close with normal mobile taps. Then interrupt a held drag
    // separately, so a successful keyboard shortcut cannot mask a dead map icon.
    await tap('#mapBtn',.5,430);
    const opened=await pose('map');
    verify(opened.panel==='map' && !opened.free,'touch opens map',opened.panel);
    await screen('map',false);await closePanel();
    await gesture(b,'jog','interrupt');
    await page.keyboard.press('m');await flush();
    const interrupted=await pose('held-map');
    verify(interrupted.panel==='map' && idle(interrupted,false),'map clears held inputs',interrupted);
    await end(true);await pause(415);await closePanel();
    await step(.86);const stopped=await pose('resumed');await step(.27);
    const still=await pose('stationary');
    verify(idle(still) && travel(stopped,still)<.012 && diff(stopped.yaw,still.yaw)<.0001,'no drift after map',still);

    await tap('#helpBtn',.5,425);
    await tap('#panel [data-pref=hand]');
    // Both runs begin with stock controls. Exercise mirrored controls at both
    // size limits, without carrying a non-default layout into the next run.
    const grow=orientation==='portrait';
    await tap('#panel [data-range=buttonSize]',grow?.98:.02);
    const settings=await pose('settings');
    verify(settings.hand!==first.hand && settings.hand===settings.left && (grow?settings.size>1.10:settings.size<.94),
      'touch handedness and size settings',{left:settings.left,size:settings.size});
    await screen('settings',false);await closePanel();
    const changed=await layout('resized');
    const scale=settings.size/first.size;
    verify(['pad','jump','jog'].every(id=>Math.abs(changed[id].w/b[id].w-scale)<.035),
      'rendered controls scale',{scale,pad:changed.pad.w/b.pad.w,jump:changed.jump.w/b.jump.w});
    await screen('resized');
    await gesture(changed,'jump','switched');await end(true);await step(.96);
    const canceled=await pose('canceled');
    verify(idle(canceled) && canceled.jump<.01,'touchcancel releases controls',canceled);

    await gesture(changed,'jog','blur');
    // Synthetic window blur exercises the app handler, without stealing focus
    // from the user's foreground browser or starting another browser window.
    await page.evaluate(()=>window.dispatchEvent(new FocusEvent('blur')));
    await step(.05);const blurred=await pose('blur');
    verify(idle(blurred,false),'blur clears inputs before physical release',blurred);
    await end(true);await step(.86);
    await tap('#flyBtn');await step(.12);
    const air=await pose('air');verify(air.mode==='free','enter free flight',air.mode);
    const flying=await layout('air');
    const up=await gesture(flying,'rise','rise',.73);
    verify(up.move.y>.9 && up.y>air.y+1 && up.on.includes('rise'),'climb while moving and turning',fixed(up.y-air.y));
    await screen('rise');await end();await step(.82);
    const high=await pose('high');
    await start(flying.sink);await flush();await step(.45);
    const low=await pose('low');
    verify(low.move.y<-.9 && low.y<high.y-1 && low.on.includes('sink'),'descend',fixed(low.y-high.y));
    await screen('sink');await end();await step(.86);
    const released=await pose('released');verify(idle(released),'flight controls released',released);
    await tap('#flyBtn');await step(.18);
    const ground=await pose('ground');verify(ground.mode==='walk' && idle(ground),'land and restore controls',ground);
    await layout('landed');await screen('landed');
    if (orientation==='portrait') {
      // Reset through the real control in this isolated browser context. Do not
      // edit storage or navigation state to fake the default layout.
      await tap('#helpBtn',.5,425);
      await tap('#panel [data-cmd=reset]',.5,425);
      await closePanel();
      const reset=await pose('reset');
      verify(defaults(reset,await layout('reset')),'restore default controls before rotating',reset);
    }
  }
  try {
    for (const [name,size] of Object.entries({portrait,landscape})) {
      orientation=name;
      try {
        await run(size);
      } catch (error) {
        report.errors.push(name+' '+String(error.stack || error).slice(0,1000));
        await shot(name+'-error').catch(()=>{});
      } finally {
        if (fingers) await end(true).catch(()=>{});
        const events=await page.evaluate(()=>window.thumbLog.trace.splice(0));
        report.input.push({orientation,events});
        const downs=events.filter(e=>e[0]==='pointerdown');
        verify(downs.length>=3 && downs.every(e=>e[3]),'trusted touch pointers',downs.length);
        console.log(name,'checks',report.checks.length,'errors',report.errors.length);
      }
    }
    const a=report.poses['portrait-reset'],b=report.poses['landscape-start'];
    verify(!!a && !!b && b.hand===a.hand && b.size===a.size,'rotation preserves reset controls',{before:a?.size,after:b?.size});
  } finally {
    await cdp.detach().catch(()=>{});
    report.passed=report.checks.filter(c=>c.ok).length;
    console.log('touch assertions',report.passed+'/'+report.checks.length);
  }
},{pre:'thumb-',report:'thumbs',...portrait,
   context:{viewport:portrait,isMobile:true,hasTouch:true,deviceScaleFactor:1.5}});
