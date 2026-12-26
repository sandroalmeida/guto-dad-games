import * as T from 'three'
import { random } from '../ocean.js'
import { fanMap } from './fan.js'

// A tileable packed map for the skin of the colony. The channels are
// multi-scale pigmentation, cell walls, pores and fine surface grain.
function makeSkin(n) {
  const rand = random(9590)
  const pixels = new Uint8Array(n * n * 4)
  const field = new Float32Array(n * n)
  for (let f = 4; f <= n; f *= 2) {
    const grid = Float32Array.from({ length: f * f }, rand)
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) * f) / n,
        y = (Math.floor(i / n) * f) / n
      const a = Math.floor(x),
        b = Math.floor(y),
        c = (a + 1) % f,
        d = (b + 1) % f
      let u = x % 1,
        v = y % 1
      u = u * u * (3 - 2 * u)
      v = v * v * (3 - 2 * v)
      field[i] +=
        (0.69 / Math.sqrt(f)) *
        ((1 - v) * ((1 - u) * grid[a + b * f] + u * grid[c + b * f]) +
          v * ((1 - u) * grid[a + d * f] + u * grid[c + d * f]))
    }
  }
  const count = 14
  const centers = Float32Array.from({ length: count * count * 2 }, rand)
  for (let i = 0; i < n * n; i++) {
    const u = ((i % n) * count) / n,
      v = (Math.floor(i / n) * count) / n
    let first = 4,
      second = 4
    for (let a = Math.floor(u) - 1; a <= Math.floor(u) + 1; a++) {
      for (let b = Math.floor(v) - 1; b <= Math.floor(v) + 1; b++) {
        const k = 2 * (((a + count) % count) + count * ((b + count) % count))
        const dist = (a + 0.1 + 0.8 * centers[k] - u) ** 2 + (b + 0.1 + 0.8 * centers[k + 1] - v) ** 2
        if (dist < first) {
          second = first
          first = dist
        } else if (dist < second) second = dist
      }
    }
    pixels[i * 4] = Math.min(255, field[i] * 255)
    pixels[i * 4 + 1] = 255 * Math.exp(-13 * (Math.sqrt(second) - Math.sqrt(first)))
    pixels[i * 4 + 2] = 255 * Math.exp(-16 * first)
    pixels[i * 4 + 3] = 255 * rand()
  }
  return pixels
}

const skinData = makeSkin(256)

const shared = `
varying vec3 stem;
varying vec2 skinUV;
varying vec4 structure;
varying vec3 weights;
`
const grow = `
#include <begin_vertex>
vec3 root = instanceMatrix[3].xyz;
float phase = dot(root.xz, vec2(1.067, 1.824));
float warm = sin(phase);
float blue = cos(phase*1.271);
float current = dot(root.xz, vec2(.072,.08)) + tideTime*.85;
float h = position.y;
vec2 drift = vec2(sin(current-h*2.57), cos(current*.83-h*2.94));
drift += vec2(.3,.31) * sin(current*1.72 + 9.*position.x + 6.*position.z);
float flutter = sin(5.6*h + position.x*7. + phase + tideTime*.73);
transformed.xz += drift*tissue.y + h*vec2(.085*warm,.084*blue);
transformed.xz += .037*h*vec2(sin(phase+5.*h),cos(phase*.68+5.*h));
transformed.y += .023*flutter * tissue.y;
#ifdef USE_MAP
  // The sheet and woody skeleton sample exactly the same current field.
  float x=position.x;
  transformed.z += h*(.11*sin(6.*x+2.*h+phase) + .058*flutter);
  transformed.x += h*(.042*cos(7.*x-3.*h+phase) + .017*sin(16.*x+phase));
  transformed.y += h*(.067*sin(4.*x+phase) + .028*sin(14.*x-4.*h));
  float clade = smoothstep(-1.,1.,warm);
  float redPigment = smoothstep(.015,.2,vColor.r-2.24*vColor.g);
  vec3 blush = mix(vec3(.77,.52,2.94),vec3(1.16,2.76,.47),clade);
  vColor.rgb *= mix(vec3(.87,.9,1.),blush,redPigment);
#else
  vColor.rgb *= vec3(.95+.32*warm, .9+.17*sin(phase*1.3), .9+.28*blue);
  vColor.rgb += vColor.gbr*max(0.,.12*blue);
#endif
vColor.rgb *= .27+.73*smoothstep(-.065,.31,h);
stem=position;
skinUV=uv;
structure=tissue;
structure.x*=.93+.17*sin(tideTime*1.33 + phase + h*6.2);
weights=pow(abs(normal),vec3(3.));
weights/=max(.001,weights.x+weights.y+weights.z);
`

const albedo = `
  float heat=structure.x;
  float thin=structure.w;
  vec3 stain=stem*vec3(1.7,1.1,1.38);
  vec2 coord=stain.xy+vec2(.44,.65)*stain.z;
  vec4 skin=texture2D(cuticle,stain.xy)*weights.z + texture2D(cuticle,stain.yz)*weights.x +
    texture2D(cuticle,stain.xz)*weights.y;
  vec4 scales=texture2D(cuticle,coord*4.8+.14*skin.r);
  vec4 grain=texture2D(cuticle,coord*23.);
  float relief=0.;
  float points=0.;
  #ifdef USE_MAP
    if(structure.z<0.) {
      vec4 sampleMap=texture2D(map,skinUV);
      vec3 living=sampleMap.rgb/max(.001,sampleMap.a);
      float maturity=living.g;
      diffuseColor.a*=min(1.,sampleMap.a*1.27);
      diffuseColor.rgb*=.17+living.r*(.51+.57*maturity);
      diffuseColor.rgb+=vec3(.085,.043,.012)*maturity*maturity;
      diffuseColor.rgb+=vec3(.42,.23,.035)*living.b*living.b;
      points=living.b*1.18;
      heat*=.33+1.17*maturity;
      relief=.4*living.r;
    }
    else {
      points=skin.b*.42+scales.b*.44;
      relief=.52*skin.r-.2*scales.b;
    }
  #else
    float ribs=abs(structure.z);
    float cycles=skinUV.x*ribs;
    float warp=.32*skin.r+.13*scales.r;
    float rib=cos(6.283185*(cycles+warp));
    float detail=1.-smoothstep(.09,.41,fwidth(cycles));
    rib*=detail;
    float cell=skin.g*.71+scales.g*.29;
    relief=.38*skin.r + .078*rib - .15*cell;
    float pore=smoothstep(.2,.7,skin.b)*(.45+.72*scales.r);
    if(structure.z<0.) {
      // Longitudinal veins and oblique secondary ribs bend with every leaf.
      float midrib=abs(skinUV.x*2.-1.);
      float arteries=skinUV.y*31.-midrib*3.5+skin.r*.46;
      float line=pow(max(0.,cos(arteries*6.283185)),9.)*(1.-smoothstep(.2,.54,fwidth(arteries)));
      float veins=.48*line+.87*(1.-smoothstep(.02,.065,midrib));
      diffuseColor.rgb*=.77+.42*skin.r+.37*veins;
      relief+=.073*veins;
      points=.19*veins+.12*pore;
    }
    else if(ribs>90.) {
      // Mineral inclusions and faint fractures in the glass needles.
      float planes=skinUV.y*65.+skin.r*20.+scales.r*3.4;
      float quartz=pow(max(0.,sin(planes)),13.)*(1.-smoothstep(.6,2.,fwidth(planes)));
      float veins=.5*scales.g+.36*grain.b;
      float crest=pow(abs(2.*fract(skinUV.x*6.)-1.),9.);
      diffuseColor.rgb*=.65+.32*quartz+.59*skin.r+.35*crest;
      relief=.09*skin.r+.036*grain.r;
      points=.27*veins+.33*crest+.26*quartz;
    }
    else {
      // Fleshy tentacles, gills and sponges differ in pore density.
      float sponge=1.-smoothstep(.01,.5,abs(ribs-17.));
      float pores=.11+.89*sponge;
      diffuseColor.rgb*=.92+.16*rib-.17*cell-.38*pore*pores;
      relief-=.24*pore*pores;
      float dots=smoothstep(.78,.96,scales.b);
      float edge=max(0.,1.-abs(skin.b-.28)*6.);
      points=(.55*dots+.09*cell+.55*edge*pores)*thin;
      if(ribs>30.) {
        // The mantle grows luminous radial canals between the raised ribs.
        float canals=pow(max(0.,rib),4.)*max(0.,sin(skinUV.y*6.));
        points+=.66*canals+.84*smoothstep(.55,.91,skin.b);
      }
    }
  #endif
  diffuseColor.rgb *= .52+.64*skin.r+.23*scales.r+.11*grain.a;
  relief+=.064*grain.r+.014*grain.a;
`

const shading = `
  // Surface-gradient bump mapping keeps vein and pore relief attached even
  // where a branch has no useful UV tangent at its tip.
  vec3 vx=dFdx(-vViewPosition), vy=dFdy(-vViewPosition);
  vec3 nx=cross(vy,normal), ny=cross(normal,vx);
  float det=dot(vx,nx);
  vec3 gradient=dFdx(relief)*nx+dFdy(relief)*ny;
  float strength=(.026+.052*thin)*smoothstep(0.,.012,abs(det)*400.);
  normal=normalize(normal-clamp(strength/(abs(det)+1.e-8)*sign(det),-1.e5,1.e5)*gradient);
  float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.7);
  vec3 tissueColor=diffuseColor.rgb;
  // Internal scatter under the cuticle and a cool reflection toward grazing angles.
  vec3 inner=mix(tissueColor,sqrt(max(tissueColor,0.)),.2);
  totalEmissiveRadiance += inner*(heat+rim*(.16+.39*thin));
  totalEmissiveRadiance += vec3(.023,.075,.096)*rim*thin;
  totalEmissiveRadiance += points*(.23+heat)*sqrt(max(tissueColor,0.));
`

export function tissueMaterial(time, membrane = false) {
  const material = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 34,
    specular: membrane ? 0x513531 : 0x485960,
    map: membrane ? fanMap() : null,
    transparent: membrane,
    alphaTest: membrane ? 0.14 : 0,
    depthWrite: true,
    forceSinglePass: true,
  })
  const skin = new T.DataTexture(skinData, 256, 256)
  skin.wrapS = skin.wrapT = T.RepeatWrapping
  skin.generateMipmaps = true
  skin.magFilter = T.LinearFilter
  skin.minFilter = T.LinearMipmapLinearFilter
  skin.needsUpdate = true
  material.cuticle = skin
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tideTime = time
    shader.uniforms.cuticle = { value: skin }
    shader.vertexShader =
      shared +
      'uniform float tideTime; attribute vec4 tissue;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', grow)
    shader.fragmentShader =
      shared +
      'uniform sampler2D cuticle;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + albedo)
        .replace('#include <normal_fragment_maps>', shading)
  }
  return material
}
