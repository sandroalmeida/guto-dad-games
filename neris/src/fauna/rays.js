import { ink, curve, sides, mix, clamp, TAU } from './form.js'
import { dots, eyes, fan, skin, streamer, midnight, opal, gold, cyan } from './parts.js'

function sail(g, s) {
  // Thick arched leading edge tapering to a scalloped membrane.
  const prow = curve([
    [0.05, 0.016, 0.34],
    [0.18, 0.042, 0.28],
    [0.335, 0.073, 0.18],
    [0.46, 0.08, 0.04],
    [0.5, 0.104, -0.105],
  ])
  const stern = curve([
    [0.05, 0, -0.201],
    [0.18, 0.03, -0.1],
    [0.33, 0.043, -0.064],
    [0.44, 0.072, -0.069],
    [0.5, 0.104, -0.105],
  ])
  const wing = (u, v) => {
    const [x, y, z] = mix(prow(u), stern(u), v)
    return [x * s, y + 0.03 * (1 - u) * Math.sin(Math.PI * v), z + 0.016 * Math.sin(8 * Math.PI * u) * v * v]
  }
  const edge = ink(0x173474),
    deep = ink(0x12356c),
    sea = ink(0x14889b, 0.21)
  const violet = ink(0x9a67f8, 0.42, 0.73)
  g.surface(wing, (u, v) => mix(mix(deep, sea, Math.sin(u * 11 + v * 5) * 0.25 + 0.45), edge, v), 36, 10)
  g.tube(
    (u) => wing(u, 0),
    (u) => 0.034 * (1 - u) ** 1.4 + 0.001,
    (u) => mix(deep, cyan, u ** 3),
    28,
    9,
  )
  g.tube(
    (u) => wing(u, 1),
    (u) => 0.003 * (1 - u) + 0.0007,
    (u) => mix(violet, cyan, u),
    40,
    5,
  )
  // Concentric chevrons, dot chains and pigment spots embedded in the sail.
  for (let i = 1; i <= 11; ++i) {
    const u = i / 12
    const path = (v) => wing(u - 0.047 * Math.sin(v * 4), v)
    g.tube(
      path,
      (v) => 0.001 + 0.006 * (1 - u) * (1 - v),
      (v) => mix(edge, sea, v),
      10,
      5,
    )
    if (i !== 1 && i !== 11) {
      for (const d of sides) {
        const stripe = (v) => {
          const [x, y, z] = path(v * 0.72 + 0.12)
          return [x, y + 0.0027 * d, z]
        }
        dots(
          g,
          stripe,
          6,
          (t) => (0.003 + 0.0018 * Math.sin(t * Math.PI)) * (1 - u * 0.64),
          i % 3 === 0 ? opal : cyan,
        )
      }
    }
    if (i % 2 === 1) {
      const [x, y, z] = wing(u, 0.96)
      const tail = [
        [x, y, z],
        [x + s * 0.016, y + 0.01, z - 0.06],
        [x + s * 0.005, y - 0.03, z - 0.12],
        [x + s * 0.026, y - 0.04, z - 0.17 - 0.04 * Math.sin(7 * u)],
      ]
      streamer(g, tail, 0.004, violet, cyan, 15, 0.35)
    }
  }
  // Translucent veils behind the load-bearing part of the wing.
  g.surface(
    (u, v) => {
      const [x, y, z] = wing(u, 1)
      return [
        x + s * v * 0.022,
        y - 0.04 * v * v,
        z - v * (0.12 + 0.045 * Math.sin(12 * Math.PI * u)) * (1 - u * 0.65),
      ]
    },
    (u, v) => mix(violet, ink(0x3decfa, 1, 0.12), v),
    44,
    6,
    false,
    true,
    (u, v) => v * v * 0.25,
  )
}

export function aurora(g) {
  const deep = ink(0x123866),
    sea = ink(0x117d96),
    pale = ink(0x8bdadd, 0.12)
  const plum = ink(0x9167ed, 0.4, 0.68)
  const body = g.body(
    [
      [0.448, 0, 0, -0.016],
      [0.421, 0.085, 0.067, -0.012],
      [0.35, 0.129, 0.094, 0.001],
      [0.24, 0.145, 0.116, 0.009],
      [0.1, 0.134, 0.112, 0.006],
      [-0.02, 0.109, 0.089, 0],
      [-0.157, 0.08, 0.064, -0.002],
      [-0.275, 0.041, 0.037, 0.01],
      [-0.39, 0.023, 0.023, 0.015],
      [-0.444, 0, 0, 0.028],
    ],
    (u, v) => {
      const h = Math.cos(TAU * v)
      const markings = Math.cos(40 * u + 3 * h) * 0.28 + 0.4
      return mix(mix(deep, sea, markings), pale, clamp(-h * 2.3 - 0.12))
    },
    54,
    38,
  )
  for (const s of sides) {
    sail(g, s)
    // Parallel grooves along the throat.
    for (let i = 0; i < 6; ++i) {
      g.tube(
        (t) => body(t * 0.48 + 0.025, 0.5 + s * (0.016 + i * 0.03)),
        (t) => 0.0018 * Math.sin(Math.PI * t),
        sea,
        19,
        4,
      )
    }
    // Segmented, glowing gills.
    for (let i = 0; i < 5; ++i) {
      const at = (t) => body(0.24 + i * 0.033 - 0.019 * Math.sin(t * 3), s * (0.125 + t * 0.245))
      g.tube(at, (t) => 0.0048 * Math.sin(Math.PI * t), midnight, 12, 6)
      g.tube(
        (t) => {
          const [x, y, z] = at(t)
          return [x + s * 0.0036, y, z]
        },
        (t) => 0.0026 * Math.sin(t * 3.14),
        cyan,
        12,
        5,
      )
    }
    // A deep mouth line, moustache-shaped sensory lobes, and streamers.
    g.tube((t) => body(0.015 + 0.19 * t, s * (0.49 - 0.189 * Math.sqrt(t))), 0.0028, midnight, 21, 5)
    const horn = [
      [s * 0.09, -0.02, 0.336],
      [s * 0.14, -0.004, 0.419],
      [s * 0.148, 0.042, 0.48],
      [s * 0.123, 0.062, 0.485],
    ]
    g.tube(
      horn,
      (t) => 0.024 * (1 - t) ** 0.68,
      (u) => mix(sea, pale, u),
      18,
      9,
    )
    g.tube(
      (t) => {
        const [x, y, z] = curve(horn)(t)
        return [x + s * 0.024 * (1 - t) ** 0.68, y, z]
      },
      0.0018,
      opal,
      18,
      5,
    )
    for (let i = 0; i < 3; ++i) {
      const x = 0.107 + i * 0.018
      streamer(
        g,
        [
          [s * 0.11, 0.028, 0.32],
          [s * x, 0.054, 0.28],
          [s * (x + 0.02), 0.1, 0.12],
          [s * (x + 0.05), 0.119, -0.02 - i * 0.039],
          [s * (x + 0.056), 0.09, -0.12 - 0.04 * i],
        ],
        0.0065,
        sea,
        cyan,
        24,
        0.51,
      )
    }
    // Light constellations on each side of the forehead and along the flanks.
    for (let i = 0; i < 3; ++i) {
      const path = (t) => body(0.052 + 0.79 * t, s * (0.026 + 0.039 * i + 0.012 * Math.sin(12 * t + i)))
      g.tube(path, (t) => 0.0015 * Math.sin(Math.PI * t), i === 0 ? cyan : sea, 35, 4)
      dots(g, path, 19, (t) => 0.002 + 0.0038 * Math.sin(Math.PI * t) ** 2, i === 2 ? opal : cyan)
    }
    const front = [
      [0, 0, -0.335],
      [s * 0.1, 0.026, -0.38],
      [s * 0.176, 0.056, -0.44],
      [s * 0.186, 0.069, -0.506],
    ]
    const trailing = [
      [0, 0.022, -0.44],
      [s * 0.055, 0.022, -0.438],
      [s * 0.128, 0.055, -0.478],
      [s * 0.186, 0.069, -0.506],
    ]
    const fin = g.fin(front, trailing, (u, v) => mix(deep, sea, u + v * 0.22), 16, 5, false)
    g.tube(
      (u) => fin(u, 0),
      (u) => 0.014 * (1 - u),
      (u) => mix(sea, cyan, u),
      15,
      6,
    )
    g.tube((u) => fin(u, 1), 0.002, cyan, 15, 4)
    for (let i = 0; i < 3; ++i) {
      const z = 0.237 - i * 0.152
      fan(
        g,
        [
          [0, 0.07, z],
          [s * 0.017, 0.147 - i * 0.022, z - 0.053],
          [s * 0.036, 0.183 - i * 0.022, z - 0.157],
        ],
        [
          [0, 0.05, z - 0.16],
          [s * 0.02, 0.097 - i * 0.022, z - 0.145],
          [s * 0.036, 0.183 - i * 0.022, z - 0.157],
        ],
        plum,
        cyan,
      )
    }
  }
  eyes(g, 0.116, 0.009, 0.356, 0.019, gold, 18)
  eyes(g, 0.128, 0.034, 0.316, 0.01, cyan, 10)
}

export function kite(g) {
  const coral = ink(0xe45928),
    red = ink(0x801538),
    hot = ink(0xffcd66, 1.5)
  g.body(
    [
      [0.326, 0, 0],
      [0.26, 0.09, 0.049],
      [0.12, 0.12, 0.066],
      [-0.09, 0.083, 0.059],
      [-0.18, 0.028, 0.021],
      [-0.24, 0, 0],
    ],
    skin(coral, gold),
  )
  for (const s of sides) {
    const path = g.fin(
      [
        [0, 0, 0.273],
        [s * 0.24, 0.04, 0.166],
        [s * 0.464, 0.048, 0.072],
        [s * 0.53, 0.071, -0.09],
      ],
      [
        [0, 0, -0.17],
        [s * 0.235, 0.051, -0.14],
        [s * 0.38, 0.047, -0.079],
        [s * 0.53, 0.071, -0.09],
      ],
      (u, v) => mix(red, coral, 0.57 + 0.4 * Math.cos(29 * u + 4 * v)),
      24,
      8,
      false,
    )
    g.tube(
      (t) => path(t, 0),
      (u) => 0.02 * (1 - u),
      gold,
      16,
      6,
    )
    g.tube((t) => path(t, 1), 0.003, hot, 16, 4)
    for (let i = 1; i < 6; i++) dots(g, (t) => path(0.16 * i, 0.2 + 0.69 * t), 4, 0.005, hot)
    streamer(
      g,
      [
        [0, 0, -0.1],
        [s * 0.027, 0, -0.24],
        [s * 0.04, 0.016, -0.46],
        [s * 0.031, 0, -0.646],
      ],
      0.014,
      coral,
      gold,
    )
  }
  eyes(g, 0.086, 0.023, 0.203, 0.018, hot, 9)
}
