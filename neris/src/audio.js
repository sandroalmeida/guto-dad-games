// A quiet hydrophone bed, moving motor pitch, and short, tuned signal returns.
let ctx, master, motor, engine, drone
let level = 0.5,
  live = false
function continuous(hz, vol, type = 'sine') {
  const source = ctx.createOscillator(),
    gain = ctx.createGain()
  source.type = type
  source.frequency.value = hz
  gain.gain.value = vol
  source.connect(gain).connect(drone)
  source.start()
  return { source, gain }
}
export function startAudio() {
  if (!window.AudioContext) return
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  master = ctx.createGain()
  master.connect(ctx.destination)
  drone = ctx.createGain()
  drone.connect(master)
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const noise = buffer.getChannelData(0)
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
  const flow = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter()
  flow.buffer = buffer
  flow.loop = true
  filter.frequency.value = 265
  flow.connect(filter).connect(drone)
  flow.start()
  continuous(55, 0.078)
  continuous(82.41, 0.03)
  continuous(110.35, 0.021)
  continuous(164.8, 0.009)
  continuous(220.3, 0.004)
  const e = continuous(40, 0.001, 'triangle')
  engine = e.gain.gain
  motor = e.source.frequency
  drone.gain.value = live ? 0.68 : 0
  master.gain.value = level
}
export function volume(value, playing) {
  level = value
  live = playing
  if (!ctx) return
  master.gain.setTargetAtTime(document.hidden ? 0 : level, ctx.currentTime, 0.04)
  drone.gain.setTargetAtTime(live ? 0.68 : 0, ctx.currentTime, 0.24)
}
export function thrust(speed) {
  if (!ctx) return
  engine.setTargetAtTime(0.032 + speed * 0.002, ctx.currentTime, 0.16)
  motor.setTargetAtTime(43 + speed * 1.55, ctx.currentTime, 0.18)
}
function note(hz, vol, duration, delay = 0, end = hz) {
  if (!ctx || !level) return
  const t = ctx.currentTime + delay,
    source = ctx.createOscillator(),
    gain = ctx.createGain()
  source.frequency.setValueAtTime(hz, t)
  source.frequency.exponentialRampToValueAtTime(end, t + duration * 0.83)
  gain.gain.setValueAtTime(0.00001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(duration * 0.2, 0.15))
  gain.gain.exponentialRampToValueAtTime(0.00001, t + duration)
  source.connect(gain).connect(master)
  source.start(t)
  source.stop(t + duration)
}
export function sound(name) {
  if (name === 'click') note(560, 0.06, 0.135)
  if (name === 'scan') {
    note(660, 0.075, 0.52)
    note(880, 0.054, 0.5, 0.095)
  }
  if (name === 'sonar') {
    for (let j = 0; j < 4; j++) note(885, 0.17 * 0.53 ** j, 1.7, j * 0.33, 816)
    note(103, 0.26, 2, 0, 52)
  }
  if (name === 'alarm') {
    note(106, 0.18, 1, 0, 53)
    note(150, 0.15, 0.6, 0.2, 65)
  }
  if (name === 'call') {
    note(152, 0.112, 4, 0, 58)
    note(288, 0.042, 4, 0.19, 139)
    note(203, 0.06, 3, 1.6, 166)
  }
  if (name === 'ring' || name === 'travel') {
    const chord = name === 'ring' ? [220, 330, 494, 659] : [110, 165, 220, 330, 440, 494, 659, 880]
    chord.forEach((hz, i) => note(hz, 0.135, 3.6, i * 0.093))
  }
}
