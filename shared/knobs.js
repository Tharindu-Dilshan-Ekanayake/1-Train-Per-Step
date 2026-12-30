/**
 * What a Boxity event may change in this game: its knobs, each with a range that always works.
 * Boxity plans the events and picks the values; the game only applies them and never knows
 * which event is on. The server declares this list and follows the live values
 * (server/src/events.js), then passes them on to every client.
 *
 * Keys are permanent. Everything Boxity could pick must work: test a knob at both ends.
 */
export const KNOBS = [
  {
    key: 'winsMultiplier',
    kind: 'multiplier',
    group: 'reward',
    role: 'coins',
    label: 'Wins',
    describe: "Multiplies every Win a player earns: on the WIN pads, from the daily chest, the wheel and gifts. Wins are the game's money.",
    min: 1,
    max: 3,
    step: 0.5,
    default: 1,
    tags: ['generous', 'any', 'weekend'],
    visible: true,
  },
  {
    key: 'xpMultiplier',
    kind: 'multiplier',
    group: 'reward',
    role: 'xp',
    label: 'Strength',
    describe: 'Multiplies the Strength of every step, on treadmills and on the road, so bodies grow faster.',
    min: 1,
    max: 3,
    step: 0.5,
    default: 1,
    tags: ['generous', 'any', 'weekend'],
    visible: true,
  },
  {
    key: 'gripBoost',
    kind: 'number',
    group: 'rules',
    label: 'Endless Energy',
    describe: 'How much longer the boost (Shift) lasts before you are out of stamina. 1 is normal; higher makes every run easier.',
    min: 1,
    max: 1.5,
    step: 0.1,
    default: 1,
    tags: ['easier', 'cozy', 'any'],
    visible: true,
  },
  {
    key: 'bubbleRush',
    kind: 'number',
    group: 'spawn',
    label: 'Wheel Rush',
    describe: 'How often the free prize wheel can be spun. 1 is every ten minutes, 3 is three times as often.',
    min: 1,
    max: 3,
    step: 0.5,
    default: 1,
    tags: ['generous', 'chaotic', 'festive', 'any'],
    visible: true,
  },
  {
    key: 'skyColor',
    kind: 'color',
    group: 'look',
    role: 'skyColor',
    label: 'Sky',
    describe: 'The colour of the sky overhead, behind white clouds.',
    default: '#0aa6ee',
    tags: ['any'],
    visible: false,
  },
  {
    key: 'fogColor',
    kind: 'color',
    group: 'look',
    role: 'fogColor',
    label: 'Haze',
    describe: 'The colour of the horizon, and of the haze that the far road fades into.',
    default: '#93e6f2',
    tags: ['any'],
    visible: false,
  },
  {
    key: 'fogDensity',
    kind: 'number',
    group: 'look',
    role: 'fogDensity',
    label: 'Haze thickness',
    describe: 'How thick the haze is. 0 is a clear day; at 1 the far road disappears in it, what is near never does.',
    min: 0,
    max: 1,
    step: 0.1,
    default: 0,
    tags: ['spooky', 'cozy', 'halloween', 'winter', 'autumn'],
    visible: false,
  },
]

const byKey = new Map(KNOBS.map((k) => [k.key, k]))

/** `value` as knob `k` can take it: in range and of the right kind, else its default. */
function fit(k, value) {
  if (k.kind === 'color') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : k.default
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(k.max, Math.max(k.min, value)) : k.default
}

const values = Object.fromEntries(KNOBS.map((k) => [k.key, k.default]))

/** Takes over `next` (`{ key: value }`); whatever is missing or makes no sense goes back to normal. */
export function setKnobs(next) {
  for (const k of KNOBS) values[k.key] = fit(k, next && Object.hasOwn(next, k.key) ? next[k.key] : undefined)
}

/** The live value of knob `key`. */
export const knob = (key) => values[key] ?? byKey.get(key)?.default

/** A copy of all of them. */
export const knobValues = () => ({ ...values })

/** What `base` of a reward earned in play ('wins', 'xp') comes to now. Never for things bought. */
export const earned = (field, base) => (field === 'wins' ? Math.round(base * knob('winsMultiplier')) : base * knob(`${field}Multiplier`))
