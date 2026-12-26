import * as T from 'three'
import { tau } from './fabrication.js'

function display(w, h, draw) {
  const panel = document.createElement('canvas')
  panel.width = w
  panel.height = h
  const ctx = panel.getContext('2d')
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map })
  const update = (dive, t) => {
    ctx.save()
    ctx.fillStyle = '#041822'
    ctx.fillRect(0, 0, w, h)
    draw(ctx, dive, t)
    ctx.restore()
    const light = ctx.createLinearGradient(0, 0, w * 0.16, h)
    light.addColorStop(0, '#90efff33')
    light.addColorStop(0.45, '#6accff09')
    light.addColorStop(1, '#00091035')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#00132526'
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)
    map.needsUpdate = true
  }
  return { material, update }
}

const pale = '#beffff',
  aqua = '#4ddcca',
  gold = '#ffc354'
function line(ctx, x, y, u, v, color, width = 2) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(u, v)
  ctx.stroke()
}

function scope(c, d, t) {
  c.translate(192, 192)
  const sector = c.createRadialGradient(0, 0, 8, 0, 0, 199)
  sector.addColorStop(0, '#075666')
  sector.addColorStop(1, '#00141a')
  c.fillStyle = sector
  c.fillRect(-192, -192, 384, 384)
  const ring = (r, color, width) => {
    c.lineWidth = width
    c.strokeStyle = color
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.stroke()
  }
  for (let i = 0; i < 120; i++) {
    const p = (i * tau) / 120
    line(c, 0, 0, Math.cos(p) * 183, Math.sin(p) * 183, i % 15 ? '#15404b22' : '#207180', 1.6)
    const r = i % 10 ? 174 : 163
    line(
      c,
      r * Math.cos(p),
      r * Math.sin(p),
      182 * Math.cos(p),
      182 * Math.sin(p),
      i % 10 ? '#359093' : pale,
      2.6,
    )
  }
  for (let i = 1; i <= 4; i++) ring(i * 40, '#2c7180', 1.75)
  ring(186, aqua, 3)
  const fade = t * 1.86
  for (let j = 0; j < 32; j++) {
    const a = fade - 0.025 * j
    c.globalAlpha = 1 - j / 32
    line(c, 0, 0, Math.cos(a) * 162, Math.sin(a) * 162, j ? '#43eeb12d' : '#83ffce', 4)
  }
  c.globalAlpha = 1
  const pulse = t - d.lastPing
  if (pulse < 2) ring(pulse * 84, '#abffe8', 5)
  function contact(p, color, size) {
    const x = p.x - d.pos.x,
      z = p.z - d.pos.z
    const a = Math.atan2(x, -z) + d.yaw
    const r = Math.min(153, Math.hypot(x, z))
    c.fillStyle = c.shadowColor = color
    c.shadowBlur = size * 1.33
    c.beginPath()
    c.arc(r * Math.sin(a), -r * Math.cos(a), size, 0, tau)
    c.fill()
  }
  for (const u of d.life.animals) {
    if (u.object.visible && u.entry.length > 4 && u.pos.distanceToSquared(d.pos) < 159 ** 2)
      contact(u.pos, u.entry.threat ? '#ff5950' : aqua, u.entry.threat ? 7 : 4)
  }
  contact(d.pin?.pos || d.gate, gold, 11)
  c.fillStyle = '#fffdeb'
  c.beginPath()
  c.moveTo(0, -19)
  c.lineTo(-12, 12)
  c.lineTo(0, 7)
  c.lineTo(12, 12)
  c.fill()
}

function readout(ctx, d, t, left) {
  const target = d.pin?.pos || d.gate
  const small = (text, x, y, color = aqua, size = 23) => {
    ctx.fillStyle = color
    ctx.font = '500 ' + size + 'px "IBM Plex Mono",monospace'
    ctx.fillText(text, x, y)
  }
  const title = left ? 'ALTITUDE' : 'RANGE'
  const value = left
    ? Math.round(d.pos.y - d.bed.height(d.pos.x, d.pos.z))
    : Math.round(d.pos.distanceTo(target))
  const sub = left ? 'PITCH' : d.pin ? 'SITE' : 'RING'
  const stat = left
    ? Math.round((d.pitch * 360) / tau) + '°'
    : d.pin
      ? '◆'
      : String(d.index + 1).padStart(2, '0')
  small(title, 20, 32)
  small(sub, 254, 32)
  small(value, 16, 101, pale, 61)
  small('M', 175, 101, aqua, 27)
  small(stat, 245, 101, left ? pale : gold, stat.length > 3 ? 41 : 48)
  line(ctx, 218, 13, 218, 110, '#286879')
  line(ctx, 15, 118, 369, 118, '#41828a', 2)
  if (left) {
    for (let j = 0; j < 36; j++) {
      const h = 6 + ((Math.cos(t * 2 + j * 0.78) + 1.2) * 3 + d.vel.length() * 0.31) * Math.sin(j * 0.23) ** 2
      ctx.fillStyle = j % 5 ? '#3bbfac' : pale
      ctx.fillRect(16 + 10 * j, 149 - h, 6, h)
    }
    small(d.lamp.visible ? 'LAMP  ON' : 'LAMP  OFF', 15, 183, d.lamp.visible ? gold : aqua, 20)
    small(d.auto ? 'AUTO' : 'MANUAL', 264, 183, d.auto ? gold : aqua, 20)
  } else {
    const angle = Math.atan2(target.x - d.pos.x, d.pos.z - target.z) + d.yaw
    for (let j = 0; j < 31; j++) line(ctx, 25 + 11 * j, 131, 25 + 11 * j, j % 5 ? 139 : 146, aqua)
    const x = 190 + Math.atan2(Math.sin(angle), Math.cos(angle)) * 51
    line(ctx, x, 126, x, 152, gold, 7)
    small('BEARING', 13, 183, aqua, 19)
    small(
      ((((Math.round((-d.yaw * 360) / tau) % 360) + 360) % 360) + '').padStart(3, '0') + '°',
      302,
      183,
      pale,
      22,
    )
  }
}

export function consoles() {
  const left = display(384, 200, (c, d, t) => readout(c, d, t, true))
  const right = display(384, 200, (c, d, t) => readout(c, d, t, false))
  const radar = display(384, 384, scope)
  let previous = -Infinity
  return {
    left: left.material,
    right: right.material,
    radar: radar.material,
    update(dive, t) {
      if (t >= previous && t - previous < 1 / 22) return
      for (const screen of [left, right, radar]) screen.update(dive, t)
      previous = t
    },
  }
}
