import * as T from 'three'
import { tau, light, parts, finish, box, pipe } from './render/fabrication.js'

export function portal(gate, index) {
  const object = new T.Group(),
    wheel = new T.Group(),
    dial = new T.Group()
  object.position.set(gate.x, gate.y, gate.z)
  object.rotation.y = gate.yaw
  object.add(wheel, dial)
  const r = gate.r
  const rim = finish(0x4f6664, 0.55, 0.92, 0.089)
  const trim = finish(0xe6ac5d, 0.52, 0.78, 0.34)
  const dark = finish(0x15242f, 0.26, 0.77, 0.184)
  const core = light(0x66fffd),
    trace = light(0x79fffb),
    accent = light(0xffbd61)
  const { add, finish: bake } = parts(wheel)
  const lathe = (mat, p) =>
    add(
      new T.LatheGeometry(
        p.map(([x, y]) => new T.Vector2(r + x, y)),
        144,
      ).rotateX(Math.PI / 2),
      mat,
    )
  // An open bearing races between the fixed stone casing and a toothed dial.
  lathe(dark, [
    [-0.1, 1.03],
    [-0.1, -1.03],
    [0.41, -1.43],
    [1.81, -1.43],
    [2.52, -0.79],
    [2.52, 0.79],
    [1.81, 1.43],
    [0.41, 1.43],
    [-0.1, 1.03],
  ])
  lathe(core, [
    [-0.14, 0.68],
    [-0.18, 0],
    [-0.14, -0.68],
  ])
  for (const s of [-1, 1]) {
    add(new T.TorusGeometry(r + 0.13, 0.124, 8, 138), core, 0, 0, s * 1.323)
    add(new T.TorusGeometry(r + 0.49, 0.113, 8, 138), trim, 0, 0, s * 1.433)
    add(new T.TorusGeometry(r + 1.74, 0.105, 8, 138), rim, 0, 0, s * 1.446)
    add(new T.TorusGeometry(r + 3.22, 0.084, 7, 126), trim, 0, 0, s * 0.83)
  }
  const count = 24,
    d = tau / count
  for (let i = 0; i < count; i++) {
    const a = i * d
    const mount = (geo, mat, offset, z = 0, rotation = a) =>
      add(geo, mat, (r + offset) * Math.cos(rotation), (r + offset) * Math.sin(rotation), z, 0, 0, rotation)
    const large = i % 6 === 0
    const b = i % 3 === 0
    const start = a + 0.033 + (large ? 0.027 : 0),
      span = d - (large ? 0.09 : 0.062)
    for (const s of [-1, 1]) {
      add(
        new T.TorusGeometry(r + 1.07, 0.45, 7, 12, span).scale(1, 1, 0.56),
        rim,
        0,
        0,
        s * 1.43,
        0,
        0,
        start,
      )
      add(
        new T.TorusGeometry(r + 1.09, 0.078, 6, 11, span * 0.83),
        trace,
        0,
        0,
        s * 1.685,
        0,
        0,
        start + 0.009,
      )
      mount(pipe(0.291, 0.291, 0.129, 8), dark, 1.32, s * 1.84)
      mount(pipe(0.187, 0.187, 0.144, 6), trim, 1.32, s * 1.92)
      mount(pipe(0.085, 0.085, 0.152, 6), accent, 1.32, s * 1.95)
    }
    mount(box(2.48, b ? 1.44 : 0.74, 3.48, 0.23), rim, 1.48)
    mount(box(1.31, 0.47, 3.72, 0.11), trim, 1.5)
    mount(box(1.59, 0.59, 2.29, 0.14), dark, 2.61)
    if (b) {
      mount(box(large ? 4.36 : 2.93, 1.07, 3.38, 0.23), dark, large ? 3.22 : 2.78)
      mount(box(large ? 3.38 : 2.62, 0.58, 3.688, 0.12), rim, large ? 3.14 : 2.89)
      for (const s of [-1, 1]) {
        mount(box(large ? 2.12 : 1.21, 0.128, 0.09), accent, large ? 3.68 : 3.26, s * 1.838)
      }
    }
  }
  bake()
  const scale = parts(dial)
  scale.add(new T.TorusGeometry(r + 2.83, 0.17, 8, 142), rim)
  for (let j = 0; j < 144; j++) {
    const a = (tau * j) / 144
    const radius = r + 2.976
    scale.add(
      new T.BoxGeometry(j % 6 ? 0.38 : 0.85, 0.089, 0.82),
      j % 6 ? trim : trace,
      Math.cos(a) * radius,
      Math.sin(a) * radius,
      0,
      0,
      0,
      a,
    )
  }
  scale.finish()
  const beacon = new T.PointLight(0x49faff, 440, 53, 1.4)
  object.add(beacon)
  const color = index === 2 ? 0xffb348 : 0x28fff5
  return {
    object,
    update(t, active, distance) {
      const on = active === index,
        used = index < active
      object.visible = distance < 264 && (index !== 2 || active === 2)
      dial.rotation.z = t * (on ? 0.24 : 0.023)
      wheel.rotation.z = -t * 0.025
      const pulse = 0.91 + 0.09 * Math.cos(t * 2.1)
      core.color.set(on ? color : used ? 0x3c686f : 0x322946).multiplyScalar(on ? pulse * 4 : 1)
      trace.color.copy(core.color).multiplyScalar(0.46)
      accent.color.set(on ? 0xffcb76 : 0x38404a).multiplyScalar(on ? 1.54 : 1)
      beacon.color.set(color)
      beacon.intensity = on ? pulse * 1360 : 0
    },
  }
}
