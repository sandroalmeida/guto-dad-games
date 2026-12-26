import * as T from 'three'
import { parts, finish, light, tau, box, tube, pipe, hoop } from './render/fabrication.js'
import { consoles } from './render/console.js'

// A separate, short-range camera keeps pressure glass and instruments sharp
// in front of the water, with parallax independent of the outside camera.
export function cockpit() {
  const room = new T.Scene()
  const camera = new T.PerspectiveCamera((2 * Math.atan(4 / 17) * 180) / Math.PI, 1, 0.1, 40)
  camera.position.z = 17
  const frame = new T.Group(),
    desk = new T.Group()
  room.add(frame, desk)
  const deck = finish(0x17232a, 0.08, 0.55, 0.34)
  const trim = finish(0x374049, 0.25, 0.56, 0.36)
  const iron = finish(0x79746c, 0.44, 0.63, 0.36)
  const bronze = finish(0xac6c1d, 0.16, 0.56, 0.53)
  const black = finish(0x070b0c, 0.015, 0.19)
  const rubber = new T.MeshPhongMaterial({ color: 0x04070a, specular: 0x090d14 })
  const amber = light(0xffbb4a),
    green = light(0x54efd5),
    red = light(0xfa5622)
  const led = light(0xbafaff)
  const screens = consoles()
  const { add, finish: seal } = parts(frame)
  function bolt(place, x, y, z, w = 0.067) {
    place(pipe(w * 1.3, w * 1.3, 0.022, 14), black, x, y, z)
    place(pipe(w, w, 0.041, 6), iron, x, y, z + 0.015, 0, 0, 2 * y + x * 3)
    place(pipe(w * 0.47, w * 0.44, 0.008, 6), rubber, x, y, z + 0.038)
  }
  // Closed pressure ring. Several concentric swept tubes form the window
  // gasket, a retaining collar, the cable channel, and the handrails.
  const port = [
    [0, 4.29],
    [3.91, 4.24],
    [5.81, 4.09],
    [6.63, 3.69],
    [7.03, 2.78],
    [7.19, 0.26],
    [7.11, -1.73],
    [6.73, -2.53],
    [5.73, -3.14],
    [2.63, -3.52],
    [0, -3.59],
  ]
  const path = new T.CatmullRomCurve3(
    [
      ...port,
      ...port
        .slice(1, -1)
        .reverse()
        .map(([x, y]) => [-x, y]),
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
    true,
  )
  for (const [w, z, mat, scale] of [
    [0.38, -0.52, black, 0.972],
    [0.32, -0.24, trim, 0.972],
    [0.16, 0.01, rubber, 0.959],
    [0.45, 0.15, deck, 1],
    [0.078, 0.457, iron, 0.969],
    [0.059, 0.484, black, 0.98],
    [0.18, 0.52, deck, 1.01],
  ]) {
    add(new T.TubeGeometry(path, 154, w, 13, true).scale(scale, scale, 1), mat, 0, 0, z)
  }
  for (const s of [-1, 1]) {
    const x = (v) => s * v
    add(box(2, 10, 0.76, 0.17), black, x(8.07), 0, 0.14)
    add(box(2, 3.56, 0.84, 0.29), deck, x(7.65), -2.79, 0.354, 0, 0, -s * 0.22)
    add(box(2.4, 2.77, 0.746, 0.24), deck, x(7.35), 3.97, 0.34, 0, 0, s * 0.34)
    add(box(1.12, 0.29, 0.21), black, x(6.63), 3.45, 0.695, 0, 0, s * 0.75)
    for (let j = 0; j < 8; j++) {
      add(
        box(0.055, 0.225, 0.049, 0.012),
        trim,
        x(6.24 + j * 0.106),
        3.123 + j * 0.093,
        0.804,
        0,
        0,
        s * 0.75,
      )
    }
    for (const [i, mat] of [black, iron, black, bronze, black].entries()) {
      const r = i * 0.073
      add(
        tube(0.048, [
          [x(6.64 + r), 1.62, 0.15],
          [x(6.58 + r), 0.4, 0.23],
          [x(6.55 + r), -0.85, 0.265],
          [x(6.41 + r), -1.952, 0.27],
          [x(5.37 + r), -2.93, 0.245],
        ]),
        mat,
      )
    }
    for (let i = 0; i < 4; i++) {
      const v = 1.084 - i * 0.84
      add(box(0.54, 0.142, 0.216, 0.041), trim, x(6.82 - 0.07 * i), v, 0.315)
      bolt(add, x(6.646 - 0.07 * i), v, 0.441, 0.041)
    }
    for (const [u, v] of [
      [6.55, 2.46],
      [6.69, 1.75],
      [6.8, 0.53],
      [6.738, -0.7],
      [6.446, -1.943],
      [5.789, -2.736],
      [5.46, 3.76],
      [4.68, 3.84],
      [2.94, 3.821],
    ]) {
      bolt(add, x(u), v, 0.53)
    }
    add(
      tube(0.047, [
        [x(6.74), 2.42, 0.15],
        [x(6.47), 2.43, 0.45],
        [x(6.34), 2.28, 0.56],
        [x(6.22), 1.39, 0.57],
        [x(6.25), 1.181, 0.56],
        [x(6.63), 1.11, 0.26],
      ]),
      bronze,
    )
    add(box(0.126, 0.74, 0.093, 0.041), rubber, x(6.281), 1.841, 0.57, 0, 0, -s * 0.139)
    add(box(0.142, 0.556, 0.163, 0.048), black, x(6.534), -0.15, 0.53, 0, 0, -s * 0.02)
    add(box(0.042, 0.424, 0.03), green, x(6.534), -0.15, 0.62, 0, 0, -s * 0.02)
    // Armoured enclosure under the helm. Flat recessed areas carry the HUD controls.
    add(box(8.26, 2.07, 1.29, 0.17), deck, x(4.4), -4.057, 0.51, 0.21, 0, s * 0.054)
    add(box(3.984, 1.06, 0.42, 0.104), rubber, x(4.425), -3.391, 1.19, 0.21, 0, s * 0.023)
    add(box(3.84, 0.973, 0.47, 0.121), black, x(4.425), -3.419, 1.19, 0.21, 0, s * 0.023)
    add(box(4.293, 0.192, 0.281, 0.06), trim, x(4.664), -2.852, 0.649, 0.22, 0, s * 0.069)
    for (let i = 0; i < 7; i++) {
      add(
        box(0.196, 0.082, 0.041),
        i === 6 ? amber : green,
        x(3.421 + i * 0.239),
        -2.918 + 0.017 * i,
        0.791,
        0.18,
        0,
        s * 0.069,
      )
    }
    add(box(1.13, 0.519, 0.36, 0.083), deck, x(5.936), -2.707, 0.85, 0.21, 0, s * 0.165)
    for (let j = 0; j < 5; j++) {
      add(
        box(0.142, 0.32, 0.11, 0.012),
        black,
        x(5.55 + j * 0.189),
        -2.746 + 0.03 * j,
        1.03,
        0.13,
        0,
        s * 0.165,
      )
      add(
        box(0.085, 0.168, 0.111),
        j === 4 ? bronze : trim,
        x(5.55 + j * 0.189),
        -2.706 + 0.03 * j,
        1.077,
        0.13,
        0,
        s * 0.165,
      )
      add(
        box(0.074, 0.027, 0.015),
        j === 3 ? red : amber,
        x(5.55 + j * 0.189),
        -2.755 + 0.03 * j,
        1.135,
        0.13,
        0,
        s * 0.165,
      )
    }
  }
  // Overhead switch bank and the pressure warning strip
  add(box(15.4, 1.27, 0.6, 0.12), deck, 0, 4.455, 0.17)
  add(box(8.7, 0.853, 0.76, 0.18), black, 0, 4.016, 0.16)
  add(box(5.85, 0.72, 0.78, 0.128), trim, 0, 3.926, 0.31)
  add(box(2.32, 0.947, 0.987, 0.21), deck, 0, 3.879, 0.38)
  add(box(1.792, 0.31, 0.148, 0.06), rubber, 0, 3.629, 0.841)
  for (let j = -7; j <= 7; j++)
    add(box(0.069, 0.088, 0.025), Math.abs(j) > 5 ? amber : green, j * 0.103, 3.593, 0.922)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 9; j++)
      add(box(0.114, 0.275, 0.091, 0.018), black, s * (1.29 + j * 0.16), 3.786, 0.701, -0.36)
    for (let j = 0; j < 6; j++)
      add(
        box(0.094, 0.114, 0.046),
        j < 5 ? bronze : amber,
        s * (3.053 + j * 0.179),
        3.72,
        0.542,
        0,
        0,
        -0.52 * s,
      )
    bolt(add, s * 1.026, 3.63, 0.837, 0.05)
    bolt(add, s * 2.79, 3.717, 0.684, 0.048)
  }
  seal()
  const dash = parts(desk)
  const put = dash.add
  put(box(5.57, 2.137, 1.36, 0.25), black, 0, -0.48, -0.614, 0.22)
  put(box(5.4, 1.78, 1.213, 0.18), trim, 0, -0.318, -0.586, 0.28)
  put(box(5.23, 1.7, 1.219, 0.162), deck, 0, -0.316, -0.481, 0.28)
  for (const s of [-1, 1]) {
    const angle = s * -0.17
    put(box(1.78, 1.06, 0.171, 0.106), rubber, s * 1.674, 0.016, 0.433, 0.122, angle)
    put(box(1.675, 0.965, 0.2, 0.062), trim, s * 1.674, 0.016, 0.448, 0.122, angle)
    put(box(1.58, 0.849, 0.228, 0.04), black, s * 1.674, 0.016, 0.452, 0.122, angle)
    put(
      new T.PlaneGeometry(1.408, 0.747),
      s < 0 ? screens.left : screens.right,
      s * 1.675,
      0.011,
      0.58,
      0.122,
      angle,
    )
    for (const dx of [-0.789, 0.789]) {
      for (const y of [-0.382, 0.394]) bolt(put, s * (1.695 + dx), y, 0.537 + dx * 0.173 + y * 0.114, 0.034)
    }
    put(box(1.58, 0.052, 0.154), black, s * 1.724, 0.541, 0.052, 0.13, angle)
    for (let i = 0; i < 11; i++) {
      put(box(0.054, 0.049, 0.098), i % 3 ? trim : bronze, s * (1.16 + i * 0.096), 0.578, 0.136)
    }
    put(box(0.23, 0.09, 0.11), led, 2.314 * s, 0.57, 0.123)
  }
  put(pipe(0.831, 0.873, 0.71, 72), black, 0, 0, -0.026)
  put(hoop(0.76, 0.088, 66), trim, 0, 0, 0.296)
  put(hoop(0.679, 0.043, 66), rubber, 0, 0, 0.36)
  put(hoop(0.654, 0.014, 66), iron, 0, 0, 0.353)
  put(new T.CircleGeometry(0.645, 74), screens.radar, 0, 0, 0.349)
  for (let k = 0; k < 14; k++) {
    const a = (k * tau) / 14
    bolt(put, 0.758 * Math.cos(a), 0.758 * Math.sin(a), 0.387, 0.033)
  }
  dash.finish()
  const skylight = new T.DirectionalLight(0xb7ecff, 1.12)
  const lamp = new T.PointLight(0xffb046, 6, 6)
  const glow = new T.PointLight(0x03f4ff, 4, 4)
  room.add(new T.HemisphereLight(0xa1c6da, 0x446578, 0.64), skylight, lamp, glow)
  return function render(renderer, dive, t) {
    screens.update(dive, t)
    const aspect = dive.camera.aspect,
      k = aspect / 1.8
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    frame.scale.x = k
    const compact = k < 0.63
    const scale = Math.min(1, k * (compact ? 1.43 : 1))
    desk.scale.setScalar(scale)
    desk.position.set(0, -(4 - 0.955 * scale - (compact ? 0.717 : 0)) * 0.882, 1.75)
    skylight.position.set(-1.7 + Math.sin(dive.yaw * 2) * 3, 4, 1.16 + dive.pitch * 1.5)
    glow.position.set(0, desk.position.y + 0.24, 2.82)
    lamp.position.set(-4.723 * k, 1.75, 1.86)
    lamp.intensity = dive.lamp.visible ? 3.15 : 0.42
    camera.position.x = -dive.bank * 0.183 * scale
    camera.position.y = 0.012 * Math.sin(t * 1.56)
    camera.rotation.z = -dive.bank * 0.044
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(room, camera)
    renderer.autoClear = true
  }
}
