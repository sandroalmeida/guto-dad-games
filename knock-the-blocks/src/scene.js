import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  box,
  mesh,
  mat,
  vehicle,
  driver,
  profile,
  tube,
  printed,
} from "./models.js";
import {
  CARS,
  WALLS,
  RAMPS,
  BLOCK,
  START,
  FAR_EDGE,
  TARGET,
  HALF_WIDTH,
  wallBlocks,
  rampAt,
} from "./course.js";

const V = (x, y, z) => new T.Vector3(x, y, z);
const pine = mat("#d69a56"),
  ply = mat("#9b663d"),
  ivory = mat("#fff0cb"),
  teal = mat("#148b85", 0.18, 0.38),
  deep = mat("#165855"),
  amber = mat("#ffc552"),
  ink = mat("#2a343b"),
  silver = mat("#aeafa2", 0.52);
const colors = [
  "#ed603d",
  "#099c96",
  "#e9b53f",
  "#497fb6",
  "#cf5544",
  "#5ba58b",
];
const stamps = ["★", "+", "○", "×", "△", "◇"];
const surfaces = new Map();
function texture(key, w, h, draw) {
  if (surfaces.has(key)) return surfaces.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  surfaces.set(key, map);
  return map;
}
function wood() {
  const map = texture("wood", 1024, 512, (g, w, h) => {
    g.fillStyle = "#f0c486";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 760; i++) {
      const y = (i * 177.42) % h;
      g.strokeStyle = i % 4 ? "rgba(119,67,37,.075)" : "rgba(255,244,205,.3)";
      g.lineWidth = i % 7 === 0 ? 1.4 : 0.65;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yy =
          y +
          Math.sin(x * 0.009 + i) * 1.85 +
          Math.cos(x * 0.013 + i * 0.7) * 1.1;
        if (!x) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    for (let i = 1; i < 5; i++) {
      g.fillStyle = "rgba(130,88,41,.18)";
      g.fillRect(0, (h * i) / 5, w, 1);
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.67 });
}
const blockMats = new Map();
function blockMaterial(i) {
  if (blockMats.has(i)) return blockMats.get(i);
  const map = texture("block" + i, 256, 192, (g, w, h) => {
    g.fillStyle = colors[i];
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 50; j++) {
      g.strokeStyle = "rgba(89,43,29,.055)";
      g.beginPath();
      g.moveTo(0, j * 4);
      g.bezierCurveTo(78, j * 4 - 5, 140, j * 4 + 6, w, j * 4);
      g.stroke();
    }
    g.strokeStyle = "rgba(255,246,206,.8)";
    g.lineWidth = 4;
    g.strokeRect(11, 11, w - 22, h - 22);
    g.fillStyle = "#fff1cc";
    g.font = "bold 90px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(stamps[i], w / 2, h * 0.52);
  });
  const m = new T.MeshStandardMaterial({ map, roughness: 0.58 });
  blockMats.set(i, m);
  return m;
}
// Batch stationary details so tread, bolts, striping and ruler ticks are cheap to draw.
function batch(group) {
  group.updateWorldMatrix(true, true);
  const inv = group.matrixWorld.clone().invert(),
    sets = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || Array.isArray(o.material)) continue;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!sets.has(o.material)) sets.set(o.material, []);
    sets.get(o.material).push(g);
    group.remove(o);
  }
  for (const [m, gs] of sets) {
    const merged = mergeGeometries(gs);
    mesh(group, merged, m);
    for (const g of gs) g.dispose();
  }
}
function disposeBatches(group) {
  group.traverse((o) => {
    if (o.userData.batched) o.geometry.dispose();
  });
}
function bake(group) {
  batch(group);
  for (const o of group.children) if (o.isMesh) o.userData.batched = true;
}
function readyCar(car) {
  const obj = vehicle(car);
  bake(obj.shell);
  bake(obj.door);
  bake(obj.occupant);
  for (const wheel of obj.wheels) bake(wheel);
  return obj;
}
function light(scene) {
  scene.add(new T.HemisphereLight(0xfff4d9, 0x97b7bd, 1.45));
  const sun = new T.DirectionalLight(0xffe8cb, 2.1);
  sun.position.set(-5, 14, 7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 14,
    bottom: -14,
    near: 0.1,
    far: 52,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.017;
  sun.shadow.bias = -0.00015;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xbfe6f1, 0.74);
  fill.position.set(6, 5, -8);
  scene.add(fill);
}
function paintLabel(group, text, x, z, width, height) {
  const m = mesh(
    group,
    new T.PlaneGeometry(width, height),
    printed(text, "#fcf0cf", "", 5),
    x,
    0.009,
    z,
  );
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
}
function tabletop(group, start, end, woodMat) {
  const l = end - start,
    c = (start + end) / 2;
  box(group, l, 0.5, HALF_WIDTH * 2, pine, c, -0.25, 0, 0.06);
  const top = mesh(
    group,
    new T.PlaneGeometry(l - 0.07, HALF_WIDTH * 2 - 0.07),
    woodMat,
    c,
    0.002,
    0,
  );
  top.rotation.x = -Math.PI / 2;
  for (const sign of [-1, 1]) {
    for (const yy of [-0.13, -0.25, -0.36])
      box(group, l - 0.09, 0.016, 0.013, ply, c, yy, sign * HALF_WIDTH);
    box(group, l - 0.2, 0.26, 0.22, teal, c, -0.62, sign * (HALF_WIDTH - 0.38));
    for (let x = Math.ceil(start + 0.2); x < end - 0.1; x += 0.5) {
      const long = Number.isInteger(x);
      box(
        group,
        0.023,
        0.008,
        long ? 0.23 : 0.12,
        ply,
        x,
        0.012,
        sign * (HALF_WIDTH - (long ? 0.19 : 0.13)),
      );
    }
    for (const x of [start + 0.7, end - 0.7]) {
      box(
        group,
        0.45,
        3.9,
        0.5,
        pine,
        x,
        -2.4,
        sign * (HALF_WIDTH - 0.57),
        0.04,
      );
      tube(
        group,
        0.069,
        0.069,
        0.02,
        silver,
        x,
        -0.24,
        sign * (HALF_WIDTH + 0.006),
        "z",
        10,
      );
    }
  }
}
function cone(group, x, z) {
  box(group, 0.42, 0.045, 0.42, ink, x, 0.027, z, 0.04);
  tube(group, 0.035, 0.15, 0.45, mat("#ef652f"), x, 0.265, z);
  tube(group, 0.078, 0.104, 0.091, ivory, x, 0.285, z);
}
function checker(group, x, y, z, w, h) {
  const map = texture("flag", 256, 128, (g, w, h) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = (i + j) % 2 ? "#233638" : "#fff1cc";
        g.fillRect((i * w) / 8, (j * h) / 4, w / 8, h / 4);
      }
  });
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide });
  mesh(group, new T.PlaneGeometry(w, h), m, x + w / 2, y, z);
}
function courseObjects() {
  const g = new T.Group(),
    woodMat = wood();
  tabletop(g, -17.2, 0, woodMat);
  tabletop(g, FAR_EDGE, 16, woodMat);
  for (const z of [-2, 2])
    for (let x = -16; x < -4; x += 1.24)
      box(g, 0.72, 0.009, 0.047, ivory, x, 0.012, z);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 2; j++)
      box(
        g,
        0.22,
        0.009,
        0.34,
        (i + j) % 2 ? ivory : ink,
        -12.5 + j * 0.22,
        0.013,
        (i - 5.5) * 0.34,
      );
  paintLabel(g, "START", -13.16, 2.8, 1.7, 0.36);
  for (const x of [-4.7, -0.3, 4.1, 9])
    for (const z of [-2.43, 2.43]) cone(g, x, z);
  tube(g, 0.035, 0.035, 3.1, ink, 8.4, 1.55, -2.8);
  checker(g, 8.4, 2.76, -2.8, 1.28, 0.65);
  // Painted hazard markings across the open table edges.
  for (const x of [-0.12, FAR_EDGE + 0.12])
    for (let z = -4.25; z <= 4.25; z += 0.44)
      box(g, 0.15, 0.01, 0.21, ink, x, 0.013, z).rotation.y = -0.27;
  bake(g);
  return g;
}
function rampObject(ramp) {
  const g = new T.Group(),
    pts = [];
  for (let i = 0; i <= 24; i++) {
    const x = -4 + (4 * i) / 24;
    pts.push([x, rampAt(x, ramp).height + 0.025]);
  }
  profile(
    g,
    [[-4, 0], [0, 0], ...pts.slice().reverse()],
    3.3,
    teal,
    0,
    0,
    0,
    0.009,
  );
  for (const sign of [-1, 1]) {
    profile(
      g,
      [
        [-3.86, 0.012],
        [-0.06, 0.012],
        ...pts
          .slice(2, 24)
          .reverse()
          .map(([x, y]) => [x, Math.max(0.022, y * 0.83)]),
      ],
      0.028,
      deep,
      0,
      0,
      sign * 1.665,
      0.004,
    );
    for (let i = 3; i < 24; i += 3) {
      const [x, y] = pts[i];
      tube(g, 0.041, 0.041, 0.032, silver, x, y * 0.45, sign * 1.691, "z", 10);
    }
    for (let i = 1; i < 25; i++) {
      const [x, y] = pts[i],
        [lx, ly] = pts[i - 1];
      box(
        g,
        Math.hypot(x - lx, y - ly),
        0.016,
        0.09,
        amber,
        (lx + x) / 2,
        (ly + y) / 2 + 0.016,
        sign * 1.51,
      ).rotation.z = Math.atan2(y - ly, x - lx);
    }
  }
  for (const x of [-3.15, -2.21, -1.27]) {
    for (const sign of [-1, 1]) {
      const p = box(
        g,
        0.66,
        0.021,
        0.15,
        ivory,
        x,
        rampAt(x, ramp).height + 0.065,
        sign * 0.24,
      );
      p.rotation.order = "ZYX";
      p.rotation.z = Math.atan(rampAt(x, ramp).slope);
      p.rotation.y = sign * 0.7;
    }
  }
  bake(g);
  return g;
}
export class Stage {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.99;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(38, 1, 0.05, 160);
    this.scene.background = new T.Color("#96bdb6");
    this.scene.fog = new T.FogExp2("#a9c9bf", 0.014);
    const pmrem = new T.PMREMGenerator(this.renderer),
      room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.45;
    room.dispose();
    pmrem.dispose();
    light(this.scene);
    this.scene.add(courseObjects());
    box(this.scene, 170, 0.2, 140, mat("#77a49a"), 0, -4.41, 0);
    this.scene.add(this.room());
    this.look = V(0, 0, 0);
    this.orbit = 0;
    this.blocks = [];
    this.lastWall = -1;
    this.lastRamp = -1;
    this.carShadow = this.shadowStamp();
    this.driverShadow = this.shadowStamp();
    this.drivers = [driver(0), driver(1)];
    for (const d of this.drivers) {
      d.root.visible = false;
      this.scene.add(d.root);
    }
    this.thumbs = this.thumbnails();
  }
  shadowStamp() {
    const map = texture("contact", 128, 128, (ctx, w, h) => {
      const gradient = ctx.createRadialGradient(
        w / 2,
        h / 2,
        5,
        w / 2,
        h / 2,
        w / 2,
      );
      gradient.addColorStop(0, "rgba(63,44,27,.55)");
      gradient.addColorStop(0.48, "rgba(63,44,27,.37)");
      gradient.addColorStop(1, "rgba(63,44,27,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    });
    const material = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const decal = new T.Mesh(new T.PlaneGeometry(1, 1), material);
    decal.rotation.x = -Math.PI / 2;
    this.scene.add(decal);
    return decal;
  }
  shadows() {
    const car = CARS[this.carId],
      p = this.toy.root.position;
    const surface = rampAt(p.x, RAMPS[this.lastRamp]);
    const tabletop =
      p.x >= -17.2 &&
      p.x <= 16 &&
      Math.abs(p.z) < HALF_WIDTH &&
      (p.x <= 0 || p.x >= FAR_EDGE);
    const onRamp = tabletop && p.x >= -4 && p.x <= 0 && Math.abs(p.z) < 1.65;
    const y = tabletop ? (onRamp ? surface.height + 0.035 : 0.018) : -4.29;
    const distance = Math.max(0, p.y - y),
      s = 1 + Math.min(1, distance * 0.11);
    this.carShadow.visible = p.y > y - 0.6;
    this.carShadow.position.set(p.x + 0.07, y, p.z + 0.045);
    this.carShadow.rotation.order = "ZYX";
    this.carShadow.rotation.set(
      -Math.PI / 2,
      0,
      onRamp ? Math.atan(surface.slope) : 0,
    );
    this.carShadow.scale.set(car.length * 1.27 * s, car.width * 1.75 * s, 1);
    this.carShadow.material.opacity = Math.max(0.18, 0.98 - distance * 0.18);
    const driver = this.drivers.find((d) => d.root.visible);
    this.driverShadow.visible = Boolean(driver);
    if (driver) {
      this.driverShadow.position.copy(driver.root.position);
      this.driverShadow.position.y = 0.019;
      this.driverShadow.scale.set(0.54, 0.44, 1);
    }
  }
  room() {
    const g = new T.Group(),
      wall = mat("#93b6a9"),
      trim = mat("#628f85");
    box(g, 100, 24, 0.6, wall, 0, 7, -16);
    for (let x = -45; x < 45; x += 2.6)
      box(g, 0.052, 14, 0.08, trim, x, 3, -15.65);
    box(g, 65, 0.25, 0.38, trim, 0, -2.8, -15.53);
    // An oversized toy-room shelf establishes the scale of the stunt set.
    box(g, 17, 0.4, 2.6, pine, 2, 3.8, -14);
    for (let i = 0; i < 10; i++) {
      const h = 1.5 + ((i * 7) % 5) * 0.22;
      box(
        g,
        0.43,
        h,
        1.2,
        mat(["#b86d51", "#deb87e", "#538b87", "#6c93a3"][i % 4]),
        i * 0.54 - 3,
        4 + h / 2,
        -14,
        0.035,
      ).rotation.z = i === 9 ? -0.16 : 0;
    }
    for (const x of [-8, 6]) box(g, 0.3, 1.1, 1.8, trim, x, 3.16, -14.2);
    // A pegboard and a shelf of full-size workshop supplies frame the far table.
    box(g, 0.55, 25, 77, mat("#a0bbae"), 28, 7, 0);
    box(g, 0.24, 7.6, 13, mat("#b78d5b"), 27.52, 4.5, 1, 0.12);
    box(g, 0.15, 7.23, 12.65, mat("#cca678"), 27.32, 4.5, 1, 0.09);
    for (let z = -4.8; z < 7; z += 0.56)
      for (let y = 1.2; y < 8; y += 0.57) {
        tube(g, 0.044, 0.044, 0.028, mat("#876b50"), 27.223, y, z, "x", 8);
      }
    box(g, 2.8, 0.28, 15, pine, 26.36, 0.44, 1, 0.05);
    for (let k = 0; k < 4; k++) {
      const z = -3.1 + k * 1.73;
      tube(
        g,
        0.66,
        0.61,
        1.42,
        mat(["#ce8b55", "#628d87", "#9e6f55", "#748ca0"][k]),
        26.4,
        1.28,
        z,
      );
      tube(g, 0.676, 0.676, 0.11, silver, 26.4, 2.01, z);
      tube(g, 0.656, 0.63, 0.54, ivory, 26.4, 1.25, z);
    }
    // Oversized carpenter's pencil and a hanging coiled cord.
    for (let n = 0; n < 2; n++) {
      const z = -3.3 + n * 0.84;
      const tool = tube(
        g,
        0.13,
        0.13,
        3.15,
        mat(n ? "#c3923b" : "#608b7e"),
        26.98,
        5.7,
        z,
        "y",
        6,
      );
      tool.rotation.x = -0.09;
      tube(g, 0.14, 0.02, 0.47, pine, 26.98, 3.92, z + 0.16, "y", 6);
    }
    for (let j = 0; j < 3; j++) {
      const cord = mesh(
        g,
        new T.TorusGeometry(1.13 + j * 0.08, 0.06, 8, 36),
        mat("#536d65"),
        26.96,
        5.4,
        3.1,
      );
      cord.rotation.y = Math.PI / 2;
    }
    for (const [x, z] of [
      [-10, -8],
      [8, 8],
    ]) {
      box(g, 3.9, 1.55, 2.85, mat("#829c8d"), x, -3.55, z, 0.13);
      box(g, 4.05, 0.2, 3, mat("#51776a"), x, -2.73, z, 0.06);
      box(g, 1.05, 0.48, 0.014, ivory, x, -3.42, z + 1.43, 0.025);
    }
    bake(g);
    return g;
  }
  thumbnails() {
    const s = new T.Scene();
    s.environment = this.scene.environment;
    s.environmentIntensity = 0.7;
    light(s);
    const camera = new T.PerspectiveCamera(24, 2.4, 0.01, 40);
    this.renderer.setSize(432, 180, false);
    const images = [];
    for (const car of CARS) {
      const toy = readyCar(car);
      s.add(toy.root);
      camera.position
        .set(2.65, 1.66, 3.9)
        .multiplyScalar(
          car.id === "bus" ? 1.11 : car.id === "sport" ? 0.84 : 0.94,
        );
      camera.lookAt(
        0,
        car.id === "monster" || car.id === "bus" ? 0.65 : 0.42,
        0,
      );
      this.renderer.render(s, camera);
      images.push(this.renderer.domElement.toDataURL());
      s.remove(toy.root);
      disposeBatches(toy.root);
    }
    s.traverse((o) => {
      if (o.isLight) o.dispose?.();
    });
    return images;
  }
  setup(w, r, carId) {
    if (this.lastWall !== w) {
      for (const b of this.blocks) {
        this.scene.remove(b);
        disposeBatches(b);
      }
      this.blocks = wallBlocks(w).map(({ x, y, z, row, column }) => {
        const group = new T.Group(),
          i = (row * 2 + column + [0, 3, 1, 2][row % 4]) % 6;
        box(group, BLOCK.x, BLOCK.y, BLOCK.z, mat(colors[i]), 0, 0, 0, 0.033);
        for (const sign of [-1, 1]) {
          const geo = new T.PlaneGeometry(BLOCK.z * 0.94, BLOCK.y * 0.9);
          const p = mesh(
            group,
            geo,
            blockMaterial(i),
            sign * (BLOCK.x / 2 + 0.001),
            0,
            0,
          );
          p.rotation.y = (sign * Math.PI) / 2;
        }
        bake(group);
        group.position.set(x, y, z);
        this.scene.add(group);
        return group;
      });
      this.lastWall = w;
    }
    if (this.lastRamp !== r) {
      if (this.ramp) {
        this.scene.remove(this.ramp);
        disposeBatches(this.ramp);
      }
      this.ramp = rampObject(RAMPS[r]);
      this.scene.add(this.ramp);
      this.lastRamp = r;
    }
    if (this.carId !== carId) {
      if (this.toy) {
        this.scene.remove(this.toy.root);
        disposeBatches(this.toy.root);
      }
      this.toy = readyCar(CARS[carId]);
      this.carId = carId;
      this.scene.add(this.toy.root);
    }
    wallBlocks(w).forEach((p, i) => {
      this.blocks[i].position.set(p.x, p.y, p.z);
      this.blocks[i].quaternion.identity();
    });
    this.toy.root.position.set(-5.75, 0, 0.25);
    this.toy.root.rotation.set(0, -0.11, 0);
    for (const d of this.drivers) d.root.visible = false;
  }
  cameraAt(pos, target, snap = true) {
    if (snap) {
      this.camera.position.copy(pos);
      this.look.copy(target);
    } else {
      this.camera.position.lerp(pos, 0.12);
      this.look.lerp(target, 0.14);
    }
    this.camera.lookAt(this.look);
  }
  resize() {
    const c = this.renderer.domElement,
      w = c.clientWidth,
      h = c.clientHeight;
    if (!w || !h) return;
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }
  lens(degrees) {
    if (this.camera.fov !== degrees) {
      this.camera.fov = degrees;
      this.camera.updateProjectionMatrix();
    }
  }
  preview() {
    this.lens(38);
    this.resize();
    const distance = Math.max(12, 25 / this.camera.aspect),
      a = this.orbit - 0.48;
    this.cameraAt(
      V(
        0.2 + Math.sin(a) * distance,
        6.2 + distance * 0.18,
        Math.cos(a) * distance,
      ),
      V(0.2, 0.4, 0),
    );
    this.render();
  }
  intro(id, t) {
    const d = this.drivers[id],
      p = this.toy.root.position;
    p.set(START, 0, 0);
    this.toy.root.rotation.set(0, 0, 0);
    const smooth = (n) => {
      n = T.MathUtils.clamp(n, 0, 1);
      return n * n * (3 - 2 * n);
    };
    const hat = smooth((t - 1) / 0.85),
      enter = smooth((t - 2.05) / 1.05),
      sit = smooth((t - 3.1) / 0.55);
    d.root.visible = t < 3.66;
    d.root.scale.setScalar(1.28);
    this.toy.door.rotation.y =
      1.22 * (smooth((t - 1.83) / 0.48) - smooth((t - 3.12) / 0.52));
    this.toy.occupant.visible = t > 3.63;
    const seatX = this.carId === 2 ? 0.97 : 0;
    d.root.position.set(
      START + seatX - 0.38 + enter * 0.36,
      Math.sin(enter * Math.PI) * 0.34 + enter * 0.5 - sit * 0.34,
      1.18 - enter * 1.15,
    );
    d.root.rotation.y = 0.24 - enter * 1.55;
    d.arms[0].rotation.z = -2.36 + enter * 2;
    d.arms[1].rotation.z = (id ? 0.85 : 2.3) * (1 - enter);
    d.helmet.position.set(
      -0.3 * (1 - hat),
      0.61 + 0.19 * hat + Math.sin(hat * Math.PI) * 0.29,
      0.03,
    );
    const blend = smooth((t - 3.35) / 0.76);
    this.lens(38 + blend * 14);
    const camera = V(START + 1.8, 1.47, 3.0).lerp(V(START - 6, 5.1, 0), blend);
    const target = V(START + seatX * 0.55 - 0.13, 0.61, 0.32).lerp(
      V(START + 4.7, 0.82, 0),
      blend,
    );
    this.cameraAt(camera, target);
    this.render();
  }
  live(run) {
    const b = run.body,
      root = this.toy.root;
    root.position.copy(b.position);
    root.quaternion.copy(b.quaternion);
    this.toy.shell.position.y = -run.centerHeight();
    run.blocks.forEach(({ body }, i) => {
      this.blocks[i].position.copy(body.position);
      this.blocks[i].quaternion.copy(body.quaternion);
    });
    this.wheels(run.spin);
    for (const wheel of this.toy.wheels)
      if (wheel.position.x > 0) wheel.rotation.y = -run.heading * 0.55;
    this.chase(run);
    this.render();
  }
  chase(run) {
    this.lens(52);
    const p = this.toy.root.position,
      x = Math.min(p.x, 11),
      z = T.MathUtils.clamp(p.z, -4, 4);
    if (run.firstHit !== null) {
      this.cameraAt(
        V(TARGET - 5.3, 3.8, z + 2.8),
        V(TARGET + 0.5, 0.65, 0),
        false,
      );
      return;
    }
    if (p.y < -0.35) {
      this.cameraAt(
        V(x - 4.4, 2.55, z + 5.2),
        V(x, Math.max(-2, p.y), z),
        false,
      );
      return;
    }
    this.cameraAt(
      V(x - 6, Math.max(5.1, Math.min(6.5, p.y + 4.1)), z * 0.79),
      V(x + 4.7, Math.max(0.82, Math.min(2.35, p.y * 0.62)), z * 0.8),
      !run.launched,
    );
  }
  wheels(spin) {
    for (const wheel of this.toy.wheels) wheel.rotation.z = -spin;
  }
  replay(run, time, shot) {
    this.lens(40);
    const { a, b, u } = run.snapshot(time),
      endQ = new T.Quaternion();
    function apply(o, pa, pb) {
      o.position.set(
        pa[0] + (pb[0] - pa[0]) * u,
        pa[1] + (pb[1] - pa[1]) * u,
        pa[2] + (pb[2] - pa[2]) * u,
      );
      o.quaternion.fromArray(pa, 3).slerp(endQ.fromArray(pb, 3), u);
    }
    apply(this.toy.root, a.car, b.car);
    this.blocks.forEach((o, i) => apply(o, a.blocks[i], b.blocks[i]));
    this.wheels(a.spin + (b.spin - a.spin) * u);
    const p = this.toy.root.position,
      z = T.MathUtils.clamp(p.z, -4, 4),
      miss = run.firstHit === null;
    const targetX = miss ? T.MathUtils.clamp(p.x, 1, 10) : TARGET;
    if (shot === 0)
      this.cameraAt(
        V(2.2, 3.05, Math.max(14, 21 / this.camera.aspect)),
        V(2, 1, 0),
      );
    else if (shot === 1)
      this.cameraAt(
        V(targetX + 3.8, 2.45, z + 5.8),
        V(targetX, miss ? Math.max(-1, Math.min(2, p.y)) : 0.95, z * 0.62),
      );
    else if (miss) this.cameraAt(V(5, 5.4, 10), V(4.3, 0.3, 0));
    else this.cameraAt(V(TARGET + 5.4, 7.7, 7.4), V(TARGET, 0.28, 0));
    this.render();
  }
  render() {
    this.shadows();
    this.resize();
    this.renderer.render(this.scene, this.camera);
  }
  resetCar() {
    this.toy.door.rotation.y = 0;
    for (const w of this.toy.wheels) w.rotation.y = 0;
    this.toy.occupant.visible = false;
    this.toy.shell.position.y = 0;
    this.wheels(0);
  }
}
