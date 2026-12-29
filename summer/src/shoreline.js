// Water chart R is the 40 m depth range, G is the rail's diffuse shadow,
// B holds pier wakes. Reuse its spare channel to resolve the last two metres
// without the 16 cm contour steps of the open-sea chart. No second sampler.
export function surveyShore(texture, span) {
  const {width:n,data}=texture.image, step=span/n, row=n*4;
  // The terrain chart ends abruptly offshore. Continue its submerged slope
  // down to blue water, keeping the real shoreline and all dry samples intact.
  const fall=Math.round(4.6*step), diagonal=Math.round(6.54*step);
  const regions=[[-181,-216,241,81],[-101,224,130,437]];
  for(const [left,bottom,right,top] of regions){
    const a=Math.floor(n/2+left/step), b=Math.ceil(n/2+right/step);
    const start=Math.floor(n/2+bottom/step),end=Math.ceil(n/2+top/step);
    for(const dir of [1,-1]){
      const stride=dir*4, line=dir*row;
      for(let y=dir>0?start:end;y>=start&&y<=end;y+=dir){
        const first=row*y+4*(dir>0?a:b);
        for(let z=0,i=first;z<=b-a;z++,i+=stride){
          if(data[i]>120)continue;
          const near=Math.max(data[i-stride],data[i-line]);
          const corner=Math.max(data[i-line-4],data[i-line+4]);
          data[i]=Math.max(data[i],Math.min(121,near)-fall,Math.min(121,corner)-diagonal);
        }
      }
    }
  }
  // A weighted neighbourhood averages quantization on gently sloping sand.
  // Keep cliffs and the deep-water margin sharp.
  for(const [left,bottom,right,top] of regions) {
    const a=Math.floor(n/2+left/step), b=Math.ceil(n/2+right/step);
    const end=Math.ceil(n/2+top/step);
    for(let y=Math.floor(n/2+bottom/step);y<=end;y++){
      for(let i=row*y+4*a,j=row*y+4*b;i<=j;i+=4){
        const h=data[i];
        if(h<111||h>144)continue;
        const near=data[i-4]+data[i+4]+data[i-row]+data[i+row];
        const cross=data[i-row-4]+data[i-row+4]+data[i+row-4]+data[i+row+4];
        const blur=(near*2+cross+4*h)/16;
        const height=h+Math.max(-.52,Math.min(.52,blur-h));
        data[i+3]=Math.min(255,Math.max(0,Math.round(127.5+10*(height-127.5))));
      }
    }
  }
  // Pile positions are in the same local frames as shrine.js and festivalPier.js.
  // Stamp the wave influence only, leaving depth and shadow channels independent.
  function pile(x,z,radius,spread) {
    const cx=x/step+n/2-.5,cy=z/step+n/2-.5,r=(radius+spread)/step;
    for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let j=Math.floor(cx-r);j<=cx+r;j++){
      const u=Math.min(1,Math.max(0,(Math.hypot(j-cx,y-cy)*step-radius)/spread));
      const i=y*row+j*4+2;
      data[i]=Math.max(data[i],Math.round(255*(1-u*u*(3-2*u))));
    }
  }
  // Backwash wraps around the exposed spine near the sailboat berth.
  pile(-37.35,15.39,.68,1.73);
  pile(-36.54,16.44,.79,1.48);
  pile(-38.53,17.12,.47,1.23);
  const yaw=-Math.atan2(.47,.89),c=Math.cos(yaw),s=Math.sin(yaw);
  for(const side of [-1,1]){
    for(const z of [0,-2.09,2.09]){
      const x=4.59*side;
      pile(10+c*x+s*z,392-s*x+c*z,z===0?.63:.235,z===0?1.64:1.11);
    }
    for(let j=0;j<8;j++)for(const offset of [3.63,7.64])
      pile(-49+side*offset,-.6+3.72*j,.244,1.14);
  }
  texture.needsUpdate=true;
}

// Project a submerged detail at the exit point of its refracted ray.
// A short correction resolves the grazing angle. Depth is tested slightly
// above that moving interface so the fish stays behind stone, piers and hulls.
export const submergedVertex=/*glsl*/ `
vec4 submergedClip(vec3 worldPosition,float waterTime,float waterWind,out float subVisibility){
  vec2 delta=cameraPosition.xz-worldPosition.xz;
  float r=length(delta);
  float depth=max(.0,-worldPosition.y);
  float eye=max(.08,cameraPosition.y);
  float scale=.752*depth*inversesqrt(.4345*r*r+eye*eye);
  float phase=waterTime;
  vec2 p=worldPosition.xz+delta*min(.81,scale);
  vec4 angles=vec4(dot(p,vec2(-.1127,.1849)),dot(p,vec2(.2654,.0772)),
                   dot(p,vec2(.0976,-.4271)),dot(p,vec2(-.746,.287)))
              -phase*vec4(1.393,1.619,2.062,2.81)+vec4(4.13,1.73,5.39,.37);
  vec4 amp=vec4(.105,.047,.052,.033)*(.52+.66*waterWind);
  float height=dot(amp,sin(angles));
  depth=max(.0,height-worldPosition.y);
  float y=max(.08,eye-height);
  float run=r*(1.-min(.81,scale));
  float path=inversesqrt(.4345*run*run+y*y);
  float bend=min(.82,.752*depth*path*run/max(.01,r));
  vec4 slope=amp*cos(angles);
  vec2 grad=vec2(dot(slope,vec4(-.1127,.2654,.0976,-.746)),dot(slope,vec4(.1849,.0772,-.4271,.287)));
  vec2 ripple=sin(vec2(dot(p,vec2(2.726,1.99)),dot(p,vec2(1.08,-3.45)))-phase*vec2(3.36,4.055));
  p=worldPosition.xz+delta*bend+depth*(grad*.45+.017*ripple);
  float cosine=y*inversesqrt(y*y+run*run);
  subVisibility=(.96-.41*smoothstep(.6,2.75,depth))*smoothstep(.045,.32,cosine)
      *(1.-smoothstep(20.,45.,r))*(1.-smoothstep(2.7,5.,depth));
  vec3 hit=vec3(p.x,height,p.y);
  hit+=min(.16,.088/y)*(cameraPosition-hit);
  return projectionMatrix*viewMatrix*vec4(hit,1.);
}
`;
