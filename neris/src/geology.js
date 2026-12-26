import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { surfaceMap } from './render/materials.js'
import { random, RADIUS } from './ocean.js'

// A repeating multi-octave height field for the rock and sand shaders.
function grit(seed) {
  const rand = random(seed),
    n = 256,
    pixels = new Uint8Array(n * n)
  for (let f = 4; f <= 256; f *= 2) {
    const layer = Float32Array.from({ length: f * f }, () => rand())
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) * f) / n,
        y = ((i >> 8) * f) / n,
        u = x % 1,
        v = y % 1
      const a = Math.floor(x),
        b = Math.floor(y),
        c = (a + 1) % f,
        d = (b + 1) % f
      const value =
        (1 - v) * ((1 - u) * layer[a + b * f] + u * layer[c + b * f]) +
        v * ((1 - u) * layer[a + d * f] + u * layer[c + d * f])
      pixels[i] += value * 34
    }
  }
  const texture = new T.DataTexture(pixels, n, n, T.RedFormat)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.generateMipmaps = true
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

function stoneMaterial(stage) {
  const mat = new T.MeshPhongMaterial({ color: 0xffffff, shininess: 13, specular: 0x152027 })
  mat.userData.strata = grit(stage.seed)
  const texture = (name) => ({ value: surfaceMap(name) })
  const relief = (name) => ({ value: surfaceMap(name, true) })
  const uniforms = {
    strata: { value: mat.userData.strata },
    mineral: { value: new T.Color(stage.stone) },
    rock: texture('rock_face_03'),
    rockN: relief('rock_face_03'),
    gravel: texture('coast_sand_rocks_02'),
    gravelN: relief('coast_sand_rocks_02'),
    sand: texture('sand_01'),
    sandN: relief('sand_01'),
  }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    const varying = 'varying vec3 bedPos,bedNormal;\n'
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        bedPos=(modelMatrix*wp).xyz;
        bedNormal=inverseTransformDirection(transformedNormal,viewMatrix);`,
      )
    s.fragmentShader =
      varying +
      `
      uniform vec3 mineral;
      uniform sampler2D rock,rockN,sand,sandN,gravel,gravelN,strata;
      // Accumulate the three surface gradients in the same coordinate system.
      // No UV seams between slabs, even on the underside of an arch.
      vec3 triplanar(vec3 p,vec3 w,out vec3 grad){
        vec3 c=texture2D(rock,p.zy).rgb*w.x+texture2D(rock,p.xz).rgb*w.y+texture2D(rock,p.xy).rgb*w.z;
        vec2 x=texture2D(rockN,p.zy).xy-.5;
        vec2 y=texture2D(rockN,p.xz).xy-.5;
        vec2 z=texture2D(rockN,p.xy).xy-.5;
        grad=vec3(0.,x.yx)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z,0.)*w.z;
        return c;
      }
      ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 n=normalize(bedNormal);
        vec3 w=n*n;
        w*=w; w/=max(.001,w.x+w.y+w.z);
        vec2 uv=bedPos.xz+bedPos.y*vec2(.26,-.35);
        float drift=texture2D(strata,uv*.008).r;
        float bank=texture2D(strata,uv*.027).r;
        float grain=texture2D(strata,uv*.087).r;
        float layer=bedPos.y*.53+bedPos.x*.043+bedPos.z*.027+drift*2.;
        float bands=smoothstep(.32,.56,texture2D(strata,vec2(drift*.32,layer*.05)).r);
        float grit=smoothstep(.27,.61,bank-.15+.17*grain+.2*drift);
        vec3 g;
        vec3 basalt=triplanar(bedPos*vec3(.075,.142,.075)+drift*.079,w,g);
        vec2 stones=uv*.182;
        vec3 debris=texture2D(gravel,stones).rgb;
        vec3 rubble=vec3((texture2D(gravelN,stones).xy-.5),0.).xzy;
        // Windward faces are washed clean. Coarser sediment collects in hollows.
        float silt=smoothstep(.71,.978,n.y+(drift-.49)*.46+(grain-.43)*.24);
        float fine=smoothstep(.55,.83,1.-grit*.75+(drift-.5)*.67);
        vec2 beach=mat2(.8,.6,-.6,.8)*bedPos.xz*.28;
        vec3 dust=texture2D(sand,beach).rgb;
        float phase=bedPos.x*9.+bedPos.z*2.6+sin(bedPos.z*1.3)*.8+bank*19.+drift*16.;
        float slope=(cos(phase)*.092+cos(phase*2.)*.043)*(1.-smoothstep(.4,2.7,fwidth(phase)));
        vec2 dune=(texture2D(sandN,beach).xy-.5)*.73+slope*vec2(.87,-.28);
        vec3 grad=mix(g*3.35+rubble*.38,mix(rubble*2.15,vec3(dune.x,0.,dune.y)*1.63,fine),silt);
        grad-=n*dot(n,grad);
        vec3 tint=sqrt(mineral)*1.28;
        vec3 bedrock=basalt*vec3(.56,.87,1.16)*(.23+tint*1.6)*(.58+bands*.51)
          *(.5+grit*.64)*(.38+debris.g*6.8+grain*.61);
        vec3 detritus=debris*(vec3(.55,.66,.75)+tint*1.87);
        vec3 sediment=dust*(vec3(.49,.62,.75)+tint*.72)*(.85+bank*.51);
        diffuseColor.rgb=mix(bedrock,mix(detritus,sediment,fine),silt)*(.64+drift*.81);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        normal=normalize(mat3(viewMatrix)*(n+grad));`,
        )
  }
  return mat
}

// Stratification cuts through a mass of jointed rock. Build a closed slab
// with shared vertices, then split only the sharpest changes of slope.
function slab(seed, detail) {
  const field = new ImprovedNoise()
  const rock = mergeVertices(
    new T.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'),
  )
  const p = rock.attributes.position
  const sharp = (v) => Math.sign(v) * Math.abs(v) ** 0.74
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const noise = (scale, v = scale) => field.noise(seed + x * scale, 7.64 + y * v, 17.83 + z * scale)
    const joint = noise(2.4, 1.2)
    const flake = noise(5.3, 13.8)
    const seam = 1 - Math.abs(noise(0.66, 6.4))
    const edge =
      0.88 + 0.24 * joint + 0.093 * flake + 0.082 * seam - 0.18 * seam ** 8 + 0.14 * noise(1.7, 3.2)
    const ledge = sharp(y) * 0.964 + joint * 0.12 + flake * 0.043
    p.setXYZ(i, sharp(x) * edge + 0.055 * y, ledge, sharp(z) * edge - 0.058 * y)
  }
  return toCreasedNormals(rock, Math.PI * 0.26)
}

function spire(ice) {
  // Profile is swept from the foot up the outside and back down the throat.
  const profile = ice
    ? [
        [1, -0.56],
        [0.85, -0.27],
        [0.67, 0.31],
        [0.62, 0.38],
        [0.017, 0.53],
      ]
    : [
        [1, -0.6],
        [0.95, -0.38],
        [0.68, -0.12],
        [0.61, 0.18],
        [0.53, 0.26],
        [0.6, 0.31],
        [0.41, 0.42],
        [0.47, 0.49],
        [0.24, 0.51],
        [0.19, 0.45],
        [0.14, 0.36],
        [0, 0.34],
      ]
  const geo = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    ice ? 7 : 18,
  )
  const p = geo.attributes.position
  const colors = [],
    noise = new ImprovedNoise()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const sc = ice ? 1 : 1 + noise.noise(x * 3.7, y * 6.8, z * 3.7) * 0.42
    const dy = noise.noise(x * 1.3, 1.2, z * 1.3) * 0.047
    p.setXYZ(i, x * sc + y * 0.22, y + dy, z * sc)
    const v = ice ? 0.29 + (y + 0.5) * 0.65 : Math.hypot(x, z) < 0.28 ? 2.5 : 0.04
    colors.push(v, ice ? v : 0.115 * v, ice ? v : 0.003 * v)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return ice ? geo.toNonIndexed() : geo
}

function mineralMaterial(stage, ice) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    flatShading: ice,
    color: ice ? stage.sky : 0x544346,
    specular: ice ? 0xddfaff : 0x292320,
    shininess: ice ? 60 : 12,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.stone = { value: surfaceMap('rock_face_03') }
    s.vertexShader =
      'varying vec3 vStone;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone=position;')
    s.fragmentShader =
      'uniform sampler2D stone; varying vec3 vStone;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      vec2 q=vec2(vStone.x*.51+vStone.z*.59,vStone.y*2.4);
      vec3 strata=texture2D(stone,q).rgb;
      vec3 flecks=texture2D(stone,q*2.8+strata.xy*.11).rgb;
      float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      float crack=smoothstep(.19,.31,strata.r+flecks.r*.41);
      ${
        ice
          ? `
        diffuseColor.rgb*=.17+strata.r*2.32;
        totalEmissiveRadiance+=diffuse*pow(vColor.r,4.)*(.15+.5*crack+.68*rim)+vec3(.36,.7,.8)*rim;
      `
          : `
        diffuseColor.rgb=vec3(.3,.36,.41)*strata;
        totalEmissiveRadiance+=vColor*(.64+flecks.r*5.)+vec3(1.,.092,.002)*crack*pow(flecks.r*2.,3.);
      `
      }`,
      )
  }
  mat.customProgramCacheKey = () => (ice ? 'mineral' : 'chimney')
  return mat
}

export function geology(stage, bed, gates) {
  const { height, nearSite, margin } = bed
  const object = new T.Group(),
    material = stoneMaterial(stage),
    rand = random(stage.seed + 77)
  const grid = new T.PlaneGeometry(1440, 1440, 360, 360).rotateX(-Math.PI / 2)
  const pos = grid.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  grid.computeVertexNormals()
  object.add(new T.Mesh(grid, material))
  const obstacles = [],
    tmp = new T.Object3D()
  const stones = [],
    columns = [],
    seams = []
  function add(list, x, y, z, r, h, depth, tilt = 0, yaw = 0) {
    tmp.position.set(x, y, z)
    tmp.scale.set(r, h, depth)
    tmp.rotation.set(0, yaw, tilt, 'YXZ')
    tmp.updateMatrix()
    list.push(tmp.matrix.clone())
  }
  function reef(x, z, r, h) {
    if (
      nearSite(x, z, 60 + r) ||
      margin(x, z) < r + (Math.hypot(x - gates[2].x, z - gates[2].z) < 165 ? 31 : 13)
    )
      return
    const y = height(x, z) - h * 0.22
    add(stones, x, y, z, r, h, r, 0, rand() * 6)
    obstacles.push({ x, y, z, r, h })
    for (let j = 0; j < 3; j++) {
      const angle = rand() * 6.28,
        scale = 0.38 + rand() * 0.45
      const a = x + r * 0.75 * Math.cos(angle),
        b = z + r * 0.75 * Math.sin(angle)
      add(stones, a, y, b, r * 0.56, h * scale, r * 0.56, 0, angle)
      if (r > 4) obstacles.push({ x: a, y, z: b, r: r * 0.55, h: h * scale })
    }
  }
  const id = stage.index
  const crystal = id === 2 || id === 6 || id === 9
  const lava = id === 4 || id === 7
  for (let i = 0; i < 230; i++) {
    const a = rand() * Math.PI * 2,
      d = Math.sqrt(rand()) * RADIUS
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d
    if (Math.abs(x) < 60 && z > 290 && z < 470) continue
    const r = 5 + rand() ** 2 * 29
    reef(x, z, r, r * (0.5 + rand() * (id === 8 ? 5 : 2.7)))
    if ((crystal || lava) && !nearSite(x, z, 88) && margin(x, z) > 45) {
      for (let j = 0; j < 4; j++) {
        const a = x + rand() * 29 - 14,
          b = z + rand() * 29 - 14
        const h = rand() * 28 + 6,
          y = height(a, b) + h * 0.24,
          w = 1.8 + rand() * 4
        const tilt = crystal ? (rand() - 0.5) * 0.68 : 0
        add(columns, a, y, b, w, h, w, tilt)
        add(
          seams,
          a - Math.sin(tilt) * h * 0.487,
          y + Math.cos(tilt) * h * 0.487,
          b,
          w * 0.71,
          h * 0.038,
          w * 0.71,
          tilt,
        )
        obstacles.push({ x: a, y, z: b, r: w * 0.86, h: h * 0.53 })
      }
    }
  }
  for (const s of [-1, 1]) {
    reef(42 * s, 384, 20, 51)
    reef(63 * s, 344, 22, 87)
    reef(33 * s, 319, 12, 36)
    reef(22 * s, 402, 8, 22)
  }
  for (let i = 0; i < 1250; i++) {
    const x = rand() * 1280 - 640,
      z = rand() * 1280 - 640,
      r = 0.6 + rand() * 2
    if (nearSite(x, z, 56)) continue
    add(stones, x, height(x, z), z, r, r * (0.28 + rand()), r * 0.74, rand() * 0.25, rand() * 6)
  }
  // Swimmable arches are built from overlapping eroded boulders.
  function arch(x, y, z, yaw, r) {
    for (let j = -10; j <= 10; j++) {
      const t = (j * Math.PI) / 20
      const a = x + Math.sin(t) * r * Math.cos(yaw),
        b = z - Math.sin(t) * r * Math.sin(yaw)
      const h = y + Math.cos(t) * r,
        w = r * (0.22 + rand() * 0.12)
      add(stones, a, h, b, w, w * 1.33, w * 1.52, t, yaw)
      obstacles.push({ x: a, y: h, z: b, r: w, h: w })
      if (Math.abs(j) === 10) {
        add(stones, a, h - 26, b, w * 1.7, 34, w * 1.7)
        obstacles.push({ x: a, y: h - 27, z: b, r: w * 1.6, h: 35 })
      }
    }
  }
  const g = gates[2]
  arch(g.x, g.y - 4, g.z, g.yaw, 39)
  arch(-320, height(-320, 305) + 14, 305, 0.6, 34)
  arch(295, height(295, -211) + 18, -211, -0.3, 41)
  const sets = [[], [], [], [], []],
    shingle = []
  const scatter = random(stage.seed + 114)
  for (const matrix of stones) {
    const e = matrix.elements,
      r = Math.hypot(e[0], e[1], e[2])
    const k = r > 4 ? Math.floor(scatter() * 3) : 3 + Math.floor(scatter() * 2)
    sets[k].push(matrix)
    if (r > 4 && scatter() < 0.7) continue
    const phi = scatter() * 6.28
    for (let i = 0; i < 10; i++) {
      const d = r * (1.2 + scatter() * 1.6),
        angle = phi + (scatter() - 0.5) * 2.4
      const x = e[12] + Math.cos(angle) * d,
        z = e[14] + Math.sin(angle) * d
      const w = 0.06 + scatter() ** 3 * 0.63
      add(
        shingle,
        x,
        height(x, z),
        z,
        w,
        w * (0.42 + scatter() * 0.4),
        w * 0.77,
        scatter() - 0.5,
        scatter() * 6,
      )
    }
  }
  // Keep one draw per shape. The full placement list is available at creation
  // for rooting colonies. Stream only the local neighbourhood to the GPU.
  const batches = []
  function draw(list, geo, mat, far, noGrowth = false) {
    const mesh = new T.InstancedMesh(geo, mat, list.length)
    list.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.userData.skipGrowth = noGrowth
    mesh.userData.skipShadow = far < 180
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    object.add(mesh)
    batches.push({ mesh, list, far })
  }
  sets.forEach((list, i) =>
    draw(list, slab(stage.index + i * 21.61, i < 3 ? 10 : 3), material, i < 3 ? 356 : 198),
  )
  draw(shingle, slab(45, 1), material, 80, true)
  let heat
  if (columns.length) {
    draw(columns, spire(crystal), mineralMaterial(stage, crystal), 340, true)
    if (lava) {
      heat = plumes(seams)
      object.add(heat)
    }
  }
  const previous = new T.Vector3(Infinity, 0, 0)
  function update(t, camera) {
    if (heat) heat.material.uniforms.time.value = t
    if (previous.distanceToSquared(camera.position) < 8 * 8) return
    previous.copy(camera.position)
    for (const { mesh, list, far } of batches) {
      let count = 0
      for (const m of list) {
        const e = m.elements
        if ((e[12] - previous.x) ** 2 + (e[14] - previous.z) ** 2 < far * far) mesh.setMatrixAt(count++, m)
      }
      mesh.count = count
      mesh.instanceMatrix.clearUpdateRanges()
      if (count) mesh.instanceMatrix.addUpdateRange(0, count * 16)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { object, obstacles, update }
}

function plumes(mouths) {
  const points = []
  for (const m of mouths) {
    const p = new T.Vector3(0.14, 0, 0).applyMatrix4(m)
    for (let i = 0; i < 21; i++) points.push(p.x, p.y, p.z)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;varying float a;
      void main(){
        float seed=float(gl_VertexID)*17.319;
        a=fract(time*.13+sin(seed)*873.);
        vec3 p=position+vec3(sin(seed+time*.51),0.,cos(seed+time*.42))*(.26+a*1.6);
        p.y+=a*15.;p.x+=a*a*5.;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((810.+3000.*a)/-eye.z,1.,112.);
        if(-eye.z>162.)gl_Position=vec4(2.);
      }`,
    fragmentShader: `
      varying float a;
      void main(){
        float q=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(vec3(1.8,.15,.004),vec3(.013,.006,.005),smoothstep(0.,.19,a)),q*(1.-a)*.37);
      }`,
  })
  const jet = new T.Points(g, mat)
  jet.frustumCulled = false
  return jet
}
