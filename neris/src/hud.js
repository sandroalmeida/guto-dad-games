import { Vector3 } from 'three'
import { views, pad, clamp } from './ocean.js'
import { cockpit } from './cockpit.js'

export const $ = (id) => document.getElementById(id)
const put = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value
}
const v = new Vector3()
let messageUntil = 0
export function notice(dive, text, duration = 3) {
  messageUntil = dive.time + duration
  put('notice', text)
}
export function instruments(dive) {
  $('cockpit').innerHTML ||= cockpit()
  $('cockpit').hidden = dive.view !== 1
  $('hud').classList.toggle('open-view', dive.view === 2)
  $('hud').classList.toggle('inside', dive.view === 1)
  put('viewLabel', views[dive.view])
  put('number', 'Stage ' + pad(dive.stage.index + 1) + ' / 10')
  put('location', dive.stage.name)
  $('steps').innerHTML =
    [0, 1, 2]
      .map((i) => '<i class="' + (i < dive.index ? 'passed' : i === dive.index ? 'current' : '') + '"></i>')
      .join('') +
    '<span>' +
    (dive.index === 2 ? 'Enter passage' : 'Ring ' + (dive.index + 1) + ' / 3') +
    '</span>'
  $('signals').innerHTML = dive.life.sites.map(() => '<div class="echo" hidden><span></span></div>').join('')
}
function guide(dive) {
  const target = dive.pin?.pos || dive.gate
  const d = Math.round(v.copy(target).distanceTo(dive.pos))
  v.applyMatrix4(dive.camera.matrixWorldInverse)
  const fromBehind = v.z > 0
  const r = fromBehind && Math.abs(v.x) < 0.1 ? Math.PI * 0.5 : Math.atan2(v.x, v.y)
  v.applyMatrix4(dive.camera.projectionMatrix)
  const onScreen = !fromBehind && Math.abs(v.x) < 0.75 && Math.abs(v.y) < 0.56
  const el = $('guide')
  el.classList.toggle('ahead', onScreen)
  el.hidden = d < 18
  const x = onScreen ? v.x : 0.8 * Math.sin(r)
  const y = onScreen ? v.y : 0.56 * Math.cos(r)
  el.style.left = 50 + 50 * x + '%'
  el.style.top = 50 - 50 * y + (onScreen ? -clamp(800 / d, 4, 18) : 0) + '%'
  el.firstElementChild.style.transform = 'rotate(' + r + 'rad)'
  const label = (dive.pin ? 'Signal · ' : '') + d + ' m'
  if (el.lastElementChild.textContent !== label) el.lastElementChild.textContent = label
  if (dive.view === 1) {
    const bearing = Math.atan2(target.x - dive.pos.x, dive.pos.z - target.z) + dive.yaw
    const q = Math.min(d * 0.4, 63)
    $('blip').setAttribute('cx', q * Math.sin(bearing))
    $('blip').setAttribute('cy', -q * Math.cos(bearing))
    put('readLeft', dive.depth + ' M')
    put('readRight', d + ' M')
  }
  dive.life.sites.forEach((site, i) => {
    const m = $('signals').children[i]
    if (dive.time - dive.lastPing > 8 || dive.pin === site) {
      m.hidden = true
      return
    }
    const range = Math.round(site.pos.distanceTo(dive.pos))
    v.copy(site.pos).project(dive.camera)
    m.hidden = v.z > 1 || Math.abs(v.x) > 0.85 || Math.abs(v.y) > 0.76
    if (!m.hidden) {
      m.style.left = 50 + 50 * v.x + '%'
      m.style.top = 50 - 50 * v.y + '%'
      m.firstElementChild.textContent =
        (dive.save.log.includes(site.entry.key) ? site.entry.name : 'Signal') + ' · ' + range + ' m'
    }
  })
}
export function hud(dive) {
  const { time, scan, lock, auto, threat } = dive
  const bearing = ((Math.round((-dive.yaw * 180) / Math.PI) % 360) + 360) % 360
  put(
    'degree',
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearing / 45) % 8] +
      '  ' +
      String(bearing).padStart(3, '0') +
      '°',
  )
  $('ticks').style.backgroundPositionX = -bearing * 2 + 'px'
  put('depth', String(dive.depth))
  put('speed', dive.vel.length().toFixed(1))
  put(
    'warning',
    dive.boundary ? 'Basin edge · turn back' : threat < 65 ? 'Hunter approaching · ping sonar' : '',
  )
  if (time > messageUntil) put('notice', '')
  guide(dive)
  $('scanner').hidden = !scan || lock < 0.17
  if (scan && lock >= 0.17) {
    const e = scan.entry
    const recorded = dive.loggedKey === e.key && time - dive.loggedAt < 2
    put(
      'scanType',
      recorded
        ? 'Recorded'
        : lock < 0.55
          ? 'Scanning'
          : e.site
            ? 'Site analysis'
            : e.threat
              ? 'Predator'
              : 'Life detected',
    )
    put('identity', e.name)
    put('stats', (e.behavior || 'Remnant') + '  /  ' + e.length + ' m')
    put('range', Math.round(scan.pos.distanceTo(dive.pos)) + ' m')
    put('description', e.description)
    $('scanner').style.borderColor = e.threat ? '#ff864d' : ''
  }
  for (const [name, active] of [
    ['lamp', dive.lamp.visible],
    ['auto', auto],
    ['ping', time - dive.lastPing < 3],
  ]) {
    const button = document.querySelector('#help [data-action="' + name + '"]')
    button.classList.toggle('active', !!active)
  }
}
