import { sides, mix, ink, clamp, TAU } from './form.js'

export const midnight = ink(0x051322)
export const black = ink(0x01040c)
export const opal = ink(0xb2faff, 1.7)
export const cyan = ink(0x34f7fc, 1.6)
export const gold = ink(0xffb341, 1.1)
export const red = ink(0xff412b, 1.3)

export const skin = (back, belly) => (u, v) => mix(back, belly, clamp(-Math.cos(v * TAU) * 1.65 - 0.05))

export function eyes(g, x, y, z, r, iris = gold, quality = 8) {
  for (const s of sides) {
    g.oval([s * x, y, z], [r * 0.77, r, r * 1.28], midnight, quality)
    g.oval([s * (x + 0.36 * r), y, z + 0.26 * r], [r * 0.57, r * 0.77, r * 0.85], iris, quality)
    g.oval([s * (x + 0.69 * r), y, z + 0.38 * r], [r * 0.36, r * 0.63, r * 0.43], black, quality)
    if (quality >= 10)
      g.oval([s * (x + 0.97 * r), y + 0.23 * r, z + 0.51 * r], [r * 0.089, r * 0.118, r * 0.118], opal, 6)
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
