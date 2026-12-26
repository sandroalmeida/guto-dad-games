import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Color, Vector4 } from 'three'

// Four seamless material channels shared by every site. Generate once, then
// sample in local metres, so small organisms and the largest wreck agree on scale.
let atlas
function surfaceAtlas() {
  if (atlas) return atlas
  const n = 256
  let seed = 0x83984b
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grid = Float32Array.from({ length: n * n }, rand)
  const bytes = new Uint8Array(n * n * 4)
  const sample = (x, y, k) => grid[(x & (k - 1)) + ((y & (k - 1)) << 8)]
  const lerp = (a, b, t) => a + t * (b - a)
  function noise(x, y, k) {
    const u = (x * k) / n,
      v = (y * k) / n,
      i = Math.floor(u),
      j = Math.floor(v)
    const t = u - i,
      s = v - j
    const f = t * t * (3 - 2 * t)
    return lerp(
      lerp(sample(i, j, k), sample(i + 1, j, k), f),
      lerp(sample(i, j + 1, k), sample(i + 1, j + 1, k), f),
      s * s * (3 - 2 * s),
    )
  }
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = i >> 8
    const medium = noise(x, y, 32),
      fine = noise(x, y, 64)
    bytes[i * 4] =
      255 *
      (0.33 * noise(x, y, 4) +
        0.24 * noise(x, y, 8) +
        0.17 * noise(x, y, 16) +
        0.14 * medium +
        0.08 * fine +
        0.04 * grid[i])
    const u = x / 16 + 0.22 * medium + 0.056 * fine,
      v = y / 16 + 0.2 * fine
    let best = 10,
      next = 10
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const a = Math.floor(u) + dx,
          b = Math.floor(v) + dy
        const ax = a + 0.13 + 0.74 * sample(a, b, 16),
          by = b + 0.13 + 0.74 * sample(a + 5, b + 9, 16)
        const d = (u - ax) ** 2 + (v - by) ** 2
        if (d < best) {
          next = best
          best = d
        } else if (d < next) next = d
      }
    bytes[i * 4 + 1] = Math.min(255, 680 * (Math.sqrt(next) - Math.sqrt(best)))
    bytes[i * 4 + 2] = 255 * (0.39 * fine + 0.28 * noise(x, y, 128) + 0.33 * grid[i])
    bytes[i * 4 + 3] = Math.min(255, 315 * Math.sqrt(best))
  }
  atlas = new DataTexture(bytes, n, n)
  atlas.wrapS = atlas.wrapT = RepeatWrapping
  atlas.magFilter = LinearFilter
  atlas.minFilter = LinearMipmapLinearFilter
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  return atlas
}

const profileIDs = { hull: 0, temple: 1, bone: 2, skin: 3, mineral: 4, coral: 5 }
const header = /* glsl */ `
  varying vec3 sitePos, siteN;
  varying vec4 panel;
  uniform sampler2D wearMap;
  uniform int kind;
  uniform vec4 sources[4];
  uniform vec3 sourceHue[4];
  uniform float relicTime;
  uniform float lightLevel;
  vec4 projectWear(vec3 p, vec3 w){
    return texture2D(wearMap,p.yz)*w.x + texture2D(wearMap,p.zx)*w.y + texture2D(wearMap,p.xy)*w.z;
  }
  // Paint chips, carving and shell deposits perturb the lighting in view space.
  vec3 engravedNormal(vec3 n, vec3 position, float elevation){
    vec3 u=dFdx(position), v=dFdy(position);
    vec3 a=cross(v,n), b=cross(n,u);
    float det=dot(u,a);
    vec3 grad=a*dFdx(elevation)+b*dFdy(elevation);
    return normalize(max(1.e-7,abs(det))*n-sign(det)*grad);
  }
`
const finish = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 w=pow(abs(siteN),vec3(4.));
  w/=max(0.001,dot(w,vec3(1)));
  vec4 strata=projectWear(sitePos*.037,w);
  vec4 scale=projectWear(sitePos*.213+strata.rrr*.011,w);
  vec4 tooth=projectWear(sitePos*1.26,w);
  float rust=texture2D(wearMap,vec2(sitePos.x+sitePos.z,.129*sitePos.y)*.33).r;
  float age=.54*strata.r+.27*scale.r+.19*tooth.r;
  float flatness=inverseTransformDirection(normal,viewMatrix).y;
  float deposit=smoothstep(.48,.73,age+.084*flatness);
  float edge=min(min(panel.x,panel.y),min(panel.z,panel.w));
  float px=clamp(fwidth(edge),.003,.15);
  float gouge=1.-smoothstep(.03,.28,strata.g+.83*(scale.r-.55));
  float grit=scale.b-.5;
  float pore=1.-smoothstep(.07,.23,scale.a);
  float relief=.029*scale.r+.009*grit+.0025*tooth.b;
  float exposed=1.-smoothstep(.035,.165+px,edge+.23*(age-.5));
  vec3 albedo=diffuseColor.rgb;
  float rim=1.-saturate(dot(normal,normalize(vViewPosition)));
  if (kind==0) {
    // Inset cladding, degraded fasteners, exposed primer and runnels of oxide.
    vec2 cell=vec2(panel.x,panel.y)/vec2(2.68,3.76);
    vec2 grid=min(fract(cell),1.-fract(cell))*vec2(2.68,3.76);
    float widthAA=clamp(length(fwidth(cell)),.004,.15);
    float seam=(1.-smoothstep(.009,.027+widthAA,min(grid.x,grid.y)));
    float bolt=1.-smoothstep(.035,.064+widthAA,length(grid-.134));
    float paint=step(.02,edge)*step(1.,min(panel.x+panel.z,panel.y+panel.w))*step(edge,99.);
    seam*=paint;
    bolt*=paint;
    float scaleOff=smoothstep(.56,.68,age+.19*(rust-.46)+exposed*.099+.052*seam);
    float pitting=smoothstep(.5,.85,tooth.b)*scaleOff;
    vec3 oxide=mix(vec3(.042,.014,.011),vec3(.4,.102,.026),smoothstep(.29,.63,scale.r));
    albedo=mix(albedo,oxide,scaleOff*.9);
    albedo*=1.0-.65*seam-.47*bolt-.55*pitting;
    albedo+=exposed*vec3(.12,.132,.139)*(1.-scaleOff);
    relief-=.039*seam+.023*bolt+.041*exposed+.024*scaleOff+.015*pitting;
    roughnessFactor=.46+scaleOff*.38+grit*.28;
    metalnessFactor=.28*(1.-scaleOff);
  } else if (kind==1 || kind==4) {
    float fracture=gouge*smoothstep(.26,.57,age);
    float striation=sin(sitePos.y*6.3+strata.r*17.+scale.r*3.);
    float damage=exposed*smoothstep(.47,.83,scale.r+.4*grit);
    albedo*=1.04+.11*striation-.84*fracture-.39*damage;
    albedo+=exposed*(.2+grit)*vec3(.29,.28,.22);
    relief+=.12*strata.r+.016*striation-.088*fracture-.12*exposed-.11*damage;
    if(kind==4){
      roughnessFactor=.23+.26*tooth.r;
      totalEmissiveRadiance+=albedo*(.74*rim+.6*fracture)*lightLevel;
      deposit*=.16;
    }
  } else if(kind==2) {
    float pit=max(pore,1.-smoothstep(.03,.15,tooth.a))*smoothstep(.42,.64,scale.r);
    float crack=gouge*smoothstep(.44,.64,scale.r+.13*grit);
    float fossil=.45*crack+.84*pit;
    albedo*=1.-min(.84,fossil);
    albedo=mix(albedo,vec3(.095,.057,.024),smoothstep(.54,.74,age)*.71);
    relief+=.11*strata.r+.037*scale.r-.045*crack-.044*pit;
    roughnessFactor=.61+.22*age;
  } else {
    float membranes=1.-smoothstep(.04,.45,scale.g);
    float pores=smoothstep(.35,.57,age)*(1.-smoothstep(.08,.27,scale.a));
    float ridges=.5+.5*cos(sitePos.x*2.9+sitePos.z*.88+strata.r*17.+scale.r*3.);
    albedo*=.91+.28*ridges-.36*membranes-.69*pores;
    relief+=.065*ridges+.12*strata.r-.03*membranes-.02*pores;
    roughnessFactor=.33+.26*tooth.r;
    deposit*=.32;
    if(kind==5)totalEmissiveRadiance+=albedo*rim*.6*lightLevel;
  }
  vec3 film=mix(vec3(.009,.038,.025),vec3(.136,.205,.082),smoothstep(.31,.68,scale.r));
  albedo=mix(albedo,film,deposit*.76);
  albedo*=.56+.82*age+.29*grit+.19*(tooth.b-.5);
  diffuseColor.rgb=max(vec3(.002),albedo);
  normal=engravedNormal(normal,-vViewPosition,relief+.036*deposit);
  for(int k=0;k<4;k++) {
    vec3 a=sitePos-sources[k].xyz;
    float fade=max(.0,1.-dot(a,a)*sources[k].w);
    totalEmissiveRadiance+=sourceHue[k]*albedo*fade*fade*lightLevel*(.84+.16*sin(1.1*relicTime+float(k)));
  }
`

// Soft coral tissue flexes as a whole. A second displacement, weighted
// toward each individual blade tip, moves small tufts in the same current.
const current = /* glsl */ `
  uniform float relicTime;
  uniform int kind;
  vec3 advection(vec3 p){
    if(kind!=5)return vec3(0.);
    float tide=sin(relicTime*.36+p.z*.12+p.y*.064);
    float sway=smoothstep(4.,37.,p.y);
    return vec3(tide*.42,cos(tide+p.x*.13)*.29,.31*sin(p.y*.12-relicTime*.42))*sway;
  }
`

export function finishSurface(material, profile, clock, power, lamps) {
  const texture = surfaceAtlas()
  material.userData.strata = texture
  const sources = Array.from({ length: 4 }, (_, i) => {
    const lamp = lamps[i]
    return lamp ? new Vector4(...lamp.p, 1 / (lamp.r * lamp.r)) : new Vector4()
  })
  const hue = sources.map((_, i) => new Color(lamps[i]?.color || 0).multiplyScalar(lamps[i]?.intensity || 0))
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      kind: { value: profileIDs[profile] },
      wearMap: { value: texture },
      relicTime: clock,
      lightLevel: power,
      sources: { value: sources },
      sourceHue: { value: hue },
    })
    shader.vertexShader =
      current +
      'varying vec3 sitePos,siteN; attribute vec4 border; varying vec4 panel;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float freeEnd=max(0.,border.w-128.);
        transformed+=advection(position);
        transformed.x+=freeEnd*.17*sin(position.y+position.x*.56+relicTime*.84);
        transformed.z+=freeEnd*.09*cos(position.y*2.+relicTime*.61);
        sitePos=position;
        siteN=normal;
        panel=border;
      `,
      )
    shader.fragmentShader = header + shader.fragmentShader.replace('#include <normal_fragment_maps>', finish)
  }
}

export function finishLights(material, clock, profile) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.relicTime = clock
    shader.uniforms.kind = { value: profileIDs[profile] }
    shader.vertexShader =
      current +
      'varying vec3 sitePos,siteN,viewDir;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        transformed+=advection(position);
        #include <project_vertex>
        sitePos=position;
        viewDir=-mvPosition.xyz;
        siteN=normalMatrix*normal;
      `,
      )
    shader.fragmentShader =
      'varying vec3 sitePos,siteN,viewDir; uniform float relicTime;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float glancing=abs(dot(normalize(siteN),normalize(viewDir)));
        float phase=sitePos.z*.17+sitePos.y*.11-relicTime;
        float flow=.5+.5*cos(phase+1.32*sin(sitePos.x*.67-relicTime*.5));
        vec3 eddy=sitePos*.87+sin(sitePos.zxy*1.23+relicTime*.83)+cos(sitePos.yzx*1.77-relicTime*.38);
        float halo=.5+.5*cos(dot(sin(eddy),cos(eddy.zyx*1.24))+.89*relicTime);
        diffuseColor.rgb*=(.32+.9*glancing)*(.44+.82*pow(flow,3.)+.39*halo);
        diffuseColor.rgb+=.23*halo*glancing*diffuseColor.rbg;
      `,
      )
  }
}
