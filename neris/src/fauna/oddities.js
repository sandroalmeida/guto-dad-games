import { TAU, sides, mix, ink, tissue } from './form.js'
import { dots, eyes, fan, streamer, skin, midnight, gold, cyan, red, carapace } from './parts.js'

export function eel(g, id) {
  const chime = id === 'ribbon'
  const jade = ink(chime ? 0x6852cc : 0x066566)
  const fin = ink(chime ? 0x21c7fb : 0x6ce2bf, 0.52, 0.44)
  const light = chime ? ink(0xff82ec, 1.43) : ink(0xcbef72, 1.34)
  const body = g.body(
    [
      [0.507, 0, 0],
      [0.477, 0.033, 0.026],
      [0.436, 0.046, 0.044],
      [0.384, 0.034, 0.039],
      [0.16, 0.029, 0.034],
      [-0.054, 0.026, 0.03],
      [-0.205, 0.019, 0.024],
      [-0.38, 0.013, 0.016],
      [-0.52, 0, 0],
    ],
    (u, v) => mix(midnight, jade, 0.5 + 0.39 * Math.cos(u * 124 + Math.cos(TAU * v) * 3)),
    67,
    14,
  )
  eyes(g, 0.042, 0.009, 0.452, 0.0108, light, 10)
  for (const s of sides) {
    dots(
      g,
      (t) => body(0.25 + t * 0.68, 0.23 * s),
      24,
      (t) => (0.0036 - 0.002 * t) * (0.81 + 0.33 * Math.cos(t * 59)),
      light,
    )
    g.tube(
      (t) => body(0.01 + 0.231 * t, s * (0.284 + 0.034 * Math.sin(5 * t))),
      (t) => 0.00219 * Math.sin(Math.PI * t),
      midnight,
      12,
      4,
    )
    for (let k = 0; k < 3; k++) {
      g.tube(
        (t) => body(0.243 + 0.021 * k + 0.032 * Math.sin(3 * t), s * (0.166 + 0.21 * t)),
        (t) => 0.0018 * Math.sin(Math.PI * t),
        jade,
        8,
        4,
      )
    }
    const web = g.fin(
      (u) => body(0.39 + 0.61 * u, s * 0.458),
      (u) => {
        const [x, y, z] = body(0.39 + 0.61 * u, s * 0.458)
        return [x * 1.5, y - 0.023 * Math.sin(u * 3.14) * (1 + 0.27 * Math.cos(54 * u)), z - 0.021]
      },
      (u, v) => mix(jade, fin, v),
      43,
      4,
    )
    g.tube(
      (t) => web(t, 1),
      (t) => 0.0016 * Math.sin(Math.PI * t),
      light,
      38,
      4,
    )
    if (chime) {
      for (let i = 0; i < 17; i++) {
        const z = 0.374 - i * 0.047,
          x = s * (0.117 - i * 0.004),
          h = 0.051 + 0.021 * Math.cos(i * 0.55)
        const tip = [x, h, z - 0.092 - 0.019 * Math.sin(7 * i)]
        const edge = [[0, 0, z], [x * 0.47, h + 0.012, z - 0.035], [x * 0.88, h + 0.019, z - 0.064], tip]
        fan(g, edge, [[0, 0, z - 0.048], [x * 0.6, h - 0.033, z - 0.11], tip], jade, fin, 7, 3)
        g.tube(
          edge,
          (t) => 0.007 - 0.005 * t,
          (u) => mix(jade, light, u),
          7,
          4,
        )
      }
    } else {
      const sail = g.fin(
        (u) => body(0.25 + u * 0.69, s * 0.067),
        (u) => {
          const [x, y, z] = body(0.25 + u * 0.69, s * 0.067)
          return [x * 1.7, y + 0.039 + 0.011 * Math.sin(52 * u), z - 0.03]
        },
        (u, v) => mix(jade, fin, v),
        54,
        4,
      )
      g.tube((u) => sail(u, 1), 0.0027, light, 66, 4)
      for (let i = 0; i < 4; i++) {
        const d = i * 0.047
        streamer(
          g,
          [
            [s * 0.035, 0.016, 0.448],
            [s * (0.056 + d), 0.064, 0.435],
            [s * (0.073 + d), 0.089, 0.36],
            [s * (0.071 + d), 0.064 - d, 0.269],
            [s * (0.084 + d), 0.058 - d, 0.209 - 0.038 * i],
          ],
          0.005,
          jade,
          light,
          22,
          0.44,
        )
      }
    }
  }
}

export function squid(g) {
  const plum = ink(0x782687),
    orchid = ink(0xcb78fc, 0.62, 0.46),
    lime = ink(0xaeff95, 1.2)
  const shell = g.body(
    [
      [0.193, 0, 0],
      [0.107, 0.106, 0.103],
      [0.002, 0.102, 0.107],
      [-0.136, 0.076, 0.081],
      [-0.228, 0.054, 0.048],
      [-0.324, 0, 0],
    ],
    (u, v) => mix(plum, orchid, 0.32 + 0.26 * Math.cos(44 * v + u * 8)),
    29,
    24,
  )
  g.body(
    [
      [0.233, 0, 0],
      [0.197, 0.081, 0.063],
      [0.142, 0.107, 0.096],
      [0.066, 0.087, 0.076],
      [-0.006, 0, 0],
    ],
    (u, v) => mix(plum, midnight, 0.23 + 0.13 * Math.cos(TAU * v * 9)),
    17,
    21,
    false,
    tissue.hide,
  )
  eyes(g, 0.097, 0.008, 0.142, 0.052, lime, 16)
  for (const s of sides) {
    const flap = g.fin(
      (t) => shell(0.26 + t * 0.72, s * 0.25),
      (t) => {
        const z = -0.044 - 0.28 * t,
          x = 0.035 + 0.206 * Math.sin(Math.PI * t)
        return [s * x, 0.029 + 0.024 * Math.sin(13 * t), z]
      },
      (u, v) => mix(orchid, cyan, Math.sin(16 * u) * 0.27 + 0.32 * v),
      26,
      6,
    )
    g.tube((t) => flap(t, 1), 0.004, cyan, 24, 6)
    dots(
      g,
      (t) => shell(t, 0.16 * s),
      17,
      (t) => 0.0051 * Math.sin(Math.PI * t),
      lime,
    )
    g.tube(
      (t) => shell(0.245 + 0.049 * Math.sin(t * 5.6), (0.036 + 0.414 * t) * s),
      (u) => 0.007 * Math.sin(Math.PI * u),
      orchid,
      17,
      6,
    )
  }
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    const tentacle = (t) => {
      const r = 0.059 + 0.041 * t + 0.044 * Math.sin(Math.PI * t) * Math.sin(4 * t + 5 * a + 0.64)
      return [
        r * Math.sin(a + t * 0.47),
        r * Math.cos(a + t * 0.47) - 0.124 * t * t,
        0.174 + t * (i % 5 === 0 ? 0.51 : 0.292 + 0.058 * Math.cos(a * 3)),
      ]
    }
    g.tube(
      tentacle,
      (t) => 0.0205 * (1 - 0.91 * t) * (1 + 0.108 * Math.sin(t * 85)),
      (t) => mix(plum, cyan, t * t),
      31,
      6,
      (t) => t * t * 0.88,
      tissue.tendril,
    )
    if (i % 5 === 0) {
      g.fin(
        (t) => tentacle(0.72 + 0.28 * t),
        (t) => {
          const p = tentacle(0.72 + 0.28 * t)
          p[0] += 0.018 * Math.sin(Math.PI * t)
          return p
        },
        orchid,
        11,
        3,
        true,
        (t) => (0.72 + 0.28 * t) ** 2 * 0.88,
      )
    }
  }
}

export function oracle(g) {
  const velvet = ink(0x2d0d3c),
    iris = ink(0xfd9023, 1.13),
    ruby = ink(0x99104a, 0.38)
  // An exposed lens seated in fleshy concentric folds. The cornea and
  // pupil use the same curved surface, including the refracted iris fibres.
  g.body(
    [
      [0.359, 0, 0],
      [0.327, 0.159, 0.163],
      [0.253, 0.218, 0.213],
      [0.099, 0.242, 0.217],
      [-0.017, 0.183, 0.178],
      [-0.127, 0.065, 0.079],
      [-0.152, 0, 0],
    ],
    (u, v) => mix(velvet, midnight, 0.58 + 0.21 * Math.cos(18 * TAU * v + 8 * u)),
    23,
    35,
    false,
    tissue.hide,
  )
  g.surface(
    (u, v) => {
      const a = u * 2 - 1,
        b = v * 2 - 1
      const x = 0.191 * a * Math.sqrt(1 - 0.5 * b * b)
      const y = 0.183 * b * Math.sqrt(1 - 0.5 * a * a)
      return [x, y, 0.391 - 2.26 * (x * x + y * y)]
    },
    iris,
    33,
    25,
    false,
    false,
    0,
    tissue.eye,
  )
  for (let j = 0; j < 3; j++) {
    const r = 0.171 + 0.014 * j
    g.tube(
      (t) => [
        r * Math.cos(TAU * t),
        0.97 * r * Math.sin(TAU * t),
        0.329 - j * 0.013 + 0.005 * Math.cos(t * TAU * 11),
      ],
      (t) => 0.016 + 0.004 * Math.cos(18 * TAU * t),
      j === 0 ? midnight : velvet,
      91,
      6,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    const point = (r, z) => [r * Math.cos(a), r * Math.sin(a), z]
    const lid = [
      point(0.153, 0.263),
      point(0.211, 0.313),
      point(0.284, 0.242),
      point(0.302 + 0.039 * Math.sin(8 * i), 0.158),
    ]
    g.tube(
      lid,
      (t) => 0.023 * (1 - t * t),
      (t) => mix(velvet, ruby, t),
      12,
      6,
    )
    const tentacle = (t) => {
      const r = 0.174 + 0.146 * Math.sin(4 * t) + 0.051 * Math.sin(9 * t + i)
      return [
        r * Math.cos(a + t * 0.62),
        r * Math.sin(a + t * 0.62),
        0.13 - t * (0.63 + 0.109 * Math.sin(4 * a)),
      ]
    }
    g.tube(
      tentacle,
      (t) => 0.026 * (1 - t * 0.927) * (1 + 0.078 * Math.sin(47 * t)),
      (t) => mix(velvet, red, t * t),
      28,
      6,
      (t) => 1.17 * t * t,
      tissue.tendril,
    )
    g.fin(
      tentacle,
      (t) => {
        const [x, y, z] = tentacle(t)
        const f = 0.91 - 0.35 * Math.sin(Math.PI * t)
        return [x * f, y * f, z - 0.027 * t]
      },
      ink(0x792365, 0.16, 0.39),
      17,
      4,
      true,
      (t) => 1.17 * t * t,
    )
  }
}

export function husk(g) {
  const iron = ink(0x29555c),
    patina = ink(0x21877b, 0.21),
    wood = ink(0x6a2b22)
  const body = g.body(
    [
      [0.318, 0, 0],
      [0.258, 0.126, 0.081],
      [0.12, 0.151, 0.099],
      [-0.164, 0.098, 0.084],
      [-0.274, 0.046, 0.049],
      [-0.36, 0, 0],
    ],
    skin(iron, wood),
  )
  eyes(g, 0.103, 0.045, 0.269, 0.022, gold, 10)
  carapace(g, body, 8, 0.194, 0.88, iron, patina, 0.029)
  for (let i = 0; i < 8; i++) {
    const z = 0.209 - i * 0.069,
      x = 0.157 - 0.009 * i
    for (const s of sides) {
      const start = [s * x * 0.6, 0, z],
        joint = [s * x * 1.77, -0.054, z - 0.026]
      const knee = [s * x * 1.34, -0.023, z + 0.018]
      g.tube(
        [start, knee, joint],
        (t) => 0.022 * (0.96 + 0.14 * Math.cos(17 * t)),
        (t) => mix(iron, wood, t),
        7,
        6,
      )
      g.oval(joint, [0.022, 0.019, 0.025], patina, 7)
      const blade = [
        joint,
        [s * x * 2.1, -0.109, z - 0.098],
        [s * x * 2.18, -0.124 - 0.026 * Math.cos(i * 7), z - 0.194],
      ]
      g.tube(
        blade,
        (t) => 0.025 * (1 - t),
        iron,
        7,
        6,
        (t) => t * 0.45,
      )
      g.fin(
        blade,
        [joint, [s * x * 1.64, -0.09, z - 0.095], [s * x * 1.66, -0.112, z - 0.185]],
        patina,
        6,
        3,
        true,
        (t) => t * 0.45,
      )
    }
  }
  for (const s of sides) {
    streamer(
      g,
      [
        [s * 0.072, 0.014, 0.26],
        [s * 0.093, 0.078, 0.38],
        [s * 0.164, 0.117, 0.406],
        [s * 0.265, 0.101, 0.383],
      ],
      0.008,
      iron,
      gold,
      14,
      0.43,
    )
    g.tube(
      [
        [s * 0.073, -0.03, 0.242],
        [s * 0.128, -0.053, 0.33],
        [s * 0.095, -0.073, 0.407],
        [s * 0.024, -0.066, 0.461],
      ],
      (u) => 0.029 * (1 - u * u),
      (u) => mix(wood, patina, u),
      14,
      7,
    )
    g.fin(
      [
        [0, 0, -0.24],
        [s * 0.109, 0.019, -0.321],
        [s * 0.132, 0.027, -0.431],
      ],
      [
        [0, 0, -0.255],
        [0, 0, -0.341],
        [0, 0.019, -0.397],
      ],
      iron,
      11,
      5,
      false,
    )
  }
}
