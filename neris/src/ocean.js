// Metres, +Y up, -Z north. A stage is a separate basin beneath the ocean of Neris.
export const RADIUS = 650,
  CEILING = 166
export const spawn = { x: 0, y: 37, z: 425 }
export const views = ['Chase', 'Cockpit', 'Open']
export const stages = [
  [
    'Prism Reef',
    'A signal pulses beneath the reef. Follow the rings to its source.',
    210,
    0x045091,
    0x32dcff,
    0x184457,
    'aurora kite lantern petal gleam dart carousel',
    'kora garden pilgrim choir relay',
  ],
  [
    'Swaying Wilds',
    'The kelp leans against the current. Its roots are wrapped around a listening station.',
    495,
    0x05504e,
    0x6bffca,
    0x193d32,
    'veiltail loom bloom glass kite petal gleam husk',
    'relay garden atlas vault drift',
  ],
  [
    'Amethyst Sound',
    'Every crystal hums at the same pitch as the rings.',
    930,
    0x2c2867,
    0xb191ff,
    0x372e55,
    'crown ribbon lantern carousel lens dart glass bloom',
    'lens choir vault garden kora',
  ],
  [
    'Ossuary',
    'An old migration ended here. Something still swims among the bones.',
    1510,
    0x102d46,
    0x7cbdea,
    0x253b46,
    'pilgrim anchor needle loom husk frost lantern fang',
    'pilgrim drift crown atlas choir',
  ],
  [
    'Ember Caldera',
    'Black chimneys flare in the dark. The vents are a nursery for hunters.',
    2180,
    0x552432,
    0xff8b51,
    0x482830,
    'rift fang kite needle crown husk petal anchor',
    'vault drift atlas lens pilgrim',
  ],
  [
    'The Breakers',
    'A fleet tried to follow the signal. Their distress calls are still in orbit.',
    3050,
    0x123f42,
    0x96f097,
    0x284638,
    'lens oracle glass loom dart anchor gleam veiltail',
    'atlas relay kora drift vault',
  ],
  [
    'Blue Silence',
    'Beneath a ceiling of ice, the pulse starts to sound like a voice.',
    4120,
    0x13507c,
    0x91efff,
    0x32678a,
    'cathedral frost ribbon glass pilgrim lantern dart aurora',
    'choir lens garden pilgrim relay',
  ],
  [
    'Blood Current',
    'Predators track the vibration of your engines. A sonar burst drives them away.',
    5490,
    0x490e2d,
    0xff5479,
    0x481932,
    'eclipse needle rift fang loom husk anchor bloom',
    'drift pilgrim crown atlas vault',
  ],
  [
    'Midnight Fold',
    'The signal splits. Thousands of voices answer from the trench walls.',
    7480,
    0x170e3b,
    0x9755fc,
    0x2a1a48,
    'oracle cathedral lens eclipse crown veiltail fang glass',
    'crown vault lens choir drift',
  ],
  [
    'The Heartsea',
    'The last ring is an instrument. Bring it back to life.',
    10300,
    0x074857,
    0x70f6df,
    0x36564a,
    'aurora pilgrim cathedral ribbon kite bloom petal gleam carousel',
    'garden crown choir lens kora',
  ],
].map(([name, story, depth, water, sky, stone, animals, sites], index) => ({
  name,
  story,
  depth,
  water,
  sky,
  stone,
  animals: animals.split(' '),
  sites: sites.split(' '),
  seed: 3817 + index * 1729,
  index,
}))

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export const pad = (v) => String(v).padStart(2, '0')
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Each survey takes a different line through the basin, with a clear approach to the last arch.
const routes = [
  [
    [0, 37, 331],
    [-252, 61, 49],
    [251, 43, -372],
  ],
  [
    [69, 50, 242],
    [386, 54, 36],
    [190, 38, -399],
  ],
  [
    [-24, 82, 241],
    [85, 116, -141],
    [-375, 48, -130],
  ],
  [
    [-87, 30, 216],
    [-375, 33, -57],
    [-193, 35, -438],
  ],
  [
    [31, 48, 260],
    [-212, 77, -241],
    [336, 93, -201],
  ],
  [
    [98, 36, 213],
    [361, 39, 195],
    [-65, 36, -369],
  ],
  [
    [-36, 106, 234],
    [-408, 97, 104],
    [-84, 126, -251],
  ],
  [
    [42, 64, 227],
    [289, 89, -112],
    [-278, 44, -359],
  ],
  [
    [-77, 32, 254],
    [-224, 56, -140],
    [292, 33, 60],
  ],
  [
    [0, 55, 253],
    [118, 83, 8],
    [0, 72, -458],
  ],
]
export function layout(stage) {
  const s = stage.index,
    rand = random(stage.seed)
  const gates = routes[s].map(([x, y, z], i) => ({ x, y, z, r: [14, 15, 18][i] }))
  gates.forEach((g, i) => {
    const from = gates[i - 1] || spawn
    g.yaw = Math.atan2(from.x - g.x, from.z - g.z)
  })
  // Place the first discovery just off the route, keeping open water around the other sites.
  const sites = []
  for (const id of stage.sites) {
    for (let i = 0; i < 400; i++) {
      const a = rand() * Math.PI * 2,
        d = Math.sqrt(rand()) * 475
      const x = s === 0 && !sites.length ? -130 : Math.round(Math.cos(a) * d)
      const z = s === 0 && !sites.length ? 75 : Math.round(Math.sin(a) * d)
      const offset = Math.min(...gates.map((g, j) => distanceToLine(x, z, gates[j - 1] || spawn, g)))
      if (Math.hypot(x - gates[2].x, z - gates[2].z) < 225 && distanceToLine(x, z, gates[1], gates[2]) < 100)
        continue
      if (
        offset < 65 ||
        (!sites.length && offset > 94) ||
        sites.some((p) => Math.hypot(p.x - x, p.z - z) < 204)
      )
        continue
      if (
        Math.hypot(x, z - spawn.z) < 155 ||
        Math.hypot(x + 320, z - 305) < 100 ||
        Math.hypot(x - 295, z + 211) < 100
      )
        continue
      sites.push({ id, x, z, y: rand() * 12 - 7, yaw: (rand() - 0.5) * 1.4 })
      break
    }
  }
  return { gates, sites }
}
export function distanceToLine(x, z, a, b) {
  const u = b.x - a.x,
    v = b.z - a.z
  const t = clamp(((x - a.x) * u + (z - a.z) * v) / (u * u + v * v), 0, 1)
  return Math.hypot(x - a.x - u * t, z - a.z - v * t)
}
export function seabed(stage, { gates, sites }) {
  const phase = stage.index * 2.88,
    sx = Math.sin(phase),
    cx = Math.cos(phase)
  const margin = (x, z) => Math.min(...gates.map((g, i) => distanceToLine(x, z, gates[i - 1] || spawn, g)))
  const nearSite = (x, z, r) => sites.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r)
  function height(x, z) {
    const u = x * cx + z * sx,
      v = -x * sx + z * cx
    const long = Math.sin(u * 0.024 + phase) * Math.cos(v * 0.019) + 0.37 * Math.sin(0.055 * (u + v))
    const fold = Math.sin(u * 0.013 + v * 0.009 + phase) + 0.44 * Math.sin(v * 0.031 + phase)
    const rough =
      2.5 * Math.sin(0.067 * z + 0.38 * Math.sin(x * 0.114)) * Math.cos(0.079 * x) +
      0.75 * Math.sin(x * 0.196 + z * 0.103)
    let bed = -4 + rough + long * 9 + Math.pow(Math.abs(fold), 3) * 12
    if (stage.index === 4) bed += Math.cos(Math.hypot(x, z) * 0.048) * 15
    if (stage.index === 8 || stage.index === 3) bed -= 46 * Math.pow(Math.max(0, Math.cos(u * 0.018)), 4)
    bed += 105 * Math.pow(clamp((Math.hypot(x, z) - 537) / 126, 0, 1), 2)
    bed = Math.min(bed, 6 + rough + 0.56 * margin(x, z))
    for (const p of sites) {
      const f = clamp((Math.hypot(x - p.x, z - p.z) - 56) / 40, 0, 1)
      if (f < 1) bed = (p.y + rough * 0.16) * (1 - f) + bed * f
    }
    return bed
  }
  return { height, margin, nearSite }
}
// A plane crossing in either direction counts, even if a fast-moving sub skips the plane.
export function throughRing(a, b, g) {
  const c = Math.cos(g.yaw),
    s = Math.sin(g.yaw)
  const da = (a.x - g.x) * s + (a.z - g.z) * c,
    db = (b.x - g.x) * s + (b.z - g.z) * c
  if (da * db > 0 || da === db) return false
  const t = da / (da - db)
  return (
    Math.hypot(a.x + (b.x - a.x) * t - g.x, a.y + (b.y - a.y) * t - g.y, a.z + (b.z - a.z) * t - g.z) < g.r
  )
}
export function progress(data = {}) {
  const integer = (x, max) => (Number.isInteger(x) ? clamp(x, 0, max) : 0)
  const unlocked = integer(data?.unlocked, stages.length - 1)
  const stage = integer(data?.stage, unlocked)
  const pose = data?.pose
  return {
    unlocked,
    stage,
    started: !!data?.started,
    complete: unlocked === 9 && !!data?.complete,
    rings: stages.map((_, i) => (i <= unlocked ? integer(data?.rings?.[i], 2) : 0)),
    log: Array.isArray(data?.log) ? [...new Set(data.log.filter((k) => typeof k === 'string'))] : [],
    pose:
      Array.isArray(pose) &&
      pose.length === 5 &&
      pose.every(Number.isFinite) &&
      Math.hypot(pose[0], pose[2]) <= RADIUS + 1 &&
      pose[1] <= CEILING &&
      pose[1] > -100
        ? pose
        : null,
  }
}
export function activate(save) {
  const s = save.stage
  if (save.rings[s] < 2) {
    save.rings[s]++
    return 'ring'
  }
  if (s === stages.length - 1) {
    save.complete = true
    return 'finish'
  }
  save.stage++
  save.unlocked = Math.max(save.unlocked, save.stage)
  save.pose = null
  return 'travel'
}
