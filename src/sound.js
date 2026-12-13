/* Beyond the Blue — stereo score and field in a single, user-started context.
   The audio clock owns musical time. Route distance owns the axles and bells.
   No sockets, microphone, external sound files, samples or autoplay. */
import {playBar,barLength} from './soundScore.js'
import {sourceSystem,buildSamples,loops} from './soundSources.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const mix=(x,y,f)=>x+(y-x)*f
const soften=(p,t,v,d=.09)=>p.setTargetAtTime(v,t,d)
const stations=[.0,546,1158,1786,2354,2724]
const line=2917.89219
function wrap(d){return ((d+line/2)%line+line)%line-line/2}
const near=(track,at,r)=>Math.exp(-((wrap(track-at)/r)**2))
const scoreMix={pluck:.252,key:.214,bow:.216,bell:.178,air:.109}
function enumerate(){
 const list=new Map()
 function use(voice,n){
  const base=voice==='air'?70:Math.round(n/3)*3
  list.set(voice+base,[voice,base])
 }
 for(let n of [76,83,81,78])use('bell',n)
 for(let cycle of [0,1])for(let i=0;i<barLength();i++)playBar(i,cycle,use)
 return [...list.values()]
}
function collect(state){
 const f=state.focus||{x:0,y:8.3,z:0},cam=state.camera,p=cam?.position||{x:35,y:13,z:32}
 const x=f.x-p.x,y=f.y-p.y,z=f.z-p.z
 const distance=Math.max(.1,Math.hypot(x,y,z))
 const mat=cam?.matrixWorld?.elements
 const right=mat?(mat[0]*x+mat[1]*y+mat[2]*z)/distance:0
 const daylight=state.daylight??1
 const track=state.track??(state.travel||0)
 const speed=state.scrub?0:(state.speed??11.8)*(state.rate??1), cabin=state.cabin||state.mode==='cabin'
 const closeness=Math.pow(1+distance*distance/942,-.68)
 const wind=.44+.85*(state.wind??.63)
 const surfStrength=.24+.76/(1+Math.max(-1,p.y-2)/23)
 const station=Math.max(near(track,stations[1],64),near(track,stations[4],95))
 const shore=clamp(near(track,stations[1],126)+near(track,stations[4],226)+near(track,stations[3],124))
 return {track,distance,cabin,daylight,wind,surfStrength,closeness,station,speed,shore,right}
}
// The mixer is independent of browser timing for reproducible offline testing.
export function soundMixer(ctx,cache=new Map()){
 const {room,bed,instruments}=sourceSystem();const bank=instruments(ctx,cache)
 function gain(to,g=1){
  const b=ctx.createGain();b.gain.value=g;b.connect(to);return b
 }
 function filter(to,type,hz,q=.51){
  const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=hz;b.Q.value=q;b.connect(to);return b
 }
 function pan(to,p){
  if(!ctx.createStereoPanner)return gain(to)
  const node=ctx.createStereoPanner();node.pan.value=clamp(p,-1,1);node.connect(to);return node
 }
 function sustain(name,duration,dest,seed){
  const src=ctx.createBufferSource()
  src.buffer=cache.get(name)||bed(ctx,name,duration,seed);src.loop=true;src.loopEnd=src.buffer.duration-.156
  const bus=gain(dest,0);src.connect(bus);src.start()
  return {src,vol:bus.gain}
 }
 const master=gain(ctx.destination,0)
 const glue=ctx.createDynamicsCompressor()
 glue.threshold.value=-14;glue.ratio.value=3.49;glue.knee.value=7;glue.attack.value=.003;glue.release.value=.162
 glue.connect(master)
 const mixBus=filter(glue,'highpass',36,.57)
 const wet=ctx.createConvolver();wet.normalize=false;wet.buffer=cache.get("space")||room(ctx)
 wet.connect(filter(gain(mixBus,.68),'lowpass',5400))
 const music=gain(mixBus,0),field=gain(mixBus,1),outdoors=filter(field,'lowpass',9850),railTone=filter(field,'lowpass',3020)
 const outsideVol=gain(outdoors,.97),roomSends=gain(wet,.64),ambSend=gain(wet,.19)
 music.connect(roomSends)
 outdoors.connect(ambSend)
 const rail=pan(railTone,0),railBus=gain(rail,.94)
 const [breeze,fizz,roll]=loops.map(([name,duration,seed])=>sustain(name,duration,name==='rail'?railBus:outsideVol,seed))
 const horizon=ctx.createDelay(.9);horizon.delayTime.value=.343
 horizon.connect(filter(gain(mixBus,.069),'lowpass',2940))
 music.connect(horizon)

 function voice(buffer,rate,start,duration,volume,p,dest,release=.37,attack=.002){
  const src=ctx.createBufferSource(),spatial=pan(dest,p)
  src.buffer=buffer;src.playbackRate.value=rate
  const env=gain(spatial,0);src.connect(env)
  const end=start+Math.min(buffer.duration/rate,duration+release)
  const sustain=Math.min(start+duration,end-.035)
  const g=env.gain
  g.setValueAtTime(0,start)
  g.linearRampToValueAtTime(volume,start+Math.min(attack,(sustain-start)*.5))
  g.setValueAtTime(volume,sustain)
  g.setTargetAtTime(0,sustain,.169*(end-sustain))
  g.linearRampToValueAtTime(0,end)
  src.start(start);src.stop(end+.008)
 }
 function tone(name,n,start,duration,strength,p,group=music){
  const [buffer,rate]=bank.note(name,n)
  voice(buffer,rate,start,duration,scoreMix[name]*strength,p,group,name==='bow'?.96:name==='key'?.737:.47)
 }
 function effect(name,num,t,pitch,level,p,dest){
  const sound=bank.effect(name,num)
  voice(sound,pitch,t,sound.duration/pitch,level,p,dest,.008)
 }
 let scoreBar=0,cycle=0,nextMeasure=.13,nextBird=3.13,flight=0
 let railNo=-1,lastTravel=NaN,currentMode='off',lastT=0,prevDistance=0,gate=false
 let bellAt=-30,inStation=false,hornAt=-20,openedMusic=false
 const timers=[.44,.88,1.38,.74,1.07,.97,1.45,.9,1.12]
 const soundOnset=ctx.currentTime
 function mute(t=ctx.currentTime){
  if(gate){soften(master.gain,t,0,.043);gate=false}
 }
 function schedule(state,mode,t=ctx.currentTime){
  if(mode==='off'||state.paused){mute(t);return}
  let changed=mode!==currentMode
  if(!gate||changed){
   if(!gate)soften(master.gain,t,.89,.124)
   if(changed){
    if(mode==='music'){
     if(!openedMusic)nextMeasure=t+.13
     else nextMeasure=Math.max(t+.12,nextMeasure)
     openedMusic=true
    }
    soften(music.gain,t,mode==='music'?1:0,.17)
    soften(field.gain,t,mode==='music'?.78:1.13,.31)
   }
   currentMode=mode;gate=true
  }
  const now=t-soundOnset,dt=now-lastT
  const {track,distance,cabin,daylight,wind,surfStrength,closeness,station,speed,shore,right}=collect(state)
  const v=clamp(Math.abs(speed)/11.8,.08,2.4)
  const travel=state.travel??(track||0)
  const cut=!(dt>0&&dt<.33)||Math.abs(travel-lastTravel)>8
  const doppler=clamp(cut?0:(prevDistance-distance)/dt,-50,50)
  const railGain=(cabin?.76:1.036*closeness)*clamp(.082+.903*Math.sqrt(v),.12,1.27)
  const soft=cabin?.39:1
  const tide=.5+.5*Math.sin(.827*now+.571*Math.sin(.67*now)+1.58*Math.sin(.113*now))
  const gust=.56+.19*Math.sin(.32*now+.76*Math.sin(.27*now))+.25*Math.sin(.869*now+.24*Math.cos(.685*now))
  soften(outdoors.frequency,t,cabin?1550:12200,.16)
  soften(outsideVol.gain,t,soft,.23)
  soften(breeze.vol,t,.136*(.71+.56*gust)*wind*(.94+.1*daylight),.258)
  soften(fizz.vol,t,.165*surfStrength*(.364+.96*tide*tide)*(.78+.24*daylight)*(1-.49*shore),.162)
  soften(roll.vol,t,.174*railGain*(.91+.12*gust),.105)
  soften(roll.src.playbackRate,t,(.596+.395*v)*(1+doppler*.00213),.082)
  soften(railTone.frequency,t,cabin?2220:mix(1200,6150,closeness),.184)
  if(rail.pan)soften(rail.pan,t,cabin?.064:clamp(right*.89,-.88,.88),.097)
  // One pair of joints for every rail length, with a quieter echo on the next bogie.
  const number=Math.floor(travel/14.2)
  if(number!==railNo&&railGain>.011&&!cut&&Math.abs(speed)>.2&&Math.abs(number-railNo)===1){
   const variant=Math.abs(number%6)
   const attack=t+.035+.014*Math.sin(number*27.26)
   const gain=railGain*(cabin?.67:.90)*(.397+.071*Math.sin(number*32.264)+.042*Math.cos(number*.487))
   const gap=clamp((1.98+.073*Math.cos(.391*number))/speed,.086,.41)
   const p=cabin?.19:.071
   effect('joint',variant,attack,1.+.015*Math.sin(number),gain,p,railBus)
   effect('joint',(variant+1)%6,attack+gap,.961,gain*(.697+.186*Math.sin(.643*number)),-p,railBus)
   const other=cabin?.46:1
   effect('joint',(variant+4)%6,attack+gap*3.31,1.066,gain*.371*other,p,railBus)
   effect('joint',variant,attack+gap*4.31,.979,gain*.27*other,p,railBus)
  }
  if(Math.abs(wrap(track-stations[1]))>83)inStation=false
  if(!state.scrub&&!inStation&&station>.63&&near(track,546,92)>.56&&closeness>.088&&now-bellAt>21){
   let i=0
   for(const n of [76,83,81,78,76]){
    tone('bell',n,t+.212+[0,.513,.842,1.492,2.086][i],1.66,(i===4?.56:.487)*(cabin?1.49:1)*Math.sqrt(closeness),.25, outsideVol);i++
   }
   bellAt=now;inStation=true
  }
  if(!state.scrub&&(near(track,2605,35)>.62||near(track,1091,31)>.76)&&now-hornAt>71&&closeness>.07){
   effect('far',0,t+.12,.998,.085+.087*closeness,-.49,outsideVol)
   hornAt=now
  }
  // Small arcs, not a periodic bird loop.
  if(now>=nextBird){
   const q=timers[flight%timers.length],p=.684*Math.sin(flight*27.1-1.65)
   if(daylight>.25){
    const a=(.076+.032*Math.cos(flight*2.3))*(.51+.49*daylight)
    effect('gull',flight%4,t+.034,.956+.075*Math.cos(flight*2.062),a,p,outsideVol)
    if(flight%3!==1)effect('gull',(flight+2)%4,t+1.16+q*.65,1.047,a*.629,p*.42,outsideVol)
   }
   nextBird=now+9.1+10.2*q+.71*Math.sin(now)
   flight++
  }
  if(mode==='music'&&t+.258>=nextMeasure){
   nextMeasure=Math.max(t+.057,nextMeasure)
   const beat=nextMeasure
   nextMeasure+=playBar(scoreBar,cycle,(name,n,offset,duration,volume,p)=>tone(name,n,beat+offset,duration,volume,p))
   scoreBar++
   if(scoreBar>=barLength()){cycle++;scoreBar=0;nextMeasure+=3.28}
  }
  railNo=number;lastTravel=travel;prevDistance=distance;lastT=now
 }
 return {schedule,mute}
}
export function createSound(){
 let ctx=null,engine=null,stopBuild=null,mode='off',interval=0,stopTimer=0,state={},dead=false
 function wanted(){return mode!=='off'&&!state.paused&&!document.hidden&&!dead}
 function tick(){
  if(!engine||!wanted())return
  engine.schedule(state,mode)
 }
 function refresh(){
  if(!ctx||!engine||dead)return
  if(wanted()){
   clearTimeout(stopTimer);stopTimer=0
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   tick()
   if(!interval)interval=setInterval(tick,49)
  }else{
   clearInterval(interval);interval=0;engine.mute()
   clearTimeout(stopTimer)
   stopTimer=setTimeout(()=>{if(!dead&&!wanted()&&ctx.state==='running')ctx.suspend().catch(()=>{})},357)
  }
 }
 function set(value){
  if(dead||!['off','music','nature'].includes(value))return false
  if(value!=='off'&&!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)return false
   try{
    ctx=new Audio({latencyHint:'balanced'})
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
    stopBuild=buildSamples(ctx,enumerate(),cache=>{
     if(dead)return
     engine=soundMixer(ctx,cache)
     refresh()
    })
    document.addEventListener('visibilitychange',refresh)
   }catch(e){
    if(ctx)ctx.close().catch(()=>{})
    ctx=null;engine=null;return false
   }
  }
  mode=value;refresh();return true
 }
 let paused=false
 return {set,update(current){
  state=current
  if(paused!==!!state.paused){paused=!!state.paused;refresh()}
 },dispose(){
  dead=true;document.removeEventListener('visibilitychange',refresh)
  clearTimeout(stopTimer);clearInterval(interval)
  if(stopBuild)stopBuild()
  if(ctx){engine?.mute();const closing=ctx;setTimeout(()=>closing.close().catch(()=>{}),248)}
  ctx=null;engine=null
 }}
}
