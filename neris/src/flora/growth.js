import { Colony, TAU, mix, tint, vec } from './colony.js'
import { fan } from './fan.js'
import { random } from '../ocean.js'

const { sin, cos, PI, sqrt, abs, max, min } = Math
const arc = (steps, fn) => Array.from({ length: steps + 1 }, (_, i) => fn(i / steps, i))
const raised = (origin, radius, angle, y) =>
  vec(origin.x + radius * cos(angle), origin.y + y, origin.z + radius * sin(angle))

// A long undulating blade. The midrib, folds and ragged lip are part of the
// mesh. Negative rib counts request secondary veins in the tissue shader.
function blade(m, detail, root, angle, length, width, curl, color, tip, sway, grass = false) {
  const steps = (grass ? [3, 9, 16] : [6, 12, 24])[detail]
  const across = (grass ? [1, 1, 2] : [1, 2, 4])[detail]
  const phase = angle * 2.2
  const s = sin(angle),
    c = cos(angle)
  let row = null
  for (let j = 0; j <= steps; j++) {
    const t = j / steps
    const offset = sin(phase + t * 4.6) * t
    const y = grass ? t - 0.26 * t * t * t * curl : t * 0.88 + 0.11 * offset - 0.14 * t * t
    const reach = length * t * (grass ? 0.08 + curl * t : 0.27 + 0.51 * t + 0.21 * sin(phase + t * 3))
    const bend = length * (0.141 * offset + 0.021 * sin(t * 10 + phase) * t)
    const span =
      width * Math.pow(max(0.001, sin(t * PI)), 0.56) * (1.18 - 0.61 * t) * (1 + 0.11 * sin(phase + 24 * t))
    const twist = 0.62 * sin(phase + t * 5.1) + 0.86 * t
    const a = angle + curl * t + 0.55 * offset
    const base = mix(color, tip, 0.06 * t + 0.72 * Math.pow(t, 4))
    row = m.row(
      row,
      across,
      (v) => {
        const edge = v * 2 - 1
        const lift = abs(edge) * span * (0.38 + 0.29 * sin(t * 23 + phase + edge))
        const q = abs(edge) * 0.16 + 0.72 + 0.12 * t
        const w = span * edge * cos(twist)
        m.vertex(
          root.x + c * reach - s * bend - sin(a) * w,
          root.y + length * y + span * edge * sin(twist) + lift,
          root.z + s * reach + c * bend + cos(a) * w,
          tint(base, q),
          0.035 + 0.11 * t + 0.19 * t ** 5,
          sway + length * 0.18 * t * t,
          v,
          t,
          grass ? -7 : -11,
          0.6,
        )
      },
      false,
    )
  }
}

function kelp(m, detail, { leaf, tip, amber }) {
  const rand = random(820)
  const axis = (t) => vec(0.063 * sin(t * 7) + 0.036 * sin(4 * t), t, 0.058 * sin(t * 5))
  const stem = mix(leaf, amber, 0.055)
  m.tube(
    arc([10, 24, 48][detail], (t) => axis(1.14 * t - 0.14)),
    (t) => [0.014 * (1.05 - t), tint(stem, 0.19 + t * 0.62), 0.07, 0.101 * max(0, t * 1.14 - 0.14)],
    [4, 7, 10][detail],
    6,
    0.17,
  )
  for (let i = 0; i < 25; i++) {
    const h = 0.042 + i * 0.039 + rand() * 0.015
    const root = axis(h)
    const angle = i * 2.4 + rand() * 0.42
    const length = (0.09 + 0.26 * sin(h * PI)) * (0.68 + 0.49 * rand())
    const width = length * (0.069 + 0.042 * rand())
    const c = tint(mix(leaf, tip, 0.097 * rand()), 0.49 + 0.94 * h)
    const end = mix(tip, amber, 0.34 * rand())
    if (detail === 0 && i % 3 === 2) continue
    blade(m, detail, root, angle, length, width, 0.3 * sin(i), c, end, 0.101 * h)
    if (detail !== 0 && i % 2 === 0) {
      blade(m, 1, root, angle + 0.58, length * 0.64, width * 0.55, 0.5, c, end, 0.101 * h)
      if (detail === 2 && i % 4 === 0) {
        blade(m, 1, root, angle - 0.57, length * 0.91, width * 0.64, 0.34, c, tip, 0.101 * h)
      }
    }
    if (detail > 0 && i % 3 === 2) {
      const path = arc(detail === 2 ? 8 : 5, (t) => raised(root, 0.026 * t, angle, 0.049 * t))
      m.tube(
        path,
        (t) => [0.001 + 0.009 * sin(t * PI) ** 0.68, mix(c, tip, t * 0.86), t * 0.58, 0.101 * h],
        detail === 2 ? 8 : 5,
        7,
        0.8,
      )
    }
  }
}

function grass(m, detail, { leaf, tip, amber }) {
  const rand = random(3935)
  const n = [13, 24, 40][detail]
  for (let i = 0; i < n; i++) {
    const radius = sqrt(rand())
    const h = (1.21 - 0.63 * radius) * (0.62 + 0.57 * rand())
    const a = i * 2.4 + 0.23 * rand()
    const spread = radius * radius * 0.24
    const root = vec(cos(a) * spread, -0.12 - 0.08 * radius, sin(a) * spread)
    const c = tint(mix(leaf, amber, 0.074 * rand()), 0.49 + rand() * 0.82)
    const end = mix(leaf, tip, 0.33 + 0.38 * rand())
    blade(
      m,
      detail,
      root,
      a,
      h,
      (0.018 + rand() * 0.032) * (1.48 - detail * 0.19),
      radius * 0.81,
      c,
      end,
      0,
      true,
    )
  }
}

// Annulated chimneys with an inward rolled lip and a deep, porous throat.
function tower(m, detail, { amber, coral, pearl }) {
  const sides = [10, 24, 46][detail]
  const rim = mix(amber, pearl, 0.53)
  const stem = tint(coral, 0.69)
  const base = tint(stem, 0.16)
  function surface(a, h, r) {
    const fold = 1 + 0.061 * cos(5 * a + 2 * h) + 0.035 * sin(9 * a + 4 * h) + 0.021 * sin(17 * a + h)
    const wave = 0.038 * sin(a * 3 + h * 0.7) + 0.032 * cos(a * 2) + 0.009 * sin(a * 11)
    return vec(0.142 * h * h + cos(a) * r * fold, h + wave * h, 0.046 * sin(h * 5) + sin(a) * r * fold)
  }
  let row = null
  function ring(h, r, c, glow, thin) {
    row = m.row(row, sides, (v) => {
      const a = TAU * v
      const p = surface(a, h, r)
      const shade = 0.84 + 0.12 * cos(a * 9 + 1.8 * h) + 0.05 * sin(a * 5 + 3 * h)
      m.vertex(p.x, p.y, p.z, tint(c, shade), glow, 0.009 * h * h, v, h, 17, thin)
    })
  }
  const rings = [4, 9, 19][detail]
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    const h = 1.095 * t - 0.16
    const r = 0.09 + 0.064 * t + 0.046 * sin(t * PI) ** 2 + 0.014 * sin(16 * t) + 0.006 * cos(44 * t)
    const c = mix(mix(base, stem, t), amber, 0.92 * t ** 5)
    ring(h, r, c, 0.022 + 0.24 * t * t, 0.21)
  }
  ring(0.979, 0.175, amber, 0.52, 0.56)
  if (detail) ring(0.993, 0.181, rim, 0.95, 0.83)
  ring(1, 0.169, rim, 1.23, 0.92)
  ring(0.974, 0.145, amber, 0.94, 0.85)
  if (detail) ring(0.926, 0.128, tint(amber, 0.83), 0.5, 0.24)
  ring(0.77, 0.114, tint(coral, 0.23), 0.043, 0.18)
  ring(0.49, 0.001, tint(base, 0.2), 0, 0)

  if (detail === 2) {
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36
      const p = surface(a, 0.966, 0.153)
      const len = 0.037 + 0.023 * sin(i * 1.7)
      m.tube(
        arc(5, (t) => raised(p, -0.039 * t, a, len * t + 0.014 * sin(4 * t))),
        (t) => [0.0032 * (1.01 - t), mix(amber, rim, t), 0.64 + t, 0.009 + 0.008 * t * t],
        4,
        3,
        0.62,
      )
    }
  }
}

// Anemones open in a spiral. Each arm has an inflated translucent end
// and a short luminous filament that follows the motion of the current.
function crown(m, detail, { petal, tip, coral }) {
  const rand = random(77681)
  const base = tint(petal, 0.33)
  const n = [14, 29, 47][detail]
  const root = [
    [-0.21, 0.146],
    [0.07, 0.168],
    [0.17, 0.225],
    [0.24, 0.274],
    [0.31, 0.221],
    [0.26, 0.005],
  ]
  let row = null
  for (const [y, r] of root) {
    row = m.row(row, [10, 24, 48][detail], (t) => {
      const a = t * TAU
      const radius = r * (1 + 0.04 * cos(11 * a))
      m.vertex(cos(a) * radius, y + sin(7 * a) * r * 0.1, sin(a) * radius, base, 0.16, 0, t, y, 29, 0.26)
    })
  }
  for (let j = 0; j < n; j++) {
    const theta = j * 2.4
    const spread = sqrt(rand())
    const length = (0.4 + 0.41 * (1 - spread)) * (0.84 + rand() * 0.32)
    const c = mix(petal, coral, 0.19 * rand())
    const glow = mix(tip, petal, 0.28 * rand())
    const bend = (rand() - 0.5) * 0.85
    const segments = [5, 9, 20][detail]
    const path = arc(segments, (t) => {
      const dist = spread * (0.155 + 0.31 * t + 0.034 * sin(t * 6 + theta))
      const a = theta + 0.23 * sin(6 * t + theta) + t * bend
      return vec(cos(a) * dist, 0.21 + length * (t + 0.13 * sin(t * PI)), sin(a) * dist)
    })
    m.tube(
      path,
      (t) => {
        const bulb = Math.exp(-296 * (t - 0.882) ** 2)
        const r = (0.028 - 0.026 * t + 0.008 * bulb) * (detail === 0 ? 1.42 : 1)
        return [r, mix(c, glow, t ** 3), 0.043 + 0.17 * t + 0.85 * bulb, 0.09 * t ** 1.7]
      },
      [3, 5, 8][detail],
      6,
      0.75,
    )
    if (detail === 2 && j % 2 === 1) {
      const p = path[segments]
      m.tube(
        arc(5, (t) => raised(p, 0.076 * t, theta + bend + t * 0.55, t * 0.049)),
        (t) => [0.0027 * (1.05 - t), glow, 1.15 + 0.52 * t, 0.09 + 0.019 * t],
        4,
        0,
        0.92,
      )
    }
  }
}

function bell(m, detail, { petal, tip, leaf }) {
  const base = tint(mix(leaf, petal, 0.51), 0.4)
  const cap = mix(petal, leaf, 0.19)
  const rim = mix(tip, petal, 0.15)
  const slices = [22, 64, 96][detail]
  const axis = (t) => vec(0.061 * sin(t * TAU), t * 0.85 - 0.141, 0.025 * sin(t * PI))
  m.tube(
    arc([6, 13, 26][detail], axis),
    (t) => [0.035 + 0.081 * (2 * t - 1) ** 4, mix(base, cap, 0.8 * t), 0.07 + 0.12 * t, 0.029 * t],
    [7, 12, 20][detail],
    17,
    0.27,
  )

  // Both sides of the scalloped umbrella meet at a narrow luminous margin.
  const edge = (a) => 0.067 * sin(a * 5) + 0.04 * cos(a * 3) + 0.02 * sin(a * 9)
  const surface = (a, r, h) => {
    const radius = r * (1 + 0.12 * sin(a * 3) + 0.021 * cos(a * 11))
    return vec(radius * cos(a), h + edge(a) * r * 1.58, radius * sin(a))
  }
  let row = null
  function ring(r, h, c, light, thin, gills = false) {
    row = m.row(row, slices, (v) => {
      const a = TAU * v
      const p = surface(a, r, h)
      const grooves = gills ? 0.62 + 0.32 * cos(48 * a) : 0.89 + 0.1 * sin(17 * a)
      if (gills && detail === 2) p.y += 0.024 * sin((PI * r) / 0.49) * cos(48 * a)
      m.vertex(p.x, p.y, p.z, tint(c, grooves), light, 0.029 + r * 0.04, v, r, gills ? 48 : 31, thin)
    })
  }
  ring(0.076, 0.647, base, 0.12, 0.32)
  ring(0.13, 0.739, rim, 0.51, 0.59, true)
  ring(0.33, 0.69, petal, 0.57, 0.69, true)
  ring(0.434, 0.591, cap, 0.16, 0.82, true)
  if (detail) ring(0.476, 0.58, tip, 0.54, 0.98)
  ring(0.488, 0.594, rim, 1.63, 1)
  ring(0.482, 0.608, mix(tip, petal, 0.46), 0.64, 0.78)
  const steps = [5, 10, 20][detail]
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const r = 0.462 * (1 - u)
    const h = 0.63 + 0.368 * sin(PI * u * 0.5) + 0.01 * sin(u * 16)
    const c = mix(mix(cap, tint(petal, 0.61), u), tip, 0.64 * u ** 6)
    ring(r, h, c, 0.114 + 0.49 * u ** 4, 0.58)
  }
  if (!detail) return
  const n = detail === 2 ? 42 : 16
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n
    const p = surface(a, 0.446, 0.603)
    const len = 0.212 + 0.12 * sin(i * 4.7) + 0.061 * cos(a * 6)
    const path = arc(detail === 2 ? 12 : 5, (t) =>
      vec(p.x + 0.021 * sin(7 * t) + 0.03 * t, p.y - t * len, p.z + 0.015 * sin(8 * t + i) * t),
    )
    m.tube(
      path,
      (t) => [0.0039 * (1.12 - t), mix(petal, tip, t * t), 0.22 + 1.21 * t ** 5, 0.047 + 0.075 * t * t],
      detail === 2 ? 5 : 3,
      4,
      0.87,
    )
  }
}

// Bladed mineral growth. Asymmetric shoulders, interrupted strata, and a
// second generation of short needles at the base catch raking light.
function shard(m, detail, { petal, tip }) {
  const base = mix(petal, tip, 0.17)
  const sides = [6, 12, 24][detail]
  function prism(x, z, h, r, lean, bearing, faces) {
    const profile = [
      [-0.18, 1.2, 0.04],
      [0.15, 1, 0.07],
      [0.56, 0.96, 0.12],
      [0.582, 0.98, 0.91],
      [0.59, 0.99, 0.13],
      [0.74, 0.99, 0.17],
      [0.814, 0.98, 0.26],
      [0.927, 0.42, 0.46],
      [1, 0.01, 1.18],
    ]
    let row = null
    for (const [u, w, glow] of profile) {
      row = m.row(row, faces, (v) => {
        const a = TAU * v
        const t = u + min(1, w) * (0.059 * sin(a + bearing) + 0.019 * cos(a * 3))
        const angle = a + 0.06 * t
        const q =
          (0.866 * r * w * (1 + 0.075 * cos(4 * a) + 0.06 * sin(3 * a))) /
          cos(((((v * 6) % 1) - 0.5) * TAU) / 6)
        const c = mix(base, tip, 0.08 + 0.75 * u * u)
        const value = (0.64 + 0.26 * cos(4 * a) + 0.11 * sin(3 * a)) * (0.34 + 0.88 * max(0, u))
        m.vertex(
          x + cos(angle) * q + lean * t * cos(bearing),
          t * h,
          z + sin(angle) * q + lean * t * sin(bearing),
          tint(c, value),
          glow,
          0,
          v,
          t,
          100,
          0.76,
        )
      })
    }
  }
  prism(0, 0, 1, 0.128, 0.24, 0, sides)
  if (detail)
    for (let i = 0; i < (detail === 2 ? 8 : 4); i++) {
      const a = i * 2.4
      const h = 0.36 + 0.18 * sin(a * 4)
      prism(0.123 * cos(a), 0.123 * sin(a), h, 0.045, 0.093, a, detail === 2 ? 12 : 6)
    }
}

function helix(m, detail, { leaf, amber, pearl }) {
  const count = [15, 36, 72][detail]
  const pale = mix(amber, pearl, 0.46)
  for (let i = 0; i < 2; i++) {
    function spiral(t) {
      const a = i * PI + t * 11.65
      const r = 0.108 * sin(PI * t)
      return vec(r * cos(a) + 0.067 * sin(6 * t), t, r * sin(a))
    }
    m.tube(
      arc(count, (t) => spiral(t * 1.15 - 0.15)),
      (t) => [0.026 - 0.022 * t, tint(leaf, 0.29 + t), 0.03 + 0.17 * t * t, 0.047 * t * t],
      [4, 7, 12][detail],
      8,
      0.21,
    )
    for (let j = 0; j < 10; j++) {
      const u = 0.117 + 0.087 * j + i * 0.035
      const p = spiral(u)
      const a = i * PI + u * 11.65
      const h = 0.092 + 0.031 * sin(j * 1.182)
      const size = 0.024 + 0.013 * sin(u * TAU)
      const flex = 0.047 * u * u
      const root = raised(p, 0.038, a, 0.009)
      const path = arc([4, 8, 16][detail], (t) =>
        raised(p, 0.074 * sin(t * 1.89), a, h * (0.35 * sin(t * PI) - 0.87 * t)),
      )
      m.tube(
        path,
        (t) => {
          const r = 0.001 + size * sin(t * PI) ** 0.76 * (0.44 + 0.55 * t)
          const c = mix(leaf, amber, min(1, 1.82 * t))
          return [r, mix(c, pale, t ** 4), 0.04 + 0.72 * t, flex + t * 0.012]
        },
        [3, 6, 11][detail],
        9,
        0.83,
      )
      if (!detail) continue
      const end = path[path.length - 1]
      m.tube(
        arc(detail === 2 ? 16 : 7, (t) => raised(end, 0.019 * t, a + sin(t * 5), -0.084 * t)),
        (t) => [0.0022 * (1.05 - t), pale, 0.64 + t * 0.95, flex + 0.012 + t * t * 0.024],
        detail === 2 ? 5 : 3,
        4,
        0.87,
      )
      if (detail === 2) {
        for (const side of [-1, 1]) blade(m, 1, root, a + side * 0.86, 0.109, 0.017, 0.74, leaf, amber, flex)
      } else {
        blade(m, 0, root, a + 0.86, 0.109, 0.017, 0.74, leaf, amber, flex)
      }
    }
  }
}

// Overlapping scroll corals form a second layer at the foot of older colonies.
// Fluted ridges split as they grow, ending in a pale band of living tissue.
function shelf(m, detail, { coral, petal, amber, pearl }) {
  const sides = [10, 30, 56][detail]
  const plates = [2, 3, 5][detail]
  const base = mix(coral, petal, 0.37)
  for (let i = 0; i < plates; i++) {
    const a = i * 2.4
    const radius = 0.64 - 0.086 * i
    const y = 0.13 + i * 0.087
    const warm = 0.39 + 0.36 * sin(5 * a)
    const edge = mix(mix(coral, amber, warm), pearl, 0.18)
    let row = null
    function lip(r, h, color, glow) {
      row = m.row(row, sides, (v) => {
        const theta = v * TAU
        const wave = 0.14 * sin(theta * 5 + a) + 0.066 * cos(theta * 9 + 1.6 * a) + 0.19 * sin(theta * 2 + a)
        const spread = radius * r * (1 + wave * 0.68)
        const height = y + h + wave * spread * 0.54
        const c = tint(color, 0.81 + 0.17 * cos(13 * theta + 0.91 * r))
        m.vertex(
          0.16 * cos(a) + spread * cos(theta),
          height,
          0.16 * sin(a) + spread * sin(theta),
          c,
          glow,
          0.006 * r * r,
          v,
          r,
          32,
          0.51,
        )
      })
    }
    lip(0.31, -y - 0.21, tint(base, 0.12), 0.015)
    lip(0.62, -0.017, tint(base, 0.28), 0.041)
    if (detail) lip(0.94, 0.1, base, 0.13)
    lip(1, 0.14, edge, 0.58)
    if (detail === 2) lip(0.989, 0.156, edge, 0.7)
    lip(0.91, 0.128, mix(base, edge, 0.23), 0.16)
    if (detail) lip(0.58, 0.028, tint(base, 0.6), 0.084)
    lip(0, 0.04, tint(base, 0.24), 0.04)
  }
}

export const forms = { fan, kelp, tower, crown, bell, grass, shard, helix, shelf }

export function buildGrowth(form, detail, colors) {
  if (form === 'fan') return fan(detail, colors)
  const model = new Colony()
  forms[form](model, detail, colors)
  return model.finish()
}
