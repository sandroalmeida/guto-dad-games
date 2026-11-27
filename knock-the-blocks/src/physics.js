import * as C from "cannon-es";
import {
  START,
  FAR_EDGE,
  HALF_WIDTH,
  G,
  BLOCK,
  wallBlocks,
  rampAt,
} from "./course.js";

export const STEP = 1 / 120,
  RAMP_HALF = 1.65;
const v = (x, y, z) => new C.Vec3(x, y, z);
const pose = (b) => [
  b.position.x,
  b.position.y,
  b.position.z,
  b.quaternion.x,
  b.quaternion.y,
  b.quaternion.z,
  b.quaternion.w,
];
function staticBox(world, pos, size) {
  const body = new C.Body({
    mass: 0,
    shape: new C.Box(v(...size.map((n) => n / 2))),
    position: v(...pos),
  });
  world.addBody(body);
}
export class Run {
  constructor(car, ramp, wall, onSound = () => {}) {
    Object.assign(this, {
      car,
      ramp,
      onSound,
      clock: 0,
      speed: 0,
      x: START,
      z: 0,
      vz: 0,
      heading: 0,
      spin: 0,
      launched: false,
      done: false,
      flightTime: 0,
      still: 0,
      score: 0,
      takeoff: 0,
      firstHit: null,
      travel: 0,
      frames: [],
      lastSound: -1,
      wallPass: null,
      fallTime: null,
      sounds: [],
      landed: false,
    });
    this.world = new C.World({ gravity: v(0, -G, 0), allowSleep: true });
    this.world.solver.iterations = 18;
    this.world.defaultContactMaterial.friction = 0.48;
    this.world.defaultContactMaterial.restitution = 0.12;
    staticBox(this.world, [-8.6, -0.28, 0], [17.2, 0.56, HALF_WIDTH * 2]);
    staticBox(
      this.world,
      [(FAR_EDGE + 16) / 2, -0.28, 0],
      [16 - FAR_EDGE, 0.56, HALF_WIDTH * 2],
    );
    this.blocks = wallBlocks(wall).map((start) => {
      const body = new C.Body({
        mass: 0.58,
        shape: new C.Box(v(BLOCK.x / 2, BLOCK.y / 2, BLOCK.z / 2)),
        position: v(start.x, start.y, start.z),
        linearDamping: 0.13,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.14,
        sleepTimeLimit: 0.4,
      });
      this.world.addBody(body);
      body.sleep();
      body.addEventListener("collide", (e) => {
        if (e.body === this.body && this.firstHit === null) {
          this.firstHit = this.clock;
          for (const block of this.blocks) block.body.wakeUp();
          this.effect("hit", 1);
        }
        const force = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (force > 1.1 && this.clock - this.lastSound > 0.055) {
          this.effect("block", Math.min(1, force / 9));
          this.lastSound = this.clock;
        }
      });
      return { body, start, counted: false };
    });
    this.body = new C.Body({
      mass: car.mass,
      type: C.Body.KINEMATIC,
      position: v(START, this.centerHeight(), 0),
      linearDamping: 0.018,
      angularDamping: 0.27,
    });
    const h = this.centerHeight();
    this.body.addShape(
      new C.Box(
        v(car.length * 0.48, car.id === "bus" ? 0.5 : 0.17, car.width * 0.425),
      ),
      v(0, car.id === "bus" ? 0.85 - h : 0, 0),
    );
    if (car.id !== "bus") {
      const roof =
        car.id === "monster" ? 1.4 : car.id === "sport" ? 0.74 : 1.07;
      const halfHeight = (roof - h - 0.15) / 2;
      this.body.addShape(
        new C.Box(
          v(0.29, halfHeight, car.width * (car.id === "monster" ? 0.33 : 0.38)),
        ),
        v(-0.08, roof - halfHeight - h, 0),
      );
    }
    for (const signX of [-1, 1])
      for (const signZ of [-1, 1])
        this.body.addShape(
          new C.Sphere(car.wheel * 0.92),
          v(signX * car.length * 0.31, car.wheel - h, signZ * car.width * 0.37),
        );
    this.body.addEventListener("collide", (e) => {
      if (!this.launched || this.landed || e.body.mass !== 0) return;
      this.landed = true;
      this.effect(
        "land",
        Math.min(1, Math.abs(e.contact.getImpactVelocityAlongNormal()) / 8),
      );
    });
    this.world.addBody(this.body);
    this.record();
  }
  effect(kind, strength) {
    this.sounds.push({ t: this.clock, kind, strength });
    this.onSound(kind, strength);
  }
  outcome() {
    if (this.score === this.blocks.length) return "Clean sweep!";
    if (this.score) return "Blockbuster hit!";
    if (this.firstHit !== null)
      return "A light tap. Try carrying more speed into the wall.";
    if (this.wallPass) {
      const within = this.blocks.some(
        ({ start }) =>
          Math.abs(start.z - this.wallPass.z) <
          (BLOCK.z + this.car.width) * 0.5,
      );
      return within
        ? "Over the top! Try coasting before the ramp."
        : "Wide of the wall! Line up earlier on the runway.";
    }
    return this.fallTime !== null
      ? "Into the gap! Build up more speed and aim for the ramp."
      : "Just short! Carry a little more speed.";
  }
  centerHeight() {
    return this.car.wheel * 1.68;
  }
  ground(input, dt) {
    const steer = Number(input.right) - Number(input.left);
    const onRamp = Math.abs(this.z) < RAMP_HALF && this.x >= -4;
    const surface = onRamp
      ? rampAt(this.x, this.ramp)
      : { height: 0, slope: 0 };
    this.speed = Math.max(
      0,
      Math.min(
        this.car.speed,
        this.speed +
          dt *
            ((input.gas ? this.car.accel + Math.max(0, 3 - this.speed) : -3.1) -
              (G * surface.slope) / Math.sqrt(1 + surface.slope ** 2)),
      ),
    );
    const turnLimit = 0.44 * Math.min(1, this.speed / 3);
    this.heading += (steer * turnLimit - this.heading) * Math.min(1, dt * 4.1);
    const targetVz = this.speed * Math.sin(this.heading);
    this.vz +=
      (targetVz - this.vz) *
      Math.min(
        1,
        dt * this.car.grip * (1 - (0.48 * this.speed) / this.car.speed),
      );
    const vx =
      (this.speed * Math.cos(this.heading)) / Math.sqrt(1 + surface.slope ** 2);
    this.x += vx * dt;
    this.z += this.vz * dt;
    const leftRamp = onRamp && Math.abs(this.z) >= RAMP_HALF;
    const next =
      onRamp || Math.abs(this.z) < RAMP_HALF
        ? rampAt(this.x, this.ramp)
        : { height: 0, slope: 0 };
    this.body.position.set(this.x, next.height + this.centerHeight(), this.z);
    this.body.quaternion.setFromEuler(
      0,
      -this.heading,
      Math.atan(next.slope),
      "YXZ",
    );
    if (this.x >= 0 || Math.abs(this.z) > HALF_WIDTH || leftRamp) {
      this.launched = true;
      this.takeoff = this.clock;
      this.body.type = C.Body.DYNAMIC;
      this.body.updateMassProperties();
      this.body.wakeUp();
      this.body.velocity.set(vx, next.slope * vx, this.vz);
      this.body.angularVelocity.set(0, -steer * 0.45, -next.slope * 0.55);
      this.onSound("launch", 1);
    }
  }
  tick(input, dt = STEP) {
    if (this.done) return;
    this.clock += dt;
    if (!this.launched) this.ground(input, dt);
    if (this.launched) {
      this.flightTime += dt;
      const p = this.body.position;
      if (p.y > this.centerHeight() + 0.13 && p.x < 16 && p.y > 0) {
        const twist = Number(input.left) - Number(input.right);
        this.body.angularVelocity.y = Math.max(
          -3.4,
          Math.min(3.4, this.body.angularVelocity.y + twist * dt * 5.4),
        );
      }
      this.world.step(dt);
      if (this.wallPass === null && p.x >= this.blocks[0].start.x)
        this.wallPass = { t: this.clock, z: p.z };
      if (this.fallTime === null && p.y < -0.4) this.fallTime = this.clock;
      this.speed = this.body.velocity.length();
      let moving = false;
      for (const block of this.blocks) {
        const { body: b, start } = block;
        if (!block.counted) {
          const slipped =
            Math.hypot(b.position.x - start.x, b.position.z - start.z) >=
            BLOCK.z / 2;
          const tilted =
            1 - 2 * (b.quaternion.x ** 2 + b.quaternion.z ** 2) < 0.55;
          if (slipped || tilted || start.y - b.position.y > BLOCK.y * 0.55) {
            block.counted = true;
            this.score++;
          }
        }
        if (
          b.position.y > -2 &&
          b.sleepState !== C.Body.SLEEPING &&
          (b.velocity.lengthSquared() > 0.014 ||
            b.angularVelocity.lengthSquared() > 0.02)
        )
          moving = true;
      }
      const gone =
        p.y < -2 || p.x > 17 || this.speed < 0.32 || this.flightTime > 3.8;
      this.still = gone && !moving ? this.still + dt : 0;
      if (this.still > 0.55 || this.flightTime > 9) this.done = true;
    }
    this.travel += Math.min(25, this.speed) * dt;
    this.spin = this.travel / this.car.wheel;
    // Keep only the last approach moments, even if someone waits at the start.
    if (this.clock - this.frames.at(-1).t >= 1 / 30 - 0.0001 || this.done) {
      this.record();
      if (!this.launched && this.frames.length > 75) this.frames.shift();
    }
  }
  record() {
    this.frames.push({
      t: this.clock,
      car: pose(this.body),
      blocks: this.blocks.map((b) => pose(b.body)),
      spin: this.spin,
      score: this.score,
    });
  }
  snapshot(time) {
    const f = this.frames;
    let lo = 0,
      hi = f.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (f[m].t < time) lo = m + 1;
      else hi = m;
    }
    const a = f[Math.max(0, lo - 1)],
      b = f[lo],
      u = Math.max(0, Math.min(1, (time - a.t) / (b.t - a.t || 1)));
    return { a, b, u };
  }
}
