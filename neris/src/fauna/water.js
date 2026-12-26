import * as THREE from 'three'
import { tissue } from './form.js'
import { pigment } from './pigment.js'

// Position is measured in body lengths, with +Z toward the head. The
// secondary waves lag the trunk, so the tail coasts through a direction change.
const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec4 tint;
  attribute vec2 props;
  attribute vec3 field;
  uniform float phase;
  uniform int swim;
  varying vec4 paint;
  varying float alpha;
  varying vec3 n, local, eye, surface;

  void main(){
    vec3 p = position;
    vec3 N = normal;
    float beat = phase + .095*sin(.56*phase);
    float aft = max(0., .23 - p.z);
    float d = aft*aft;
    float reach=abs(p.x);
    if(swim == 1 || swim == 2) {
      // Paired sails, then the slower downstroke of the fluke. The leading
      // edge leads the rest of the sail. Keep some slack in the recovery.
      float a = beat + p.z*4.2 - reach*4.2;
      float b = beat*1.19 + p.z*6.7;
      float power = swim == 1 ? .65 : .34;
      float span = max(0., reach-.042);
      float flap = sin(a)+.092*sin(2.*a);
      float slope = cos(a)+.184*cos(2.*a);
      p.y += power*span*span*flap + .173*d*sin(b);
      N.x -= N.y * power * sign(p.x) * span * (2.*flap-4.2*span*slope);
      N.z -= N.y * (power*span*span*4.2*slope+.173*(6.7*d*cos(b)-2.*aft*sin(b)));
      p.x += d*.081*sin(.89*b) - p.x*span*.15*flap*flap;
      p.z += .021*d*sin(2.*b);
      p.xy *= 1.+.013*sin(beat*1.1+9.*p.z)*(1.-smoothstep(.10,.28,reach));
    } else if(swim == 3) {
      // Bell contraction squeezes the skirt before lifting the central body.
      float f = beat - p.y*4.6;
      float squeeze=sin(f)*.118+.035*sin(2.*f);
      p.xz *= 1.+squeeze;
      p.y *= 1. - .53*squeeze;
      float h = max(0., .112-p.y);
      p.xz += h*h*vec2(.29*sin(f*1.11), .16*cos(f+position.x*6.));
      p.y += .021*sin(beat-.5)+.017*h*cos(beat+p.x*11.);
    } else {
      // Oscillating trunk, longer lateral wave in the eels.
      bool snake = swim == 4;
      float k = snake ? 12.5 : 8.;
      float f = beat + p.z*k;
      float sway = snake ? .053+aft*.094 : .203*d;
      p.x += sway * sin(f);
      N.z -= N.x * (k*sway*cos(f) - (snake ? .094 : .406*aft)*sin(f));
      p.z += .012*sin(2.*f)*d;
      p.y += .025*d*cos(f*.9)+.12*reach*reach*sin(beat*1.38+p.z*11.);
      if (swim == 6) {
        p.y *= 1. + .21*sin(beat)*smoothstep(.22,.43,position.z);
      } else if(swim == 7) {
        p.xy *= 1. + .12*sin(beat*1.35-p.z*11.)*smoothstep(-.1,.34,position.z);
      } else if (swim == 5) {
        p.xy *= 1. + .066*sin(f);
        p.z += dot(p.xy,p.xy)*.37*cos(beat + length(p.xy)*9.);
      }
    }
    // Progressive bend of free filaments, with a faster travelling ripple.
    float ripple=beat*1.32 + dot(position,vec3(8.,9.,14.));
    float flicker=beat*2.2 + p.z*36.+p.y*21.;
    p += props.y * vec3(.034*sin(ripple)+.005*cos(flicker),
                         .037*cos(ripple*1.19)+.005*sin(flicker), .011*sin(ripple*.9));
    local=position;
    paint=tint;
    alpha=props.x;
    surface=field;
    eye=cameraPosition - (modelMatrix * vec4(p,1.)).xyz;
    n=mat3(modelMatrix)*N;
    vec4 mvPosition=modelViewMatrix * vec4(p,1.);
    gl_Position=projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  #include <common>
  #include <lights_pars_begin>
  #include <fog_pars_fragment>
  varying vec4 paint;
  varying float alpha;
  varying vec3 n, local, eye, surface;
  uniform float phase;
  uniform float morph, sunlight, bodyScale;
  uniform sampler2D atlas;

  float line(float x, float width){
    return 1.-smoothstep(width*.27,width,abs(x));
  }

  void main(){
    vec3 N=normalize(n), V=normalize(eye);
    if(dot(N,V)<0.) N=-N;
    vec3 sun=normalize(vec3(.34,.83,-.32));
    vec2 uv=surface.xy;
    int type=int(surface.z+.5);
    float u=uv.x, v=uv.y;
    // All the texture sampling stays in undeformed coordinates. One shared
    // tile supplies mottling, pinstripes, individual scales and pigment cells.
    vec2 plane=vec2(local.z-local.x*.63,local.y+local.x*.83)+morph;
    float grain=texture2D(atlas,plane*1.84).r;
    float freckles=texture2D(atlas,plane*5.17+grain*.053).r;
    vec4 fine=texture2D(atlas,plane*14.63+freckles*.068);
    float pigment=clamp(.44*grain+.32*freckles+.24*fine.r,0.,1.);
    float pulse=.86+.16*sin(phase*1.42+local.z*19.+local.y*12.);
    float alphaOut=alpha;
    float translucency=0.;
    float rough=.42;
    float height=freckles*.27+fine.r*.55;
    vec3 base=max(paint.rgb,vec3(.001));
    vec3 emission=base*max(0.,paint.a)*.72;
    base=mix(base,vec3(dot(base,vec3(.23,.61,.16))),.075);
    base *= .25+1.01*pigment;
    base *= mix(vec3(.69,.86,1.05),vec3(1.2,1.02,.84),freckles);
    // Individuals share the same anatomy but vary in pigmentation.
    base*=mix(vec3(.82,.96,1.11),vec3(1.19,1.06,.91),morph);
    if(type==SCALES){
      vec4 rows=texture2D(atlas,uv*vec2(5.6,1.77)+.043*grain);
      float contrast=smoothstep(.04,.22,u)*(1.-smoothstep(.79,.99,u));
      float edge=(rows.g-.5)*contrast;
      height+=edge*.84;
      base*=.98+edge*.68;
      base+=vec3(.013,.047,.071)*smoothstep(.48,.82,rows.g)*contrast;
      base+=vec3(.022,.051,.071)*line(v-.477-.03*sin(u*8.),.143)*contrast;
      rough=.29+.25*grain;
      translucency=.14;
    } else if(type==FIN || type==SAIL) {
      // Veins fan away from the leading spar. Narrow fibres oscillate in
      // the membrane and back-light the water trapped in their canals.
      float spine=u*(1.-.16*v)+.012*sin(v*5.+u*15.)+.012*grain;
      vec4 vein=texture2D(atlas,vec2(spine,v*.42));
      vec4 stria=texture2D(atlas,vec2(spine*3.31+freckles*.019,v*.29));
      float rib=pow(vein.a,4.);
      float thread=pow(stria.a,3.);
      height+=.54*rib+.25*thread;
      float edge=line(v, .061)+line(1.-v,.026);
      translucency=.59+.28*thread;
      base*=.63+.51*vein.a+.44*thread;
      alphaOut=clamp(alphaOut*(.76+rib*.51+thread*.31)+edge*.19,0.,1.);
      emission+=base*(.73*thread+.68*rib+edge*.81);
      if(type==SAIL){
        float track=v-.215-.065*sin(u*6.+.73)-.037*grain;
        float spot=texture2D(atlas,vec2(u*1.17,.5+track*2.16)).b*line(track,.21);
        emission+=vec3(.006,1.02,1.32)*(spot+.31*edge+.43*line(v,.012));
        rough=.35;
      }
    } else if(type==MANTLE || type==REEF) {
      // The luminous constellation follows the supraorbital ridge, then
      // winds towards the peduncle. Smaller dermal organs flank the spine.
      float track=.363+.038*sin(u*9.-.61)-.028*sin(u*16.)-.14*smoothstep(.31,.82,u);
      if(type==REEF) track=.47+.051*cos(u*13.);
      float strip=(v-track)+.015*(freckles-.5);
      float beads=texture2D(atlas,vec2(u*2.39+.14*morph,.5+strip*2.31)).b*line(strip,.109);
      float flecks=texture2D(atlas,vec2(u*2.79,.5+(v-.117)*2.2)).b*line(v-.117,.13);
      float belt=smoothstep(.025,.22,u)*(1.-smoothstep(.73,.944,u));
      float cells=(beads+flecks*.49+.25*fine.b*line(v-.244,.265))*belt;
      float threads=texture2D(atlas,vec2(v*1.65+.076*grain+.038*freckles,u*.87)).a;
      float striations=pow(threads,2.);
      float throat=smoothstep(.58,.71,v)*(1.-smoothstep(.41,.68,u));
      float pleats=.5+.5*cos((v-.613+.007*grain+.014*sin(8.*u))*148.);
      height+=striations*.29+throat*pleats*.62;
      base*=.71+.47*striations+.62*freckles;
      base*=1.-.54*throat*pleats;
      base+=vec3(.002,.012,.023)*line(strip,.085)*grain;
      vec3 organs=type==REEF?vec3(.26,.86,.44):vec3(.003,1.31,1.61);
      emission+=organs*cells+vec3(.002,.07,.11)*belt*line(strip,.046);
      emission+=vec3(.019,.137,.172)*throat*(1.-pleats)*(.6+grain);
      translucency=.12+.16*throat;
      rough=.29+grain*.24;
    } else if(type==BELL) {
      float rib=pow(texture2D(atlas,vec2(v*1.17+u*.029,u)).a,3.);
      alphaOut=clamp(alpha*(.81+.61*rib)+fine.b*.21,0.,1.);
      emission+=base*(rib*.58+fine.b*.31);
      height+=rib*.49;
      rough=.21;
      translucency=.9;
    } else if(type==TENDRIL){
      float dots=pow(.5+.5*cos(84.*u+5.*freckles+phase*1.5),5.);
      emission+=paint.rgb*(.13+1.39*dots)*u;
      translucency=.81;
    } else if(type==THROAT) {
      float ridge=.5+.5*cos((u+.024*grain+.019*sin(v*28.))*76.);
      height+=ridge*.48;
      rough=.41;
      base*=.6+ridge*.67;
    } else if(type==ENAMEL){
      base*=.77+.44*grain+.16*freckles;
      height*=.19;
      rough=.32;
      translucency=.26;
    } else if(type==EYE){
      vec2 q=(uv-.5)*2.;
      float r=length(q*vec2(1.51,.86));
      float iris=line(r,.98);
      float angle=atan(q.y,q.x+.00001);
      float fibers=texture2D(atlas,vec2(angle*(4./PI),r*.37)).r;
      float ray=.43+.24*sin(31.*angle+5.*r+.41*sin(51.*r)+freckles)+.36*fibers;
      float pupil=1.-smoothstep(.285,.39,length(q*vec2(2.68,.84)));
      float edge=smoothstep(.092,.32,1.-abs(q.y))*(1.-smoothstep(.63,1.,abs(q.x)));
      base=paint.rgb*(.47+.39*ray)*iris*(1.-pupil)*edge;
      emission=paint.rgb*(1.-pupil)*edge*(.3+.65*ray)*line(r-.56,.41);
      emission+=vec3(1.54,1.71,1.78)*line(length(q-vec2(-.12,.29)),.106);
      emission+=vec3(.51,.64,.73)*line(length(q-vec2(-.232,.353)),.037);
      rough=.12;
      height=.5;
    }

    // Reconstruct the micro-normal in tangent space from the local pigment
    // gradient. Neighbour pixels on a silhouette are bounded by the denominator.
    vec3 dx=dFdx(-eye), dy=dFdy(-eye);
    vec3 sx=cross(dy,N), sy=cross(N,dx);
    float det=dot(dx,sx);
    vec3 slope=sign(det)*(dFdx(height)*sx+dFdy(height)*sy);
    N=normalize(N-clamp(slope*bodyScale/(abs(det)+.000001),vec3(-142.),vec3(142.))*.00127);
    if(alphaOut < .115)discard;
    float facing=clamp(dot(N,V),0.,1.);
    float rim=pow(1.-facing,3.);
    float wrap=clamp((dot(N,sun)+.29)/1.29,0.,1.);
    float fresnel=.035+.965*rim*rim;
    float back=pow(max(0.,-dot(V,sun)),2.);
    float gloss=pow(max(0.,dot(N,normalize(sun+V))),2./(rough*rough));
    vec3 reflected=reflect(-V,N);
    float sky=smoothstep(-.33,.92,reflected.y);
    vec3 irradiance=vec3(.18,.29,.38)+vec3(.66,.91,1.08)*wrap;
    vec3 col=base*irradiance;
    col+=base*translucency*(.23+.49*back);
    col+=vec3(.48,.89,1.)*(gloss*(.41+.23*rim)*(1.-rough)+fresnel*(.08+.46*sky));
    col+=vec3(.19,.69,.97)*rim*(.065+.17*translucency);
    col=col*(.36+.64*sunlight)+emission*pulse;
    #if NUM_SPOT_LIGHTS > 0
      IncidentLight beam;
      getSpotLightInfo(spotLights[0], -mat3(viewMatrix)*eye, beam);
      vec3 L=beam.direction;
      vec3 viewN=mat3(viewMatrix)*N;
      float lit=max(0., dot(viewN,L));
      float glint=pow(max(dot(viewN,normalize(L+mat3(viewMatrix)*V)),0.),48.);
      col += (base*lit+glint*.082) * min(vec3(1.45), beam.color*.139);
    #endif
    if(type==THROAT) col*=pow(u,2.7)*.79;
    gl_FragColor=vec4(col,alphaOut);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function skin(sheer, swim) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: Object.fromEntries(Object.entries(tissue).map(([key, value]) => [key.toUpperCase(), value])),
    side: THREE.DoubleSide,
    transparent: sheer,
    depthWrite: true,
    fog: true,
    lights: true,
    uniforms: {
      ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, THREE.UniformsLib.lights]),
      phase: { value: 0 },
      morph: { value: 0 },
      sunlight: { value: 1 },
      bodyScale: { value: 1 },
      atlas: { value: pigment() },
      swim: { value: swim },
    },
  })
  material.forceSinglePass = swim !== 3
  return material
}
