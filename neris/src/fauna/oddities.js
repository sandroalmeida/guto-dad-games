import { TAU, sides, mix, ink } from './form.js'
import { dots, eyes, fan, streamer, skin, midnight, black, gold, opal, cyan, red } from './parts.js'

export function eel(g, id) {
  const chime = id === 'ribbon'
  const jade = ink(chime ? 0x6852cc : 0x066566)
  const fin = ink(chime ? 0x21c7fb : 0x6ce2bf, 0.52, 0.44)
  const light = chime ? ink(0xff82ec, 1.43) : ink(0xcbef72, 1.34)
  const body = g.body(
    [
      [0.491, 0, 0],
      [0.478, 0.041, 0.025],
      [0.446, 0.048, 0.044],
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
  eyes(g, 0.041, 0.009, 0.461, 0.011, light, 8)
  for (const s of sides) {
    dots(
      g,
      (t) => body(0.25 + t * 0.68, 0.23 * s),
      29,
      (t) => 0.004 - 0.002 * t,
      light,
    )
    if (chime) {
      for (let i = 0; i < 17; i++) {
        const z = 0.374 - i * 0.047,
          x = s * (0.117 - i * 0.004),
          h = 0.051 + 0.021 * Math.cos(i * 0.55)
        const tip = [x, h, z - 0.093]
        const edge = [[0, 0, z], [x * 0.67, h + 0.024, z - 0.057], tip]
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
            [s * (0.084 + d), 0.058 - d, 0.17],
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
    lime = ink(0xaeff95, 1.7)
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
  g.oval([0, 0.004, 0.134], [0.101, 0.093, 0.103], plum, 17)
  eyes(g, 0.083, 0.008, 0.132, 0.057, lime, 16)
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
    dots(g, (t) => shell(t, 0.16 * s), 15, 0.007, lime)
  }
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    const tentacle = (t) => {
      const r = 0.054 + 0.045 * t + 0.061 * Math.sin(Math.PI * t) * Math.sin(4 * t + 5 * a + 0.64)
      return [
        r * Math.sin(a + t * 0.47),
        r * Math.cos(a + t * 0.47) - 0.124 * t * t,
        0.167 + t * (i % 5 === 0 ? 0.49 : 0.33),
      ]
    }
    streamer(g, tentacle, 0.021, plum, cyan, 22, 0.88)
  }
}

export function oracle(g) {
  // Chromatic iris, recessed pupil, clear cornea and an asymmetric catchlight.
  const velvet = ink(0x2e0c4d),
    iris = ink(0xff991e, 1.2),
    ruby = ink(0xda1577, 0.53)
  g.oval([0, 0, 0.134], [0.238, 0.234, 0.223], velvet, 32)
  g.oval([0, 0, 0.237], [0.176, 0.181, 0.143], midnight, 28)
  g.surface(
    (u, v) => {
      const r = 0.162 * u
      return [r * Math.cos(TAU * v), r * Math.sin(TAU * v), 0.391 - 0.062 * u * u]
    },
    (u, v) =>
      mix(ruby, iris, 0.54 + 0.32 * Math.cos(245 * v + 1.5 * Math.sin(5 * u)) + 0.11 * Math.cos(u * 22)),
    14,
    120,
    true,
  )
  g.oval([0, 0, 0.378], [0.035, 0.111, 0.019], black, 27)
  g.oval([0, 0, 0.318], [0.172, 0.181, 0.095], ink(0xfad1fc, 0.25, 0.12), 25, true)
  g.oval([-0.028, 0.06, 0.403], [0.018, 0.021, 0.009], opal, 11)
  g.oval([-0.063, 0.078, 0.388], [0.008, 0.009, 0.005], opal, 8)
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18
    const position = (r, z) => [r * Math.cos(a), r * Math.sin(a), z]
    const lid = [position(0.17, 0.285), position(0.23, 0.244), position(0.304, 0.199), position(0.331, 0.104)]
    g.tube(
      lid,
      (t) => 0.032 * (1 - t),
      (t) => mix(velvet, ruby, t),
      12,
      6,
    )
    const thread = (t) => {
      const r = 0.188 + 0.128 * Math.sin(5 * t) + 0.068 * Math.sin(9 * t + i)
      return [
        r * Math.cos(a + t * 0.62),
        r * Math.sin(a + t * 0.62),
        0.148 - t * (0.63 + 0.083 * Math.sin(4 * a)),
      ]
    }
    streamer(g, thread, 0.027, velvet, red, 23, 1.15)
    dots(g, (t) => position(0.191 + 0.133 * t, 0.26 - 0.126 * t), 3, 0.007, iris)
  }
}

export function husk(g) {
  const iron = ink(0x29555c),
    patina = ink(0x37ca9b, 0.34),
    wood = ink(0x6a2b22)
  g.body(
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
  eyes(g, 0.087, 0.054, 0.24, 0.027, gold, 10)
  for (let i = 0; i < 8; i++) {
    const z = 0.209 - i * 0.069,
      x = 0.157 - 0.009 * i
    g.oval([0, 0.047, z], [x, x * 0.51, 0.059], i % 2 === 0 ? patina : iron, 12)
    for (const s of sides) {
      const start = [s * x * 0.6, 0, z],
        joint = [s * x * 1.77, -0.054, z - 0.026]
      g.tube([start, joint], 0.017, wood, 4, 6)
      g.oval(joint, [0.023, 0.022, 0.021], gold, 6)
      const blade = [joint, [s * x * 2.1, -0.109, z - 0.098], [s * x * 2.08, -0.147, z - 0.207]]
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
      0.013,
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
