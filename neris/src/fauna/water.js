import * as THREE from 'three'

// Local Z runs tail to nose. Each stroke is continuous across the whole mesh.
// The slope of the travelling wave turns the normals as well as the skin.
const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec4 tint;
  attribute vec2 props;
  uniform float phase;
  uniform int swim;
  varying vec4 paint;
  varying float alpha;
  varying vec3 n, local, eye;

  void main(){
    vec3 p = position;
    vec3 N = normal;
    float beat = phase;
    float aft = max(0., .23 - p.z);
    float d = aft*aft;
    if(swim == 1 || swim == 2) {
      // Mantas and whales
      float a = beat + p.z*5. - abs(p.x)*5.;
      float b = beat*1.19 + p.z*7.;
      float power = swim == 1 ? .83 : .26;
      p.y += power*p.x*p.x*sin(a) + .135*d*sin(b);
      N.x -= N.y * power * (2.*p.x*sin(a)-5.*p.x*abs(p.x)*cos(a));
      N.z -= N.y * (power*p.x*p.x*5.*cos(a)+.135*(7.*d*cos(b)-2.*aft*sin(b)));
      p.x += d*.035*sin(b);
    } else if(swim == 3) {
      // Jelly bells contract just before their tentacles follow.
      float f = beat - p.y*5.;
      p.xz *= 1.+sin(f)*.145;
      p.y *= 1. - .06*sin(f);
      float h = max(0., -p.y);
      p.xz += h*h*vec2(.22*sin(f), .14*cos(f+position.x*6.));
      p.y += .021*sin(beat-.5);
    } else {
      // Oscillating trunk, longer lateral wave in the eels.
      bool snake = swim == 4;
      float w = .23;
      float k = snake ? 12.5 : 8.;
      float f = beat + p.z*k;
      float sway = snake ? .07+aft*.1 : w*d;
      p.x += sway * sin(f);
      N.z -= N.x * (k*sway*cos(f) - (snake ? .1 : 2.*w*aft)*sin(f));
      p.y += .025*d*cos(f*.9);
      if (swim == 6) {
        p.y *= 1. + .24*sin(beat)*smoothstep(.22,.43,position.z);
      } else if(swim == 7) {
        p.xy *= 1. + .13*sin(beat*1.35-p.z*11.)*smoothstep(-.1,.34,position.z);
      } else if (swim == 5) {
        p.xy *= 1. + .07*sin(f);
        p.z += dot(p.xy,p.xy)*.26*cos(beat + length(p.xy)*9.);
      }
    }
    float loose = props.y;
    float ripple = beat*1.6 + dot(position,vec3(11.,8.,15.));
    p.xy += loose*vec2(.04*sin(ripple),.03*cos(ripple*1.3));
    local = position;
    paint = tint;
    alpha = props.x;
    eye = cameraPosition - (modelMatrix * vec4(p,1.)).xyz;
    n = mat3(modelMatrix)*N;
    vec4 mvPosition = modelViewMatrix * vec4(p,1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  #include <common>
  #include <lights_pars_begin>
  #include <fog_pars_fragment>
  varying vec4 paint;
  varying float alpha;
  varying vec3 n, local, eye;
  uniform float phase;

  void main(){
    vec3 N = normalize(n), V=normalize(eye);
    if(dot(N,V) < 0.) N=-N;
    vec3 sun = vec3(.37,.88,.30);
    float lambert = max(0.,dot(N,sun));
    float shine = max(0.,dot(N,normalize(sun+V)));
    float rim = pow(max(0.,1.-dot(N,V)),2.75);
    float wave = sin(local.z*47.+local.x*31.+sin(local.y*47.-phase*.37))
               + cos(local.x*55.+local.y*77.+sin(local.z*33.+phase*.29));
    float speckle = sin(local.z*381.+cos(local.y*285.))*cos(local.y*237.+local.x*295.);
    float mottle = 1. + .065*wave + .05*speckle;
    float caustic = pow(max(0., wave*.5), 3.);
    float pulse = .9+.16*sin(phase*1.65+local.z*18.+local.y*8.);
    vec3 base = paint.rgb;
    vec3 light = vec3(.34,.40,.50)+vec3(.59,.74,.86)*lambert;
    vec3 col = base * (light*mottle + lambert*caustic*.31 + paint.a*pulse);
    col += vec3(.56,.87,1.) * (pow(shine,40.)*.19 + pow(shine,9.)*.045);
    col += rim * (.32*base + vec3(.026,.105,.138));
    // Allow the sub's searchlight to reveal pigment beneath the glowing markings.
    #if NUM_SPOT_LIGHTS > 0
      IncidentLight beam;
      getSpotLightInfo(spotLights[0], -mat3(viewMatrix)*eye, beam);
      float lit = max(0., dot(mat3(viewMatrix)*N, beam.direction));
      col += base * min(vec3(1.15), beam.color*.117) * lit;
    #endif
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function skin(sheer, swim) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    transparent: sheer,
    depthWrite: !sheer,
    fog: true,
    lights: true,
    uniforms: {
      ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, THREE.UniformsLib.lights]),
      phase: { value: 0 },
      swim: { value: swim },
    },
  })
  material.forceSinglePass = true
  return material
}
