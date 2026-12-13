"""Bake the cloud field used by Beyond the Blue. All puffs are constructed here.

Python 3, moderngl, numpy and Pillow with WebP. No input images.
Use --proof for the atlas contact sheet, or run without args to create skyData.js.
"""
from pathlib import Path
import time, sys, base64, io
import numpy as np
import moderngl as gl
from PIL import Image
ROOT = Path(__file__).resolve().parent
QA = ROOT.parent / 'qa'
START = time.perf_counter()
rng = np.random.default_rng(146)
ctx = gl.create_standalone_context(require=430)
print(ctx.info['GL_RENDERER'])
PREVIEW = '--proof' in sys.argv
TRIAL = '--trial' in sys.argv
SCALE = 0.5 if PREVIEW or TRIAL else 1.
rnd = ctx.texture3d((96,)*3, 4, rng.integers(0,256,(96,96,96,4),dtype='u1').tobytes())
rnd.use(0)
# convection cells in the horizontal direction and vertical, with normalized radii
# Crown, Anvil, Twins, Low bank, then wisps and the small remnants below.
parents=[
[(-.72,.14,.154,.052),(-.59,.21,.135,.09),(-.42,.24,.113,.115),(-.34,.32,.135,.175),(-.20,.34,.17,.29),(-.235,.53,.14,.165),(-.062,.31,.251,.21),(.0,.5,.16,.30),(-.027,.72,.149,.192),(-.147,.757,.092,.067),(.134,.654,.128,.147),(.206,.48,.164,.21),(.268,.22,.261,.197),(.41,.32,.15,.152),(.545,.197,.21,.116),(.693,.14,.179,.058),(.789,.216,.072,.048),(.518,.52,.075,.093),(.601,.478,.086,.04),(-.235,.13,.218,.09),(.073,.166,.221,.101)],
[(-.75,.156,.112,.07),(-.70,.218,.046,.084),(-.52,.18,.225,.091),(-.31,.27,.145,.17),(-.47,.31,.09,.077),(-.20,.24,.151,.122),(.02,.176,.248,.098),(.26,.34,.22,.226),(.091,.473,.137,.106),(.22,.553,.13,.227),(.333,.651,.175,.216),(.415,.786,.132,.087),(.56,.712,.09,.078),(.431,.473,.12,.173),(.552,.37,.129,.142),(.61,.166,.24,.101),(.436,.16,.219,.092),(.29,.132,.187,.075),(.741,.283,.089,.061),(-.11,.481,.102,.065)],
[(-.747,.23,.098,.042),(-.544,.30,.155,.101),(-.457,.47,.114,.158),(-.36,.62,.158,.145),(-.422,.761,.136,.134),(-.49,.846,.112,.048),(-.35,.294,.13,.159),(-.269,.211,.234,.15),(-.186,.436,.113,.196),(-.053,.328,.11,.09),(-.521,.145,.158,.095),(-.584,.498,.076,.056),(.025,.184,.225,.083),(.32,.178,.255,.106),(.484,.352,.158,.138),(.585,.488,.136,.122),(.691,.256,.128,.12),(.749,.154,.13,.066),(.45,.21,.157,.144),(.319,.264,.092,.166),(.65,.644,.083,.068)],
[(-.782,.32,.102,.117),(-.628,.207,.192,.084),(-.523,.398,.118,.139),(-.394,.34,.157,.145),(-.206,.279,.235,.172),(-.184,.548,.202,.189),(-.295,.695,.123,.108),(-.1,.637,.166,.106),(.012,.34,.265,.19),(.245,.29,.21,.169),(.193,.475,.121,.124),(.311,.546,.098,.15),(.457,.438,.181,.145),(.52,.254,.232,.131),(.674,.209,.145,.1),(.763,.373,.102,.072),(.76,.625,.065,.047),(-.12,.14,.264,.087),(-.64,.691,.082,.066)],
]
for i in range(12):
    members=[]
    for k in range(3+i%4):
        x=rng.uniform(-.725,.725)
        y=rng.uniform(.24,.61)
        width=rng.uniform(.081,.209)
        height=width*rng.uniform(.43,1.15)
        members.append((x,y,width,height))
        members.append((x+rng.uniform(-.115,.115),y+rng.uniform(.068,.128),width*.66,height*.75))
        if i<4:members.append((x*.84,y*.6,width*1.5,height*.62))
    parents.append(members)
def kernels(index):
    def element(x,y,w,h,z):
        return (x,y,z,0,w,h,(w+h)*rng.uniform(.34,.66),0)
    groups=parents[index]
    r=[]
    for x,y,w,h in groups:
        z=rng.uniform(-.186,.176)
        r.append(element(x,y,w,h,z))
        if index<8:
            for j in range(6):
                polar=np.arccos(rng.uniform(-.85,1.))
                angle=rng.uniform(0,6.283)
                sh=rng.uniform(.179,.441)
                h2=sh*(w+h)*.48
                w2=h2*rng.uniform(.82,1.19)
                x2=x+w*.84*np.sin(angle)*np.sin(polar)
                y2=y+h*.84*np.cos(polar)
                z2=z+.44*(w+h)*np.cos(angle)*np.sin(polar)
                if (y2-h2<.05 or y2+h2>.947 or abs(x2)+w2>.937):continue
                r.append(element(x2,y2,w2,h2,z2))
        # smaller breakaway turrets along edges of major cells
        if w>.113:
            a=rng.uniform(-.39,np.pi+.41)
            r.append(element(x+np.cos(a)*w*.876,y+np.sin(a)*h*.83,w*rng.uniform(.31,.63),h*rng.uniform(.34,.63),z-.041))
    return np.array(r,'f4')
HEADER="""#version 430
layout(local_size_x=8, local_size_y=8, local_size_z=4) in;
layout(binding=0) uniform sampler3D rnd;
uniform vec3 shift;
vec4 noiseAt(vec3 v) {
  vec3 u=floor(v);
  vec3 k=fract(v);
  vec3 t=mix(k,k*k*(3.-2.*k),.77);
  return textureLod(rnd, (u+.5+t)/96.,0.)*2.-1.;
}
vec4 air(vec3 p) {
  return noiseAt(mat3(.36,.48,-.80, -.8,.6,.0, .48,.64,.6)*p+shift);
}
"""
FORM=ctx.compute_shader(HEADER+"""
layout(r16f, binding=0) writeonly uniform image3D outDensity;
layout(std430,binding=1) readonly buffer Convection {vec4 cells[];};
void main(){
  ivec3 ijk = ivec3(gl_GlobalInvocationID);
  vec3 p=(vec3(ijk)+.5)/vec3(imageSize(outDensity));
  p.xz=2.*p.xz-1.;
  p.z*=.62;
  vec4 large=air(p*5.6), small=air(p*13.4);
  vec3 flow=.045*large.xyz+.017*small.xyz;
  vec3 q=p+flow;
  float d=1.;
  for(int k=0;k<cells.length();k+=2){
    vec3 r=cells[k+1].xyz;
    vec3 s=(q-cells[k].xyz)/r;
    float l=(length(s)-1.)*r.y;
    float v=max(.0,.027-abs(d-l));
    d=min(d,l)-v*v*9.25;
  }
  if (d>.124){imageStore(outDensity,ijk,vec4(.0));return;}
  // Carve and separate hollows between neighboring cells with a folded flow field.
  vec4 a=air((p+flow*.61)*18.5);
  vec4 b=air((p+flow*.295)*38.0);
  vec4 c=air((p+flow*.134)*73.3);
  vec4 e=air(p*140.);
  float ridge=length(a.xyz)*.047+length(b.xyz)*.023+length(c.xyz)*.014+length(e.xyz)*.008;
  d+=.059-ridge+small.w*.021+large.w*.025;
  d=max(d, abs(p.x)-.946);
  d=max(d, .037-p.y+small.w*.016+large.y*.018);
  d=max(d, p.y-.952);
  float feather=smoothstep(.018,.09,min(1.-abs(p.x),min(p.y,1.-p.y)));
  float cloud=smoothstep(-.008,.023,-d)*(.88+.19*a.w)*feather;
  imageStore(outDensity,ijk,vec4(cloud));
}
""")
LIGHT=ctx.compute_shader(HEADER+"""
layout(rgba8, binding=0) writeonly uniform image3D field;
layout(binding=1) uniform sampler3D mass;
float light(vec3 p,vec3 direction){
  vec3 ray=normalize(direction)*vec3(.5,1.,.80645);
  float dist=.0036;
  float integral=.0;
  for(int j=0; j<24; j++){
    vec3 q=p+ray*dist;
    float stride=.0042+.154*dist;
    if(q.y>1.)break;
    integral+=textureLod(mass,q,0.).r*stride;
    dist+=stride;
  }
  // Direct beam plus broad diffusion through adjacent cells
  return .557*exp(-integral*51.) + .443*exp(-integral*8.4);
}
void main(){
  ivec3 id=ivec3(gl_GlobalInvocationID);
  float m=texelFetch(mass,id,0).r;
  vec3 p=(vec3(id)+.5)/vec3(imageSize(field));
  if(m<.001){imageStore(field,id,vec4(1.,1.,1.,0.));return;}
  float up=light(p,vec3(.0,1.,-.17));
  float west=light(p,vec3(-1.,.37,-.346));
  float east=light(p,vec3(1.,.37,-.346));
  float bounce=light(p,vec3(-.115,.317,-1.));
  vec3 direct=vec3(west,up,east);
  vec3 diffuse=mix(direct,vec3(bounce),.213);
  imageStore(field,id,vec4(diffuse,m));
}
""")
INTEGRATE=ctx.compute_shader(HEADER.replace('local_size_z=4','local_size_z=1')+"""
layout(rgba8, binding=0) writeonly uniform image2D atlas;
layout(binding=2) uniform sampler3D field;
uniform ivec2 corner,dim;
void main(){
  ivec2 pixel=ivec2(gl_GlobalInvocationID.xy);
  vec2 v=(vec2(pixel)+.5)/vec2(dim);
  vec4 rgb=vec4(.0);
  const int N=174;
  float jitter=texelFetch(rnd,ivec3((pixel+ivec2(4,64))%96,13),0).a;
  for(int k=0; k<N; k++){
    vec3 p=vec3(v,(float(k)+jitter)/float(N));
    // Slightly lower view of the cloud bank from sea level
    p.xy=(p.xy-vec2(.5,0.))*(.976+.134*p.z)+vec2(.5,.0);
    vec4 m=textureLod(field,p,0.);
    if(m.a<.001)continue;
    vec4 w=air(p*vec3(338.,169.,207.));
    float puff=dot(w.xyz,vec3(.31,.29,.16))+.44*(length(w.xyz)-.73);
    float opacity=1.-exp(-.438*max(.0,m.a+.325*puff));
    rgb+=vec4(m.rgb,1.)*((1.-rgb.a)*opacity);
    if(rgb.a>.997)break;
  }
  if(rgb.a>.0)rgb.rgb/=rgb.a;
  rgb.a*=smoothstep(.016,.123,min(v.y,min(1.-v.y,1.-abs(v.x*2.-1.))));
  imageStore(atlas,ivec2(corner.x+pixel.x,corner.y+dim.y-1-pixel.y),rgb);
}
""")
W,H=int(4096*SCALE),int(2816*SCALE)
atlas=ctx.texture((W,H),4)
mw=384 if PREVIEW else 576
d=(mw,mw//2,mw//2)
mass=ctx.texture3d(d,1,dtype='f2')
mass.repeat_x=mass.repeat_y=mass.repeat_z=False
field=ctx.texture3d(d,4)
field.repeat_x=field.repeat_y=field.repeat_z=False
mass.use(1); field.use(2)
for i in range(16):
    kernelsBuf=ctx.buffer(kernels(i))
    kernelsBuf.bind_to_storage_buffer(1)
    seed=tuple(rng.uniform(0,91,3))
    for prog in [FORM,INTEGRATE]:
        prog['shift'].value=seed
    mass.bind_to_image(0,read=False,write=True)
    FORM.run(mw//8,mw//16,mw//8)
    ctx.memory_barrier()
    field.bind_to_image(0,read=False,write=True)
    LIGHT.run(mw//8,mw//16,mw//8)
    ctx.memory_barrier()
    atlas.bind_to_image(0,read=False,write=True)
    col=2 if i<4 else 4 if i<8 else 8
    index=i if i<4 else i-4 if i<8 else i-8
    w=W//col;h=w//2
    y=0 if i<4 else int((2048 if i<8 else 2560)*SCALE)
    INTEGRATE['dim'].value=(w,h)
    INTEGRATE['corner'].value=(w*(index%col),y+h*(index//col))
    INTEGRATE.run(w//8,h//8,1)
    ctx.memory_barrier()
    ctx.finish()
    kernelsBuf.release()
    print(i,round(time.perf_counter()-START,2),ctx.error,flush=True)
buf=atlas.read()
pixels=Image.frombytes('RGBA',(W,H),buf)
if PREVIEW:
    pixels.save(QA/'sky-proof.png')
else:
    out=io.BytesIO()
    pixels.save(out,format='WEBP',quality=96,method=1 if TRIAL else 4)
    print('WebP bytes',len(out.getvalue()))
    ((QA/'skyTrial.js') if TRIAL else (ROOT/'skyData.js')).write_text("export default 'data:image/webp;base64,"+base64.b64encode(out.getvalue()).decode('ascii')+"';\n")

