// All distances below are in world metres. The depth buffer and the reconstructed
// ray have to use the same near and far planes as the dive camera.
export const fullscreen = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`

const common = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D waterMap, sceneColor, depthMap, occluders;
  uniform mat4 basis, sunMatrix;
  uniform vec3 sea, sky, source, aim, lightDirection;
  uniform vec2 scale, pixel, clipRange;
  uniform float t, sunlight, lamp, density;
  float depthAt(vec2 uv){
    float near=clipRange.x, far=clipRange.y;
    return near*far/(far-texture2D(depthMap,uv).r*(far-near));
  }
  float hash(vec2 p) {
    return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
  }
  vec3 rayAt(vec2 uv){return vec3((uv*2.-1.)*scale,-1.);}
  float maxCh(vec3 c){return max(max(c.r,c.g),c.b);}
  vec3 projectSun(vec3 pos){
    return (sunMatrix*vec4(pos,1.)).xyz*.5+.5;
  }
  vec2 lightPlane(vec3 pos){
    return pos.xz-pos.y*lightDirection.xz/lightDirection.y;
  }
  float visibility(vec3 p){
    vec3 q=projectSun(p);
    float z=texture2D(occluders,q.xy).r;
    return 1.-smoothstep(.00035,.002,q.z-z)*(1.-smoothstep(.415,.50,max(abs(q.x-.5),abs(q.y-.5))));
  }
`

// Two trains of waves form a moving lens. Summing the outer products of their
// slopes gives the Jacobian of the refracted rays across the ocean floor.
// Near a focus the determinant approaches zero and light collects into a fold.
export const lensMap = /* glsl */ `
  varying vec2 vUv;
  uniform float t;
  void wave(inout vec3 h,inout vec2 slope,vec2 p,vec2 axis,float speed,float power){
    vec2 n=normalize(axis);
    float phase=dot(p,axis)+t*speed;
    h+=sin(phase)*power*vec3(n.x*n.x,n.x*n.y,n.y*n.y);
    slope+=cos(phase)*power*n;
  }
  void main(){
    vec2 x=vUv*6.283185;
    vec3 h=vec3(0.);
    vec2 slope=vec2(0.);
    vec2 p=x+.09*vec2(sin(x.x*3.+x.y*2.+t*.32),cos(x.y*3.-x.x+t*.45));
    wave(h,slope,p,vec2(4,2),.72,.58);
    wave(h,slope,p,vec2(-2,5),.87,.52);
    wave(h,slope,p,vec2(-5,-2),.61,.32);
    wave(h,slope,p,vec2(1,6),-.9,.28);
    wave(h,slope,p,vec2(6,-5),1.14,.38);
    wave(h,slope,p,vec2(-7,9),-1.3,.3);
    wave(h,slope,p,vec2(11,3),1.44,.21);
    wave(h,slope,p,vec2(5,13),1.75,.16);
    float det=(1.+h.x)*(1.+h.z)-h.y*h.y;
    float caustic=.08/(.077+abs(det));
    float swell=.5+.21*(sin(x.x+x.y+t*.34)+cos(2.*x.y-t*.27))+.09*slope.y;
    gl_FragColor=vec4(caustic,.5+.24*slope,swell);
  }
`

// Compute multi-scale contact shadows, integrated sun shafts and suspension in
// the headlamp cone at a lower resolution than the final image.
export const scatter =
  common +
  /* glsl */ `
  vec3 point(vec2 coord){return rayAt(coord)*depthAt(coord);}
  float contact(vec2 uv,vec3 o,float jitter){
    if(o.z< -142.)return 1.;
    vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
    vec3 a=point(uv+x)-o,b=o-point(uv-x);
    vec3 c=point(uv+y)-o,d=o-point(uv-y);
    vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float radius=min(4.5,.16-.062*o.z);
    vec2 r=vec2(radius)/(-2.*o.z*scale);
    vec2 v=vec2(cos(jitter*6.283),sin(jitter*6.283));
    float ao=0.;
    for(int k=0;k<AO_COUNT;k++){
      float i=(float(k)+.65)/float(AO_COUNT);
      vec3 dp=point(uv+v*r*i*i)-o;
      float dd=max(.0000001,dot(dp,dp));
      float horizon=max(0.,(dot(n,dp)-radius*.004)*inversesqrt(dd)-.075);
      ao+=horizon*max(0.,1.-dd/(radius*radius));
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
    }
    return clamp(1.-ao*(2.95/float(AO_COUNT)),.25,1.);
  }
  void main(){
    // Land on texel centres even when the light buffer is half size.
    vec2 uv=(floor(vUv/pixel)+.5)*pixel;
    vec3 ray=rayAt(uv);
    float depth=depthAt(uv);
    float lengthToHit=depth*length(ray);
    vec3 dir=mat3(basis)*normalize(ray);
    vec3 eye=basis[3].xyz;
    float jitter=hash(gl_FragCoord.xy);
    float ao=contact(uv,ray*depth,jitter);
    float span=min(170.,lengthToHit);
    float sun=0.,beam=0.;
    vec2 plane=lightPlane(eye), stepRay=lightPlane(dir);
    for(int i=0;i<RAY_COUNT;i++){
      float s=(float(i)+jitter)/float(RAY_COUNT);
      float travel=span*s*s;
      float ds=2.*span*s/float(RAY_COUNT);
      vec3 pos=eye+dir*travel;
      float trans=exp(-travel*density*.86);
      float shade=visibility(pos);
      vec2 q=(plane+stepRay*travel)*.008;
      vec4 wave=textureLod(waterMap,q,1.8);
      float lens=textureLod(waterMap,q*.53+.26*wave.gb,1.6).a;
      float radiance=smoothstep(.38,.92,wave.a*.62+lens*.38+wave.r*.26);
      sun+=(radiance*radiance*1.8+.1+wave.r*.15)*shade*ds*trans;
    }
    // Sample the visible segment of the beam with a quadratic distribution.
    // Near the lamp a few centimetres of travel change the beam width sharply.
    vec3 start=eye-source;
    float origin=max(.0,-dot(start,aim)/max(.001,dot(dir,aim)));
    float path=min(51.,lengthToHit-origin);
    if(path>0.&&lamp>0.){
      for(int i=0;i<12;i++){
        float s=(float(i)+jitter)/12.;
        float travel=origin+path*s*s;
        float ds=2.*path*s/12.;
        vec3 L=start+dir*travel;
        float front=dot(L,aim);
        float radial=length(L-aim*front);
        float ratio=radial/(.21+max(.0,front));
        float falloff=1.-smoothstep(.04,.209,ratio);
        beam+=(falloff*.91+.12*exp(-ratio*7.))*smoothstep(0.,.38,front)*
          exp(-.159*front)*ds;
      }
    }
    #ifdef LDR
    depth=clamp(log2(1.+depth)/10.,0.,1.);
    #endif
    gl_FragColor=vec4(sun*.018,beam*lamp*.158,ao,min(depth,800.));
  }
`

export const bright = /* glsl */ `
  uniform sampler2D sceneColor;
  uniform vec2 pixel;
  varying vec2 vUv;
  void main(){
    vec3 c=vec3(0.);
    for(int x=0;x<2;x++)for(int y=0;y<2;y++){
      vec3 s=texture2D(sceneColor,vUv+(vec2(float(x),float(y))-.5)*pixel*2.).rgb;
      c+=min(vec3(5.),s)*smoothstep(.5,1.55,max(s.r,max(s.g,s.b)));
    }
    gl_FragColor=vec4(c*.25,1.);
  }
`
export const diffuse = /* glsl */ `
  uniform sampler2D brightMap;
  uniform vec2 stride;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(brightMap,vUv).rgb*.227;
    c+=(texture2D(brightMap,vUv+stride*1.3846).rgb+texture2D(brightMap,vUv-stride*1.3846).rgb)*.3162;
    c+=(texture2D(brightMap,vUv+stride*3.2308).rgb+texture2D(brightMap,vUv-stride*3.2308).rgb)*.0703;
    gl_FragColor=vec4(c,1.);
  }
`

export const composite =
  common +
  /* glsl */ `
  uniform sampler2D volume, bloomMap;
  uniform vec2 volSize;
  uniform float pulse, exposure, ice, clarity;
  uniform float thrust;
  uniform vec3 wake,port,starboard;
  // Integrate the bright core of the disturbed water around the closest
  // approach of a viewing ray to the jet, bounded by opaque scene depth.
  float plume(vec3 origin,vec3 eye,vec3 dir,float dist){
    vec3 start=origin-eye;
    float slope=dot(dir,wake);
    float d=dot(dir,start);
    float u=clamp((d*slope-dot(start,wake))/max(.00001,1.-slope*slope),0.,2.6+1.65*thrust);
    vec3 nearest=start+wake*u;
    vec3 diff=nearest-dir*clamp(dot(nearest,dir),0.,dist);
    float r=dot(diff,diff);
    if(r>1.6)return 0.;
    float width=.018+.034*u;
    float whorl=textureLod(waterMap,vec2(u*.19-t*1.2,diff.y*.3+diff.x*.23),2.3).a;
    float falloff=exp(-u*(1.42-thrust*.61));
    return (exp(-r/width)*(.62+whorl)+.25*exp(-r/(width*4.)))*
      falloff*(1.-smoothstep(2.+thrust*1.5,2.6+1.65*thrust,u));
  }
  uniform vec3 gateCenter,gateAxis,gateTint;
  uniform float gateRadius;
  // Ray-plane intersection keeps the gate translucent, correctly hidden
  // behind solids and visible even against the open ocean at infinite depth.
  vec3 portalLight(vec3 dir,vec3 eye,float limit){
    vec3 rel=gateCenter-eye;
    float d=length(rel);
    if(d>223.||gateRadius<.01)return vec3(0.);
    float along=dot(rel,dir);
    vec3 closest=rel-dir*clamp(along,0.,limit);
    float halo=exp(-dot(closest,closest)/pow(gateRadius*1.63,2.))*
      smoothstep(-gateRadius*3.,gateRadius*.21,min(along,limit-along));
    float energy=.144*halo;
    float den=dot(dir,gateAxis);
    float hit=dot(rel,gateAxis)/(abs(den)>.005?den:1.);
    if(abs(den)>.005 && hit>0. && hit<=limit){
      vec3 q=(dir*hit-rel)/gateRadius;
      vec2 p=vec2(dot(q,vec3(gateAxis.z,0.,-gateAxis.x)),q.y);
      float r=length(p);
      if(r<1.002){
        float a=atan(p.y,p.x);
        vec2 swirl=vec2(cos(a+.91*r),sin(a+.91*r))*r;
        vec4 n=texture2D(waterMap,swirl*.47+t*.011);
        vec4 k=texture2D(waterMap,p*.97+n.gb*.114-t*.022);
        float ripple=r+.026*sin(5.*a+t+r*11.)+.04*(n.a+k.r-.68);
        float edge=clamp(ripple,0.,1.);
        float rim=pow(edge,10.);
        float crest=pow(.5+.5*cos(ripple*92.-3.*t+a*6.),6.);
        float flicker=pow(max(.0,cos(a*74.+sin(a*7.+t)*3.)),5.);
        float light=.061+.1*k.r+.148*n.r+rim*(.72+flicker+n.r)+
          pow(edge,3.)*(crest*.62+.35*k.a+.45*k.r);
        energy+=light*smoothstep(0.,5.,hit);
      }
    }
    return gateTint*energy*exp(-.0041*d)*(1.-smoothstep(152.,222.,d));
  }
  // A bilateral upsample prevents a halo at the silhouette of the vessel.
  vec3 medium(vec2 uv,float d){
    vec2 f=fract(uv*volSize-.5);
    vec2 base=uv-f/volSize;
    vec4 sum=vec4(0.);
    for(int j=0;j<=1;j++)for(int i=0;i<=1;i++){
      vec2 v=vec2(float(i),float(j));
      vec4 tap=texture2D(volume,base+v/volSize);
      #ifdef LDR
      tap.a=exp2(tap.a*10.)-1.;
      #endif
      vec2 w=1.-abs(f-v);
      float sw=w.x*w.y/(1.+abs(tap.a-d)*9./max(.1,d));
      sum+=vec4(tap.rgb,1.)*sw;
    }
    return sum.rgb/max(sum.a,.00001);
  }
  vec3 ripples(vec3 dir,float a,vec3 eye){
    float up=max(.05,dir.y);
    vec2 surface=eye.xz+dir.xz*(max(10.,200.-eye.y)/up);
    vec2 uv=surface*.004;
    vec4 one=texture2D(waterMap,uv);
    vec4 two=texture2D(waterMap,uv*3.73+.03*one.gb);
    vec4 three=texture2D(waterMap,uv*12.9+.04*two.gb);
    vec2 slope=(one.gb-.5)*.8+(two.gb-.5)*.4+(three.gb-.5)*.19;
    float through=smoothstep(.59,.78,up+slope.y*.55);
    float glint=pow(max(0.,dot(normalize(dir+vec3(slope.x,.0,slope.y)),lightDirection)),72.);
    float sparkle=pow(three.r,1.3)*two.r;
    float crinkle=clamp(.43+dot(slope,vec2(1.1,.88)),.05,1.);
    float fresnel=smoothstep(.51,.93,up+.44*slope.x-.34*slope.y);
    float sheen=smoothstep(.3,.65,crinkle+three.g*.32);
    vec3 window=sky*(.018+one.a*.04+crinkle*.2+fresnel*.29)*(.27+.73*sheen)+
        vec3(.86,1.,.99)*(glint*1.4+sparkle*.72)*fresnel;
    vec3 lid=sky*(.12+one.a*.18+two.r*.34+crinkle*.8)*vec3(.48,.88,1.);
    // Outside the transmission window the underside of the ocean reflects
    // light from the banks. Fine folds break up this otherwise broad gradient.
    float facet=.28*one.r+.45*two.r+.33*three.r;
    vec3 skirt=sky*(.17*crinkle+.35*facet+.55*facet*facet)*(.37+.91*a);
    return mix(window,lid,ice)*through*smoothstep(.1,.8,up)
      +skirt*smoothstep(.235,.68,up)*(1.-through*.82);
  }
  vec3 film(vec3 c){
    // Smooth shoulder keeps saturated beacons colored as the luminance rolls off.
    vec3 mapped=(c*(2.15*c+.115))/(c*(1.96*c+.61)+.205);
    return mix(mapped,c/(c+.8),.28);
  }
  void main(){
    vec2 uv=vUv;
    vec3 ray=rayAt(uv);
    float depth=depthAt(uv);
    float dist=length(ray)*depth;
    vec3 eye=basis[3].xyz;
    vec3 dir=mat3(basis)*normalize(ray);
    float angle=max(0.,dot(dir,lightDirection));
    vec3 point=eye+dir*min(dist,400.);
    vec3 m=medium(uv,depth);
    float up=smoothstep(-.55,.98,dir.y);
    float height=.67+.43*smoothstep(-30.,155.,eye.y);
    float sun=height*sunlight;
    float optical=density*max(0.,dist-7.)*(1.04-.17*dir.y);
    vec3 extinction=mix(vec3(1.1,1.,.99),vec3(1.71,1.045,.82),clarity);
    vec3 trans=exp(-extinction*optical);
    float bg=smoothstep(215.,300.,dist);
    vec3 raw=texture2D(sceneColor,uv).rgb;
    vec3 color=max(raw,vec3(0.));
    vec3 bloom=texture2D(bloomMap,uv).rgb;
    float caustic=texture2D(waterMap,lightPlane(point)*.017).r;
    vec2 patchPos=lightPlane(point)*.008;
    float envelope=texture2D(waterMap,patchPos).a;
    // Bias along the receiver normal, then filter the depth comparisons.
    // This avoids stripes on steep, nearly tangent faces of the reef.
    vec3 dx=dFdx(point),dy=dFdy(point);
    vec3 N=cross(dx,dy);
    N*=inversesqrt(1e-12+dot(N,N));
    vec3 receiver=point+N*sign(dot(N,lightDirection))*.38;
    float vis=.2*(visibility(receiver)+visibility(receiver+vec3(.29,0,.13))+
      visibility(receiver-vec3(.29,0,.13))+visibility(receiver+vec3(.13,0,-.29))+
      visibility(receiver-vec3(.13,0,-.29)));
    float lit=vis*(.61+.72*envelope);
    float shadows=mix(1.,.29+.71*lit,sunlight);
    float pattern=1.+(caustic-.20)*sun*lit*1.23;
    float emissive=smoothstep(.28,1.02,maxCh(color));
    color*=mix(max(.13,shadows*pattern*m.z),1.,emissive);
    color+=bloom*.36;
    // Bioluminescent organs and signal lamps are visible beyond the reach of daylight.
    trans=mix(trans,exp(-vec3(.64*optical)),emissive*.75);
    color*=trans*(1.-bg);
    vec3 haze=sea*(.045+.63*up)*height;
    float hazeDist=1.-exp(-optical*.81);
    float halo=pow(angle,5.);
    haze+=sky*sun*(up*up*.237+.19*halo);
    color+=haze*hazeDist;
    vec2 toward=dir.xz-dir.y*lightDirection.xz/lightDirection.y;
    float address=atan(toward.y,toward.x)/6.283185;
    vec2 sheet=(lightPlane(eye)+lightPlane(dir)*.22*min(140.,dist))*.0013;
    // Long coherent streaks of focused light between moving lenses.
    vec2 lane=vec2(address+dot(sheet,vec2(.042,.018)),.16+sheet.y*.11);
    vec4 a=textureLod(waterMap,lane,1.3),b=textureLod(waterMap,lane*vec2(4.,.93),1.7);
    vec4 v=textureLod(waterMap,lane*vec2(15.,.79),1.6);
    float streak=smoothstep(.28,.82,.47*a.a+.38*b.a+.15*v.a+.105*b.r);
    float rays=(.16+streak*streak*(.9+.9*v.r)+.38*b.r);
    float veil=textureLod(waterMap,vec2(address*6.+.27,angle*.032+t*.001),1.88).a;
    rays*=.47+veil*1.23;
    color+=sky*m.r*sun*(.032+.44*up+.64*halo)*rays;
    color+=ripples(dir,angle,eye)*sun*bg;
    vec3 shaft=normalize(vec3(.06,.6,-1.));
    float focus=pow(max(.0,dot(dir,shaft)),9.);
    color+=sky*sun*focus*(.134*hazeDist+.43*m.r*(.31+rays))*(.38+.62*smoothstep(35.,96.,dist));
    color+=vec3(.81,.95,1.)*pow(angle,123.)*hazeDist*sun*(1.-ice)*.44;
    color+=vec3(1.,.698,.254)*m.g*.82;
    color+=portalLight(dir,eye,dist);
    if(thrust>=0.){
      float eddy=plume(port,eye,dir,dist)+plume(starboard,eye,dir,dist);
      color+=vec3(.014,.65,.88)*eddy*(.93+1.22*thrust);
    }
    if(pulse>0.){
      float front=abs(dist-pulse);
      color+=vec3(.054,.78,.89)*(.65*exp(-front*.98)+.095*exp(-front*.085))*(1.-smoothstep(125.,240.,dist));
    }
    vec2 p=uv*2.-1.;
    color*=exposure*(1.-.21*dot(p,p));
    color=film(max(vec3(0.),color));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(t)*32.)-.5)*.013;
  }
`
