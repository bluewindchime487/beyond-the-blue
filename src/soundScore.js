/* Blue Cape · an original suite for felt hammers, steel strings and sea air.
   The short names are diatonic, in E major. Uppercase pitches override the key.
   Each space marks one quaver, a dash sustains, a dot lets the dampers fall. */
const tonic={c:1,d:3,e:4,f:6,g:8,a:9,b:11,C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const pitch=n=>tonic[n[0]]+12*(1+Number(n[1]))
const chords={
 E:'e2 b2 e3 g3 b3 f4', E6:'e2 b2 c3 g3 b3 e4', Eg:'g2 b2 e3 f3 b3 e4',
 Eb:'b2 e3 f3 g3 b3 e4', Emaj:'e2 b2 d3 g3 b3 f4', E7:'e2 b2 D3 g3 b3 e4',
 A:'a2 e3 g3 b3 c4 e4', Ae:'e2 a2 e3 g3 c4 e4', A6:'a2 e3 f3 a3 b3 c4',
 Am:'a2 e3 f3 a3 C4 e4', Ag:'g2 c3 e3 g3 a3 b3', Af:'f2 a2 c3 e3 a3 b3',
 B:'b2 d3 f3 a3 b3 c4', B4:'b2 f3 a3 b3 c4 e4', Bd:'d2 b2 d3 f3 b3 e4',
 B7:'b2 f3 a3 b3 d4 f4', C:'c2 g2 e3 g3 b3 d4', Ce:'e2 g2 c3 g3 b3 d4',
 C7:'c2 g2 F3 g3 b3 d4', C9:'c2 b2 e3 g3 b3 d4', F:'f2 c3 e3 a3 c4 g4',
 F7:'f2 c3 e3 f3 a3 c4', Fb:'b2 f3 a3 b3 c4 e4',
 G:'g2 d3 f3 g3 b3 d4', G7:'g2 d3 f3 C4 d4 g4', Gc:'C2 g2 d3 f3 g3 C4',
 D:'D2 a2 f3 a3 c4 e4', Db:'d2 b2 f3 a3 b3 d4', Ab:'b2 e3 a3 b3 c4 e4',
}
const harmony=Object.fromEntries(Object.entries(chords).map(([k,v])=>[k,v.split(' ').map(pitch)]))
const prelude=[
 ['E',' . . . b4 c5 - g4 -'],['Ae','f4 - . . e4 - . .'],
 ['Emaj','. . . b3 e4 f4 g4 -'],['B4','f4 - - - . . . .'],
 ['A','e4 - g4 - b4 - . g4'],['Eg','f4 - . e4 - d4 . .'],
 ['Af','. b3 c4 e4 f4 - e4 -'],['B4','b3 - - . . . . .']
]
const island=[
 ['E','g4 - b4 c5 - - b4 -'],['Bd','f4 - e4 - d4 - . b3'],
 ['C','e4 - - f4 g4 - b4 -'],['G','g4 - - . . . f4 g4'],
 ['A','a4 - - c5 - b4 g4 -'],['Eg','e4 - - . b3 e4 f4 -'],
 ['F7','a4 - g4 - f4 e4 c4 -'],['B4','e4 - f4 - . . b3 -'],
 ['Eg','. e4 g4 b4 - . b4 -'],['Ce','c5 - - b4 e5 - . d5'],
 ['F','c5 - . g4 - a4 . f4'],['B','b4 - - - . . a4 b4'],
 ['A','c5 - . b4 . a4 g4 -'],['G7','d4 - - . . . f4 -'],
 ['C9','e4 - b3 - c4 e4 f4 -'],['E7','g4 - - - - . . .']
]
const openWater=[
 ['A','. . e4 - - b3 . .'],['B4','. . . e4 f4 - . .'],
 ['G','. . d4 - - - b3 -'],['C','g3 - - - . . . .'],
 ['F','. c4 e4 - - b3 c4 -'],['Eg','b3 - - - . . . .'],
 ['A6','. . e4 f4 a4 - . .'],['B4','b4 - . . . . . g4']
]
const flight=[
 ['A','c5 - - b4 - a4 g4 -'],['B4','f4 - . . b4 - c5 -'],
 ['Eg','e5 - - . d5 c5 b4 -'],['C','g4 - - - . e4 g4 b4'],
 ['F','c5 - - . b4 a4 g4 -'],['Eb','e4 - - . . b3 e4 f4'],
 ['Am','a4 - . g4 - f4 a4 -'],['B','b4 - - . f4 - . b4'],
 ['A','e5 - - d5 - b4 c5 -'],['B7','d5 - - . b4 - f4 -'],
 ['Gc','g4 - b4 d5 - - . b4'],['C9','c5 - - . g4 . b4 -'],
 ['F7','a4 - - . c5 - b4 a4'],['Eg','g4 - . f4 e4 - . b3'],
 ['A6','c4 - e4 - f4 . . a4'],['B4','g4 - f4 - - . . .']
]
const sand=[
 ['E','e4 - - - - . . .'],['Emaj','. . . . . b4 d5 -'],
 ['D','a4 - . . . . . f4'],['A','e4 - - . . . . .'],
 ['A6','. . . b3 c4 - e4 -'],['G','d4 - . b3 - - . .'],
 ['C','g3 - - . . e4 b3 -'],['Ab','c4 - - . . . . .']
]
const tailwind=[
 ['E6','. g4 b4 c5 - b4 g4 -'],['Db','f4 - - . . d4 e4 -'],
 ['C','b4 - e4 g4 - . f4 -'],['G','d4 - - . . b3 f4 g4'],
 ['A','a4 - - . c5 - b4 -'],['Eg','g4 - - . . . f4 -'],
 ['Af','e4 f4 - e4 c4 - - b3'],['Fb','e4 - - - . . . .'],
 ['A','b4 c5 - b4 . g4 e4 -'],['B','f4 - - . . . b4 d5'],
 ['Eg','e5 - - - . d5 c5 b4'],['C','g4 - . . . b3 e4 g4'],
 ['A6','a4 - c5 b4 - a4 . f4'],['G','g4 - - . . b4 f4 -'],
 ['F','e4 - . g4 - f4 e4 -'],['B4','b3 - - - . . . .']
]
const wake=[
 ['E6','. . . b4 c5 - g4 -'],['Ae','f4 - . e4 - . . .'],
 ['E','. . . b3 . e4 f4 g4'],['A','b4 - - - . . g4 -'],
 ['Am','f4 - . . . e4 . .'],['Eb','b3 - - - . . . .'],
 ['A6','. . c4 e4 - . . .'],['E','b3 - - - - - . .']
]
// List of [phrase, pulse, guitar dynamics, bass, string choir, travelling accents].
const pages=[
 [prelude,84,.30,.15,0,0],[island,92,.78,.50,.18,.07],
 [openWater,86,.39,.20,.31,0],[flight,98,.86,.62,.55,.24],
 [sand,82,.33,.12,.29,0],[tailwind,94,.73,.45,.33,.11],[wake,80,.32,.14,.09,0]
]
const strum=[
 [[0,0,1.0],[1,2,.50],[2,4,.74],[3,3,.41],[4,1,.61],[5,5,.71],[6,3,.53],[7,4,.55]],
 [[0,0,.96],[1,3,.57],[2,5,.8],[3,2,.53],[4,1,.62],[5,4,.65],[6.5,3,.5]],
 [[0,0,1],[1.5,4,.58],[2,5,.62],[3,3,.5],[4,1,.70],[5.5,2,.61],[6,4,.58],[7,3,.41]],
 [[0,0,1],[1,2,.53],[2,3,.63],[3,4,.6],[4,5,.52],[5.5,3,.46],[6,2,.46]]
]
export function barLength(){return pages.reduce((sum,[section])=>sum+section.length,0)}
export function playBar(index,cycle,emit){
 let b=index,p=0;
 while(b>=pages[p][0].length)b-=pages[p++][0].length;
 const [phrase,bpm,guitar,bass,pad,brush]=pages[p]
 const last=b+1===phrase.length
 const ending=index===barLength()-1
 const tick=30/bpm*(1+.009*Math.sin(index*1.27)+.01*Math.cos(index*1.9)+.043*(b%8===7)+.038*last+.22*ending);
 const [key,line]=phrase[b]
 const scale=harmony[key]
 const tu=line.trim().split(/\s+/)
 const power=.88+.11*Math.sin((b%8)*.45)+.07*Math.sin(b*.84+cycle)
 const sync=(i,pitch)=>.008*Math.sin(pitch*13.301+b*29.94+cycle*2.15+p*.58+i)+.004*Math.cos(i*2.83+p*25.8+cycle)
 const note=(voice,n,u,d,v,pan)=>emit(voice,n,Math.max(0,u*tick+sync(u,n)),d*tick,v*power,pan)
 for(let i=0;i<8;i++){
  const k=tu[i]
  if(!k||k==='.'||k==='-')continue
  let n=pitch(k),j=i+1
  while(tu[j]==='-')j++
  const lead=.88+.098*Math.cos(i*2.1+b*.24)+.13*(j-i>1)
  const vel=lead*(.94+.19*(p===3)-.24*(p===6)-.16*(p===4))
  note('key',n,i+.057,j-i+.42,vel,.03+(n-68)*.015)
  if(n>=71&&j-i>=2&&(p===3||p===5||cycle%2===1)){
   const low=[...scale].reverse().find(h=>h<=n-4&&n-h<15)
   if(low)note('key',low,i+.0,j-i+.32,vel*.47,-.08)
  }
  if(n>=68&&(b===0||b===4)&&j-i>=2&&(p===3||p===5))note('bell',n+12,i+.1,j-i+2,.13,.24)
 }
 if(!ending){
  const pattern=strum[(b+(cycle%4)+(p===4?2:0))%strum.length]
  for(const [i,m,intensity] of pattern){
   if((guitar<.45&&i%2!==0)||(i===7&&last)||((p===6||p===0)&&b>4&&m<4&&i))continue
   if(index<2&&m!==0&&m!==4)continue
   const n=scale[m]
   note('pluck',n,i+.021*(m%3),m<2?5.6:2.76,1.03*intensity*guitar,-.28+.09*(i%2))
  }
  if(bass>.26||b%2===0)note('key',scale[0],0,6,.93*bass+.162,-.1)
  if(bass>.36){
   note('key',scale[2],.137,5,.31,-.024)
   if(b%4!==3)note('key',scale[4],4.098,3.17,.21,.16)
  }
  if(pad>.13&&(pad>.25||b>=8)){
   note('bow',scale[2],0,8.52,pad*.44,.31)
   note('bow',scale[4],.07,8.46,pad*.34,-.4)
   if(pad>.39)note('bow',scale[5],.21,8.17,pad*.24,.15)
  }
  if(brush>.09&&!last){
   for(let i=1;i<8;i+=2)note('air',70,i,.27,brush*(i===3?1:.59),.34)
  }
 }else{
  for(let j=0;j<5;j++)note('key',scale[j],.16*j,9-j*.16,.346-.022*j,-.23+j*.085)
 }
 return tick*8
}
