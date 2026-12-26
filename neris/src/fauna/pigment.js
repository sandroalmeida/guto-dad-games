import * as THREE from 'three'
import { clamp } from './form.js'

// A single mipmapped atlas serves every animal. Each channel stores a
// different field so that close-up detail disappears smoothly at distance.
let atlas

export function pigment() {
  if (atlas) return atlas
  let seed = 47849
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const size = 256
  const bytes = new Uint8Array(size * size * 4)
  const noise = new Float32Array(size * size)
  const ease = (x) => x * x * (3 - 2 * x)
  for (let frequency = 4; frequency <= size; frequency *= 2) {
    const values = Float32Array.from({ length: frequency * frequency }, () => random() - 0.5)
    const at = (x, y) => values[(y % frequency) * frequency + (x % frequency)]
    const gain = 0.6 * (4 / frequency) ** 0.38
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * frequency,
          v = (y / size) * frequency
        const i = Math.floor(u),
          j = Math.floor(v)
        const a = ease(u - i),
          b = ease(v - j)
        noise[y * size + x] +=
          gain *
          ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
            (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b)
      }
  }
  for (let i = 0; i < noise.length; i++) {
    const u = (i % size) / size,
      v = Math.floor(i / size) / size
    // Interlocking rows of curved scales. Bright crests catch grazing light.
    const row = v * 12,
      f = row - Math.floor(row) - 0.5
    const arc = u * 9 + Math.floor(row) * 0.5 + 0.43 * (1 - Math.sqrt(1 - 4 * f * f)) + noise[i] * 0.068
    const s = arc - Math.floor(arc)
    bytes[i * 4] = 255 * clamp(0.5 + noise[i])
    bytes[i * 4 + 1] =
      255 * clamp(0.12 + 0.73 * s + 0.13 * Math.cos(2 * Math.PI * f) + 0.08 * noise[i] - 0.38 * s ** 14)
    const w = u * 24 + 1.86 * noise[i] + 0.18 * Math.sin(25.13 * (v + u))
    const fiber = 0.5 + 0.38 * Math.sin(6.283185 * w) + 0.12 * Math.cos(18.849555 * w + 18.849555 * v)
    bytes[i * 4 + 3] = 255 * clamp(fiber)
  }
  // Light organs are grouped in families, one large organ surrounded by
  // small satellites. Include a dim penumbra in the surrounding tissue.
  function organ(cx, cy, r) {
    const rx = r,
      ry = r * 3.3
    for (let j = Math.floor(cy - 1.86 * ry); j <= cy + 1.86 * ry; j++)
      for (let i = Math.floor(cx - 1.86 * rx); i <= cx + 1.86 * rx; i++) {
        if (j < 0 || j >= size) continue
        const index = j * size + ((i + size) % size)
        const d = ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 + noise[index] * 0.27
        const strength = clamp((1.09 - d) * 2.55) * 0.82 + 0.18 * clamp(1 - d * 0.32) ** 2
        bytes[index * 4 + 2] = Math.max(bytes[index * 4 + 2], 255 * strength)
      }
  }
  for (let i = 0; i < 18; i++) {
    const x = ((i + 0.5 + random() * 0.56) * size) / 18,
      y = 128 + (random() - 0.5) * 31
    organ(x, y, 1.35 + random() * 3.53)
    for (let j = 0; j < 11; j++)
      organ(x + (random() - 0.5) * 18, y + (random() - 0.5) * 82, 0.4 + 1.15 * random())
  }
  atlas = new THREE.DataTexture(bytes, size, size)
  atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping
  atlas.magFilter = THREE.LinearFilter
  atlas.minFilter = THREE.LinearMipMapLinearFilter
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  return atlas
}

export function disposePigment() {
  atlas?.dispose()
  atlas = null
}
