import { foundry } from './relics/geometry.js'
import { kora, atlas, relay } from './relics/wrecks.js'
import { drift, pilgrim } from './relics/bones.js'
import { choir, lens, garden, vault, crown } from './relics/ruins.js'

const profiles = {
  kora: 'hull',
  atlas: 'hull',
  relay: 'hull',
  pilgrim: 'bone',
  drift: 'skin',
  garden: 'coral',
}

const designs = { kora, atlas, relay, pilgrim, drift, choir, lens, garden, vault, crown }

export const relics = [
  [
    'kora',
    'Kora courier',
    118,
    14,
    'An ancient courier rests on a broken wing. Blue deck lights still guide ships through its empty hangar.',
  ],
  [
    'atlas',
    'Atlas freighter',
    132,
    17,
    'The hull snapped behind the cargo deck. Each sealed crate holds a single seed packed in ice.',
  ],
  [
    'relay',
    'Listening post',
    82,
    20,
    'The receivers went silent long ago. Their last recording contains the same three notes as the rings.',
  ],
  [
    'pilgrim',
    'Fossil titan',
    108,
    18,
    'A predator from before the first survey. A sub can pass between its tusks and follow the ribs to the tail.',
  ],
  [
    'drift',
    'Drake fall',
    78,
    8,
    'A dead reef drake feeds a colony of luminous scavengers. A fall this large sustains a reef for centuries.',
  ],
  [
    'choir',
    'Choir of tides',
    92,
    22,
    'Water moving through the pipes turns the whole temple into an instrument. The smallest bells are still warm.',
  ],
  [
    'lens',
    'Star clock',
    74,
    35,
    'An orrery charts three impossible orbits. The central light has burned for nine million years.',
  ],
  [
    'garden',
    'Pearl garden',
    64,
    22,
    'A living flower has grown around an ancient cradle. Its pearl sends a pulse of light through the petals.',
  ],
  [
    'vault',
    'Gravity vault',
    96,
    30,
    'The broken lid of this vault hangs suspended above the stairs. The same names repeat on every pillar.',
  ],
  [
    'crown',
    'Drowned monarch',
    125,
    34,
    'Each eye looks into a different basin. The passage between its teeth was worn smooth by generations of visitors.',
  ],
].map(([id, name, length, focusY, description]) => ({ id, name, length, focusY, description }))

export function createRelic(id, seed = 1) {
  const f = foundry(seed, profiles[id])
  designs[id](f)
  return f.finish()
}
