import * as T from 'three'
import { random, clamp } from './ocean.js'
import { createAnimal, species } from './fauna.js'
import { createRelic, relics } from './relics.js'

export const catalog = [
  ...species.map((s) => ({ ...s, key: 'animal-' + s.id })),
  ...relics.map((s) => ({ ...s, key: 'site-' + s.id, site: true })),
]
const entries = Object.fromEntries(catalog.map((s) => [s.key, s]))
const delta = new T.Vector3(),
  goal = new T.Vector3(),
  tangent = new T.Vector3()
const tau = 2 * Math.PI
const facing = new T.Quaternion(),
  turn = new T.Euler(0, 0, 0, 'YXZ')

// Cache the local outcrops instead of checking the entire basin for every fish.
function outcrops(rocks) {
  const cells = new Map(),
    index = (x) => Math.floor(x / 48)
  for (const rock of rocks) {
    const w = rock.r + 14
    for (let i = index(rock.x - w); i <= index(rock.x + w); i++) {
      for (let j = index(rock.z - w); j <= index(rock.z + w); j++) {
        const key = i * 100 + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(rock)
      }
    }
  }
  return (x, z, size) => {
    let y = -Infinity
    const local = cells.get(index(x) * 100 + index(z))
    if (!local) return y
    for (const rock of local) {
      const radius = rock.r + Math.min(14, size * 0.19 + 3)
      const d = ((x - rock.x) ** 2 + (z - rock.z) ** 2) / (radius * radius)
      if (d < 1) y = Math.max(y, rock.y + rock.h * Math.sqrt(1 - d))
    }
    return y
  }
}

export function populate(scene, stage, bed, layout, obstacles, rocks) {
  const rand = random(stage.seed * 33)
  const shelf = outcrops(rocks.filter((b) => b.h > 0 && b.h > b.r * 0.85))
  const animals = [],
    sites = []
  function group(id, x, y, z, angle = rand() * tau, hero = false) {
    const entry = entries['animal-' + id],
      size = entry.length,
      school = size <= 3
    if (size > 23 && !hero && Math.hypot(x, z - 425) < size + 68) z = 425 - size - 68
    if (hero && size > 50) {
      z -= size * 0.39
      y += 8
    }
    const count = school ? 13 + Math.floor(rand() * 12) : size <= 9 ? 2 + Math.floor(rand() * 3) : 1
    const radius = hero ? 44 : 12 + rand() * 23 + size * 0.7
    const speed = hero ? 3.4 : entry.behavior.toLowerCase().includes('drift') ? 0.65 : 2 + rand() * 3
    for (let j = 0; j < count; j++) {
      const unit = createAnimal(id)
      const scale = hero ? 1 : 0.68 + rand() * 0.51
      unit.object.scale.setScalar(scale)
      const spread = count === 1 ? 0 : school ? 10 : 20
      const anchor = new T.Vector3(
        x + Math.cos(angle) * radius + spread * (rand() - 0.5),
        y + spread * (rand() - 0.5) * 0.63,
        z - Math.sin(angle) * radius + spread * (rand() - 0.5),
      )
      scene.add(unit.object)
      animals.push({
        ...unit,
        entry,
        anchor,
        angle: angle + (spread * (rand() - 0.5)) / radius,
        phase: rand() * tau,
        radius,
        speed,
        scale,
        pos: unit.object.position,
        alert: 0,
        retreat: 0,
      })
    }
  }
  const ids = stage.animals
  group(ids[0], -15, 47, 385, 1.02, true)
  group(ids[1], 23, 32, 386, -1.4)
  group(ids[2], -25, 31, 383, 0.25)
  group(ids[3], 8, 30, 401, -1.13)
  group(ids[4], -16, 41, 369, 1.45)
  group(ids[5], 23, 50, 356, -0.68)
  group(ids[6], -21, 33, 334, 1.38)
  for (let i = 0; i < 103; i++) {
    const a = rand() * tau,
      d = Math.sqrt(rand()) * 533,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d
    const id = ids[i % ids.length]
    group(id, x, Math.min(134, bed.height(x, z) + 19 + rand() * 81), z)
  }
  for (const g of layout.gates.slice(1))
    for (let i = 0; i < 9; i++) {
      const a = rand() * tau,
        d = 39 + rand() * 96
      group(ids[i % ids.length], g.x + d * Math.cos(a), g.y + rand() * 47 - 19, g.z + d * Math.sin(a))
    }
  for (const pt of layout.sites) {
    const entry = entries['site-' + pt.id]
    const unit = createRelic(pt.id, Math.floor(rand() * 100000))
    unit.object.position.set(pt.x, pt.y, pt.z)
    unit.object.rotation.y = pt.yaw
    scene.add(unit.object)
    for (const b of unit.obstacles || []) {
      const p = new T.Vector3(b.x, b.y, b.z).applyQuaternion(unit.object.quaternion).add(unit.object.position)
      obstacles.push({ x: p.x, y: p.y, z: p.z, r: b.r, h: b.r })
    }
    const pos = unit.object.position.clone()
    pos.y += entry.focusY || 16
    sites.push({ ...unit, entry, pos, scale: 1 })
  }
  function update(time, dt, player, direction, pulseAge) {
    let best = null,
      score = Infinity,
      threat = Infinity
    function detect(unit, d) {
      const size = unit.entry.length * unit.scale
      const range = unit.entry.site ? 103 : Math.min(111, 38 + size * 1.94)
      if (d > range) return
      delta.subVectors(unit.pos, player)
      const ahead = delta.dot(direction)
      const miss = Math.sqrt(Math.max(0, d * d - ahead * ahead))
      const lock = unit.entry.site ? size * 0.32 + 6 : size * 0.35 + 2.7
      if (ahead < -lock * 0.5 || miss > lock + Math.max(0, ahead) * 0.166) return
      const priority = (d / range) * 0.54 + miss / (lock + Math.max(0, ahead) * 0.166)
      if (priority < score) {
        score = priority
        best = unit
      }
    }
    for (const site of sites) {
      const d = site.pos.distanceTo(player)
      site.object.visible = d < 265
      if (site.object.visible) site.update?.(time)
      detect(site, d)
    }
    for (const u of animals) {
      const { anchor, angle, radius, speed, object, pos, phase, entry } = u
      const a = angle + (time * speed) / radius,
        size = entry.length * u.scale
      goal.set(
        anchor.x - radius * Math.cos(a),
        anchor.y + Math.sin(time * 0.58 + phase) * 2.7,
        anchor.z + radius * Math.sin(a),
      )
      tangent.set(Math.sin(a), 0.1 * Math.cos(time * 0.58 + phase), Math.cos(a))
      if (!time || goal.distanceToSquared(player) > 300 * 300) {
        pos.copy(goal)
        u.alert = u.retreat = 0
      }
      const dist = pos.distanceTo(player)
      const wasVisible = object.visible
      object.visible = dist < Math.min(236, 104 + size * 6)
      if (!object.visible) {
        pos.copy(goal)
        continue
      }
      if (entry.threat) {
        if (dist < 95 && pulseAge < 1.5) u.retreat = 5
        if (dist < 10 + size * 0.34) u.retreat = Math.max(u.retreat, 3.5)
        if (dist < 83 && !u.retreat) u.alert = 7
        u.alert = Math.max(0, u.alert - dt)
        u.retreat = Math.max(0, u.retreat - dt)
        if (u.alert || u.retreat) {
          tangent.subVectors(player, pos).normalize()
          if (u.retreat) tangent.negate()
          else threat = Math.min(threat, dist)
          goal.copy(pos).addScaledVector(tangent, dt * (u.retreat ? 15 : 11))
        } else {
          delta.subVectors(goal, pos)
          if (delta.length() > 1.2) {
            tangent.copy(delta).normalize()
            goal.copy(pos).addScaledVector(tangent, dt * 9)
          }
        }
      }
      // The pulse reaches a shoal after its travel time. Fish peel away in
      // different directions, then fall back into formation as the echo fades.
      if (!entry.threat && size < 10) {
        const elapsed = pulseAge - dist / 84
        if (elapsed >= 0 && elapsed < 3 && dist < 85) {
          const scatter = Math.sin((elapsed * Math.PI) / 3) * (1 - dist / 85)
          delta.subVectors(goal, player).normalize()
          delta.y += Math.sin(phase) * 0.72
          delta.x += Math.cos(phase) * 0.7
          goal.addScaledVector(delta, scatter * 12)
          tangent.addScaledVector(delta, Math.cos((elapsed * Math.PI) / 3) * scatter * 4).normalize()
        }
      }
      const floor = Math.max(bed.height(goal.x, goal.z), shelf(goal.x, goal.z, size))
      goal.y = clamp(goal.y, floor + size * 0.25 + 2, 154)
      if (time && wasVisible && dt > 0) {
        const rise = clamp(goal.y - pos.y, -dt * 7, dt * 13)
        goal.y = pos.y + rise
        tangent.y = clamp(tangent.y + rise / (dt * 22), -0.78, 0.78)
      }
      pos.copy(goal)
      turn.set(
        -Math.asin(clamp(tangent.y, -0.95, 0.95)),
        Math.atan2(tangent.x, tangent.z),
        Math.sin(time * 0.46 + phase) * 0.085,
        'YXZ',
      )
      facing.setFromEuler(turn)
      object.quaternion.slerp(facing, time && wasVisible ? 1 - Math.exp(-dt * 5) : 1)
      u.update(time, speed)
      detect(u, dist)
    }
    return { best, threat }
  }
  return { sites, animals, update }
}
