import * as THREE from 'three'
import { buildGrowth, forms } from './flora/growth.js'
import { random as randomSource } from './ocean.js'

// Large plants are the skeleton of a garden. The smaller forms grow in
// pockets around them, with repeated entries indicating a preferred host.
const habitats = [
  // leaf, tip, coral, petal, amber, pearl
  ['197681 5ce9d6 eb4672 9453ef ff9a32 ffd6ae', 'fan fan bell kelp fan helix', 'crown tower fan', 840],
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

const heights = { fan: 11, kelp: 24, tower: 7, crown: 6, bell: 14, grass: 3, shard: 16, helix: 19 }
const tileSize = 64
const visibility = 196

function tissueMaterial(time) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tideTime = time
    shader.vertexShader =
      `
      uniform float tideTime;
      attribute vec2 tissue;
      varying float pulse;
      varying vec3 cells;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float water = dot(root.xz, vec2(.061,.078)) + tideTime*.81;
      float phase = (root.z*1.3 + root.x*.7);
      cells = position*vec3(21.,13.,21.);
      vec2 drift = vec2(sin(water-position.y*2.2), cos(water*.83-position.y*2.8));
      drift += vec2(.25,.32) * sin(water*2.7 + 9.*position.x + 6.*position.z);
      transformed.xz += drift * tissue.y + .069*position.y*vec2(sin(phase),cos(phase));
      vColor *= vec3(1.+.23*sin(phase), .94+.17*sin(phase*1.3), .94+.16*cos(phase));
      vColor *= .35+.65*smoothstep(-.08,.23,position.y);
      pulse = tissue.x * (.91 + .17*sin(tideTime*1.4 + phase + position.y*6.2));
    `,
      )
    // Small flecks and veins stay fixed to each surface as it sways.
    // Fade them out at subpixel scales to prevent shimmer while swimming.
    shader.fragmentShader =
      'varying float pulse; varying vec3 cells;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        float closeUp = 1.-smoothstep(.08,.45,length(fwidth(cells)));
        vec3 pores = cells + .21*sin(cells.zxy*2.9);
        float grain = sin(pores.y*11. + pores.x + pores.z);
        vec3 vein = cos(pores*6.283);
        float fleck = smoothstep(1.78,2.8,vein.x+vein.y+vein.z);
        diffuseColor.rgb *= 1.+(.095*grain + .06*vein.z)*closeUp;
        totalEmissiveRadiance += diffuseColor.rgb * pulse;
        totalEmissiveRadiance += sqrt(diffuseColor.rgb) * (.035 + .85*pulse) * fleck * closeUp;
      `,
      )
  }
  return material
}

// Place roots on the actual eroded faces of the rocks, including the
// shoulders of cliffs. Index the instances once during basin generation.
function reefSurface(height, rocks) {
  if (!rocks) return height
  const cells = new Map()
  const cell = (x) => Math.floor(x / 24)
  const ray = new THREE.Raycaster()
  const hits = []
  ray.ray.direction.set(0, -1, 0)
  rocks.updateWorldMatrix(true, true)
  rocks.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return
    const proxy = new THREE.Mesh(mesh.geometry, mesh.material)
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new THREE.Matrix4()
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
      const slab = { box, matrix, proxy }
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
    ray.ray.origin.set(x, 300, z)
    for (const { box, matrix, proxy } of slabs) {
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z || y > box.max.y) continue
      proxy.matrixWorld.copy(matrix)
      hits.length = 0
      proxy.raycast(ray, hits)
      for (const hit of hits) y = Math.max(y, hit.point.y)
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
  const pick = (items) => items[Math.floor(random() * items.length)]
  const tiles = new Map()
  const counts = {}
  const localBox = new THREE.Box3()
  const bounds = new THREE.Sphere()
  function grow(form, x, z, scale, angle) {
    if (x * x + z * z > 650 * 650 || avoid(x, z)) return
    const y = height(x, z)
    const size = Math.min(31, heights[form] * scale)
    const spread = size * (0.78 + 0.37 * random())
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

  function garden(x, z, host, hero = false) {
    const size = hero ? 1.12 : 0.5 + random() * 0.75
    const bearing = random() * 6.28
    grow(host, x, z, size, hero && host === 'fan' ? 0.55 * random() : bearing)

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
    const radius = 633 * Math.sqrt(random())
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
  const material = tissueMaterial(time)
  const colors = {}
  const swatches = habitats[stage][0].split(' ')
  const channels = ['leaf', 'tip', 'coral', 'petal', 'amber', 'pearl']
  channels.forEach((key, i) => {
    colors[key] = new THREE.Color(parseInt(swatches[i], 16))
  })
  const { tiles, counts } = scatter(stage, seed, reefSurface(height, rocks), avoid, anchors)

  // Only upload the visible part of each batch. This keeps the entire
  // biome under sixteen draw calls, regardless of the number of gardens.
  const batches = {}
  const meshes = []
  for (const form of Object.keys(forms)) {
    if (!counts[form]) continue
    batches[form] = [true, false].map((near) => {
      const mesh = new THREE.InstancedMesh(buildGrowth(form, near, colors), material, counts[form])
      mesh.name = form + (near ? ' detail' : ' distance')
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
        if (form === 'grass' && distance > 116) continue
        const near = distance < Math.min(65, 10 + size * 4)
        const mesh = batches[form][near ? 0 : 1]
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
