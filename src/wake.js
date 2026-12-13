import * as THREE from 'three';

// An elliptical route can be reconstructed exactly from its tangent D and
// offset K. At angular age a, the route centre relative to the boat today
// is -D sin(a) - K (1-cos(a)). No accumulating buffers or seek history.
const limit=13;
export function createWakes(u) {
  const vectors=()=>Array.from({length:limit},()=>new THREE.Vector4());
  const heads=vectors(), paths=vectors(), bounds=vectors();
  const frustum=new THREE.Frustum(), matrix=new THREE.Matrix4(), region=new THREE.Sphere();
  u.fleetCount={value:0};u.heads={value:heads};u.paths={value:paths};u.bounds={value:bounds};
  return ({fleet,camera,time,quality})=>{
    u.fleetCount.value=0;
    if(!fleet||quality<1||!camera)return;
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {s,a,X,Z,size,velocity} of fleet){
      if(!X||!velocity||!s.visible)continue;
      const d=camera.position.distanceTo(s.position);
      if(d>380)continue;
      const theta=a+velocity*time, c=Math.cos(theta), h=Math.sin(theta);
      const rate=velocity*Math.hypot(X*c,Z*h);
      region.center.copy(s.position);
      region.radius=size*6.3+rate*14.5;
      if(!frustum.intersectsSphere(region))continue;
      const i=u.fleetCount.value++;
      const vivid=(.21+.79*THREE.MathUtils.smoothstep(rate/size,.08,1.08))
                 *(1-THREE.MathUtils.smoothstep(d,125,380));
      heads[i].set(s.position.x,s.position.z,size,1/size);
      paths[i].set(X*c,-Z*h,X*h,Z*c);
      bounds[i].set(velocity,rate,region.radius**2,vivid);
      if(i===limit-1)break;
    }
  };
}

export const wakeGLSL=/*glsl*/ `
  uniform int fleetCount;
  uniform vec4 heads[${limit}], paths[${limit}], bounds[${limit}];

  // Returns a surface slope, aerated fraction and turbulent scattering.
  // At most a handful of projected disks survive the CPU frustum test.
  vec4 ships(vec2 p,vec4 noise,float footprint) {
    vec4 outflow=vec4(0.);
    for(int i=0;i<${limit};i++){
      if(i>=fleetCount)break;
      vec4 head=heads[i];
      vec2 q=p-head.xy;
      vec4 b=bounds[i];
      if(dot(q,q)>b.z)continue;
      vec4 path=paths[i];
      vec2 D=path.xy, K=path.zw;
      float speed=b.y*head.w;
      float stern=3.12*head.z;
      float inv=b.x/b.y;
      float delay=clamp((-dot(q,D)*inv-stern)*inv,0.,13.*b.x);
      vec2 unit=D*inv;
      vec2 r=q;
      // One closest-point correction keeps the transom aligned as it turns.
      if(delay>0.){
        float s=sin(delay),c=cos(delay);
        r=q+D*s+K*(1.-c);
        vec2 past=D*c+K*s;
        float invPast=inversesqrt(max(.001,dot(past,past)));
        delay=clamp(delay-(dot(r,past)*invPast+stern)*invPast,0.,13.*b.x);
        s=sin(delay);c=cos(delay);
        r=q+D*s+K*(1.-c);
        unit=normalize(D*c+K*s);
      }
      vec2 side=vec2(unit.y,-unit.x);
      float x=dot(r,side)*head.w;
      float aft=(-dot(r,unit)+length(r-q))*head.w;
      float y=aft+3.20;
      float span=6.85+12.5*speed;
      if(y<-.22||y>span||abs(x)>2.25+.38*y)continue;
      float age=y/span;
      float envelope=b.w*smoothstep(-.22,.81,y)*(1.-smoothstep(.26,1.,age));
      float px=min(1.,footprint*head.w);
      float fold=.063*noise.x+.078*noise.z+.015*noise.y;
      float outer=abs(x)-.293*y-.214*(1.-exp2(-2.9*y))+fold*(.6+age);
      float inner=abs(x)-.60-.153*max(0.,aft-3.12)+fold*.86;
      float transom=smoothstep(2.76,3.57,aft);
      float pulse=.53*noise.x+.21*noise.y+.42*noise.w;
      float froth=smoothstep(-.76,.59,pulse+.33*noise.z);
      float w=.095+.094*age+px*.53;
      float ridge=exp2(-pow2(outer/w));
      float sternRidge=exp2(-pow2(inner/(w*1.26)))*transom;
      // A soft bow shoulder rolls off into divergent waves of diminishing
      // amplitude. A narrower second train starts at the vessel's stern.
      float phase=-8.3*outer+.384*noise.z;
      float waves=sin(phase)*exp2(-pow2((outer+.39)/.71));
      float crossWave=sin(-9.3*inner+.41)*exp2(-pow2((inner+.21)/.53))*transom;
      outflow.xy+=envelope*((sign(x)*side+.293*unit)*waves*.164+
                            (sign(x)*side+.153*unit)*crossWave*.13);
      float breakUp=smoothstep(-.51,.86,noise.w+.52*noise.z-.31*noise.x);
      float air=(.77*ridge+(.26+.31*breakUp)*sternRidge)*(.076+.92*froth);
      air*=1.-.72*smoothstep(.28,.71,age)*(1.-breakUp);
      float behind=max(.0,aft-3.);
      float center=transom*exp2(-pow2((x+fold)/(.68+.084*behind)))*exp2(-.17*behind);
      float seams=smoothstep(-.044,1.19,noise.y+.67*noise.x+.41*noise.w);
      outflow.z+=envelope*(air+.341*center*seams)*(1.-.37*px);
      outflow.w+=envelope*(.8*center+(.16+.22*breakUp)*exp2(-pow2(outer/.45))+.115*sternRidge);
    }
    return outflow;
  }
`;
