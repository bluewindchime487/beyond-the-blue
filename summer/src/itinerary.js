import {V,limit,mod,ramp,mix,distXZ,sat,tau} from './core.js';
import {CAR} from './track.js';
export const wait=16,leg=41,lap=(wait+leg)*2;
const A=5.4;
function fraction(t){
 if(t<0)return 0;
 if(t<A)return .5*t*t/A;
 if(t<leg-A)return t-A*.5;
 if(t<leg)return leg-A-.5*(leg-t)**2/A;
 return leg-A;
}
export function timetable(world){
 const {s,line}=world;
 let tick=lap-6.52;
 const clamp=()=>mod(tick,lap);
 function update(dt=0){
  tick+=dt;
  const t=clamp(),p=t<lap/2?0:1,k=t% (lap*.5),path=k-wait;
  const dx=p?line.length-line.stops[1].s:line.stops[1].s;
  const v=dx/(leg-A);
  let j=s.stop;
  s.stop=path<0?p:-1;
  s.door=ramp(.32,1.64,k)*ramp(-.19,-1.61,path);
  s.speed=v*sat(Math.min(path,leg-path)/A);
  s.travel=line.stops[p].s+fraction(path)*v+line.length*Math.floor(tick/lap);
  s.nextStop=1-p;s.arrival=leg-path;s.departure=Math.max(0,-path);
  world.setTrack();
 }
 function eta(p){return s.stop===p&&s.departure>1.8?0:Math.ceil(mod(p*lap/2-clamp(),lap))}
 function jump(p){tick=p*lap/2+2.18;update()}
 function sail(){tick=Math.floor(tick/lap)*lap+wait+9;update()}
 update();
 function meet(){tick=Math.floor(tick/lap)*lap+wait-4.91;update()}
 return {update,eta,jump,sail,meet,get clock(){return clamp()}};
}
export const atlas=[
 {id:'bloom',name:'花信坡',tag:'花鲸入夜',x:0,z:-47.5,to:[-10,27,64],isle:0,fov:58,poem:'一阵风经过，满山的花都往海上开。'},
 {id:'tunnel',name:'长夏隧道',tag:'穿过时间',x:88,z:-2.35,to:[104,10.56,4.62],isle:0,fov:68,poem:'一个夏天的光，够一条隧道慢慢用许多年。'},
 {id:'forest',name:'蝉时雨林',tag:'穿林听鸟鸣',x:-.36,z:-65.5,to:[.4,22.05,-89],isle:0,fov:66,poem:'树叶在头顶翻过身去，整座山便响了一声。'},
 {id:'ruin',name:'月汀旧址',tag:'林深见萤',x:3.22,z:-78.2,to:[8.9,22.74,-84.58],isle:0,fov:66,poem:'小小的灯，照出青苔下一个久远的潮汐。'},
 {id:'garden',name:'听风庭',tag:'玻璃风铃',x:27,z:-34.2,to:[37,15.18,-35.4],isle:0,poem:'风很轻，在每一只铃里试了一下声音。'},
 {id:'shore',name:'潮汐浅滩',tag:'听海螺 · 潜游',x:-25,z:10.8,to:[-46,-.65,48],isle:0,poem:'鞋尖前的水，刚刚还在另一座岛边。'},
 {id:'station',name:'汐见站',tag:'登上海上列车',x:55,z:-.46,to:[46,9.2,4.3],isle:0,poem:'站钟走了一格，海在窗里多出了一寸。'},
 {id:'pier',name:'纸灯码头',tag:'夏夜花火',x:-49,z:-3.7,to:[-49,4.36,18],isle:0,poem:'浪花把天空拆开，一朵一朵，又送回来。'},
 {id:'glade',name:'萤火树',tag:'树下的萤火',x:-.3,z:-112.64,to:[0,21.35,-122],isle:0,poem:'夜里，树下又多出一片会呼吸的星空。'},
 {id:'isle',name:'灯屿站',tag:'岛上漫步',x:20,z:290.3,to:[8,15,319],isle:1,poem:'在海中央下车，也有花香来接。'},
 {id:'beacon',name:'白昼灯塔',tag:'登塔望海',x:2.5,z:313,to:[-6,28.5,333],fov:69,isle:1,poem:'光在海上走了一圈，又从肩头掠过。'},
 {id:'torii',name:'汐鸟居',tag:'看落日穿过海门',x:22,z:369,to:[10,6,392],isle:1,fov:55,poem:'光走到海的尽头，仍在门槛上停了一停。'},
 {id:'cabin',name:'海上列车',tag:'靠窗坐一会儿',x:180,z:106,isle:2,poem:'玻璃上映着一阵蓝。再远一些，便是风了。'},
 {id:'dive',name:'鲸落蓝境',tag:'沿着光下潜',x:-24,z:48,isle:2,poem:'海面翻到背面，白昼的星星全都亮了。'},
 {id:'sail',name:'随鲸出海',tag:'帆船追鲸',x:-84,z:143,isle:2,poem:'白浪在前方一闪，原来有谁在等我。'},
 {id:'flight',name:'与鲸同游',tag:'随花瓣飞行',x:0,z:108,isle:2,poem:'有一朵花在高空里，缓缓换了一口气。'},
];
export const byId=id=>atlas.find(a=>a.id===id);
export const photos=[
 ['petal','花信','在海边等到黄昏，看花鲸随风散开','天一暗，花瓣就把最后一寸余晖让给了海。'],
 ['amber','琥珀','触碰隧道中央的琥珀','枝头第一声蝉鸣，掌心忽然发烫。'],
 ['cicada','初蝉','蝉时雨林入口，靠近小径左边的老樟树','蝉飞走了。那一小块树皮，还在响。'],
 ['bell','风铃','听风庭或纸灯码头摇响风铃','风吹过以后，还有一小截夏天挂在檐下。'],
 ['melon','井凉','听风庭望进井水里','一只西瓜浮起来，绿荫便晃了整整一井。'],
 ['soda','汽水','在汽水柜挑一瓶，再亲手打开','玻璃珠轻轻一碰，凉意一直落到心口。'],
 ['ticket','车票','从月台登车，坐过一段海','列车转弯，车窗盛不下那么多的蓝。'],
 ['shell','飞鱼','在潮汐浅滩往帆船走几步，听一听沙上的海螺','贴近耳边，海忽然轻了。一群飞鱼从浪尖上滑向了风。'],
 ['plankton','星潮','入夜后走进浅海，踏亮脚下的浪','昨夜落进海里的星星，踩一脚，又溅了满身。'],
 ['song','鲸歌','在海里回应鲸的呼唤','鲸在深水里唱。贝壳在岸上听。'],
 ['tower','灯台','登上灯屿的白塔','明明守着原地，却每晚都去那么远。'],
 ['sail','风帆','在浅滩出海，跟随领航鲸完成洄游','海很大。游得最快的那一个，在转弯的地方停下来等我。'],
 ['goldfish','涟漪','在夜市的金鱼摊轻叩水面','水纹走到盆边，又带着小鱼游回来。'],
 ['light','花火','走到码头尽头，赴烟火之约','生如夏花般绚烂。你我都是。'],
 ['firefly','流萤','走到森林深处，唤醒树下的流萤','草叶把第一颗星，悄悄举过了头顶。'],
 ['shrine','潮声','涉过浅滩，听海上鸟居的钟声','朱红的门里，只有风来过。'],
 ['ruin','虹鱼','转动月汀旧址的观潮盘','潮水离开很久了。月亮底下，还有鱼游。'],
 ['bench','候车','在月台或码头的长椅上坐一会儿','海风翻过了半页，下一班车还没来。'],
 ['roll','翻身','在花信坡或跟飞时邀鲸翻身','云低下来，刚好够它露出一片粉白的腹部。'],
 ['spark','一瞬','在码头点一下夜空，放一朵烟花','写在天上的那一笔，浪花收到了。'],
 ['disc','唱片','到听风庭后方的唱片铺落下唱针','留声机转完一圈，蝉又唱起了第一句。'],
 ['tune','风谱','在听风庭弹四个音，再去琥珀或鲸歌里寻回它们','一阵风记住了曲子，带去海的另一边。'],
 ['lens','镜海','登上灯塔，用望远镜看一眼洄游的海','一枚小小的镜片，刚好装得下两座夏天。'],
 ['rain','晴雨','在岛上听一场太阳雨','树荫里，雨比别处多下了一会儿。'],
];
export const count=photos.length;
export function nearest(p){
 let dist=1e5,best;
 for(const a of atlas){if(a.isle===2)continue;
   const d=(p.x-a.x)**2+(p.z-a.z)**2;
   if(d<dist){dist=d;best=a}
 }
 return best.id;
}
