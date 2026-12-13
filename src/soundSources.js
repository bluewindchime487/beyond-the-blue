/* All samples live in memory. They are generated lazily, never downloaded. */
export function sourceSystem(){
const TAU=2*Math.PI, rate=24000
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
function rng(n){
 return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/2147483648-1}
}
function fade(v){v=limit(v,0,1);return v*v*(3-2*v)}
function partial(y,freq,vol,life,phase=0,delay=0){
 if(freq>rate*.4||Math.abs(vol)<.001)return
 const w=TAU*freq/rate,decay=Math.exp(-1/(rate*life))
 const k=2*decay*Math.cos(w),q=decay*decay
 let a=vol*Math.sin(phase-2*w)/q,b=vol*Math.sin(phase-w)/decay
 const start=Math.round(delay*rate),n=Math.min(y.length,start+Math.ceil(rate*life*6.25))
 for(let i=start;i<n;i++){
  const c=b*k-q*a;y[i]+=c;a=b;b=c
 }
}
function shape(y,attack=.006,release=.08,analysis=.5,target=.19){
 let sq=0,max=0
 const n=Math.min(y.length,Math.floor(analysis*rate))
 for(let i=0;i<y.length;i++){
  const v=y[i]*fade(i/(rate*attack))*fade((y.length-1-i)/(rate*release))
  y[i]=v
  if(i<n)sq+=v*v
  if(Math.abs(v)>max)max=Math.abs(v)
 }
 const gain=Math.min(.92/(max+.000001),target/Math.sqrt(sq/n+.00000001))
 for(let i=0;i<y.length;i++)y[i]*=gain
}
// Band-limited turbulent pressure, filtered with two cascaded one-pole sections.
function band(y,lo,hi,rand,amp=1,life=0){
 const l=1-Math.exp(-TAU*lo/rate),h=1-Math.exp(-TAU*hi/rate)
 const k=life>0?Math.exp(-1/(rate*life)):1
 let a=0,b=0,c=0,d=0,mag=amp*Math.sqrt(rate/Math.max(hi-lo,1))
 for(let i=0;i<y.length;i++){
  const v=rand();a+=h*(v-a);b+=h*(a-b);c+=l*(b-c);d+=l*(c-d)
  y[i]+=(b-d)*mag;mag*=k
 }
}
function keys(y,f,key,rand){
 const bright=.41*Math.exp(-f/1020)+.52
 const stretch=.000083+.000095*(f/440)**1.75
 // Tension-dependent partial stiffness, a hammer strike about one ninth in,
 // and two or three vibrating strings sharing a soundboard.
 for(let j=1;j<=21;j++){
  const overtone=f*j*Math.sqrt(1+stretch*j*j)
  if(overtone>9000)break
  const response=1+.42*Math.exp(-((overtone-234)**2)/19200)+.26*Math.exp(-((overtone-457)**2)/63400)
  const node=Math.sin(Math.PI*j*(.112+rand()*.004))
  const power=response*node*Math.pow(bright,j*.54)/Math.pow(j,1.11)
  const life=(1.54/(.84+f/1460))/(.79+.179*Math.pow(j,1.39))
  const phase=.13*rand(),d=f*.00125+.077
  partial(y,overtone,power*.64,life,phase)
  partial(y,overtone-d*j,power*.328,life*.923,phase+.033)
  if(f>120)partial(y,overtone+.74*d*j,power*.247,life*.773,phase-.035)
  partial(y,overtone+.71*d*j,power*(.11+.072*j),.094/(1+.125*j),phase-.04*j)
 }
 // Damper felt and the bridge responding to the attack.
 band(y,95,3120,rand,.029,.014)
 partial(y,106+3*rand(),.024,.032,.12)
 partial(y,299+4*rand(),.015,.023,.34)
 shape(y,.0034,.18,.56,.193)
}
function strings(y,f,rand){
 for(let j=1;j<=22;j++){
  const detune=1+.000017*j*j,pluck=.211+.002*rand()
  const mag=Math.sin(Math.PI*j*pluck)*Math.cos(.15*j)/Math.pow(j,1.25)
  const life=(.86+.085*rand())/(1+.128*j)
  const w=f*j*detune
  const body=.79+.44*Math.exp(-((w-196)**2)/5600)+.28*Math.exp(-((w-343)**2)/12838)
  partial(y,w,mag*body,life,-.3*j)
  partial(y,w*1.0026,.23*mag*body,.56*life,-.1*j)
 }
 band(y,350,5850,rand,.028,.012)
 partial(y,96+4*rand(),.09,.078)
 partial(y,188+4*rand(),.083,.039)
 shape(y,.0031,.12,.38,.17)
}
function bowed(y,f,rand){
 for(let n=1;n<8;n++){
  const a=.79/n**1.55
  for(let j of [-1,0,1]){
   const freq=f*n*(1+j*.0041+.00072*rand())
   partial(y,freq,a*(j?.33:.44),8,rand()*Math.PI)
  }
 }
 shape(y,.56,.62,1.37,.174)
}
function chime(y,f){
 for(const [p,v,t] of [[1,1,1.21],[2.003,.174,.61],[2.738,.086,.31],[4.018,.039,.24],[5.52,.016,.174]]){
  partial(y,f*p,v,t,.003)
  partial(y,f*p-.701,v*.28,t*.69,.18)
 }
 shape(y,.005,.14,.44,.22)
}
function call(y,style,r){
 const base=[961,734,1002,680][style]
 const len=y.length
 let phase=0,rough=0
 for(let i=0;i<len;i++){
  const x=i/len
  rough=rough*.986+.014*r()
  const voice=base*(.76+.51*fade(x/.207)-.33*fade((x-.212)/.497)-.18*fade((x-.677)/.3)+.021*Math.sin(x*7)+rough*.157)
  phase+=TAU*voice/rate
  const rasp=1+.101*Math.sin(phase*.037)
  const harmonic=.58*Math.sin(phase)+.244*Math.sin(phase*2+.26)+.102*Math.sin(phase*3+.57)+.036*Math.sin(phase*4)
  const bend=.17+.16*Math.cos(x*6.5-1)+.67*Math.sin(Math.PI*(x**.6))
  y[i]=harmonic*bend*rasp*fade(x/.16)*fade((1-x)/.53)
 }
 band(y,440,2090,r,.012,.45)
 shape(y,.031,.127,.51,.144)
}
function buffers(ctx,seconds,nChannels=1){
 return ctx.createBuffer(nChannels,Math.ceil(seconds*rate),rate)
}
function makeNote(ctx,name,n){
 const f=440*2**((n-69)/12),rand=rng(n*5077+33)
 const out=buffers(ctx,{key:5.4,pluck:3.55,bow:5.3,bell:4.1,air:.202}[name]),y=out.getChannelData(0)
 if(name==='key')keys(y,f,n,rand)
 if(name==='pluck')strings(y,f,rand)
 if(name==='bow')bowed(y,f,rand)
 if(name==='bell')chime(y,f)
 if(name==='air'){band(y,3200,6900,rand,.093,.018);shape(y,.003,.03,.045,.093)}
 return out
}
function instruments(ctx,cache=new Map()){
 const piano=cache,effects=cache
 return {
  note(voice,n){
   const base=voice==='air'?70:Math.round(n/3)*3
   const id=voice+base
   if(!piano.has(id))piano.set(id,makeNote(ctx,voice,base))
   return [piano.get(id),2**((n-base)/12)]
  },
  effect(name,n=0){
   const id=name+n
   if(effects.has(id))return effects.get(id)
   const rand=rng(n*2811+414)
   let bank
   if(name==='gull'){
    bank=buffers(ctx,[.68,.94,.47,.79][n])
    call(bank.getChannelData(0),n,rand)
   }else if(name==='joint'){
    bank=buffers(ctx,.462)
    const y=bank.getChannelData(0)
    const q=1+.038*rand()
    for(let [hz,a,t] of [[86,.27,.026],[126,.294,.025],[197,.107,.044],[321,.271,.019],[467,.14,.031],[573,.096,.062],[879,.13,.052],[1373,.118,.087],[2093,.114,.042],[3082,.082,.018]]){
     partial(y,hz*q,a,t)
     partial(y,hz*q*.956,a*.29,t*.62,0,.019)
    }
    band(y,140,2490,rand,.264,.033);band(y,990,6000,rand,.19,.016)
    shape(y,.0029,.019,.09,.139)
   }else if(name==='far'){
    bank=buffers(ctx,2.151)
    const y=bank.getChannelData(0)
    for(const f of [246.94,310.93])for(let j=1;j<6;j++){
      partial(y,f*j,1/j**1.54,2.5,.9*rand())
      partial(y,f*j*1.002,.14/j,2.1,.24*rand())
    }
    band(y,320,1480,rand,.037,1.1)
    shape(y,.32,.83,1.3,.145)
   }
   effects.set(id,bank)
   return bank
  }
 }
}
function bed(ctx,name,duration,n=0){
 const rand=rng(77122+14941*n),out=buffers(ctx,duration,name==='rail'?1:2)
 for(let i=0;i<out.numberOfChannels;i++){
  let y=out.getChannelData(i)
  if(name==='wind'){
   band(y,92,450,rand,.88);band(y,190,1750,rand,.31);band(y,2650,7700,rand,.042)
  }
  if(name==='surf'){
   band(y,285,1180,rand,.42);band(y,960,4300,rand,.335);band(y,1340,6950,rand,.1)
   for(let b=0;b<72;b++){
    const duration=.009+.013*(.5+.5*rand()),freq=460*2**(1.16+1.18*rand())
    const start=Math.floor((rand()*.5+.5)*y.length),vol=.09+.063*rand()
    const m=Math.min(y.length-start,Math.floor(duration*rate*5))
    for(let q=0;q<m;q++){
     const t=q/rate
     y[q+start]+=vol*Math.sin(TAU*freq*t*(1+.87*t))*Math.exp(-t/duration)*fade(t/.0031)
    }
   }
   let bubble=0
   for(let j=0;j<y.length;j++){
    if(rand()>.991)bubble=rand()
    y[j]*=1+.151*bubble
   }
  }
  if(name==='rail'){
   band(y,67,314,rand,.67);band(y,360,1477,rand,.322);band(y,1500,3485,rand,.208)
   for(let [x,v] of [[46.8,.24],[93.6,.087],[158,.084],[184,.025],[321,.041],[601,.02]]){
    partial(y,x,v,1e5)
   }
  }
  // Blend the ends before enabling a continuous loop, with matched power.
  const N=y.length,n=Math.round(.156*rate)
  let total=0
  for(let j=0;j<N;j++)total+=y[j]*y[j]
  const gain=.138/Math.sqrt(total/N)
  for(let j=0;j<N;j++)y[j]*=gain
  const w=TAU/(n*4)
  for(let j=0;j<n;j++)y[j]=y[j]*Math.sin(w*j)+y[N-n+j]*Math.cos(w*j)
  y.fill(0,N-n)
 }
 return out
}
function room(ctx){
 const rate=ctx.sampleRate,s=24000/rate,g=Math.sqrt(s),out=ctx.createBuffer(2,Math.ceil(1.99*rate),rate),r=rng(581)
 for(let i=0;i<2;i++){
  const y=out.getChannelData(i)
  for(const [d,v] of [[.022,.19],[.041,.13],[.067,.117],[.111,.071],[.162,.056],[.243,.045]]){
   y[Math.floor(rate*(d+.006*r()))]=v*(i*2-1)
  }
  band(y,150*s,4250*s,r,.007*g,.356/s)
  band(y,280*s,1820*s,r,.0046*g,.617/s)
  for(let j=0;j<y.length;j++)y[j]*=fade(j/(.041*rate))*fade((y.length-j)/(.256*rate))
 }
 return out
}
return {room,bed,instruments}
}

// One local work thread leaves the animation thread free while the soundboard is built.
function generate(samples,api){
 const {rate,notes,loops}=samples
 const ctx={sampleRate:rate,createBuffer(n,len,hz){
  const planes=Array.from({length:n},()=>new Float32Array(len))
  return {planes,hz,numberOfChannels:n,getChannelData:i=>planes[i]}
 }}
 const send=(id,b)=>postMessage({id,hz:b.hz,channels:b.planes},b.planes.map(a=>a.buffer))
 for(const args of loops)send(args[0],api.bed(ctx,...args))
 send('space',api.room(ctx))
 const cache=new Map(),bank=api.instruments(ctx,cache)
 for(let i=0;i<6;i++)bank.effect('joint',i)
 for(let i=0;i<4;i++)bank.effect('gull',i)
 bank.effect('far')
 for(let [id,b] of cache)send(id,b)
 for(let i=0;i<notes.length;i++){
  const [type,n]=notes[i]
  const [sample]=bank.note(type,n)
  send(type+n,sample)
  if(i===Math.min(10,notes.length-1))postMessage({id:'ready'})
 }
 postMessage({id:'done'})
}
export const loops=[['wind',6.89,21],['surf',5.49,23],['rail',7.64,27]]
export function buildSamples(ctx,notes,ready){
 const cache=new Map()
 if(window.Worker&&window.URL?.createObjectURL){
  let worker,url,initialized=false
  const quit=()=>{if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);worker=null;url=null}
  const start=()=>{if(!initialized){initialized=true;ready(cache)}}
  try{
   const src='self.onmessage=e=>('+generate.toString()+')(e.data,('+sourceSystem.toString()+')())'
   url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
   worker=new Worker(url,{name:'Blue Cape · strings and wind'})
   worker.onmessage=({data})=>{
    if(!worker)return
    const {id,hz,channels}=data
    if(id==='ready'){start();return}
    if(id==='done'){quit();return}
    const b=ctx.createBuffer(channels.length,channels[0].length,hz)
    for(let j=0;j<channels.length;j++)b.copyToChannel(channels[j],j)
    cache.set(id,b)
   }
   worker.onerror=e=>{e.preventDefault();quit();start()}
   worker.postMessage({rate:ctx.sampleRate,notes,loops})
   return quit
  }catch(e){quit()}
 }
 ready(cache)
 return ()=>{}
}
