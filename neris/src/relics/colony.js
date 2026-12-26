import { Euler, Quaternion, Vector3 } from 'three'

const up = new Vector3(0, 1, 0)

// Pick patches on the actual triangles. Area weighting prevents fasteners
// and other finely tessellated, thin surfaces from monopolising the growth.
export function colonize({ positions, indices }, f, profile) {
  const weights = new Float32Array(indices.length / 3)
  const vertex = (p, i) => p.fromArray(positions, indices[i] * 3)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3()
  const { rand, pose } = f
  let total = 0
  for (let j = 0; j < weights.length; j++) {
    const i = 3 * j
    vertex(a, i)
    vertex(b, i + 1).sub(a)
    vertex(c, i + 2).sub(a)
    n.crossVectors(b, c)
    const area = n.length()
    if (a.y > 0 && area > 0.4) total += Math.min(45, area) * (0.24 + (0.76 * Math.abs(n.y)) / area)
    weights[j] = total
  }
  if (!total) return
  const count = profile === 'mineral' ? 23 : profile === 'skin' ? 49 : 72
  for (let j = 0; j < count; j++) {
    const target = ((j + rand()) / count) * total
    let left = 0,
      right = weights.length - 1
    while (left < right) {
      const middle = (left + right) >> 1
      if (weights[middle] <= target) left = middle + 1
      else right = middle
    }
    const i = left * 3
    vertex(a, i)
    vertex(b, i + 1).sub(a)
    vertex(c, i + 2).sub(a)
    const t = rand(),
      u = rand(0, 1 - t)
    a.addScaledVector(b, t).addScaledVector(c, u)
    n.crossVectors(b, c).normalize()
    if (Math.abs(n.y) > 0.52 ? n.y < 0 : n.dot(a) < 0) n.negate()
    const align = new Quaternion().setFromUnitVectors(up, n)
    const angles = new Euler().setFromQuaternion(align).toArray().slice(0, 3)
    pose(a.toArray(), angles, () => {
      const size = rand(0.53, 1.6)
      if (j % 4 === 0 || profile === 'skin') barnacles(f, size)
      else if (j % 3 === 0) fan(f, size)
      else grass(f, size)
    })
  }
}

function barnacles({ rand, rod }, size) {
  for (let j = 0; j < 6; j++) {
    const x = rand(-0.54, 0.54) * size,
      z = rand(-0.54, 0.54) * size
    const r = rand(0.09, 0.28) * size
    rod(j % 2 ? 0xb49075 : 0xe4cfaa, [x, -0.14, z], [x, r * 1.4, z], r * 1.34, r * 0.82, 7)
    rod(0x312237, [x, r * 1.38, z], [x, r * 1.55, z], r * 0.54, r * 0.51, 6)
  }
}

function grass({ sheet, rand }, size) {
  const color = [0x548e58, 0x318e81, 0xbd8e45, 0x679f7e][Math.floor(rand(0, 4))]
  for (let j = 0; j < 12; j++) {
    const x = rand(-0.47, 0.47),
      z = rand(-0.39, 0.39)
    const length = rand(0.45, 2.32) * size,
      lean = rand(-0.7, 0.7)
    const a = rand(0, Math.PI)
    sheet(color, 2, 5, (u, t) => {
      const width = (u - 0.5) * 0.24 * size * Math.sqrt(1 - t * 0.96),
        angle = a + 2.38 * t
      return [
        x + t * (0.63 * lean + 0.24 * Math.sin(t * 5 + x)) + Math.cos(angle) * width,
        -0.13 + t * length - 0.1 * (u - 0.5) ** 2,
        z + 0.35 * t * Math.sin(t * 4 + lean) + Math.sin(angle) * width,
        0.18 + t * 1.2,
        t * t * length,
      ]
    })
  }
}

// Flat, branching gorgonians in the same vermilion tones as the key art.
export function fan({ rand, tube, pose }, size) {
  const color = rand() < 0.5 ? 0xe56958 : 0xc7456e
  pose([0, 0, 0], [0, rand(0, Math.PI), 0], () => {
    for (let j = -3; j <= 3; j++) {
      const w = j * 0.54 * size,
        h = (3.2 - Math.abs(j) * 0.36) * size
      const stem = (t) => [w * Math.pow(t, 0.69), h * t - 0.08, 0.23 * Math.sin(4 * t + j * 0.18) * t]
      tube(
        color,
        [
          [0, -0.18, 0, 0.145 * size],
          [...stem(0.38), 0.082 * size],
          [...stem(0.74), 0.058 * size],
          [...stem(1), 0.01],
        ],
        5,
        2,
      )
      for (let k = 1; k < 4; k++) {
        const t = 0.19 + k * 0.148
        const [x, y, z] = stem(t)
        const sign = k % 2 ? 1 : -1
        tube(
          color,
          [
            [x, y, z, 0.053 * size],
            [x + sign * 0.27 * size, y + 0.32 * size, z, 0.038 * size],
            [x + sign * 0.35 * size, y + rand(0.54, 1.03) * size, z + 0.15, 0.01],
          ],
          4,
          1,
        )
      }
    }
  })
}
