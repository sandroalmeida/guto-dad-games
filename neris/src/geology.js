import * as T from 'three'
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
  const mat = new T.MeshLambertMaterial({ color: stage.stone })
  mat.userData.strata = grit(stage.seed)
  const time = { value: 0 }
  mat.userData.clock = time
  mat.onBeforeCompile = (s) => {
    s.uniforms.strata = { value: mat.userData.strata }
    s.uniforms.tide = time
    s.vertexShader =
      'varying vec3 bedPos, bedNormal;\n' +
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
      'varying vec3 bedPos, bedNormal; uniform sampler2D strata; uniform float tide;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 coord=bedPos.xz+bedPos.y*vec2(.41,.73);
      float grit=texture2D(strata,coord*.064).r;
      float layer=texture2D(strata,coord*.013).r;
      float silt=smoothstep(.58,.99,bedNormal.y+layer*.49-.23);
      float bands=.87+.13*sin(bedPos.y*3.3+layer*13.+sin(bedPos.z*.49));
      float ripple=sin(coord.x*2.9+sin(coord.y*1.9)+layer*11.);
      vec2 caustic=bedPos.xz*.022;
      float wave=texture2D(strata,caustic+tide*.004).r+texture2D(strata,caustic*.83-tide*.003).r;
      float pattern=1.-smoothstep(.002,.05,abs(wave-.93));
      diffuseColor.rgb*=mix(.34*bands,.88+.11*ripple,silt)*(.24+layer*1.45+grit*1.8);
      diffuseColor.rgb+=silt*layer*layer*vec3(.08,.094,.09);
      diffuseColor.rgb*=.74+pattern*max(.0,bedNormal.y)*.53;`,
      )
  }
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
  const rock = new T.IcosahedronGeometry(1, 2),
    p = rock.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const s = 1 + 0.13 * Math.sin(5 * x + 3 * z) * Math.sin(y * 6 + z * 3) + 0.08 * Math.cos(5 * y + z)
    p.setXYZ(i, x * s, Math.sign(y) * Math.pow(Math.abs(y), 0.73), z * s)
  }
  rock.computeVertexNormals()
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
  function draw(list, geo, mat) {
    const mesh = new T.InstancedMesh(geo, mat, list.length)
    list.forEach((m, i) => mesh.setMatrixAt(i, m))
    object.add(mesh)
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
  draw(stones, rock, material)
  if (columns.length) {
    draw(
      columns,
      new T.CylinderGeometry(0.64, 1, 1, 6),
      crystal
        ? new T.MeshPhongMaterial({
            color: stage.sky,
            emissive: stage.sky,
            emissiveIntensity: 0.12,
            flatShading: true,
          })
        : material,
    )
    draw(
      seams,
      new T.CylinderGeometry(1, 1, 1, 6),
      new T.MeshBasicMaterial({ color: lava ? 0xff5b14 : 0xbbfaff }),
    )
  }
  return { object, obstacles, update: (t) => (material.userData.clock.value = t) }
}
