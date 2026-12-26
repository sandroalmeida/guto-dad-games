import { sides, mix, ink, clamp, TAU, tissue } from './form.js'

export const midnight = ink(0x051322)
export const black = ink(0x01040c)
export const opal = ink(0x99deff, 1.24)
export const cyan = ink(0x23deef, 1.31)
export const gold = ink(0xffad48, 0.92)
export const red = ink(0xf93428, 1.09)

export const skin = (back, belly) => (u, v) => mix(back, belly, clamp(-Math.cos(v * TAU) * 1.65 - 0.05))

// The iris is recessed beneath the ridge of an almond-shaped orbit.
// Map the image of the iris onto a transparent-looking convex cornea.
export function eyes(g, x, y, z, r, iris = gold, quality = 8) {
  for (const s of sides) {
    const point = (u, v) => {
      const dx = 2 * u - 1,
        dy = 2 * v - 1
      const width = 1 - dx * dx
      const dome = 0.61 * width * (1 - dy * dy) + 0.35 * width - 0.22
      return [s * (x + r * (dome + 0.24 * dx)), y + r * (dy * 0.75 * width + 0.092 * dx), z - dx * r * 1.27]
    }
    g.surface(point, iris, quality, Math.max(4, Math.floor(quality * 0.62)), false, false, 0, tissue.eye)
    g.oval([s * (x - 0.31 * r), y, z], [r * 0.74, r * 0.83, r * 1.32], midnight, Math.max(6, quality - 1))
    if (quality >= 10) {
      for (const d of sides) {
        g.tube(
          (t) => {
            const p = point(t, d === 1 ? 0 : 1)
            p[0] += s * r * 0.19
            p[1] -= d * r * 0.045
            return p
          },
          (t) => 0.14 * r * Math.sin(Math.PI * t),
          midnight,
          quality,
          4,
        )
      }
    }
  }
}

export function dots(g, path, count, r, color, seg = 5) {
  for (let i = 0; i < count; ++i) {
    const u = (i + 0.5) / count
    const size = typeof r === 'function' ? r(u) : r
    g.oval(path(u), [size, size, size], color, seg)
  }
}

export function streamer(g, points, r, base, tip, segments = 18, flex = 1) {
  g.tube(
    points,
    (u) => r * (1 - 0.89 * u),
    (u) => mix(base, tip, u),
    segments,
    5,
    (u) => u * u * flex,
    tissue.tendril,
  )
}

export function fan(g, start, end, base, tip, n = 14, m = 6) {
  return g.fin(
    start,
    end,
    (u, v) => mix(base, tip, Math.min(1, v * 0.62 + u * 0.48)),
    n,
    m,
    true,
    (u, v) => 0.26 * u * v,
  )
}

// Overlapping chitin plates follow the animal's changing girth. The exposed
// edge rises into a scalloped ridge, then folds back under the next plate.
export function carapace(g, body, rows, start, stop, base, rim, depth) {
  const spacing = (stop - start) / rows
  for (let i = 0; i < rows; i++) {
    const origin = start + i * spacing
    const plate = g.surface(
      (u, v) => {
        const lat = (v - 0.5) * 0.531
        const arc = Math.cos(TAU * lat)
        const ridge = Math.cos(v * TAU * 6)
        const p = body(origin + spacing * (u * 1.35 + 0.31 * arc + 0.054 * ridge), lat)
        const lift = depth * (0.66 + 0.34 * Math.cos(i * 0.424)) * (0.85 + 0.14 * ridge) * Math.sin(2.87 * u)
        p[0] += lift * Math.sin(TAU * lat)
        p[1] += lift * arc
        return p
      },
      (u, v) => mix(base, rim, 0.11 + 0.21 * Math.sin(v * TAU * 3) ** 2 + 0.46 * u ** 4),
      7,
      24,
    )
    g.tube(
      (t) => plate(0.945, t),
      (t) => depth * 0.107 * Math.sin(Math.PI * t),
      rim,
      25,
      4,
    )
  }
}
