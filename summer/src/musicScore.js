// 《寄给明天的海》 — original score in D. The ferry theme gradually trades
// places between the felt piano, guitar and high celesta. All notes are written
// here; the player's position changes the orchestration, never the harmony.
// Voicings are spelled bass first. Extra tones sit well above the bass.
const chords={
 D:[38,45,50,54,57,62,64,69], DF:[42,45,50,54,57,64,69,74],
 D6:[38,45,50,54,59,62,66,69], DA:[45,50,54,57,62,64,66,69],
 G:[43,50,54,59,62,66,69,74], GB:[47,50,55,59,62,67,69,74],
 G6:[43,50,55,59,64,67,69,74], Gm:[43,50,55,58,64,67,70,74],
 Gs:[45,52,55,59,62,67,71,74], AC:[37,45,52,57,61,64,71,76],
 A:[45,52,57,61,64,69,71,76], As:[45,52,57,59,62,64,69,74],
 A7:[45,52,55,61,64,67,69,73], AG:[43,52,57,61,64,69,71,73],
 Fm:[42,49,52,57,61,64,69,73], FA:[45,49,54,57,61,64,69,73],
 Bm:[35,42,50,54,57,62,66,73], BA:[45,50,54,59,62,66,69,74],
 B7:[47,54,57,63,66,69,71,75], BD:[39,47,54,57,63,66,69,71],
 Em:[40,47,52,55,59,64,66,71], E7:[40,47,52,56,59,62,66,71],
 EE:[44,47,52,56,59,62,64,71], E9:[40,47,52,55,62,66,67,71],
};
const keys={L:54,V:57,W:59,Z:61,1:62,2:64,3:66,4:67,5:69,6:71,7:73,
 a:74,b:76,c:78,d:79,e:81,f:83,g:85,h:86,i:88,k:90,x:70,y:63,u:68};
const patterns=[
 '0..1.3.4..2.', '0.12.4.3.2.1', '0..13.4.3.5.', '0.123.5.4.2.',
 '0.1.32.4.3..', '0..2.4..3.1.', '0.12.345.3.2', '0..1..3..4..',
 '0..14..35.4.', '0.1.345.43.2', '0....3..4...', '0..1.2..3.21',
];
// Each mark is an eighth note in 12/8. Hyphens keep a key down. Dots lift it.
// The opening ascent A–E–D, echoed by F#–A–B, comes back in the night music.
const daytime=[
 ['D','5---b-a--3.5',0],['DF','6--5-3--2---',7],['G','..3.5-a--6-5',2],['As','2---1--..2.3',5],
 ['D','5----b.a-3.5',1],['AC','6--5--2-..3.',2],['Bm','3---2-1--..V',3],['BA','1--3--5--.3.',4],
 ['G','6--a--5-3-2-',8],['DF','3----.1-.2.3',1],['Em','4---3-2--1.2',6],['A7','5-----...2.3',7],
 ['D','a----.b-c-5-',2],['FA','7--5--3-.2-3',1],['Bm','6---5-3--1-2',6],['BD','y--3--5---3.',5],
 ['Em','4-3-2-6--5-4',1],['DF','3----.a--...',8],['Gs','6---5-4--2-1',4],['A','2---7-5--...',7],
 ['Bm','..3.5-6--a-7',3],['Fm','5---2.3-.5..',11],['G','6----.a-e-d-',6],['D','c-----...a.5',2],
 ['E7','6--u--2---3.',1],['Em','4-----..3-2-',5],['Gm','1---2-4--x--',7],['As','5-----......',10],
 ['G','a----.e-d-b-',6],['AG','7--b--5--7-a',1],['Fm','b---a-7--5-3',9],['Bm','6----.5-3-1-',3],
 ['Em','..2.3-4--6-a',8],['DF','c--b--a--.5.',1],['G','6--a--d-..c.',6],['As','b---a-5---..',0],
 ['G','a----e.d--b-',9],['AG','7--5--b-.c-d',1],['Fm','c---b-7---5.',6],['Bm','6---a-3--5.6',8],
 ['Em','4--6--5.3-2-',3],['DF','3----.a--.5.',5],['Gm','4--2--1-..2-',7],['As','5-----..3.2.',10],
 ['D6','1-----......',7],['G','......3-..5.',10],['DF','2---1-...V--',0],['As','......2---3.',7],
];
const moonlight=[
 ['G','...3..5---a.',10],['A','b--7--5----.',5],['Fm','3----.2..5..',0],['Bm','1---.3..6---',7],
 ['Em','4--.3-2--..1',5],['DF','3--------...',7],['G6','...5.4..2--.',0],['As','1-----......',10],
 ['D','5---b-a----.',4],['FA','..3.5-7--.b-',5],['Bm','a--6--3--2-1',2],['BA','V------...1.',7],
 ['G','2--..3.5--6.',8],['DF','3--1--a---5.',0],['Gm','4---2-1---..',7],['As','2-----......',10],
 ['Bm','..a.b-c--5--',2],['A','7----.b-a-5-',1],['G','6---5-3..2..',0],['D','1---5-2---..',7],
 ['E9','..6..a4---3.',8],['Fm','2--3--5--7--',5],['G','6--a--d---c.',2],['Gs','b-----..a-5-',0],
 ['G','3---4-5--..6',7],['AG','7--5--2----.',5],['Fm','3----.2---..',7],['Bm','1--.3.5--a--',0],
 ['Em','6---5.4.3.2.',8],['DF','3--1--...V..',10],['Gs','2--.4-5--...',7],['D6','1-----......',10],
];
// Full sail. An anacrusis in bars 4, 12 and 20 lets the same tune stretch
// out across two octaves. The bow line opens up as the boat reaches speed.
const crossing=[
 ['G','..3.5-6--a--',6],['A','7--b--5---..',1],['Fm','3---5-7--b--',3],['Bm','a---6-3-.5.6',9],
 ['G','a--.b-d---c-',1],['A','b--7--5-.a-b',6],['D6','c-----a--.5.',2],['DA','2---3-5--.a.',5],
 ['Bm','c--a--6---5-',9],['A','7---b-e---b-',6],['G','d---c-a--.6.',1],['DF','5--a--3-.5.6',3],
 ['Em','4--6--a---b-',6],['Fm','c--b--7--5--',2],['G','6---a-d--c-b',3],['Gs','a---5-2--3-5',8],
 ['D','5---b-a--3.5',6],['AC','6--5--2---3-',2],['Bm','3--6--a--7-5',9],['Fm','7---b-c-.b.a',1],
 ['G','d---c-a--5-6',6],['A','7--5--b-.c-d',1],['D6','e----.c--a--',9],['DA','5-----3--5--',5],
];
// Café cut. Four straight beats, a delayed off-beat, and rolled chords.
const vinyl=[
 ['G','..5-6.5-3-.4'],['A','5--.7--.2--.'],['Fm','..b-a-7--5.3'],['Bm','6----.3--5-.'],
 ['Em','4-3.2-..W-1.'],['DF','3---..1-..5.'],['Gm','4.2-1.2--4..'],['As','5------.....'],
 ['D','5--.b-a-.3.5'],['AC','6.5--.2---..'],['Bm','3-2-1-..a.6.'],['B7','5---3--.y--.'],
 ['Em','4---6-5-4-2.'],['A','7..5..2--3..'],['D6','1---3--.V---'],['DA','....1.2--3-.'],
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const frac=x=>x-Math.floor(x);
const grain=(i,t=0)=>frac(Math.sin(i*143.43+t*7.384)*12677.237);
function part(length){
 const notes=[];
 function add(t,inst,n,v,len,pan=0){
  if(v>0)notes.push([t,inst,n,v,len,pan]);
 }
 function line(t,tick,seq,v,instrument='p',pan=.07){
  for(let j=0;j<seq.length;j++){
   const n=keys[seq[j]];
   if(n===undefined)continue;
   let l=1;
   while(seq[j+l]==='-')l++;
   const accent=1+(j%3===0?.066:-.032)+(grain(t,j)-.5)*.099;
   const hold=l*tick+.16;
   add(t+tick*j+.025*grain(j,t),instrument,n,v*accent,hold,pan);
  }
 }
 function finish(){return {length,notes:notes.sort((a,b)=>a[0]-b[0])}}
 return {add,line,finish};
}
function passage(score,night,sail=false){
 const lengths=score.map((_,i)=>{
  const beat=sail?.212:night?.293:.249;
  return 12*beat*(1+.018*Math.cos(.44*i)+(i%8===7?.054:i%4===3?.022:0));
 });
 const track=part(lengths.reduce((a,b)=>a+b,0));
 let t=0;
 score.forEach(([ch,phrase,motion],i)=>{
  const c=chords[ch],tick=lengths[i]/12;
  const crest=sail?i%8>=3:night?(i>=16&&i<24):(i>=28&&i<44);
  const lean=(!night&&!sail&&i>=20&&i<28)||(night&&i<8);
  const v=(night?.921:1)*(crest?1.1:lean?.91:1)*(.96+.044*Math.sin(i*.92));
  const pluck=(!night&&i>=12&&i<20)||(night&&i>=8&&i<16);
  const line=pluck?'g':'p',hand=pluck?'p':'g';
  track.line(t,tick,phrase,.215*v,line,pluck?-.09:.105);
  const p=patterns[motion];
  for(let j=0;j<12;j++){
   if(p[j]==='.')continue;
   const k=Number(p[j]);
   const l=(j===0?.163:j%3===0?.112:.086);
   const span=(j===0?11:(j%3===0?6:3.55))*tick;
   const loose=t+tick*j+.019*grain(i,j);
   track.add(loose,j===0?'p':hand,c[k],v*l*(.93+.16*grain(j,i)),span,j===0?-.07:-.27+grain(53*i,j)*.11);
   if(j===0&&(crest||i%4===0))track.add(loose+.034,hand,c[2],.076*v,4.5*tick,-.18);
  }
  // Violas, celli and bowed harmonics stay in the same hand position.
  const air=crest?.096:lean?.049:night?.068:.055;
  if(i>=3||night)track.add(t,'s',c[2],air*v,12.4*tick,.36);
  if(crest||night||i%4===3)track.add(t+.074,'s',c[4],air*.76*v,12*tick,-.35);
  if(crest)track.add(t+.112,'s',c[5],air*.47*v,11.5*tick,.25);
  if(i%4===3||i%4===1){
   track.add(t+tick*7.1,'m',c[5]+12,.05*v,tick*6,.41);
   track.add(t+tick*9.05,'m',c[4]+12,.046*v,tick*5,.36);
  }
  if((night&&i%4===0)||(!night&&i%8===6)){
   const motif=night?[5,4,2]:[3,4,5];
   motif.forEach((k,j)=>track.add(t+tick*(2+j*3),'m',c[k]+12,.047*v,1.86,.57-j*.14));
  }
  t+=lengths[i];
 });
 return track.finish();
}
function cafe(){
 const len=2.81,track=part(vinyl.length*len);
 vinyl.forEach(([ch,phrase],i)=>{
  const t=i*len,c=chords[ch];
  track.line(t,len/12,phrase,.231,'g',.01);
  for(let j=0;j<4;j++){
   const when=t+len*j/4;
   track.add(when,'p',c[j%2===0?0:1],j%2===0?.17:.126,.52,-.06);
   if(i%4===3&&j===3)continue;
   for(const k of [2,3,4]){
    track.add(when+len*(j%2===0?.133:.064)+.015*k,'g',c[k],.073+.012*grain(i,j+k),j%2===0?.28:.47,.05);
   }
   if(j===1||j===3)track.add(when+.012,'p',c[5],.092,.47,.08);
  }
 });
 return track.finish();
}


// 34 seconds, the same melody compressed into 6/8. The music is held just
// above the shoreline for three seconds between the two halves of the ritual.
function migration(){
 const t=part(34);
 const bars=[
  ['D','5---b-a---..'],['DF','3---5-6---..'],['G','a---5-3--2..'],['As','2-----..2.3.'],
  ['Bm','3--5--6---a-'],['A','b--7--5--7-a'],['G','6---a-d---c-'],['Gs','b---a-5-----']
 ];
 bars.forEach(([ch,phrase],i)=>{
  const c=chords[ch],v=.71+.05*i;
  t.line(2*i,1/6,phrase,.215*v);
  const step=i<4?2:1;
  const p=[0,1,2,3,4,5,4,3,5,4,3,2];
  for(let j=0;j<12;j+=step)t.add(2*i+j/6,j===0?'p':'g',c[p[j]],(j===0?.172:.09)*v,j===0?2.04:.88,-.23);
  for(let k=2;k<=4;k++)t.add(2*i+.021*k,'s',c[k],v*(k===2?.117:.083),2.36,k%2?.47:-.39);
  if(i>=4)t.add(2*i+.48,'m',c[5]+12,v*.058,1.87,.52);
 });
 t.add(15.95,'s',57,.061,2.81,-.33);
 t.add(16.26,'m',86,.061,2.72,.26);
 t.add(16.84,'p',76,.078,2.16,.05);
 t.add(17.38,'m',81,.048,2.13,-.34);
 const rain=[98,93,90,86,83,81,78,76,74,71,69,66,64,62,59,57,54,50,45];
 rain.forEach((n,i)=>{
  const u=i/(rain.length-1);
  const at=19+4.78*(1-(1-u)**1.36);
  t.add(at,i<7?'m':'p',n,.06+.067*u,1.89,.57*Math.sin(i*.81));
  if(i%2&&i<12)t.add(at+.17,'m',n+5,.032,1.27,-.27);
 });
 t.add(19.1,'s',43,.07,2.9,.31);
 t.add(20.1,'s',59,.056,3.16,-.38);
 t.add(21.78,'s',45,.095,2.46,.21);
 t.add(21.83,'s',62,.079,2.42,-.32);
 const rising=[['G','a----e.d--b-'],['A','7--b--5--7-a'],['Fm','c---b-7--5-3'],['Gs','6----a.b--5-'],['D6','a-----------']];
 rising.forEach(([ch,phrase],i)=>{
  const at=24+2*i,c=chords[ch],last=i===4;
  t.line(at,1/6,phrase,last?.196:.227);
  for(let k=1;k<5;k++)t.add(at+.036*k,'s',c[k],.105-k*.007,last?3.04:2.32,k%2?.47:-.45);
  [0,1,2,3,4,5,6,5,4,3,2,1].forEach((k,j)=>{
   if(last&&j>5)return;
   t.add(at+j/(last?12:6),j%3===0?'p':'g',c[k],j===0?.168:.099,j===0?2:1.53,.18-.034*k);
  });
  t.add(at+.1,'m',c[5]+12,.051,2.28,.31);
 });
 t.add(32.53,'m',81,.052,3,-.45);
 t.add(32.95,'m',86,.056,3,.32);
 return t.finish();
}
function lanterns(){
 const p=part(19);
 const hits=[0,1.72,3.43,5.04,6.78,8.52,10.29,11.97,13.78,15.59];
 const bars=[
  ['G','...3.5'],['A','7---5-'],['Fm','3-b-a-'],['Bm','6--5-3'],
  ['Em','4-6-a-'],['DF','c---b-'],['G','a-6-5-'],['Gs','b--a-5'],
  ['D6','a-----'],['D','5---..']
 ];
 bars.forEach(([ch,phrase],i)=>{
  const t=hits[i],len=(hits[i+1]||18)-t,c=chords[ch];
  const v=i===0?.66:i===9?.64:1;
  p.line(t,len/6,phrase,.207*v);
  const pattern=i===9?[0,1,2,3]:[0,2,3,4,5,3];
  pattern.forEach((k,j)=>{
   p.add(t+j*len/6,j===0?'p':'g',c[k],(j===0?.175:.099)*v,1.2,-.23);
   if(j===3||j===4)p.add(t+j*len/6+.071,'m',c[k]+12,.051*v,1.6,.46);
  });
  for(const j of [2,4,5])p.add(t+.03*j,'s',c[j],(.103-.005*j)*v,len+.53,j===4?.46:-.36);
 });
 p.add(16.46,'p',66,.121,2.9,.16);p.add(16.77,'m',86,.067,2.8,.25);
 return p.finish();
}

// Look ahead in audio time rather than placing notes directly on render frames.
// Visual cues can hitch independently. A late frame skips expired attacks,
// and restarting a cue explicitly resets its cursor.
const horizon=.26;
export function makeScore(play){
 const songs={day:passage(daytime,false),night:passage(moonlight,true),record:cafe(),sail:passage(crossing,false,true),sky:migration(),finale:lanterns()};
 const scene={name:'',start:0,next:0,age:0},record={name:'',start:0,next:0,age:0};
 let night=false;
 function run(head,name,now,s,loc){
  const track=songs[name],sync=Number.isFinite(loc),vinyl=name==='record';
  if(name!==head.name||(sync&&loc+.6<head.age)){
   head.name=name;head.start=sync?now-loc:now+(vinyl?.19:.086);
   head.next=0;head.age=0;
  }
  if(sync&&Math.abs(head.start+loc-now)>.115)head.start=now-loc;
  let age=now-head.start;
  if(!sync&&age>=track.length){
   head.start+=track.length*Math.floor(age/track.length);
   age=now-head.start;head.next=0;
  }
  head.age=age;
  while(head.next<track.notes.length&&track.notes[head.next][0]<age+horizon){
   let [t,inst,key,v,len,pan]=track.notes[head.next++];
   if(t<age-.071)continue;
   if(!sync&&!vinyl){
    const depth=s.dive?1:clamp(s.inTunnel||0,0,1);
    const flight=s.zone==='flight'?1:0;
    const sail=name==='sail'?clamp((s.sailSpeed||0)/14,0,1):0;
    if(name==='sail'&&inst==='s')v*=.84+.54*sail;
    if(name==='sail'&&inst==='g')v*=1.13;
    if(name==='sail'&&inst==='p'&&key>77&&sail>.6){
     play('music','m',key+12,Math.max(now+.006,head.start+t+.049),.039,1.17,.49);
    }
    if(depth>.32&&inst==='g'&&v<.13)continue;
    if(depth&&inst==='p'&&key>60){inst='m';v*=.68;len+=.81}
    if(inst==='s')v*=1+.46*depth+.23*flight+.18*(s.warmth||0);
    if(inst==='m')v*=1+.34*flight+.28*depth;
    if(s.cabin&&inst==='g')v*=1.15;
   }
   play(vinyl?'vinyl':sync?'cue':'music',inst,key,Math.max(now+.006,head.start+t),v,len,pan);
  }
 }
 return function score(now,s,recordLevel,full){
  const sky=s.skyT>=0&&s.skyT<34,fire=s.finaleTime>=0&&s.finaleTime<19;
  if(s.daylight>.55)night=false;
  else if(s.daylight<.29)night=true;
  const name=sky?'sky':fire?'finale':s.mode==='sail'?'sail':night?'night':'day';
  if(!full){scene.name=record.name='';return}
  if(recordLevel<.995||sky||fire)run(scene,name,now,s,sky?s.skyT:fire?s.finaleTime:undefined);
  else if(scene.name)scene.name='';
  if(recordLevel>.001)run(record,'record',now,s);
  else record.name='';
 };
}
