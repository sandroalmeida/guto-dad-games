import { sides, ink, mix, TAU, clamp } from './form.js'
import { eyes, fan, streamer, midnight, opal, gold, cyan } from './parts.js'

const profiles = {
  petal: [0x7e2353, 0xff968e, 0.144, 0.315],
  gleam: [0x024558, 0xfbb345, 0.098, 0.35],
  dart: [0x151862, 0x5bd9ff, 0.052, 0.257],
  frost: [0x12385d, 0xbbf6ff, 0.119, 0.311],
}

// Countershading is interrupted by the lateral-line organ and the soft
// bars of darker pigment which break up a school when viewed from above.
function bands(scale, light, id) {
  return (u, v) => {
    const h = Math.cos(v * TAU)
    const rhythm = (id === 'petal' ? 32 : 49) * u + 3.1 * h
    const stripe = clamp(0.71 * Math.cos(rhythm) + 0.37 * Math.cos(rhythm * 1.7))
    const color = mix(scale, light, 0.172 + 0.66 * clamp(-h - 0.035))
    return mix(color, midnight, stripe * 0.48)
  }
}

function cheek(g, body, s, col, n = 9) {
  const lip = (t) => body(0.022 + 0.17 * t, s * (0.324 - 0.026 * t))
  const gills = (t) => body(0.354 + 0.061 * Math.sin(3.14 * t), s * (0.153 + 0.204 * t))
  g.tube(lip, (t) => 0.0033 * Math.sin(Math.PI * t), midnight, n, 4)
  g.tube(gills, (t) => 0.0037 * Math.sin(Math.PI * t), midnight, n, 4)
  g.tube(
    (t) => body(0.367 + 0.061 * Math.sin(3.14 * t), s * (0.153 + 0.204 * t)),
    (t) => 0.0021 * Math.sin(Math.PI * t),
    col,
    n,
    4,
  )
  g.tube(
    (t) => body(0.398 + 0.48 * t, s * (0.242 + 0.016 * Math.sin(t * 6.2))),
    (t) => 0.0038 * Math.sin(t * Math.PI),
    col,
    n + 2,
    4,
  )
}

export function fish(g, id) {
  const [dark, accent, h, nose] = profiles[id]
  const scale = ink(dark),
    light = ink(accent, 0.64),
    veil = ink(accent, 0.32, 0.4)
  const body = g.body(
    [
      [nose, 0, 0, -0.002],
      [nose * 0.92, 0.038, h * 0.24, 0.002],
      [nose * 0.702, 0.073, h * 0.74, 0.004],
      [nose * 0.341, 0.088, h, 0.008],
      [0, 0.076, 0.943 * h, 0.006],
      [-0.134, 0.045, 0.54 * h, 0.002],
      [-0.249, 0.019, 0.21 * h, 0],
      [-0.31, 0, 0, 0.009],
    ],
    bands(scale, light, id),
    17,
    12,
  )
  eyes(g, 0.07, h * 0.21, nose * 0.69, 0.021, id === 'frost' ? cyan : gold, 6)
  for (const s of sides) {
    cheek(g, body, s, light, 6)
    const tip = id === 'dart' ? -0.673 : -0.477
    const ht = id === 'dart' ? 0.066 : 0.144
    const edge = [
      [0, 0.009 * s, -0.228],
      [0, ht * s * 0.52, -0.34],
      [0, ht * s, tip],
    ]
    fan(
      g,
      edge,
      [
        [0, 0, -0.267],
        [0, 0, -0.362],
        [0, ht * s, tip],
      ],
      light,
      veil,
      7,
      4,
    )
    if (id === 'petal') {
      for (let i = 0; i < 3; i++) {
        const x = 0.399 - 0.082 * i,
          y = 0.16 - 0.127 * i,
          z = 0.058 - 0.13 * i
        const leaf = (t) => [
          s * (0.069 + x * Math.sin(t * Math.PI * 0.692)),
          y * t + 0.046 * Math.sin(Math.PI * t),
          z * t + 0.128 * (1 - t),
        ]
        fan(
          g,
          leaf,
          [[s * 0.063, 0, 0.038], [s * x * 0.67, y * 0.5 - 0.05, z * 0.67 - 0.143], leaf(1)],
          light,
          veil,
          8,
          4,
        )
      }
    } else {
      fan(
        g,
        [
          [s * 0.056, 0, 0.121],
          [s * 0.155, 0.017, 0.02],
          [s * 0.191, 0.022, -0.104],
        ],
        [
          [s * 0.052, 0, 0.023],
          [s * 0.132, 0.001, -0.052],
          [s * 0.191, 0.022, -0.104],
        ],
        scale,
        veil,
        5,
        3,
      )
    }
    if (id === 'frost') {
      const crest = g.fin(
        (u) => [0, s * (0.054 + 0.057 * Math.sin(3 * u)), 0.173 - u * 0.369],
        (u) => [s * 0.017, s * (0.233 - 0.121 * u), 0.015 - u * 0.321],
        veil,
        13,
        3,
      )
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6
        g.tube(
          (u) => crest(t, u * 1.2),
          (u) => 0.011 * (1 - u),
          light,
          3,
          4,
        )
      }
    }
    if (id === 'dart')
      streamer(
        g,
        [
          [0, 0, -0.241],
          [s * 0.038, 0, -0.531],
          [s * 0.057, 0.019, -0.773],
        ],
        0.0057,
        cyan,
        opal,
        11,
      )
  }
  if (id === 'gleam') {
    g.fin(
      [
        [0, h * 0.81, 0.142],
        [0, h * 1.72, -0.016],
        [0, h * 0.27, -0.189],
      ],
      [
        [0, h * 0.71, 0.121],
        [0, h * 0.73, -0.05],
        [0, h * 0.22, -0.189],
      ],
      light,
      9,
      3,
    )
  }
}

export function veiltail(g) {
  const aubergine = ink(0x461650),
    pink = ink(0xf55b7c, 0.6),
    haze = ink(0xac46e4, 0.28, 0.34)
  const body = g.body(
    [
      [0.35, 0, 0],
      [0.317, 0.041, 0.039],
      [0.24, 0.084, 0.115],
      [0.12, 0.072, 0.172],
      [-0.025, 0.051, 0.1],
      [-0.142, 0.022, 0.047],
      [-0.232, 0, 0],
    ],
    bands(aubergine, pink, 'veiltail'),
    27,
    20,
  )
  eyes(g, 0.079, 0.017, 0.245, 0.021, gold, 11)
  for (const s of sides) {
    cheek(g, body, s, pink, 15)
    for (let i = 0; i < 7; i++) {
      const h = 0.444 - 0.047 * i,
        z = -0.283 - 0.056 * i,
        x = 0.048 + 0.087 * Math.sin(i * 0.64)
      const w = 0.141 + 0.024 * Math.sin(2 * i)
      const tail = [
        [0.018 * s, 0.07 * s, 0.139 - i * 0.013],
        [s * x * 0.68, s * h * 0.94, -0.065],
        [x * s, s * h, -0.197],
        [s * x * 0.6, s * h * 0.74, z],
      ]
      const base = [
        [0, 0.024 * s, 0.12 - i * 0.024],
        [s * x * 0.55, s * (h * 0.74 - w * 0.36), -0.056],
        [x * s * 0.77, s * h * 0.64, -0.183],
        [s * x * 0.44, s * h * 0.51, z],
      ]
      const flap = g.fin(
        tail,
        base,
        (u, v) => mix(pink, haze, 0.35 * u + 0.56 * v),
        17,
        6,
        true,
        (u, v) => u * u * (0.64 + v * 0.42),
      )
      g.tube(
        (t) => flap(t, 0),
        (u) => 0.0037 * (1 - u),
        (t) => mix(pink, gold, t),
        18,
        4,
        (u) => 0.64 * u * u,
      )
    }
    streamer(
      g,
      [
        [s * 0.063, 0.053, 0.24],
        [s * 0.172, 0.052, 0.206],
        [s * 0.236, 0.131, -0.039],
        [s * 0.254, 0.167, -0.326],
      ],
      0.006,
      pink,
      opal,
    )
  }
}
