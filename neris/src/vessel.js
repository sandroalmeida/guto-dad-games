import * as T from 'three'
import { random } from './ocean.js'
import { tau, parts, box, bulb, pipe, hoop, tube, light, finish } from './render/fabrication.js'

function pressureHull(add, paint) {
  const { yellow, black, iron, alloy, glass, rubber, white, lamp, red } = paint
  // Turn the hull in axial sections so the flooded gaps and seals are real.
  const forms = [
    [
      black,
      [
        [-2.31, 0.14],
        [-2.21, 0.41],
        [-1.98, 0.644],
        [-1.67, 0.757],
        [-1.2, 0.824],
        [-0.78, 0.85],
        [0.56, 0.85],
        [1.05, 0.78],
        [1.51, 0.6],
        [1.66, 0.24],
      ],
    ],
    [
      glass,
      [
        [-2.34, 0.07],
        [-2.27, 0.382],
        [-2.09, 0.603],
        [-1.81, 0.751],
        [-1.56, 0.81],
        [-1.26, 0.837],
        [-1.07, 0.84],
      ],
    ],
    [
      yellow,
      [
        [-1.069, 0.848],
        [-0.988, 0.875],
        [-0.84, 0.879],
      ],
    ],
    [
      yellow,
      [
        [-0.788, 0.87],
        [-0.75, 0.91],
        [0.03, 0.91],
        [0.06, 0.87],
      ],
    ],
    [
      yellow,
      [
        [0.112, 0.87],
        [0.134, 0.91],
        [0.664, 0.887],
        [0.69, 0.849],
      ],
    ],
    [
      iron,
      [
        [0.7, 0.861],
        [0.92, 0.838],
        [1.23, 0.737],
        [1.58, 0.601],
      ],
    ],
  ]
  for (const [mat, profile] of forms) {
    const geo = new T.LatheGeometry(
      profile.map(([z, r]) => new T.Vector2(r, z)),
      44,
    )
    add(geo.rotateX(Math.PI / 2).scale(1, 0.91, 1), mat)
  }
  for (const [z, r] of [
    [-2.09, 0.612],
    [-1.58, 0.81],
    [-1.06, 0.849],
    [-0.82, 0.878],
    [0.083, 0.885],
    [0.693, 0.867],
    [0.915, 0.83],
    [1.22, 0.74],
    [1.47, 0.65],
  ]) {
    add(hoop(r, 0.033).scale(1, 0.91, 1), z > 0 ? rubber : iron, 0, 0, z)
    add(hoop(r + 0.008, 0.011).scale(1, 0.91, 1), alloy, 0, 0, z + 0.029)
  }
  for (const side of [-1, 1]) {
    const x = (v) => side * v
    // The cage sweeps around the observation blister and into the skids.
    for (const h of [0.3, 0.82]) {
      add(
        tube(0.028, [
          [x(0.84 * h), 0.76 * (1 - h * 0.74), -1.02],
          [x(0.78 * h), 0.774 * (1 - h * 0.74), -1.72],
          [x(0.57 * h), 0.615 * (1 - h * 0.74), -2.15],
          [x(0.18 * h), 0.204 * (1 - h * 0.74), -2.34],
        ]),
        iron,
      )
    }
    add(box(0.205, 0.14, 3.23, 0.062), rubber, x(0.69), -0.85, -0.18)
    add(
      tube(0.047, [
        [x(0.72), -0.8, 1.26],
        [x(0.72), -0.78, -1.49],
        [x(0.77), -0.58, -1.89],
        [x(0.68), -0.23, -1.91],
      ]),
      alloy,
    )
    for (const z of [-1.22, 0.55]) {
      add(box(0.121, 0.63, 0.29), iron, x(0.68), -0.521, z, 0, 0, side * 0.19)
      add(box(0.09, 0.29, 0.19), yellow, x(0.764), -0.584, z)
      add(pipe(0.06, 0.057, 0.06, 6), alloy, x(0.8), -0.59, z, 0, Math.PI / 2)
    }
    add(pipe(0.175, 0.201, 0.47), iron, x(0.746), -0.175, -1.752)
    add(pipe(0.16, 0.16, 0.31), yellow, x(0.746), -0.175, -1.835)
    add(bulb(0.14, 0.14, 0.085), lamp, x(0.746), -0.175, -2.016)
    add(hoop(0.15, 0.019), alloy, x(0.746), -0.175, -2)
    // lifting rails, inspection latches and aerial cables
    add(
      tube(0.025, [
        [x(0.49), 0.66, -0.72],
        [x(0.49), 0.775, -0.64],
        [x(0.49), 0.763, 0.43],
        [x(0.49), 0.628, 0.52],
      ]),
      alloy,
    )
    add(
      tube(0.043, [
        [x(0.702), 0.375, -1.02],
        [x(0.75), 0.486, -0.88],
        [x(0.823), 0.456, -0.087],
        [x(1.024), 0.247, 0.37],
      ]),
      rubber,
    )
    add(
      tube(0.024, [
        [x(0.67), 0.42, -1.02],
        [x(0.72), 0.53, -0.88],
        [x(0.79), 0.51, -0.087],
        [x(0.998), 0.265, 0.36],
      ]),
      red,
    )
    for (const z of [-0.72, 0.14, 0.62]) {
      add(box(0.12, 0.068, 0.14), iron, x(0.59), 0.609, z, 0, 0, -side * 0.65)
      add(pipe(0.032, 0.032, 0.048, 6), alloy, x(0.607), 0.642, z, Math.PI * -0.5, 0, -side * 0.65)
    }
    for (let i = 0; i < 5; i++)
      add(box(0.095, 0.235, 0.043, 0.012), black, x(0.867), -0.115, -0.635 + i * 0.128, 0, 0, side * 0.1)
  }
  // Escape hatch, safety markings and recessed top intake
  for (const [y, r, mat] of [
    [0.81, 0.344, black],
    [0.843, 0.315, alloy],
    [0.867, 0.273, yellow],
  ]) {
    add(pipe(r, r, 0.051), mat, 0, y, -0.395, Math.PI / 2)
  }
  add(box(0.36, 0.04, 0.073), iron, 0, 0.911, -0.395)
  add(box(0.61, 0.153, 0.628, 0.072), rubber, 0, 0.768, 0.856, -0.176)
  add(box(0.56, 0.081, 0.59), iron, 0, 0.84, 0.858, -0.176)
  for (let j = 0; j < 8; j++)
    add(box(0.472, 0.028, 0.041, 0.009), black, 0, 0.921 - j * 0.014, 0.597 + j * 0.074, 0.14)
  for (const s of [-1, 1]) {
    add(box(0.063, 0.132, 0.643), yellow, s * 0.301, 0.756, 0.87, -0.16)
    add(box(0.055, 0.02, 0.479), white, s * 0.387, 0.756, 0.382, 0, 0, -s * 0.44)
  }
  add(box(0.31, 0.153, 0.35), iron, 0, 0.873, 0.269)
  add(pipe(0.053, 0.124, 0.41), yellow, 0, 1.113, 0.288, -1.46)
  for (const y of [0.973, 1.026, 1.256]) add(pipe(0.098, 0.102, 0.041), black, 0, y, 0.29, -1.46)
  add(pipe(0.045, 0.066, 0.279), alloy, 0, 1.433, 0.319, -1.46)
  add(hoop(0.076, 0.023, 18), rubber, 0, 1.532, 0.33, Math.PI / 2)
  add(bulb(0.062, 0.095, 0.062), red, 0, 1.596, 0.338)
  add(pipe(0.013, 0.02, 0.47, 8), black, 0.192, 1.038, 0.594, -1.32)
  // Pressure hatch and ballast valve between the jet ducts.
  add(pipe(0.56, 0.603, 0.134), black, 0, 0, 1.547)
  add(hoop(0.486, 0.055), iron, 0, 0, 1.625)
  add(pipe(0.389, 0.437, 0.102), rubber, 0, 0, 1.628)
  add(hoop(0.324, 0.025), alloy, 0, 0, 1.686)
  for (let i = -3; i <= 3; i++)
    add(box(0.54 - 0.024 * i * i, 0.041, 0.071, 0.011), iron, 0, i * 0.082, 1.691, -0.467)
  for (let i = 0; i < 14; i++) {
    const phi = (tau * i) / 14
    add(pipe(0.03, 0.034, 0.025, 6), alloy, Math.cos(phi) * 0.484, 0.484 * Math.sin(phi), 1.677)
  }
}

function turbine(add, side, paint, object) {
  const { yellow, black, iron, alloy, rubber, ion, red, white } = paint
  const x = 1.006 * side,
    y = -0.113
  add(box(0.636, 0.24, 1.971, 0.078), black, x * 0.8, y, 0.68)
  add(bulb(0.338, 0.34, 0.63), iron, x, y, -0.342)
  add(pipe(0.387, 0.339, 1.29), yellow, x, y, 0.267)
  add(pipe(0.418, 0.365, 0.553), iron, x, y, 1.123)
  add(pipe(0.434, 0.405, 0.393), rubber, x, y, 1.54)
  add(pipe(0.426, 0.418, 0.269), yellow, x, y, 1.622)
  add(pipe(0.457, 0.434, 0.221), black, x, y, 1.86)
  add(pipe(0.436, 0.459, 0.194, 44, true), iron, x, y, 2.035)
  for (const z of [-0.354, 0.325, 0.425, 0.802, 0.96, 1.25, 1.448, 1.795, 1.898, 2.071]) {
    const r = z < 0 ? 0.349 : z < 0.9 ? 0.376 : z < 1.4 ? 0.405 : 0.448
    add(hoop(r, 0.024), rubber, x, y, z)
    add(hoop(r, 0.013), alloy, x, y, z + 0.033)
  }
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14,
      c = Math.cos(a),
      s = Math.sin(a)
    add(box(0.045, 0.054, 0.378, 0.008), iron, x + c * 0.431, y + s * 0.431, 1.079, 0, 0, a)
    add(pipe(0.018, 0.018, 0.026, 6), alloy, x + c * 0.396, y + s * 0.396, 2.151)
  }
  add(hoop(0.417, 0.039), iron, x, y, 2.117)
  add(hoop(0.368, 0.013), black, x, y, 2.149)
  add(pipe(0.325, 0.344, 0.14, 32, true), black, x, y, 2.018)
  add(hoop(0.311, 0.013), ion, x, y, 2.093)
  add(pipe(0.29, 0.277, 0.024), ion, x, y, 1.977)
  const rotor = new T.Group()
  const batch = parts(rotor)
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    batch.add(
      box(0.181, 0.032, 0.087, 0.014),
      iron,
      0.198 * Math.cos(a),
      0.198 * Math.sin(a),
      0,
      0.66 * side,
      0,
      a,
    )
  }
  batch.add(pipe(0.099, 0.125, 0.091), black)
  batch.add(hoop(0.077, 0.015), ion, 0, 0, 0.049)
  batch.add(bulb(0.063, 0.063, 0.072), alloy, 0, 0, 0.056)
  batch.finish()
  rotor.position.set(x, y, 2.03)
  object.add(rotor)
  // Articulated hydroplanes with contrasting tips and striped guards.
  add(box(0.466, 0.09, 0.788), black, side * 1.466, y, 1.183, 0, -side * 0.28)
  add(box(0.41, 0.089, 0.686), yellow, side * 1.496, y + 0.023, 1.244, 0, -side * 0.28)
  add(box(0.115, 0.239, 0.748), black, side * 1.68, y, 1.338, -0.07, 0, -0.35 * side)
  add(box(0.077, 0.068, 0.288), side < 0 ? red : ion, side * 1.744, y + 0.086, 1.534)
  add(box(0.088, 0.447, 0.61), yellow, side * 1.215, y - 0.494, 1.564, -0.41, 0, 0.35 * side)
  for (let j = 0; j < 2; j++)
    add(
      box(0.094, 0.058, 0.561),
      black,
      side * (1.254 + j * 0.038),
      y - 0.6 - j * 0.105,
      1.631 + j * 0.043,
      -0.41,
      0,
      0.35 * side,
    )
  add(
    tube(0.023, [
      [x, 0.168, -0.55],
      [x, 0.286, -0.265],
      [x, 0.331, 0.729],
      [x, 0.262, 0.936],
    ]),
    alloy,
  )
  add(box(0.301, 0.086, 0.508), black, x, 0.253, 0.597)
  for (let k = 0; k < 5; k++) add(box(0.246, 0.049, 0.034, 0.006), iron, x, 0.309, 0.435 + 0.081 * k, -0.48)
  add(box(0.25, 0.058, 0.047, 0.006), white, x, 0.243, -0.154)
  return rotor
}

function thrusterWash() {
  // Store each bubble's birth frame in world space so the wash follows the
  // previous course as the vehicle pitches, brakes or turns.
  const rand = random(782),
    N = 780
  const positions = new T.BufferAttribute(new Float32Array(3 * N), 3)
  const starts = new T.BufferAttribute(new Float32Array(3 * N), 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', positions)
  g.setAttribute('flow', starts)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    vertexShader: `
      attribute vec3 flow;
      varying float opacity,kind;
      void main(){
        vec4 mv=viewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float size=(flow.y*flow.y*5.8+2.3)*min(2.,7./max(.5,-mv.z));
        gl_PointSize=size;
        opacity=flow.z*(1.-smoothstep(.1,1.,flow.x))*smoothstep(.8,3.7,-mv.z);
        kind=flow.y;
      }`,
    fragmentShader: `
      varying float opacity,kind;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float r=length(d);
        float light=exp(-abs(r-.31)*19.)+1.3*exp(-dot(d+.12,d+.12)*62.);
        float alpha=(.22+light)*opacity;
        if(r>.46||alpha<.068)discard;
        gl_FragColor=vec4(.48,.95,1.,min(1.,alpha));
      }`,
  })
  const bubbles = new T.Points(g, mat)
  bubbles.frustumCulled = false
  const records = Array.from({ length: N }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    birth: -10,
    life: 0.6,
    size: rand(),
    brightness: 0.5,
  }))
  let last = -12,
    head = 0,
    credit = 0
  function update(t, power, sub, velocity) {
    const dt = Math.min(0.075, Math.max(0, t - last))
    const reset = t - last > 0.35 || last > t
    if (reset) {
      for (const b of records) b.birth = -10
      credit = 113 + power * 206
    }
    last = t
    credit += dt * (224 + power * 785)
    while (credit > 1) {
      const b = records[head]
      const angle = rand() * tau,
        r = 0.226 * Math.sqrt(rand())
      const side = head % 2 === 0 ? 1 : -1
      b.p
        .set(1.006 * side + r * Math.cos(angle), -0.113 + r * Math.sin(angle), 2.152)
        .applyQuaternion(sub.quaternion)
        .add(sub.position)
      b.life = 0.38 + rand() * 0.37
      b.birth = t - (reset ? rand() * b.life : rand() * dt)
      b.v
        .set((rand() - 0.5) * 1.06, rand() - 0.48, 3.45 + rand() * 3.28 + 5 * power)
        .applyQuaternion(sub.quaternion)
        .addScaledVector(velocity, 0.32)
      b.brightness = 0.54 + rand() * 0.76
      b.p.addScaledVector(velocity, b.birth - t)
      if (reset) b.p.addScaledVector(b.v, t - b.birth)
      head = (head + 1) % N
      credit--
    }
    let j = 0
    for (const b of records) {
      const a = (t - b.birth) / b.life
      if (a < 0 || a > 1) continue
      b.v.multiplyScalar(1 - dt * 2.4)
      b.v.y += dt * (0.51 + b.size)
      b.p.addScaledVector(b.v, dt)
      positions.setXYZ(j, b.p.x + 0.04 * Math.sin(b.size * 45 + t * 2) * a, b.p.y, b.p.z)
      starts.setXYZ(j++, a, b.size, b.brightness)
    }
    positions.needsUpdate = starts.needsUpdate = true
    g.setDrawRange(0, j)
  }
  return { bubbles, update }
}

function nozzle(side) {
  const jet = new T.Mesh(
    new T.PlaneGeometry(1.48, 1.48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: `
      varying vec2 p;
      void main(){
        p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float power;
      void main(){
        float d=length(p);
        float glow=exp(-d*8.)*(.74+power)+exp(-d*d*98.)*(.67+power);
        gl_FragColor=vec4(.14,1.18,1.71,glow*(1.-smoothstep(.34,.5,d)));
      }`,
    }),
  )
  jet.position.set(side * 1.006, -0.113, 2.18)
  return jet
}

export function submarine() {
  const object = new T.Group(),
    batch = parts(object)
  const paint = {
    yellow: finish(0xffa007, 0.035, 0.32),
    black: finish(0x12212b, 0.114, 0.24),
    rubber: finish(0x101819, 0.02, 0.08),
    alloy: finish(0x879298, 0.88, 0.54),
    iron: finish(0x263642, 0.32, 0.51),
    glass: finish(0x032033, 0.94, 0.05),
    white: finish(0xfff5db, 0.07, 0.18),
    lamp: light(0xffebb2, 4),
    red: light(0xff3b16, 1.62),
    ion: light(0x23f5ff, 2.47),
  }
  pressureHull(batch.add, paint)
  const rotors = [-1, 1].map((s) => turbine(batch.add, s, paint, object))
  const jets = [-1, 1].map(nozzle)
  const wash = thrusterWash()
  object.add(...jets, wash.bubbles)
  batch.finish()
  let last = 0
  return {
    object,
    update(t, velocity) {
      const power = Math.min(1, velocity.length() / 30)
      paint.ion.color.set(0x22faff).multiplyScalar(2.36 + power * 3.8)
      paint.red.color.set(0xff3915).multiplyScalar(0.68 + Math.pow(Math.max(0, Math.cos(t * 3.7)), 19) * 4)
      for (let i = 0; i < 2; i++) {
        rotors[i].rotation.z += (i ? 1 : -1) * (t - last) * (2.1 + power * 23)
        jets[i].material.uniforms.power.value = power + 0.045 * Math.sin(t * 12 + i)
      }
      last = t
      wash.update(t, power, object, velocity)
    },
  }
}
