import * as T from 'three'
import { RADIUS, CEILING, stages, layout, spawn, seabed, throughRing, clamp } from './ocean.js'
import { createPassage } from './passage.js'
import { portal } from './machines.js'
import { submarine } from './vessel.js'
import { plankton } from './water.js'
import { geology } from './geology.js'
import { createFlora } from './flora.js'
import { populate } from './ecosystem.js'
import { clearFaunaCache } from './fauna.js'

const vec = () => new T.Vector3()
const forward = vec(),
  right = vec(),
  last = vec(),
  target = vec(),
  drive = vec()
const up = new T.Vector3(0, 1, 0)
const arm = vec(),
  aimPoint = vec(),
  cameraGoal = vec()

// Trace the chase camera arm through the same solids as the pilot. Pull
// inward immediately on impact and extend slowly when the obstruction passes.
function clearance(start, end, solids) {
  arm.subVectors(end, start)
  let limit = 1
  for (const b of solids) {
    const r = b.r + 0.67,
      h = b.h + 0.67
    const x = start.x - b.x,
      y = start.y - b.y,
      z = start.z - b.z
    if (Math.abs(x) > r + 16 || Math.abs(y) > h + 16 || Math.abs(z) > r + 16) continue
    const rr = 1 / (r * r),
      hh = 1 / (h * h)
    const a = (arm.x ** 2 + arm.z ** 2) * rr + arm.y ** 2 * hh
    const half = (x * arm.x + z * arm.z) * rr + y * arm.y * hh
    if (half >= 0) continue
    const c = (x * x + z * z) * rr + y * y * hh - 1
    const delta = half * half - a * c
    if (delta > 0) limit = Math.max(0, Math.min(limit, (-half - Math.sqrt(delta)) / a))
  }
  return limit
}

export class Dive {
  constructor(save, view) {
    this.save = save
    this.view = view
    const stage = (this.stage = stages[save.stage])
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(stage.water)
    scene.fog = new T.FogExp2(stage.water, 0.003)
    scene.userData.sky = stage.sky
    scene.userData.stage = stage.index
    scene.userData.sunlight = [1, 0.85, 0.66, 0.38, 0.46, 0.44, 0.9, 0.28, 0.115, 0.88][stage.index]
    this.camera = new T.PerspectiveCamera(66, 1, 0.12, 800)
    const sun = new T.DirectionalLight(0xb2edff, 0.46 + scene.userData.sunlight * 2.32)
    sun.position.set(34, 83, -32)
    const lamp = (this.lamp = new T.SpotLight(0xffe4b0, 240, 70, 0.47, 0.82, 1.42))
    scene.add(
      new T.HemisphereLight(0x99daef, 0x345877, 0.68 + scene.userData.sunlight * 0.68),
      sun,
      lamp,
      lamp.target,
    )
    const basin = layout(stage)
    this.gates = basin.gates
    this.portals = this.gates.map(portal)
    this.bed = seabed(stage, basin)
    this.rocks = geology(stage, this.bed, this.gates)
    this.passage = createPassage(stage, this.gates)
    this.approach = vec().subVectors(this.gates[1], this.gates[2]).normalize()
    this.entrance = vec().copy(this.gates[2]).addScaledVector(this.approach, 135)
    this.obstacles = [...this.rocks.obstacles, ...this.passage.obstacles]
    this.lockedEnds = [-37.5, 37.5].map((z) =>
      vec().set(0, 0, z).applyQuaternion(this.passage.object.quaternion).add(this.passage.object.position),
    )
    this.flora = createFlora({
      rocks: this.rocks.object,
      stage: stage.index,
      seed: stage.seed,
      height: this.bed.height,
      avoid: (x, z) =>
        this.bed.nearSite(x, z, 42) || this.gates.some((p) => Math.hypot(p.x - x, p.z - z) < 14),
      anchors: [
        { x: -20, z: 401 },
        { x: 30, z: 386 },
        { x: -35, z: 383 },
        { x: 21, z: 401 },
        { x: 31, z: 321 },
        { x: -48, z: 352 },
        ...this.gates.flatMap((g) => [
          { x: g.x - 24, z: g.z + 15 },
          { x: g.x + 25, z: g.z - 8 },
        ]),
      ],
    })
    this.life = populate(scene, stage, this.bed, basin, this.obstacles, this.rocks.obstacles)
    this.dust = plankton()
    this.sub = submarine()
    for (const item of [this.sub, this.dust, this.rocks, this.flora, this.passage, ...this.portals])
      scene.add(item.object)
    for (const item of [this.rocks, this.passage, ...this.life.sites]) {
      item.object.traverse((m) => {
        if (m.isMesh && !m.material.transparent && !m.userData.skipShadow) m.layers.enable(2)
      })
    }
    scene.userData.lamp = lamp
    scene.userData.dust = this.dust.object
    this.pos = vec()
    this.vel = vec()
    this.time = 0
    this.lastPing = -100
    this.bank = 0
    this.reset(save.pose)
    this.update(0, {})
  }

  get index() {
    return this.save.rings[this.stage.index]
  }
  get gate() {
    return this.gates[this.index]
  }
  get depth() {
    return Math.round(this.stage.depth + CEILING - this.pos.y)
  }
  get pose() {
    return [...this.pos.toArray(), this.yaw, this.pitch]
  }

  reset(pose) {
    const [x, y, z, yaw, pitch] = pose || [spawn.x, spawn.y, spawn.z, 0, 0]
    this.pos.set(x, y, z)
    this.vel.set(0, 0, 0)
    this.boom = 1
    this.lastYaw = yaw
    this.yaw = yaw
    this.pitch = pitch
    this.auto = false
    this.scan = null
    this.lastContact = -100
    this.lock = 0
  }

  constrain() {
    const p = this.pos
    this.boundary = false
    const d = Math.hypot(p.x, p.z)
    if (d > RADIUS) {
      p.x *= RADIUS / d
      p.z *= RADIUS / d
      this.boundary = true
    }
    for (const b of this.obstacles) {
      const r = b.r + 1,
        h = b.h + 1
      if (Math.abs(p.x - b.x) > r || Math.abs(p.z - b.z) > r || Math.abs(p.y - b.y) > h) continue
      const dx = (p.x - b.x) / r,
        dy = (p.y - b.y) / h,
        dz = (p.z - b.z) / r
      const q = Math.hypot(dx, dy, dz)
      if (q >= 1 || q === 0) continue
      p.x = b.x + (dx * r) / q
      p.y = b.y + (dy * h) / q
      p.z = b.z + (dz * r) / q
    }
    if (this.index < 2)
      for (const center of this.lockedEnds) {
        const distance = p.distanceTo(center)
        if (distance < 20) {
          p.sub(center).normalize().multiplyScalar(20).add(center)
          this.sealed = true
        }
      }
    p.y = clamp(p.y, this.bed.height(p.x, p.z) + 2.6, CEILING)
  }

  update(dt, input) {
    this.time += dt
    const { time, camera, pos, vel, sub, gate } = this
    last.copy(pos)
    const moved = input.w || input.a || input.s || input.d || input.rise || input.dive || input.jx || input.jy
    const turn = +!!input.right - +!!input.left
    const tilt = +!!input.up - +!!input.down
    if (moved || turn || tilt) this.auto = false
    this.yaw -= turn * dt * 1.67
    this.pitch = clamp(this.pitch + tilt * dt * 1.33, -1.42, 1.42)
    if (this.auto) {
      target.subVectors(gate, pos)
      // Line up with the mouth of the passage after an off-course detour.
      if (
        this.index === 2 &&
        target.length() > 120 &&
        target.dot(this.approach) < -50 &&
        this.entrance.distanceTo(pos) > 7 &&
        -target.dot(this.approach) < target.length() * 0.997
      ) {
        target.subVectors(this.entrance, pos)
      }
      const angle = Math.atan2(-target.x, -target.z) - this.yaw
      const toPitch = Math.atan2(target.y, Math.hypot(target.x, target.z))
      const factor = 1 - Math.exp(-dt * 4.3)
      this.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * factor
      this.pitch += (toPitch - this.pitch) * factor
    }
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    drive.copy(forward).multiplyScalar(+!!input.w - +!!input.s + (input.jy || 0))
    drive.addScaledVector(right, +!!input.d - +!!input.a + (input.jx || 0))
    drive.addScaledVector(up, +!!input.rise - +!!input.dive)
    drive.clampLength(0, 1).multiplyScalar(input.fast ? 38 : 16)
    if (this.auto) {
      drive
        .copy(target)
        .normalize()
        .multiplyScalar(Math.min(29, 10 + target.length() * 0.53))
      if (forward.dot(target) < 0.8 * target.length()) drive.multiplyScalar(0.07)
    }
    vel.lerp(drive, 1 - Math.exp(-dt * (this.auto ? 6 : 4.1)))
    pos.addScaledVector(vel, dt)
    this.constrain()
    if (this.auto && dt > 0 && vel.length() > 4 && pos.distanceTo(last) < dt * 1.2) {
      this.auto = false
      this.blocked = true
    }
    this.scene.userData.gate = gate
    this.scene.userData.exit = this.index === 2
    const crossing = throughRing(last, pos, gate) || (this.auto && pos.distanceTo(gate) < 0.35)
    if (crossing) this.auto = false
    camera.position.copy(pos)
    camera.position.y += Math.sin(time * 1.34) * 0.067
    sub.object.visible = this.view === 0
    const yawSpeed = clamp((this.yaw - this.lastYaw) / Math.max(dt, 0.01), -2, 2)
    this.lastYaw = this.yaw
    this.bank += (yawSpeed * 0.091 - vel.dot(right) * 0.007 - this.bank) * (1 - Math.exp(-dt * 4))
    if (sub.object.visible) {
      sub.object.position.copy(camera.position)
      sub.object.quaternion.copy(camera.quaternion)
      sub.object.rotateZ(this.bank + Math.sin(time * 1.15) * 0.026)
      sub.update(time, vel)
      const factor = clamp((camera.aspect - 0.42) / 0.9, 0.15, 1)
      const speed = clamp(vel.length() / 27, 0, 1)
      const offset = (4.16 - 1.59 * speed) * factor
      camera.translateZ(9.26 + speed * 0.73 + (1 - factor) * 3.5)
      camera.translateX(offset)
      camera.translateY(3.54 + speed * 0.38)
      camera.rotateY(0.054 * offset)
      camera.rotateX(-0.067)
      camera.rotateZ(this.bank * 0.077)
      camera.position.y = Math.max(
        camera.position.y,
        this.bed.height(camera.position.x, camera.position.z) + 1,
      )
      const allowed = clearance(pos, camera.position, this.obstacles)
      this.boom = Math.min(allowed, 1 - (1 - this.boom) * Math.exp(-dt * 3.4))
      if (this.boom < 1) {
        cameraGoal.copy(camera.position)
        camera.position.lerpVectors(pos, cameraGoal, this.boom)
        aimPoint.copy(pos).addScaledVector(forward, 24)
        camera.lookAt(aimPoint)
        if (this.boom < 0.41) sub.object.visible = false
      }
    }
    this.scene.userData.external = sub.object.visible
    this.lamp.position.copy(pos).addScaledVector(forward, 2.48)
    this.lamp.target.position.copy(pos).addScaledVector(forward, 25)
    this.lamp.target.position.y -= 0.98
    camera.updateMatrixWorld()
    this.flora.update(time, camera)
    this.rocks.update(time, camera)
    this.dust.update(time)
    this.passage.update(time, this.index === 2, pos)
    this.portals.forEach((p, i) => p.update(time, this.index, p.object.position.distanceTo(pos)))
    const age = time - this.lastPing
    this.wave = age < 3 ? age * 84 : 0
    const { best, threat } = this.life.update(time, dt, pos, forward, age)
    this.threat = threat
    if (best) {
      if (this.scan?.entry !== best.entry) this.lock = 0
      this.scan = best
      this.lock += dt
      this.lastContact = time
    } else if (time - this.lastContact > 2.7) this.scan = null
    return crossing
  }

  dispose() {
    const materials = new Set(),
      geometry = new Set()
    this.scene.traverse((obj) => {
      if (obj.geometry) geometry.add(obj.geometry)
      if (obj.material) for (const mat of [obj.material].flat()) materials.add(mat)
      if (obj.isInstancedMesh) obj.dispose()
    })
    for (const mat of materials) {
      mat.userData.strata?.dispose()
      for (const val of Object.values(mat)) if (val?.isTexture && !val.userData.shared) val.dispose()
      mat.dispose()
    }
    for (const geo of geometry) geo.dispose()
    clearFaunaCache()
    this.scene.clear()
  }
}
