import test from 'node:test'
import assert from 'node:assert/strict'
import { progress, stages, layout, throughRing, activate, RADIUS, seabed } from '../src/ocean.js'
import { catalog } from '../src/ecosystem.js'

test('Ring activation requires going through the tilted plane inside the opening', () => {
  const ring = { x: 15, y: 0, z: 10, yaw: Math.PI / 2, r: 10 }
  const a = { x: 10, y: 0, z: 16 },
    b = { x: 20, y: 0, z: 16 }
  assert.ok(throughRing(a, b, ring))
  assert.ok(throughRing(b, a, ring))
  assert.equal(throughRing(a, { ...b, x: 13 }, ring), false)
  assert.equal(throughRing({ ...a, y: 9 }, { ...b, y: 9 }, ring), false)
  assert.equal(throughRing(a, a, ring), false)
})

test('A damaged save cannot load a locked stage or invalid coordinates', () => {
  const save = progress({
    stage: 8,
    unlocked: 2,
    pose: [0, 0, NaN, 0, 0],
    rings: [9, -1, 2, 2],
    log: ['a', 3, 'a'],
  })
  assert.equal(save.stage, 2)
  assert.equal(save.pose, null)
  assert.deepEqual(save.rings.slice(0, 4), [2, 0, 2, 0])
  assert.deepEqual(save.log, ['a'])
  assert.deepEqual(progress(null), progress())
})

test('Revisiting a basin preserves later unlocks and the field log', () => {
  const save = progress({ stage: 1, unlocked: 6, log: ['animal-gleam'] })
  assert.equal(activate(save), 'ring')
  assert.equal(activate(save), 'ring')
  assert.equal(activate(save), 'travel')
  assert.equal(save.unlocked, 6)
  assert.equal(save.stage, 2)
  assert.deepEqual(save.log, ['animal-gleam'])
})

test('Every log entry has a habitat and every site and gate fits inside the basin', () => {
  const records = new Set(catalog.map((e) => e.key))
  const placed = new Set()
  for (const stage of stages) {
    const basin = layout(stage)
    assert.deepEqual(basin, layout(stage))
    const bed = seabed(stage, basin)
    assert.equal(basin.sites.length, 5)
    for (const site of basin.sites) {
      assert.ok(Math.hypot(site.x, site.z) < RADIUS - 80)
      placed.add('site-' + site.id)
    }
    for (const g of basin.gates) {
      assert.ok(g.y - g.r > bed.height(g.x, g.z))
      assert.ok(Math.hypot(g.x, g.z) < RADIUS - 40)
    }
    for (const id of stage.animals) placed.add('animal-' + id)
  }
  assert.equal(records.size, catalog.length)
  assert.deepEqual(records, placed)
})
