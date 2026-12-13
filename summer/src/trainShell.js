// HT-31 tidal railway — steel shell, running gear and curved clerestory.
import {shade} from './trainMesh.js'
import {wiper,headlamp,headmark,frontPlates,pilot,airTank,bearingDetails,sideDetails,extractor} from './trainFittings.js'
const jade='#088e87', cobalt='#205586', chin='#153956', ivory='#fff0bf', pale='#fff7e5', gold='#ffcb70', tan='#bf9966', deep='#1a2b3b', blue='#45596a', steel='#7e98a1', shine='#ecf4e7',ax=s=>s>0?'x':'X'
const lo=1.805,hi=3.25
const sill=(lo+hi)*.5
function runningGear(B){
 const shadow='#192437',black='#111927',metal='#415463',silver='#78909b'
 B.box(black,0,.923,0,2.44,.234,15.21)
 B.box(shadow,0,.8,0,1.93,.078,14.19)
 for(let s of [-1,1]){
  B.box(metal,1.14*s,.841,0,.105,.152,15.38)
  B.box(shadow,s*1.264,.930,0,.135,.108,15.34)
  B.box(steel,s*1.345,.955,0,.021,.033,15.49)
  B.box(metal,s*1.061,.654,0,.078,.117,7.16)
  for(let sign of [-1,1]){
   B.box(deep,s*1.319,.835,sign*5.793,.243,.125,1.388)
   B.box(blue,s*1.348,.759,sign*5.805,.186,.037,1.393)
   B.box(shine,s*1.442,.874,sign*5.805,.012,.021,1.389)
  }
  airTank(B,s)
  B.rod('#314252',[s*.902,.509,-.661],[s*.902,.509,.546],.243,12)
  for(let z of [-.552,.469])B.rod(steel,[s*.902,.509,z-.032],[s*.902,.509,z+.031],.254,12)
  for(let z of [-2.557,-1.353,1.497,2.747]){
   B.box(shadow,s*.927,.531,z,.62,.569,1.118)
   B.box(metal,s*1.245,.518,z,.052,.451,1.036)
   B.box('#768a8c',s*1.276,.732,z,.015,.021,1.011)
   B.box(blue,s*1.251,.305,z,.031,.022,.978)
   B.box('#b69a74',s*1.277,.711,z-.308,.023,.038,.214)
   for(let t of [-1,1]){
    B.box('#7e9397',s*1.281,.351,z+t*.404,.038,.065,.081)
    B.box('#9baaaa',s*1.281,.692,z+t*.404,.037,.056,.071)
    B.box('#4f6770',s*1.299,.383,z+t*.404,.04,.046,.053)
   }
   B.box(deep,s*1.276,.515,z,.018,.366,.945)
   for(let i=0;i<5;i++)B.box(blue,s*1.29,.397+i*.052,z,.019,.02,.892)
   for(let t of [-1,1])B.box(silver,s*1.278,.479,z+t*.498,.048,.213,.037)
  }
  for(let sign of [-1,1]) B.pipe(black,[[s*1.01,.831,sign*3.512],[s*1.107,.68,sign*3.535],[s*1.144,.441,sign*3.444],[s*1.144,.389,sign*3.293],[s*1.144,.441,sign*3.133]],.034,7)
 }
}
export function bogie(B){
 const shadow='#162232',black='#121c2b',metal='#405764',silver='#819ba5'
 const center=0
 for(let s of [-1,1]){
     B.box(black,s*.888,.503,center,.254,.255,2.94)
   B.box(metal,s*1.067,.56,center,.22,.151,2.21)
   B.box(metal,s*1.051,.407,center,.21,.14,2.49)
   B.rod(black,[s*.954,.685,center-1.29],[s*.954,.685,center+1.29],.055)
   for(const end of [-1,1]){
    const z=center+end*.979
    const disk=(c,r,a,b,n=18)=>B.rod(c,[s*a,.405,z],[s*b,.405,z],r,n)
    disk('#334656',.407,.623,.806,28)
    disk(silver,.425,.624,.647,28)
    disk('#7e97a3',.407,.787,.808,28)
    disk('#293643',.369,.799,.817,28)
    disk(black,.302,.816,.825,22)
    disk('#586771',.214,.824,.836,22)
    const start=B.uv.length
    for(let j=0;j<9;j++){
     const a=Math.PI*2*j/9
     const spot=(d,r)=>[s*d,.405+r*Math.cos(a),z+r*Math.sin(a)]
     B.rod('#465965',spot(.83,.196),spot(.828,.297),.041,5,.029,false)
     B.rod('#90a5a2',spot(.832,.147),spot(.847,.147),.017,6)
    }
    B.rod('#ee9a54',[s*.813,.025,z],[s*.815,.049,z],.018,6)
    for(let i=start;i<B.uv.length;i+=2){B.uv[i]=9;B.uv[i+1]=z}
    disk(shadow,.101,.836,1.19,12)
    B.box(shadow,s*1.129,.417,z,.204,.325,.381)
    disk(silver,.145,1.196,1.252,18)
    disk(metal,.104,1.248,1.275,14)
    disk(steel,.042,1.272,1.295,8)
    for(let j=0;j<5;j++){
     const p=a=>[a*s,.405+.104*Math.cos(j*1.25663),z+.104*Math.sin(j*1.25663)]
     B.rod(shadow,p(1.271),p(1.289),.016,6)
    }
    const x=s*1.158
    B.box(shadow,x,.623,center+end*.309,.166,.274,.215)
    const p=Array.from({length:49},(_,j)=>[x+.112*Math.cos(j*.58),.469+j*.00665,center+end*.31+.112*Math.sin(j*.58)])
    B.pipe('#718691',p,.024,5)
    B.rod(steel,[x,.756,end*.31],[x,.788,end*.31],.143,10)
    B.rod('#596b77',[x,.433,end*.31],[x,.468,end*.31],.136,10)
    B.rod('#a2adb0',[x,.346,end*.662],[x,.734,end*.467],.031,8)
    B.rod('#546b78',[x,.375,end*.647],[x,.561,end*.555],.059,8)
    B.rod(shadow,[x,.366,end*.647],[x,.399,end*.628],.063,8)
    B.rod(metal,[1.153*s,.716,end*.54],[1.153*s,.704,end*1.132],.04,7)
    B.rod('#7a9093',[1.149*s,.632,end*.556],[1.149*s,.672,end*.526],.047,8)
    B.rod(steel,[s*1.157,.71,z],[s*1.226,.71,z],.081,8)
    B.box(metal,s*1.128,.739,z,.199,.102,.759)
    B.box(steel,s*1.232,.772,z,.019,.022,.756)
    B.box(metal,s*1.198,.416,z+end*.23,.042,.165,.116)
   }
   B.box(shadow,s*1.172,.403,center,.234,.131,.976)
   B.box(blue,s*1.211,.36,center,.204,.057,1.06)
   bearingDetails(B,s)
   B.box(shadow,s*1.259,.72,0,.072,.169,.177)
   B.rod('#ac9879',[s*1.265,.705,0],[s*1.309,.705,0],.053,9)
 }
 for(let z of [-.979,.979]){
  B.rod(metal,[-.764,.405,z],[.764,.405,z],.129)
  B.rod('#243444',[-.277,.405,z],[.277,.405,z],.244,11)
 }
 B.box(shadow,0,.561,0,1.604,.29,.577)
}
function roof(B,isCab,compact=false){
 const rake=isCab?7.59:7.843
 const start=-7.841
 const step=compact?16:36,r=1.425
 const arch=(u)=>[r*Math.sin(u),3.225+.434*Math.cos(u)]
 for(let k=0;k<step;k++){
  const a=Math.PI*(k/step-.5),b=a+Math.PI/step
  const [l,h]=arch(a),[rr,h1]=arch(b)
  const from=[l,h,start],to=[rr,h1,start],F=[l,h,rake],T=[rr,h1,rake]
  const tint=shade('#a3b1b1',.605+.463*Math.cos(.5*(a+b)))
  B.quad(from,F,T,to,tint)
  B.quad([l,3.224,start],from,to,[rr,3.224,start],blue,[0,0,-1])
  B.quad([l,3.224,rake],[rr,3.224,rake],T,F,isCab?ivory:steel,[0,0,1])
 }
 if(compact){
  for(let z of [-3.955,3.955]){
   B.box('#99aab3',0,3.766,z,1.764,.266,2.392)
   B.box('#bccac7',0,3.923,z,1.661,.054,2.31)
   for(let s of [-1,1]){
    B.panel(blue,ax(s),[s*.89,3.782,z],1.972,.108)
    B.panel(blue,'y',[0,3.957,z+s*.493],.829,.829,.411,3)
    B.panel(steel,'y',[0,3.967,z+s*.493],.331,.331,.163,2)
   }
  }
  for(let z of [-6.392,-1.519,1.519,6.392])B.rod(steel,[0,3.65,z],[0,3.818,z],.173,8,.214)
  B.box('#c2cdc9',0,3.72,0,.741,.181,1.151)
  return
 }
 for(let s of [-1,1]){
  B.box('#758791',1.109*s,3.504,(rake+start)*.5,.054,.037,rake-start-.32)
  B.box(steel,1.287*s,3.426,(rake+start)*.5,.063,.037,rake-start-.22)
  B.box('#647681',1.418*s,3.256,(rake+start)*.5,.047,.055,rake-start-.018)
  B.box(ivory,1.435*s,3.251,(rake+start)*.5,.022,.028,rake-start-.085)
  B.box(blue,1.41*s,3.211,(rake+start)*.5,.028,.026,rake-start-.07)
  B.rod(steel,[s*.846,3.59,-7.39],[s*.846,3.59,7.129],.025,8)
  for(let i=-7;i<8;i++)B.box('#75838c',s*.846,3.565,i+.027,.087,.078,.042)
 }
 for(let z=-6.81;z<7.2;z+=1.712){
  B.rod(steel,[-.906,3.557,z],[0,3.68,z],.019,5)
  B.rod(steel,[0,3.68,z],[.906,3.557,z],.019,5)
 }
 for(let z of [-3.955,3.955]){
  B.box(blue,0,3.637,z,1.617,.14,2.244)
  B.soft('#99aab3','y',[0,3.88,z],1.764,2.392,.227,.055,.033,3)
  B.soft('#bccac7','y',[0,3.933,z],1.661,2.31,.054,.053,.016,3)
  B.soft('#879da6','y',[0,3.951,z],1.527,2.157,.034,.05,.009,3)
  for(let s of [-1,1]){
   B.box('#667e87',s*.627,3.952,z,.171,.018,1.944)
   for(let j=-13;j<=13;j++)B.box('#bbc9ca',s*.631,3.967,z+j*.071,.183,.019,.023)
   B.box('#748b94',0,3.76,z+s*1.196,1.291,.107,.011)
   for(let i=0;i<3;i++)B.box('#b9c5c4',0,3.728+.036*i,z+s*1.205,1.316,.013,.023)
  }
  for(let end of [-1,1]){
   let k=.493*end+z
   extractor(B,k)
   B.box(blue,end*.88,3.782,z,.018,.131,1.972)
   for(let i=0;i<3;i++)B.box('#afc0c0',end*.892,3.736+i*.045,z,.023,.014,1.965)
   for(let s of [-1,1])B.box(blue,end*.889,3.793,z+s*.437,.029,.188,.074)
  }
 }
 for(let z of [-6.392,-1.519,1.519,6.392]){
  B.soft(steel,'y',[0,3.704,z],.501,.451,.091,.037,.009,3)
  B.rod(blue,[0,3.67,z],[0,3.783,z],.165,14,.186)
  B.rod('#cad5ce',[0,3.781,z],[0,3.818,z],.233,24,.172)
  B.rod('#b2c3c2',[0,3.756,z],[0,3.768,z],.205,24,.21)
  B.rod('#f0ede3',[0,3.818,z],[0,3.829,z],.145,20,.129)
 }
 B.box(steel,0,3.659,0,.68,.122,1.084)
 B.box('#d4ded7',0,3.76,0,.741,.101,1.151)
 for(let x of [-.238,0,.238])B.box('#99aeaf',x,3.815,0,.018,.012,1.048)
}
function frame(B,G,sgn,z,y,w,h,r,door=0){
 const u=ax(sgn),p=x=>[sgn*x,y,z]
 B.trim(tan,u,p(1.4095),w+.083,h+.083,r+.041,.033,.018)
 B.trim(door?steel:shine,u,p(1.4275),w+.017,h+.017,r+.008,.022,-.001)
 B.trim('#304050',u,p(1.4265),w-.027,h-.027,r-.014,.018,-.021)
 B.reveal('#132c37',u,p(1.405),w-.063,h-.063,r-.032,.039)
 G.panel(door?'#e3f7ff':'#ffffff',u,p(1.388),w-.048,h-.048,r-.022)
 const x=sgn*1.428
 B.box('#51494c',x,y-h*.5+.007,z,.034,.025,w-.052)
 B.box(shine,x,y-h*.5+.024,z,.032,.017,w-.062)
 if(!door){
  B.box(blue,sgn*1.406,y+h*.315,z,.035,.054,w-.053)
  B.box(shine,sgn*1.424,y+h*.315+.004,z,.013,.029,w-.053)
  B.box('#a2b1b3',sgn*1.425,y+h*.315-.017,z,.021,.013,w-.053)
 }
}
function side(B,G,s,isCab){
 const f=ax(s)
 sideDetails(B,s,isCab)
 const X=1.408*s
 const wall=(c,a,b,y0,y1,x=1.408)=>B.panel(c,f,[x*s,(y0+y1)/2,(a+b)*.5],b-a,y1-y0)
 const a=-7.848,b=isCab?7.59:7.848
 for(let [u,v] of [[a,-6.505],[-5.095,5.095],[6.505,b]]){
  wall(cobalt,u,v,.937,1.059)
  wall(jade,u,v,1.059,1.805)
  B.box(chin,s*1.403,.971,(u+v)/2,.028,.067,v-u)
  wall(cobalt,u,v,1.057,1.142,1.411)
  wall('#eace89',u,v,1.14,1.153,1.414)
  wall('#12636b',u,v,1.688,1.772,1.411)
  B.box(gold,s*1.414,1.739,(u+v)/2,.02,.022,v-u)
  wall('#ffdf93',u,v,1.778,1.79,1.414)
 }
 const aperture=(z,W,w,r=.122,c=ivory,h=1.192)=>{
  B.wall(c,f,[X,sill,z],w,h,r,W,hi-lo)
  frame(B,G,s,z,sill,w,h,r)
 }
 for(let k=0;k<6;k++){
  const z=(k-2.5)*1.69833
  aperture(z,1.69834,1.489)
 }
 aperture((a-6.505)/2,-6.505-a,.927)
 if(!isCab)aperture((b+6.505)/2,b-6.505,.927)
 else {
  aperture((b+6.505)/2,b-6.505,.788,.094)
  for(let z of [6.584,7.518]){
   B.box(chin,s*1.417,1.487,z,.032,.594,.019)
   B.rod(shine,[s*1.44,1.312,z],[s*1.44,1.83,z],.015,5)
  }
  B.box(blue,s*1.43,1.566,6.693,.022,.033,.144)
 }
 for(let end of [-1,1]){
  const z=5.8*end
  // Flush jambs leave a clear 1.30 m passage. The leaves are separate moving parts.
  for(let e of [-1,1]){
   const b=z+e*.685
   B.box('#1f3242',1.369*s,2.109,b,.144,2.051,.068)
   B.box('#b6935e',1.426*s,2.106,b,.046,2.031,.033)
   B.box(ivory,1.422*s,2.493,b+e*.019,.052,1.379,.047)
   B.box(jade,1.422*s,1.407,b+e*.019,.052,.786,.047)
  }
  B.box('#213950',s*1.38,3.135,z,.162,.146,1.432)
  B.box(steel,s*1.434,3.109,z,.048,.043,1.439)
  B.box(gold,s*1.428,3.085,z,.042,.012,1.419)
  B.box(ivory,s*1.387,3.208,z,.047,.095,1.426)
  B.box(chin,s*1.397,1.003,z,.125,.122,1.42)
  B.box(steel,s*1.392,1.076,z,.218,.048,1.401)
  for(let t of [1.30,1.34,1.38,1.42])B.box('#46595b',s*t,1.1,z,.017,.003,1.331)
  B.box(gold,s*1.473,1.095,z,.034,.017,1.377)
  B.box(metalColor,s*1.393,.977,z,.109,.059,1.48)
 }
 for(let k=0;k<5;k++)for(let y of [1.137,1.673])B.box('#73beae',s*1.415,y,(k-2)*1.69833,.015,.012,.016)
 const mid=(a+b)*.5,size=b-a
 B.box('#14746e',1.418*s,3.181,mid,.022,.038,size)
 B.box('#edb456',1.417*s,3.143,mid,.021,.024,size)
 for(let e of [-1,1]){
  let z=4.16*e
  B.box('#805433',s*1.424,1.469,z,.042,.322,1.04)
  B.box('#ffda8b',s*1.439,1.469,z,.024,.298,1.008)
  B.box('#d3b578',s*1.468,3.14,5.8*e,.032,.136,.155)
  for(let n of [-1,1])for(let d of [-1,1])B.rod('#c99c5e',[s*1.462,3.14+n*.035,5.8*e+d*.61],[s*1.472,3.14+n*.035,5.8*e+d*.61],.008,6)
 }
 for(let z of [-2.33,2.33]){B.box(gold,s*1.412,1.412,z,.015,.012,1.635);B.box('#c0eacc',s*1.413,1.455,z,.013,.006,1.007)}
}
const white='#ffffff',metalColor='#596d79'
function end(B,sgn){
 const z=sgn*7.848,side=sgn>0?'z':'Z'
 for(let sign of [-1,1]){
  B.panel(jade,side,[sign*.963,1.398,z],.892,.895)
  B.panel('#ead5a3',side,[sign*.963,2.546,z],.892,1.406)
  B.box('#253340',sign*.661,2.079,z,.234,2.243,.091)
 }
 B.box(blue,0,3.153,z,1.56,.189,.083)
 B.box(blue,0,1.012,z,1.56,.157,.083)
 B.box(blue,0,.724,z,.638,.348,.612)
 B.box('#243445',0,.606,sgn*8.03,.475,.142,.551)
 B.box('#152632',0,.774,sgn*8.021,1.16,.162,.526)
 for(let s of [-1,1]){
  B.rod(blue,[s*.964,.708,sgn*7.578],[s*.315,.67,sgn*8.177],.074)
  B.rod(deep,[s*.581,.983,sgn*7.657],[s*.581,.692,sgn*7.793],.055)
  B.pipe(blue,[[s*.58,.701,sgn*7.753],[s*.68,.592,sgn*7.849],[s*.642,.412,sgn*8.012],[s*.589,.359,sgn*8.156],[s*.528,.37,sgn*8.277]],.043,7)
  B.pipe(deep,[[s*.92,1.072,sgn*7.863],[s*.982,.689,sgn*7.877],[s*.93,.423,sgn*8.026],[s*.764,.375,sgn*8.242]],.039,6)
  B.rod(steel,[s*.886,.795,sgn*7.927],[s*.953,.798,sgn*7.935],.088,9)
 }
 B.box(blue,0,1.049,sgn*7.819,1.637,.082,.11)
 for(let s of [-1,1]){
  B.rod(steel,[s*1.165,1.148,z],[s*1.165,2.927,z],.037,8)
  B.box(metalColor,s*1.192,.914,sgn*7.754,.452,.064,.353)
 }
}
function nose(B,compact=false){
 const z=7.954
 for(const [y0,y1,c] of [[.949,1.014,chin],[1.014,1.139,cobalt],[1.139,1.153,gold],[1.153,1.722,jade],[1.722,1.749,gold],[1.749,1.788,jade],[1.788,1.802,gold],[1.802,3.247,ivory]]){
  B.panel(c,'z',[0,(y0+y1)/2,z],2.157,y1-y0)
  for(let s of [-1,1]){
   const base=B.pos.length/3,n=compact?6:18
   for(let k=0;k<=n;k++){
    const a=Math.PI*.5*(s>0?k:n-k)/n
    const nx=s*Math.cos(a),nz=Math.sin(a)
    for(let y of [y0,y1])B.vert([s*1.078+.33*nx,y,7.59+.364*nz],[nx,0,nz],c)
    const i=base+2*k
    if(k<n)B.idx.push(i,i+1,i+3,i,i+3,i+2)
   }
  }
 }
 // A wave breaks around the headboard.
 for(let s of [-1,1]){
  for(let i=0;i<10;i++){
   let aa=i*.108,bb=aa+.108;
   const u=x=>[s*x,1.71+.315*(x/1.08)**.79,7.957],v=x=>[s*x,1.764+.278*(x/1.08)**.79,7.958];
   const a=s<0?bb:aa,b=s<0?aa:bb
   B.quad(u(a),u(b),v(b),v(a),gold)
   B.quad([a*s,1.601,7.956],[b*s,1.601,7.956],u(b),u(a),jade)
  }
 }
 // A single curved drip rail turns both front corners into the side gutters.
 const arch=[],rear=[],steps=compact?16:36
 for(let j=0;j<=steps;j++){
  const a=Math.PI*(j/steps-.5),x=1.412*Math.sin(a),y=3.236+.411*Math.cos(a)
  const h=Math.max(0,(Math.abs(x)-1.078)/.334)
  arch.push([x,y,7.59+.37*Math.sqrt(Math.max(0,1.-h*h))])
  rear.push([1.425*Math.sin(a),3.225+.434*Math.cos(a),7.59])
 }
 for(let j=0;j<steps;j++){
  const a=arch[j],b=arch[j+1]
  B.quad([a[0],3.218,a[2]],[b[0],3.218,b[2]],b,a,ivory)
  B.quad(a,b,rear[j+1],rear[j],shade('#a5b4b5',.852+.186*Math.sin(Math.PI*(j+.5)/steps)))
 }
 if(compact)return
 B.pipe('#596974',arch.map(([x,y,z])=>[x,y-.011,z]),.022,8)
 B.pipe('#b8c9cb',arch.map(([x,y,z])=>[x,y+.004,z+.009]),.02,10)
}
function front(B,G,L){
 nose(B)
 for(let s of [-1,1]){
  const x=.588*s,y=2.516,w=1.114,h=1.077
  B.soft('#bf9c73','z',[x,y,7.962],w+.074,h+.089,.031,.168,.006,6)
  B.trim(shine,'z',[x,y,7.964],w+.061,h+.077,.156,.039,.026,8)
  B.trim('#283441','z',[x,y,7.991],w-.017,h-.001,.117,.029,-.01,8)
  G.panel(white,'z',[x,y,7.982],w-.067,h-.051,.085,8)
  wiper(B,s)
  headlamp(B,L,.932*s,3.243,.152,7.993,true)
  headlamp(B,L,1.009*s,1.478,.124,7.994,false)
 }
 headmark(B)
 pilot(B)
}
export function shell(B,G,A,L,uv,isCab){
 B.box('#243646',0,.999,-.035,2.789,.161,15.391)
 runningGear(B)
 side(B,G,1,isCab)
 side(B,G,-1,isCab)
 roof(B,isCab)
 end(B,-1)
 if(isCab)front(B,G,L)
 else end(B,1)
 plates(A,uv,isCab)
}
export function plates(A,uv,isCab){
 for(const s of [1,-1]){
  const f=ax(s)
  for(const e of [-1,1]){
   const z=4.16*e
   A.panel(white,f,[1.454*s,1.469,z],.969,.252,0,4,uv.route)
   A.panel(white,f,[1.486*s,3.14,5.8*e],.139,.118,0,4,uv.car)
  }
  A.panel(white,f,[1.414*s,1.43,0],1.959,.417,0,4,uv.stamp)
  A.panel(white,f,[1.412*s,1.248,-6.965],.59,.18,0,4,uv.number)
 }
 if(isCab)frontPlates(A,uv)
}


// Long shots keep the centre lines of the live wheel sets, window openings,
// lights and enamel stripes. All three cars share this one running gear mesh.
export function compactBogie(B){
 B.box(deep,0,.522,0,1.98,.337,2.74)
 for(const s of [-1,1]){
  B.box('#405764',s*1.067,.502,0,.22,.277,2.50)
  B.box(deep,s*1.147,.418,0,.156,.125,1.02)
  for(const z of [-.979,.979]){
   B.rod('#334656',[s*.623,.405,z],[s*.807,.405,z],.407,12)
   B.box('#192737',s*1.11,.417,z,.21,.325,.391)
   B.rod(steel,[s*1.201,.405,z],[s*1.252,.405,z],.145,8)
   B.panel(blue,ax(s),[s*1.264,.405,z],.207,.207,.102,1)
   B.box('#475a6a',s*1.128,.739,z,.199,.102,.759)
  }
 }
}
function compactFront(B,G,L){
 nose(B,true)
 for(const s of [-1,1]){
  const x=.588*s
  B.panel('#b79b7f','z',[x,2.516,7.962],1.188,1.166,.168,3)
  B.panel(shine,'z',[x,2.516,7.968],1.175,1.154,.156,3)
  B.panel('#283441','z',[x,2.516,7.975],1.097,1.076,.117,3)
  G.panel(white,'z',[x,2.516,7.982],1.047,1.026,.085,3)
  B.rod(deep,[s*.29,2.015,8.043],[s*.741,2.31,8.048],.017,4,.012,false)
  B.rod(deep,[s*.456,2.153,8.019],[s*1.005,2.455,8.019],.016,4,.015,false)
  for(const [cx,y,r,tint] of [[s*.932,3.243,.152,'#ffedb5'],[s*1.009,1.478,.124,'#bc211a']]){
   B.rod('#8999a0',[cx,y,7.823],[cx,y,8.046],1.26*r,12,r)
   B.panel('#4d3530','z',[cx,y,8.053],1.91*r,1.91*r,.95*r,3)
   L.panel(tint,'z',[cx,y,8.084],1.69*r,1.69*r,.84*r,3)
  }
  B.box('#2b4251',s*.826,.59,7.869,.864,.439,.229)
  B.box('#607682',s*.826,.583,7.999,.81,.381,.041)
  B.box('#374958',s*.811,.39,7.968,.873,.079,.131)
 }
 B.box('#899ba0',0,.915,7.968,2.72,.143,.202)
 B.box('#253743',0,.687,7.898,.793,.389,.418)
 B.box('#61757d',0,.692,8.154,.417,.201,.19)
 B.box(steel,0,3.29,7.976,1.285,.388,.084)
 B.panel(deep,'z',[0,3.291,8.027],1.206,.31,.032,2)
 B.rod('#bc8252',[0,1.511,7.945],[0,1.511,8.041],.451,24,.432)
 B.panel('#ffebae','z',[0,1.511,8.051],.861,.861,.43,6)
 B.panel('#e6cf91','z',[-.68,1.175,7.965],.308,.088)
}
function compactSide(B,G,s,cab){
 const f=ax(s),end=cab?7.59:7.848
 const panel=(c,z,y,w,h,d=1.408)=>B.panel(c,f,[s*d,y,z],w,h)
 for(const [a,b] of [[-7.848,-6.505],[-5.095,5.095],[6.505,end]]){
  const z=(a+b)*.5,w=b-a
  panel(cobalt,z,1.04,w,.206)
  panel(jade,z,1.473,w,.664)
  panel('#eace89',z,1.146,w,.017,1.414)
  panel('#12636b',z,1.73,w,.084,1.411)
  panel(gold,z,1.739,w,.022,1.421)
  panel('#ffdf93',z,1.784,w,.012,1.414)
 }
 const opening=(z,W,w,r=.122)=>{
  B.wall(ivory,f,[s*1.408,sill,z],w,1.192,r,W,hi-lo,2)
  B.trim(tan,f,[s*1.41,sill,z],w+.082,1.274,r+.041,.052,.017,2)
  B.trim('#304050',f,[s*1.427,sill,z],w-.022,1.17,r-.011,.027,-.039,2)
  G.panel(white,f,[s*1.388,sill,z],w-.048,1.144,r-.022,2)
  panel(steel,z,2.903,w-.056,.054,1.42)
  panel(shine,z,2.907,w-.056,.028,1.429)
 }
 for(let k=0;k<6;k++)opening((k-2.5)*1.69833,1.69834,1.489)
 opening(-7.1765,1.343,.927)
 opening((end+6.505)*.5,end-6.505,cab?.788:.927,cab?.094:.122)
 panel('#14746e',(end-7.848)*.5,3.181,end+7.848,.038,1.431)
 panel('#edb456',(end-7.848)*.5,3.143,end+7.848,.024,1.43)
 for(const e of [-1,1]){
  const z=5.8*e
  panel('#ffda8b',4.16*e,1.469,1.025,.31,1.438)
  for(const d of [-1,1])B.box('#977e58',s*1.39,2.086,z+d*.682,.112,2.038,.069)
  B.box(ivory,s*1.381,3.176,z,.079,.161,1.421)
  B.box(steel,s*1.384,3.097,z,.112,.047,1.432)
  B.box(chin,s*1.383,.962,z,.123,.229,1.427)
  B.box(steel,s*1.384,1.081,z,.199,.047,1.412)
 }
 for(const z of [-2.557,-1.353,1.497,2.747]){
  B.box('#243646',s*.942,.531,z,.661,.569,1.118)
  panel('#445767',z,.52,1.036,.433,1.277)
  panel('#293b4b',z,.515,.945,.32,1.283)
 }
 B.rod('#314252',[s*.902,.509,-.661],[s*.902,.509,.546],.243,8)
}
function compactDoors(B,G){
 for(const s of [-1,1])for(const z of [-5.8,5.8]){
  const f=ax(s)
  for(const d of [-1,1]){
   const c=z+d*.329
   B.wall('#fff2c9',f,[s*1.405,2.468,c],.455,.854,.083,.657,1.231,2)
   B.trim('#344454',f,[s*1.414,2.468,c],.482,.881,.096,.041,-.029,2)
   G.panel(white,f,[s*1.385,2.468,c],.423,.822,.067,2)
   B.panel('#078c86',f,[s*1.406,1.455,c],.658,.708)
   B.panel('#fff2c9',f,[s*1.405,1.832,c],.658,.056)
   B.panel('#265486',f,[s*1.416,1.157,c],.656,.115)
   B.panel('#186b6d',f,[s*1.416,1.732,c],.655,.084)
   B.panel(gold,f,[s*1.422,1.737,c],.654,.02)
   B.panel('#117477',f,[s*1.419,1.469,c],.474,.301)
  }
  B.panel(deep,f,[s*1.424,2.086,z],.044,1.96)
 }
}
// Closed leaves are the final index range, omitted whenever real doors slide.
export function compactCar(B,G,L,cab){
 B.box('#243646',0,.943,-.035,2.789,.249,15.391)
 roof(B,cab,true)
 for(const s of [-1,1]){
  compactSide(B,G,s,cab)
  if(s===1&&cab)compactFront(B,G,L)
  else {
   const f=s===1?'z':'Z'
   B.panel(jade,f,[0,1.398,s*7.848],2.818,.895)
   B.panel('#ead5a3',f,[0,2.546,s*7.848],2.818,1.406)
   B.box(deep,0,.762,s*7.922,1.129,.316,.559)
  }
 }
 const open={body:B.idx.length,glass:G.idx.length}
 compactDoors(B,G)
 return open
}
