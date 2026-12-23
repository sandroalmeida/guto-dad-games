import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const tau = Math.PI * 2
const metal = (color, glow = 0) =>
  new T.MeshPhongMaterial({ color, emissive: glow, shininess: 46, specular: 0x436272 })
const light = (color) => new T.MeshBasicMaterial({ color })
function parts(group) {
  const chunks = new Map()
  function add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    if (!chunks.has(mat)) chunks.set(mat, [])
    chunks.get(mat).push(geo.index ? geo.toNonIndexed() : geo)
  }
  return {
    add,
    finish() {
      for (const [mat, geos] of chunks) group.add(new T.Mesh(mergeGeometries(geos), mat))
    },
  }
}

export function submarine() {
  const object = new T.Group(),
    { add, finish } = parts(object)
  const yellow = metal(0xffb30c, 0x552300),
    dark = metal(0x15212a),
    steel = metal(0x4d6678),
    glass = metal(0x035477, 0x01182e)
  const ice = light(0x72ffff),
    lamp = light(0xfff1aa),
    red = light(0xff4523)
  const shell = (x, y, z) => new T.SphereGeometry(1, 28, 16).scale(x, y, z)
  const ring = (r, w) => new T.TorusGeometry(r, w, 8, 32)
  const pipe = (r, s, h) => new T.CylinderGeometry(r, s, h, 28).rotateX(Math.PI / 2)
  add(shell(0.86, 0.78, 1.85), yellow)
  add(shell(0.81, 0.51, 1.63), dark, 0, -0.31, 0.14)
  add(shell(0.69, 0.54, 0.94), dark, 0, 0.39, -0.53)
  add(shell(0.646, 0.516, 0.869), glass, 0, 0.451, -0.53)
  for (const z of [-0.87, -0.48, -0.12]) add(ring(0.624, 0.034).scale(1, 0.84, 1), steel, 0, 0.45, z)
  add(pipe(0.67, 0.83, 0.52), dark, 0, 0.015, 0.99)
  add(new T.BoxGeometry(0.48, 0.14, 1.25), steel, 0, 0.72, 0.58)
  add(new T.BoxGeometry(0.11, 0.57, 0.21), dark, 0, 0.98, 0.58, -0.15)
  add(new T.BoxGeometry(0.206, 0.08, 0.245), red, 0, 1.258, 0.53)
  add(new T.BoxGeometry(0.44, 0.14, 0.48), yellow, 0, 0.76, 0.55)
  for (let j = 0; j < 5; j++)
    add(new T.BoxGeometry(0.5, 0.047, 0.065), dark, 0, 0.73 - 0.061 * j, 0.89 + 0.09 * j, -0.52)
  for (const s of [-1, 1]) {
    const x = 0.76 * s
    add(new T.BoxGeometry(0.26, 0.14, 2.31), steel, x, 0.0, 0.08)
    add(shell(0.33, 0.31, 0.84), yellow, x, 0.02, -0.65)
    add(pipe(0.29, 0.38, 1.3), yellow, x, 0, 0.8)
    for (const z of [0.37, 0.55, 1.19]) add(ring(0.344, 0.049), dark, x, 0, z)
    add(pipe(0.382, 0.365, 0.65), steel, x, 0, 1.39)
    add(pipe(0.35, 0.415, 0.27), dark, x, 0, 1.81)
    add(ring(0.35, 0.05), steel, x, 0, 1.957)
    add(pipe(0.302, 0.302, 0.04), ice, x, 0, 1.96)
    add(ring(0.245, 0.052), dark, x, 0, 1.998)
    add(ring(0.185, 0.026), lamp, x, 0, 2.015)
    add(new T.BoxGeometry(0.5, 0.085, 0.77), yellow, 1.22 * s, 0.0, 1.22, 0.0, -s * 0.46)
    add(new T.BoxGeometry(0.11, 0.32, 0.48), dark, 1.396 * s, 0.06, 1.33)
    add(new T.BoxGeometry(0.06, 0.088, 0.3), s > 0 ? ice : red, 1.445 * s, 0.18, 1.41)
    add(new T.BoxGeometry(0.14, 0.208, 1.95), dark, 0.62 * s, -0.71, 0.08)
    add(pipe(0.158, 0.19, 0.25), lamp, s * 0.495, -0.2, -1.45)
  }
  add(pipe(0.417, 0.52, 0.48), dark, 0, 0, 1.6)
  add(ring(0.33, 0.057), steel, 0, 0, 1.875)
  add(pipe(0.222, 0.22, 0.037), steel, 0, 0, 1.884)
  for (const s of [-1, 0, 1]) add(new T.BoxGeometry(0.206, 0.028, 0.025), ice, 0, s * 0.069, 1.913)
  finish()
  const glows = []
  for (const s of [-1, 1]) {
    const shine = new T.Mesh(
      new T.PlaneGeometry(1.97, 1.97),
      new T.ShaderMaterial({
        vertexShader:
          'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 p;uniform float power;void main(){gl_FragColor=vec4(.1,.85,1.,pow(max(0.,1.-length(p)*2.),3.)*power);}',
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { power: { value: 1 } },
      }),
    )
    shine.position.set(s * 0.76, 0, 2.09)
    object.add(shine)
    glows.push(shine)
  }
  const trail = new T.BufferGeometry(),
    points = new Float32Array(120 * 3)
  trail.setAttribute('position', new T.BufferAttribute(points, 3))
  const bubbles = new T.Points(
    trail,
    new T.PointsMaterial({
      color: 0x85faff,
      size: 0.034,
      transparent: true,
      opacity: 0.55,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  bubbles.frustumCulled = false
  object.add(bubbles)
  return {
    object,
    update(t, speed) {
      for (const mesh of glows)
        mesh.material.uniforms.power.value = 1.2 + speed * 0.055 + Math.sin(t * 16) * 0.06
      bubbles.visible = speed > 1
      if (!bubbles.visible) return
      for (let i = 0; i < 120; i++) {
        const f = (t * 2 + i * 0.1741) % 1,
          a = i * 9.74,
          r = 0.14 + f * 0.27
        points[i * 3] = (i % 2 ? 0.76 : -0.76) + r * Math.cos(a)
        points[i * 3 + 1] = r * Math.sin(a) + f * 0.09
        points[i * 3 + 2] = 2 + f * Math.min(2.8, speed * 0.12)
      }
      trail.attributes.position.needsUpdate = true
    },
  }
}

export function portal(gate, index) {
  const object = new T.Group(),
    wheel = new T.Group()
  object.position.set(gate.x, gate.y, gate.z)
  object.rotation.y = gate.yaw
  object.add(wheel)
  const { add, finish } = parts(wheel),
    r = gate.r
  const obsidian = metal(0x1b3540),
    bronze = metal(0xbd8352)
  const core = light(0xa0ffff),
    accent = light(0xffcb65)
  core.fog = accent.fog = false
  add(new T.TorusGeometry(r + 0.92, 1.06, 10, 96), obsidian)
  add(new T.TorusGeometry(r, 0.2, 10, 96), core)
  add(new T.TorusGeometry(r + 2.42, 0.061, 6, 96), accent)
  for (let i = 0; i < 12; i++) {
    const theta = (tau * i) / 12
    const axis = (rr) => [rr * Math.cos(theta), rr * Math.sin(theta)]
    add(new T.TorusGeometry(r + 1.74, 0.445, 8, 12, 0.41), bronze, 0, 0, 0, 0, 0, theta + 0.055)
    add(new T.TorusGeometry(r + 1.43, 0.125, 6, 12, 0.427), core, 0, 0, 1, 0, 0, theta + 0.05)
    add(new T.TorusGeometry(r + 1.43, 0.125, 6, 12, 0.427), core, 0, 0, -1, 0, 0, theta + 0.05)
    add(
      new T.BoxGeometry(i % 3 ? 2.4 : 4.7, 1.21, 2.78),
      obsidian,
      ...axis(r + (i % 3 ? 1.25 : 2.2)),
      0,
      0,
      0,
      theta,
    )
    add(
      new T.OctahedronGeometry(1).scale(i % 3 ? 0.68 : 1.65, 0.41, 1.79),
      accent,
      ...axis(r + 1.74),
      0,
      0,
      0,
      theta,
    )
    for (let j = 1; j <= 7; j++) {
      const a = theta + (j * tau) / 96
      add(
        new T.BoxGeometry(j === 4 ? 1.27 : 0.41, 0.136, 0.36),
        j === 4 ? accent : core,
        (r + 2.89) * Math.cos(a),
        (r + 2.89) * Math.sin(a),
        0,
        0,
        0,
        a,
      )
    }
  }
  finish()
  const field = new T.Mesh(
    new T.PlaneGeometry(r * 3.2, r * 3.2),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, tint: { value: new T.Color() }, far: { value: 1 } },
      vertexShader:
        'varying vec2 p;void main(){p=(uv-.5)*3.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p; uniform float time,far; uniform vec3 tint;
    void main(){
      float a=atan(p.y,p.x),r=length(p);
      float caustic=sin(21.*r+4.*sin(a*3.+time)+time*3.);
      float shimmer=sin(a*31.+r*17.-time*1.8)*.032;
      float rim=pow(max(0.,1.-abs(1.-r)*2.15),4.);
      float inside=1.-smoothstep(.65,1.,r);
      float v=.94*rim+(caustic*.05+.13+shimmer)*inside+.22*pow(max(.0,sin((r+shimmer*.18)*34.-time*3.+a)),8.)*rim;
      gl_FragColor=vec4(tint,v*far);
    }`,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  object.add(field)
  const beacon = new T.PointLight(0x49faff, 440, 47, 1.4)
  object.add(beacon)
  return {
    object,
    update(t, active, distance) {
      const on = index === active,
        used = index < active
      const color = index === 2 ? 0xffb348 : 0x39fff5
      object.visible = distance < 255 && (index !== 2 || active === 2)
      wheel.rotation.z = t * (on ? 0.105 : 0.014)
      core.color
        .set(on ? color : used ? 0x3c686f : 0x322946)
        .multiplyScalar(Math.max(0, Math.min(1, (205 - distance) / 85)))
      accent.color
        .set(on ? 0xffdf8f : 0x38404a)
        .multiplyScalar(Math.max(0, Math.min(1, (205 - distance) / 85)))
      field.visible = on
      beacon.intensity = on ? 480 + Math.sin(t * 2) * 80 : 0
      beacon.color.set(color)
      field.material.uniforms.time.value = t
      field.material.uniforms.tint.value.set(color)
      field.material.uniforms.far.value = Math.max(0, Math.min(1, (210 - distance) / 100))
    },
  }
}
