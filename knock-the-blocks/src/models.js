import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const geometries = new Map(),
  materials = new Map(),
  labels = new Map();
function cached(map, key, create) {
  if (!map.has(key)) map.set(key, create());
  return map.get(key);
}
export function mat(color, metalness = 0.05, roughness = 0.48) {
  return cached(
    materials,
    [color, metalness, roughness].join(),
    () => new T.MeshStandardMaterial({ color, metalness, roughness }),
  );
}
const rubber = mat("#252b33", 0.03, 0.84),
  edge = mat("#344250"),
  chrome = mat("#c4ced1", 0.7, 0.28),
  glass = mat("#346073", 0.45, 0.2),
  cream = mat("#fff5da"),
  darkGlass = mat("#203d51", 0.55, 0.18);
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, material);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
export function box(parent, w, h, d, material, x = 0, y = 0, z = 0, r = 0) {
  const geo = cached(geometries, ["b", w, h, d, r].join(), () =>
    r
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2))
      : new T.BoxGeometry(w, h, d),
  );
  return mesh(parent, geo, material, x, y, z);
}
export function tube(
  parent,
  top,
  base,
  ht,
  material,
  x,
  y,
  z,
  axis = "y",
  segments = 20,
) {
  const geo = cached(
    geometries,
    ["c", top, base, ht, segments].join(),
    () => new T.CylinderGeometry(top, base, ht, segments),
  );
  const o = mesh(parent, geo, material, x, y, z);
  if (axis === "z") o.rotation.x = Math.PI / 2;
  if (axis === "x") o.rotation.z = Math.PI / 2;
  return o;
}
export function ball(parent, material, x, y, z, sx, sy = sx, sz = sx) {
  const o = mesh(
    parent,
    cached(geometries, "sphere", () => new T.SphereGeometry(1, 20, 14)),
    material,
    x,
    y,
    z,
  );
  o.scale.set(sx, sy, sz);
  return o;
}
export function profile(
  parent,
  points,
  depth,
  material,
  x = 0,
  y = 0,
  z = 0,
  bevel = 0.015,
) {
  const geo = cached(geometries, JSON.stringify([points, depth, bevel]), () => {
    const s = new T.Shape(points.map(([a, b]) => new T.Vector2(a, b)));
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    return g.translate(0, 0, -depth / 2);
  });
  return mesh(parent, geo, material, x, y, z);
}
export function printed(text, ink = "#faf2d8", back = "", ratio = 2) {
  return cached(labels, [text, ink, back, ratio].join(), () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = Math.round(256 / ratio);
    const ctx = c.getContext("2d");
    if (back) {
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.font = "italic 900 " + Math.round(c.height * 0.84) + "px Arial";
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.95);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      roughness: 0.52,
    });
  });
}
function sticker(parent, sign, text, x, y, z, w, h) {
  const p = mesh(
    parent,
    cached(geometries, ["label", w, h].join(), () => new T.PlaneGeometry(w, h)),
    printed(text),
    x,
    y,
    z * sign,
  );
  if (sign < 0) p.rotation.y = Math.PI;
  p.castShadow = false;
}
export function vehicle(car) {
  const root = new T.Group(),
    shell = new T.Group();
  root.add(shell);
  const { id, length: L, width: W, wheel: R } = car,
    paint = mat(car.color, 0.35, 0.26),
    wheels = [];
  const isBus = id === "bus",
    monster = id === "monster",
    sport = id === "sport";
  const sill = monster ? 0.6 : sport ? 0.22 : 0.32,
    belt = isBus ? 0.65 : monster ? 0.88 : sport ? 0.4 : 0.55;
  const lift = monster ? 0.29 : 0;
  box(shell, L * 0.93, 0.13, W * 0.76, edge, 0, sill - 0.04, 0, 0.045);
  // A cast metal chassis, individually mounted wheels and inset hubs.
  for (const x of [-L * 0.31, L * 0.31]) {
    tube(shell, 0.055, 0.055, W * 0.95, chrome, x, R, 0, "z");
    for (const sign of [-1, 1]) {
      const wheel = new T.Group();
      wheel.position.set(x, R, sign * W * 0.425);
      shell.add(wheel);
      wheels.push(wheel);
      const tireWidth = monster ? 0.29 : 0.17;
      tube(wheel, R, R, tireWidth, rubber, 0, 0, 0, "z", 28);
      tube(
        wheel,
        R * 0.77,
        R * 0.77,
        tireWidth + 0.009,
        edge,
        0,
        0,
        0,
        "z",
        28,
      );
      tube(
        wheel,
        R * 0.6,
        R * 0.6,
        tireWidth + 0.018,
        chrome,
        0,
        0,
        0,
        "z",
        24,
      );
      tube(
        wheel,
        R * 0.44,
        R * 0.44,
        tireWidth + 0.022,
        edge,
        0,
        0,
        0,
        "z",
        20,
      );
      const face = sign * (tireWidth / 2 + 0.016);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        box(
          wheel,
          R * 0.36,
          0.028,
          0.014,
          chrome,
          Math.cos(a) * R * 0.32,
          Math.sin(a) * R * 0.32,
          face,
        ).rotation.z = a;
      }
      tube(
        wheel,
        R * 0.18,
        R * 0.18,
        tireWidth + 0.044,
        monster ? paint : chrome,
        0,
        0,
        0,
        "z",
      );
      if (monster) {
        for (let i = 0; i < 15; i++) {
          const a = (i * Math.PI * 2) / 15;
          box(
            wheel,
            R * 0.28,
            0.038,
            tireWidth * 1.04,
            rubber,
            R * Math.cos(a),
            R * Math.sin(a),
            0,
            0.009,
          ).rotation.z = a - Math.PI / 2;
        }
        tube(shell, 0.051, 0.051, 0.27, chrome, x + 0.1, 0.54, sign * 0.33);
        for (let k = 0; k < 4; k++)
          tube(
            shell,
            0.074,
            0.074,
            0.022,
            paint,
            x + 0.1,
            0.45 + k * 0.05,
            sign * 0.33,
          );
      }
    }
  }
  const bodyW = W * (monster ? 0.76 : 0.91),
    door = new T.Group(),
    occupant = new T.Group();
  shell.add(door, occupant);
  const frontSeat = isBus ? 0.92 : 0;
  const pivotX = isBus ? 1.28 : sport ? 0.39 : 0.38;
  const pivotZ = bodyW * 0.49;
  // The roof, glazing, door and dashboard are individual die-cast parts.
  if (isBus) {
    box(shell, L, 0.46, bodyW, paint, 0, 0.57, 0, 0.075);
    box(shell, L * 0.98, 0.08, bodyW * 1.02, cream, 0, 1.32, 0, 0.035);
    for (const x of [-0.71, 0.62]) {
      box(shell, 0.43, 0.045, 0.38, chrome, x, 1.38, 0, 0.018);
      for (let i = -2; i <= 2; i++) {
        box(shell, 0.025, 0.015, 0.28, edge, x + i * 0.063, 1.408, 0, 0.004);
      }
    }
    box(shell, 0.056, 0.085, bodyW * 0.93, chrome, -L * 0.493, 0.39, 0, 0.018);
    box(shell, 0.038, 0.42, bodyW * 0.92, glass, L * 0.49, 1.042, 0, 0.024);
    box(shell, 0.025, 0.31, bodyW * 0.75, glass, -L * 0.488, 1.04, 0, 0.018);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const group = i === 5 && side === 1 ? door : shell,
          x = -L * 0.405 + i * L * 0.16;
        box(
          group,
          0.45,
          0.52,
          0.044,
          paint,
          x,
          1.043,
          side * bodyW * 0.474,
          0.025,
        );
        box(
          group,
          0.366,
          0.374,
          0.05,
          glass,
          x,
          1.049,
          side * bodyW * 0.481,
          0.023,
        );
        box(group, 0.34, 0.013, 0.052, chrome, x, 1.12, side * bodyW * 0.483);
      }
      box(shell, L * 0.97, 0.045, 0.03, edge, 0, 0.735, side * bodyW * 0.5);
      box(shell, L * 0.94, 0.026, 0.03, edge, 0, 0.575, side * bodyW * 0.5);
      sticker(shell, side, "12", -0.91, 0.645, bodyW * 0.52, 0.24, 0.13);
    }
    box(door, 0.45, 0.38, 0.034, paint, 1.13, 0.621, bodyW * 0.515, 0.012);
    box(door, 0.024, 0.075, 0.021, edge, 1.29, 0.715, bodyW * 0.545);
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++)
        ball(
          shell,
          mat(i ? "#ffa623" : "#be352b"),
          L * 0.495,
          1.246,
          s * (0.19 + i * 0.12),
          0.024,
          0.034,
          0.043,
        );
    box(
      shell,
      0.09,
      0.39,
      0.048,
      paint,
      L * (isBus ? 0.503 : 0.491),
      1.04,
      0,
      0.009,
    );
  } else {
    const y0 = sill + 0.03;
    const outline = sport
      ? [
          [-0.88, y0],
          [-0.86, 0.44],
          [-0.42, 0.5],
          [0.38, 0.45],
          [0.79, 0.39],
          [0.91, 0.285],
          [0.82, 0.22],
        ]
      : [
          [-L * 0.48, y0],
          [-L * 0.49, belt + 0.09],
          [-0.35, belt + 0.08],
          [0.35, belt + 0.13],
          [L * 0.45, belt + 0.1],
          [L * 0.49, belt],
          [L * 0.49, y0],
        ];
    profile(shell, outline, bodyW, paint);
    const cab = sport
      ? [
          [-0.55, 0.47],
          [-0.28, 0.71],
          [0.09, 0.72],
          [0.44, 0.445],
        ]
      : [
          [-0.42, belt + 0.1],
          [-0.4, belt + 0.5],
          [0.14, belt + 0.5],
          [0.42, belt + 0.11],
        ];
    const [rear, rearTop, frontTop, front] = cab,
      half = bodyW * 0.43;
    function windscreen(bottom, top) {
      const points = [];
      for (const sign of [-1, 1])
        for (const p of [bottom, top]) points.push(p[0], p[1], sign * half);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geo.setAttribute(
        "uv",
        new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2),
      );
      geo.setIndex([0, 1, 3, 0, 3, 2]);
      geo.computeVertexNormals();
      const smoked = mat("#254f64", 0.32, 0.18);
      smoked.side = T.DoubleSide;
      mesh(shell, geo, smoked);
    }
    windscreen(front, frontTop);
    windscreen(rearTop, rear);
    const roofW = frontTop[0] - rearTop[0],
      roofX = (rearTop[0] + frontTop[0]) / 2;
    box(
      shell,
      roofW + 0.03,
      0.049,
      bodyW * 0.895,
      paint,
      roofX,
      frontTop[1] + 0.006,
      0,
      0.022,
    );
    const window = sport
      ? [
          [-0.45, 0.495],
          [-0.257, 0.67],
          [0.067, 0.675],
          [0.338, 0.489],
        ]
      : [
          [-0.36, belt + 0.145],
          [-0.344, belt + 0.448],
          [0.107, belt + 0.448],
          [0.331, belt + 0.145],
        ];
    for (const side of [-1, 1]) {
      const group = side === 1 ? door : shell;
      profile(group, cab, 0.021, paint, 0, 0, side * half, 0.005);
      profile(group, window, 0.01, glass, 0, 0, side * (half + 0.024), 0.004);
      box(
        group,
        0.025,
        sport ? 0.173 : 0.293,
        0.018,
        edge,
        -0.18,
        sport ? 0.586 : belt + 0.3,
        side * (half + 0.034),
      );
      box(
        group,
        0.68,
        sport ? 0.139 : 0.245,
        0.023,
        paint,
        -0.019,
        sport ? 0.365 : belt - 0.008,
        side * (bodyW * 0.5 + 0.015),
        0.025,
      );
      box(
        group,
        0.105,
        0.024,
        0.026,
        chrome,
        -0.24,
        belt + 0.074,
        side * (bodyW * 0.5 + 0.03),
        0.008,
      );
      box(
        shell,
        sport ? 1.42 : L * 0.85,
        0.032,
        0.015,
        cream,
        0,
        belt - 0.075,
        side * (bodyW * 0.5 + 0.031),
      );
      sticker(
        group,
        side,
        car.number,
        -0.075,
        belt + 0.013,
        bodyW * 0.5 + 0.041,
        0.22,
        0.127,
      );
      const mirrorX = sport ? 0.27 : 0.28,
        mirrorY = sport ? 0.5 : belt + 0.21;
      box(
        group,
        0.033,
        0.032,
        0.124,
        edge,
        mirrorX,
        mirrorY,
        side * (half + 0.064),
        0.009,
      );
      box(
        group,
        0.116,
        0.08,
        0.065,
        paint,
        mirrorX,
        mirrorY + 0.018,
        side * (half + 0.125),
        0.02,
      );
    }
    // White roof stripes and rear lighting are also visible from the chase camera.
    for (const s of [-1, 1])
      box(
        shell,
        roofW * 0.95,
        0.009,
        0.065,
        cream,
        roofX,
        frontTop[1] + 0.034,
        s * 0.088,
      );
    if (!sport) {
      box(
        shell,
        0.54,
        0.032,
        bodyW * 0.79,
        edge,
        -0.72,
        belt + 0.112,
        0,
        0.008,
      );
      for (const s of [-1, 1])
        box(
          shell,
          0.57,
          0.085,
          0.064,
          paint,
          -0.72,
          belt + 0.126,
          s * bodyW * 0.47,
          0.014,
        );
      for (let i = 0; i < 5; i++)
        box(
          shell,
          0.48,
          0.018,
          0.018,
          rubber,
          -0.72,
          belt + 0.138,
          (i - 2) * 0.115,
        );
      for (const s of [-1, 1])
        box(shell, 0.47, 0.012, 0.07, cream, 0.65, belt + 0.134, s * 0.102);
      for (const s of [-1, 1])
        box(
          shell,
          0.12,
          0.11,
          0.16,
          chrome,
          0,
          belt - 0.16,
          s * bodyW * 0.52,
          0.014,
        );
    } else {
      box(shell, 0.17, 0.043, bodyW * 1.09, paint, -0.77, 0.565, 0, 0.012);
      for (const s of [-1, 1]) {
        box(shell, 0.038, 0.1, 0.038, edge, -0.76, 0.513, s * 0.22);
        box(
          shell,
          0.52,
          0.014,
          0.068,
          cream,
          0.6,
          0.437,
          s * 0.083,
        ).rotation.z = -0.115;
      }
    }
  }
  for (const child of door.children) {
    child.position.x -= pivotX;
    child.position.z -= pivotZ;
  }
  door.position.set(pivotX, 0, pivotZ);
  const seatY = isBus ? 0.91 : sport ? 0.5 : belt + 0.2;
  box(shell, 0.21, 0.14, 0.33, edge, frontSeat - 0.17, seatY, 0, 0.03);
  box(
    shell,
    0.15,
    0.08,
    bodyW * 0.78,
    edge,
    frontSeat + 0.22,
    seatY + 0.02,
    0,
    0.014,
  );
  ball(
    occupant,
    cream,
    frontSeat - 0.07,
    seatY + 0.133,
    0.06,
    0.11,
    0.12,
    0.103,
  );
  box(
    occupant,
    0.049,
    0.049,
    0.167,
    darkGlass,
    frontSeat + 0.024,
    seatY + 0.127,
    0.06,
    0.016,
  );
  box(shell, 0.029, 0.058, 0.19, cream, -L * 0.496, sill + 0.071, 0, 0.009);
  for (const s of [-1, 1]) {
    box(
      shell,
      0.045,
      0.09,
      bodyW * 0.21,
      mat("#fff5c4", 0.15, 0.22),
      L * (isBus ? 0.503 : 0.491),
      isBus ? 0.65 : sport ? 0.32 : 0.535 + lift,
      s * bodyW * 0.32,
      0.015,
    );
    box(
      shell,
      0.035,
      0.072,
      0.12,
      mat("#ae2c20"),
      -L * (isBus ? 0.502 : 0.49),
      isBus ? 0.67 : sport ? 0.35 : 0.53 + lift,
      s * bodyW * 0.35,
      0.009,
    );
  }
  box(
    shell,
    0.04,
    0.12,
    bodyW * 0.42,
    edge,
    L * 0.495,
    isBus ? 0.56 : sport ? 0.297 : 0.48 + lift,
    0,
    0.012,
  );
  box(
    shell,
    0.095,
    0.064,
    bodyW * 0.96,
    chrome,
    L * 0.478,
    isBus ? 0.39 : sill + 0.015,
    0,
    0.018,
  );
  return { root, shell, wheels, door, occupant };
}
export function driver(index) {
  const root = new T.Group(),
    skin = mat(index ? "#b87954" : "#c58c62"),
    suit = mat(index ? "#138589" : "#da532f"),
    hair = mat("#432f29"),
    helmet = new T.Group();
  const torso = box(root, 0.27, 0.32, 0.19, suit, 0, 0.37, 0, 0.065);
  box(root, 0.22, 0.041, 0.195, cream, 0, 0.41, 0, 0.007);
  for (const s of [-1, 1]) {
    box(root, 0.098, 0.19, 0.12, edge, s * 0.072, 0.14, 0, 0.036);
    box(root, 0.115, 0.067, 0.15, rubber, s * 0.072, 0.039, 0.015, 0.025);
  }
  ball(root, skin, 0, 0.67, 0.015, 0.132, 0.149, 0.122);
  ball(root, hair, 0, 0.744, -0.015, 0.137, 0.091, 0.122);
  if (index) ball(root, hair, 0, 0.675, -0.13, 0.068, 0.094, 0.072);
  for (const s of [-1, 1])
    ball(root, edge, s * 0.05, 0.688, 0.128, 0.013, 0.016, 0.009);
  ball(root, skin, 0, 0.657, 0.13, 0.024, 0.019, 0.019);
  for (const sign of [-1, 1]) {
    box(
      root,
      0.035,
      0.009,
      0.013,
      hair,
      sign * 0.05,
      0.717,
      0.12,
      0.003,
    ).rotation.z = sign * 0.1;
    box(
      root,
      0.037,
      0.007,
      0.013,
      hair,
      sign * 0.016,
      0.623,
      0.122,
      0.003,
    ).rotation.z = sign * 0.22;
  }
  box(root, 0.252, 0.033, 0.195, edge, 0, 0.259, 0, 0.007);
  box(root, 0.043, 0.034, 0.016, chrome, 0, 0.26, 0.103, 0.005);
  box(root, 0.032, 0.23, 0.018, cream, 0.048, 0.373, 0.101, 0.004);
  const arms = [-1, 1].map((s) => {
    const arm = new T.Group();
    root.add(arm);
    arm.position.set(s * 0.122, 0.49, 0);
    box(arm, 0.083, 0.153, 0.092, suit, 0, -0.06, 0, 0.032);
    ball(arm, skin, 0, -0.159, 0, 0.048);
    return arm;
  });
  root.add(helmet);
  ball(helmet, suit, 0, 0.03, 0, 0.158, 0.137, 0.145);
  box(helmet, 0.262, 0.069, 0.109, darkGlass, 0, 0.006, 0.087, 0.032);
  box(helmet, 0.046, 0.012, 0.13, cream, 0, 0.161, 0, 0.005);
  return { root, arms, helmet, torso };
}
