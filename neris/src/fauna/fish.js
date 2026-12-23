import { sides, ink, mix, TAU } from './form.js'
import { eyes, fan, skin, streamer, midnight, opal, gold, cyan } from './parts.js'

const profiles = {
  petal: [0xd04582, 0xff98a2, 0.168, 0.31],
  gleam: [0x07807d, 0xffc33b, 0.097, 0.35],
  dart: [0x3331a0, 0x62ffff, 0.054, 0.24],
  frost: [0x2771bb, 0xc4f6ff, 0.13, 0.32],
}

export function fish(g, id) {
  const [dark, accent, h, nose] = profiles[id]
  const scale = ink(dark),
    light = ink(accent, 0.8),
    mist = ink(accent, 0.65, 0.34)
  const body = g.body(
    [
      [nose, 0, 0],
      [nose * 0.85, 0.061, h * 0.55],
      [nose * 0.49, 0.085, h],
      [0, 0.072, 0.93 * h],
      [-0.18, 0.047, 0.52 * h],
      [-0.287, 0.021, 0.28 * h],
      [-0.304, 0, 0],
    ],
    skin(scale, light),
    14,
    10,
  )
  eyes(g, 0.071, h * 0.23, nose * 0.63, 0.025, id === 'frost' ? cyan : gold, 6)
  for (const s of sides) {
    const tip = id === 'dart' ? -0.71 : -0.49
    const ht = id === 'dart' ? 0.073 : 0.16
    const edge = [
      [0, 0.025 * s, -0.22],
      [0, ht * s, -0.397],
      [0, ht * s, tip],
    ]
    fan(
      g,
      edge,
      [
        [0, 0, -0.26],
        [0, 0, -0.38],
        [0, ht * s, tip],
      ],
      light,
      mist,
      7,
      3,
    )
    g.tube(
      edge,
      (t) => 0.011 * (1 - t),
      light,
      7,
      4,
      (t) => t * 0.24,
    )
    g.tube((t) => body(0.16 + t * 0.71, 0.25 * s), 0.01, light, 11, 4)
    if (id === 'petal') {
      for (let i = 0; i < 3; ++i) {
        const x = 0.435 - 0.089 * i,
          y = 0.23 - i * 0.175,
          z = 0.19 - 0.21 * i
        const leaf = (t) => [s * (0.04 + x * Math.sin(t * Math.PI * 0.81)), y * t, z * t + 0.124 * (1 - t)]
        fan(
          g,
          leaf,
          [[0.05 * s, 0, 0.012], [s * x * 0.5, y * 0.5 - 0.05, z * 0.67 - 0.132], leaf(1)],
          light,
          mist,
          9,
          4,
        )
        g.tube(leaf, (t) => 0.008 * (1 - t), light, 9, 4)
      }
    } else {
      fan(
        g,
        [
          [s * 0.04, 0, 0.12],
          [s * 0.19, 0.01, 0.024],
          [s * 0.21, 0.021, -0.075],
        ],
        [
          [s * 0.04, 0, 0.008],
          [s * 0.16, 0, -0.042],
          [s * 0.21, 0.021, -0.075],
        ],
        scale,
        mist,
        5,
        2,
      )
    }
    if (id === 'frost')
      for (let i = 0; i < 7; i++) {
        const z = 0.145 - i * 0.046
        g.tube(
          [
            [0, h * 0.5 * s, z],
            [0.014 * s, (0.33 - 0.019 * i) * s, z - 0.134],
          ],
          (u) => 0.024 * (1 - u),
          light,
          3,
          4,
        )
      }
    if (id === 'dart')
      streamer(
        g,
        [
          [0, 0, -0.26],
          [s * 0.036, 0, -0.53],
          [s * 0.057, 0.019, -0.78],
        ],
        0.008,
        cyan,
        opal,
        10,
      )
  }
  if (id === 'gleam') g.oval([0, h * 0.45, 0.02], [0.041, 0.11, 0.092], gold, 6)
}

export function veiltail(g) {
  const aubergine = ink(0x632b82),
    pink = ink(0xf85d92, 0.79),
    haze = ink(0xd256ef, 0.33, 0.26)
  g.body(
    [
      [0.35, 0, 0],
      [0.32, 0.059, 0.068],
      [0.24, 0.084, 0.15],
      [0.12, 0.061, 0.19],
      [-0.027, 0.051, 0.111],
      [-0.189, 0.02, 0.036],
      [-0.225, 0, 0],
    ],
    skin(aubergine, pink),
  )
  eyes(g, 0.078, 0.017, 0.259, 0.027, gold, 12)
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const h = 0.444 - 0.043 * i,
        z = -0.25 - 0.056 * i,
        x = 0.068 + 0.11 * Math.sin(i * 0.64)
      const tail = [
        [0.02 * s, 0.087 * s, 0.189],
        [s * x * 0.68, s * h * 0.86, -0.055],
        [x * s, s * h, -0.19],
        [s * x * 0.6, s * h * 0.74, z],
      ]
      fan(
        g,
        tail,
        [
          [0, 0.024 * s, 0.18],
          [s * x * 0.55, s * h * 0.54, -0.056],
          [x * s * 0.77, s * h * 0.64, -0.183],
          [s * x * 0.44, s * h * 0.45, z],
        ],
        pink,
        haze,
      )
      streamer(g, tail, 0.004, aubergine, gold)
    }
    streamer(
      g,
      [
        [s * 0.06, 0, 0.299],
        [s * 0.178, 0.059, 0.25],
        [s * 0.27, 0.162, -0.012],
        [s * 0.29, 0.187, -0.35],
      ],
      0.009,
      pink,
      opal,
    )
  }
}
