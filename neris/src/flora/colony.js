// Swept coral branches and soft tissue share a mesh so each species only
// needs one instanced draw per detail level.
import * as T from 'three'

export const TAU = 2 * Math.PI
export const tint = (color, intensity) => color.clone().multiplyScalar(intensity)
export const mix = (a, b, t) => a.clone().lerp(b, t)
export const vec = (x, y, z) => new T.Vector3(x, y, z)

export class Colony {
  positions = []
  colors = []
  tissue = []
  uv = []
  indices = []
  seams = []

  vertex(x, y, z, color, glow, flex, s, t, ribs = 0, thin = 0) {
    this.positions.push(x, y, z)
    this.colors.push(color.r, color.g, color.b)
    this.tissue.push(glow, flex, ribs, thin)
    this.uv.push(s, t)
  }

  // Keep the two ends of a closed UV strip split for texture sampling but
  // average their normals before uploading to avoid a seam under the headlamp.
  row(previous, count, draw, closed = true) {
    const start = this.positions.length / 3
    for (let i = 0; i <= count; i++) {
      draw(i / count, i)
      if (previous == null || i === count) continue
      const a = previous + i,
        b = start + i
      this.indices.push(a, b, b + 1, a, b + 1, a + 1)
    }
    if (closed) this.seams.push(start, start + count)
    return start
  }

  // Parallel transport keeps the profile perpendicular to each curved stem
  // without the flips a fixed cross section would introduce at a hairpin.
  tube(path, profile, sides, ribs = 0, thin = 0) {
    const axis = vec(),
      radial = vec(),
      cross = vec()
    let row = null
    for (let i = 0; i < path.length; i++) {
      axis.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]).normalize()
      if (i === 0) {
        if (Math.abs(axis.x) < 0.85) radial.set(1, 0, 0)
        else radial.set(0, 0, 1)
      }
      cross.crossVectors(radial, axis).normalize()
      radial.crossVectors(axis, cross)
      const u = i / (path.length - 1)
      const [r, c, glow, flex] = profile(u, i)
      const p = path[i]
      row = this.row(row, sides, (t) => {
        const a = r * Math.cos(t * TAU),
          b = r * Math.sin(t * TAU)
        this.vertex(
          p.x + a * radial.x + b * cross.x,
          p.y + a * radial.y + b * cross.y,
          p.z + a * radial.z + b * cross.z,
          c,
          glow,
          flex,
          t,
          u,
          ribs,
          thin,
        )
      })
    }
  }

  finish() {
    const geometry = new T.BufferGeometry()
    geometry.setIndex(this.indices)
    for (const [attr, values, n] of [
      ['position', this.positions, 3],
      ['color', this.colors, 3],
      ['tissue', this.tissue, 4],
      ['uv', this.uv, 2],
    ])
      geometry.setAttribute(attr, new T.Float32BufferAttribute(values, n))
    geometry.computeVertexNormals()
    const normals = geometry.attributes.normal,
      a = vec(),
      b = vec()
    for (let i = 0; i < this.seams.length; i += 2) {
      const first = this.seams[i],
        last = this.seams[i + 1]
      a.fromBufferAttribute(normals, first).add(b.fromBufferAttribute(normals, last)).normalize()
      normals.setXYZ(first, a.x, a.y, a.z)
      normals.setXYZ(last, a.x, a.y, a.z)
    }
    geometry.computeBoundingSphere()
    return geometry
  }
}
