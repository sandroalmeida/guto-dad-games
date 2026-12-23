import { TAU, sides, light } from './geometry.js'

const basalt = 0x34415a,
  slate = 0x515473,
  lapis = 0x23315a,
  flint = 0x161b36
const chalk = 0xdbd0ad,
  brass = 0xbf8952,
  gold = 0xf4b960,
  verdigris = 0x489897
const lilac = light(0xb67bff, 2.5),
  mint = light(0x59ffdd, 2),
  sun = light(0xffbe54, 2.8)
const flat = [Math.PI / 2, 0, 0]

// A common script connects distant buildings. Inscriptions are built out
// of diagonal strokes and a separate punctuation stone.
function inscription(f, ink, x, y, z, count, size) {
  const { rod, box, rand } = f
  for (let j = 0; j < count; j++) {
    const h = y + j * size * 1.45,
      dir = rand() < 0.5 ? -1 : 1
    const a = [x - 0.37 * size * dir, h, z],
      b = [x + 0.37 * size * dir, h + size, z]
    rod(ink, a, b, size * 0.06, size * 0.06, 4)
    const q = rand(0.1, 0.8)
    rod(
      ink,
      [x + dir * 0.37 * size * (2 * q - 1), h + q * size, z],
      [x + dir * 0.4 * size, h, z],
      0.06 * size,
      0.06 * size,
      4,
    )
    box(
      ink,
      [x - 0.33 * size * dir, h + size * 0.84, z],
      [size * 0.15, size * 0.15, 0.08],
      [0, 0, Math.PI / 4],
    )
  }
}

function steps(f, count, width, z) {
  for (let i = 0; i < count; i++) {
    const height = 1.21 * i + 0.75
    f.box(i % 2 ? slate : basalt, [0, height * 0.5 - 0.3, z - i * 2.7], [width - 0.5 * i, height + 0.6, 2.74])
    for (const s of sides)
      f.box(i % 3 ? brass : gold, [s * (width / 2 - 1 - i * 0.25), height, z - i * 2.7], [1.8, 1, 3])
  }
}

export function choir(f) {
  const { rod, ring, tube, orb, box, obstacle, pose } = f
  steps(f, 5, 27, 43)
  rod(basalt, [0, -2, 0], [0, 5.3, 0], 35, 32, 24)
  ring(brass, [0, 5.32, 0], 27, 0.65, flat, 48)
  ring(mint, [0, 5.36, 0], 24.5, 0.24, flat, 48)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    pose([0, 5.33, 0], [0, a, 0], () => {
      box(brass, [0, 0, 17], [0.75, 0.2, 11])
      box(mint, [0, 0, 22], [1.6, 0.2, 1.6], [0, 0.78, 0])
      obstacle(0, -2.9, 23, 2.8)
    })
  }
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const x = s * (14 + Math.sin(j * 0.81) * 14),
        z = 21 - j * 11
      const h = s === 1 && j === 2 ? 12 : 31 + j * 6
      rod(chalk, [x, 2, z], [x, h, z], 4.1, 2.7, 10)
      for (const k of [6, 8, h - 4, h]) rod(brass, [x, k - 0.55, z], [x, k + 0.55, z], 4.5, 4.5, 10)
      rod(flint, [x, h, z], [x, h + 0.58, z], 3.9, 3.9, 12)
      ring(mint, [x, h + 0.64, z], 3.24, 0.24, flat, 16)
      for (let y = 3; y < h; y += 6) obstacle(x, y, z, 3.48)
      if (h === 12) continue
      rod(lapis, [x, 10, z + 3.5], [x, h - 4, z + 2.65], 1.1, 0.88, 6)
      inscription(f, mint, x, 11, z + 4.45, Math.floor((h - 14) / 4), 2.4)
      // Linked arches form a nave with entrances from all four sides.
      if (j === 0 || j === 4) {
        tube(
          brass,
          [
            [x, h - 1, z, 1.9],
            [x * 0.7, h + 6, z, 1.7],
            [0, h + 10, z, 1.4],
          ],
          8,
          5,
        )
        tube(
          chalk,
          [
            [x, h - 5, z, 2.7],
            [x * 0.55, h + 4, z, 2],
            [0, h + 9, z, 1.5],
          ],
          8,
          5,
        )
      }
    }
    for (let k = 0; k < 5; k++) {
      const x = s * (3 + k * 5.9),
        h = 60 - k * 5,
        z = -31 + k * k * 0.3
      rod(verdigris, [x, -1, z], [x, h, z], 2.6, 2.1, 12)
      rod(gold, [x, h - 2, z], [x, h, z], 2.2, 2.8, 12)
      rod(flint, [x, h, z], [x, h + 0.11, z], 2.28, 2.28, 12)
      rod(mint, [x, 7, z + 2.43], [x, h - 3, z + 2], 0.21)
      box(brass, [x, h - 7, z + 2.1], [2, 3.4, 0.8])
      for (let y = 5; y < h; y += 6) obstacle(x, y, z, 2.55)
    }
    // A toppled pipe, split open at the base.
    rod(chalk, [s * 35, 3, -10], [s * 42, 3, 19], 3.3, 3.8, 10)
    rod(brass, [s * 42, 3, 19], [s * 42.3, 3, 20.4], 4.2, 4.2, 10)
    rod(flint, [s * 42.3, 3, 20.4], [s * 42.4, 3, 20.55], 3.3, 3.3, 10)
  }
  tube(
    brass,
    [
      [0, 41, 21, 1.2],
      [0, 48, 0, 1.2],
      [0, 65, -23, 1.2],
    ],
    8,
    6,
  )
  box(gold, [0, 48, 0], [20, 1.4, 1.6])
  for (let i = -3; i <= 3; i++) {
    const y = 36 - Math.cos(i * 0.86) * 6
    rod(brass, [i * 3, 48, 0], [i * 3, y, 0], 0.19)
    rod(gold, [i * 3, y, 0], [i * 3, y - 5, 0], 0.5, 1.15)
    orb(mint, [i * 3, y - 5, 0], 0.86, null, 7)
  }
  rod(chalk, [0, 5, 0], [0, 9, 0], 8, 5, 12)
  rod(gold, [0, 9, 0], [0, 10, 0], 5, 6, 12)
  orb(mint, [0, 9.85, 0], [3.48, 0.94, 3.48])
  obstacle(0, 5, 0, 5)
}

export function lens(f) {
  const { rod, ring, orb, pose, obstacle, box } = f
  for (const s of sides) {
    rod(basalt, [s * 27, -3, 0], [s * 34, 32, 0], 8, 4.7, 7)
    rod(brass, [s * 33, 29, 0], [s * 34, 36, 0], 5.2, 6.1, 7)
    rod(gold, [s * 37, 35, 0], [s * 6, 35, 0], 1.63)
    orb(verdigris, [s * 34, 35, 0], 5)
    inscription(f, sun, s * 31, 12, 5.7, 4, 2.1)
    for (let j = 0; j < 6; j++) obstacle(s * (27 + 1.36 * j), j * 6, 0, 5.35)
  }
  rod(basalt, [0, -2, 0], [0, 4, 0], 33, 28, 16)
  for (const radius of [13, 17, 23, 26]) ring(brass, [0, 4.16, 0], radius, 0.25, flat)
  for (let i = 0; i < 24; i++) {
    pose([0, 0, 0], [0, (i * TAU) / 24, 0], () => {
      box(i % 3 ? brass : sun, [0, 4.15, 20], [0.51, 0.35, i % 3 ? 3.1 : 5.3])
    })
  }
  pose([0, 35, 0], [0, 0, 0], () => {
    for (let j = 0; j < 3; j++) {
      const r = 30 - 5.8 * j
      pose([0, 0, 0], [[0.28, 1.26, -1][j], [0, -0.46, 1.08][j], 0], () => {
        ring(j % 2 ? verdigris : brass, [0, 0, 0], r, 1.17, [0, 0, 0], 56)
        ring(gold, [0, 0, 0], r - 1.78, 0.22, [0, 0, 0], 56)
        for (let i = 0; i < 24; i++) {
          pose([0, 0, 0], [0, 0, (i * TAU) / 24], () => {
            box(i % 6 === 0 ? sun : brass, [0, r, 0], [0.53, i % 6 === 0 ? 5.5 : 3.12, 1.39])
            if ((i + 5 * j) % 8 === 0) {
              const size = 1.8 + (i % 5) * 0.33
              orb(i % 2 ? slate : verdigris, [0, r, 0], size)
              ring(sun, [0, r, 0], size, 0.21, [1.24, 0, 0], 16)
              obstacle(0, r, 0, size)
            }
          })
        }
      })
    }
    orb(sun, [0, 0, 0], 5.5, null, 24)
    ring(flint, [0, 0, 0], 5.4, 0.5, flat)
    ring(brass, [0, 0, 0], 7.6, 1.3, [1.07, 0.23, 0])
    obstacle(0, 0, 0, 5.5)
    for (const s of sides) {
      rod(gold, [0, 4 * s, 0], [0, 14 * s, 0], 2.5, 0.13, 8)
      orb(sun, [0, 15 * s, 0], 0.76)
    }
  })
}

export function vault(f) {
  const { rod, box, loft, pose, rand, obstacle } = f
  steps(f, 13, 34, 44)
  box(basalt, [0, 6.4, -7], [37, 17, 34])
  for (let x = -12; x <= 12; x += 6) {
    for (let z = -20; z <= 7; z += 6) obstacle(x, 11.5, z, 3.5)
  }
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const z = 25 - j * 17
      for (let i = 0; i < 2; i++) {
        const height = (i ? 18 : 36) + j * 8 + rand(-7, 5)
        const x = s * (i ? 37 : 21)
        pose([x, -4, z], [rand(-0.05, 0.14), rand(-0.11, 0.11), s * rand(0.05, 0.25)], () => {
          const base = [
            [-6, 0, -6],
            [6, 0, -6],
            [6, 0, 6],
            [-6, 0, 6],
          ]
          const cap = [
            [-3, height + 3 * s, -3],
            [3, height - 3 * s, -3],
            [3, height - 3 * s, 3],
            [-3, height + 3 * s, 3],
          ]
          loft(i ? slate : basalt, base, cap)
          loft(
            brass,
            cap,
            cap.map(([a, b, c]) => [a, b + 1.6, c]),
          )
          box(flint, [0, height * 0.43, 5.34], [4, height * 0.94, 1.31], [-3 / height, 0, 0])
          inscription(f, lilac, 0, 7, 6.58, Math.floor((height - 10) / 4.8), 2.8)
          for (const a of sides) {
            rod(gold, [a * 5, 0, 6], [a * 2.5, height - 3 * s * a, 3], 0.31)
          }
          for (let k = 5; k < height; k += 8) obstacle(0, k, 0, 5.35 - (1.87 * k) / height)
        })
      }
    }
  }
  // Shards of the lid hang in a magnetic field above the staircase.
  for (let i = 0; i < 7; i++) {
    pose([0, 0, -6], [0, (TAU * i) / 7, 0], () => {
      const y = 34 + rand(-4, 4)
      rod(verdigris, [0, y - 7, 13], [0, y, 13], 0.01, 2.2, 4)
      rod(slate, [0, y, 13], [0, y + 4, 13], 2.2, 0.01, 4)
      rod(lilac, [0, y - 0.33, 13], [0, y + 0.33, 13], 2.33, 2.33, 4)
      obstacle(0, y, 13, 2.3)
    })
  }
  rod(flint, [0, 18, -6], [0, 36, -6], 0.02, 9, 5)
  rod(lapis, [0, 36, -6], [0, 49, -6], 9, 0.02, 5)
  rod(lilac, [0, 35, -6], [0, 37, -6], 9.12, 9.12, 5)
  for (let i = 0; i < 5; i++) {
    pose([0, 0, -6], [0, (i * TAU) / 5, 0], () => {
      rod(lilac, [0, 19, 0], [0, 36, 9], 0.17)
      rod(lilac, [0, 36, 9], [0, 49, 0], 0.17)
    })
  }
  obstacle(0, 35, -6, 8)
  obstacle(0, 26, -6, 4)
  obstacle(0, 43, -6, 4)
}

export function crown(f) {
  const { box, plate, rod, ring, orb, pose, tube, obstacle } = f
  // Make a colossus from two mirrored half masks. A broken mouth opens
  // into the rear gallery, with the forehead and chin as roof and floor.
  pose([0, 0, -3], [-0.13, 0, 0.089], () => {
    box(basalt, [0, 2, 1], [38, 9, 26])
    box(brass, [0, 6, 15], [29, 1.8, 1.4])
    for (const s of sides) {
      plate(
        slate,
        [
          [s * 12, -6, 11],
          [s * 36, 19, 11],
          [s * 31, 41, 11],
          [s * 10, 34, 11],
        ],
        [0, 0, -22],
      )
      plate(
        basalt,
        [
          [0, 26, 9],
          [s * 32, 38, 9],
          [s * 27, 62, 9],
          [0, 74, 9],
        ],
        [0, 0, -18],
      )
      plate(
        verdigris,
        [
          [s * 12, 23, 16],
          [s * 29, 30, 16],
          [s * 27, 18, 16],
          [s * 14, 5, 16],
        ],
        [0, 0, -9],
      )
      plate(
        brass,
        [
          [s * 14, 20, 16.25],
          [s * 24, 25, 16.25],
          [s * 23, 20, 16.25],
          [s * 15, 10, 16.25],
        ],
        [0, 0, -0.5],
      )
      // Sunken, illuminated eye with a vertical pupil.
      pose([s * 18, 41, 12], [0, 0, s * 0.28], () => {
        orb(flint, [0, 0, 0], [13, 6.5, 4.9])
        ring(gold, [0, 0, 2], [12, 5.6], 1.39)
        orb(lilac, [0, 0, 3], [8.7, 3.8, 2.83])
        orb(flint, [0, 0, 5.5], [1.3, 3.15, 0.92])
      })
      tube(
        brass,
        [
          [0, 44, 16, 2.14],
          [s * 16, 49, 15, 3],
          [s * 31, 55, 11, 2],
          [s * 39, 63, 7, 0.35],
        ],
        7,
      )
      for (let i = 0; i < 4; i++) {
        const x = s * (4 + i * 7.3)
        plate(
          i % 2 ? brass : verdigris,
          [
            [x - 3, 52, 4],
            [x + 3, 52, 4],
            [s * (8 + 16 * i), 88 - i * 6, 4],
          ],
          [0, 0, -6],
        )
        rod(gold, [x, 58, 4.5], [s * (8 + 16 * i), 88 - i * 6, 4.5], 1.34, 0.16)
      }
      for (let i = 0; i < 5; i++) {
        const y = 13 + i * 7
        plate(
          i % 2 ? basalt : slate,
          [
            [s * 28, y, 0],
            [s * 29, y + 11, 0],
            [s * (49 + i * 3), y + 14, 0],
          ],
          [0, 0, -9],
        )
        rod(brass, [s * 29, y, 1], [s * (49 + i * 3), y + 14, 1], 1.04, 0.18)
      }
      ring(brass, [s * 35, 22, 11], [7, 11], 1.66, [0, s * 0.36, 0])
      orb(lilac, [s * 35, 11, 11], 1.47)
      rod(verdigris, [s * 35, 10, 11], [s * 35, 0, 11], 2.1, 0.1, 6)
      for (let i = 0; i < 3; i++) {
        const x = s * (8 + i * 3)
        rod(chalk, [x, 25 + i, 14], [x, 17 - i, 14], 1.68, 0.24)
        rod(brass, [x, 24 + i, 14], [x, 23 + i, 14], 1.71, 1.67)
      }
      for (const [x, y, z, r] of [
        [19, 16, 6, 8],
        [23, 27, 4, 11],
        [21, 40, 5, 12],
        [11, 51, 0, 11],
        [9, 61, 0, 9],
        [7, 33, 3, 10],
        [10, 2, 0, 6],
      ]) {
        obstacle(s * x, y, z, r)
      }
    }
    orb(slate, [0, 30, 6], [11, 13.2, 8.4])
    rod(gold, [0, 18, 14], [0, 40, 14], 5.6, 1.77, 4)
    rod(verdigris, [0, 44, 13], [0, 65, 13], 3.6, 6.26, 5)
    ring(gold, [0, 62, 15], 6.1, 1)
    orb(lilac, [0, 62, 17], [4.3, 4.3, 3])
    inscription(f, sun, 0, 46, 20, 3, 2.35)
    obstacle(0, 25, 11, 7)
    obstacle(0, 53, 8, 9)
    obstacle(0, 3, 7, 5)
  })
}

export function garden(f) {
  const { pose, ring, rod, orb, obstacle, rand, tube } = f
  const skin = 0x368e8e,
    gill = 0xb25391,
    rose = light(0xff759c, 1.65)
  // A deep-sea pearl farm. The stone cradle has become overgrown with
  // a forest of cupped, many-ribbed petals.
  for (let j = 0; j < 9; j++) {
    pose([0, 0, 0], [0, (TAU * j) / 9, 0], () => {
      const h = rand(21, 38)
      tube(
        skin,
        [
          [0, 2, 5, 3.5],
          [0, 5, 15, 3],
          [0, h * 0.52, 25, 2],
          [0, h, 17, 0.22],
        ],
        9,
        5,
      )
      for (const s of sides) {
        tube(
          gill,
          [
            [0, 5, 15, 1.3],
            [s * 5, h * 0.45, 23, 2.33],
            [s * 3, h * 0.76, 22, 1.87],
            [0, h, 17, 0.15],
          ],
          8,
          5,
        )
        tube(
          rose,
          [
            [s * 3, 6, 16, 0.24],
            [s * 7, h * 0.45, 23, 0.24],
            [s * 5, h * 0.76, 22, 0.19],
            [0, h, 17, 0.08],
          ],
          5,
          4,
        )
      }
      tube(
        brass,
        [
          [0, 5, 14, 0.8],
          [0, h * 0.52, 27, 0.58],
          [0, h, 17, 0.23],
        ],
        7,
        4,
      )
      orb(rose, [0, h, 17], 0.81, null, 7)
      obstacle(0, h * 0.52, 25, 2.34)
      obstacle(0, 6, 16, 3.32)
      // Long seeded filaments rising above each cup.
      const a = rand(-6, 6)
      tube(
        skin,
        [
          [0, 0, 15, 1.6],
          [a * 0.64, h * 0.42, 31, 0.76],
          [a, h, 32, 0.47],
          [a * 0.63, h + 9, 26, 0.16],
        ],
        6,
        5,
      )
      for (let j = 0; j < 4; j++) {
        const t = j / 3
        orb(
          j % 2 ? mint : rose,
          [a * (1 - 0.37 * t), h + 9 * t, 32 - 6 * t],
          [0.51, 1, 0.51],
          [0.2, 0, -0.12],
          7,
        )
      }
    })
  }
  rod(verdigris, [0, -2, 0], [0, 9, 0], 17, 11, 12)
  rod(gold, [0, 9, 0], [0, 12, 0], 11, 13, 12)
  ring(mint, [0, 11.7, 0], 12.8, 0.29, flat)
  for (let j = 0; j < 6; j++) {
    pose([0, 0, 0], [0, (TAU * j) / 6, 0], () => {
      tube(
        gold,
        [
          [0, 10, 8, 1.6],
          [0, 14, 9.6, 1.24],
          [0, 18, 7, 0.34],
        ],
        7,
      )
      obstacle(0, 6, 7, 5.5)
    })
  }
  orb(light(0xc1fff9, 1.07), [0, 22, 0], 7.7, null, 24)
  ring(rose, [0, 22, 0], 8.8, 0.15, [1.42, 0.25, 0.8])
  ring(brass, [0, 22, 0], 9, 0.24, [1.82, -0.1, 0.4])
  obstacle(0, 22, 0, 7.7)
  obstacle(0, 6, 0, 7)
}
