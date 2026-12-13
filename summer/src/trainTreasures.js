// Close-up details for standing and sitting at the window.
import {shade} from './trainMesh.js'
const tau=Math.PI*2,cream='#fff3d4',brass='#e3ae60',bronze='#9c6b3b',walnut='#683c2a',ink='#1a3a49',jade='#188682'
const ring=(f,n=32)=>Array.from({length:n+1},(_,j)=>f(tau*j/n))
function chime(B,side,z,tone,paper){
 const x=side*1.146
 B.rod(bronze,[x,3.014,z],[x,2.966,z],.012,8)
 B.pipe(brass,ring(a=>[x,2.958+.011*Math.sin(a),z+.011*Math.cos(a)],14),.0024,5)
 B.rod('#c03f31',[x,2.949,z],[x,2.847,z],.0018,7)
 const begin=B.uv.length
 B.rod('#c03f31',[x,2.949,z],[x,2.845,z],.0018,7)
 B.rod('#36424d',[x,2.853,z],[x,2.836,z],.006,8)
 const glass=B.uv.length
 // Blown bell, dark turned lip, tiny white stars painted in the glass.
 const rim=[[2.848,.009],[2.844,.027],[2.835,.042],[2.817,.056],[2.795,.058],[2.769,.052],[2.759,.047]]
 for(let j=1;j<rim.length;j++){
  let [a,r]=rim[j-1],[b,R]=rim[j]
  B.rod(j==5?shade(tone,.8):tone,[x,a,z],[x,b,z],r,28,R,false)
 }
 for(let j=glass;j<B.uv.length;j+=2)B.uv[j]=9.4
 B.pipe(brass,ring(a=>[x+.047*Math.cos(a),2.759,z+.047*Math.sin(a)]),.0028,5)
 B.pipe(cream,ring(a=>[x+.053*Math.cos(a),2.771+.004*Math.cos(4*a),z+.053*Math.sin(a)]),.0011,4)
 for(let n=0;n<10;n++){
  const a=tau*n/10
  const pt=(r,y,d=0)=>[x+r*Math.cos(a)-d*Math.sin(a),y,z+r*Math.sin(a)+d*Math.cos(a)]
  let y=2.803+.008*Math.sin(a*3)
  if(n%2)B.rod(cream,pt(.056,y),pt(.059,y),.0034,7)
  else{
   for(let j=0;j<5;j++){
    const u=j*tau/5
    B.rod(cream,pt(.057,y),pt(.058,y+.01*Math.cos(u),.01*Math.sin(u)),.0038,7,.004)
   }
   B.rod(brass,pt(.058,y),pt(.061,y),.004,9)
  }
 }
 B.rod('#dfead5',[x,2.751,z],[x,2.732,z],.013,14,.01)
 B.rod('#cb4630',[x,2.831,z],[x,2.666,z],.0016,7)
 B.rod(brass,[x,2.731,z],[x,2.723,z],.005,8,.004)
 const c=(u,v)=>[x+.0045*Math.sin(v*4)+u*(.17+.25*v),2.676-.144*v,z+u]
 for(let i=0;i<12;i++){
  const u=i/12,v=(i+1)/12
  B.quad(c(-.024,u),c(.024,u),c(.024,v),c(-.024,v),i===1||i===10?paper:cream)
 }
 const p=(u,v)=>{const q=c(u,v);q[0]-=.0014*side;return q}
 for(let j of [-.019,.019])B.quad(p(j-.001,.0),p(j+.001,.0),p(j+.001,1),p(j-.001,1),brass)
 for(let k of [0,1,2]){
  const a=.3+.19*k
  B.rod(k%2?paper:jade,p(0,a),p(0,a).map((a,i)=>i===0?a-side*.0013:a),.008,11)
 }
 for(let j=begin;j<B.uv.length;j+=2){B.pos[j*1.5+1]-=.102;if(B.uv[j]!==9.4)B.uv[j]=9;B.uv[j+1]=z}
}
function fan(B,z){
 const p=(h,r,a)=>[r*Math.sin(a),h,z+r*Math.cos(a)]
 B.rod(ink,[0,3.456,z],[0,3.424,z],.117,22,.143)
 B.rod('#94a49d',[0,3.424,z],[0,3.381,z],.113,22,.103)
 B.rod(bronze,[0,3.381,z],[0,3.289,z],.064,16,.045)
 for(let j=0;j<4;j++){
  const a=tau*j/4
  B.rod('#879688',p(3.401,.097,a),p(3.341,.203,a),.006,6)
 }
 for(let k of [0,1,2]){
  B.pipe(k===2?brass:'#758686',ring(a=>p(3.336-k*.055,.211,a),38),.0052,6)
 }
 for(let r of [.085,.136,.176])B.pipe('#8d9c8d',ring(a=>p(3.213+r*r*.42,r,a),32),.002,5)
 for(let k=0;k<24;k++){
  const a=tau*k/24
  B.pipe('#8d9a86',[p(3.212,.037,a),p(3.219,.158,a+.035),p(3.227,.211,a+.069),p(3.336,.211,a+.094)],.0022,4)
 }
 B.rod('#7c8a78',[0,3.221,z],[0,3.211,z],.056,20,.045)
 B.rod(brass,[0,3.212,z],[0,3.204,z],.041,20,.031)
 B.rod(jade,[0,3.204,z],[0,3.198,z],.028,18,.025)
 const start=B.uv.length
 for(let k=0;k<4;k++){
  const a=tau*k/4
  const f=(t,u)=>p(3.281+u*.011,(.026+.155*t),a+.57*t+(.12+.19*Math.sin(t*2.77))*u)
  for(let n=0;n<8;n++){let t=n/8,d=(n+1)/8;B.quad(f(t,1),f(t,-1),f(d,-1),f(d,1),shade('#268177',.97+.234*Math.sin(n*.42)))}
 }
 for(let j=start;j<B.uv.length;j+=2){B.uv[j]=12;B.uv[j+1]=z}
}
export function fittings(B){
 for(let z of [-5.8,0,5.8])fan(B,z)
 for(let s of [-1,1])for(let z of [-5.8,5.8]){
  // Rubber spreader strips and ridged anti-slip brass edges.
  B.box('#81563e',s*.948,1.101,z,.425,.003,1.285)
  B.box('#cfb283',s*.952,1.103,z,.404,.003,1.245)
  B.box('#4b5652',s*.952,1.104,z,.385,.003,1.224)
  for(let k=0;k<12;k++)B.box('#8a9687',s*(.783+k*.03),1.106,z,.013,.003,1.202)
  for(let c of [-1,1])for(let i=0;i<3;i++){
   let x=s*(.771+i*.18),t=z+c*.624
   B.rod(brass,[x,1.103,t],[x,1.108,t],.007,8)
   B.box(walnut,x,1.1085,t,.009,.001,.0015)
  }
  for(let t of [-1,1]){
   let u=z+t*.69
   for(let y of [1.32,1.66,2.226,2.74,2.981]){
    B.rod(bronze,[s*1.233,y,u],[s*1.228,y,u],.012,10)
    B.rod(brass,[s*1.228,y,u],[s*1.226,y,u],.009,7)
    B.box(ink,s*1.2258,y,u,.0004,.002,.012)
   }
   for(let y of [1.626,2.521]){
    B.rod(brass,[s*1.221,y-.016,u],[s*1.221,y+.016,u],.024,10)
    B.rod(bronze,[s*1.221,y-.004,u],[s*1.221,y+.004,u],.0245,10)
   }
  }
 }
 // Passenger-side sash tracks and brass locks.
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){
   let z=(i-2.5)*1.69833
   for(let d of [-1,1]){
    let p=z+d*.661
    for(let dx of [1.308,1.327]){
     B.box('#a98c63',s*dx,2.414,p,.009,.798,.014)
     B.box('#454943',s*dx,2.414,p+d*.016,.011,.798,.008)
    }
    let q=z+d*.477
    B.box(ink,s*1.329,2.875,q,.019,.055,.074)
    B.soft(brass,s>0?'X':'x',[s*1.294,2.877,q],.072,.056,.035,.013,.005,3)
    B.rod('#937449',[s*1.295,2.879,q],[s*1.283,2.879,q],.015,12,.012)
    B.rod('#ffe2a8',[s*1.283,2.881,q],[s*1.277,2.881,q+d*.053],.008,7,.011)
   }
   for(let y of [1.946,1.952]){
    B.rod(y<1.95?'#d7ba81':'#5b5f59',[s*1.297,y,z-.607],[s*1.297,y,z+.607],.0027,5)
   }
  }
 }
}
function thermos(B,s,z,tint){
 const x=1.234*s,y=1.917
 B.rod('#324753',[x,y,z],[x,y+.017,z],.042,24)
 B.rod(tint,[x,y+.017,z],[x,y+.171,z],.041,28,.04)
 B.rod('#d8d6aa',[x,y+.171,z],[x,y+.185,z],.04,24,.037)
 B.rod('#425568',[x,y+.185,z],[x,y+.194,z],.037,24,.037)
 B.rod(cream,[x,y+.194,z],[x,y+.232,z],.042,24,.039)
 B.rod(brass,[x,y+.232,z],[x,y+.237,z],.039,24,.033)
 for(let u of [.028,.137,.145])B.rod(brass,[x,y+u,z],[x,y+u+.003,z],.0414,24)
 B.pipe(cream,[[x,y+.202,z+.038],[x,y+.202,z+.057],[x,y+.215,z+.063],[x,y+.226,z+.055],[x,y+.226,z+.037]],.004,6)
}
export function special(B,A,uv,k){
 chime(B,1,.398,['#e36c45','#157d9a','#268582'][k],['#73bfbb','#eb704b','#efad49'][k])
 chime(B,-1,-2.7,'#197e96','#65aa91')
 if(k!==1){
  thermos(B,1,1.172,k===0?'#20867b':'#bc5841')
  const x=1.246,z=.622
  for(let n=0;n<3;n++){
   const a=k*.29-n*.112
   const axis=[Math.sin(a),0,Math.cos(a),Math.cos(a),0,-Math.sin(a)]
   let p=[x+.007*n,1.918+.002*n,z+.022*n]
   B.panel('#fce7a2',axis,p,.161,.094,.004)
   A.panel(creamWhite,axis,[p[0],p[1]+.0007,p[2]],.151,.085,0,1,uv.floral)
  }
 }
}
const creamWhite='#ffffff'

export function headroom(B,A,uv){
 // Removable ceiling panels, joiner strips, exposed countersunk fasteners.
 const rim='#b6a780',fog='#f9efd3',dark='#576f73',pale='#c2cdc0'
 for(let j=-7;j<=7;j++){
  const z=1.084*j+.542
  if(z>7.681)continue
  B.box('#ddcba6',0,3.461,z,1.646,.012,.021)
  B.box('#f4edda',0,3.456,z+.011,1.642,.007,.009)
  for(let x of [-.726,-.138,.138,.726]){
   B.rod(rim,[x,3.459,z],[x,3.449,z],.009,8)
   B.box('#696c63',x,3.448,z,.009,.002,.002)
  }
 }
 for(let j=-3;j<=3;j++)for(let side of [-1,1]){
  const z=2.173*j,x=.285*side
  // Reflectors, chrome snap clips and cable boots around each lamp.
  B.soft(dark,'Y',[x,3.437,z],.184,1.804,.027,.04,.009,4)
  B.soft(pale,'Y',[x,3.432,z],.166,1.786,.022,.036,.008,4)
  for(let k of [-1,1]){
   B.rod('#f2e1b6',[x+.069*k,3.416,z-.839],[x+.069*k,3.416,z+.839],.009,7)
   B.rod(dark,[x,3.389,z+k*.799],[x,3.389,z+k*.852],.064,13)
   B.rod(cream,[x,3.389,z+k*.794],[x,3.389,z+k*.807],.063,13)
   B.rod('#9e875e',[x,3.428,z+k*.879],[x,3.421,z+k*.879],.01,7)
  }
  // Pairs of milled brass plates where the suspension rail meets its uprights.
  const u=j*1.69833
  B.rod(dark,[.449*side,3.455,u],[.449*side,3.418,u],.051,10,.039)
  B.rod(brass,[.449*side,3.419,u],[.449*side,3.408,u],.044,12,.036)
  B.rod(bronze,[.449*side,3.412,u],[.449*side,3.382,u],.027,12,.021)
  B.rod(brass,[.45*side,3.03,u-.035],[.45*side,3.03,u+.035],.031,12)
  for(let t of [-.034,.034])B.rod('#d1cfb2',[.45*side,3.03,u+t-.004],[.45*side,3.03,u+t+.004],.033,12)
 }
 for(let s of [-1,1]){
  const nx=s*.865,ax=s===1?'X':'x'
  for(let j=0;j<6;j++){
   const z=(j-2.5)*1.69833
   // Shallow containment lip with sprung hoops above the luggage net.
   for(let t of [-.739,.739]){
    const d=z+t
    B.pipe(dark,[[s*1.048,3.018,d],[s*.896,3.018,d],[s*.861,3.037,d],[s*.858,3.108,d],[s*.875,3.123,d]],.009,7)
   }
   B.rod('#b3bdac',[s*.871,3.119,z-.832],[s*.871,3.119,z+.832],.011,7)
   for(let i=-6;i<=6;i++){
    const d=z+.113*i
    B.rod('#7a918e',[s*.892,3.021,d],[s*1.252,3.021,d+.031],.0046,5)
   }
   // Small numbered enamel plaques at each window.
   const p=z-.552
   B.soft('#b78852',ax,[.837*s,2.947,p],.09,.127,.028,.014,.004,4)
   A.panel('#ffffff',ax,[.835*s,2.947,p],.077,.113,0,1,uv['row'+j])
   for(let t of [-.025,.025])B.rod(brass,[.852*s,2.996,p+t],[.852*s,3.041,p+t],.006,6)
  }
  // Leather luggage restraint with nickel buckles and an upper anchor.
  for(let z of [-3.796,-1.271,1.382,3.823]){
   B.box('#9d5733',s*.858,3.071,z,.016,.124,.037)
   B.box('#d69543',s*.852,3.082,z,.019,.049,.046)
   B.box(dark,s*.839,3.079,z,.009,.031,.025)
   B.rod(brass,[s*.839,3.084,z-.024],[s*.839,3.084,z+.024],.004,6)
  }
 }
}
