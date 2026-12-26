import { fan } from './colony.js'
import { TAU, sides, light } from './geometry.js'

const iron = 0x35455a,
  carbon = 0x162435,
  nickel = 0x788996,
  shell = 0xb6c5bf
const rust = 0xa2542b,
  ochre = 0xe39a36,
  red = 0xae442c
const amber = light(0xff883a, 2.8),
  ice = light(0x69edff, 2.5),
  warning = light(0xff4f25, 2.3)

// Breached fuel lines, braided cable bundles and climbing rails. One-metre
// stations on the handrail give a reference for the scale of these ships.
function rupture({ tube, rand }, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const u = x + rand(-0.53, 0.53),
      depth = rand(1, 4),
      h = rand(1.23, 6)
    tube(
      [carbon, rust, nickel][i % 3],
      [
        [u, y, z, 0.14],
        [u - 0.55, y - 0.79, z - depth, 0.13],
        [u + 0.31, y - 0.7 * h, z - depth * 1.5, 0.11],
        [u + rand(0.36, 1.5), y - h, z - depth * 1.54, 0.048],
      ],
      5,
      3,
    )
  }
}
function catwalk({ box, rod }, x, y, z, length) {
  box(iron, [x, y, z], [2.17, 0.46, length])
  const n = Math.floor(length / 1.7)
  for (let i = 0; i <= n; i++) {
    const a = z + length * (i / n - 0.5)
    rod(ochre, [x, y, a], [x, y + 1.45, a], 0.075, 0.075, 5)
    box(nickel, [x, y + 0.23, a], [2.27, 0.072, 0.24])
  }
  for (const h of [0.74, 1.44])
    rod(nickel, [x, y + h, z - length * 0.5], [x, y + h, z + length * 0.5], 0.062, 0.062, 5)
}
function hatch({ ring, rod, box }, r) {
  rod(carbon, [0, 0, -0.24], [0, 0, 0.2], r * 1.24, r * 1.24, 14)
  rod(nickel, [0, 0, 0.19], [0, 0, 0.44], r, r, 14)
  ring(ochre, [0, 0, 0.3], r * 1.05, 0.12, undefined, 14)
  ring(rust, [0, 0, 0.61], r * 0.45, 0.055, undefined, 12, 5)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    const u = r * Math.cos(a),
      v = r * Math.sin(a)
    rod(iron, [0, 0, 0.58], [u * 0.48, v * 0.48, 0.58], 0.046, 0.046, 4)
    box(iron, [u * 0.96, v * 0.96, 0.45], [0.46, 0.16, 0.16], [0, 0, a])
  }
  box(warning, [0, r * 1.18, 0.26], [0.48, 0.092, 0.12])
}
function flotsam({ box, rand, rod, tube }) {
  for (const s of sides) {
    for (let j = 0; j < 35; j++) {
      const x = s * rand(16, 45),
        z = rand(-25, 39),
        r = rand(0.37, 2)
      if (j % 3)
        box(
          [iron, rust, nickel, shell][j % 4],
          [x, 0.11, z],
          [r * 2.7, r * 0.4, r * 0.95],
          [rand(-0.3, 0.3), rand(0, TAU), rand(-0.35, 0.35)],
        )
      else rod(rust, [x, 0.24, z], [x + 2 * r, 0.29, z + 1.25 * r], 0.23 * r)
    }
    tube(
      iron,
      [
        [s * 18, 0.31, 23, 0.24],
        [s * 24, 0.23, 32, 0.23],
        [s * 29, 0.27, 31, 0.22],
        [s * 37, 0.2, 39, 0.21],
      ],
      6,
      5,
    )
  }
}

// An octagonal through-hull. The dark shell is continuous and the lighter
// armor plates are individually fitted, with gaps exposing the old frame.
function corridor(f, from, to, radius, count, paint, lamps, broken = false) {
  const { loft, rod, obstacle, rand } = f
  const length = (to - from) / count
  function corner(i, r, z) {
    const a = ((i + 0.5) * TAU) / 8
    return [1.2 * r * Math.cos(a), r * Math.sin(a), z]
  }
  function sector(c, i, z1, z2, r, h, inset = 0) {
    const profile = (z) => [
      corner(i + inset, r, z),
      corner(i + 1 - inset, r, z),
      corner(i + 1 - inset, r + h, z),
      corner(i + inset, r + h, z),
    ]
    loft(c, profile(z1), profile(z2))
  }
  const deck = -0.92388 * radius
  const scale = radius / 10
  for (const s of sides) {
    // Low service bays, runway lights, overhead pipework, loose cables.
    const wall = s * radius * 1.103
    for (let j = 0; j < count; j++) {
      const z = from + (j + 0.5) * length
      if (broken && j === 0) continue
      for (let k = 0; k < 3; k++) {
        f.rod(
          [nickel, carbon, rust][k],
          [s * (1.9 + k * 0.7), -deck - 0.31, z - length * 0.5],
          [s * (1.9 + k * 0.7), -deck - 0.31, z + length * 0.5],
          0.24,
          0.24,
          6,
        )
        f.box(iron, [wall * 0.98, -1.5 + 1.33 * k, z], [0.78, 0.36, length - 0.87])
      }
      f.pose([wall * 0.93, 0, z], [0, (-s * Math.PI) / 2, 0], () => {
        f.box(carbon, [0, 0, -0.06], [5.6, 4.4, 0.32])
        f.box(nickel, [0, 0, 0.12], [5.18, 4, 0.17])
        if (j % 2 === 0) hatch(f, 1.24)
        else
          for (let i = 0; i < 6; i++)
            f.box(iron, [0, -1.41 + 0.56 * i, 0.36], [4.4, 0.29, 0.37], [0.33, 0, 0])
        f.box(lamps, [0, 2.31, 0.27], [3, 0.18, 0.28])
      })
      for (let k = 0; k < 4; k++) {
        const a = z + length * (k / 4 - 0.375)
        f.box(
          j % 2 ? nickel : iron,
          [s * 2.06 * scale, deck + 0.18, a],
          [3.99 * scale, 0.46, length * 0.25 - 0.092],
        )
        f.box(ochre, [s * 3.22 * scale, deck + 0.49, a], [0.19, 0.045, length * 0.21])
      }
      f.box(j % 3 ? lamps : rust, [s * 3.96 * scale, deck + 0.55, z], [0.17, 0.27, length - 0.92])
      if (j % 2 === 1) rupture(f, s * 4, -deck + 0.32, z + 1.82, 3)
    }
    if (radius > 8) catwalk(f, s * 7.87, -3.17, from + length * 1.75, length * 1.38)
  }
  f.illuminate([0, 2, to - 8], radius * 1.88, lamps.hex, 1.66)
  f.illuminate([0, -2, from + length], radius * 1.82, 0xff6026, 1.38)
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < count; j++) {
      const z = from + length * j
      const gap = broken && j === 0 && i < 4
      if (gap) {
        const p = corner(i, radius, z + length)
        rod(iron, p, [p[0] + rand(-2, 2), p[1] + rand(-1, 3), z + rand(1, 4)], 0.8, 0.12, 5)
        continue
      }
      sector(iron, i, z, z + length, radius, 2.8)
      sector((j + i) % 4 ? paint : nickel, i, z + 0.25, z + length - 0.25, radius + 2.65, 0.8, 0.025)
      sector(j === count - 1 || j === 0 ? ochre : carbon, i, z, z + 0.9, radius - 0.8, 4.2)
      sector(lamps, i, z + 1, z + 1.24, radius - 0.2, 0.5, 0.19)
      if (i % 2 === 1) {
        const [x, y] = corner(i + 0.5, radius + 1, z)
        for (let k = 0; k < 2; k++) obstacle(x, y, z + ((k + 0.5) * length) / 2, 2.6)
      }
      if (i % 2 === 0 && j % 2 === 0) {
        rod(nickel, corner(i + 0.24, radius, z), corner(i + 0.24, radius, z + length), 0.33)
        rod(
          lamps,
          corner(i + 0.68, radius - 0.1, z + 1.5),
          corner(i + 0.68, radius - 0.1, z + length - 1),
          0.16,
        )
      }
    }
    sector(carbon, i, to - 0.6, to + 0.25, radius - 0.8, 4.5)
    sector(paint, i, to + 0.2, to + 0.5, radius - 0.6, 4, 0.04)
    sector(carbon, i, to + 0.48, to + 0.73, radius + 0.33, 1.01, 0.14)
    sector(lamps, i, to + 0.71, to + 0.77, radius + 0.65, 0.38, 0.18)
    for (const k of [0.1, 0.9]) {
      const pt = corner(i + k, radius + 0.93, to + 0.42)
      rod(nickel, pt, [pt[0], pt[1], to + 0.93], 0.32, 0.3, 6)
      rod(carbon, [pt[0], pt[1], to + 0.91], [pt[0], pt[1], to + 0.97], 0.12, 0.12, 6)
    }
    if (i === 0 || i === 2) {
      const pt = corner(i + 0.55, radius + 2.7, to + 0.51)
      f.pose(pt, [-0.13, 0, 0.32], () => fan(f, 1.6))
    }
  }
}

function thruster(f, r, length, lamps) {
  const { rod, ring, obstacle, pose, box } = f
  rod(iron, [0, 0, -length], [0, 0, -3], r * 0.74, r, 16)
  for (let i = 0; i < 5; i++) {
    const z = -length * (0.23 + i * 0.15)
    const size = r * (1.02 - 0.04 * i)
    rod(i === 1 ? ochre : nickel, [0, 0, z - 1], [0, 0, z], size, size, 16)
    obstacle(0, 0, z, size * 0.88)
  }
  if (r > 4) f.illuminate([0, 0, -0.3], r * 1.62, lamps.hex, 1.62)
  rod(carbon, [0, 0, -3.1], [0, 0, -2.5], r, r, 16)
  ring(nickel, [0, 0, -1.3], r * 0.9, 0.77)
  ring(lamps, [0, 0, -2.2], r * 0.66, 0.22)
  rod(iron, [0, 0, -2.5], [0, 0, -0.6], r * 0.41, r * 0.26)
  rod(lamps, [0, 0, -0.6], [0, 0, -0.46], r * 0.18)
  for (let i = 0; i < 12; i++) {
    pose([0, 0, 0], [0, 0, (i * TAU) / 12], () => {
      box(nickel, [0, r * 0.96, -length * 0.34], [0.45, 0.27, length * 0.47], [0.072, 0, 0])
      box(iron, [0, r * 0.96, -length * 0.33], [0.29, 0.45, length * 0.39], [0.072, 0, 0])
      box(iron, [0, r * 0.93, -2.3], [0.33 * r, 1.4, 4], [0.12, 0, 0])
      box(ochre, [0, r * 0.94, -0.12], [r * 0.147, 0.31, 0.43])
      box(nickel, [0, r * 0.49, -2.1], [0.5, r * 0.45, 0.3], [0, 0, 0.23])
    })
  }
}

function struts(f, x, y, z, dz, paint) {
  const { rod, box } = f
  for (let i = 0; i < 5; i++) {
    const depth = z + i * dz
    rod(paint, [x, y - 3, depth], [x, y + 3, depth + dz], 0.38, 0.38, 5)
    rod(paint, [x, y + 3, depth], [x, y - 3, depth + dz], 0.38, 0.38, 5)
    box(iron, [x, y, depth], [1, 6, 0.9])
  }
  for (const s of sides) box(paint, [x, y + 3 * s, z + 2.5 * dz], [1, 1.2, 5 * dz])
}

export function kora(f) {
  const { box, plate, loft, rod, pose, obstacle, rand } = f
  flotsam(f)
  pose([0, 14, 2], [0.043, 0, -0.074], () => {
    corridor(f, -32, 36, 10, 6, shell, ice, true)
    for (const s of sides) {
      // Swept delta wings. The starboard tip snapped off at the inner spar.
      const span = s === 1 ? 47 : 59
      const end = span * s
      plate(
        nickel,
        [
          [s * 10, -2, -26],
          [end, -5, 14],
          [end, -5, 23],
          [s * 10, -2, 16],
        ],
        [0, 3, 0],
      )
      plate(
        shell,
        [
          [s * 14, 0.92, -20],
          [end, -2, 15],
          [end, -2, 21],
          [s * 14, 0.92, 14],
        ],
        [0, 0.42, 0],
      )
      plate(
        red,
        [
          [s * 16, 1.55, -12],
          [end, -1.5, 17],
          [end, -1.5, 20],
          [s * 16, 1.55, -5],
        ],
        [0, 0.1, 0],
      )
      for (let j = 0; j < 6; j++) {
        const x = s * (18 + j * 5)
        obstacle(x, -1, j * 3 - 3, 3.5)
        box(iron, [x, 0.9 - 0.36 * j, 10 + j * 1.25], [1, 1, 7 - 0.5 * j])
      }
      if (s < 0) {
        plate(
          iron,
          [
            [end, -4, 7],
            [end, 5, 21],
            [end, 6, 27],
            [end, -4, 23],
          ],
          [1.2, 0, 0],
        )
        box(warning, [end, 5.8, 24], [1.5, 0.5, 6])
      } else {
        for (let j = 0; j < 9; j++) {
          rod(j % 2 ? iron : nickel, [end, -3, 14 + j], [end + rand(1, 6), rand(-6, -1), 14 + j], 0.56, 0.15)
        }
        box(nickel, [54, -11, 32], [10, 2.6, 18], [0.16, 0.82, -0.27])
        box(warning, [46, -2.2, 16], [0.5, 0.7, 3.5])
      }
      pose([s * 21, 0, 31], [0, 0, 0], () => thruster(f, 6.3, 38, s < 0 ? ice : amber))
      pose([s * 33, -1, 26], [0, 0, 0], () => thruster(f, 3.2, 26, ice))
      for (let i = 0; i < 6; i++) {
        const z = 4 + i * 3.2
        rod(ochre, [s * 14, 6, z], [s * 18, 5, z + 0.65], 0.58, 0.45, 6)
      }
      catwalk(f, s * 12.74, 7.3, 0, 31)
      rupture(f, s * 19, 4, 28, 7)
      // Tall split rudders with gilded caps and vertical serial bands.
      pose([s * 21, 4, 0], [0, 0, -s * 0.24], () => {
        plate(
          shell,
          [
            [-1, -1, 0],
            [-1, 16, 20],
            [-1, 16, 26],
            [-1, -1, 22],
          ],
          [2, 0, 0],
        )
        plate(
          red,
          [
            [-1.1, 11, 14],
            [-1.1, 15, 19],
            [-1.1, 15, 26],
            [-1.1, 11, 25],
          ],
          [2.2, 0, 0],
        )
        box(amber, [0, 16, 23], [2.15, 0.42, 6])
        obstacle(0, 7, 16, 2)
        obstacle(0, 13, 21, 1.8)
      })
      loft(
        shell,
        [
          [s * 8, -4, -20],
          [s * 16, -6, -20],
          [s * 16, 6, -20],
          [s * 8, 8, -20],
        ],
        [
          [s * 6, -4, -58],
          [s * 9, -4, -58],
          [s * 9, 0, -58],
          [s * 6, 0, -58],
        ],
      )
      for (let j = 0; j < 6; j++) {
        box(carbon, [s * 12, 6.5 - j * 0.55, -23 - j * 2.4], [4, 0.9, 1.45], [-0.2, 0, 0])
        obstacle(s * (12 - j * 0.7), 0, -24 - j * 5, 3.1)
      }
      box(amber, [s * 7.5, -1, -58], [2.3, 0.85, 0.35])
      for (let j = 0; j < 10; j++) {
        box(j % 3 ? amber : carbon, [s * 7.8, -8.86, 30 - j * 6], [0.24, 0.36, 3.2])
      }
      // Splayed landing ramp beyond the stern.
      plate(
        iron,
        [
          [s * 6, -9.3, 35],
          [s * 8.5, -9.3, 35],
          [s * 9, -15, 49],
          [s * 6, -15, 49],
        ],
        [0, 0.6, 0],
      )
      rod(ice, [s * 6, -8.7, 35], [s * 6, -14.4, 49], 0.15)
    }
    plate(
      nickel,
      [
        [-6, -9.3, 35],
        [6, -9.3, 35],
        [6, -15, 49],
        [-6, -15, 49],
      ],
      [0, 0.5, 0],
    )
    // Broken observation blister, forward stays and a folded sensor mast.
    for (const s of sides) {
      rod(nickel, [s * 5, 13, 10], [1.2, 26, 6], 0.128)
      rod(iron, [s * 3.5, 18, -6], [s * 4.5, 23, -5], 0.34, 0.1)
      box(carbon, [s * 4.4, 22, -5], [1.09, 1.71, 3.83], [0, 0, 0.13 * s])
      catwalk(f, s * 5.8, 14.3, -1.7, 19)
      f.pose([s * 6, 15, 9], [0, -s * 0.18, 0], () => fan(f, 2.2))
    }
    f.pose([1.19, 25, 6.01], [0, 0.38, 0.24], () => {
      rod(iron, [-3, 0, 0], [3, 0, 0], 0.17)
      f.ring(nickel, [0, 0, 0], [3.3, 1.38], 0.18)
      f.ring(iron, [0, 0, 0.2], [2.64, 0.87], 0.1)
    })
    box(iron, [0, 12, 0], [12, 4, 36])
    box(shell, [0, 15, 2], [9, 4, 25])
    box(carbon, [0, 17, -3], [8, 2, 20])
    for (let j = 0; j < 7; j++) {
      for (const s of sides) box(ice, [s * 4.04, 17, -11 + 2.55 * j], [0.17, 0.67, 1.95])
      box(nickel, [0, 14.5, 17 + j * 2.5], [7, 1.25, 0.88])
    }
    box(ice, [0, 17, 7.1], [6, 0.77, 0.14])
    box(shell, [0, 18.4, -3], [8.8, 1, 21])
    rod(iron, [0, 18, 3], [1.3, 28, 7], 0.47, 0.18)
    box(warning, [1.3, 28, 7], [0.6, 0.6, 0.6])
    for (const z of [-10, -4, 2, 8]) obstacle(0, 15, z, 4)
    // Broken conduits hanging just inside the hangar.
    for (let i = 0; i < 5; i++) {
      const z = rand(12, 32)
      f.tube(
        iron,
        [
          [7, 8, z, 0.2],
          [6, 4, z + 1, 0.18],
          [8, rand(2, 4), z + 3, 0.15],
          [8, 8, z + 4, 0.19],
        ],
        5,
      )
    }
  })
}

export function atlas(f) {
  const { box, plate, rod, pose, obstacle, rand } = f
  flotsam(f)
  function cargo(x, y, z) {
    const c = [rust, shell, nickel, ochre, iron][Math.floor(rand(0, 5))]
    box(c, [x, y, z], [8, 7, 12])
    for (const s of sides) {
      for (let j = 0; j < 6; j++) box(iron, [x + s * 4, y, z + 1.85 * j - 4.6], [0.5, 5.8, 0.45])
      box(carbon, [x, y, z + s * 6], [6.8, 5.6, 0.2])
      box(c, [x, y, z + s * 6.15], [5.95, 4.94, 0.16])
      for (const k of sides) {
        rod(iron, [x + k * 1.81, y - 2.8, z + s * 6.38], [x + k * 1.81, y + 2.8, z + s * 6.38], 0.09, 0.09, 5)
        box(ochre, [x + k * 1.46, y - 0.62, z + s * 6.5], [1.1, 0.21, 0.21])
      }
      box(carbon, [x, y, z + s * 6.31], [0.12, 5, 0.12])
      box(shell, [x + 1.3, y + 1.4, z + s * 6.24], [2, 0.62, 0.21])
    }
    obstacle(x, y, z - 2.6, 3.8)
    obstacle(x, y, z + 2.6, 3.8)
  }
  pose([-6, 16, 37], [0.13, -0.18, 0.12], () => {
    corridor(f, -22, 26, 9, 4, ochre, amber, true)
    for (const s of sides) {
      box(iron, [s * 16, 1, 0], [6, 17, 37])
      box(nickel, [s * 19, 1, 1], [1, 11, 32])
      pose([s * 18, 0, 28], [0, 0, 0], () => thruster(f, 5.7, 39, amber))
      catwalk(f, s * 17, 10.8, 1.5, 29.7)
      rupture(f, s * 17, 5, -15, 9)
      struts(f, s * 21.5, 0, -23, 8, ochre)
      box(iron, [s * 17, -10, 18], [7, 6, 15])
      box(red, [s * 17, -11, 23], [7.4, 3.5, 6])
      box(warning, [s * 17, -10, 26], [5, 0.5, 0.3])
      for (let j = 0; j < 4; j++) {
        box(nickel, [s * 16, 9, -10 + 7 * j], [7, 2, 4])
        obstacle(s * 15, 6, -12 + 8 * j, 4.5)
      }
      for (let i = 0; i < 4; i++) {
        const y = i * 4 - 6
        rod(iron, [s * 18, y, -17], [s * rand(15, 23), y + rand(-1, 7), -rand(22, 34)], 0.85, 0.35)
      }
    }
    // Cargo crane and suspended magnetic hook.
    box(ochre, [0, 14, 7], [13, 6, 12])
    rod(nickel, [0, 16, 7], [0, 27, 7], 3.9, 3, 12)
    obstacle(0, 15, 7, 5)
    obstacle(0, 22, 7, 3)
    pose([0, 29, 7], [0, 0, 0.29], () => {
      for (const s of sides) box(ochre, [10, s * 2, 0], [47, 1.2, 3])
      for (let i = 0; i < 11; i++) {
        const y = i % 2 ? -2 : 2
        rod(nickel, [-13 + 4 * i, y, 0], [-9 + 4 * i, -y, 0], 0.46)
      }
      box(iron, [-10, 0, 0], [8, 7, 8])
      box(warning, [33, 2, 0], [1, 1, 3])
    })
    for (const s of sides) {
      rod(iron, [s * 4, 11, 7], [s * 2, 26, 7], 0.45)
      rod(nickel, [s * 2, 27, 7], [31, 38, 7], 0.13)
      catwalk(f, s * 5.86, 16, 7, 12)
    }
    rod(carbon, [31, 38, 7], [31, 12, 7], 0.18)
    rod(ochre, [31, 12, 7], [31, 10, 7], 1.6, 3.8)
    rod(amber, [31, 10, 7], [31, 9.7, 7], 3.65)
  })
  pose([8, 13, -37], [-0.12, -0.12, -0.27], () => {
    box(iron, [0, -7, -2], [42, 5, 51])
    for (const s of sides) {
      struts(f, s * 6, 1, -22, 9, nickel)
      for (let j = 0; j < 3; j++) {
        cargo(s * 12, -1, -10 + j * 13)
        if (s === -1 || !j) cargo(s * 12, 6.2, -10 + j * 13)
        box(ice, [s * 4.9, -4.2, -10 + j * 13], [0.5, 0.28, 10])
      }
      for (let j = 0; j < 5; j++) {
        rod(iron, [s * 11, -6, 18], [s * rand(10, 18), rand(-15, -3), rand(24, 29)], 0.8, 0.4)
      }
    }
    box(ochre, [0, 2, -23], [36, 16, 12])
    for (let j = -2; j <= 2; j++) obstacle(j * 7, 1, -23, 6)
    box(nickel, [0, 13, -23], [19, 12, 7])
    plate(
      iron,
      [
        [-13, 17, -30],
        [13, 17, -30],
        [10, 17, -15],
        [-10, 17, -15],
      ],
      [0, 6, 0],
    )
    box(carbon, [0, 20, -15], [20, 3, 0.35])
    for (let j = -4; j <= 4; j++) box(ice, [j * 2.13, 20, -14.75], [1.76, 1.6, 0.25])
    rod(nickel, [-7, 23, -23], [-10, 35, -23], 0.47, 0.2)
    box(warning, [-10, 35, -23], [0.6, 0.6, 0.6])
    obstacle(0, 15, -23, 7)
  })
  pose([-28, 4, -15], [0.1, 0.45, -0.4], () => cargo(0, 0, 0))
  pose([31, 5, 28], [0.43, -0.27, 0.16], () => cargo(0, 0, 0))
}

export function relay(f) {
  const { tube, rod, box, orb, ring, pose, obstacle } = f
  flotsam(f)
  f.illuminate([0, 20, -9], 18, ice.hex, 1.42)
  // A glassless observation dome, anchored to the floor on tripod feet.
  const flat = [Math.PI / 2, 0, 0]
  for (let j = 0; j < 8; j++) {
    pose([0, 0, -9], [0, (TAU * (j + 0.5)) / 8, 0], () => {
      rod(iron, [0, -2, 18], [0, 12, 12], 1.41, 1.7)
      rod(shell, [0, 1, 17], [0, 4, 15.6], 2, 1.9)
      obstacle(0, 5, 15, 2.1)
      box(ochre, [0, 13, 13], [4, 3, 2])
      box(amber, [0, 13, 14.1], [3.5, 0.42, 0.3])
      if (j !== 1 && j !== 2) {
        tube(
          nickel,
          [
            [0, 12, 14, 0.94],
            [0, 21, 13.4, 0.75],
            [0, 28, 9, 0.72],
            [0, 31, 1, 0.72],
          ],
          8,
          4,
        )
      }
      obstacle(0, 17, 14, 1.25)
      obstacle(0, 27, 9, 1.15)
      box(iron, [0, 16, 7], [3, 4, 2], [0.24, 0, 0])
      for (let i = 0; i < 6; i++) box(i % 2 ? amber : carbon, [-1 + 0.4 * i, 17, 7.86], [0.24, 0.19, 0.17])
      box(iron, [0, 15.33, 9.27], [3, 0.27, 3.6])
      box(nickel, [0, 16.73, 10.56], [2.95, 2.65, 0.37], [-0.25, 0, 0])
      rupture(f, 0, 26, 9, 2)
      box(ice, [0, 18, 7.32], [2.3, 0.53, 0.42])
    })
  }
  for (let i = 0; i < 4; i++) {
    rod(
      [iron, shell, ochre, iron][i],
      [0, 6 + i * 2, -9],
      [0, 8 + i * 2, -9],
      10 + i * 1.5,
      11.5 + i * 1.5,
      16,
    )
  }
  obstacle(0, 8, -9, 7)
  for (const s of sides) {
    for (let k = 0; k < 3; k++) obstacle(s * 8, 10, -17 + 8 * k, 4.5)
  }
  ring(shell, [0, 24, -9], 12.14, 0.56, flat)
  ring(ice, [0, 31, -9], 2.2, 0.42, flat)
  rod(nickel, [0, 31, -9], [0, 33, -9], 2, 2.6)
  rod(iron, [0, 32, -9], [0, 57, -9], 1.44, 0.36)
  orb(warning, [0, 57, -9], 0.76)
  for (let i = 0; i < 4; i++) {
    box(nickel, [0, 37 + i * 3, -9], [13 - 2 * i, 0.53, 0.62])
  }
  pose([0, 45, -9], [-0.68, -0.5, 0], () => {
    for (let i = 0; i < 4; i++) ring(shell, [0, 0, 1.2 + 0.27 * i * i], 2 + i * 1.92, 0.79)
    for (let j = 0; j < 8; j++) {
      pose([0, 0, 0], [0, 0, (TAU * j) / 8], () => {
        rod(nickel, [0, 0, 1], [0, 8, 3.9], 0.23)
        if (j % 2) rod(iron, [0, 8, 4], [0, 0, 9], 0.16)
      })
    }
    for (let j = 0; j < 16; j++) {
      if ([1, 2, 6, 7, 13].includes(j)) continue
      f.sheet(iron, 3, 5, (u, t) => {
        const a = ((j + u * 0.95) * TAU) / 16,
          r = 0.91 + 7.1 * t
        return [r * Math.sin(a), r * Math.cos(a), 0.67 + 3.08 * t * t]
      })
    }
    orb(amber, [0, 0, 9], 0.87)
  })
  // Docking tube and lateral pressure tanks.
  pose([0, 20, 19], [0, 0, 0], () => corridor(f, -14, 19, 5.8, 4, shell, ice, true))
  for (const s of sides) {
    const x = s * 31
    rod(iron, [s * 13, 13, -9], [x, 13, -9], 3.6)
    for (let i = 0; i < 5; i++)
      rod(ochre, [s * (13 + i * 2.8), 13, -9], [s * (13.56 + i * 2.8), 13, -9], 3.92)
    rod(nickel, [x, -2, -9], [x, 25, -9], 7, 7, 14)
    orb(shell, [x, 25, -9], [7, 4, 7])
    for (let j = 0; j < 5; j++) {
      ring(j === 2 ? amber : iron, [x, 3 + j * 5, -9], 7, 0.47, flat, 16)
      obstacle(x, 4 + j * 5, -9, 6.9)
    }
    for (let j = 0; j < 8; j++) {
      pose([x, 18, -9], [0, (TAU * j) / 8, 0], () => {
        box(carbon, [0, 0, 6.9], [4, 2.63, 0.42])
        box(ice, [0, 0, 7.18], [3, 1.26, 0.2])
      })
    }
    pose([x, 8, -2], [0, 0, 0], () => hatch(f, 2.36))
    for (const k of sides) rod(nickel, [x + k * 4, 1, -3.25], [x + k * 4, 25, -3.25], 0.21)
    for (let j = 0; j < 12; j++) box(ochre, [x + 4, 4 + 1.31 * j, -3], [1.42, 0.09, 0.29])
    rod(iron, [x, 26, -9], [x + 1, 39, -8], 0.73, 0.24)
    orb(warning, [x + 1, 39, -8], 0.55)
    for (const z of [11, 31]) {
      rod(iron, [s * 11, -2, z], [s * 5, 16, z], 1.23)
      rod(ochre, [s * 11, 0, z], [s * 10, 3, z], 1.65)
    }
  }
}
