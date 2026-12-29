import {readMesh} from './binary.js';
import {bank,slots} from './musicSamples.js';
import {makeScore} from './musicScore.js';

const {min,max,sin,exp,abs,sqrt,round,hypot}=Math;
const sat=x=>max(0,min(1,x));
const ramp=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const between=(a,b)=>a+Math.random()*(b-a);
const clampPan=p=>min(.96,max(-.96,p));
const sampleHz=32000;
const bases={p:[38,45,52,59,66,73,80,87],g:[42,49,56,63,70,77],s:[43,55,67,79],m:[79]};
const soundNames=new Set(['grass','wood','stone','sand','train']);
const cooldown={tone:.041,foot:.115,bell:.26,chime:.22,shrine:2.5,call:3,click:.064,photo:.126,page:.14,fish:.14,wings:.62,petal:1,finale:1,firefly:.6,melon:.45,open:.63,arrival:1.5,departure:1.5,rain:1.2,breach:1.3,sail:.72,finish:1.5};

// The browser can decode its embedded bank differently depending on whether
// it compensates for codec delay. Locate the calibration pulse once.
async function unpack(ctx){
 const bytes=readMesh(await bank);
 const buffer=await ctx.decodeAudioData(bytes.buffer);
 const data=buffer.getChannelData(0),hz=buffer.sampleRate;
 let peak=0;
 for(let i=1;i<hz*.19;i++)if(abs(data[i])>abs(data[peak]))peak=i;
 return {buffer,lag:peak/hz-.1};
}
function connect(ctx,parent,level=1){
 const node=ctx.createGain();node.gain.value=level;node.connect(parent);return node;
}
function filter(ctx,target,hz,type='lowpass',q=.62){
 const node=ctx.createBiquadFilter();
 node.type=type;node.frequency.value=hz;node.Q.value=q;node.connect(target);return node;
}
// Early wall reflections open onto a long, dimmer and decorrelated stereo tail.
function impulseResponse(ctx){
 const hz=ctx.sampleRate;
 const ir=ctx.createBuffer(2,round(hz*2.86),hz);
 for(let channel=0;channel<2;channel++){
  const data=ir.getChannelData(channel);
  let lp=0;
  for(let i=round(.021*hz);i<data.length;i++){
   const t=i/hz;
   lp+=(Math.random()-.5-lp)*.31;
   data[i]=lp*.046*sqrt(48000/hz)*exp(-3.13*t)*ramp(.021,.091,t);
  }
  for(const [t,v] of [[.023,.26],[.043,-.14],[.071,.16],[.109,.13],[.156,-.08]]){
   data[round((t+between(0,.008))*hz)]=v;
  }
 }
 return ir;
}
function space(ctx,parent,ir){
 const reverb=ctx.createConvolver();
 reverb.normalize=false;reverb.buffer=ir?.sampleRate===ctx.sampleRate?ir:impulseResponse(ctx);
 reverb.connect(filter(ctx,parent,6940));
 return reverb;
}
// Generate the slow noise beds once while the colour buffers are loading.
function textures(ctx){
 const grainRate=22050;
 const white=ctx.createBuffer(2,round(grainRate*5.675),grainRate);
 for(let c=0;c<2;c++){
  const a=white.getChannelData(c);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 }
 const needle=ctx.createBuffer(1,grainRate*7,grainRate),dust=needle.getChannelData(0);
 for(let i=0;i<dust.length;i++){
  const impulse=Math.random()<.002?between(-.78,.78):0;
  dust[i]=between(-.043,.043)+impulse;
 }
 return {white,needle,ir:impulseResponse(ctx)};
}
function studio(ctx,{buffer,lag},beds=textures(ctx)){
 const out=ctx.createWaveShaper(),curve=new Float32Array(2049);
 for(let i=0;i<curve.length;i++){
  const x=i/1024-1,d=abs(x);
  curve[i]=d<=.59?x:Math.sign(x)*(.59+.29*Math.tanh((d-.59)/.29));
 }
 out.curve=curve;out.connect(ctx.destination);
 const master=connect(ctx,filter(ctx,out,35,'highpass',.71),0);
 const verb=space(ctx,master,beds.ir),buses={},sends={},tone={};
 const targets=new WeakMap();
 function smooth(param,value,dt=.21){
  const old=targets.get(param);
  if(value===old||(value&&abs(old-value)<.003*abs(value)))return;
  targets.set(param,value);
  param.setTargetAtTime(value,ctx.currentTime,dt);
 }
 function bus(key,hz,amount,level=1){
  tone[key]=filter(ctx,master,hz);
  sends[key]=connect(ctx,verb,amount);
  tone[key].connect(sends[key]);
  buses[key]=connect(ctx,tone[key],level);
 }
 bus('music',8930,.55,0);bus('cue',9760,.64,0);
 bus('vinyl',4650,.23,0);bus('air',12800,.097);
 bus('action',13800,.21);bus('water',6100,.31);
 bus('rail',5100,.13,0);bus('echo',8800,.76);
 bus('far',3800,.59);
 const loud=(name,v,dt)=>smooth(buses[name].gain,v,dt);
 const cutoff=(name,f,dt)=>smooth(tone[name].frequency,f,dt);

 const active=new Set();
 // One voice = one region of the shared sample bank with its own release.
 // Clip lengths are constrained even when pitched down, so an adjacent sample
 // can never leak into the end of a note.
 function hit(channel,id,at,v,rate=1,pan=0,hold=Infinity,tail=.19){
  const slot=slots[id];
  if(!slot||v<.002||active.size>=84||!Number.isFinite(rate)||rate<=0)return;
  const [offset,len]=slot;
  const duration=len/sampleHz/rate;
  const stop=min(duration,hold+tail);
  if(stop<.01)return;
  at=max(at,ctx.currentTime+.001);
  const src=ctx.createBufferSource();
  src.buffer=buffer;src.playbackRate.value=rate;
  let target=buses[channel];
  if(abs(pan)>.035){
   const p=ctx.createStereoPanner();p.pan.value=clampPan(pan);p.connect(target);target=p;
  }
  const env=connect(ctx,target,0);
  const fade=max(.002,min(.018,stop*.12));
  env.gain.setValueAtTime(0,at);
  env.gain.linearRampToValueAtTime(v,at+min(.002,fade*.5));
  env.gain.setValueAtTime(v,at+min(hold,stop-fade));
  if(hold<stop-fade)env.gain.exponentialRampToValueAtTime(.001*v,at+stop-fade*.5);
  env.gain.linearRampToValueAtTime(0,at+stop);
  src.connect(env);
  active.add(src);src.onended=()=>active.delete(src);
  src.start(at,offset/sampleHz+lag);
  src.stop(at+stop);
 }
 function note(channel,inst,key,at,v,len,pan){
  const base=bases[inst].reduce((a,b)=>abs(key-a)<abs(key-b)?a:b);
  let drift=between(-.86,.86);
  if(channel==='vinyl')drift+=sin(3.5*at)*4.7+sin(18*at)*1.37;
  const speed=2**((key-base+drift*.01)/12);
  const high=ramp(66,91,key);
  v*=inst==='s'?.84:inst==='m'?.78:inst==='g'?1.037:1;
  hit(channel,inst+base,at,v*(1-.29*high),speed,pan,len,inst==='s'?.79:inst==='g'?.155:.42);
 }
 const score=makeScore(note);

 // The steady layers reuse one decorrelated stereo noise buffer. Slow
 // parameter smoothing keeps camera cuts and changes of weather click-free.
 const {white,needle}=beds,loops=[];
 function bed(channel,hz,type,q,noise=white){
  const g=connect(ctx,buses[channel],0),f=filter(ctx,g,hz,type,q);
  const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.connect(f);
  loops.push([src,Math.random()*noise.duration]);
  return (v,h=hz,dt=.38)=>{
   smooth(g.gain,v,dt);smooth(f.frequency,h,dt);
  };
 }
 const wind=bed('air',411,'lowpass',.75),foam=bed('air',907,'bandpass',.69);
 const rain=bed('air',3500,'lowpass',.71),well=bed('air',1740,'bandpass',.85);
 const depth=bed('water',151,'lowpass',1.1);
 const rumble=bed('rail',142,'lowpass',.83),steel=bed('rail',683,'bandpass',1.41);
 const vinyl=bed('vinyl',4420,'lowpass',.81,needle);

 let state={},lastMix=-1,step=0,nextRail=0,worldQuiet=false;
 let panRail=0,levelRail=0,nearRecord=0,wasRecord=false;
 const clocks=Object.create(null),last=Object.create(null);
 function azimuth(x,z){
  const cam=state.camera,m=cam?.matrixWorld?.elements;
  if(!m)return 0;
  const dx=x-cam.position.x,dz=z-cam.position.z;
  return clampPan((m[0]*dx+m[2]*dz)/max(2,hypot(dx,dz)));
 }
 function volumes(mode,paused){
  const on=!paused&&mode!=='mute';
  if(on&&loops.length){for(const [src,offset] of loops)src.start(ctx.currentTime,offset);loops.length=0}
  if(mode==='ambient'){
   loud('music',0,.071);loud('cue',0,.071);loud('vinyl',0,.071);
  }
  smooth(master.gain,on?1.43:0,on?.044:.019);
 }
 function tick(s,mode,paused){
  state=s;
  const now=ctx.currentTime,initial=lastMix<0;
  if(paused||mode==='mute')return;
  if(now-lastMix<.03)return;
  lastMix=now;
  const p=s.camera?.position||{x:0,y:18,z:-47};
  const near=(x,z,a,b)=>ramp(b,a,hypot(p.x-x,p.z-z));
  const cabin=s.cabin?1:0,sub=s.dive?1:0,cave=sat(s.inTunnel||0);
  const phase=s.whaleStory??s.skyT;
  const sky=s.skyT>=0&&s.skyT<34,fire=s.finaleTime>=0&&s.finaleTime<19;
  const day=sat(s.daylight??1),wet=sat(s.rain||0);
  const sail=s.mode==='sail',speedAtSea=sail?sat((s.sailSpeed||0)/14):0;
  const field=(1-sub)*(1-.89*cave)*(1-.81*cabin);
  const woods=sat(s.woods||0)*field*(sail?0:1);
  const coast=max(ramp(19,2,p.y),near(10,392,24,47),near(-25,11,6,21));
  const forest=sail?0:max(woods,near(6,-52,34,76),near(-1,-124,12,27),near(20,331,18,42));
  const fountain=max(near(34.47,-32.35,1.6,11.7),near(-52,7,2,7));
  const breeze=sat(s.wind??.45);
  const crest=sky?ramp(6,10,phase)*ramp(17,13,phase):0;
  const stars=sky?ramp(18,20.5,phase)*ramp(26,23,phase):0;
  const shimmer=.7+.14*sin(now*.24)+.13*sin(now*.756)+.034*sin(now*1.91);
  const shrine=near(10,392,19,58);
  const ritual=sky||fire,full=mode==='full';
  nearRecord=s.recordOn&&!ritual&&!sub&&!sail?near(30.1,-39.73,4.12,19):0;
  if(nearRecord>0&&!wasRecord&&full)hit('vinyl','stone',now+.1,.081,1.28,0,.08);
  wasRecord=nearRecord>0;
  worldQuiet=!!(sub||cave>.73||s.cicadaTime<3.27);
  const veil=(1-.39*shrine-.16*wet)*(1-.26*woods);
  loud('music',!full||ritual?0:veil*(1-nearRecord)*(1-.16*sub),initial?.038:full&&!ritual?.41:.09);
  loud('cue',full&&ritual?.92:0,full?.061:.083);
  loud('vinyl',full?nearRecord*.86:0,full?.24:.095);
  cutoff('music',sub?1430:9150-5300*cave-1890*cabin,.34);
  smooth(sends.music.gain,.55+.44*cave+.36*sub,.25);
  smooth(sends.action.gain,.17+.71*cave,.29);
  cutoff('action',sub?2220:12200,.28);
  cutoff('air',sub?450:cave>.5?1310:cabin?2730:12900,.22);
  loud('air',.95*(1-.92*sub)*(1-.64*cave)*(1-.65*cabin),.17);
  loud('far',worldQuiet?0:(.19+.81*near(-52,18,24,75))*(1-.85*cabin),.19);
  vinyl(.121);
  score(now,s,nearRecord,full);

  const schedule=(name,lo,hi,fn)=>{
   if(now<(clocks[name]??-1))return;
   clocks[name]=now+between(lo,hi);fn();
  };
  wind((.058+.031*breeze+.12*crest+.055*stars+.084*speedAtSea)*shimmer,285+285*breeze+318*crest+74*sin(now*.41)+374*speedAtSea);
  foam((.009+.038*coast+.024*stars+.013*speedAtSea)*shimmer,660+497*shimmer);
  rain(.062*wet*(.89+.098*sin(now*.82)),4620-1200*wet,.29);
  well(.033*fountain,1540+167*sin(now*2.03));
  depth((.183+.041*sin(.47*now))*sub+.117*cave,146+32*sin(now*.542)+117*cave,.33);
  schedule('wave',2.56,4.2,()=>{
   hit('air','surf',now,.039+.105*coast+.046*stars,between(.82,1.16),between(-.81,.81));
  });
  if(sail){
   schedule('hull',.68-.4*speedAtSea,1.72-.92*speedAtSea,()=>{
    const pan=between(-.91,.91),amount=.024+.046*speedAtSea;
    hit('water','swish',now,amount,between(.86,1.51),pan);
    if(speedAtSea>.52&&Math.random()<.69)hit('water','splash',now+.1,amount*.74,between(.77,1.49),-.74*pan);
   });
   schedule('canvas',2.31,5.41,()=>{
    hit('air','page',now,.041+.057*speedAtSea,between(.43,.83),between(-.45,.46));
    hit('air','wood',now+.39,.039+.026*speedAtSea,between(.63,.89),-.23);
   });
  }
  // A small flock answers across the trail. The nearer pair moves with head
  // rotation, the treetop pair stays wide. A grotto suppresses the upper calls.
  if(woods>.075&&!worldQuiet){
   const birds=woods*ramp(.07,.63,day)*(1-.7*wet);
   const angle=azimuth(6,-115);
   if(birds>.035){
    schedule('canopy',4.8,8.8,()=>{
     hit('air','canopy',now,.064*birds,between(.87,1.13),.58+.32*angle);
     hit('air','bird',now+between(.69,2.01),.035*birds,between(.68,.93),-.73+.17*angle);
    });
    schedule('twigs',2.15,5.33,()=>{
     hit('air','twig',now+between(.1,.82),.039*birds,between(.79,1.21),between(-.94,.94));
    });
    schedule('highCicada',6.74,11.5,()=>{
     hit('air','canopyCicada',now+.26,.036*birds,between(.84,1.07),-.41-.28*angle);
    });
   }
   schedule('leaf',1.11,3.72,()=>{
    const pan=between(-.81,.81);
    hit('air','page',now,.042*woods,between(.43,.78),pan);
    hit('air','grass',now+.19,.039*woods,between(.63,.92),pan*.88);
    if(wet>.11)hit('air','drip',now+.36,.036*woods,between(.83,1.26),pan);
   });
  }
  if(!worldQuiet&&forest>.034&&day>.066){
   schedule('summer',7.82,11.7,()=>{
    hit('air','cicada',now,.027*day*forest*(1-.83*wet),between(.85,1.07),between(-.87,.87));
   });
   schedule('trees',9.31,14.12,()=>{
    hit('air','cicada',now+.83,.017*day*forest*(1-.88*wet),between(.72,.86),between(-.7,.7));
   });
   if(!ritual&&wet<.5&&woods<.31)schedule('bird',13,32,()=>{
    hit('air','bird',now+between(.46,3),.023*forest*day,between(.74,1.08),between(-.92,.92));
   });
  }
  if(!worldQuiet&&day<.82&&forest>.07)schedule('insects',4.7,7.63,()=>{
   hit('air','cricket',now,.021*forest*(1-day)*(1-.73*wet),between(.73,1.12),between(-.83,.83));
  });
  if(wet>.08||fountain>.11||cave>.34||coast>.83){
   const drip=max(wet,.59*fountain,.61*cave,.15*coast);
   if(!sub)schedule('drops',.24/drip,.95/drip,()=>{
    hit(cave>.4?'echo':'air','drip',now,.056*drip,between(.47,1.52),between(-.84,.84));
   });
  }
  if(fountain>.23)schedule('well',2.2,4.17,()=>{
   hit('air','bubble',now,.039*fountain,between(.91,1.46),azimuth(34.47,-32.35)*.65);
  });
  if(sub){
   if(!clocks.deep)clocks.deep=now+between(13,23);
   schedule('current',2.4,5.63,()=>hit('water','bubble',now,.103,between(.56,1.13),between(-.64,.64)));
   schedule('deep',23,51,()=>hit('water','whale',now+2.8,.071,between(.73,.88),.35));
  }
  const bell=max(near(27.48,-35.9,3,12),near(-45.85,2.7,2,11));
  if(field*bell>.13&&!ritual)schedule('windbell',5.1,12.63,()=>{
   hit('air','glass',now+.27,.048*bell,between(.87,1.35),between(-.67,.67));
   hit('air','glass',now+.57,.023*bell,between(1,1.74),between(-.74,.74));
  });
  if(sky&&phase>=24&&phase<25)schedule('rise',8,10,()=>{
   hit('water','whale',now,.093,.95,.29);
  });

  // Track joints pass two axles in succession. Speed changes the delay
  // between axles and the interval to the next joint, not just the pitch.
  const focus=s.focus||{x:1e4,z:1e4};
  const speed=abs(s.speed||0),run=sat(speed/17.6);
  levelRail=cabin?1:near(focus.x,focus.z,16,94)*field;
  panRail=cabin?0:azimuth(focus.x,focus.z)*.75;
  loud('rail',levelRail,.17);
  cutoff('rail',cabin?2830:5510);
  rumble(.023+.171*sqrt(run),108+167*run,.17);
  steel(.009+.044*run,486+542*run,.19);
  if(levelRail>.014&&speed>.74&&now>=nextRail){
   const tempo=14.8/speed;
   nextRail=now+min(2.4,tempo);
   const volume=(.031+.129*run)*(cabin?.84:1);
   hit('rail','joint',now,volume,between(.81,1.01),panRail-.11);
   hit('rail','joint',now+min(.48,2.33/speed),volume*.72,between(.84,1.1),panRail+.11);
  }
 }


 function effect(name,arg){
  const now=ctx.currentTime;
  if(now-(last[name]??-1e5)<(cooldown[name]??.1))return;
  last[name]=now;
  const fx=(id,v,delay=0,rate=1,pan=0,channel='action',len)=>hit(channel,id,now+delay,v,rate,pan,len);
  const keys=(list,v,dt=.16,channel='echo',inst='m')=>{
   list.forEach((n,i)=>note(channel,inst,n,now+i*dt,v*(1-.08*i),1.83,(i-list.length*.5)*.14));
  };
  switch(name){
   case 'foot':{
    if(state.dive)return;
    const side=++step%2?-.15:.15;
    const id=arg==='water'?'swish':soundNames.has(arg)?arg:'stone';
    const v=id==='swish'?.098:id==='wood'?.089:.076;
    fx(id,v*between(.78,1.12),0,between(.88,1.14),side);
    if(state.rain>.64&&id!=='swish')fx('swish',.018,.02,1.26,side);
    break;
   }
   case 'tone':{
    const {k,side,tone}=arg;
    const midi=k-(tone===2?24:tone?12:0);
    note('echo',tone===2?'s':'m',midi,now+.002,tone===2?.108:.139,tone?2.46:1.6,side);
    note('echo',tone===2?'m':'p',midi-(tone===2?-12:12),now+.015,.091,1.99,side*.7);
    fx('glass',tone?.022:.062,.004,2**((midi-79)/12),side,'echo');
    break;
   }
   case 'bell':case 'chime':{
    const pitch=([.831,.933,1.049,1.245])[step++%4];
    fx('glass',.135,0,pitch,-.21,'echo');
    fx('glass',.073,.152,pitch*1.508,.2,'echo');
    fx('glass',.052,.487,pitch*1.125,-.32,'echo');
    if(name==='bell')fx('glass',.034,.863,pitch*1.507,.26,'echo');
    break;
   }
   case 'shrine':
    fx('shrine',.232,0,.999,azimuth(10,392)*.3,'echo');
    break;
   case 'splash':
    fx('splash',.155,0,between(.83,1.21),-.25,'water');
    fx('swish',.091,.12,.79,.33,'water');
    break;
   case 'cicada':{
    const at=azimuth(arg.x,arg.z);
    fx('cicada',.117,0,1.18,at,'air',1.29);
    fx('wings',.086,1.41,1.476,at,'air',.51);
    fx('canopyCicada',.066,3.04,.968,-at*.6+.14,'air',2.342);
    fx('wings',.058,8.09,1.551,at,'air',.53);
    break;
   }
   case 'shell':
    fx('swish',.095,0,.42,-.236,'water');
    fx('drip',.126,.134,1.49,-.27,'echo');
    fx('whale',.093,.33,1.31,.23,'echo');
    fx('splash',.094,1.29,1.71,-.59,'water');
    fx('swish',.069,1.74,1.32,.14,'water');
    fx('splash',.072,2.68,1.54,.52,'water');
    fx('splash',.084,4.44,1.63,.35,'water');
    fx('swish',.061,5.09,1.11,-.33,'water');
    fx('splash',.065,6.26,1.42,-.68,'water');
    break;
   case 'call':
    clocks.deep=now+24;
    fx('drip',.132,.002,.61,-.14,'water');
    fx('whale',.207,.153,1,.14,'echo');
    fx('bubble',.074,.247,.74,-.42,'water');
    fx('whale',.077,1.85,.777,-.31,'water');
    break;
   case 'vendor':
    fx('stone',.088,0,1.78);
    fx('glass',.039,.082,1.61,.12,'action',.31);
    fx('joint',.144,.19,1.5,.1);
    fx('marble',.121,.39,.72,-.16);
    fx('train',.175,.89,1.08);
    fx('marble',.106,.96,.82,-.09);
    break;
   case 'drop':
    fx('wood',.097,0,1.24);
    fx('marble',.069,.036,.87,.08);
    break;
   case 'take':
    fx('page',.063,0,.91,-.18);
    fx('marble',.073,.11,1.037,.15);
    break;
   case 'open':case 'soda':
    fx('stone',.105,0,1.71);
    fx('marble',.216,.141,1,.09);
    fx('fizz',.159,.158,.962,-.08);
    fx('fizz',.078,.204,1.23,.36);
    break;
   case 'stamp':
    fx('page',.062,0,1.48);
    fx('wood',.152,.048,1.14);
    fx('stone',.068,.126,1.76);
    break;
   case 'amber':
    fx('cicada',.039,0,.874,.33,'echo',2.39);
    keys([69,74,81,86,88],.148,.234);
    fx('glass',.083,.98,.49,-.25,'echo');
    break;
   case 'arrival':case 'departure':{
    const arriving=name==='arrival';
    keys(arriving?[81,76,78,74]:[74,76,81],.114,.183,'rail');
    fx('fizz',.087,arriving?.22:.074,.56,panRail,'rail',1.4);
    break;
   }
   case 'door':fx('door',.21,0,arg==='close'?1.12:.96,panRail,'rail');break;
   case 'cloth':fx('page',.076,0,.56,-.15);fx('train',.064,.193,.87);break;
   case 'page':fx('page',.096,0,between(.93,1.36),between(-.34,.34));break;
   case 'click':fx('wood',.062,0,1.91,0,'action',.043);break;
   case 'photo':fx('shutter',.135,0,between(.92,1.11));break;
   case 'wings':
    for(let i=0;i<4;i++)fx('page',.044-i*.007,.181*i,1.4+i*.075,-.38+.21*i);
    break;
   case 'firefly':
    keys([81,86,90,93],.103,.219);fx('glass',.03,1.09,1.78,.35,'echo');break;
   case 'rain':
    for(let i=0;i<6;i++)fx('drip',.055+.008*i,i*.17,between(.82,1.73),between(-.82,.82));
    break;
   case 'finale':fx('page',.055,0,.49);fx('fire',.061,.08,1.7,-.32,'far');break;
   case 'petal':fx('page',.078,0,.57,-.44,'echo');fx('page',.058,.19,.48,.43,'echo');break;
   case 'dive':case 'surface':{
    const down=name==='dive';
    fx('splash',.226,0,down?.81:.94,-.18,'water');
    fx('bubble',.158,.125,down?.79:1.41,.23,'water');
    fx('swish',.099,.404,.87,-.4,'water');
    break;
   }
   case 'melon':case 'well':
    fx('splash',.14,.04,.87,-.14,'echo');
    fx('drip',.118,.34,.61,.25,'echo');
    fx('drip',.089,.86,.82,-.22,'echo');
    fx('drip',.074,1.61,1.16,.13,'echo');
    break;
   case 'fish':
    fx('swish',.11,0,1.27,-.19);fx('drip',.113,.049,between(.81,1.25),.21);
    fx('drip',.069,.34,1.56,-.14);break;
   case 'sail':
    fx('wood',.121,0,.76,-.35);
    fx('page',.088,.06,.43,.26,'air');
    fx('splash',.181,.229,.81,-.27,'water');
    break;
   case 'breach':
    fx('splash',.202,0,.69,-.22,'water');
    fx('surf',.238,.01,1.45,.13,'water');
    fx('whale',.105,.136,1.11,.02,'echo',2.98);
    fx('splash',.174,.54,1.08,.38,'water');
    fx('swish',.108,1.13,.63,-.43,'water');
    break;
   case 'finish':
    keys([74,78,81,86,90],.135,.208,'echo');
    fx('glass',.073,1.17,.831,.35,'echo');
    fx('splash',.095,.31,.74,-.27,'water');
    break;
   case 'record':fx('stone',.093,.017,1.51,-.13);break;
   case 'tower':fx('bird',.038,.49,.71,-.63,'air');break;
  }
 }
 function boom(x,y,z,k=1){
  if(worldQuiet||!state.camera||k<.018)return;
  const p=state.camera.position,d=hypot(x-p.x,y-p.y,z-p.z);
  if(!Number.isFinite(d)||d>282)return;
  const level=ramp(282,95,d)*min(k,1.25),pan=.82*azimuth(x,z);
  const arrive=ctx.currentTime+d/343;
  hit('far','fire',arrive,.315*level,between(.94,1.27)-.22*k,pan);
  hit('far','fire',arrive+.326,.049*level,between(.58,.79),-.46*pan);
 }
 return {tick,effect,boom,volumes};
}

// Build the sound graph behind the loading screen with the device suspended.
// Only the first gesture can start transport. Do not replay events from loading.
export function makeMusic(){
 let ctx,engine,pending,timer,latest,paused=false,mode='full',active=false;
 const queue=[];
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 function resume(){
  if(active&&ctx&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume().catch(()=>{});
 }
 function open(){
  if(!ctx)ctx=new Audio({latencyHint:'interactive'});
  if(!pending){
   pending=unpack(ctx).then(samples=>{
    engine=studio(ctx,samples);
    if(active){
     engine.volumes(mode,paused);
     if(latest)engine.tick(latest,mode,paused);
     if(!paused&&mode!=='mute')for(const [name,arg,time] of queue){
      if(ctx.currentTime-time<.56)engine.effect(name,arg);
     }
    }
    queue.length=0;return true;
   }).catch(err=>{
    console.warn('Sound bank unavailable',err);
    queue.length=0;pending=null;return false;
   });
  }
  return pending;
 }
 function prepare(){
  if(!Audio||mode==='mute'||ctx)return;
  try{
    ctx=new Audio({latencyHint:'interactive'});
    if(ctx.state==='running')ctx.suspend().catch(()=>{});
    open();
  }catch{ctx=undefined}
 }
 function start(){
  if(!Audio)return Promise.resolve(false);
  try{
   active=true;
   const ready=open();
   if(!paused)resume();
   if(engine){engine.volumes(mode,paused);if(latest)engine.tick(latest,mode,paused)}
   return ready;
  }catch{return Promise.resolve(false)}
 }
 function set(value){
  if(!['full','ambient','mute'].includes(value))return;
  mode=value;
  if(!active)return;
  engine?.volumes(mode,paused);
  if(latest)engine?.tick(latest,mode,paused);
 }
 function update(s){latest=s;if(active)engine?.tick(s,mode,paused)}
 function event(name,arg){
  if(!active||!ctx||paused||mode==='mute')return;
  if(engine)engine.effect(name,arg);
  else if(queue.length<8)queue.push([name,arg,ctx.currentTime]);
 }
 function boom(x,y,z,k){if(active&&!paused&&mode!=='mute')engine?.boom(x,y,z,k)}
 function pause(flag){
  if(paused===!!flag)return;
  paused=!!flag;
  if(!ctx||!active)return;
  clearTimeout(timer);
  engine?.volumes(mode,paused);
  if(paused){
   timer=setTimeout(()=>{
    if(paused&&ctx.state==='running')ctx.suspend().catch(()=>{});
   },145);
  }else resume();
 }
 return {prepare,start,set,update,event,boom,pause};
}
