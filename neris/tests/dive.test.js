import assert from 'node:assert/strict'
import test from 'node:test'
import { Dive } from '../src/dive.js'
import { progress, views } from '../src/ocean.js'

test('Chase camera clears an obstruction, recovers, and leaves the pilot in place', () => {
  const dive = new Dive(progress(), views.indexOf('Chase'))
  try {
    const startingPose = dive.pose
    const clear = dive.camera.position.distanceTo(dive.pos)
    const wall = dive.camera.position.clone().lerp(dive.pos, 0.36)
    dive.obstacles.push({ ...wall, r: 2.15, h: 2.15 })
    dive.update(0.05, {})
    assert.ok(dive.camera.position.distanceTo(dive.pos) < clear * 0.5)
    assert.deepEqual(dive.pose, startingPose)
    dive.obstacles.pop()
    for (let i = 0; i < 30; i++) dive.update(0.05, {})
    assert.ok(dive.camera.position.distanceTo(dive.pos) > clear * 0.97)
    assert.ok(dive.sub.object.visible)
    for (const mode of ['Cockpit', 'Open']) {
      dive.view = views.indexOf(mode)
      dive.update(0.05, {})
      assert.ok(!dive.sub.object.visible)
      assert.ok(dive.camera.position.distanceTo(dive.pos) < 0.1)
      assert.deepEqual(dive.pose, startingPose)
    }
  } finally {
    dive.dispose()
  }
})

test('Local reef instances follow the sub between opposite sides of the basin', () => {
  const dive = new Dive(progress({ stage: 4, unlocked: 4 }), 0)
  try {
    const rocks = dive.rocks.object.children.filter((m) => m.isInstancedMesh)
    assert.ok(rocks.length)
    for (const x of [-414, 414]) {
      dive.reset([x, 103, -44, 0, 0])
      dive.update(0.02, {})
      let count = 0
      for (const mesh of rocks) {
        assert.ok(mesh.count <= mesh.instanceMatrix.count)
        for (let i = 0; i < mesh.count; i++) {
          const p = mesh.instanceMatrix.array.subarray(i * 16 + 12, i * 16 + 15)
          assert.ok(Math.hypot(p[0] - dive.camera.position.x, p[2] - dive.camera.position.z) < 365)
          count++
        }
      }
      assert.ok(count > 20)
    }
  } finally {
    dive.dispose()
  }
})
