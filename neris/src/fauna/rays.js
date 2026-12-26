import { ink, curve, sides, mix, clamp, TAU, tissue } from './form.js'
import { eyes, streamer, midnight } from './parts.js'

const night = ink(0x06142d),
  cobalt = ink(0x10376c),
  lapis = ink(0x2566a8)
const tide = ink(0x278aab, 0.21),
  ice = ink(0x77e2ff, 0.85),
  glow = ink(0x16dff5, 1.08)
const amethyst = ink(0x655596, 0.18, 0.61),
  mist = ink(0x4acced, 0.31, 0.32)
const silk = ink(0x48c9d8, 0.49),
  pearl = ink(0x90c3bf, 0.058),
  amber = ink(0xffa83e, 1.1)
const bell = (x) => Math.exp(-x * x)

// A deep keeled rostrum blending into a broad thorax. Each station gives
// length, half-beam, height and elevation of the local centreline.
const section = curve([
  [0.527, 0, 0, -0.058],
  [0.52, 0.022, 0.018, -0.052],
  [0.493, 0.052, 0.041, -0.036],
  [0.447, 0.08, 0.066, -0.018],
  [0.383, 0.104, 0.085, -0.003],
  [0.301, 0.121, 0.097, 0.006],
  [0.22, 0.13, 0.108, 0.009],
  [0.153, 0.134, 0.113, 0.01],
  [0.075, 0.128, 0.109, 0.014],
  [-0.017, 0.115, 0.099, 0.01],
  [-0.091, 0.093, 0.082, 0.003],
  [-0.166, 0.067, 0.063, -0.007],
  [-0.228, 0.047, 0.046, -0.012],
  [-0.289, 0.033, 0.031, -0.012],
  [-0.34, 0.028, 0.026, -0.006],
  [-0.394, 0.043, 0.017, 0],
  [-0.438, 0.027, 0.008, 0.009],
  [-0.455, 0, 0, 0.014],
])
function jaw(u) {
  return 0.304 - 0.021 * Math.sin(6 * u) - 0.026 * clamp((u - 0.224) * 6)
}

// Displace the same skin for the nostril, orbit, cheek, lips and ventral folds.
// This keeps the silhouette and shadows intact when seen from beneath.
function mantle(u, v) {
  const [z, xRadius, yRadius, y] = section(u)
  const latitude = Math.abs(v > 0.5 ? 1 - v : v)
  const distance = latitude - jaw(u)
  const mouth = bell((u - 0.103) / 0.188)
  const muscle = bell((u - 0.35) / 0.228)
  const ribs = bell((u - 0.39) / 0.134) * bell((latitude - 0.314) / 0.064)
  const ridge = latitude - 0.215 + 0.046 * Math.sin(9 * u)
  const orbit = bell((u - 0.246) / 0.032) * bell((latitude - 0.246) / 0.023)
  const pleats = clamp(distance * 25) * muscle
  let relief = 1 + 0.018 * bell(ridge / 0.023) * muscle - 0.062 * orbit
  relief += mouth * (0.021 * bell((distance - 0.015) / 0.013) - 0.048 * bell(distance / 0.009))
  relief += 0.046 * muscle * bell((latitude - 0.169) / 0.062)
  relief += 0.034 * ribs * Math.sin(133 * (u + 0.49 * latitude))
  relief += 0.011 * pleats * Math.cos((latitude - 0.3) * TAU * 43)
  return [Math.sin(TAU * v) * xRadius * relief, y + yRadius * relief * Math.cos(TAU * v), z]
}
function hide(u, v) {
  const lat = Math.min(v, 1 - v)
  const mouth = lat - jaw(u),
    edge = bell(mouth / 0.009)
  const throat = clamp((mouth - 0.002) * 24) * clamp((0.767 - u) * 5.4)
  let c = mix(night, cobalt, 0.22 + 0.45 * bell((lat - 0.18) / 0.061) + 0.17 * Math.cos(52 * u + 37 * lat))
  c = mix(c, lapis, 0.22 * bell((lat - 0.221) / 0.012))
  c = mix(c, pearl, throat * (0.85 - 0.19 * clamp(u * 2)))
  return mix(c, midnight, edge * clamp((0.393 - u) * 7))
}

function face(g, s) {
  // The almond-shaped eye hugs its socket, its long axis tilted toward the brow.
  const socket = (u, v, offset) => {
    const x = u * 2 - 1
    const lat = 0.244 - 0.0041 * x - (v - 0.5) * 0.0269 * (1 - x * x)
    const p = mantle(0.246 + x * 0.018, s * lat)
    p[0] += s * offset
    return p
  }
  g.surface(
    (u, v) => socket(u, v, 0.0036 + 0.0035 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)),
    amber,
    20,
    10,
    false,
    false,
    0,
    tissue.eye,
  )
  for (const d of sides) {
    g.surface(
      (u, v) => {
        const p = socket(u, d > 0 ? 1 : 0, 0.0037 - 0.006 * v * v)
        p[1] += d * 0.0071 * v * Math.sin(Math.PI * u)
        return p
      },
      (u, v) => mix(midnight, cobalt, 0.67 * bell((v - 0.44) / 0.31)),
      19,
      4,
    )
    // Delicate raised folds run around the back of the eye.
    g.tube(
      (t) => {
        const p = mantle(0.201 + 0.152 * t, s * (0.251 + 0.013 * d + 0.006 * Math.cos(5 * t) - 0.023 * t))
        p[0] += s * 0.0006
        return p
      },
      (t) => 0.0008 * Math.sin(Math.PI * t),
      d > 0 ? tide : cobalt,
      26,
      5,
    )
  }
  // Mouth crease, with a paler line of reflected light on the lower lip.
  for (const d of sides) {
    const edge = (t) => {
      const u = 0.002 + t * 0.316
      const p = mantle(u, s * (jaw(u) + 0.0037 * d))
      p[0] += s * 0.00144 * Math.sin(Math.PI * t)
      return p
    }
    g.tube(edge, (t) => 0.00191 * Math.sin(Math.PI * t) ** 0.48, d === 1 ? ink(0x6ca29b) : night, 39, 5)
  }
  // Crescent-shaped gill covers sweep back into the pectorals. A sliver of
  // luminous tissue is visible beneath each overlap.
  for (let i = 0; i < 5; i++) {
    const a = 0.347 + 0.031 * i
    const fold = g.surface(
      (u, v) => {
        const lift = Math.sin(u * Math.PI)
        const p = mantle(
          a - 0.023 * u + 0.027 * lift - 0.027 * v * lift,
          s * (0.25 + 0.157 * u + 0.018 * v * lift),
        )
        p[0] += s * (0.0111 * lift * (1 - v) - 0.0015)
        p[1] -= 0.0031 * lift * (1 - v)
        return p
      },
      (u, v) =>
        mix(
          mix(night, pearl, clamp(u - 0.17)),
          tide,
          (0.16 + 0.71 * bell((v - 0.23) / 0.24)) * Math.sin(Math.PI * u),
        ),
      19,
      5,
    )
    g.tube(
      (t) => fold(t, 0.054),
      (t) => 0.0019 * Math.sin(Math.PI * t),
      (t) => mix(cobalt, glow, Math.sin(Math.PI * t) ** 2),
      18,
      4,
    )
  }
}

function sail(g, s) {
  // A closed airfoil with a rounded shoulder and a thin, ruffled trailing edge.
  const front = curve([
    [0.061, 0.019, 0.33],
    [0.161, 0.027, 0.245],
    [0.271, 0.076, 0.164],
    [0.368, 0.131, 0.049],
    [0.426, 0.143, -0.091],
    [0.483, 0.104, -0.201],
    [0.523, 0.083, -0.251],
  ])
  const back = curve([
    [0.057, 0.008, -0.172],
    [0.174, 0.033, -0.122],
    [0.264, 0.079, -0.108],
    [0.352, 0.106, -0.112],
    [0.413, 0.115, -0.161],
    [0.47, 0.099, -0.221],
    [0.523, 0.083, -0.251],
  ])
  const foil = (u, v) => {
    const angle = TAU * v
    const f = 0.5 - 0.5 * Math.cos(angle)
    const [x, y, z] = mix(front(u), back(u), f)
    const bulge = 0.044 * (1 - u) ** 1.89 * (1 - 0.71 * f) * Math.sin(angle)
    const ripple = (0.004 * Math.sin(28 * u + 5 * f) + 0.002 * Math.sin(51 * u)) * f
    return [
      s * x,
      y + bulge + 0.037 * (1 - u) * Math.sin(Math.PI * f) + ripple,
      z + 0.012 * f * f * Math.sin(31 * u) * (1 - u),
    ]
  }
  g.surface(
    foil,
    (u, v) => {
      const chord = 2 * Math.min(v, 1 - v)
      const ridge = 0.12 + 0.19 * Math.sin(9 * u - 4 * chord) + 0.34 * chord
      const rim = bell(chord / 0.086) * (0.29 + u * 0.65)
      const base = mix(night, cobalt, clamp(ridge + 0.24))
      return mix(mix(base, lapis, clamp(chord * 0.48 + u * 0.36)), ice, rim)
    },
    48,
    30,
    true,
    false,
    0,
    tissue.sail,
  )
  const veil = (u, v) => {
    const [x, y, z] = foil(u, 0.5)
    const width = (0.072 + 0.106 * (1 - u) + 0.022 * Math.cos(29 * u)) * (1 - u ** 3)
    return [
      x + s * v * (0.036 - 0.025 * u),
      y - 0.023 * v - 0.023 * v * v * Math.sin(16 * u + 0.6),
      z - v * width,
    ]
  }
  g.surface(
    veil,
    (u, v) => mix(amethyst, mist, v),
    48,
    9,
    false,
    true,
    (u, v) => v * v * 0.45,
    tissue.sail,
  )
  // Fan rays continue into a few long filaments after the webbing ends.
  for (let i = 0; i < 7; i++) {
    const u = 0.087 + i * 0.123
    const strand = (t) => {
      if (t < 0.44) return veil(u, t / 0.44)
      const [x, y, z] = veil(u, 1),
        k = (t - 0.44) / 0.56
      return [
        x + s * 0.019 * k,
        y - 0.06 * k + 0.026 * Math.sin(k * 5.4 + i) * k,
        z - k * (0.069 + 0.064 * (1 - u) + 0.035 * Math.sin(2 * i)),
      ]
    }
    g.tube(
      strand,
      (t) => 0.0017 * (1 - 0.91 * t),
      (t) => mix(tide, ice, t),
      24,
      4,
      (t) => (t < 0.44 ? (t / 0.44) ** 2 * 0.45 : 0.45 + (t - 0.44) * 0.86),
      tissue.tendril,
    )
  }
}

function fringe(g, s) {
  // Free gill streamers hang under the throat. Their webs narrow first,
  // leaving the flexible light-bearing tips to trail in the slipstream.
  for (let i = 0; i < 6; i++) {
    const u = 0.265 + 0.039 * i
    const root = mantle(u, s * (0.373 - 0.009 * i))
    const height = 0.096 + 0.033 * Math.sin(0.82 * i + 0.3)
    const reach = 0.209 + 0.033 * i
    const thread = (t) => [
      root[0] + s * (0.144 * t + 0.041 * Math.sin(6.1 * t + i) * t),
      root[1] - height * Math.sin(2.46 * t) - 0.026 * t * Math.sin(8 * t + i) + 0.014 * clamp(1 - t / 0.56),
      root[2] - reach * t ** 1.23,
    ]
    g.surface(
      (u, v) => {
        const p = thread(u * 0.56)
        p[0] -= s * v * (1 - u) * 0.024
        p[1] += v * (1 - u) * 0.024
        p[2] -= v * (1 - u) * (0.05 + 0.042 * u)
        return p
      },
      (u, v) => mix(silk, amethyst, 0.37 * v + 0.46 * u),
      13,
      5,
      false,
      true,
      (u) => 0.93 * (u * 0.56) ** 2,
      tissue.fin,
    )
    g.tube(
      thread,
      (t) => 0.0035 * (1 - t) ** 1.08 + 0.00056,
      (t) => mix(tide, glow, t),
      28,
      5,
      (t) => 0.93 * t * t,
      tissue.tendril,
    )
  }
  // A smaller stabilizer under each wing, swept backwards like a swallowtail.
  const start = [
    [s * 0.1, -0.017, 0.202],
    [s * 0.169, -0.029, 0.122],
    [s * 0.217, -0.048, 0.019],
    [s * 0.254, -0.129, -0.126],
  ]
  const end = [
    [s * 0.092, -0.006, -0.051],
    [s * 0.141, -0.043, -0.045],
    [s * 0.213, -0.069, -0.063],
    start[3],
  ]
  g.fin(
    start,
    end,
    (u, v) => mix(cobalt, amethyst, 0.55 * u + 0.45 * v),
    20,
    8,
    true,
    (u, v) => 0.36 * v * u,
  )
}

function fluke(g, s) {
  const outer = curve([
    [0, -0.008, -0.283],
    [s * 0.081, 0.012, -0.346],
    [s * 0.177, 0.046, -0.383],
    [s * 0.238, 0.073, -0.493],
  ])
  const inner = curve([
    [0, 0.013, -0.434],
    [s * 0.062, 0.014, -0.457],
    [s * 0.153, 0.026, -0.457],
    [s * 0.238, 0.073, -0.493],
  ])
  g.surface(
    (u, v) => {
      const p = mix(outer(u), inner(u), 0.5 - 0.5 * Math.cos(v * TAU))
      p[1] += 0.022 * (1 - u) * Math.sin(v * TAU)
      return p
    },
    (u, v) => mix(cobalt, lapis, clamp(0.49 + 0.31 * Math.sin(14 * u + v * 11))),
    22,
    16,
    true,
    false,
    0,
    tissue.sail,
  )
}

export function aurora(g) {
  g.surface(mantle, hide, 84, 80, true, false, 0, tissue.mantle)
  for (const s of sides) {
    face(g, s)
    sail(g, s)
    fringe(g, s)
    fluke(g, s)
  }
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = mantle(0.269 + i * 0.081, 0)
    const h = (0.068 - i * 0.007) * (1 + 0.22 * Math.cos(i * 1.72))
    const tip = [x, y + h, z - 0.144]
    g.fin(
      [[0, y - 0.015, z], [0, y + 0.004, z - 0.057], [0, y + h * 0.41, z - 0.091], tip],
      [[0, y - 0.048, z - 0.134], [0, y - 0.013, z - 0.103], [0, y + h * 0.28, z - 0.121], tip],
      (u, v) => mix(cobalt, tide, 0.32 * u + 0.5 * bell(v / 0.21)),
      12,
      6,
      false,
    )
  }
}

export function kite(g) {
  const copper = ink(0xbc5427),
    blood = ink(0x521631),
    honey = ink(0xffbf54, 0.83)
  // A single continuous disk from head to wingtip, with a central keel
  // and paired whip tails. The bright copper leading edge is heat sensitive.
  const leading = curve([
    [0, 0.012, 0.312],
    [0.137, 0.019, 0.206],
    [0.31, 0.043, 0.127],
    [0.447, 0.061, 0.061],
    [0.531, 0.039, -0.052],
  ])
  const trailing = curve([
    [0, 0.004, -0.179],
    [0.124, -0.014, -0.136],
    [0.285, 0.03, -0.089],
    [0.436, 0.043, -0.057],
    [0.531, 0.039, -0.052],
  ])
  for (const s of sides) {
    const disk = g.surface(
      (u, v) => {
        const [x, y, z] = mix(leading(u), trailing(u), 0.5 - 0.5 * Math.cos(TAU * v))
        const thickness = 0.013 * (1 - u) + 0.056 * bell(u / 0.205)
        return [s * x, y + thickness * Math.sin(TAU * v) + 0.011 * u * Math.cos(8 * u + 2 * v), z]
      },
      (u, v) =>
        mix(
          mix(blood, copper, 0.44 + 0.29 * Math.cos(24 * u - 6 * v)),
          honey,
          bell(Math.min(v, 1 - v) / 0.064),
        ),
      32,
      18,
      true,
      false,
      0,
      tissue.sail,
    )
    for (let i = 0; i < 5; i++) {
      const a = 0.083 + 0.024 * i
      g.tube(
        (t) => disk(a + 0.034 * t, 0.829 - 0.182 * t),
        (t) => 0.0029 * Math.sin(Math.PI * t),
        midnight,
        9,
        4,
      )
    }
    streamer(
      g,
      [
        [s * 0.026, 0, -0.089],
        [s * 0.027, 0, -0.238],
        [s * 0.032, 0.016, -0.46],
        [s * 0.044, -0.013, -0.651],
      ],
      0.011,
      copper,
      honey,
      24,
    )
  }
  eyes(g, 0.064, 0.049, 0.153, 0.015, honey, 10)
}
