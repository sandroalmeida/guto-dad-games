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
  const exit = new T.Vector3().copy(layout.gates[2])
  const axis = new T.Vector3().subVectors(layout.gates[1], exit).normalize()
  const tunnel = []
  // Reserve the passage and landing aprons even while the field is open.
  // Large gliders need room for the whole tail, not just their centre.
  for (let d = -3; d <= 132; d += 15) {
    const p = exit.clone().addScaledVector(axis, d)
    tunnel.push({ x: p.x, z: p.z, y: p.y, r: 43, h: 42 })
  }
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
    const speed = hero ? 2.65 : entry.behavior.toLowerCase().includes('drift') ? 0.65 : 2 + rand() * 3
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
        hero,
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
  const direction = stage.index === 0 ? -1 : 1
  group(ids[0], -15 * direction, 49, 383, 1.07 * direction, true)
  group(ids[1], 23 * direction, 32, 386, -1.4 * direction)
  group(ids[2], -25 * direction, 31, 383, 0.25 * direction)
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
  // Cross-currents carry schools over the longer open-water stretches.
  // Use the same animals as the rest of this basin so each can be scanned.
  // Place them after the landmarks to preserve existing site seeds.
  const forage = ids.filter((id) => entries['animal-' + id].length <= 3)
  if (forage.length) {
    group(forage[forage.length - 1], -21, 59, 376, 1.66)
    for (let i = 1; i < layout.gates.length; i++) {
      const a = new T.Vector3().copy(layout.gates[i - 1])
      const b = new T.Vector3().copy(layout.gates[i])
      const span = a.distanceTo(b) - (i === 2 ? 148 : 42)
      const heading = new T.Vector3().subVectors(b, a).normalize()
      const lateral = new T.Vector3(-heading.z, 0, heading.x)
      for (let x = 55; x < span; x += 75 + rand() * 62) {
        const side = rand() < 0.5 ? 1 : -1
        const c = a
          .clone()
          .addScaledVector(heading, x)
          .addScaledVector(lateral, side * (8 + rand() * 17))
        const theta = Math.atan2(lateral.x, lateral.z) + (side > 0 ? Math.PI : 0)
        group(
          forage[Math.floor(rand() * forage.length)],
          c.x,
          c.y + rand() * 28 - 11,
          c.z,
          theta + rand() * 0.66 - 0.33,
        )
      }
    }
  }
  const shelf = outcrops([...rocks, ...obstacles.slice(rocks.length), ...tunnel])
  const keel = new T.Vector3(),
    lateral = new T.Vector3()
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
        anchor.y + Math.sin(time * 0.36 + phase) * 1.53,
        anchor.z + radius * Math.sin(a),
      )
      tangent.set(Math.sin(a), 0.1 * Math.cos(time * 0.58 + phase), Math.cos(a))
      // Neighbours share a turning current but fan out across its centreline.
      const wave = time * 0.37 + anchor.z * 0.031 + anchor.x * 0.016
      const wander = Math.sin(wave) * 2.1 + Math.cos(phase + wave * 1.4) * 0.77
      if (!u.hero) {
        lateral.set(Math.cos(a), 0, -Math.sin(a))
        goal.addScaledVector(lateral, wander)
        tangent.addScaledVector(
          lateral,
          (0.77 * Math.cos(wave) - 0.4 * Math.sin(phase + wave * 1.4)) / Math.max(1, speed),
        )
      }
      if (u.hero && entry.id === 'aurora') {
        // A slow dive toward the incoming sub, then a rising sweep over the ledge.
        const dive = time * 0.18
        goal.y = anchor.y + 1.55 - 3.45 * Math.sin(dive)
        tangent.y = -0.21 * Math.cos(dive)
      }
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
        if (dist < 17) {
          // Split along the flanks of an approaching hull. Damping avoids
          // oscillating between retreat and rejoining the school.
          lateral.set(direction.z, 0, -direction.x).normalize()
          delta.subVectors(goal, player)
          const impact = delta.dot(lateral)
          const separation = 1 - T.MathUtils.smoothstep(delta.length(), 3, 16)
          const side = impact < 0 ? -1 : 1
          lateral.multiplyScalar(side)
          lateral.y = (delta.y < 0 ? -1 : 1) * 0.48
          goal.addScaledVector(lateral, separation * (4 + Math.sin(phase)))
          tangent.addScaledVector(lateral, separation * 1.73)
        }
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
      // Sample the terrain under both ends of the body and look ahead by
      // two seconds, so the nose pitches up before reaching an outcrop.
      tangent.normalize()
      let floor = Math.max(bed.height(goal.x, goal.z), shelf(goal.x, goal.z, size))
      if (size > 6 || dist < 90) {
        for (let i = -1; i <= 1; i += 2) {
          const reach = i * (size * 0.43 + (i > 0 ? speed * 2.3 : 0))
          keel.copy(goal).addScaledVector(tangent, reach)
          const elevation = Math.max(bed.height(keel.x, keel.z), shelf(keel.x, keel.z, size))
          floor = Math.max(floor, elevation - 0.09 * Math.abs(reach))
        }
      }
      goal.y = clamp(goal.y, floor + size * 0.25 + 2, 154)
      if (time && wasVisible && dt > 0) {
        const rise = clamp(goal.y - pos.y, -dt * 5, dt * 12)
        if (size < 10 && !entry.threat) {
          delta.subVectors(goal, pos)
          const rate = 1 - Math.exp(-dt * 5.4)
          goal.x = pos.x + delta.x * rate
          goal.z = pos.z + delta.z * rate
          if (delta.lengthSq() > 0.005) tangent.lerp(delta.normalize(), 0.67).normalize()
        }
        goal.y = pos.y + rise
        tangent.y = clamp(tangent.y + rise / (dt * 22), -0.78, 0.78)
      }
      pos.copy(goal)
      turn.set(
        -Math.asin(clamp(tangent.y, -0.95, 0.95)),
        Math.atan2(tangent.x, tangent.z),
        u.hero && entry.id === 'aurora'
          ? 0.18 * Math.cos(time * 0.42)
          : Math.sin(time * 0.46 + phase) * 0.085,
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
