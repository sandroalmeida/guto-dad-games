import * as THREE from 'three'
import { buildGrowth, forms } from './flora/growth.js'
import { RADIUS, random as randomSource } from './ocean.js'
import { tissueMaterial } from './flora/tissue.js'

// Large plants are the skeleton of a garden. The smaller forms grow in
// pockets around them, with repeated entries indicating a preferred host.
const habitats = [
  // leaf, tip, coral, petal, amber, pearl
  ['175966 90d8bf ee4e48 7051aa fca14f ffd69b', 'fan fan bell kelp fan helix', 'crown tower fan', 840],
  ['0e8866 a9ffb8 f38545 39b695 ffd466 fff3d8', 'kelp kelp kelp helix kelp', 'crown kelp tower', 1080],
  ['51429a 7efbff fd89e6 a55aff ff8caa ffe0ff', 'shard shard bell shard helix', 'shard crown shard', 830],
  ['174762 88cabe a2c2cd 397d96 91cbbb e0fff6', 'fan helix fan', 'tower fan tower', 405],
  ['6d3239 ffbe43 f14317 d33245 ffc148 ffe6ab', 'tower tower shard tower fan', 'tower shard crown', 680],
  ['266644 d1e55d de803c 76b342 f7cb3e fff7c2', 'kelp bell bell kelp helix', 'crown tower bell', 840],
  ['195e9f b6ffff 86c7f6 5fa6e7 8dffff e8ffff', 'shard shard fan kelp', 'shard fan shard', 650],
  ['892732 f47028 d82438 9c2255 f99b3e ffc77a', 'crown fan kelp crown fan', 'fan crown tower', 615],
  ['261758 8f88ef 8a3bc9 453298 9d63ff e3aeff', 'bell bell helix', 'crown shard bell', 458],
  ['05767c 63f6ce f6a945 21a8ae ffdf70 fffada', 'helix helix fan bell', 'tower fan crown', 890],
]

const heights = {
  fan: 9.8,
  kelp: 22,
  tower: 6,
  crown: 5,
  bell: 12,
  grass: 2.8,
  shard: 16,
  helix: 19,
  shelf: 2.4,
}
const tileSize = 64
const visibility = 182

// Thousands of colonies can settle on instances of the same detailed cliff.
// Partition the source triangles once per shape, in the rock's local space.
function indexSurface(geometry) {
  const points = geometry.attributes.position
  const index = geometry.index
  const vertex = (i) => new THREE.Vector3().fromBufferAttribute(points, index ? index.getX(i) : i)
  const faces = []
  for (let i = 0; i < (index?.count ?? points.count); i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    const center = a
      .clone()
      .add(b)
      .add(c)
      .multiplyScalar(1 / 3)
    faces.push({ a, b, c, center })
  }
  function partition(list) {
    const box = new THREE.Box3()
    for (const { a, b, c } of list) box.expandByPoint(a).expandByPoint(b).expandByPoint(c)
    if (list.length <= 14) return { box, faces: list }
    const size = box.getSize(new THREE.Vector3())
    const axis = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z'
    list.sort((a, b) => a.center[axis] - b.center[axis])
    const mid = Math.floor(list.length / 2)
    return { box, left: partition(list.slice(0, mid)), right: partition(list.slice(mid)) }
  }
  return partition(faces)
}

// Place roots on the actual eroded faces of the rocks, including the
// shoulders of cliffs. Index the instances once during basin generation.
function reefSurface(height, rocks) {
  if (!rocks) return height
  const cells = new Map()
  const cell = (x) => Math.floor(x / 24)
  const vertical = new THREE.Ray()
  vertical.direction.set(0, -1, 0)
  const local = new THREE.Ray(),
    point = new THREE.Vector3()
  function highest(node, matrix, y) {
    if (!local.intersectsBox(node.box)) return y
    if (!node.faces) return highest(node.right, matrix, highest(node.left, matrix, y))
    for (const { a, b, c } of node.faces) {
      if (local.intersectTriangle(a, b, c, true, point)) y = Math.max(y, point.applyMatrix4(matrix).y)
    }
    return y
  }
  rocks.updateWorldMatrix(true, true)
  rocks.traverse((mesh) => {
    if (!mesh.isInstancedMesh || mesh.userData.skipGrowth) return
    const surface = indexSurface(mesh.geometry)
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new THREE.Matrix4()
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      const box = surface.box.clone().applyMatrix4(matrix)
      const slab = { box, matrix, inverse: matrix.clone().invert(), surface }
      for (let u = cell(box.min.x); u <= cell(box.max.x); u++) {
        for (let v = cell(box.min.z); v <= cell(box.max.z); v++) {
          const key = u * 128 + v
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push(slab)
        }
      }
    }
  })
  return (x, z) => {
    let y = height(x, z)
    const slabs = cells.get(cell(x) * 128 + cell(z))
    if (!slabs) return y
    vertical.origin.set(x, 300, z)
    for (const { box, matrix, surface, inverse } of slabs) {
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z || y > box.max.y) continue
      local.copy(vertical).applyMatrix4(inverse)
      y = highest(surface, matrix, y)
    }
    return y
  }
}

function scatter(stage, seed, height, avoid, anchors) {
  const [, big, small, gardens] = habitats[stage]
  const canopy = big.split(' ')
  const understory = small.split(' ')
  let state = 997 + stage * 131
  for (const c of String(seed)) state = Math.imul(state, 31) + c.charCodeAt(0)
  const random = randomSource(state)
  const cover = randomSource(state + 1904)
  const meadow = randomSource(state + 2753)
  const pick = (items) => items[Math.floor(random() * items.length)]
  const tiles = new Map()
  const counts = {}
  const localBox = new THREE.Box3()
  const bounds = new THREE.Sphere()
  function grow(form, x, z, scale, angle, variation = random) {
    if (x * x + z * z > RADIUS * RADIUS || avoid(x, z)) return
    const y = height(x, z)
    const size = Math.min(31, heights[form] * scale) * (stage === 0 && form === 'kelp' ? 0.69 : 1)
    const spread = size * (0.74 + 0.41 * variation())
    // Keep background kelp from growing through the foreground fans.
    if (form === 'kelp' && stage === 0 && anchors.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 8)) return
    const matrix = new THREE.Matrix4().makeRotationY(angle)
    matrix.scale(new THREE.Vector3(spread, size, spread))
    matrix.setPosition(x, y - 0.022 * size, z)
    const key = Math.floor(x / tileSize) * 64 + Math.floor(z / tileSize)
    if (!tiles.has(key)) tiles.set(key, { box: new THREE.Box3(), plants: [] })
    const tile = tiles.get(key)
    bounds.center.set(x, y + 0.5 * size, z)
    bounds.radius = size * 1.07 + 3
    tile.box.union(bounds.getBoundingBox(localBox))
    tile.plants.push({ form, matrix, bounds: bounds.clone(), size })
    counts[form] = 1 + (counts[form] || 0)
  }

  function carpet(x, z, size, plants) {
    const bearing = cover() * 6.28
    for (let i = 0; i < plants; i++) {
      const theta = bearing + i * 2.4
      const d = size * (0.3 + 2.9 * cover())
      const form = cover() < 0.56 ? 'shelf' : 'grass'
      grow(
        form,
        x + d * Math.cos(theta),
        z + d * Math.sin(theta),
        size * (0.38 + 0.86 * cover()),
        theta,
        cover,
      )
    }
  }

  // Curving runners carry small offshoots out onto the sand. Use a separate
  // seed so their density can change without moving mature colonies.
  function runners(x, z, size) {
    let theta = meadow() * 6.28
    const shoots = 5 + Math.floor(meadow() * 7)
    for (let i = 0; i < shoots; i++) {
      theta += (meadow() - 0.5) * 0.9
      const spacing = 0.65 + meadow() * 1.84
      x += Math.cos(theta) * spacing
      z += Math.sin(theta) * spacing
      const width = size * (0.33 + 0.66 * meadow()) * (1 - (0.42 * i) / shoots)
      grow('grass', x, z, width, theta + meadow(), meadow)
    }
  }

  function garden(x, z, host, hero = false) {
    const size = hero ? 1.12 : 0.5 + random() * 0.75
    const bearing = random() * 6.28
    grow(host, x, z, size, hero && host === 'fan' ? 0.55 * random() : bearing)
    carpet(x, z, size, hero ? 15 : 5)
    if (hero || meadow() < 0.72) runners(x, z, size)

    // Stands of kelp follow the current. Angular outcrops and chimneys
    // instead cluster close to the main spire.
    const stand = host === 'kelp'
    const close = host === 'shard' || host === 'tower'
    const number = stand ? 6 : close ? 5 : 2
    for (let i = 0; i < number; i++) {
      const a = bearing + i * 2.4
      const d = size * (close ? 2 + random() * 3 : 5 + random() * 7)
      grow(
        host,
        x + Math.cos(a) * d,
        z + Math.sin(a) * d * (stand ? 1.8 : 1),
        size * (0.28 + random() * 0.56),
        close ? a : random() * 6.28,
      )
    }

    for (let j = 0; j < (hero ? 4 : 2); j++) {
      const form = hero ? understory[j % understory.length] : pick(understory)
      const theta = bearing + j * 2.4
      const d = size * (4 + random() * 6)
      const cx = x + Math.cos(theta) * d,
        cz = z + Math.sin(theta) * d
      const n = form === 'tower' ? 5 : 2
      if (hero || form === 'fan') carpet(cx, cz, size * 0.78, hero ? 6 : 3)
      for (let i = 0; i < n; i++) {
        const angle = theta + i * 2.4
        const r = Math.sqrt(i) * size * 1.6
        grow(form, cx + Math.cos(angle) * r, cz + Math.sin(angle) * r, size * (0.35 + 0.48 * random()), angle)
      }
      const tufts = hero ? 9 : stage === 1 ? 7 : 4
      for (let i = 0; i < tufts; i++) {
        const a = theta + random() * 6.28
        const r = size * (1 + random() * 8)
        grow('grass', cx + Math.cos(a) * r, cz + Math.sin(a) * r, size * (0.58 + random()), a)
      }
    }
  }
  for (let i = 0; i < gardens; i++) {
    const theta = random() * 6.28
    const radius = (RADIUS - 17) * Math.sqrt(random())
    const x = radius * Math.cos(theta),
      z = radius * Math.sin(theta)
    garden(x, z, pick(canopy))
  }
  anchors.forEach(({ x, z }, i) => garden(x, z, canopy[i % canopy.length], true))
  return { tiles, counts }
}

export function createFlora({ stage, seed, height, avoid = () => false, anchors = [], rocks }) {
  const object = new THREE.Group()
  object.name = 'Neris reef gardens'
  const time = { value: 0 }
  const colors = {}
  const swatches = habitats[stage][0].split(' ')
  const channels = ['leaf', 'tip', 'coral', 'petal', 'amber', 'pearl']
  channels.forEach((key, i) => {
    colors[key] = new THREE.Color(parseInt(swatches[i], 16))
  })
  const { tiles, counts } = scatter(stage, seed, reefSurface(height, rocks), avoid, anchors)

  // Batch visible colonies by detail level, independent of garden count.
  const material = tissueMaterial(time)
  const branchMaterial = counts.fan ? tissueMaterial(time, true) : null
  const batches = {}
  const meshes = []
  for (const form of Object.keys(forms)) {
    if (!counts[form]) continue
    batches[form] = [0, 1, 2].map((detail) => {
      const geometry = buildGrowth(form, detail, colors)
      const mesh = new THREE.InstancedMesh(geometry, form === 'fan' ? branchMaterial : material, counts[form])
      mesh.name = form + ' ' + detail
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.count = 0
      object.add(mesh)
      meshes.push(mesh)
      return mesh
    })
  }
  const frustum = new THREE.Frustum()
  const vp = new THREE.Matrix4()
  const eye = new THREE.Vector3()
  function update(timeSeconds, camera) {
    time.value = timeSeconds
    camera.updateWorldMatrix(true, false)
    eye.setFromMatrixPosition(camera.matrixWorld)
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp)
    for (const mesh of meshes) mesh.count = 0
    for (const { box, plants } of tiles.values()) {
      if (box.distanceToPoint(eye) > visibility || !frustum.intersectsBox(box)) continue
      for (const { form, matrix, bounds, size } of plants) {
        const distance = eye.distanceTo(bounds.center)
        if (distance > visibility || !frustum.intersectsSphere(bounds)) continue
        if ((form === 'grass' || form === 'shelf') && distance > 109) continue
        const near = distance < Math.min(24, 4 + size * 1.6)
        const mid = distance < Math.min(65, 8 + size * 4.1)
        const mesh = batches[form][near ? 2 : mid ? 1 : 0]
        mesh.setMatrixAt(mesh.count++, matrix)
      }
    }
    for (const mesh of meshes) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { object, update }
}
