// A colony is a single indexed mesh. The second component of "tissue" controls
// the sway of each vertex so soft fronds can grow from a rigid stem.
import * as THREE from 'three'

const { sin, cos, PI } = Math
const TAU = PI * 2
const tint = (color, intensity) => color.clone().multiplyScalar(intensity)
const mix = (a, b, t) => a.clone().lerp(b, t)

class Colony {
  positions = []
  colors = []
  tissue = []
  indices = []

  vertex(x, y, z, color, glow, flex) {
    this.positions.push(x, y, z)
    this.colors.push(color.r, color.g, color.b)
    this.tissue.push(glow, flex)
  }

  // Rows are either closed rings or open strips. Connected rows must
  // have matching counts, but any number of surfaces can share a mesh.
  row(count, closed, previous, draw) {
    const start = this.positions.length / 3
    for (let i = 0; i < count; i++) {
      draw(i, i / (closed ? count : count - 1))
      if (previous == null || (!closed && i === count - 1)) continue
      const j = (i + 1) % count
      this.indices.push(previous + i, start + i, start + j, previous + i, start + j, previous + j)
    }
    return start
  }

  ring(previous, count, [x, y, z], radius, color, glow = 0, flex = 0) {
    return this.row(count, true, previous, (_, t) => {
      this.vertex(x + cos(TAU * t) * radius, y, z + sin(TAU * t) * radius, color, glow, flex)
    })
  }

  pearl(count, [x, y, z], radius, color, glow, flex, stretch = 1.35) {
    const h = radius * stretch
    const axis = this.positions.length / 3
    this.vertex(x, y - h, z, color, glow * 0.48, flex)
    this.vertex(x, y + h, z, color, glow * 1.44, flex)
    const low = this.ring(null, count, [x, y - 0.31 * h, z], radius, color, glow * 0.8, flex)
    const high =
      count < 5 ? low : this.ring(low, count, [x, y + 0.36 * h, z], radius * 0.91, color, glow, flex)
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      this.indices.push(axis, low + i, low + j, axis + 1, high + j, high + i)
    }
  }

  finish() {
    const geometry = new THREE.BufferGeometry()
    geometry.setIndex(this.indices)
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('tissue', new THREE.Float32BufferAttribute(this.tissue, 2))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }
}

// Each node divides into two crooked branches, mostly within one plane.
// A bead of living tissue at the end of each branch catches the light.
function fan(m, near, { coral, pearl }) {
  const sides = near ? 5 : 3
  const dark = tint(coral, 0.14)
  const blush = mix(coral, pearl, 0.22)
  function branch(origin, angle, length, width, depth, phase) {
    const steps = near ? 3 : 1
    const [x, y, z] = origin
    const start = [x, y - Math.min(0.019, width * 0.5), z]
    let prev = null
    let pt
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const turn = angle * (1 - 0.13 * u) + 0.12 * sin(phase + u * 3)
      pt = [
        start[0] + sin(turn) * length * u,
        start[1] + cos(turn) * length * u,
        start[2] + length * u * (0.23 * sin(phase + u) + 0.12 * cos(phase * 2)),
      ]
      const h = Math.min(1, Math.max(0, pt[1] * 0.8 + Math.abs(pt[0]) * 0.48))
      const c = mix(dark, coral, h)
      const r = (width * (1.1 - 0.43 * u) * (near ? 1 : 1.3)) / Math.max(0.45, cos(turn))
      prev = m.ring(prev, sides, pt, r, c, 0.08 + 0.48 * h, h * 0.013)
    }
    if (depth > 0) {
      const spread = 0.28 + 0.12 * sin(phase)
      branch(pt, angle * 0.82 - spread, length * 0.8, width * 0.63, depth - 1, phase + 2.4)
      branch(pt, angle * 0.82 + spread, length * 0.77, width * 0.67, depth - 1, phase + 5.9)
    } else {
      const flex = Math.max(0, pt[1]) * 0.013
      if (near) m.pearl(5, pt, 0.014, blush, 1.7, flex, 1.8)
      else m.ring(prev, sides, [pt[0], pt[1] + 0.023, pt[2]], 0.008, blush, 2, flex)
    }
  }
  let trunk = null
  for (const [y, r] of [
    [-0.14, 0.08],
    [0.02, 0.065],
    [0.09, 0.043],
    [0.19, 0.036],
  ]) {
    trunk = m.ring(trunk, sides + 2, [0, y, 0], r, dark, 0.15, 0)
  }
  for (let i = -2; i <= 2; i++) {
    branch([0, 0.19, 0], i * 0.59, 0.302 - 0.024 * Math.abs(i), 0.025, 3, 4.7 * i)
  }
}

// A midrib and folded blades give kelp broad silhouettes even edge-on.
function kelp(m, near, { leaf, tip }) {
  const stem = tint(leaf, 0.48)
  const center = (y) => [0.055 * sin(y * 7), y, 0.042 * sin(y * 5)]
  let prev = null
  for (let i = -2; i <= 16; i += near ? 1 : 2) {
    const t = i / 16
    prev = m.ring(prev, near ? 6 : 3, center(t), 0.014 * (1.1 - t), stem, 0.1, 0.1 * Math.max(0, t))
  }
  for (let i = 0; i < 15; i++) {
    const h = 0.065 + i * 0.064
    const [x, y, z] = center(h)
    const angle = i * 2.41
    const length = 0.1 + 0.14 * sin(h * PI)
    const steps = near ? 8 : 3
    let row = null
    for (let j = 0; j <= steps; j++) {
      const u = j / steps
      const bend = angle + 0.75 * u * sin(i)
      const spread = 0.76 * length * u
      const width = 0.17 * length * Math.pow(sin(u * PI), 0.68) * (1 + 0.15 * sin(i + u * 14))
      const rise = length * (0.14 * u + 0.62 * u * u + 0.11 * sin(u * 5))
      const blade = mix(leaf, tip, u * u * 0.55)
      row = m.row(near ? 3 : 2, false, row, (_, v) => {
        const edge = Math.abs(2 * v - 1)
        const offset = (2 * v - 1) * width
        const ripple = edge * width * (0.35 + 0.48 * sin(u * 10 + i))
        m.vertex(
          x + cos(bend) * spread - sin(bend) * offset,
          y + rise + ripple,
          z + sin(bend) * spread + cos(bend) * offset,
          tint(blade, 0.55 + h * 0.45),
          0.07 + 0.32 * u + 0.15 * (1 - edge),
          h * 0.1 + 0.027 * u * u,
        )
      })
    }
    if (i % 3 === 2) m.pearl(near ? 6 : 4, [x, y, z], 0.012, tip, 1.2, h * 0.1, 1.7)
  }
}

function tower(m, near, { amber, coral }) {
  const count = near ? 24 : 7
  const rim = mix(amber, new THREE.Color(0xffefcf), 0.38)
  const base = tint(coral, 0.1)
  // The profile turns back inside to form a deep, shadowed throat.
  const profile = [
    [-0.17, 0.1, base, 0],
    [0.13, 0.12, base, 0.07],
    [0.56, 0.16, coral, 0.16],
    [0.78, 0.19, mix(coral, amber, 0.42), 0.3],
    [0.94, 0.18, amber, 0.58],
    [1, 0.205, rim, 1.5],
    [0.97, 0.157, amber, 1.0],
    [0.78, 0.135, base, 0.1],
    [0.49, 0, tint(base, 0.12), 0],
  ]
  let row = null
  for (const [h, r, c, glow] of profile) {
    row = m.row(count, true, row, (i, v) => {
      const a = v * TAU
      const fold = 0.94 + 0.06 * (i % 2)
      const wave = 0.038 * sin(a * 3 + h * 0.7) + 0.028 * cos(a * 2)
      m.vertex(
        0.13 * h * h + cos(a) * r * fold,
        h + wave * h,
        0.04 * sin(h * 5) + sin(a) * r * fold,
        tint(c, i % 2 ? 0.76 : 1),
        glow,
        0.012 * h * h,
      )
    })
  }
}

// A wreath of curling tentacles around a fluted calyx.
function crown(m, near, { petal, tip }) {
  const base = tint(petal, 0.2)
  const light = mix(petal, tip, 0.65)
  let foot = null
  for (const [h, r] of [
    [-0.12, 0.12],
    [0.1, 0.13],
    [0.24, 0.25],
    [0.34, 0.24],
    [0.3, 0.09],
    [0.26, 0],
  ]) {
    foot = m.ring(foot, 14, [0, h, 0], r, mix(base, petal, Math.max(h, 0)), 0.25, 0)
  }
  const steps = near ? 7 : 3
  for (let i = 0; i < 21; i++) {
    if (!near && i % 2) continue
    const a = 2.4 * i
    const width = Math.sqrt(i / 21)
    let row = null
    let pt
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const theta = a + 0.28 * sin(t * 5 + i)
      const dist = width * (0.16 + 0.36 * t + 0.06 * sin(6 * t + i))
      const rise = t * (0.74 - 0.36 * width + 0.075 * sin(i * 12))
      pt = [dist * cos(theta), 0.23 + rise, dist * sin(theta)]
      row = m.ring(
        row,
        near ? 5 : 3,
        pt,
        (0.041 - 0.029 * t) * (near ? 1 : 1.5),
        mix(petal, light, t * t),
        0.12 + 0.6 * t * t,
        t * 0.09,
      )
    }
    if (near) m.pearl(5, pt, 0.025, tip, 1.55, 0.09)
    else m.ring(row, 3, [pt[0], pt[1] + 0.04, pt[2]], 0.012, tip, 2, 0.09)
  }
}

function bell(m, near, { petal, tip }) {
  const base = tint(petal, 0.2)
  const edge = mix(tip, new THREE.Color(0xeaffff), 0.32)
  const count = near ? 48 : 14
  const stalk = [
    [-0.17, 0.14, base, 0],
    [0.05, 0.105, base, 0.1],
    [0.32, 0.055, petal, 0.15],
    [0.55, 0.048, petal, 0.16],
    [0.71, 0.09, petal, 0.22],
  ]
  let stem = null
  for (const [h, r, c, g] of stalk) {
    stem = m.ring(stem, near ? 10 : 6, [0.054 * sin(8.85 * h), h, 0], r, c, g, 0.037 * Math.max(0, h))
  }
  const cap = [
    [0.7, 0.055, base, 0.19],
    [0.71, 0.24, petal, 0.26],
    [0.62, 0.4, petal, 0.38],
    [0.59, 0.49, edge, 1.28],
    [0.63, 0.48, tip, 0.85],
    [0.69, 0.42, petal, 0.25],
    [0.87, 0.32, petal, 0.25],
    [0.95, 0.2, mix(petal, tip, 0.24), 0.36],
    [1, 0.1, tip, 0.86],
    [1.02, 0, edge, 1.12],
  ]
  const scallop = (a) => 0.07 * sin(5 * a) + 0.046 * cos(3 * a)
  let row = null
  for (const [h, r, c, g] of cap) {
    row = m.row(count, true, row, (i, v) => {
      const a = TAU * v
      const radius = r * (1 + 0.12 * sin(a * 3) + 0.026 * cos(a * 11))
      const groove = i % 2 ? 0.72 : 1
      m.vertex(
        cos(a) * radius,
        h + scallop(a) * r * 2,
        sin(a) * radius,
        tint(c, groove),
        g,
        0.028 + r * 0.034,
      )
    })
  }
  if (!near) return
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18
    const r = 0.419 * (1 + 0.12 * sin(3 * a))
    const h = 0.648 + scallop(a) * 0.89
    const len = 0.14 + 0.16 * (0.5 + 0.5 * sin(i * 5))
    let prev = null
    let pt
    for (let k = 0; k <= 4; k++) {
      const u = k / 4
      pt = [cos(a) * r + 0.026 * sin(u * 5), h - u * len, sin(a) * r + 0.021 * sin(u * 6 + i)]
      prev = m.ring(prev, 4, pt, 0.008 - 0.004 * u, petal, 0.44, 0.042 + 0.05 * u)
    }
    m.pearl(5, pt, 0.011, tip, 1.28, 0.092)
  }
}

function grass(m, near, { leaf, tip }) {
  const steps = near ? 5 : 2
  const dark = tint(leaf, 0.13)
  for (let i = 0; i < 24; i++) {
    if (!near && i % 2) continue
    const theta = i * 2.4
    const spread = Math.sqrt(i / 24)
    const height = 0.91 - 0.47 * spread + 0.14 * sin(i * 12)
    let row = null
    for (let j = -1; j <= steps; j++) {
      const t = j / steps
      const dist = t < 0 ? 0 : spread * (0.14 + 0.45 * t * t)
      const blade = theta + t * 1.1
      const width = (near ? 0.058 : 0.083) * (1 - t * t)
      const c = t > 0.6 ? mix(leaf, tip, (t - 0.6) * 1.18) : mix(dark, leaf, Math.max(0, t) * 1.4)
      row = m.row(2, false, row, (_, v) => {
        const s = width * (2 * v - 1)
        m.vertex(
          cos(theta) * dist + cos(blade) * s,
          t * height,
          sin(theta) * dist + sin(blade) * s,
          c,
          0.06 + 0.48 * t * t,
          0.19 * Math.max(0, t),
        )
      })
    }
  }
}

function shard(m, near, { petal, tip }) {
  const color = mix(petal, tip, 0.32)
  const profile = [
    [-0.22, 0.16, 0.025, 0],
    [0.1, 0.126, 0.13, 0.08],
    [0.53, 0.13, 0.39, 0.18],
    [0.56, 0.13, 0.91, 1.35],
    [0.59, 0.13, 0.58, 0.18],
    [0.78, 0.125, 0.83, 0.34],
    [1, 0, 1, 1.2],
  ]
  let row = null
  for (const [h, r, f, g] of profile) {
    row = m.row(near ? 8 : 6, true, row, (i, v) => {
      const a = TAU * v
      const y = h + (h < 0.8 ? 0.082 * cos(a) : 0)
      const c = tint(mix(color, tip, f), f * (i % 2 ? 0.6 : 1.25))
      m.vertex(cos(a) * r + 0.28 * y, y, sin(a) * r, c, g, 0)
    })
  }
}

// The glowing pods grow on a pair of interlaced, countershaded spirals.
function helix(m, near, { leaf, amber }) {
  const count = near ? 52 : 26
  const pale = mix(amber, new THREE.Color(0xfff7e2), 0.4)
  for (let i = 0; i < 2; i++) {
    let row = null
    for (let j = -2; j <= count; j++) {
      const u = j / count
      const a = i * PI + u * 13
      const r = 0.14 * Math.sin(PI * u)
      const pt = [r * cos(a), u, r * sin(a)]
      const flex = 0.044 * Math.max(0, u)
      row = m.ring(row, near ? 5 : 3, pt, 0.027 - 0.018 * u, leaf, 0.08 + 0.48 * u, flex)
      if (j <= 1 || j % (count / 13)) continue
      if (j === count && i === 1) continue
      const pod = [pt[0], u + 0.015, pt[2]]
      m.pearl(near ? 6 : 4, pod, 0.024 + 0.009 * sin(j), amber, 0.82, flex, 1.73)
      if (near) m.pearl(5, [pod[0], u + 0.061, pod[2]], 0.008, pale, 1.64, flex)
    }
  }
}

export const forms = { fan, kelp, tower, crown, bell, grass, shard, helix }

export function buildGrowth(form, near, colors) {
  const model = new Colony()
  forms[form](model, near, colors)
  return model.finish()
}
