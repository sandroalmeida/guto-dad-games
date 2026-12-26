import { TAU, sides, mix, ink, tissue, clamp } from './form.js'
import { dots, eyes, streamer, cyan, gold } from './parts.js'

const jellyColors = {
  lantern: [0xff75d2, 0x9541ef, 0xffbf77],
  glass: [0x8efff2, 0x2eb4f6, 0xefffff],
  cathedral: [0xfbbe41, 0xe95639, 0x86ffd6],
}

export function bell(g, id) {
  const [top, hue, core] = jellyColors[id]
  const giant = id === 'cathedral',
    clear = id === 'glass'
  const count = giant ? 14 : clear ? 8 : 10
  const light = ink(top, 1.13),
    skin = ink(hue, 0.39),
    center = ink(core, 0.91)
  const rim = ink(top, 0.62, clear ? 0.36 : 0.54),
    base = ink(hue, 0.41, clear ? 0.23 : 0.27)
  const width = clear ? 0.244 : giant ? 0.308 : 0.238,
    y = clear ? 0.067 : 0.184
  // The surface folds under at the margin into a scalloped oral skirt.
  function dome(y, radius, height, twist) {
    const shell = g.surface(
      (u, v) => {
        const a = v * TAU,
          crease = Math.cos(count * a)
        const r = radius * Math.sin(u * 1.77) * (1 + 0.036 * crease * u + 0.03 * Math.cos(5 * a) * u * u)
        return [
          Math.sin(a + twist * u) * r,
          y + height * Math.cos(u * 1.77) + (0.021 * crease + 0.005 * Math.cos(3 * count * a)) * u ** 3,
          Math.cos(a + twist * u) * r,
        ]
      },
      (u, v) => mix(base, rim, 0.59 * u ** 6 + 0.27 * Math.cos(count * TAU * v) ** 2),
      15,
      count * 7,
      true,
      true,
      0,
      tissue.bell,
    )
    g.tube(
      (t) => shell(1, t),
      (t) => 0.0034 + 0.0011 * Math.cos(count * TAU * t),
      light,
      count * 7,
      4,
    )
    for (let i = 0; i < count; i++) {
      const rib = (u) => shell(u, i / count)
      g.tube(
        rib,
        (u) => 0.0023 * (0.17 + 0.83 * u),
        (u) => mix(skin, light, u),
        16,
        4,
      )
      if (clear || i % 2 === 0) {
        for (const side of sides) {
          g.tube(
            (t) => shell(0.34 + t * 0.64, (i + side * 0.32 * t ** 2) / count),
            (t) => 0.00159 * (1 - t * 0.63),
            (u) => mix(skin, light, u),
            12,
            3,
          )
        }
      }
    }
  }
  dome(y, width, clear ? 0.395 : 0.208, 0.17)
  if (giant) {
    dome(y + 0.108, 0.237, 0.183, -0.11)
    dome(y - 0.103, 0.252, 0.149, 0.37)
  }
  if (clear) {
    g.surface(
      (u, v) => {
        const a = v * TAU + 0.17,
          r = width * Math.sin(1.77 + 1.38 * u) * (1 + 0.027 * Math.cos(count * a))
        return [Math.sin(a) * r, y - 0.085 - u * 0.27, Math.cos(a) * r]
      },
      base,
      11,
      40,
      true,
      true,
      0,
      tissue.bell,
    )
  }
  // Pulsating inner rosette of light-bearing gonads, with radiating canals.
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const loop = (t) => {
      const r = 0.017 + 0.065 * Math.sin(t * Math.PI) ** 2
      const side = 0.019 * Math.sin(t * TAU)
      return [
        r * Math.cos(a) + side * Math.sin(a),
        y + 0.085 - 0.097 * Math.sin(t * Math.PI),
        r * Math.sin(a) - side * Math.cos(a),
      ]
    }
    g.tube(
      loop,
      (t) => 0.006 + 0.009 * Math.sin(t * Math.PI),
      (t) => mix(skin, center, 0.39 + 0.5 * Math.sin(t * Math.PI)),
      18,
      6,
    )
  }
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    const thread = (u) => {
      const r = width * (0.71 - 0.38 * u) + 0.028 * Math.sin(10 * u + 3 * a)
      const t = a + u * 0.84 + 0.12 * Math.sin(9 * u + i)
      return [
        Math.sin(t) * r,
        y + 0.039 - u * (clear ? 0.523 : 0.64 + 0.124 * Math.cos(6 * a)),
        Math.cos(t) * r,
      ]
    }
    const socket = thread(0)
    g.tube(
      (t) => {
        const k = t * t
        return [k * socket[0], y + 0.059 + 0.134 * t - 0.154 * k, k * socket[2]]
      },
      (t) => 0.0053 + 0.0013 * Math.sin(t * Math.PI),
      skin,
      9,
      4,
    )
    g.tube(
      thread,
      (u) => 0.0059 * (1 - 0.92 * u),
      (u) => mix(skin, light, u),
      25,
      4,
      (u) => u * u * 0.4,
      tissue.tendril,
    )
    if (!clear && i % 2 === 0) {
      const lace = (u, v) => {
        const [x, yy, z] = thread(u)
        const width = 0.062 * Math.sin(u * Math.PI) ** 0.66
        const offset = width * (v - 0.5)
        return [
          x * 0.66 + offset * Math.cos(a + u * 16),
          yy + 0.017 * Math.sin(34 * u + v) * v,
          z * 0.66 + offset * Math.sin(a + u * 16),
        ]
      }
      g.surface(
        lace,
        (u, v) => mix(base, rim, v),
        32,
        4,
        false,
        true,
        (u) => u * u * 0.57,
        tissue.bell,
      )
      // Fine, longer fishing tentacles have a different delay than oral arms.
      g.tube(
        (u) => {
          const [x, yy, z] = thread(u)
          return [x * 1.16, yy - 0.104 * u, z * 1.16]
        },
        (u) => 0.00183 * (1 - 0.76 * u),
        light,
        24,
        4,
        (u) => u * u * 1.08,
        tissue.tendril,
      )
    }
  }
}

export function crown(g) {
  const peach = ink(0xf26b4d, 0.85),
    cream = ink(0xffd99e, 1.1),
    ruby = ink(0xb0275f, 0.26, 0.44),
    shell = ink(0xff8686, 0.32, 0.48)
  const coil = (u) => [
    0.138 * (1 - u) * Math.sin(21 * u),
    0.369 - 0.809 * u,
    0.138 * (1 - u) * Math.cos(21 * u),
  ]
  g.tube(
    coil,
    (u) => 0.018 * (1 - u),
    (t) => mix(ruby, cream, t * 0.54),
    58,
    6,
  )
  for (let i = 0; i < 28; i++) {
    const u = i / 28,
      a = 21 * u,
      r = 0.025 + 0.046 * (1 - u)
    const [x, y, z] = coil(u)
    const point = (height, span, side) => [
      x + span * Math.sin(a) + side * Math.cos(a),
      y + height,
      z + span * Math.cos(a) - side * Math.sin(a),
    ]
    g.oval(point(0.006, 0, 0), [r * 0.51, r * 0.5, r * 0.41], i % 3 === 0 ? cream : peach, 8)
    g.surface(
      (t, v) => {
        const h = Math.sin(t * Math.PI)
        return point(
          t * r * 1.77 - 0.042,
          t * r * 1.23 + 0.66 * r * h * Math.cos(TAU * v),
          r * h * 0.94 * Math.sin(TAU * v),
        )
      },
      (t, v) => mix(ruby, shell, clamp(t * 0.6 + Math.cos(TAU * v) * 0.26)),
      8,
      11,
      true,
      true,
      0,
      tissue.bell,
    )
    if (i % 3 === 0) {
      const root = point(0, 0.021, 0)
      streamer(
        g,
        [
          root,
          [x * 1.52, y - 0.106, z * 1.52],
          [x * 1.84, -0.33, z * 1.84],
          [x * 1.55, -0.594 + 0.099 * Math.sin(i), z * 1.55],
        ],
        0.004,
        ruby,
        cream,
        23,
      )
    }
  }
}

export function bloom(g) {
  const red = ink(0xe13551, 0.52),
    center = ink(0xffda84, 0.99),
    purple = ink(0x8a259b, 0.44, 0.52)
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 11; i++) {
      const a = (TAU * i) / 11 + ring * 0.28 + 0.031 * Math.sin(17 * i)
      const point = (u, v) => {
        const l = 0.067 + (0.396 - ring * 0.128 + 0.035 * Math.sin(i * 6)) * Math.sin(1.5 * u)
        const w = 0.098 * Math.sin(Math.PI * u) * (v - 0.5) * 2
        return [
          l * Math.sin(a) + w * Math.cos(a),
          l * Math.cos(a) - w * Math.sin(a),
          0.05 * ring -
            0.185 * Math.sin(3 * u) +
            u * u * 0.136 +
            0.044 * Math.cos(TAU * v) * Math.sin(Math.PI * u) +
            0.009 * Math.cos(u * 28 + v * 11),
        ]
      }
      g.surface(point, (u, v) => mix(purple, red, u * v + 0.16), 13, 5, false, true)
      g.tube(
        (t) => point(t, 0.5),
        (t) => 0.008 * (1 - t * 0.7),
        i ? red : cyan,
        13,
        5,
      )
      dots(g, (t) => point(t, 0.5), 4, 0.007, center)
    }
  }
  g.surface(
    (t, v) => {
      const a = TAU * v,
        r = 0.025 + 0.106 * Math.sin(2.36 * t) + 0.006 * Math.cos(11 * a)
      return [r * Math.cos(a), r * Math.sin(a), -0.046 + 0.146 * t + 0.018 * Math.sin(5 * a) * t]
    },
    (t, v) => mix(purple, red, 0.6 + 0.31 * Math.sin(TAU * v * 11 + 6 * t)),
    12,
    55,
    true,
  )
  for (let i = 0; i < 33; i++) {
    const a = (TAU * i) / 33
    const stamen = (t) => {
      const r = 0.071 * (1 - 0.38 * t)
      return [
        r * Math.sin(a + t * 0.46),
        r * Math.cos(a + t * 0.46),
        0.062 + t * (0.065 + 0.026 * Math.cos(9 * a)),
      ]
    }
    g.tube(
      stamen,
      (u) => 0.005 * (1 - 0.32 * u),
      (t) => mix(red, center, t ** 3),
      7,
      4,
    )
  }
}

export function carousel(g) {
  const rose = ink(0x90314e),
    white = ink(0xffcca8),
    mint = ink(0x52eaca, 0.92)
  const shell = g.surface(
    (u, v) => {
      const a = -0.36 + u * 12.29,
        r = 0.036 + 0.229 * u * u
      const d = r * (1 + 0.735 * Math.cos(v * TAU)) * (1 + 0.02 * Math.cos(246 * u))
      return [r * 0.795 * Math.sin(v * TAU), d * Math.sin(a) + 0.08, d * Math.cos(a)]
    },
    (u, v) =>
      mix(
        rose,
        white,
        0.34 + 0.3 * Math.cos(125 * u + Math.sin(TAU * v) * 2) + 0.28 * Math.sin(v * TAU) ** 2,
      ),
    112,
    20,
    true,
  )
  for (const s of sides) {
    g.tube((t) => shell(t, s * 0.28), 0.003, mint, 94, 4)
    dots(
      g,
      (t) => shell(0.546 + t * 0.45, s * 0.175),
      26,
      (t) => 0.002 + 0.005 * t,
      gold,
      4,
    )
  }
  g.tube((t) => shell(1, t), 0.018, white, 26, 8)
  g.body(
    [
      [0.456, 0, 0, -0.187],
      [0.401, 0.132, 0.127, -0.151],
      [0.312, 0.192, 0.167, -0.139],
      [0.212, 0.149, 0.101, -0.126],
      [0.156, 0, 0, -0.114],
    ],
    (u, v) => mix(rose, white, 0.18 + 0.1 * Math.cos(15 * TAU * v + 12 * u)),
    19,
    24,
    false,
    tissue.hide,
  )
  eyes(g, 0.151, -0.112, 0.371, 0.037, mint, 11)
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11
    streamer(
      g,
      (t) => {
        const r = 0.083 + 0.046 * Math.sin(t * 6 + i)
        return [
          r * Math.sin(a),
          -0.145 + r * Math.cos(a) - 0.268 * t * t,
          0.35 + (0.156 + 0.063 * Math.cos(4 * a)) * Math.sin(t * 2.4),
        ]
      },
      0.019,
      rose,
      mint,
    )
  }
}
