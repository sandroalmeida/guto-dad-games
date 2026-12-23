import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three'

export const TAU = Math.PI * 2
export const sides = [-1, 1]
export const light = (hex, power = 1.8) => ({ hex, power })

const v = (p) => new Vector3(p[0], p[1], p[2])
const rot = (r) => new Quaternion().setFromEuler(new Euler(...r))
const axisX = new Vector3(1, 0, 0)
const axisY = new Vector3(0, 1, 0)
const xyz = (p) => p.toArray()

// Project a weathering pattern in local metres. It crosses plate seams and
// follows each wreck when it is moved to another basin, with no texture atlas.
function weathered(shader) {
  shader.vertexShader =
    'varying vec3 localSite;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localSite = position;')
  shader.fragmentShader =
    `
    varying vec3 localSite;
    float gritHash(vec2 uv) {
      vec3 p = fract(uv.xyx * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    float grit(vec2 uv) {
      vec2 cell = floor(uv), f = fract(uv);
      f = f*f*(3.-2.*f);
      return mix(mix(gritHash(cell), gritHash(cell+vec2(1,0)), f.x),
                 mix(gritHash(cell+vec2(0,1)), gritHash(cell+1.), f.x), f.y);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 uvSite = localSite.xy + localSite.z*vec2(.81,-.66);
    float age = grit(uvSite*.19)*.47 + grit(uvSite*.91)*.33 + grit(uvSite*5.7)*.20;
    float stain = smoothstep(.6,.82,age);
    float sediment = 1.-smoothstep(-6.,15.,localSite.y + (age-.5)*18.);
    diffuseColor.rgb *= .58 + age*.88 - stain*.52;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.037,.134,.113), .36*stain+.42*sediment);
  `,
    )
}

// Build two indexed meshes per site. All plates, pipes, ribs and glyphs share
// buffers, even if they have different pigments or belong to different decks.
function batch() {
  const positions = [],
    colors = [],
    indices = []
  function vertex(p, color, shade) {
    positions.push(p.x, p.y, p.z)
    colors.push(color.r * shade, color.g * shade, color.b * shade)
    return positions.length / 3 - 1
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d)
  }
  function finish(material) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return new Mesh(geometry, material)
  }
  return { vertex, quad, indices, finish }
}

export function foundry(seed) {
  const object = new Group()
  const obstacles = []
  const hull = batch(),
    beacon = batch()
  const palette = new Map()
  let offset = new Vector3()
  let rotation = new Quaternion()
  function rand(lo = 0, hi = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return MathUtils.lerp(lo, hi, seed / 4294967296)
  }
  // Local coordinates for a tilted wreck or a repeated architectural element.
  function pose(origin, angles, build) {
    const savedOrigin = offset,
      savedRotation = rotation
    offset = world(v(origin))
    rotation = rotation.clone().multiply(rot(angles))
    build()
    offset = savedOrigin
    rotation = savedRotation
  }
  function world(p) {
    return p.clone().applyQuaternion(rotation).add(offset)
  }
  function obstacle(x, y, z, r) {
    const p = world(new Vector3(x, y, z))
    obstacles.push({ x: p.x, y: p.y, z: p.z, r })
  }
  function surface(paint) {
    const hex = paint.hex ?? paint
    if (!palette.has(hex)) palette.set(hex, new Color(hex))
    const color = palette.get(hex)
    const buffer = paint.power ? beacon : hull
    function put(point, tone = 1) {
      const p = world(point)
      // Staining at the waterline and on surfaces in contact with silt.
      const shade = paint.power ?? tone * MathUtils.clamp(0.52 + p.y * 0.044, 0.34, 1)
      return buffer.vertex(p, color, shade)
    }
    return { put, ...buffer }
  }
  function face(paint, points, tone = 1) {
    const { indices, put } = surface(paint)
    const first = put(points[0], tone)
    put(points[1], tone)
    for (let i = 2; i < points.length; i++) {
      indices.push(first, first + i - 1, put(points[i], tone))
    }
  }
  // Convex loft. Keep the facets separate for crisp edge normals.
  function loft(paint, start, end) {
    const a = start.map(v),
      b = end.map(v)
    face(paint, [...a].reverse())
    face(paint, b)
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      face(paint, [a[i], a[j], b[j], b[i]], rand(0.82, 1.07))
    }
  }
  function plate(paint, points, delta) {
    const d = v(delta)
    loft(
      paint,
      points,
      points.map((p) => xyz(v(p).add(d))),
    )
  }
  function box(paint, center, size, angles) {
    const c = v(center)
    const q = angles ? rot(angles) : null
    const [x, y, z] = size.map((w) => w / 2)
    const profile = (depth) =>
      [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y],
      ].map(([a, b]) => {
        const p = new Vector3(a, b, depth)
        if (q) p.applyQuaternion(q)
        return xyz(p.add(c))
      })
    loft(paint, profile(-z), profile(z))
  }
  function orb(paint, center, size, angles, n = 12) {
    const c = v(center),
      scale = typeof size === 'number' ? new Vector3().setScalar(size) : v(size)
    const q = angles ? rot(angles) : null
    const { put, quad } = surface(paint)
    const rows = Math.ceil(n * 0.61)
    let prev
    for (let j = 0; j <= rows; j++) {
      const a = (j / rows - 0.5) * Math.PI
      const row = []
      for (let i = 0; i < n; i++) {
        const b = (TAU * i) / n
        const p = new Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b))
        p.multiply(scale)
        if (q) p.applyQuaternion(q)
        row.push(put(p.add(c), 0.88 + Math.sin(a) * 0.15))
      }
      if (prev) stitch(quad, row, prev)
      prev = row
    }
  }
  function stitch(quad, a, b) {
    for (let i = 0; i < a.length; i++) {
      const k = (i + 1) % a.length
      quad(a[i], a[k], b[k], b[i])
    }
  }
  // Tapered, swept cross-sections. Parallel transport keeps the section
  // orientation continuous even on tubes with vertical or inflected segments.
  function tube(paint, points, n = 8, smooth = 3, closed = false) {
    const { put, quad } = surface(paint)
    const path = points.map(v)
    const curve = new CatmullRomCurve3(path, closed)
    const segments = closed ? points.length : points.length - 1
    const steps = segments * smooth
    let first, prev, side
    for (let j = 0; j <= steps; j++) {
      if (closed && j === steps) {
        stitch(quad, prev, first)
        break
      }
      const t = j / steps
      const center = smooth === 1 ? path[j] : curve.getPoint(t)
      const tangent = points.length === 2 ? path[1].clone().sub(path[0]).normalize() : curve.getTangent(t)
      if (!side) side = (Math.abs(tangent.y) > 0.85 ? axisX : axisY).clone()
      const up = new Vector3().crossVectors(tangent, side).normalize()
      side.crossVectors(up, tangent).normalize()
      const i = Math.floor(j / smooth)
      const r = MathUtils.lerp(points[i][3], points[(i + 1) % points.length][3], j / smooth - i)
      const row = [],
        cap = []
      for (let k = 0; k < n; k++) {
        const a = (TAU * k) / n
        const p = center
          .clone()
          .addScaledVector(side, r * Math.cos(a))
          .addScaledVector(up, r * Math.sin(a))
        row.push(put(p, 0.93 + Math.cos(a) * 0.09))
        if (!closed && (j === 0 || j === steps)) cap.push(p)
      }
      if (cap.length) face(paint, j === 0 ? cap.reverse() : cap)
      if (prev) stitch(quad, prev, row)
      else first = row
      prev = row
    }
  }
  function rod(paint, a, b, r, r2 = r, n = 8) {
    tube(
      paint,
      [
        [...a, r],
        [...b, r2],
      ],
      n,
      1,
    )
  }
  function ring(paint, center, radius, thickness, angles = [0, 0, 0], n = 32, sides = 6) {
    const q = rot(angles),
      c = v(center)
    const [w, h] = typeof radius === 'number' ? [radius, radius] : radius
    const points = Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n
      const p = new Vector3(w * Math.cos(a), h * Math.sin(a), 0).applyQuaternion(q).add(c)
      return [...xyz(p), thickness]
    })
    tube(paint, points, sides, 1, true)
  }
  function finish() {
    const lit = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.76,
      metalness: 0.09,
      side: DoubleSide,
    })
    material.onBeforeCompile = weathered
    const clock = { value: 0 }
    lit.onBeforeCompile = (shader) => {
      shader.uniforms.relicTime = clock
      shader.vertexShader =
        'uniform float relicTime;\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          `
        #include <color_vertex>
        float phase = position.z*.14 + position.y*.05 - relicTime;
        vColor.rgb *= .80 + .6 * pow(.5 + .5*cos(phase), 4.);
      `,
        )
    }
    object.add(hull.finish(material), beacon.finish(lit))
    const phase = rand(0, TAU)
    function update(t) {
      clock.value = t * 1.2 + phase
    }
    return { object, obstacles, update }
  }
  return { rand, pose, obstacle, box, plate, loft, orb, tube, rod, ring, finish }
}
