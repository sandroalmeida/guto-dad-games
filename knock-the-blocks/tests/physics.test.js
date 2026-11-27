import test from "node:test";
import assert from "node:assert/strict";
import { CARS, RAMPS, WALLS, wallBlocks } from "../src/course.js";
import { Run } from "../src/physics.js";

const accelerate = () => ({ gas: true, left: false, right: false });

function drive(car, ramp, wall, controls = accelerate) {
  const run = new Run(CARS[car], RAMPS[ramp], wall);
  for (let i = 0; i < 2400 && !run.done; i++) run.tick(controls(run));
  assert.ok(run.done, "The attempt should settle");
  return run;
}

test("both starting vehicles score on the default course with full throttle", () => {
  for (const car of [0, 1]) assert.ok(drive(car, 1, 0).score > 0);
});

test("all twelve vehicle/ramp combinations have a scoring approach", () => {
  for (let c = 0; c < CARS.length; c++)
    for (let r = 0; r < RAMPS.length; r++) {
      const cutoff = r === 0 ? 0 : c === 3 ? -8 : -4;
      assert.ok(
        drive(c, r, 0, (run) => ({ ...accelerate(), gas: run.x < cutoff }))
          .score > 0,
        CARS[c].name + " on " + RAMPS[r].name,
      );
    }
});

test("coasting can produce a short jump, center hit or clean overshoot", () => {
  const shot = (cutoff) =>
    drive(3, 1, 0, (r) => ({ ...accelerate(), gas: r.x < cutoff }));
  const short = shot(-11),
    hit = shot(-8),
    long = shot(1);
  assert.equal(short.score, 0);
  assert.ok(short.fallTime);
  assert.equal(short.wallPass, null);
  assert.ok(hit.score > 0);
  assert.ok(hit.firstHit);
  assert.ok(long.wallPass);
  assert.equal(long.firstHit, null);
  assert.equal(long.score, 0);
});

test("a miss leaves all six walls exactly where they began", () => {
  for (let w = 0; w < WALLS.length; w++) {
    const run = drive(3, 1, w, (r) => ({ ...accelerate(), gas: r.x < -11 }));
    assert.equal(run.score, 0);
    assert.deepEqual(run.frames.at(-1).blocks, run.frames[0].blocks);
    assert.equal(run.blocks.length, wallBlocks(w).length);
  }
});

test("steering targets either side of the Valley", () => {
  for (const dir of ["left", "right"]) {
    const run = drive(0, 1, 2, (r) => ({
      ...accelerate(),
      [dir]: r.clock > 0.3 && r.clock < 0.7,
    }));
    assert.ok(run.score > 0);
    const contact = run.frames.find((f) => f.t >= run.firstHit);
    assert.ok(contact.car[2] * (dir === "left" ? -1 : 1) > 1);
  }
});

test("air control twists the bus while conserving its lateral path before contact", () => {
  function toApproach(twist) {
    const run = new Run(CARS[2], RAMPS[1], 0);
    while (!run.launched || run.flightTime < 0.38)
      run.tick({ ...accelerate(), right: twist && run.launched });
    return run.body;
  }
  const straight = toApproach(false),
    turned = toApproach(true);
  assert.ok(Math.abs(turned.quaternion.y - straight.quaternion.y) > 0.1);
  assert.equal(straight.position.z, turned.position.z);
  assert.equal(straight.position.x, turned.position.x);
});

test("recorded poses include the settling pile and every scored block exactly once", () => {
  const run = drive(2, 1, 0);
  const increases = run.frames.filter(
    (f, i) => i > 0 && f.score > run.frames[i - 1].score,
  );
  assert.ok(increases.at(-1).t > run.firstHit + 0.2);
  assert.equal(run.score, run.blocks.filter((b) => b.counted).length);
  assert.equal(run.frames.at(-1).score, run.score);
  assert.deepEqual(
    run.snapshot(run.clock).b.blocks,
    run.blocks.map(({ body: b }) => [
      ...b.position.toArray(),
      ...b.quaternion.toArray(),
    ]),
  );
  const score = run.score;
  run.tick(accelerate());
  assert.equal(run.score, score);
});
