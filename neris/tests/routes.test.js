import assert from 'node:assert/strict'
import test from 'node:test'
import { Dive } from '../src/dive.js'
import { activate, progress, stages, views } from '../src/ocean.js'

// Run the live simulation without a renderer or wall-clock timers.
const fps = 20
const dt = 1 / fps
const reload = (save) => progress(JSON.parse(JSON.stringify(save)))

function scanFirstAnimal(dive) {
  const animal = dive.life.animals[0]
  const range = dive.pos.distanceTo(animal.pos)
  for (let frame = 0; frame < fps; frame++) {
    const { x, y, z } = animal.pos.clone().sub(dive.pos)
    dive.yaw = Math.atan2(-x, -z)
    dive.pitch = Math.atan2(y, Math.hypot(x, z))
    assert.equal(dive.update(dt, { w: true }), false)
  }
  assert.equal(dive.sub.object.visible, false)
  assert.ok(dive.pos.distanceTo(animal.pos) < range)
  assert.equal(dive.scan?.entry.key, animal.entry.key)
  assert.ok(dive.lock > 0.53, 'Creature must stay in focus long enough to log')
  assert.ok(dive.scan.entry.description)
}

function crossNextRing(dive) {
  const label = `${dive.stage.name}, ring ${dive.index + 1}`
  const gate = dive.gate
  dive.auto = true
  for (let frame = 0; frame < 60 * fps; frame++) {
    if (dive.update(dt, {})) {
      assert.equal(dive.auto, false, `${label} should disengage autopilot`)
      assert.ok(dive.pos.distanceTo(gate) < gate.r, `${label} missed the opening`)
      return
    }
    if (!dive.auto) break
  }
  assert.fail(`${label} unreachable from position ${dive.pos.toArray().join(', ')}`)
}

test('An open-view dive can scan life and reach the final passage through all ten basins', () => {
  assert.ok(stages.length >= 10)
  const view = views.indexOf('Open')
  assert.notEqual(view, -1)
  let save = progress()
  for (const stage of stages) {
    assert.equal(save.stage, stage.index)
    assert.equal(save.unlocked, stage.index)
    assert.equal(save.complete, false)
    const dive = new Dive(save, view)
    try {
      assert.equal(dive.gates.length, 3)
      if (stage.index === 0) scanFirstAnimal(dive)

      for (let ring = 0; ring < 2; ring++) {
        assert.equal(dive.index, ring)
        crossNextRing(dive)
        assert.equal(activate(save), 'ring')
        assert.equal(save.unlocked, stage.index)
        assert.equal(dive.index, ring + 1)

        // Pause between engagements. Residual thrust must not skip a gate.
        for (let frame = 0; frame < fps / 2; frame++) {
          assert.equal(dive.update(dt, {}), false)
        }
      }

      crossNextRing(dive)
      save.pose = dive.pose
      const final = stage.index === stages.length - 1
      assert.equal(activate(save), final ? 'finish' : 'travel')
      if (!final) assert.equal(save.pose, null)
    } finally {
      dive.dispose()
    }
    assert.equal(dive.scene.children.length, 0)
    save = reload(save)
    assert.equal(save.rings[stage.index], 2)
  }
  assert.equal(save.complete, true)
  assert.equal(save.unlocked, stages.length - 1)
})
