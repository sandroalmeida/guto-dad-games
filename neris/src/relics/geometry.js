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

import { finishSurface, finishLights } from './patina.js'
import { colonize } from './colony.js'

export const TAU = Math.PI * 2
export const sides = [-1, 1]
export const light = (hex, power = 1.8) => ({ hex, power })

const v = (p) => new Vector3(p[0], p[1], p[2])
const rot = (r) => new Quaternion().setFromEuler(new Euler(...r))
const axisX = new Vector3(1, 0, 0)
const axisY = new Vector3(0, 1, 0)
const xyz = (p) => p.toArray()

// Build two indexed meshes per site. All plates, pipes, ribs and glyphs share
// buffers, even if they have different pigments or belong to different decks.
function batch(opaque) {
  const positions = [],
    colors = [],
    borders = [],
    indices = []
  function vertex(p, color, shade, edges) {
    positions.push(p.x, p.y, p.z)
    colors.push(color.r * shade, color.g * shade, color.b * shade)
    if (opaque) {
      if (edges) borders.push(...edges)
      else borders.push(128, 128, 128, 128)
    }
    return positions.length / 3 - 1
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d)
  }
  function finish(material) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    if (opaque) geometry.setAttribute('border', new Float32BufferAttribute(borders, 4))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return new Mesh(geometry, material)
  }
  return { vertex, quad, indices, positions, finish }
}

export function foundry(seed, profile = 'temple') {
  const object = new Group()
  const obstacles = []
  const lamps = []
  const hull = batch(true),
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
  function illuminate(center, r, color, intensity = 1) {
    lamps.push({ p: world(v(center)).toArray(), r, color, intensity })
  }
  function surface(paint) {
    const hex = paint.hex ?? paint
    if (!palette.has(hex)) palette.set(hex, new Color(hex))
    const color = palette.get(hex)
    const buffer = paint.power ? beacon : hull
    function put(point, tone = 1, edges) {
      const p = world(point)
      // Staining at the waterline and on surfaces in contact with silt.
      const shade = paint.power ?? tone * MathUtils.clamp(0.52 + p.y * 0.044, 0.34, 1)
      return buffer.vertex(p, color, shade, edges)
    }
    return { put, ...buffer }
  }
  function face(paint, points, tone = 1) {
    const { indices, put } = surface(paint)
    // Distance to each edge in metres, interpolated over the two triangles.
    // The shader can cut seams and weather exposed edges without a wireframe.
    if (points.length === 4 && !paint.power) {
      const w = 0.5 * (points[0].distanceTo(points[1]) + points[2].distanceTo(points[3]))
      const h = 0.5 * (points[1].distanceTo(points[2]) + points[3].distanceTo(points[0]))
      const i = put(points[0], tone, [0, 0, w, h])
      put(points[1], tone, [w, 0, 0, h])
      put(points[2], tone, [w, h, 0, 0])
      put(points[3], tone, [0, h, w, 0])
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    } else {
      const first = put(points[0], tone)
      put(points[1], tone)
      for (let i = 2; i < points.length; i++) indices.push(first, first + i - 1, put(points[i], tone))
    }
  }
  // A continuous skin across fins, membranes and carved anatomical surfaces.
  function sheet(paint, cols, rows, getPoint) {
    const { put, quad } = surface(paint)
    const stride = cols + 1
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= cols; x++) {
        const p = getPoint(x / cols, y / rows)
        const i = put(v(p), p[3] ?? 1, p[4] ? [128, 128, 128, 128 + p[4]] : undefined)
        if (x && y) quad(i - stride - 1, i - stride, i, i - 1)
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
      const radius = MathUtils.lerp(points[i][3], points[(i + 1) % points.length][3], j / smooth - i)
      const organic =
        (profile === 'bone' || profile === 'skin' || profile === 'coral') &&
        segments > 1 &&
        radius > 0.54 &&
        !paint.power

      const row = [],
        cap = []
      for (let k = 0; k < n; k++) {
        const a = (TAU * k) / n
        const r = organic
          ? radius *
            (1 +
              0.058 * Math.sin(a * 3 + j * 0.4) +
              0.08 * Math.cos(2 * a) +
              0.047 * Math.cos(5 * a - j * 0.1))
          : radius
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

    const clock = { value: 0 }
    const power = { value: 1 }
    finishSurface(material, profile, clock, power, lamps)
    finishLights(lit, clock, profile)
    const shellSize = hull.indices.length
    colonize(hull, tools, profile)
    const solid = hull.finish(material),
      luminous = beacon.finish(lit)
    // Keep the tiny hitchhikers in the same draw call as the main structure.
    // Omit that suffix for distant views and the coarse sun occlusion pass.
    const origin = new Vector3()
    solid.onBeforeRender = (_renderer, _scene, camera) => {
      origin.setFromMatrixPosition(solid.matrixWorld)
      const detail = camera.isPerspectiveCamera && camera.position.distanceToSquared(origin) < 158 ** 2
      solid.geometry.setDrawRange(0, detail ? Infinity : shellSize)
    }
    luminous.userData.skipShadow = true
    object.add(solid, luminous)
    const phase = rand(0, TAU)
    function update(t, intensity = 1) {
      power.value = intensity
      lit.color.setScalar(0.018 + 0.982 * intensity)
      clock.value = t * 1.2 + phase
    }
    return { object, obstacles, update }
  }
  const tools = { rand, pose, obstacle, box, plate, loft, orb, tube, rod, ring, sheet, illuminate, finish }
  return tools
}
