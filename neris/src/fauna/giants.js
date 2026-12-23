import { sides, ink, mix, TAU } from './form.js'
import { dots, eyes, skin, midnight, gold, cyan } from './parts.js'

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
  for (let i = 0; i < 7; i++) {
    const z = 0.321 - i * 0.084,
      top = body(0.14 + i * 0.103, 0)[1]
    const w = 0.154 - 0.051 * (i / 7)
    g.surface(
      (u, v) => {
        const angle = (v - 0.5) * 3.56
        return [
          (w + 0.028 * u) * Math.sin(angle),
          0.016 + (top + 0.046 * u) * Math.cos(angle),
          z - 0.111 * u - 0.036 * Math.cos(angle),
        ]
      },
      (u, v) => mix(iron, horn, 0.21 + 0.23 * Math.cos(8 * TAU * v) + 0.38 * u ** 4),
      8,
      14,
    )
    g.tube(
      [
        [0, top - 0.004, z - 0.06],
        [0, top + 0.069, z - 0.118],
        [0, top + 0.144 - i * 0.01, z - 0.138],
      ],
      (u) => 0.037 * (1 - u),
      (u) => mix(rust, horn, u),
      6,
      6,
    )
  }
  for (const s of sides) {
    const snout = [
      [0.096 * s, -0.034, 0.281],
      [s * 0.148, -0.086, 0.362],
      [s * 0.134, -0.09, 0.458],
      [s * 0.099, -0.016, 0.508],
    ]
    g.tube(snout, (u) => 0.031 * (1 - u ** 3), horn, 17, 9)
    g.tube((u) => body(0.056 + 0.19 * u, s * (0.51 - 0.192 * u)), 0.004, midnight, 12, 5)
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
      dots(g, (u) => flipper(u, 0.62), 4, 0.008, gold)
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
  const teal = ink(0x12595d),
    jade = ink(0x198681, 0.23),
    belly = ink(0xb1cba5)
  const coral = ink(0xd44b65, 0.35),
    pink = ink(0xffb59c, 1.21)
  const body = g.body(
    [
      [0.51, 0, 0, -0.021],
      [0.474, 0.119, 0.079, -0.014],
      [0.36, 0.155, 0.126, 0],
      [0.204, 0.167, 0.144, 0.014],
      [0.037, 0.162, 0.134, 0.011],
      [-0.11, 0.132, 0.119, 0],
      [-0.246, 0.072, 0.076, -0.007],
      [-0.34, 0.036, 0.047, 0],
      [-0.446, 0, 0, 0.018],
    ],
    skin(teal, belly),
    42,
    30,
  )
  eyes(g, 0.138, -0.009, 0.416, 0.017, gold, 13)
  for (const s of sides) {
    g.tube((u) => body(0.022 + 0.268 * u, s * (0.479 - 0.194 * Math.sqrt(u))), 0.004, midnight, 16, 6)
    for (let i = 0; i < 8; i++) {
      const line = (t) => body(0.056 + t * 0.606, s * (0.49 - 0.019 * i))
      g.tube(line, (u) => 0.003 * Math.sin(Math.PI * u), jade, 21, 5)
    }
    dots(
      g,
      (t) => body(0.191 + 0.632 * t, 0.245 * s),
      21,
      (t) => 0.003 + 0.002 * Math.sin(12 * t) ** 2,
      cyan,
    )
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
      dots(g, (u) => paddle(u, 0.27), 10, 0.0052, gold)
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
  // The passenger colony mixes encrusting disks with branching corals.
  for (let i = 0; i < 54; i++) {
    const u = 0.257 + 0.42 * ((i * 0.618) % 1),
      v = 0.146 * Math.sin(5.38 * i)
    const [x, y, z] = body(u, v)
    const r = 0.019 + 0.021 * Math.sin(28 * i) ** 2
    g.oval([x, y, z], [r, r * 0.64, r * 0.88], i % 2 ? teal : jade, 8)
    if (i % 3 === 0) {
      const h = r * (1.2 + 2 * Math.sin(i) ** 2)
      for (let j = -1; j <= 1; j++) {
        const stem = [
          [x, y, z],
          [x + 0.03 * j, y + h * 0.55, z - 0.008],
          [x + 0.026 * j, y + h * (1 - 0.26 * Math.abs(j)), z - 0.014],
        ]
        g.tube(
          stem,
          (t) => 0.011 - 0.006 * t,
          (t) => mix(coral, pink, t * t),
          7,
          5,
        )
        g.oval(stem[2], [0.008, 0.012, 0.008], pink, 6)
      }
    } else {
      g.oval([x, y + 0.53 * r, z], [r * 0.74, r * 0.31, r * 0.74], i % 4 ? coral : gold, 8)
    }
  }
}
