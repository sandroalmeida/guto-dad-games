import { TAU, sides, light } from './geometry.js'

const ivory = 0xe4d8b2,
  bone = 0xbbaa88,
  enamel = 0xf4edcd
const root = 0x7d7862,
  marrow = 0x615752
const lichen = light(0x98ffac, 1.2)

// Tiny colonies of stalked scavengers; these also give the carcass scale.
function feeders(f, x, y, z, n) {
  const { rand, orb, rod } = f
  for (let j = 0; j < n; j++) {
    const u = x + rand(-1.3, 1.3),
      w = z + rand(-1.4, 1.4)
    const h = rand(0.8, 2.6)
    rod(root, [u, y - 0.4, w], [u + 0.3, y + h, w], 0.18, 0.09, 5)
    orb(lichen, [u + 0.3, y + h, w], [0.17, 0.51, 0.17], [0, 0, -0.17], 5)
  }
}

export function pilgrim(f) {
  const { orb, rod, ring, tube, obstacle, pose, rand } = f
  // An arched thorax. Its hollow extends all the way to the skull.
  const spine = (i) => [
    3.5 * Math.sin(i * 0.41),
    3 + 25 * Math.sin(Math.min(1, (i + 1) / 13) * Math.PI * 0.5),
    -52 + i * 4,
  ]
  for (let i = 0; i < 21; i++) {
    const [x, y, z] = spine(i)
    const size = Math.min(1, 0.29 + i * 0.08)
    rod(root, spine(i), spine(i + 1), 2 * size)
    orb(bone, [x, y, z], [3.4 * size, 3.5 * size, 2.35], null, 9)
    obstacle(x, y, z, 3 * size)
    tube(
      ivory,
      [
        [x, y + size, z, 1.66 * size],
        [x, y + 6 * size, z - 2, 1.23 * size],
        [x + 0.5, y + rand(7, 12) * size, z - 5, 0.06],
      ],
      7,
    )
    if (i < 5 || i > 18 || i % 2) continue
    for (const s of sides) {
      const reach = size * (15 + Math.sin((i - 8) * 0.39) * 3)
      const h = y * 0.61
      const ribs = [
        [x, y, z, 2.2],
        [x + s * reach * 0.59, y - 2, z - 1, 1.65],
        [x + s * reach * 0.93, y * 0.79, z - 3, 1.33],
        [x + s * reach, h, z - 3.5, 1.32],
        [x + s * reach * 0.85, 5, z - 2.2, 1.04],
        [x + s * reach * 0.42, -1, z + 0.4, 0.43],
      ]
      if (i === 12 && s === -1) ribs.splice(3, 3)
      tube(ivory, ribs, 9, 4)
      for (const [u, v, w, r] of ribs.slice(1)) obstacle(u, v, w, r)
      tube(
        bone,
        [
          [x + s * 1.5, y, z, 1.5],
          [x + s * 7, y + 0.8, z - 2, 1],
          [x + s * 13, y + 4, z - 6, 0.1],
        ],
        7,
      )
    }
    if (i % 4 === 0) feeders(f, x + 1, y + 2, z, 3)
  }

  // Broad eye sockets and two sets of jaw bones frame the entrance.
  pose([1.3, 0, 34], [0, -0.065, 0.055], () => {
    orb(ivory, [0, 26, 0], [12.5, 7.4, 9.1], null, 18)
    orb(bone, [0, 23, 7], [11.3, 5.4, 6.4])
    tube(
      ivory,
      [
        [0, 27, 3, 4.5],
        [0, 25, 10, 3.7],
        [0, 21, 16, 2.6],
        [0, 16, 19, 0.26],
      ],
      10,
    )
    obstacle(0, 26, 0, 6.4)
    obstacle(0, 24, 10, 3.7)
    for (const s of sides) {
      orb(bone, [s * 12, 19, 0], [4.4, 9, 8.2], [0, 0, s * 0.06])
      orb(marrow, [s * 9, 24, 7], [4.75, 4.67, 4], [0, s * 0.43, 0])
      ring(ivory, [s * 9.7, 24, 8.7], [5.4, 4.9], 1.65, [0, s * 0.43, 0.12 * s], 18, 8)
      tube(
        ivory,
        [
          [s * 2, 28, 8, 1.7],
          [s * 10, 30, 8, 2.8],
          [s * 17, 31, 2, 2.4],
          [s * 23, 34, -6, 1.6],
          [s * 26, 39, -19, 0.07],
        ],
        9,
      )
      tube(
        bone,
        [
          [s * 5, 29, 3, 2.5],
          [s * 10, 36, 0, 2.2],
          [s * 13, 40, -7, 1.3],
          [s * 11, 46, -13, 0.08],
        ],
        8,
      )
      tube(
        ivory,
        [
          [s * 12, 17, 0, 2.5],
          [s * 12, 19, 8, 2.2],
          [s * 8, 19, 13, 1.83],
          [s * 1, 19, 16, 1.45],
        ],
        8,
      )
      tube(
        bone,
        [
          [s * 13, 16, -2, 3.2],
          [s * 13, 8, 2, 2.65],
          [s * 9, 3, 12, 2.22],
          [0, 2, 19, 1.75],
        ],
        9,
      )
      for (let i = 0; i < 6; i++) {
        const x = s * (2 + i * 1.8),
          z = 16 - i * 1.34
        rod(enamel, [x, 19, z], [x * 1.05, rand(12, 17), z + 1], 0.83, 0.015, 7)
        const y = 2 + i * 0.95
        rod(ivory, [x, y, z + 1], [x * 0.97, y + rand(2, 6), z + 0.7], 0.74, 0.05, 7)
      }
      tube(
        enamel,
        [
          [s * 12, 20, 9, 1.8],
          [s * 13, 15, 14, 1.35],
          [s * 12, 10, 17, 0.8],
          [s * 10, 7, 17, 0.03],
        ],
        9,
        4,
      )
      obstacle(s * 12, 20, 2, 5.3)
      obstacle(s * 12, 11, 3, 3.4)
      obstacle(s * 10, 23, 10, 5)
      obstacle(s * 9, 4, 12, 3)
      obstacle(s * 4, 19, 15, 2)
      obstacle(s * 10, 15, 14, 1.8)
      obstacle(s * 6, 26, 2, 5.4)
      feeders(f, s * 9, 28.8, 8, 4)
    }
    feeders(f, 1, 32, 1, 6)
  })

  for (const s of sides) {
    tube(
      ivory,
      [
        [s * 12, 12, 9, 2.5],
        [s * 18, 10, 11, 1.9],
        [s * 24, 3, 4, 2.3],
      ],
      9,
    )
    orb(root, [s * 24, 3, 4], 2.6, null, 8)
    for (let j = 0; j < 6; j++) {
      const x = s * (27 + j * 3.1),
        z = -27 + j * 5.9
      tube(
        bone,
        [
          [s * 24, 3, 4, 0.87],
          [x * 0.84, 2, z * 0.45, 0.77],
          [x, 0.5, z, 0.22],
        ],
        6,
      )
    }
  }
}

export function drift(f) {
  const { orb, rod, ring, tube, obstacle, pose, rand } = f
  const skin = 0x755263,
    hide = 0x55384d,
    muscle = 0x713446,
    wound = 0x412636
  // The carcass has settled on one side. The exposed rib ends and the dead
  // light organs on the remaining skin distinguish it from a swimming animal.
  pose([0, 7, 0], [0, -0.28, 0.11], () => {
    orb(skin, [-21, 0, 0], [13.1, 9.6, 12.1], [0.14, 0, 0.15], 18)
    orb(hide, [-9, 0, -4], [18, 10, 8.9], null, 16)
    orb(skin, [13, -1, -2], [13, 7.2, 7.9], [0, 0, -0.17], 15)
    orb(muscle, [0, -0.2, 0], [18, 7.7, 6.7], null, 16)
    orb(wound, [0, 0, 4], [12, 5.3, 4.4])
    orb(hide, [-27, -5, 1], [9.8, 2.3, 9.4], [0, 0, 0.04])
    orb(marrow, [-30, -1.8, 1], [5.8, 1.8, 8.15])
    for (let i = 0; i < 10; i++) {
      const a = i * 0.29 - 1.3
      const x = -27 - Math.cos(a) * 8.6,
        z = 1 + Math.sin(a) * 8.2
      rod(bone, [x, -3.8, z], [x + 0.18, -1 + rand(-1.2, 1), z], 0.41, 0.025, 6)
    }
    for (const s of sides) {
      orb(wound, [-24, 2, s * 10.8], [4.3, 3.6, 1.6])
      orb(0xa7b9aa, [-24, 2, s * 11.5], [3, 2.2, 1.28])
      orb(0x485465, [-24.7, 2, s * 12.14], [1.9, 1.15, 0.74], [0, 0, -0.28])
      ring(hide, [-24, 2, s * 11.77], [3.8, 2.5], 0.7, [0, -0.2 * s, -0.14], 15)
      tube(
        skin,
        [
          [-10, 1, s * 7, 3.9],
          [-16, -2, s * 16, 2.55],
          [-13, -5, s * 24, 1.68],
          [-4, -7, s * 32, 0.16],
        ],
        9,
      )
      for (let k = 0; k < 5; k++) {
        tube(
          hide,
          [
            [-12, 0, s * 8, 1.2],
            [-11 + k * 2, -3, s * 15, 0.95],
            [-3 + k * 2.6, -6, s * (24 - k), 0.12],
          ],
          6,
        )
      }
      tube(
        skin,
        [
          [13, -1, -2, 5],
          [23, -3, 0, 3.7],
          [28, -4, s * 5, 2.25],
          [31, -4, s * 13, 1.64],
          [39, -6, s * 19, 0.17],
        ],
        9,
      )
      for (let i = 0; i < 4; i++) {
        tube(
          hide,
          [
            [21, -3, 0, 1.25],
            [27 + i, -5, s * (3 + i * 2), 1],
            [35 + i, -7, s * (4 + i * 3.5), 0.06],
          ],
          6,
        )
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = -10 + i * 2.67
      const end = rand(-6, -1)
      tube(
        ivory,
        [
          [x + 1, 5, 0, 0.8],
          [x, 7, 4, 0.63],
          [x - 1.5, 4, 8, 0.48],
          [x - 1.5, end, 8.4, 0.28],
        ],
        7,
      )
      tube(
        bone,
        [
          [x, 6, -2, 1],
          [x, 10, -2, 0.72],
          [x + 3, rand(11, 14), -4, 0.09],
        ],
        7,
      )
      if (i % 2) feeders(f, x, 6.6, 4, 4)
    }
    for (let j = 0; j < 21; j++) {
      const a = (TAU * j) / 21
      orb(root, [-21 + 7 * Math.cos(a), 6.45, 6 * Math.sin(a)], [0.78, 0.96, 0.9], null, 6)
    }
    for (let i = 0; i < 10; i++) {
      const z = rand(-9, 9)
      tube(
        hide,
        [
          [-24, 0, z, 0.79],
          [-29, -1, z + 3, 0.61],
          [-37, -4, z + 6, 0.32],
          [-41, -6, z + rand(1, 10), 0.05],
        ],
        5,
      )
    }
    feeders(f, -19, 8.3, 2, 11)
    feeders(f, 15, 4, 0, 6)
    obstacle(-23, 0, 0, 10)
    obstacle(-11, 0, -1, 9)
    obstacle(0, 0, -4, 8.5)
    obstacle(1, -1, 3, 6.4)
    obstacle(13, -1, -2, 7.8)
    obstacle(22, -3, 0, 4)
    obstacle(-16, -2, 16, 2.8)
    obstacle(-16, -2, -16, 2.8)
  })
}
