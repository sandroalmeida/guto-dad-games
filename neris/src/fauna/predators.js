import { TAU, sides, ink, mix, clamp } from './form.js'
import { dots, eyes, skin, streamer, midnight, black, gold, red } from './parts.js'

const bone = ink(0xe7e0c7, 0.21),
  gums = ink(0xb52c4a, 0.13),
  throat = ink(0x350722)
const scale = ink(0x332342),
  hide = ink(0x611d45),
  ember = ink(0xff6924, 2.1)

function tusk(g, base, point, size) {
  const knee = mix(base, point, 0.5)
  knee[2] += 0.014
  g.tube(
    [base, knee, point],
    (t) => size * (1 - t),
    (t) => mix(ink(0xaa816f), bone, t),
    5,
    6,
  )
}

// The end of the trunk is an open cross-section. The lip and mouth share
// the exact rim, so the mouth is visible from either side through the teeth.
function jaws(g, section, z, width, height, count) {
  const long = height < 0.2
  const lip = (t) => {
    const c = Math.cos(t * TAU),
      s = Math.sin(t * TAU)
    return [
      s * width * 0.93,
      c * height * (long ? 0.83 : 0.72),
      z + 0.032 + 0.18 * Math.pow(Math.abs(c), 0.86),
    ]
  }
  g.surface(
    (u, v) => {
      const p = mix(section(0, v), lip(v), u)
      p[1] += 0.017 * Math.cos(v * TAU) * Math.sin(Math.PI * u)
      return p
    },
    (u, v) => mix(midnight, scale, 0.5 + Math.sin(TAU * 16 * v) * 0.27),
    11,
    64,
    true,
  )
  g.surface(
    (u, v) => mix([0, 0, z - 0.08], lip(v), u),
    (u) => mix(black, throat, u ** 1.5),
    9,
    64,
    true,
  )
  g.tube(lip, long ? 0.005 : 0.009, hide, 76, 7)
  for (let i = 0; i < count; i++) {
    const t = i / count
    const p = lip(t),
      size = 0.33 + 0.19 * Math.sin(123 * i) + 0.14 * Math.sin(25 * i)
    const [x, y, z0] = p
    tusk(g, p, [x * (1 + size * 0.017), y * (1 - size * 1.45), z0 + 0.017], 0.0078)
    const inner = mix(p, [0, 0, z - 0.08], 0.14)
    tusk(g, inner, [x * 0.72, y * (1 - size) * 0.75, z0 - 0.081], 0.0058)
  }
}

function tail(g, z, fin, color) {
  for (const s of sides) {
    const tip = [0, s * fin, z - 0.14]
    const fluke = g.fin(
      [[0, 0, z + 0.1], [0, s * fin * 0.6, z - 0.045], tip],
      [[0, 0, z], [0, 0, z - 0.051], tip],
      (u, v) => mix(color, scale, v),
      12,
      5,
      false,
    )
    g.tube(
      (t) => fluke(t, 0),
      (t) => 0.012 * (1 - t),
      color,
      13,
      6,
    )
  }
}

export function fang(g) {
  const body = g.body(
    [
      [0.133, 0.178, 0.216],
      [0.048, 0.221, 0.262],
      [-0.077, 0.199, 0.217],
      [-0.2, 0.144, 0.16],
      [-0.333, 0.063, 0.076],
      [-0.393, 0.039, 0.042],
      [-0.467, 0, 0],
    ],
    skin(scale, hide),
    32,
    30,
  )
  jaws(g, body, 0.133, 0.178, 0.216, 42)
  eyes(g, 0.14, 0.121, 0.18, 0.047, ember, 14)
  eyes(g, 0.176, 0.107, 0.151, 0.026, gold, 10)
  for (const s of sides) {
    const x = 0.24 * s
    for (let i = 0; i < 5; i++) {
      const y = 0.03 - 0.032 * i
      const edge = [
        [0.11 * s, y, 0.014],
        [x * 1.32, y + 0.044, -0.089],
        [x * 1.61, y * 1.7, -0.204],
      ]
      g.tube(edge, (t) => 0.014 * (1 - t), hide, 9, 6)
      g.fin(
        edge,
        [
          [0.11 * s, y, 0.014],
          [x * 1.3, y - 0.03, -0.171],
          [x * 1.36, y * 1.47 - 0.04, -0.248],
        ],
        ink(0xa42052, 0.14, 0.64),
        8,
        4,
      )
    }
    for (let i = 0; i < 5; i++) {
      const z = 0.022 - i * 0.048
      g.tube(
        [
          [0, 0.176, z],
          [s * 0.06, 0.257 - i * 0.015, z - 0.03],
          [s * 0.09, 0.314 - i * 0.016, z - 0.085],
        ],
        (t) => 0.021 * (1 - t),
        (t) => mix(hide, bone, t),
        10,
        6,
      )
    }
    dots(
      g,
      (t) => body(0.12 + 0.55 * t, 0.212 * s),
      9,
      (u) => 0.011 - 0.006 * u,
      ember,
    )
  }
  tail(g, -0.401, 0.166, hide)
  const lure = [
    [0, 0.117, 0.13],
    [0, 0.398, 0.157],
    [0, 0.448, 0.33],
    [0, 0.376, 0.464],
    [0, 0.304, 0.461],
  ]
  g.tube(
    lure,
    (t) => 0.019 - 0.013 * t,
    (u) => mix(scale, gold, u ** 4),
    21,
    8,
  )
  g.oval([0, 0.288, 0.46], [0.025, 0.051, 0.025], ember, 14)
  g.oval([0, 0.288, 0.46], [0.048, 0.066, 0.048], ink(0xffc55a, 1, 0.24), 13, true)
}

export function rift(g) {
  const crimson = ink(0x9a1245),
    vein = ink(0xfa2956, 1.57)
  const body = g.body(
    [
      [0.239, 0.092, 0.102],
      [0.157, 0.109, 0.122],
      [0.068, 0.101, 0.107],
      [-0.084, 0.073, 0.074],
      [-0.22, 0.037, 0.05],
      [-0.294, 0.023, 0.031],
      [-0.417, 0, 0],
    ],
    skin(midnight, scale),
    32,
    26,
  )
  jaws(g, body, 0.239, 0.092, 0.102, 28)
  eyes(g, 0.084, 0.052, 0.285, 0.022, vein, 15)
  for (const s of sides) {
    // Brow spurs, split mandibles and a row of backswept plates.
    const horn = [
      [s * 0.063, 0.06, 0.292],
      [s * 0.112, 0.102, 0.194],
      [s * 0.164, 0.139, 0.087],
      [s * 0.183, 0.238, -0.013],
    ]
    g.tube(
      horn,
      (t) => 0.026 * (1 - t),
      (u) => mix(scale, crimson, u),
      15,
      7,
    )
    const jaw = [
      [s * 0.061, -0.017, 0.218],
      [s * 0.119, -0.093, 0.271],
      [s * 0.12, -0.126, 0.391],
      [s * 0.077, -0.076, 0.484],
    ]
    g.tube(
      jaw,
      (t) => 0.024 * (1 - 0.66 * t * t),
      (u) => mix(scale, crimson, u),
      17,
      8,
    )
    tusk(g, [s * 0.077, -0.076, 0.484], [s * 0.059, 0.006, 0.516], 0.012)
    for (let i = 0; i < 5; ++i) {
      const z = 0.205 - i * 0.048,
        x = 0.065 - i * 0.007
      g.tube(
        [
          [s * x, 0, z],
          [s * (x + 0.048), 0.025, z - 0.062],
          [s * (x + 0.147), 0.039, z - 0.12],
        ],
        (t) => 0.028 * (1 - t),
        (u) => mix(scale, crimson, u),
        10,
        7,
      )
    }
    for (let i = 0; i < 3; i++) {
      const z = 0.12 - i * 0.134,
        width = 0.329 - 0.061 * i
      const tip = [s * width, -0.082 - 0.035 * i, z - 0.26]
      const root = [s * width * 0.18, -0.028, z]
      const wing = g.fin(
        [root, [s * width * 0.72, -0.09, z - 0.096], tip],
        [root, [s * width * 0.34, -0.113, z - 0.169], tip],
        (u, v) => mix(scale, crimson, v),
        17,
        6,
        false,
      )
      g.tube(
        (u) => wing(u, 0),
        (u) => 0.023 * (1 - u),
        midnight,
        16,
        6,
      )
      g.tube(
        (u) => wing(u, 1),
        (u) => 0.0024 * Math.sin(u * Math.PI),
        vein,
        16,
        5,
      )
      dots(g, (u) => wing(u, 0.6), 8, 0.004, vein)
    }
    dots(
      g,
      (t) => body(0.083 + t * 0.76, 0.22 * s),
      16,
      (u) => 0.008 - 0.005 * u,
      vein,
    )
  }
  for (let i = 0; i < 16; i++) {
    const p = body(i * 0.053, 0)
    p[1] -= 0.009
    g.tube(
      [p, [0, p[1] + 0.112 - 0.005 * i, p[2] - 0.066]],
      (u) => 0.019 * (1 - u),
      (u) => mix(crimson, vein, u ** 3),
      5,
      6,
    )
  }
  tail(g, -0.34, 0.194, crimson)
}

export function needle(g) {
  const teal = ink(0x1d5665),
    acid = ink(0xcaff34, 1.3)
  g.body(
    [
      [0.53, 0, 0],
      [0.33, 0.026, 0.012],
      [0.213, 0.046, 0.046],
      [0.082, 0.069, 0.088],
      [-0.067, 0.063, 0.069],
      [-0.24, 0.03, 0.036],
      [-0.32, 0.02, 0.014],
      [-0.37, 0, 0],
    ],
    skin(midnight, teal),
    26,
    16,
  )
  eyes(g, 0.044, 0.011, 0.205, 0.013, acid, 8)
  for (const s of sides) {
    for (let i = 0; i < 11; i++) {
      const z = 0.229 + 0.023 * i
      g.tube(
        [
          [0, 0, z],
          [s * (0.047 - 0.002 * i), 0.001, z - 0.025],
        ],
        (u) => 0.006 * (1 - u),
        bone,
        3,
        4,
      )
    }
    const tip = [s * 0.213, -0.031, -0.22]
    g.fin(
      [[0, 0, 0.132], [s * 0.12, -0.004, 0.05], tip],
      [[0, 0, -0.032], [s * 0.107, -0.018, -0.067], tip],
      teal,
      10,
      4,
      false,
    )
    g.tube(
      [
        [s * 0.04, -0.012, 0.184],
        [s * 0.064, -0.006, 0.013],
        [s * 0.02, 0.003, -0.26],
      ],
      0.005,
      acid,
      12,
      5,
    )
  }
  g.fin(
    [
      [0, 0.062, 0.103],
      [0, 0.19, -0.041],
      [0, 0.226, -0.161],
    ],
    [
      [0, 0.05, -0.101],
      [0, 0.104, -0.12],
      [0, 0.226, -0.161],
    ],
    teal,
    10,
    5,
    false,
  )
  tail(g, -0.331, 0.147, teal)
}

export function eclipse(g) {
  const abyss = ink(0x0b071c),
    muscle = ink(0x450d37),
    fire = ink(0xff2028, 1.71)
  const mouth = g.body(
    [
      [0.31, 0.242, 0.252],
      [0.226, 0.257, 0.26],
      [0.118, 0.219, 0.227],
      [-0.018, 0.17, 0.18],
      [-0.21, 0.125, 0.11],
      [-0.37, 0.062, 0.06],
      [-0.47, 0, 0],
    ],
    (u, v) => mix(abyss, muscle, 0.24 + 0.2 * Math.sin(133 * v + u * 6)),
    39,
    48,
  )
  const funnel = g.surface(
    (u, v) => {
      const r = 0.242 * u * (1 + 0.021 * Math.cos(15 * TAU * v))
      return [r * Math.cos(v * TAU), 1.04 * r * Math.sin(v * TAU), u * 0.33 - 0.011]
    },
    (u, v) => mix(black, gums, (0.62 + 0.31 * Math.sin(u * 66 + v * TAU)) * u ** 1.5),
    45,
    72,
    true,
  )
  for (let i = 0; i < 3; ++i) {
    const r = 1 - i * 0.23,
      count = 41 - i * 7
    g.tube((t) => funnel(r, t), 0.016, i === 0 ? hide : gums, 75, 6)
    for (let j = 0; j < count; ++j) {
      const t = (j + 0.17 * i) / count
      const p = funnel(r, t)
      const end = mix(p, [0, 0, 0.37], 0.26 + 0.23 * Math.sin(95 * j) ** 2)
      end[2] = p[2] + 0.028 - 0.075 * i
      tusk(g, p, end, 0.013 - i * 0.0018)
    }
  }
  for (let i = 0; i < 14; ++i) {
    const t = i / 14,
      a = t * TAU
    const point = (r, z) => [r * Math.sin(a), r * Math.cos(a), z]
    const root = mouth(0.128, t)
    const jaw = [root, point(0.286, 0.239), point(0.304, 0.358), point(0.209, 0.48 + 0.065 * Math.cos(i * 3))]
    g.tube(
      jaw,
      (u) => 0.036 * (1 - u * u),
      (u) => mix(abyss, red, u ** 4),
      14,
      9,
    )
    const eye = point(0.277, 0.277)
    g.oval(eye, [0.017, 0.017, 0.021], fire, 9)
    g.oval(point(0.281, 0.291), [0.008, 0.008, 0.011], black, 7)
    g.tube(
      (u) => mouth(0.086 + u * 0.85, t),
      (u) => 0.027 * (1 - u),
      abyss,
      25,
      6,
    )
    dots(
      g,
      (u) => mouth(0.16 + u * 0.66, t + 0.023),
      9,
      (u) => 0.009 - 0.006 * u,
      fire,
    )
    const wave = (u) =>
      point(0.24 + 0.127 * Math.sin(4 * u) + 0.033 * Math.sin(10 * u + 5 * a), 0.18 - 0.681 * u)
    streamer(g, wave, 0.024, midnight, red, 21, 0.95)
  }
}
