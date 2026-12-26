import { TAU, sides, ink, mix, clamp, tissue } from './form.js'
import { dots, eyes, skin, streamer, midnight, black, gold, red } from './parts.js'

const rootTone = ink(0xbd8871),
  bone = ink(0xe7debc, 0.38),
  gums = ink(0x911b3a, 0.11),
  throat = ink(0x350722)
const scale = ink(0x332342),
  hide = ink(0x611d45),
  ember = ink(0xff6722, 1.53)

function tusk(g, base, point, size) {
  const knee = mix(base, point, 0.41)
  knee[2] += size * 1.27
  g.tube(
    [base, knee, point],
    (t) => size * (1 - t) ** 1.23,
    (t) => mix(rootTone, bone, Math.sqrt(t)),
    7,
    5,
    0,
    tissue.enamel,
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
      s * width * (0.94 + 0.026 * Math.cos(7 * TAU * t)),
      c * height * (long ? 0.83 : 0.72) + 0.005 * Math.sin(17 * TAU * t),
      z + 0.029 + 0.181 * Math.pow(Math.abs(c), 1.23) + 0.016 * Math.cos(6 * TAU * t) + 0.012 * c,
    ]
  }
  g.surface(
    (u, v) => {
      const p = mix(section(0, v), lip(v), u)
      const growth = Math.sin(Math.PI * u)
      p[1] += (0.018 + 0.004 * Math.cos(23 * v * TAU + 4 * u)) * Math.cos(v * TAU) * growth
      p[0] *= 1 + growth * (0.049 + 0.016 * Math.sin(v * TAU * 13 + u * 4))
      return p
    },
    (u, v) => mix(scale, hide, clamp(0.12 + 0.16 * Math.sin(TAU * 11 * v + u * 3) + 0.43 * u ** 3)),
    15,
    64,
    true,
  )
  const mouth = g.surface(
    (u, v) => {
      const p = mix([0, 0, z - 0.087], lip(v), u)
      const fold = 0.93 + 0.07 * u + 0.014 * Math.sin(78 * u + 2 * Math.cos(v * TAU * 12))
      p[0] *= fold
      p[1] *= fold
      return p
    },
    (u) => mix(throat, gums, u ** 2),
    17,
    64,
    true,
    false,
    0,
    tissue.throat,
  )
  g.tube(lip, (t) => (long ? 0.005 : 0.009) * (1 + 0.19 * Math.sin(TAU * t * 19)), hide, 92, 7)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.154 * Math.sin(i * 31)) / count
    const p = lip(t),
      size = 0.31 + 0.31 * Math.sin(8 * i) ** 4 + 0.084 * Math.sin(3 * i)
    const [x, y, z0] = p
    tusk(
      g,
      p,
      [x * (0.92 + 0.042 * Math.sin(i * 9)), y * (1 - size * 1.36), z0 + 0.006 + 0.019 * Math.cos(i * 4)],
      long ? 0.0068 : 0.0092,
    )
    const inner = mouth(0.866, t)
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
  eyes(g, 0.151, 0.122, 0.172, 0.039, ember, 14)
  for (const s of sides) {
    // A muscular, deeply fluted operculum protects the gill opening.
    for (let i = 0; i < 4; i++) {
      const line = (t) => body(0.08 + i * 0.039 + 0.077 * Math.sin(Math.PI * t), s * (0.126 + 0.264 * t))
      g.tube(
        line,
        (t) => 0.0072 * Math.sin(Math.PI * t),
        (t) => mix(scale, hide, t),
        16,
        6,
      )
    }
    const x = 0.239 * s
    for (let i = 0; i < 5; i++) {
      const y = 0.03 - 0.032 * i
      const edge = [
        [0.11 * s, y, 0.014],
        [x * 1.32, y + 0.044, -0.089],
        [x * (1.74 - i * 0.069), y * 1.7, -0.204 - 0.019 * i],
      ]
      g.tube(edge, (t) => 0.014 * (1 - t), hide, 9, 6)
      g.fin(
        edge,
        [
          [0.11 * s, y, 0.014],
          [x * 1.3, y - 0.03, -0.171],
          [x * 1.33, y * 1.47 - 0.04, -0.248 - 0.019 * i],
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
    (t) => 0.006 + 0.02 * (1 - t) ** 2,
    (u) => mix(scale, gold, u ** 4),
    21,
    8,
  )
  g.oval([0, 0.286, 0.462], [0.019, 0.029, 0.021], ember, 15)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    streamer(
      g,
      (t) => {
        const r = 0.025 * Math.sin(Math.PI * t) + 0.006
        return [r * Math.cos(a), 0.307 - 0.063 * t, r * Math.sin(a) + 0.461]
      },
      0.0048,
      hide,
      gold,
      12,
      0.09,
    )
  }
}

export function rift(g) {
  const crimson = ink(0x9a1245),
    vein = ink(0xfa2956, 1.42)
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
  eyes(g, 0.085, 0.051, 0.285, 0.017, vein, 15)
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
      (t) => 0.026 * (1 - 0.64 * t * t) * (0.94 + 0.064 * Math.cos(t * 34)),
      (u) => mix(scale, crimson, u),
      17,
      8,
    )
    for (let j = 0; j < 4; j++) {
      const z = 0.335 + j * 0.031
      tusk(g, [s * 0.114, -0.109, z], [s * 0.091, -0.063 + 0.009 * Math.sin(6 * j), z - 0.015], 0.006)
    }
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
  g.fin(
    (u) => body(u * 0.83, 0),
    (u) => {
      const [x, y, z] = body(u * 0.83, 0)
      return [x, y + 0.065 * (1 - u), z - 0.061]
    },
    ink(0x9b1642, 0.32, 0.51),
    29,
    5,
  )
  for (let i = 0; i < 16; i++) {
    const p = body(i * 0.053, 0)
    p[1] -= 0.009
    g.tube(
      [p, [0, p[1] + 0.108 - 0.005 * i + 0.014 * Math.sin(7 * i), p[2] - 0.076 - 0.019 * Math.cos(i * 2)]],
      (u) => 0.019 * (1 - u),
      (u) => mix(crimson, vein, u ** 3),
      5,
      6,
    )
  }
  tail(g, -0.34, 0.194, crimson)
}

export function needle(g) {
  const teal = ink(0x36727a),
    acid = ink(0xcaff34, 1.3)
  const body = g.body(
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
    for (let k = 0; k < 3; k++) {
      g.tube(
        (t) => body(0.312 + 0.026 * k + 0.033 * Math.sin(Math.PI * t), s * (0.171 + 0.169 * t)),
        (t) => 0.003 * Math.sin(Math.PI * t),
        teal,
        8,
        4,
      )
    }
    g.tube(
      (t) => body(0.343 + 0.49 * t, s * (0.244 + 0.023 * Math.sin(4 * t))),
      (t) => 0.0027 * Math.sin(Math.PI * t),
      acid,
      19,
      5,
    )
    dots(g, (t) => body(0.353 + 0.44 * t, s * 0.294), 8, 0.0024, acid, 4)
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
    fire = ink(0xff302a, 1.43)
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
      return [
        r * Math.cos(v * TAU),
        1.04 * r * Math.sin(v * TAU),
        u * 0.33 - 0.011 + 0.006 * Math.sin(6 * TAU * v + u * 23),
      ]
    },
    (u, v) => mix(black, gums, (0.62 + 0.31 * Math.sin(u * 66 + v * TAU)) * u ** 1.5),
    45,
    72,
    true,
    false,
    0,
    tissue.throat,
  )
  for (let i = 0; i < 3; ++i) {
    const r = 1 - i * 0.191,
      count = 41 - i * 7
    g.tube((t) => funnel(r, t), 0.016, i === 0 ? hide : gums, 75, 6)
    for (let j = 0; j < count; ++j) {
      const t = (j + 0.17 * i + 0.126 * Math.sin(13 * j)) / count
      const p = funnel(r, t)
      const end = mix(p, [0, 0, 0.37], 0.26 + 0.23 * Math.sin(95 * j) ** 2)
      end[2] = p[2] + 0.039 - 0.025 * i
      tusk(g, p, end, 0.012 - i * 0.002)
    }
  }
  for (let i = 0; i < 14; ++i) {
    const t = i / 14,
      a = t * TAU
    const point = (r, z) => [r * Math.sin(a), r * Math.cos(a), z]
    const root = mouth(0.197, t)
    const jaw = [
      root,
      point(0.286, 0.239),
      point(0.302 + 0.034 * Math.sin(18 * i), 0.361),
      point(0.209, 0.48 + 0.065 * Math.cos(i * 3)),
    ]
    g.tube(
      jaw,
      (u) => 0.029 * (1 - u * u) * (0.92 + 0.088 * Math.sin(u * 38)),
      (u) => mix(abyss, red, u ** 4),
      14,
      9,
    )
    const orbit = 0.309 + 0.012 * Math.sin(18 * i)
    g.oval(point(orbit - 0.009, 0.284), [0.017, 0.017, 0.023], midnight, 10)
    g.surface(
      (u, v) => {
        const offset = u * 2 - 1,
          angle = a + (v - 0.5) * 0.076 * (1 - offset * offset)
        const radius = orbit + 0.013 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) + 0.004 * offset
        return [radius * Math.sin(angle), radius * Math.cos(angle), 0.286 + offset * 0.021]
      },
      fire,
      8,
      5,
      false,
      false,
      0,
      tissue.eye,
    )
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
      (u) => (0.0053 - 0.003 * u) * (0.86 + 0.18 * Math.sin(u * 78)),
      fire,
    )
    const wave = (u) =>
      point(
        0.185 + 0.136 * Math.sin(4 * u) + 0.049 * Math.sin(9 * u + 5 * a),
        0.18 - (0.672 + 0.081 * Math.sin(4 * a)) * u,
      )
    streamer(g, wave, 0.023, midnight, red, 25, 0.95)
    g.fin(
      wave,
      (u) => {
        const p = wave(u)
        const r = 0.91 - 0.36 * Math.sin(Math.PI * u) ** 2
        return [r * p[0], r * p[1], p[2] - 0.021 * u]
      },
      ink(0x791437, 0.18, 0.52),
      13,
      4,
      true,
      (u) => 0.95 * u * u,
    )
  }
}
