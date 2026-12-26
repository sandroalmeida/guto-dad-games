import * as THREE from 'three'

export const TAU = Math.PI * 2
export const sides = [-1, 1]
export const clamp = (x) => Math.max(0, Math.min(1, x))
export const mix = (a, b, x) => a.map((k, i) => k + (b[i] - k) * x)
export const ink = (hex, light = 0, opacity = 1) => [...new THREE.Color(hex).toArray(), light, opacity]
// Surface coordinates keep scale rows, veins, eyes and photophores attached
// to their host mesh, including through the travelling swimming wave.
export const tissue = {
  hide: 0,
  scales: 1,
  fin: 2,
  eye: 3,
  mantle: 4,
  sail: 5,
  bell: 6,
  tendril: 7,
  enamel: 8,
  throat: 9,
  reef: 10,
}

const sample = (f, u, v) => (typeof f === 'function' ? f(u, v) : f)

// Smooth cross-sections, paths and fin edges with shared endpoint tangents.
export function curve(points) {
  if (typeof points === 'function') return points
  return (t) => {
    const q = clamp(t) * (points.length - 1)
    const i = Math.floor(q),
      u = q - i
    const a = points[i - 1] || points[i],
      b = points[i]
    const c = points[i + 1] || b,
      d = points[i + 2] || c
    return b.map(
      (x, j) =>
        x +
        u *
          0.5 *
          (c[j] - a[j] + u * (2 * a[j] - 5 * x + 4 * c[j] - d[j] + u * (3 * (x - c[j]) + d[j] - a[j]))),
    )
  }
}

// Build an animal as two indexed surfaces at most, opaque skin and translucent tissue.
// Every element is in the same space so folds, markings and fins deform together.
export class Form {
  layers = [0, 1].map(() => ({ p: [], tint: [], props: [], field: [], index: [] }))

  surface(
    point,
    paint,
    nu,
    nv,
    loop = false,
    sheer = false,
    flex = 0,
    type = sheer ? tissue.fin : tissue.hide,
  ) {
    const { p, tint, props, field, index } = this.layers[+sheer]
    const base = p.length / 3
    const stride = loop ? nv : nv + 1
    for (let i = 0; i <= nu; ++i) {
      for (let j = 0; j < stride; ++j) {
        const u = i / nu,
          v = j / nv
        p.push(...point(u, v))
        const [r, g, b, glow, opacity] = sample(paint, u, v)
        tint.push(r, g, b, glow)
        props.push(opacity, sample(flex, u, v))
        field.push(u, loop ? Math.min(v, 1 - v) * 2 : v, type)
        if (i === nu || j === nv) continue
        const a = base + i * stride + j,
          b0 = base + i * stride + ((j + 1) % stride)
        index.push(a, b0, a + stride, a + stride, b0, b0 + stride)
      }
    }
    return point
  }

  // Sections are [z, horizontal radius, vertical radius, centre height].
  body(profile, paint, nu = 24, nv = 18, sheer = false, type = tissue.scales) {
    const section = curve(profile)
    return this.surface(
      (u, v) => {
        const [z, rx, ry, y = 0] = section(u)
        return [rx * Math.sin(TAU * v), y + ry * Math.cos(TAU * v), z]
      },
      paint,
      nu,
      nv,
      true,
      sheer,
      0,
      type,
    )
  }

  oval([x, y, z], [w, h, d], paint, seg = 10, sheer = false) {
    const point = (u, v) => {
      const lat = Math.PI * u,
        lon = TAU * v
      return [
        x + w * Math.cos(lat),
        y + h * Math.sin(lat) * Math.cos(lon),
        z + d * Math.sin(lat) * Math.sin(lon),
      ]
    }
    return this.surface(point, paint, Math.ceil(seg * 0.66), seg, true, sheer)
  }

  // Parallel-transport the cross-section to prevent twirling along a crooked spine.
  tube(path, radius, paint, segments = 12, facets = 6, flex = 0, type = tissue.hide) {
    const at = curve(path)
    const dir = new THREE.Vector3(),
      n = new THREE.Vector3(),
      bin = new THREE.Vector3()
    let center
    this.surface(
      (u, v) => {
        if (!v) {
          center = at(u)
          dir
            .fromArray(at(clamp(u + 0.0001)))
            .sub(new THREE.Vector3().fromArray(at(clamp(u - 0.0001))))
            .normalize()
          if (!u) Math.abs(dir.y) < 0.9 ? n.set(0, 1, 0) : n.set(1, 0, 0)
          bin.crossVectors(dir, n).normalize()
          n.crossVectors(bin, dir).normalize()
        }
        const r = sample(radius, u, v),
          a = r * Math.cos(v * TAU),
          b = r * Math.sin(v * TAU)
        return [
          center[0] + a * n.x + b * bin.x,
          center[1] + a * n.y + b * bin.y,
          center[2] + a * n.z + b * bin.z,
        ]
      },
      paint,
      segments,
      facets,
      true,
      false,
      flex,
      type,
    )
  }

  fin(front, back, color, nu = 10, nv = 4, sheer = true, flex = 0) {
    const a = curve(front),
      b = curve(back)
    return this.surface(
      (u, v) => {
        const start = a(u),
          end = b(u)
        const p = mix(start, end, v)
        // Fin rays stiffen the leading edge, then spread through a fluted membrane.
        const bow = Math.sin(Math.PI * v) * Math.sin(Math.PI * u) * (0.072 + 0.022 * Math.cos(38 * u + v))
        p[1] += (start[2] - end[2]) * bow
        p[0] += (end[1] - start[1]) * bow
        return p
      },
      color,
      nu,
      nv,
      false,
      sheer,
      flex,
      tissue.fin,
    )
  }

  finish() {
    const bounds = new THREE.Box3()
    const layers = this.layers.map(({ p, tint, props, field, index }) => {
      if (!p.length) return null
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 4))
      g.setAttribute('props', new THREE.Float32BufferAttribute(props, 2))
      g.setAttribute('field', new THREE.Float32BufferAttribute(field, 3))
      g.setIndex(index)
      g.computeVertexNormals()
      g.computeBoundingBox()
      bounds.union(g.boundingBox)
      return g
    })
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    return { layers, center, size: Math.max(...size.toArray()) }
  }
}
