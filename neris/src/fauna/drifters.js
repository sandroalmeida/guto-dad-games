import { TAU, sides, mix, ink } from './form.js'
import { dots, eyes, fan, streamer, opal, cyan, gold } from './parts.js'

const jellyColors = {
  lantern: [0xff75d2, 0x9541ef, 0xffbf77],
  glass: [0x8efff2, 0x2eb4f6, 0xefffff],
  cathedral: [0xfbbe41, 0xe95639, 0x86ffd6],
}

export function bell(g, id) {
  const [top, hue, core] = jellyColors[id]
  const giant = id === 'cathedral',
    clear = id === 'glass'
  const count = giant ? 16 : 10
  const light = ink(top, 1.3),
    skin = ink(hue, 0.58),
    center = ink(core, 1.3)
  const rim = ink(top, 0.73, clear ? 0.12 : 0.48),
    base = ink(hue, 0.27, clear ? 0.06 : 0.39)
  // Scalloped domes ringed with light organs. The cathedral has two extra chambers.
  function dome(y, radius, height) {
    const shell = g.surface(
      (u, v) => {
        const a = v * TAU,
          r = radius * Math.sin(u * 1.71) * (1 + 0.044 * Math.cos(count * a) * u)
        return [
          Math.sin(a) * r,
          y + height * Math.cos(u * 1.71) + 0.018 * Math.cos(count * a) * u * u * u,
          Math.cos(a) * r,
        ]
      },
      (u, v) => mix(base, rim, 0.6 * u + 0.4 * Math.cos(count * TAU * v) ** 2),
      14,
      count * 5,
      true,
      true,
    )
    g.tube((t) => shell(1, t), 0.005, light, count * 5, 5)
    for (let i = 0; i < count; i++) {
      const rib = (u) => shell(u, i / count)
      g.tube(rib, 0.0026, (u) => mix(light, skin, u), 13, 5)
      dots(g, rib, clear ? 9 : 4, (u) => 0.001 + 0.0065 * u, center, 4)
    }
  }
  const width = clear ? 0.253 : giant ? 0.33 : 0.225
  const y = clear ? 0.067 : 0.184
  dome(y, width, clear ? 0.395 : 0.24)
  if (giant) {
    dome(y + 0.127, 0.223, 0.208)
    dome(y - 0.116, 0.255, 0.176)
  }
  if (clear) {
    g.oval([0, 0.072, 0], [0.217, 0.196, 0.217], base, 18, true)
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count
      g.tube(
        (u) => {
          const r = width * Math.cos(u * 1.61)
          return [Math.sin(a) * r, 0.05 - 0.32 * u, Math.cos(a) * r]
        },
        (u) => 0.004 * (1 - 0.51 * u),
        (u) => mix(cyan, opal, u),
        12,
        5,
      )
    }
  }
  g.oval([0, y + 0.061, 0], [0.058, 0.119, 0.058], center, 14)
  g.oval([0, y + 0.057, 0], [0.091, 0.137, 0.092], rim, 15, true)
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    const thread = (u) => {
      const r = width * (0.79 - 0.48 * u) + 0.039 * Math.sin(11 * u + 3 * a)
      const t = a + u * 0.74
      return [
        Math.sin(t) * r,
        y + 0.024 - u * (clear ? 0.51 : 0.66 + 0.119 * Math.cos(5 * a)),
        Math.cos(t) * r,
      ]
    }
    g.tube(
      thread,
      (u) => 0.007 * (1 - 0.91 * u),
      (u) => mix(skin, light, u),
      20,
      5,
    )
    if (!clear && i % 2 === 0) {
      const lace = (u, v) => {
        const [x, yy, z] = thread(u)
        const offset = 0.084 * Math.sin(4 * u + 1) * Math.sin(24 * u) * v
        return [x * 0.66 + offset * Math.cos(a), yy, z * 0.66 - offset * Math.sin(a)]
      }
      g.surface(lace, (u, v) => mix(base, rim, v), 32, 3, false, true)
      dots(g, thread, 6, (t) => 0.006 + 0.003 * Math.sin(t * Math.PI), center)
    }
  }
}

export function crown(g) {
  const peach = ink(0xff6843, 0.73),
    cream = ink(0xffe799, 1.6),
    ruby = ink(0xea2e74, 0.33, 0.59)
  const coil = (u) => [
    0.145 * (1 - u) * Math.sin(25 * u),
    0.364 - 0.82 * u,
    0.145 * (1 - u) * Math.cos(25 * u),
  ]
  g.tube(coil, (u) => 0.023 * (1 - u), peach, 58, 7)
  for (let i = 0; i < 36; i++) {
    const u = i / 36,
      a = 25 * u,
      r = 0.019 + 0.032 * (1 - u)
    const [x, y, z] = coil(u)
    g.oval([x, y, z], [r, r * 0.85, r], i % 3 === 0 ? cream : peach, 8)
    const petal = (t) => [x + 0.117 * Math.sin(a) * t, y + 0.18 * t, z + 0.117 * Math.cos(a) * t]
    fan(
      g,
      petal,
      [[x, y, z], [x + 0.067 * Math.sin(a), y + 0.02, z + 0.067 * Math.cos(a)], petal(1)],
      ruby,
      cream,
      5,
      3,
    )
    if (i % 4 === 0)
      streamer(
        g,
        [
          [x, y, z],
          [x * 1.48, y - 0.06, z * 1.48],
          [x * 1.29, -0.36, z * 1.29],
          [x, -0.54, z],
        ],
        0.006,
        ruby,
        cream,
      )
  }
}

export function bloom(g) {
  const red = ink(0xff475c, 0.69),
    center = ink(0xffef9b, 1.31),
    purple = ink(0x8a259b, 0.44, 0.52)
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 11; i++) {
      const a = (TAU * i) / 11 + ring * 0.28
      const point = (u, v) => {
        const l = 0.067 + (0.42 - ring * 0.128) * Math.sin(1.5 * u)
        const w = 0.098 * Math.sin(Math.PI * u) * (v - 0.5) * 2
        return [
          l * Math.sin(a) + w * Math.cos(a),
          l * Math.cos(a) - w * Math.sin(a),
          0.05 * ring -
            0.185 * Math.sin(3 * u) +
            u * u * 0.136 +
            0.04 * Math.cos(TAU * v) * Math.sin(Math.PI * u),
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
  g.oval([0, 0, 0.015], [0.117, 0.117, 0.103], red, 14)
  g.tube((u) => [0.071 * Math.sin(u * TAU), 0.071 * Math.cos(u * TAU), 0.107], 0.02, center, 22, 6)
  g.oval([0, 0, 0.1], [0.037, 0.037, 0.032], purple, 12)
}

export function carousel(g) {
  const rose = ink(0x9d3c6c),
    white = ink(0xffdfbd),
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
    g.tube((t) => shell(t, s * 0.28), 0.007, mint, 94, 5)
    dots(g, (t) => shell(0.546 + t * 0.45, s * 0.175), 17, 0.011, gold)
  }
  g.tube((t) => shell(1, t), 0.023, white, 24, 7)
  g.oval([0, -0.15, 0.28], [0.201, 0.175, 0.171], rose, 18)
  eyes(g, 0.138, -0.13, 0.375, 0.051, mint, 11)
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11
    streamer(
      g,
      (t) => {
        const r = 0.108 + 0.046 * Math.sin(t * 6 + i)
        return [r * Math.sin(a), -0.145 + r * Math.cos(a) - 0.268 * t * t, 0.35 + 0.177 * Math.sin(t * 2.4)]
      },
      0.024,
      rose,
      mint,
    )
  }
}
