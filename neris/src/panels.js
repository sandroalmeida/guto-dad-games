import * as T from 'three'
import { stages, pad, layout, seabed, spawn, RADIUS, views } from './ocean.js'
import { catalog } from './ecosystem.js'
import { createAnimal } from './fauna.js'
import { skin } from './fauna/water.js'
import { createRelic } from './relics.js'
import { icon } from './icons.js'
import { $ } from './hud.js'

let stopPreview, previewRenderer
const button = (action, label, symbol) =>
  '<button data-action="' + action + '">' + (symbol ? icon(symbol) : '') + label + '</button>'
const primary = (action, label) =>
  '<button data-action="' + action + '" class="primary">' + label + '</button>'
export function hidePanels() {
  stopPreview?.()
  $('veil').hidden = true
  $('panel').replaceChildren()
}
function panel(eyebrow, title, content, wide = false) {
  hidePanels()
  const el = $('panel')
  el.classList.toggle('wide', wide)
  el.innerHTML = `<header><div><small>${eyebrow}</small><h2 id="panelTitle">${title}</h2></div>
    <button class="close" data-action="back" aria-label="Close">${icon('close')}</button></header>${content}`
  $('veil').hidden = false
  el.scrollTop = 0
  el.querySelector('button').focus({ preventScroll: true })
}
function atlasMap(stage, saved, live) {
  const canvas = $('map'),
    ctx = canvas.getContext('2d')
  canvas.width = canvas.height = 600
  const basin = layout(stage),
    bed = seabed(stage, basin)
  const point = (p) => [p.x * 0.428, p.z * 0.428]
  const resume = stage.index === saved.stage && saved.pose
  const sub = live?.pos || (resume ? { x: resume[0], z: resume[2] } : spawn)
  const yaw = live?.yaw ?? (resume ? resume[3] : 0)
  ctx.translate(300, 300)
  ctx.beginPath()
  ctx.arc(0, 0, 290, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#051e2f'
  ctx.fillRect(-300, -300, 600, 600)
  for (let x = -RADIUS; x < RADIUS; x += 9)
    for (let z = -RADIUS; z < RADIUS; z += 9) {
      const h = Math.floor((bed.height(x, z) + 50) / 8)
      ctx.fillStyle = 'rgba(59,189,207,' + Math.max(0.015, h * 0.036) + ')'
      ctx.fillRect(x * 0.428, z * 0.428, 4, 4)
    }
  ctx.strokeStyle = '#97edff4d'
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath()
    ctx.arc(0, 0, 72 * i, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-290, 0)
  ctx.lineTo(290, 0)
  ctx.moveTo(0, -290)
  ctx.lineTo(0, 290)
  ctx.stroke()
  const ring = saved.rings[stage.index]
  ctx.strokeStyle = '#f6c960'
  ctx.lineWidth = 2
  ctx.setLineDash([4, 7])
  ctx.beginPath()
  ctx.moveTo(...point(sub))
  for (const g of basin.gates.slice(ring)) ctx.lineTo(...point(g))
  ctx.stroke()
  ctx.setLineDash([])
  basin.gates.forEach((g, j) => {
    ctx.strokeStyle = j === ring ? '#ffcf5f' : j < ring ? '#97fffc' : '#e9cf8aa8'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(...point(g), j === ring ? 14 : 10, 0, Math.PI * 2)
    ctx.stroke()
  })
  ctx.font = '500 22px monospace'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#b3e9ff'
  ctx.fillText('N', 0, -252)
  basin.sites.forEach((p, i) => {
    ctx.save()
    ctx.translate(...point(p))
    ctx.rotate(Math.PI * 0.25)
    ctx.fillStyle = live && live.pin === live.life.sites[i] ? '#ffcc59' : '#86f4fb'
    ctx.fillRect(-8, -8, 16, 16)
    ctx.restore()
  })
  ctx.translate(...point(sub))
  ctx.rotate(-yaw)
  ctx.beginPath()
  ctx.moveTo(0, -21)
  ctx.lineTo(-12, 13)
  ctx.lineTo(0, 8)
  ctx.lineTo(12, 13)
  ctx.closePath()
  ctx.fillStyle = 'white'
  ctx.fill()
  canvas.onclick = (e) => {
    if (!live) return
    const bounds = canvas.getBoundingClientRect()
    const x = ((e.clientX - bounds.left) * 600) / bounds.width - 300,
      z = ((e.clientY - bounds.top) * 600) / bounds.height - 300
    const index = basin.sites.findIndex((p) => {
      const [a, b] = point(p)
      return Math.hypot(a - x, b - z) < 32
    })
    if (index >= 0) {
      live.auto = false
      live.pin = live.pin === live.life.sites[index] ? null : live.life.sites[index]
      $('panel').querySelector('[data-action=resume]').click()
    }
  }
}
function atlas(save, dive) {
  panel(
    'Planet Neris',
    'Dive Atlas',
    '<div class="split"><div class="list" id="stages"></div><div><canvas id="map" aria-label="Basin map"></canvas><div class="legend"><span>○ Ring</span><span>◆ Signal</span><span>▲ Sub</span></div><div id="route"></div></div></div>',
    true,
  )
  function select(index) {
    const stage = stages[index],
      live = index === save.stage ? dive : null
    for (const el of $('stages').children) el.setAttribute('aria-pressed', Number(el.value) === index)
    atlasMap(stage, save, live)
    $('route').innerHTML =
      `<small>${stage.depth} m · Ring ${save.rings[index] + 1} of 3</small><p class="story">${live ? 'Select a diamond on the map to track a signal. Autopilot returns you to the active ring.' : stage.story}</p>
      ${live ? primary('resume', 'Return to dive') : '<button class="primary" data-action="travel" value="' + index + '">' + (save.stage === index && save.started ? 'Continue in ' : 'Dive into ') + stage.name + '</button>'}`
  }
  $('stages').innerHTML = stages
    .map(
      (
        s,
        i,
      ) => `<button value="${i}" ${i > save.unlocked ? 'disabled' : ''}><small>${pad(i + 1)}</small>${s.name}
    ${i > save.unlocked ? icon('lock') : i < save.unlocked || save.complete ? icon('check') : ''}</button>`,
    )
    .join('')
  for (const el of $('stages').children) el.onclick = () => select(Number(el.value))
  select(save.stage)
  $('stages').children[save.stage].scrollIntoView({ block: 'nearest' })
}

// A rotating 3D specimen viewer, isolated from the paused ocean.
function preview(entry) {
  stopPreview?.()
  const canvas = $('logView')
  const renderer = (previewRenderer ||= new T.WebGLRenderer({ canvas, antialias: true, alpha: true }))
  if (canvas !== renderer.domElement) canvas.replaceWith(renderer.domElement)
  renderer.domElement.setAttribute('aria-label', entry.name)
  renderer.setSize(640, 440, false)
  const camera = new T.PerspectiveCamera(36, 640 / 440, 0.1, 800)
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x0a2d41, 0.0002)
  const sun = new T.DirectionalLight(0xf3fcff, 2.8)
  sun.position.set(1, 1, 2)
  scene.add(sun, new T.HemisphereLight(0xe4ffff, 0x7696aa, 1.9))
  const unit = entry.site ? createRelic(entry.id, 5) : createAnimal(entry.id)
  // Lighting uniforms are renderer-specific. Do not let the specimen view
  // overwrite the active submersible's spotlight state on shared materials.
  if (!entry.site)
    unit.object.traverse((mesh) => {
      if (mesh.isMesh) mesh.material = skin(mesh.material.transparent, mesh.material.uniforms.swim.value)
    })
  const pivot = new T.Group()
  pivot.add(unit.object)
  scene.add(pivot)
  const box = new T.Box3().setFromObject(unit.object)
  const sphere = box.getBoundingSphere(new T.Sphere())
  unit.object.position.sub(sphere.center)
  const tall = ['lantern', 'crown', 'glass', 'cathedral', 'bloom'].includes(entry.id)
  camera.position.set(0, sphere.radius * 0.55, sphere.radius * (entry.site ? 2.74 : tall ? 3.22 : 2.24))
  camera.lookAt(0, 0, 0)
  const started = performance.now()
  let frame
  function paint(t) {
    const elapsed = (t - started) / 1000
    pivot.rotation.y = 0.74 + elapsed * 0.38
    unit.update?.(elapsed, 2)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(paint)
  }
  paint(started)
  stopPreview = () => {
    cancelAnimationFrame(frame)
    unit.object.traverse((m) => {
      if (entry.site) m.geometry?.dispose()
      m.material?.dispose()
    })
    renderer.renderLists.dispose()
    stopPreview = null
  }
}
function fieldLog(save) {
  const found = save.log
    .map((key) => catalog.find((e) => e.key === key))
    .filter(Boolean)
    .reverse()
  if (!found.length) {
    panel(
      '0 / ' + catalog.length + ' recorded',
      'Field Log',
      '<p>No discoveries yet. Approach a creature or a ruin and keep it in the center of your view. The ship will identify it and save a 3D record here.</p><p>Use sonar to find sites beyond the reef.</p>' +
        primary('back', 'Back'),
    )
    return
  }
  panel(
    found.length + ' / ' + catalog.length + ' recorded',
    'Field Log',
    `
    <div class="split"><div class="list" id="records">${found.map((e) => '<button value="' + e.key + '">' + icon(e.site ? 'atlas' : 'scan') + e.name + '</button>').join('')}</div>
    <div id="entry"></div></div>`,
    true,
  )
  function select(e) {
    for (const item of $('records').children) item.setAttribute('aria-pressed', item.value === e.key)
    $('entry').innerHTML = `<canvas id="logView" aria-label="${e.name}"></canvas>
      <small>${e.behavior || 'Remnant'} · ${e.length} m</small><h3>${e.name}</h3><p class="story">${e.description}</p>`
    preview(e)
  }
  for (const item of $('records').children)
    item.onclick = () => select(found.find((e) => e.key === item.value))
  select(found[0])
}
export function showPanel(name, save, dive, config) {
  if (name === 'atlas') atlas(save, dive)
  if (name === 'log') fieldLog(save)
  if (name === 'pause')
    panel(
      'Dive paused',
      dive.stage.name,
      '<div class="actions">' +
        primary('resume', 'Resume Dive') +
        button('atlas', 'Dive Atlas', 'atlas') +
        button('log', 'Field Log', 'book') +
        button('controls', 'Controls', 'gamepad') +
        button('settings', 'Settings', 'settings') +
        button('entry', 'Return to entry point', 'pilot') +
        button('surface', 'Save & return to title', 'back') +
        '</div>',
    )
  if (name === 'controls') {
    const keys = [
      ['Move / strafe', 'W A S D'],
      ['Look around', 'Drag or ↑ ↓ ← →'],
      ['Rise / dive', 'Space C'],
      ['Boost', 'Shift'],
      ['Cycle cameras', 'V'],
      ['Sonar / repel hunters', 'E'],
      ['Follow active ring', 'R'],
      ['Headlamp', 'F'],
      ['Atlas / field log', 'M L'],
      ['Pause', 'Esc'],
    ]
    panel(
      'Pilot handbook',
      'Controls',
      '<p>Pass through three rings to reach the next basin. Point the sub at creatures or ruins to scan them.</p>' +
        keys
          .map(
            ([label, key]) =>
              '<div class="bind">' +
              label +
              '<span>' +
              key
                .split(' ')
                .map((k) => (k === 'or' ? ' or ' : '<kbd>' + k + '</kbd>'))
                .join(' ') +
              '</span></div>',
          )
          .join('') +
        '<p>On a touch screen, steer by dragging the water. Use the left stick to move, and the arrows to rise and dive.</p>',
    )
  }
  if (name === 'entry')
    panel(
      'Navigation',
      'Return to entry point?',
      '<p>The sub will move back to the start of this basin. Your activated rings and field log will carry over.</p>' +
        primary('relocate', 'Return to entry point') +
        primary('back', 'Cancel'),
    )
  if (name === 'settings') {
    const row = (title, control) => '<label class="row">' + title + control + '</label>'
    const slider = (key, min, max, step) =>
      '<input type="range" data-option="' +
      key +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      config[key] +
      '">'
    const select = (key, list) =>
      '<select data-option="' +
      key +
      '">' +
      list
        .map(
          ([k, label]) =>
            '<option value="' + k + '" ' + (config[key] === k ? 'selected' : '') + '>' + label + '</option>',
        )
        .join('') +
      '</select>'
    panel(
      'Submarine systems',
      'Settings',
      row('Audio volume', slider('volume', 0, 1, 0.05)) +
        row(
          'Camera',
          select(
            'view',
            views.map((v, i) => [i, v]),
          ),
        ) +
        row('Look sensitivity', slider('sensitivity', 0.4, 2, 0.1)) +
        row('Brightness', slider('exposure', 0.55, 1.65, 0.05)) +
        row(
          'Resolution',
          select('quality', [
            ['low', 'Performance'],
            ['medium', 'Balanced'],
            ['high', 'High'],
          ]),
        ) +
        primary('back', 'Done'),
    )
  }
  if (name === 'finish')
    panel(
      '10 basins · 30 rings',
      'The ocean answers',
      '<p>The last ring sings. A chain of lights flickers all the way back to Prism Reef. The voices in the deep belong to the creatures you have met, calling to each other across the passages.</p><p>You recorded ' +
        save.log.length +
        ' of ' +
        catalog.length +
        ' discoveries. Every basin is now open in your Dive Atlas.</p>' +
        primary('resume', 'Keep exploring') +
        primary('atlas', 'Open Dive Atlas'),
    )
  if (name === 'error')
    panel(
      'Graphics unavailable',
      'Dive interrupted',
      '<p>Neris needs a browser with WebGL 2 and hardware acceleration. Check your graphics settings and reload this page.</p>' +
        primary('back', 'Back'),
    )
}
