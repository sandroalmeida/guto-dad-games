import { materialsReady } from './render/materials.js'
import '@fontsource-variable/space-grotesk'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles.css'
import './hud.css'
import { activate, progress, stages, pad, views, clamp } from './ocean.js'
import { icon, paintIcons } from './icons.js'
import { Dive } from './dive.js'
import { createRenderer } from './water.js'
import { $, instruments, hud, notice } from './hud.js'
import { showPanel, hidePanels } from './panels.js'
import { volume, sound, thrust, startAudio } from './audio.js'

const storageKey = 'neris.v1'
const touch = matchMedia('(pointer:coarse),(max-width:700px)').matches
let stored
try {
  stored = JSON.parse(localStorage.getItem(storageKey))
} catch {
  /* Private browsing can disable storage. */
}
const save = progress(stored?.save)
const config = {
  view: 0,
  quality: touch ? 'low' : 'medium',
  volume: 0.5,
  muted: false,
  sensitivity: 1,
  exposure: 1,
  ...stored?.config,
}
let dive,
  renderer,
  modal = '',
  loading = false,
  lastFrame = 0,
  lastSave = 0,
  pausedFrom = false,
  alarm = false
let input = {},
  drag = null,
  stickId = null

function persist() {
  if (dive?.stage.index === save.stage) save.pose = dive.pose
  try {
    localStorage.setItem(storageKey, JSON.stringify({ save, config }))
  } catch {
    /* Retain the in-memory expedition. */
  }
}
function audioState() {
  volume(config.muted ? 0 : config.volume, dive && !modal && !loading)
  $('soundIcon').innerHTML = icon(config.muted || !config.volume ? 'mute' : 'sound')
}
function resize() {
  if (renderer && dive) renderer.resize(dive.camera, config.quality)
  $('specks').width = innerWidth
  $('specks').height = innerHeight
}
const dust = Array.from({ length: 104 }, () => [Math.random(), Math.random(), 0.5 + Math.random() * 1.45])
function cover(time) {
  const c = $('specks').getContext('2d')
  c.clearRect(0, 0, innerWidth, innerHeight)
  c.fillStyle = '#9eefff'
  for (const [x, y, r] of dust) {
    c.globalAlpha = 0.22 + Math.sin(x * 100 + time * 0.00055) * 0.19
    c.beginPath()
    c.arc(
      x * innerWidth + Math.sin(y * 100 + time * 0.00019) * 20,
      ((((y + 1 - time * 0.000006 * r) % 1) + 1) % 1) * innerHeight,
      r,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
}
function resetInput() {
  input = {}
  drag = stickId = null
  $('stick').firstElementChild.style.transform = ''
}
function home() {
  if (dive) persist()
  dive?.dispose()
  dive = null
  hidePanels()
  modal = ''
  $('home').hidden = $('tools').hidden = false
  $('hud').hidden = true
  $('beginText').textContent = save.started ? 'Continue Dive' : 'Begin Dive'
  $('homeStage').textContent = 'Stage ' + pad(save.stage + 1) + ' / 10'
  $('homeName').textContent = stages[save.stage].name
  audioState()
}
function open(name) {
  if (loading) return
  if (modal === 'pause') pausedFrom = true
  else if (!modal) pausedFrom = false
  modal = name
  resetInput()
  if (dive) persist()
  showPanel(name, save, dive, config)
  audioState()
}
function resume() {
  if (loading) return
  hidePanels()
  modal = ''
  pausedFrom = false
  lastFrame = performance.now()
  if (dive) {
    $('ocean').focus()
    if (dive.pin)
      notice(
        dive,
        touch ? 'Tracking signal · Autopilot returns to the ring' : 'Tracking signal · R returns to the ring',
      )
  }
  audioState()
}
function back() {
  if (pausedFrom && modal !== 'pause') open('pause')
  else resume()
}
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
async function launch(index) {
  if (loading || index > save.unlocked || !stages[index]) return
  const stage = stages[index]
  const first = !save.started
  loading = true
  hidePanels()
  modal = ''
  resetInput()
  $('transition').hidden = false
  $('transition').querySelector('small').textContent = 'Stage ' + pad(index + 1) + ' / 10'
  $('transition').querySelector('h2').textContent = stage.name
  $('transition').querySelector('p').textContent = stage.story
  const started = performance.now()
  await frame()
  await frame()
  try {
    renderer ||= createRenderer($('ocean'))
    dive?.dispose()
    dive = null
    if (save.stage !== index) save.pose = null
    save.stage = index
    dive = new Dive(save, config.view)
    await materialsReady()
    resize()
    instruments(dive)
    renderer.draw(dive.scene, dive.camera, 0, 0, config.exposure, dive)
    save.started = true
    persist()
    if (first)
      notice(
        dive,
        touch
          ? 'Drag to look · Steer through the light ring'
          : 'WASD to move · Drag to look · Fly through the ring',
        7,
      )
    else
      notice(
        dive,
        'Follow the light rings · ' + (touch ? 'Tap the arrow for autopilot' : 'R for autopilot'),
        4,
      )
    const wait = first ? 1450 : 1150
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, started + wait - performance.now())))
    $('home').hidden = $('tools').hidden = true
    $('hud').hidden = false
    hud(dive)
    loading = false
    resume()
    sound('call')
    lastSave = performance.now()
  } catch (error) {
    console.error(error)
    loading = false
    home()
    open('error')
  }
  $('transition').hidden = true
}
function pass() {
  const action = activate(save)
  persist()
  sound(action === 'ring' ? 'ring' : 'travel')
  $('flash').animate([{ opacity: 0.64 }, { opacity: 0 }], { duration: 850, easing: 'ease-out' })
  if (action === 'travel') launch(save.stage)
  else if (action === 'finish') open('finish')
  else {
    instruments(dive)
    notice(
      dive,
      dive.index === 1 ? 'Ring linked · Find the second ring' : 'Passage open · Enter the golden ring',
      4.1,
    )
    dive.pin = null
  }
}
function action(name, value) {
  if (loading) return
  startAudio()
  if (name === 'sound') {
    config.muted = !config.muted
    if (config.volume === 0) {
      config.volume = 0.5
      config.muted = false
    }
    audioState()
    persist()
    sound('click')
    return
  }
  if (name === 'fullscreen') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
    return
  }
  if (name === 'begin' || name === 'travel') {
    sound('ring')
    launch(name === 'begin' ? save.stage : Number(value))
    return
  }
  if (['atlas', 'log', 'settings', 'controls', 'pause', 'entry'].includes(name)) {
    sound('click')
    open(name)
    return
  }
  if (name === 'back') return back()
  if (name === 'resume') return resume()
  if (name === 'surface') return home()
  if (name === 'relocate' && dive) {
    dive.reset()
    dive.pin = null
    persist()
    resume()
    notice(dive, 'Back at the entry point')
    return
  }
  if (!dive || modal) return
  if (name === 'view') {
    config.view = dive.view = (dive.view + 1) % views.length
    instruments(dive)
    notice(dive, views[dive.view] + ' view', 1.5)
    sound('click')
    persist()
  }
  if (name === 'ping' && dive.time - dive.lastPing > 1.25) {
    dive.lastPing = dive.time
    sound('sonar')
    notice(dive, 'Sonar pulse · ' + dive.life.sites.length + ' site signals', 2.3)
  }
  if (name === 'auto') {
    dive.pin = null
    dive.auto = !dive.auto
    notice(dive, dive.auto ? 'Autopilot · approaching ring' : 'Manual control', 2)
    sound('click')
  }
  if (name === 'lamp') {
    dive.lamp.visible = !dive.lamp.visible
    notice(dive, dive.lamp.visible ? 'Headlamp on' : 'Headlamp off', 1.5)
    sound('click')
  }
}
function tick(now) {
  requestAnimationFrame(tick)
  if (!dive && !loading) cover(now)
  if (!dive || loading || modal || document.hidden) return
  const dt = Math.min(0.085, (now - lastFrame) / 1000)
  lastFrame = now
  if (dive.update(Math.max(0, dt), input)) {
    pass()
    return
  }
  if (dive.sealed) {
    notice(dive, 'Passage sealed · Activate both rings first')
    dive.sealed = false
  }
  if (dive.blocked) {
    notice(dive, 'Path blocked · Rise clear and re-engage autopilot', 4)
    dive.blocked = false
  }
  if (dive.lock > 0.53 && dive.scan && !save.log.includes(dive.scan.entry.key)) {
    save.log.push(dive.scan.entry.key)
    dive.loggedAt = dive.time
    dive.loggedKey = dive.scan.entry.key
    sound('scan')
    persist()
  }
  if (dive.pin && dive.pos.distanceTo(dive.pin.pos) < 30) {
    dive.pin = null
    notice(dive, 'Site reached · Ring tracking restored')
  }
  if (!alarm && dive.threat < 65) sound('alarm')
  alarm = dive.threat < 65
  if (Math.floor(dive.time / 26) > Math.floor((dive.time - dt) / 26)) sound('call')
  thrust(dive.vel.length())
  hud(dive)
  renderer.draw(dive.scene, dive.camera, dive.time, dive.wave, config.exposure, dive)
  if (now - lastSave > 2200) {
    lastSave = now
    persist()
  }
}

document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]')
  if (button) action(button.dataset.action, button.value)
  if (e.target === $('veil')) back()
})
document.addEventListener('input', (e) => {
  const key = e.target.dataset.option
  if (!key) return
  config[key] = key === 'quality' ? e.target.value : Number(e.target.value)
  if (key === 'volume') config.muted = false
  if (dive && key === 'view') {
    dive.view = config.view
    instruments(dive)
  }
  if (key === 'quality') resize()
  audioState()
  persist()
})
const motion = {
  KeyW: 'w',
  KeyA: 'a',
  KeyS: 's',
  KeyD: 'd',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'rise',
  KeyC: 'dive',
  ShiftLeft: 'fast',
  ShiftRight: 'fast',
}
const shortcuts = {
  KeyV: 'view',
  KeyR: 'auto',
  KeyE: 'ping',
  KeyF: 'lamp',
  KeyM: 'atlas',
  KeyL: 'log',
  KeyP: 'pause',
  KeyH: 'controls',
}
addEventListener('keydown', (e) => {
  if (loading || e.metaKey || e.altKey || e.ctrlKey) return
  if (modal) {
    if (e.key === 'Escape' || shortcuts[e.code] === modal) {
      e.preventDefault()
      if (!e.repeat) back()
    }
    if (e.key === 'Tab') {
      const items = $('panel').querySelectorAll('button:enabled,select,input')
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault()
        items[items.length - 1].focus()
      }
      if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
        e.preventDefault()
        items[0].focus()
      }
    }
    return
  }
  if (!dive) {
    if (e.code === 'Enter' && !e.repeat && e.target === document.body) action('begin')
    return
  }
  if (e.code === 'Escape') {
    open('pause')
    return
  }
  const key = motion[e.code]
  if (key) {
    e.preventDefault()
    input[key] = true
  }
  if (shortcuts[e.code] && !e.repeat) {
    e.preventDefault()
    action(shortcuts[e.code])
  }
})
addEventListener('keyup', (e) => {
  if (motion[e.code]) input[motion[e.code]] = false
})
$('ocean').onpointerdown = (e) => {
  if (!dive || modal || loading) return
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  $('ocean').setPointerCapture(e.pointerId)
}
$('ocean').onpointermove = (e) => {
  if (drag?.id !== e.pointerId || !dive) return
  const k = config.sensitivity * (e.pointerType === 'touch' ? 0.0068 : 0.0043)
  dive.yaw -= (e.clientX - drag.x) * k
  dive.pitch = clamp(dive.pitch - (e.clientY - drag.y) * k, -1.42, 1.42)
  dive.auto = false
  drag.x = e.clientX
  drag.y = e.clientY
}
$('ocean').onlostpointercapture = () => (drag = null)
for (const button of document.querySelectorAll('[data-move]')) {
  button.onpointerdown = (e) => {
    input[button.dataset.move] = true
    button.setPointerCapture(e.pointerId)
  }
  button.onlostpointercapture = () => (input[button.dataset.move] = false)
}
const stick = $('stick')
stick.onpointerdown = (e) => {
  stickId = e.pointerId
  stick.setPointerCapture(stickId)
  steer(e)
}
function steer(e) {
  if (stickId !== e.pointerId) return
  const b = stick.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2
  const len = Math.max(b.width * 0.32, Math.hypot(x, y))
  input.jx = x / len
  input.jy = -y / len
  input.fast = Math.hypot(x, y) > b.width * 0.48
  stick.firstElementChild.style.transform = 'translate(' + input.jx * 30 + 'px,' + -input.jy * 30 + 'px)'
}
stick.onpointermove = steer
stick.onlostpointercapture = () => {
  input.jx = input.jy = 0
  input.fast = false
  stickId = null
  stick.firstElementChild.style.transform = ''
}
addEventListener('resize', resize)
addEventListener('blur', resetInput)
addEventListener('pagehide', () => {
  if (dive) persist()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && dive && !modal && !loading) open('pause')
  audioState()
})
paintIcons()
if (!document.fullscreenEnabled) $('tools').lastElementChild.hidden = true
resize()
home()
requestAnimationFrame(tick)
