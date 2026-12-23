import * as T from 'three'
import { foundry, light, sides, TAU } from './relics/geometry.js'

const end = 37.5
const tint = [
  0x54fff1, 0x8cff94, 0xe3abff, 0x51e8fc, 0xff7b21, 0x71eaff, 0xb6fbff, 0xff294e, 0xbe79ff, 0xffdf7d,
]
const point = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z]
const gem = light(0xffc86b, 2)

// Hollow sections with windows. The same profile can cut a loosely hewn
// basalt passage or an airtight-looking, precisely machined pressure hull.
function casing(f, count, levels, inner, outer, paint, jitter) {
  for (let j = 0; j < levels; j++) {
    const z = end * (1 - (2 * j) / levels),
      dz = (2 * end) / levels
    const twist = jitter * Math.sin(j * 1.2) * 0.054
    for (let i = 0; i < count; i++) {
      if (jitter && j > 0 && j < levels - 1 && f.rand() < 0.18) continue
      const a = (TAU * (i + 0.5)) / count + twist,
        b = a + TAU / count
      const r = inner + f.rand(-jitter, jitter)
      const face = (z, d) => [point(a, r, z), point(b, r, z), point(b, outer + d, z), point(a, outer + d, z)]
      f.loft(
        paint[(i + j) % paint.length],
        face(z, f.rand(0, 3) * jitter),
        face(z - dz + 0.06, f.rand(0, 2) * jitter),
      )
    }
  }
}

function living(f, stage, glow) {
  const kelp = stage === 1
  const bark = kelp ? 0x327459 : 0x325582
  const crown = kelp ? 0xa4dd48 : 0xec547d
  const spore = light(kelp ? 0x86ff71 : 0xff92a2, 1.6)
  const count = kelp ? 9 : 12
  const { rod, orb, tube, rand } = f
  // Braid the tendrils in opposing directions to produce a latticed shell.
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    const strand = (t, offset, r) => point(a + t * (kelp ? 1.82 : 1) * offset, r, end - t * 75)
    for (const s of sides) {
      const controls = [],
        vein = []
      for (let j = 0; j <= 10; j++) {
        const t = j * 0.1,
          r = (s > 0 ? 22 : 25) + Math.sin(3 * t * TAU + i) * 0.86
        controls.push([...strand(t, s, r), s > 0 ? 2.48 : 2.87])
        vein.push([...strand(t, s, r - 2.42), 0.21])
      }
      tube(s > 0 ? bark : kelp ? 0x21644e : 0x463866, controls, 7, 1)
      tube(s > 0 ? glow : spore, vein, 5, 1)
    }
    const frond = [point(a, 22, 32), point(a, 24, 40), point(a + 0.13, 30, 44), point(a + 0.26, 35, 49)]
    tube(
      bark,
      frond.map((p, k) => [...p, [2.7, 2.1, 1.38, 0.2][k]]),
      8,
    )
    const stem = new T.CatmullRomCurve3(frond.map((p) => new T.Vector3(...p)))
    for (let j = 0; j < 5; j++) {
      const t = j / 5,
        angle = a + t * 0.22
      const base = stem.getPoint(0.23 + t * 0.78).toArray(),
        tip = point(angle - 0.15, 25 + t * 9, 41 + t * 10)
      rod(crown, base, tip, 1.37, 0.23)
      orb(j % 2 ? spore : glow, tip, 0.58, null, 7)
      const node = strand(t, 1, 19.7)
      orb(crown, node, 1.23, null, 8)
      orb(spore, strand(t, 1, 18.79), 0.66, null, 7)
    }
    for (let j = 0; j < 6; j++) {
      const t = rand(0.05, 0.95)
      rod(crown, strand(t, -1, 24), strand(t + 0.04, -1, rand(26, 32)), 1.16, 0.1)
    }
  }
}

function mineral(f, stage, glow) {
  const ice = stage === 6,
    hot = stage === 4
  const dark = ice ? 0x22528b : hot ? 0x402337 : 0x32285a
  const mid = ice ? 0x4980ac : hot ? 0x812f2d : 0x5e498f
  const face = ice ? 0x8acee1 : hot ? 0xc95431 : 0x976bca
  const { pose, rand, rod } = f
  casing(f, 14, 7, 23, 27, [mid, dark, dark], 1.6)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    for (let j = 0; j < 7; j++) {
      const z = end - j * 11.92
      pose([0, 0, z], [0, 0, a + j * 0.09], () => {
        const h = rand(1, 5.5)
        for (const s of sides) {
          const p = [s * 2.35, 24, 0],
            q = [s * 0.64, 23 - h * 0.56, 3],
            tip = [s * 0.33, 21 - h, 6]
          rod(s < 0 ? dark : face, p, q, 2.45, 1.57, 5)
          rod(s < 0 ? mid : face, q, tip, 1.57, 0.01, 5)
          rod(glow, [s * 1.38, 23.3 - h * 0.56, 3.1], tip, 0.22, 0.03, 4)
        }
        if (j === 0) {
          const offset = rand(-6, 6)
          rod(mid, [0, 22, 1], [offset, 32 + h, 4], 3.95, 0.07, 5)
          rod(face, [0, 22, 1], [offset - 4, 30, 8], 2.65, 0.07, 5)
        }
        rod(glow, [0, 21, 1], [0, 20.8, -6], 0.19)
      })
    }
    const a0 = a + 0.18
    const vein = Array.from({ length: 12 }, (_, k) => [
      ...point(a0 + 0.1 * Math.sin(i + k), 20.7, end - k * 6.7),
      0.31,
    ])
    f.tube(glow, vein, 5, 1)
  }
}

function ossuary(f, stage, glow) {
  const ivory = stage === 3 ? 0xe2d5b4 : 0x994e65,
    enamel = stage === 3 ? 0xfbf0c3 : 0xffbdb0
  const { orb, rod, tube, rand } = f
  for (const s of sides) {
    tube(
      ivory,
      [
        [s * 9, 22, 25, 5],
        [s * 16, 26, 39, 4],
        [s * 25, 31, 44, 3],
        [s * 37, 29, 53, 0.1],
      ],
      10,
    )
    orb(ivory, [s * 10, 25, 35], [15, 10, 8], [0, 0, -s * 0.36])
    orb(0x161e31, [s * 12, 24, 42], [6.3, 4.5, 3], [0, 0, -s * 0.42])
    orb(glow, [s * 12, 24, 45], [2, 2.66, 0.84], [0, 0, -s * 0.42])
    tube(
      enamel,
      [
        [s * 16, 18, 39, 2.68],
        [s * 20, 9, 43, 2],
        [s * 18, 1, 46, 0.18],
      ],
      8,
    )
    for (let j = 0; j < 9; j++) {
      const z = end - 9 * j
      const w = 22 + Math.sin(j * 1.6) * 1.9
      const ribs = [
        [0, 23, z, 4.6],
        [s * 15, 17, z + 1, 3.7],
        [s * w, 5, z + 1, 2.6],
        [s * w, -7, z, 2.41],
        [s * 15, -17, z - 3, 2],
        [s * 4, -21, z - 5, 0.3],
      ]
      tube(ivory, ribs, 9, 4)
      tube(
        glow,
        ribs.slice(1, -1).map(([x, y, z]) => [x * 0.89, y * 0.89, z, 0.38]),
        6,
      )
      rod(ivory, [s * 11, 18, z], [s * 25, 29, z - 3], 2.61, 0.02, 7)
      for (let k = 0; k < 4; k++) {
        const a = 0.21 + k * 0.34
        const fang = (r) => [s * Math.cos(a) * r, Math.sin(a) * r, z + 1]
        rod(enamel, fang(22), fang(rand(15.3, 18.2)), 1.06, 0.05, 6)
      }
    }
    for (const dir of sides) {
      const path = Array.from({ length: 10 }, (_, i) => [
        s * (19 + Math.cos(i) * 1.4),
        dir * 13,
        end - i * 8.34,
        1.7,
      ])
      tube(ivory, path, 6, 2)
    }
  }
  rod(ivory, [0, 23, -end], [0, 23, end], 4.5, 5.5, 10)
  for (let i = 0; i < 10; i++) {
    const z = end - i * 8.34
    orb(enamel, [0, 23, z], [6, 5.7, 3.8])
    rod(ivory, [0, 23, z], [0, 34, z - 6], 2.8, 0.1)
    orb(glow, [0, 17.6, z], 0.94, null, 8)
  }
}

function vault(f, stage, glow) {
  const ship = stage === 5,
    gold = stage === 9
  const frame = ship ? 0x8697a5 : gold ? 0xc08546 : 0x58428f
  const plate = ship ? 0x364960 : gold ? 0x188485 : 0x322054
  const trim = ship ? 0xeab048 : gold ? 0xf6d98c : 0x976ccc
  const count = ship ? 8 : gold ? 12 : 6
  const { pose, box, rod } = f
  casing(f, count, 7, 24, 28, [plate, plate, frame], 0)
  for (let i = 0; i < count; i++) {
    pose([0, 0, 0], [0, 0, (TAU * i) / count], () => {
      const width = 2 * 20 * Math.tan(Math.PI / count)
      if (gold) {
        rod(trim, [0, 24, 35], [0, 40, 39], 4.13, 0.04, 5)
        rod(glow, [0, 36, 39], [0, 42, 39], 1.07, 0.04, 5)
      }
      for (const s of sides) {
        const x = s * width * 0.42
        rod(frame, [x, 19.5, -end], [x, 19.5, end], 1.29)
        rod(glow, [x * 0.98, 18.2, -end], [x * 0.98, 18.2, end], 0.14)
      }
      for (let j = 0; j <= 7; j++) {
        const z = end - (j * 75) / 7
        box(frame, [0, 21.65, z], [width + 1.6, 5.8, 2.24])
        box(trim, [0, 18.83, z], [width + 0.22, 0.65, 1.35])
        box(glow, [0, 19.53, z + 1.22], [width * 0.65, 0.49, 0.25])
        if (j === 7) continue
        box(plate, [0, 20.33, z - 5.2], [width * 0.61, 2, 9.9])
        for (const s of sides) {
          box(j % 2 ? glow : gem, [s * 1.89, 19.09, z - 5.4], [4.94, 0.57, 0.66], [0, -s * 0.56, 0])
          box(trim, [s * width * 0.31, 19.61, z - 5.4], [0.62, 1, 6])
        }
        if (!ship) {
          box(gold ? gem : glow, [0, 18.86, z - 7.23], [1.32, 0.66, 1.32], [0, Math.PI / 4, 0])
        }
      }
    })
  }
}

// A dormant energy curtain spans both ends. On activation the aperture
// grows out from the centre and the power wave runs toward the third gate.
function curtain(color) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new T.Color(color) }, clock: { value: 0 }, opening: { value: 0 } },
    vertexShader: `
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform vec3 tint;
      uniform float clock,opening;
      void main(){
        float r=length(p), a=atan(p.y,p.x);
        float ripples=sin(r*49.-clock*2.+sin(a*6.+clock)*.44);
        float seams=pow(max(0.,cos(a*12.+r*4.)),12.);
        float edge=smoothstep(.93,1.,r);
        float rim=1.-smoothstep(.0,.022,abs(r-opening));
        vec3 color=tint*(.08+.06*ripples+.22*seams+.78*rim);
        gl_FragColor=vec4(color,(1.-edge)*smoothstep(opening-.025,opening+.01,r)*.96);
      }`,
  })
  const object = new T.Group()
  const disk = new T.CircleGeometry(23.5, 72)
  for (const s of sides) {
    const membrane = new T.Mesh(disk, material)
    membrane.position.z = s * end
    object.add(membrane)
  }
  return { object, uniforms: material.uniforms }
}

const builders = [living, living, mineral, ossuary, mineral, vault, mineral, ossuary, vault, vault]

export function createPassage(stage, gates) {
  const f = foundry(stage.seed + 911)
  const color = tint[stage.index],
    glow = light(color, 2.1)
  const object = new T.Group()
  const exit = new T.Vector3().copy(gates[2])
  const upstream = new T.Vector3().copy(gates[1]).sub(exit).normalize()
  object.position.copy(exit).addScaledVector(upstream, 72.5)
  // The tunnel's +Z axis points back toward the second ring.
  object.lookAt(new T.Vector3().copy(gates[1]))
  f.pose([0, 34, 0], [0, 0, 0], () => {
    builders[stage.index](f, stage.index, glow)
    for (const s of sides) {
      for (const z of [-end, 0, end]) {
        const base = [s * 19, -12, z]
        f.rod(stage.stone, [s * 25, -192, z], base, 10, 4, 8)
        f.rod(stage.stone, [s * 31, -61, z + 3], base, 6, 2, 6)
        f.rod(glow, [s * 20, -28, z + 3.7], [s * 19, -14, z + 3.1], 0.21)
      }
    }
  })
  const shell = f.finish()
  shell.object.position.y = -34
  const lighting = shell.object.children[1].material
  const seal = curtain(color)
  object.add(shell.object, seal.object)
  const obstacles = []
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 10; j++) {
      const p = new T.Vector3(...point((TAU * j) / 10, 22, end - (i * 75) / 7))
      p.applyQuaternion(object.quaternion).add(object.position)
      obstacles.push({ x: p.x, y: p.y, z: p.z, r: 3.9, h: 3.9 })
    }
  }
  let trigger
  function update(t, open, player) {
    if (!open) trigger = undefined
    else if (trigger === undefined) trigger = t === 0 ? -2 : t
    const amount = open ? T.MathUtils.smoothstep(t - trigger, 0, 1.55) : 0
    object.visible = object.position.distanceToSquared(player) < 310 ** 2
    seal.object.visible = amount < 1
    seal.uniforms.clock.value = t
    seal.uniforms.opening.value = amount * 1.03
    lighting.color.setScalar(0.032 + 0.97 * amount)
    shell.update(-t * 2.7)
  }
  return { object, obstacles, update }
}
