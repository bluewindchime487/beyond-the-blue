// Canopy and ground share the same procedural branch atlas. Sample it
// on the sloping ground in metres. Broader openings carry the walking
// light; small, sharper leaf shadows turn at a different wind frequency.
export const leafMask={value:null};
export const rainShadow={value:0};
export const filteredSun=`
    float sunBreak=0.;
    if(wood>.002){
      float t=groveTime;
      vec2 point=loc.xz-loc.y*vec2(.652,1.14);
      vec2 motion=vec2(sin(.74*t+.33*loc.z),cos(1.17*t+.71*loc.x));
      vec2 plane=mat2(.866,.5,-.5,.866)*point;
      vec2 scatter=texture2D(dirt,.027*plane).gb-.5;
      vec2 broad=plane+.208*scatter+.065*motion;
      float fold=.47*texture2D(dirt,broad*.0089).b+.34*texture2D(dirt,broad*.013).g+
                 .19*texture2D(dirt,(plane-.031*motion)*.029).g;
      float shadowA=texture2D(leafMask,.129*plane+.007*motion).a;
      float shadowB=texture2D(leafMask,vec2(-.187,.161)*point-.011*motion).a;
      float light=fold-.142*shadowA-.077*shadowB;
      float window=smoothstep(.429,.623,light);
      float peek=smoothstep(.511,.626,light);
      float gleam=smoothstep(.596,.761,light);
      float opening=1.-smoothstep(1.,5.,length(loc.xz-vec2(8.4,-83.94)));
      float moss=smoothstep(.481,.693,k.b+.146*f.g)*(1.-.72*track);
      c=mix(c,vec3(.084,.192,.073)*(.546+f.b),wood*moss*.533);
      float direct=groveDay*groveDay*(1.-.8*rainShadow);
      vec3 shade=vec3(.278,.424,.536)+track*vec3(.046,.042,.051);
      c*=mix(vec3(1.),shade+vec3(.76,.59,.29)*direct*(window+.38*opening),wood);
      c+=wood*vec3(.009,.039,.069)*(1.-groveDay);
      sunBreak=wood*direct*(.134*window+.384*peek+.32*gleam+.121*opening);
    }
`;
export const sunOnGravel=`
    outgoingLight+=diffuseColor.rgb*sunBreak*vec3(1.497,1.23,.68);
    #include <opaque_fragment>
`;
