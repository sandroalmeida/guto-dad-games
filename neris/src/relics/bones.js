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
    // Vertebral centrum, ball joints and paired transverse processes.
    rod(bone, [x, y, z - 1.81], [x, y, z + 1.7], 2.63 * size, 3.05 * size, 11)
    ring(ivory, [x, y, z + 1.31], [2.91 * size, 2.83 * size], 0.51 * size, [0, 0, i * 0.47], 13, 5)
    for (const side of sides) {
      orb(
        bone,
        [x + side * 2.14 * size, y + 0.48, z],
        [1.65 * size, 1.72 * size, 2.24],
        [0, side * 0.27, 0],
        8,
      )
      tube(
        ivory,
        [
          [x, y + size, z, 1.78 * size],
          [x + side * 3 * size, y + 1.63 * size, z, 1.27 * size],
          [x + side * 5.21 * size, y + 0.24, z - 1, 0.62 * size],
        ],
        7,
      )
    }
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
      tube(ivory, ribs, 11, 5)
      // Ventral costal groove and a broken end with exposed trabeculae.
      tube(
        bone,
        ribs.map(([a, b, c, d]) => [a, b, c - 0.89 * d, d * 0.23]),
        6,
        4,
      )
      if (ribs.length === 3) {
        const [a, b, c] = ribs[2]
        for (let i = 0; i < 7; i++)
          rod(
            bone,
            [a, b, c + rand(-0.8, 0.8)],
            [a + s * rand(0.8, 1.6), b - rand(0.3, 1.62), c + rand(-1, 1)],
            0.24,
            0.02,
            5,
          )
      }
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
    orb(ivory, [0, 26, 0], [12.5, 7.4, 9.1], null, 25)
    // The nasal ridge continues the sagittal crest. The separated sockets
    // and a long maxilla leave passages under the eyes, not painted voids.
    tube(
      bone,
      [
        [0, 28, -9, 1.61],
        [0, 34, -5, 2.25],
        [0, 35, 3, 1.39],
        [0, 27, 11, 0.48],
      ],
      9,
      4,
    )
    f.illuminate([0, 29, 8], 12, 0x87ebce, 0.38)
    for (const s of sides) {
      tube(
        ivory,
        [
          [s * 0.48, 31, 3, 1.43],
          [s * 3.16, 31, 7, 1.67],
          [s * 3.2, 25, 13, 1.5],
          [s * 2, 20, 16, 0.77],
        ],
        10,
        4,
      )
      orb(marrow, [s * 2.75, 23, 14.33], [1.05, 2.39, 0.77], [0.64, s * 0.32, s * -0.11], 12)
      tube(
        bone,
        [
          [s * 2.1, 21, 14, 1.18],
          [s * 6.51, 20.3, 13.8, 1.49],
          [s * 12.68, 20, 9, 1.25],
          [s * 15, 22, 2, 0.97],
        ],
        9,
        3,
      )
      for (let i = 0; i < 4; i++) {
        tube(
          bone,
          [
            [s * 13.5, 18 + i * 2, -2, 1.32],
            [s * 17, 17 + i * 2.32, -5, 1.13],
            [s * (20 + i * 0.48), 14 + i * 2.7, -14, 0.21],
          ],
          8,
          3,
        )
      }
      // Paired rami meet at the chin. A second, shorter bone braces the hinge.
      tube(
        ivory,
        [
          [s * 11.5, 11, -2, 2.8],
          [s * 15.7, 18, -1, 1.92],
          [s * 16.25, 21, 6, 1.21],
          [s * 11.62, 18, 11, 0.89],
        ],
        10,
        4,
      )
      orb(bone, [s * 12, 12, -0.5], [4.35, 4, 3.8], [0, 0, 0.06 * s], 14)
      tube(
        bone,
        [
          [s * 13.5, 13, -3, 1.96],
          [s * 15, 10, 1, 1.94],
          [s * 12, 3, 10, 1.23],
          [s * 2, 0.93, 19, 0.58],
        ],
        9,
        3,
      )
      for (let j = 0; j < 7; j++) {
        const t = j / 7
        const w = s * (6.7 + t * 9.6)
        tube(
          bone,
          [
            [w, 29.7 + t, 0.5 + 8 * (1 - t), 0.47],
            [w + s * 1.3, 32 + t, 6 * (1 - t), 0.42],
            [w + s * 4, 31 + t, -4, 0.14],
          ],
          6,
          2,
        )
      }
    }
    orb(bone, [0, 1.72, 18.4], [3.9, 2.34, 2.27], null, 14)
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
      orb(0x322b27, [s * 9.7, 24, 7.47], [5.31, 4.67, 4.09], [0, s * 0.43, 0], 20)
      // Asymmetric orbit flares, thick upper brow and eroded lower bridge.
      const eye = []
      for (let j = 0; j < 20; j++) {
        const a = (j * TAU) / 20,
          x = Math.cos(a) * 5.74
        eye.push([
          s * (10.37 + x),
          24.8 + Math.sin(a) * 3.94 + x * 0.33,
          10.11 - x * 0.54,
          1.33 + 0.58 * Math.sin(a) + rand(-0.18, 0.17),
        ])
      }
      tube(ivory, eye, 10, 2, true)
      tube(
        ivory,
        [
          [s * 3.2, 24.7, 13.55, 1.44],
          [s * 7.78, 28, 10.12, 1.71],
          [s * 15, 30.9, 8, 2.16],
          [s * 20, 31.6, 4, 0.28],
        ],
        10,
        5,
      )
      for (let j = 0; j < 8; j++) {
        const x = 5 + j * 1.25
        rod(
          bone,
          [s * x, 27 + j * 0.57, 11.45 - j * 0.51],
          [s * (x + 1.94), 30 + j * 0.51, 10.83 - j * 0.52],
          0.73,
          0.11,
          6,
        )
      }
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
        const drop = rand(2.38, 6.1)
        orb(bone, [x, 19.74, z + 0.38], [1.28, 1.62, 1.68], null, 9)
        if (s !== -1 || i !== 2)
          tube(
            enamel,
            [
              [x, 19, z, 0.89],
              [x * 1.03, 19 - drop * 0.6, z + 0.84, 0.58],
              [x, 19 - drop, z + 0.59, 0.028],
            ],
            9,
            3,
          )
        else rod(marrow, [x, 18, z], [x + 0.1, 17.58, z + 0.15], 0.68, 0.41, 7)
        const y = 2 + i * 0.95
        orb(bone, [x, y - 0.3, z + 1], [1.51, 1.39, 2.19], null, 9)
        tube(
          enamel,
          [
            [x, y, z + 1, 0.76],
            [x, y + 1.71, z + 1.4, 0.55],
            [x * 0.97, y + rand(2.6, 5.4), z + 0.66, 0.032],
          ],
          8,
          3,
        )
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
    // Seafloor pressure has flattened the abdomen. Model the whole tapered
    // mantle as a continuous surface, with tissue receding between the ribs.
    f.sheet(skin, 42, 64, (u, t) => {
      const a = TAU * u,
        x = t * 62 - 35
      const girth = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.43)
      const r = girth * (1.31 - 0.59 * t + 0.09 * Math.sin(t * 8.7) + 0.035 * Math.cos(a * 5 + t * 18))
      const tear = Math.max(0, Math.cos(x * 0.104)) * Math.max(0, Math.sin(a))
      return [
        x,
        Math.cos(a) * 8.93 * r - 2.43 * t * t + 1.14,
        Math.sin(a) * 10.52 * r - 4.13 * tear,
        0.54 + 0.29 * Math.cos(a) + 0.11 * Math.cos(a * 16),
      ]
    })
    orb(skin, [-21, 0, 0], [13.1, 9.6, 12.1], [0.14, 0, 0.15], 26)
    f.illuminate([0, 9.6, 5.7], 18, 0x90ffd5, 0.92)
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
      // Stranded fins retain scraps of the web between torn rays.
      f.sheet(hide, 24, 14, (u, t) => {
        const scallop = Math.pow(Math.sin(u * Math.PI * 6), 2)
        return [
          -15 + 18 * u + 5 * t,
          -0.7 - 4.7 * t + Math.sin(u * 8) * 0.38,
          s * (7 + t * (19 - 10 * u - scallop * 3)),
          0.46 + 0.29 * t + 0.2 * scallop,
        ]
      })
      f.sheet(skin, 25, 12, (u, t) => {
        const fringe = Math.pow(Math.sin(u * Math.PI * 7), 2)
        return [
          19 + t * (16 + u * 2 - 2.3 * fringe),
          -3.23 - t * 2.3 + 0.53 * Math.cos(u * 14),
          s * (u * 3 + t * u * 15),
          0.52 + 0.49 * fringe,
        ]
      })
      for (let j = 0; j < 9; j++) {
        const x = -22 + j * 0.78,
          h = rand(-2, 1.8)
        tube(
          wound,
          [
            [x, 7, 7 * s, 0.48],
            [x + 0.53, 4.3, 10.61 * s, 0.39],
            [x + 1.3, h, 11.7 * s, 0.21],
            [x + 0.62, -3, 9.6 * s, 0.052],
          ],
          7,
        )
      }
      for (let j = 0; j < 6; j++) {
        const x = -15 + j * 4.1,
          h = rand(6.8, 9.7)
        tube(
          hide,
          [
            [x, 2, -4 * s, 1.3],
            [x + 0.84, h, -5.44 * s, 0.8],
            [x + 3.22, h + 1, -6.81 * s, 0.07],
          ],
          7,
        )
      }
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
      const ribLength = rand(-4, -1)
      tube(
        muscle,
        [
          [x, 5, 8, 0.5],
          [x + 0.3, 1, 8.8, 0.42],
          [x + 0.9, ribLength, 8.13, 0.1],
        ],
        6,
        3,
      )
      for (const s of sides) {
        tube(
          wound,
          [
            [x, 4, 7, 0.25],
            [x + 0.7 * s, rand(1, 3), 8.24, 0.12],
            [x + 1.7 * s, -2, 8.08, 0.02],
          ],
          5,
          2,
        )
      }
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
