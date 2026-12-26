import * as THREE from 'three'
import { species } from './fauna/catalog.js'
import { Form } from './fauna/form.js'
import { skin } from './fauna/water.js'
import { disposePigment } from './fauna/pigment.js'
import { aurora, kite } from './fauna/rays.js'
import { fish, veiltail } from './fauna/fish.js'
import { bell, crown, bloom, carousel } from './fauna/drifters.js'
import { fang, eclipse, rift, needle } from './fauna/predators.js'
import { eel, oracle, squid, husk } from './fauna/oddities.js'
import { anchor, pilgrim } from './fauna/giants.js'

export { species }

// Body builder, swimming motion, and resting angular frequency.
const models = {
  aurora: [aurora, 1, 0.86],
  kite: [kite, 1, 1.7],
  petal: [fish, 1, 3.8],
  gleam: [fish, 0, 6],
  dart: [fish, 0, 5.1],
  frost: [fish, 0, 4.4],
  lantern: [bell, 3, 1.6],
  glass: [bell, 3, 2.3],
  cathedral: [bell, 3, 0.74],
  crown: [crown, 3, 1.37],
  bloom: [bloom, 5, 1.6],
  carousel: [carousel, 0, 0.88],
  fang: [fang, 6, 1.73],
  rift: [rift, 6, 1.57],
  needle: [needle, 0, 3.1],
  eclipse: [eclipse, 7, 0.83],
  loom: [eel, 4, 2.87],
  ribbon: [eel, 4, 2.1],
  lens: [squid, 5, 1.68],
  oracle: [oracle, 5, 1.1],
  husk: [husk, 0, 2.6],
  anchor: [anchor, 2, 1.16],
  pilgrim: [pilgrim, 2, 0.61],
  veiltail: [veiltail, 0, 1.24],
}

const cache = new Map()

function build(id) {
  const [draw, swim, rate] = models[id]
  const form = new Form()
  draw(form, id)
  const { layers, center, size } = form.finish()
  const meshes = layers
    .map(
      (geometry, i) =>
        geometry && {
          geometry,
          material: skin(!!i, swim),
        },
    )
    .filter(Boolean)
  const length = species.find((entry) => entry.id === id).length
  const result = { meshes, rate, center, length, scale: length / size }
  cache.set(id, result)
  return result
}

export function createAnimal(id) {
  const { meshes, rate, center, length, scale } = cache.get(id) || build(id)
  const object = new THREE.Group()
  object.name = id
  const signature = Math.random()
  let phase = Math.random() * Math.PI * 2,
    last = 0
  // Shared materials still need independent stroke timing for every animal.
  function beforeRender(renderer, scene, camera, geometry, material) {
    if (!material.uniforms?.phase) return
    material.uniforms.phase.value = phase
    material.uniforms.sunlight.value = scene.userData.sunlight ?? 1
    material.uniforms.bodyScale.value = scale * object.scale.x
    material.uniforms.morph.value = signature
    material.uniformsNeedUpdate = true
  }
  for (const { geometry, material } of meshes) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.copy(center).multiplyScalar(-scale)
    mesh.scale.setScalar(scale)
    mesh.onBeforeRender = beforeRender
    object.add(mesh)
  }
  return {
    object,
    update(time, speed = 0) {
      phase += Math.max(0, time - last) * rate * (1 + 0.38 * Math.min(2, Math.abs(speed) / length))
      last = time
    },
  }
}

export function clearFaunaCache() {
  for (const { meshes } of cache.values()) {
    for (const { geometry, material } of meshes) {
      geometry.dispose()
      material.dispose()
    }
  }
  disposePigment()
  cache.clear()
}
