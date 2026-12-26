import { sides, ink, mix, TAU, tissue, clamp } from './form.js'
import { dots, eyes, carapace, skin, midnight, gold, cyan } from './parts.js'

export function anchor(g) {
  const iron = ink(0x47596d),
    rust = ink(0x995533),
    horn = ink(0xd49d53)
  const body = g.body(
    [
      [0.397, 0, 0],
      [0.353, 0.141, 0.091],
      [0.207, 0.181, 0.142],
      [0.072, 0.19, 0.158],
      [-0.014, 0.159, 0.161],
      [-0.152, 0.109, 0.12],
      [-0.316, 0.057, 0.06],
      [-0.412, 0, 0],
    ],
    skin(iron, rust),
    24,
    20,
  )
  eyes(g, 0.144, 0.021, 0.331, 0.022, gold, 10)
  carapace(g, body, 7, 0.203, 0.821, iron, rust, 0.033)
  for (let i = 0; i < 7; i++) {
    const p = body(0.267 + i * 0.086, 0)
    const h = 0.128 - 0.013 * i
    g.tube(
      [p, [0, p[1] + h * 0.65, p[2] - 0.026], [0, p[1] + h, p[2] - 0.083]],
      (t) => 0.037 * (1 - t) ** 1.36,
      (t) => mix(iron, horn, t),
      8,
      8,
    )
  }
  for (const s of sides) {
    const snout = [
      [0.096 * s, -0.034, 0.281],
      [s * 0.148, -0.086, 0.362],
      [s * 0.134, -0.09, 0.458],
      [s * 0.099, -0.016, 0.508],
    ]
    g.tube(
      snout,
      (u) => 0.034 * (1 - u ** 1.5) * (1 + 0.045 * Math.cos(53 * u)),
      (u) => mix(rust, horn, u),
      21,
      9,
      0,
      tissue.enamel,
    )
    g.tube(
      (t) => body(0.002 + 0.217 * t, s * (0.317 - 0.029 * t)),
      (t) => 0.005 * Math.sin(Math.PI * t),
      midnight,
      16,
      4,
    )
    for (let i = 0; i < 3; i++) {
      const z = 0.21 - i * 0.146
      const x = 0.331 - i * 0.056
      const flipper = g.fin(
        [
          [s * 0.079, 0, z],
          [s * x * 0.94, -0.086, z - 0.023],
          [s * x, -0.141, z - 0.126],
        ],
        [
          [s * 0.049, 0, z - 0.158],
          [s * x * 0.78, -0.087, z - 0.145],
          [s * x, -0.141, z - 0.126],
        ],
        iron,
        12,
        5,
        false,
      )
      g.tube(
        (t) => flipper(t, 0),
        (u) => 0.028 * (1 - u),
        rust,
        11,
        7,
      )
      dots(
        g,
        (u) => flipper(u, 0.62),
        7,
        (t) => 0.0042 * Math.sin(Math.PI * t),
        gold,
      )
    }
    g.tube(
      [
        [0, 0, -0.283],
        [s * 0.127, 0.027, -0.383],
        [s * 0.155, 0.035, -0.474],
      ],
      (u) => 0.047 * (1 - u),
      horn,
      13,
      7,
    )
  }
}

export function pilgrim(g) {
  const teal = ink(0x0b4353),
    jade = ink(0x1c6f76, 0.11),
    belly = ink(0xb1cba5)
  const coral = ink(0xb53448, 0.16),
    pink = ink(0xff9c6a, 0.95)
  const body = g.body(
    [
      [0.511, 0, 0, -0.042],
      [0.474, 0.092, 0.057, -0.028],
      [0.36, 0.147, 0.122, 0],
      [0.204, 0.167, 0.144, 0.014],
      [0.037, 0.162, 0.134, 0.011],
      [-0.11, 0.132, 0.119, 0],
      [-0.246, 0.072, 0.076, -0.007],
      [-0.34, 0.036, 0.047, 0],
      [-0.446, 0, 0, 0.018],
    ],
    (u, v) => {
      const lat = Math.min(v, 1 - v)
      const bellyPatch = clamp((lat - 0.287) * 13)
      return mix(mix(teal, jade, 0.42 + 0.25 * Math.sin(19 * u + 33 * v)), belly, 0.65 * bellyPatch)
    },
    52,
    38,
    false,
    tissue.reef,
  )
  eyes(g, 0.13, -0.009, 0.409, 0.014, gold, 13)
  for (const s of sides) {
    g.tube((u) => body(0.022 + 0.268 * u, s * (0.314 - 0.036 * u)), 0.004, midnight, 16, 6)
    for (let i = 0; i < 4; i++) {
      const arch = (t) => body(0.286 + 0.029 * i + 0.042 * Math.sin(Math.PI * t), s * (0.236 + 0.172 * t))
      g.tube(
        arch,
        (t) => 0.005 * Math.sin(Math.PI * t),
        (t) => mix(teal, midnight, t),
        19,
        5,
      )
    }
    for (let i = 0; i < 5; i++) {
      const root = body(0.158 + 0.037 * i, s * (0.341 + 0.012 * i))
      g.tube(
        [
          root,
          [root[0] * 1.04, root[1] - 0.036, root[2] - 0.038],
          [root[0] * 0.98, root[1] - 0.056 - 0.015 * Math.sin(i), root[2] - 0.113 - 0.034 * Math.sin(2 * i)],
        ],
        (t) => 0.0021 * (1 - 0.91 * t),
        jade,
        13,
        4,
        (t) => 0.48 * t * t,
      )
    }
    for (let i = 0; i < 2; i++) {
      const z = 0.241 - 0.286 * i,
        w = 0.394 - 0.106 * i
      const paddle = g.fin(
        [
          [0.074 * s, 0, z],
          [0.244 * s, -0.049, z - 0.041],
          [s * w, -0.12, z - 0.217],
          [s * w * 0.98, -0.135, z - 0.303],
        ],
        [
          [0.067 * s, -0.014, z - 0.169],
          [0.188 * s, -0.068, z - 0.197],
          [s * w * 0.79, -0.126, z - 0.274],
          [s * w * 0.98, -0.135, z - 0.303],
        ],
        (u, v) => mix(teal, jade, 0.44 + 0.33 * Math.sin(v * 26 + u * 3)),
        20,
        9,
        false,
      )
      g.tube(
        (u) => paddle(u, 0),
        (u) => 0.029 * (1 - u),
        teal,
        21,
        6,
      )
      g.tube((u) => paddle(u, 1), 0.0031, jade, 18, 5)
      dots(
        g,
        (u) => paddle(u, 0.27),
        12,
        (t) => 0.0032 * Math.sin(Math.PI * t),
        gold,
      )
    }
    const fluke = g.fin(
      [
        [0, 0, -0.277],
        [s * 0.138, 0.015, -0.347],
        [s * 0.238, 0.051, -0.46],
        [s * 0.221, 0.051, -0.518],
      ],
      [
        [0, 0, -0.42],
        [s * 0.077, 0.02, -0.404],
        [s * 0.129, 0.024, -0.467],
        [s * 0.221, 0.051, -0.518],
      ],
      teal,
      18,
      7,
      false,
    )
    g.tube(
      (t) => fluke(t, 0),
      (u) => 0.018 * (1 - u),
      jade,
      16,
      6,
    )
    g.tube(
      (t) => fluke(t, 1),
      (u) => 0.004 * (1 - u),
      cyan,
      16,
      5,
    )
  }
  // A living reef. Alternating branching hydrocorals, plate coral and
  // flexible fronds grow out of the back instead of hovering above it.
  for (let i = 0; i < 61; i++) {
    const u = 0.286 + 0.373 * ((i * 0.618) % 1),
      v = 0.137 * Math.sin(5.38 * i)
    const [x, y, z] = body(u, v)
    const r = 0.021 + 0.018 * Math.sin(28 * i) ** 2
    if (i % 4 === 0) {
      const h = r * (1.57 + 1.64 * Math.sin(i) ** 2)
      const axis = (t) => [x + 0.009 * Math.sin(5 * t + i), y - 0.009 + t * h, z - 0.035 * t]
      g.tube(
        axis,
        (t) => 0.0071 * (1 - 0.9 * t),
        (t) => mix(coral, pink, t * t),
        9,
        5,
      )
      for (let j = 0; j < 7; j++) {
        const branch = axis(0.14 + j * 0.079)
        const sign = j % 2 ? 1 : -1
        const stem = (t) => [
          branch[0] + sign * r * (0.63 + 0.044 * j) * Math.sin(t * 1.4),
          branch[1] + h * (0.3 + 0.15 * Math.sin(j + i)) * t,
          branch[2] - 0.015 * t,
        ]
        g.tube(
          stem,
          (t) => 0.0038 * (1 - 0.76 * t),
          (t) => mix(coral, pink, t * t),
          6,
          4,
        )
        if (j % 2 === 0) {
          const [a, b, c] = stem(0.41)
          g.tube(
            [
              [a, b, c],
              [a - sign * r * 0.25, b + 0.022, c - 0.004],
            ],
            (t) => 0.0024 * (1 - 0.71 * t),
            pink,
            3,
            4,
          )
        }
      }
    } else if (i % 3 === 0) {
      for (let j = -1; j <= 1; j++) {
        const blade = (t) => [
          x + 0.018 * t * j,
          y - 0.012 + t * (0.066 + 0.03 * Math.cos(i * 4 + j)),
          z - 0.054 * t * t,
        ]
        g.fin(
          blade,
          (t) => {
            const p = blade(t)
            p[0] += 0.017 * Math.sin(t * Math.PI)
            return p
          },
          jade,
          7,
          2,
          false,
          (u) => u * 0.36,
        )
      }
    } else {
      g.surface(
        (t, a) => {
          const w = r * Math.sin(1.69 * t) * (1 + 0.107 * Math.sin(6 * TAU * a))
          return [
            x + w * Math.sin(TAU * a),
            y - 0.009 + r * t * (0.6 + 0.15 * Math.cos(5 * TAU * a)),
            z + w * Math.cos(TAU * a),
          ]
        },
        (t, a) => mix(i % 2 ? coral : teal, i % 2 ? pink : jade, t ** 5 * 0.73),
        5,
        15,
        true,
      )
    }
  }
}
