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
      // Both ends curl back into the surrounding reef. Twin lateral veins
      // follow the helix around to the far side of the arch.
      const tips = [
        [-0.08, 26, 1.63],
        [-0.14, 31, 0.08],
        [1.09, 26, 1.47],
        [1.16, 32, 0.04],
      ]
      for (const [t, r, size] of tips) {
        const p = [...strand(t, s, r), size]
        const q = [...strand(t, s, r - size), Math.min(size * 0.19, 0.11)]
        if (t < 0) {
          controls.unshift(p)
          vein.unshift(q)
        } else {
          controls.push(p)
          vein.push(q)
        }
      }
      tube(s > 0 ? bark : kelp ? 0x21644e : 0x463866, controls, 9, 2)
      tube(s > 0 ? glow : spore, vein, 5, 2)
    }
    // A curved calyx with torn edges and a brush of luminous stamens.
    // Veins follow the membrane parametrically so they stay attached.
    const reach = rand(12, 21),
      twist = rand(0.18, 0.4)
    const calyx = (u, t) => {
      const wave = Math.sin(t * Math.PI),
        arc = (u - 0.5) * wave
      const pleat = Math.sin(u * 8 * Math.PI + 1.3 * t)
      const r = 21.75 + reach * Math.pow(t, 1.38) + arc * arc * 7 + 0.6 * pleat * wave
      const z = 27 + t * (kelp ? 28 : 22) + 2 * Math.sin(t * Math.PI) - 4.3 * arc * arc
      const pos = point(a + twist * t + 0.47 * arc, r, z)
      return [...pos, 0.52 + 0.55 * t + 0.13 * pleat]
    }
    f.sheet(kelp ? 0x48745b : 0x93365a, 17, 13, calyx)
    for (let j = 0; j <= 6; j++) {
      const u = j / 6
      const vein = Array.from({ length: 11 }, (_, k) => {
        const t = k * 0.1
        const [x, y, z] = calyx(u, t)
        return [x, y, z + 0.08, j === 3 ? 1.57 * (1 - t) + 0.27 : 0.023 + 0.11 * (1 - t)]
      })
      tube(j === 3 ? bark : j % 2 ? crown : spore, vein, 5, 1)
      const first = calyx(u, 0.27 + 0.067 * j).slice(0, 3)
      const mid = point(a + twist * 0.58 + (u - 0.5) * 0.38, 26 + reach * 0.15, 45 + u * 4)
      const tip = point(a + twist * 0.3 + (u - 0.5) * 0.34, 25 + reach * 0.14, rand(48, 56))
      tube(
        crown,
        [
          [...first, 0.31],
          [...mid, 0.146],
          [...tip, 0.064],
        ],
        5,
        3,
      )
      orb(j % 2 ? spore : glow, tip, [0.19, 0.19, 0.47], null, 6)
    }
    for (let j = 0; j < 7; j++) {
      const t = j / 7
      const r = 19.67 + Math.sin(3 * t * TAU + i) * 0.86
      const pos = strand(t, 1, r)
      const size = rand(0.34, 0.77)
      orb(crown, pos, [size, size, 1.34 * size], null, 7)
      orb(spore, strand(t, 1, r - size * 0.66), size * 0.48, null, 5)
      for (const s of sides) {
        const limb = [0, 1, 2, 3].map((k) => {
          const angle = a + (kelp ? 1.82 : 1) * t + 0.03 * k * s
          return [...point(angle, r + 0.24 * k, end - t * 75 - 1.36 * k), 0.092 - 0.021 * k]
        })
        tube(spore, limb, 4, 1)
      }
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
  // Faceted prisms grow in clusters. Each crystal has a distinct shoulder,
  // inclusion seam and tilted termination rather than a round cone.
  function crystal(x, y, z, r, h, angle) {
    pose([x, y, z], [rand(-0.38, 0.38), rand(-0.32, 0.32), angle], () => {
      const n = ice ? 5 : 6
      const section = (height, radius, skew) =>
        Array.from({ length: n }, (_, k) => {
          const a = (k * TAU) / n
          return [Math.cos(a) * radius, height + Math.cos(a) * skew, Math.sin(a) * radius]
        })
      const p0 = section(0, r * 1.24, 0),
        p1 = section(h * 0.52, r, r * 0.32),
        p2 = section(h * 0.79, r * 0.81, r * 0.39)
      f.loft(hot ? dark : mid, p0, p1)
      f.loft(hot ? mid : face, p1, p2)
      f.loft(face, p2, section(h, 0.04, 0))
      if (hot || rand() > 0.44) {
        const k = Math.floor(rand() * n)
        rod(glow, p1[k], p2[k], r * 0.057, r * 0.029, 4)
        if (hot) rod(glow, p0[k], p1[k], r * 0.073, r * 0.054, 4)
      }
    })
  }
  casing(f, 14, 7, 23, 27, [mid, dark, dark], 1.6)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    for (let j = 0; j < 7; j++) {
      const z = end - j * 11.92
      pose([0, 0, z], [0, 0, a + j * 0.09], () => {
        const h = rand(4.27, 8.28)
        for (let k = -1; k <= 1; k++) {
          const r = rand(0.56, 1.65)
          crystal(k * 2.15, 23.62, rand(-2, 2), r, k === 0 ? h : h * rand(0.37, 0.84), Math.PI + k * 0.24)
        }
        if (j === 0) {
          for (let k = -2; k <= 2; k++)
            crystal(k * 2.14, 23.14, 1.18, rand(1.11, 2.26), rand(6, 16), rand(-0.48, 0.48))
        }
        const glint = [0, 1, 2].map((k) => [
          Math.sin(k * 4 + i) * 1.32,
          21 + rand(-0.7, 0.7),
          -0.43 - k * 3.65,
          0.24 - 0.054 * k,
        ])
        f.tube(glow, glint, 4, 1)
      })
    }
    const a0 = a + 0.18
    const vein = Array.from({ length: 12 }, (_, k) => [
      ...point(a0 + 0.1 * Math.sin(i + k), 20.7, end - k * 6.7),
      0.146,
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
    orb(ivory, [s * 11, 24, 35], [12.7, 9.62, 7.26], [0, 0, -s * 0.36], 22)
    orb(0x161e31, [s * 13, 25, 41], [7.81, 4.16, 2.81], [0, 0, s * 0.41], 18)
    const socket = Array.from({ length: 20 }, (_, j) => {
      const a = (TAU * j) / 20,
        x = 7.8 * Math.cos(a)
      return [s * (13 + x), 25.15 + 3.6 * Math.sin(a) + x * 0.44, 42.52 - x * 0.12, 1.31 + 0.67 * Math.sin(a)]
    })
    tube(ivory, socket, 8, 2, true)
    tube(
      ivory,
      [
        [s * 2, 23, 45, 2.67],
        [s * 10, 30, 44, 2.51],
        [s * 19, 32.31, 41, 2.34],
        [s * 31, 37, 30, 0.21],
      ],
      9,
      5,
    )
    for (let i = 0; i < 4; i++) {
      tube(
        ivory,
        [
          [s * 17, 24 - i * 2, 37, 2.47],
          [s * 22, 21 - i * 2, 40, 1.82],
          [s * (27 + i), 24 - 3 * i, 34, 0.31],
        ],
        7,
        3,
      )
      orb(glow, [s * (12 + 0.71 * i), 24.8 + i * 0.28, 43.94], [0.38, 1.19, 0.29], [0, 0, s * 0.36])
    }
    for (let i = 0; i < 6; i++) {
      const a = 0.06 + i * 0.25
      const pt = (r, z) => [s * Math.sin(a) * r, Math.cos(a) * r, z]
      const size = rand(1.6, 4.74)
      tube(
        enamel,
        [
          [...pt(21, 40), 1.36],
          [...pt(19, 42), 1.16],
          [...pt(19 - size, 42.27), 0.13],
        ],
        8,
      )
    }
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
      orb(enamel, [s * 7, 22, z + 0.66], [3.72, 3.67, 2.71], [0, 0, s * 0.24], 10)
      for (const k of sides) {
        tube(
          ivory,
          [
            [s * 5, 21, z, 1.91],
            [s * 8.12, 24.6, z + 1.25 * k, 1.64],
            [s * 11, 25.5, z + 3 * k, 0.38],
          ],
          7,
        )
      }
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
        const [x, y, q] = fang(19.6)
        tube(
          enamel,
          [
            [...fang(22), 1.11],
            [x, y, q + 0.46, 0.81],
            [...fang(rand(15.3, 18.2)), 0.05],
          ],
          8,
          2,
        )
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
    f.ring(ivory, [0, 23, z + 1.64], [6.33, 5.14], 0.84, [0, 0.07, 0.16], 15)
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
      // An engraved radial rim, split braces and worn locking jaws.
      const carbon = 0x172636
      const cap = ship ? 0xb7b79b : gold ? 0x9beccb : 0xababec
      box(carbon, [0, 22.4, 38.72], [width * 0.85, 3.22, 0.53])
      box(plate, [0, 22.4, 39.03], [width * 0.76, 2.69, 0.53])
      for (let j = -4; j <= 4; j++) {
        box(
          j % 3 ? frame : glow,
          [j * width * 0.076, 22.49, 39.42],
          [0.31, j % 3 ? 1.33 : 1.87, 0.31],
          [0, 0, 0.27],
        )
      }
      for (const s of sides) {
        rod(cap, [s * width * 0.46, 20, 36], [s * width * 0.46, 20, 40], 0.73, 0.73, 8)
        rod(carbon, [s * width * 0.46, 20, 39.9], [s * width * 0.46, 20, 40.31], 0.41, 0.41, 6)
        box(trim, [s * width * 0.45, 22.6, 38.61], [1.41, 3.29, 1.39], [0, 0, s * 0.29])
        if (!ship) {
          rod(frame, [0, 23, 36], [s * width * 0.42, gold ? 35 : 31, 34], 1.82, 0.11, 6)
          rod(trim, [s * width * 0.38, 25, 36], [0, gold ? 37 : 29, 36], 0.99, 0.07, 6)
        }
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
          if (ship) {
            for (let k = 0; k < 7; k++)
              box(
                frame,
                [s * width * 0.16, 19.21, z - 3.2 - 0.77 * k],
                [width * 0.23, 0.36, 0.31],
                [0.21, 0, 0],
              )
            box(glow, [s * width * 0.25, 18.87, z - 5.42], [0.15, 0.34, 3])
            if (i % 2 && j % 3 === 1)
              f.tube(
                carbon,
                [
                  [s * 4, 19.29, z - 3, 0.21],
                  [s * 5, 16.8, z - 5, 0.18],
                  [s * 7, 18.91, z - 7, 0.14],
                ],
                6,
                4,
              )
          } else {
            rod(trim, [s * width * 0.23, 19.18, z - 4.38], [0, 19, z - 7.91], 0.26, 0.21, 6)
            rod(glow, [s * width * 0.23, 18.97, z - 4.38], [0, 18.77, z - 7.91], 0.063, 0.047, 5)
            if (s > 0) f.ring(frame, [0, 19.12, z - 4.91], width * 0.15, 0.19, [Math.PI / 2, 0, 0], 10, 5)
          }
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
        // Interference between two counter-rotating strata of the seal.
        vec2 q=p*8.;
        for(int i=1;i<=3;i++){
          float k=float(i);
          q+=.54/k*sin(q.yx*k+clock*vec2(.73,-.61)+k);
        }
        float curl=sin(q.x+q.y)*cos(q.x-q.y);
        float ripples=sin(r*64.-clock*2.+curl*2.);
        float seams=pow(max(0.,cos(a*12.+r*4.+curl*.89)),12.);
        float edge=smoothstep(.93,1.,r);
        float rim=1.-smoothstep(.0,.022,abs(r-opening));
        float threads=pow(max(.0,1.-abs(curl+.28*ripples)),16.);
        vec3 color=tint*(.06+.025*ripples+.12*seams+.14*threads+.52*rim);
        color+=vec3(.7,.86,1.)*(.65*rim+.64*pow(r,9.)*threads);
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
  const profiles = [
    'coral',
    'coral',
    'mineral',
    'bone',
    'mineral',
    'hull',
    'mineral',
    'bone',
    'temple',
    'temple',
  ]
  const f = foundry(stage.seed + 911, profiles[stage.index])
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
    for (const z of [-32, -11, 11, 32]) f.illuminate([0, 0, z], 31, color, 1.71)
    for (const s of sides) {
      for (const z of [-end, 0, end]) {
        const base = [s * 19, -12, z]
        f.rod(stage.stone, [s * 25, -192, z], base, 10, 4, 8)
        f.rod(stage.stone, [s * 31, -61, z + 3], base, 6, 2, 6)
        // Buttresses split into hanging roots and deep, mineralised anchors.
        for (let j = 0; j < 6; j++) {
          const x = s * (17 + j * 1.57),
            d = z + f.rand(-6, 6)
          const h = f.rand(49, 137)
          f.tube(
            stage.stone,
            [
              [...base, 1.77],
              [x, -20, d, 2.35],
              [x + s * 4, -31, d + 2, 2.83],
              [x + s * 2, -h, d + 6, 4.48],
              [x + s * 5, -165, d + 4, 5.61],
            ],
            6,
            3,
          )
          if (j % 2 === 0)
            f.tube(
              glow,
              [
                [...base, 0.24],
                [x, -21, d + 2, 0.151],
                [x + s * 3, -33, d + 4, 0.072],
              ],
              5,
            )
        }
      }
    }
  })
  const shell = f.finish()
  shell.object.position.y = -34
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
    shell.update(-t * 2.7, amount)
  }
  return { object, obstacles, update }
}
