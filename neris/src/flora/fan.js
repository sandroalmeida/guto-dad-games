// Gorgonian: a load-bearing tree with a much finer living mesh stretched
// between its forks. Both are grown from the same skeleton so the tissue
// can move with the current and stay attached to the branches at every LOD.
import * as T from 'three'
import { random as seeded } from '../ocean.js'
import { Colony, TAU, vec, mix, tint } from './colony.js'

const { sin, cos, abs, max, min, sqrt } = Math
const width = 1536,
  height = 1024
const xMin = -1.05,
  yMin = -0.18,
  span = 2.1
const scale = width / span

function skeleton() {
  const rand = seeded(6384)
  const limbs = []
  const trunk = [vec(0, -0.16, 0), vec(-0.008, 0.005, 0), vec(0.006, 0.076, 0), vec(-0.018, 0.148, 0)]
  limbs.push({ path: trunk, radii: [0.073, 0.058, 0.042, 0.027], depth: -1 })
  function branch(start, bearing, length, radius, depth, sign) {
    const path = [start],
      radii = [radius]
    const steps = depth < 3 ? 9 : 5
    const curl = rand() * TAU
    const bend = sign * (0.07 + rand() * 0.36)
    for (let i = 1; i <= steps; i++) {
      const u = i / steps
      const theta = bearing * (1 - 0.19 * u) + 0.19 * sin(curl + u * 6.5) + bend * sin(u * 3.14)
      const d = length / steps
      path.push(path[i - 1].clone().add(vec(d * sin(theta), d * cos(theta), 0)))
      radii.push(radius * (1.08 - 0.46 * u + rand() * 0.09))
    }
    limbs.push({ path, radii, depth })
    if (depth >= 5) return
    // Unequal children and staggered junctions give each fork a strong leader
    // and a shorter lateral shoot. Outer forks tend to curl back upwards.
    const spread = 0.19 + 0.22 * rand()
    const side = rand() < 0.5 ? -1 : 1
    const base = bearing * 0.86 + 0.055 * (rand() - 0.5)
    branch(
      path[steps],
      base + spread * side,
      length * (0.68 + 0.17 * rand()),
      radius * 0.675,
      depth + 1,
      side,
    )
    branch(
      path[steps - 1],
      base - spread * side,
      length * (0.66 + 0.22 * rand()),
      radius * 0.64,
      depth + 1,
      -side,
    )
    if (depth < 3 || rand() < 0.22) {
      const p = path[Math.floor(steps * (0.25 + 0.42 * rand()))]
      branch(
        p,
        bearing * 0.76 - side * (spread + 0.24),
        length * (0.42 + 0.29 * rand()),
        radius * 0.49,
        depth + 2,
        -side,
      )
    }
  }
  for (let i = -3; i <= 3; i++) {
    const length = 0.29 + rand() * 0.045 - abs(i) * 0.019
    branch(
      trunk[abs(i) === 3 ? 2 : 3],
      i * 0.435 + 0.08 * (rand() - 0.5),
      length,
      0.022 - rand() * 0.005,
      0,
      Math.sign(i) || 1,
    )
  }
  return limbs
}

// Rasterise the sub-centimetre tips, attached eight-armed polyps and their
// fine connecting strands into a mipmapped, premultiplied attribute map.
// The channels hold radial shading, new growth and luminous cells.
function polypMap(limbs) {
  const rand = seeded(73420)
  const pixels = new Uint8Array(width * height * 4)
  function stroke(a, b, r1, r2, growth, light) {
    const x = (a.x - xMin) * scale,
      y = (a.y - yMin) * scale
    const dx = (b.x - a.x) * scale,
      dy = (b.y - a.y) * scale
    const r = max(r1, r2) + 1
    const u0 = max(0, Math.floor(x + min(0, dx) - r)),
      u1 = min(width, Math.ceil(x + max(0, dx) + r))
    const v0 = max(0, Math.floor(y + min(0, dy) - r)),
      v1 = min(height, Math.ceil(y + max(0, dy) + r))
    const norm = 1 / max(0.000001, dx * dx + dy * dy)
    for (let v = v0; v < v1; v++) {
      for (let u = u0; u < u1; u++) {
        const t = min(1, max(0, ((u - x) * dx + (v - y) * dy) * norm))
        const dist = sqrt((u - x - dx * t) ** 2 + (v - y - dy * t) ** 2)
        const radius = r1 + (r2 - r1) * t
        const alpha = min(1, radius + 0.5 - dist)
        const k = (v * width + u) * 4
        if (alpha <= 0 || pixels[k + 3] > 255 * alpha) continue
        const shade = 0.42 + 0.56 * sqrt(max(0, 1 - (dist / radius) ** 2))
        pixels[k] = 255 * alpha * shade
        pixels[k + 1] = 255 * alpha * growth
        pixels[k + 2] = 255 * alpha * light
        pixels[k + 3] = 255 * alpha
      }
    }
  }
  const tips = []
  for (const { path, radii, depth } of limbs) {
    const n = path.length - 1
    for (let j = 1; j <= n; j++) {
      const a = path[j - 1],
        b = path[j]
      const r1 = radii[j - 1] * scale + 0.5,
        r2 = radii[j] * scale + 0.5
      const growth = min(1, max(0.06, (depth + j / n) / 6) * (0.75 + 0.25 * rand()))
      stroke(a, b, r1, r2, growth, 0.03 + 0.15 * growth)
      if (depth < 0) continue
      const angle = Math.atan2(b.y - a.y, b.x - a.x)
      const branches = depth <= 2 ? 4 : 2
      for (let i = 0; i < branches; i++) {
        const side = i % 2 === 0 ? -1 : 1
        const theta = angle + side * (0.43 + rand() * 0.82)
        const p = a.clone().lerp(b, rand())
        const d = (r2 + 1 + rand() * 6) / scale
        const q = vec(p.x + cos(theta) * d, p.y + sin(theta) * d, 0)
        stroke(p, q, 0.97, 0.38, growth, 0.06)
        if (rand() < 0.55) stroke(q, q, 0.76, 0.76, growth, 0.26 + rand() * 0.65)
      }
    }
    if (depth === 5) tips.push(path[n])
  }
  for (const p of tips) {
    // The finest branchlets occasionally fuse to form a continuous net.
    if (rand() < 0.43) {
      const q = tips.find((t) => t.x > p.x + 0.018 && t.x < p.x + 0.05 && abs(t.y - p.y) < 0.036)
      if (q) stroke(p, q, 0.72, 0.6, 0.62, 0.17)
    }
    const phase = rand() * TAU
    for (let i = 0; i < 8; i++) {
      const a = phase + (i * TAU) / 8
      const d = (1.5 + rand() * 3.2) / scale
      stroke(p, vec(p.x + d * cos(a), p.y + d * sin(a), 0), 0.87, 0.34, 0.95, 0.76)
    }
    stroke(p, p, 1.6, 1.6, 1, 1)
  }
  return pixels
}

const limbs = skeleton()
let tissuePixels
export function fanMap() {
  // Keep the CPU data between visits. Each stage owns its own GPU texture.
  tissuePixels ??= polypMap(limbs)
  const map = new T.DataTexture(tissuePixels, width, height)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

export function fan(detail, { coral, amber, pearl }) {
  const m = new Colony()
  const base = tint(coral, 0.34)
  const tips = mix(coral, amber, 0.37)
  const blossom = mix(amber, pearl, 0.64)
  // Sweep the main branches in three dimensions. The thinner parts of the
  // network use the same profile projected onto a rippling curved surface.
  const level = [-1, 1, 3][detail]
  for (const { path, radii, depth } of limbs) {
    if (depth > level) continue
    const sides = depth < 0 ? 12 : depth === 0 ? 7 : depth === 1 ? 5 : 4
    m.tube(
      path,
      (u, i) => {
        const t = Math.max(0, (depth + u + 0.4) * 0.19)
        return [radii[i], mix(base, coral, t), 0.12 + 0.42 * t, 0.038 * path[i].y]
      },
      sides,
      8,
      0.19,
    )
    if (detail < 2 || depth < 2) continue
    // Individual soft polyps project out of the plane of the fan. Their
    // recurved stems have the same flex at the root as the supporting branch.
    const p = path[path.length - 1]
    const theta = p.x * 53 + p.y * 7
    const len = 0.012 + 0.016 * (0.5 + 0.5 * cos(theta))
    for (const side of [-1, 1]) {
      const tuft = [p]
      for (let i = 1; i <= 3; i++) {
        const t = i / 3
        tuft.push(vec(p.x + t * len * cos(theta) * 0.61, p.y + t * t * len * 0.81, p.z + t * len * side))
      }
      m.tube(
        tuft,
        (u) => [0.0028 - 0.00195 * u, mix(tips, blossom, u * u), 0.4 + 1.48 * u * u, p.y * 0.038 + u * 0.006],
        3,
        0,
        0.75,
      )
    }
  }
  const slices = [8, 16, 34][detail]
  let row = null
  for (let i = 0; i <= slices; i++) {
    const t = i / slices
    const y = yMin + (t * height) / scale
    row = m.row(
      row,
      Math.round(slices * 1.5),
      (s) => {
        // A negative rib frequency identifies the translucent living mesh.
        m.vertex(xMin + s * span, y, 0, coral, 0.5, 0.038 * y, s, t, -1, 0.88)
      },
      false,
    )
  }
  return m.finish()
}
