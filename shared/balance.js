import { STAGES } from './world.js'

/**
 * Every number in the game, in one place. The server and the client import the same file, so
 * what the HUD shows is what the server pays.
 *
 * The loop: every step gives Strength -> Strength gives levels, a bigger body and pulls heavier
 * loads -> the road's WIN pads pay Wins -> Wins open upgrade pads (more Strength a step), eggs
 * and items -> 1K Wins rebirth for a multiplier that stays.
 */

export const DAY_MS = 24 * 60 * 60 * 1000
/** The UTC day `now` falls on. */
export const dayNumber = (now) => Math.floor(now / DAY_MS)

// --- Levels -----------------------------------------------------------------------

const FIRST_LEVEL = 5
const LEVEL_GROWTH = 1.35
export const MAX_LEVEL = 200
/** Strength from `level` to the next: 5, 6.8, 9.1, 12.3... */
export const strengthForLevel = (level) => FIRST_LEVEL * LEVEL_GROWTH ** (level - 1)
/** Strength it takes in all to be at `level`. */
export const strengthAtLevel = (level) => (FIRST_LEVEL * (LEVEL_GROWTH ** (level - 1) - 1)) / (LEVEL_GROWTH - 1)
export function levelOf(strength) {
  let level = Math.floor(Math.log(1 + (strength * (LEVEL_GROWTH - 1)) / FIRST_LEVEL) / Math.log(LEVEL_GROWTH)) + 1
  // The logarithm can land a hair to either side of a whole level.
  if (strength >= strengthAtLevel(level + 1)) level += 1
  else if (strength < strengthAtLevel(level)) level -= 1
  return Math.min(MAX_LEVEL, Math.max(1, level))
}

/**
 * How built you are, 0 (skin and bone) to 1 (a mountain of muscle), by level: half of it in
 * the first twenty or so, the other half slowly, past level 100.
 */
export const bulkOf = (level) => {
  const l = Math.max(1, level) - 1
  return 0.55 * (1 - Math.exp(-l / 11)) + 0.45 * (1 - Math.exp(-l / 75))
}
/** And how big all over. */
export const sizeOf = (level) => 1 + 0.45 * (1 - Math.exp(-(Math.max(1, level) - 1) / 70))

/** Auras come from level 2 and change every two levels, each in three forms. */
export const AURA_FORMS = ['', 'Second Form', 'Final Form']
export function auraOf(strength) {
  const level = levelOf(strength)
  if (level < 2) return 0
  const part = level >= MAX_LEVEL ? 0 : (strength - strengthAtLevel(level)) / strengthForLevel(level)
  return 1 + Math.min(MAX_LEVEL, Math.floor((level - 2 + part) * 1.5))
}
/** `aura` (auraOf) as its number, from 1, and its form, 0-2. */
export const auraParts = (aura) => ({ number: Math.floor((aura - 1) / 3) + 1, form: (aura - 1) % 3 })

// --- Strength a step --------------------------------------------------------------

/** Seconds between two steps' Strength while your legs are moving. */
export const STEP_INTERVAL = 0.4
export const STEP_GAIN = 0.5
/** Playing on pays: this much more every so many minutes of a visit, up to `most`. */
export const PLAYTIME_BOOST = { every: 5 * 60 * 1000, add: 0.05, most: 0.5 }
/** For every Boxity friend in the room with you, up to `most`. */
export const FRIEND_BOOST = { each: 0.1, most: 0.5 }

/** The pads along the path, in order. Being on that many Wins opens one; it costs nothing. */
export const UPGRADES = [
  { mult: 1, wins: 0, name: 'Beginner' },
  { mult: 2, wins: 3, name: 'Rookie' },
  { mult: 5, wins: 15, name: 'Athlete' },
  { mult: 15, wins: 50, name: 'Fighter' },
  { mult: 50, wins: 250, name: 'Bodybuilder' },
  { mult: 125, wins: 2.5e3, name: 'Powerlifter' },
  { mult: 300, wins: 15e3, name: 'Strongman' },
  { mult: 750, wins: 100e3, name: 'Champion' },
  { mult: 1.6e3, wins: 500e3, name: 'Gladiator' },
  { mult: 3.2e3, wins: 1.5e6, name: 'Warlord' },
  { mult: 6.5e3, wins: 10e6, name: 'Titan' },
  { mult: 12.5e3, wins: 25e6, name: 'Colossus' },
  { mult: 25e3, wins: 150e6, name: 'Demigod' },
  { mult: 75e3, wins: 400e6, name: 'Olympian' },
  { mult: 250e3, wins: 2.5e9, name: 'Immortal' },
  { mult: 500e3, wins: 6e9, name: 'Legend' },
  { mult: 1e6, wins: 15e9, name: 'Myth' },
  { mult: 2.5e6, wins: 60e9, name: 'Universe' },
]

/** Treadmills, opened by rebirths; the last one by a pass. */
export const TREADMILLS = [
  { mult: 1, rebirths: 0 },
  { mult: 2, rebirths: 1 },
  { mult: 3, rebirths: 8 },
  { mult: 5, rebirths: 50 },
  { mult: 7, rebirths: 300 },
  { mult: 9, rebirths: 4e3 },
  { mult: 15, rebirths: 60e3 },
  { mult: 50, rebirths: 1e6 },
  { mult: 100, pass: 'vortex', sku: 'vortex' },
]

// --- Rebirth ----------------------------------------------------------------------

export const REBIRTH_WINS = 1000
export const rebirthMultiplier = (rebirths) => 1 + Math.max(0, rebirths)

// --- Pets -------------------------------------------------------------------------

export const RARITIES = {
  common: { name: 'Common', color: '#d5dbe6' },
  uncommon: { name: 'Uncommon', color: '#7dea6a' },
  rare: { name: 'Rare', color: '#58b8ff' },
  epic: { name: 'Epic', color: '#c86bff' },
  legendary: { name: 'Legendary', color: '#ffc23a' },
}

/** How likely an egg's four pets are, in order. */
export const EGG_ODDS = [40, 30, 20, 10]
const ODD_RARITY = ['common', 'uncommon', 'rare', 'epic']
/** `bonus`: how much more Strength a step with it at your side. */
const EGG_PLAN = [
  { id: 'meadow', name: 'Meadow Egg', wins: 20, color: '#8ee65a', pets: [['capy', 'Capybara', 0.1], ['bunny', 'Bunny', 0.15], ['puppy', 'Puppy', 0.2], ['fox', 'Fox', 0.35]] },
  { id: 'western', name: 'Western Egg', wins: 250, color: '#e8923a', pets: [['pig', 'Piglet', 0.3], ['calf', 'Calf', 0.4], ['horse', 'Pony', 0.5], ['armadillo', 'Armadillo', 0.8]] },
  { id: 'mushroom', name: 'Mushroom Egg', wins: 5e3, color: '#ee3b3b', pets: [['frog', 'Frog', 0.7], ['mouse', 'Mouse', 0.9], ['turtle', 'Turtle', 1.2], ['toad', 'Toadstool', 1.8]] },
  { id: 'ice', name: 'Ice Egg', wins: 25e3, color: '#6fd6ff', pets: [['penguin', 'Penguin', 1.4], ['seal', 'Seal', 1.8], ['bear', 'Polar Bear', 2.4], ['yeti', 'Yeti', 3.5]] },
  { id: 'candy', name: 'Candy Egg', wins: 50e3, color: '#ff8fd0', pets: [['axolotl', 'Axolotl', 2.2], ['gummy', 'Gummy Bear', 3], ['lamb', 'Cotton Lamb', 4], ['unicorn', 'Unicorn', 6]] },
  { id: 'crystal', name: 'Crystal Egg', wins: 500e3, color: '#9a5bff', pets: [['bat', 'Bat', 4], ['octopus', 'Octopus', 5.5], ['golem', 'Golem', 8], ['dragon', 'Dragon', 12]] },
  { id: 'galaxy', name: 'Galaxy Egg', wins: 50e6, color: '#3246d8', pets: [['alien', 'Alien', 9], ['robot', 'Robot', 13], ['phoenix', 'Phoenix', 20], ['titan', 'Star Titan', 35]] },
]
export const EGGS = EGG_PLAN.map((egg) => ({ ...egg, pets: egg.pets.map(([id]) => id) }))
export const PETS = Object.fromEntries(EGG_PLAN.flatMap((egg, e) => egg.pets.map(([id, name, bonus], i) => [id, { id, name, bonus, egg: e, rarity: e === 6 && i === 3 ? 'legendary' : ODD_RARITY[i] }])))
/** Pets at your side at once, and how many of each kind you can keep. */
export const PET_SLOTS = 3
export const PET_MAX = 99

// --- Items ------------------------------------------------------------------------

/** For one run each, from the stall. What they do is in run.js. */
export const ITEMS = [
  { id: 'shaker', name: 'Protein Shaker', rarity: 'common', wins: 2, line: '40% more stamina for the whole run.' },
  { id: 'sweatband', name: 'Sweatband', rarity: 'common', wins: 5, line: 'Stamina drains 35% slower for the whole run.' },
  { id: 'chili', name: 'Chili Pepper', rarity: 'common', wins: 12, line: 'Heat up: +10% speed every second for 7 s.' },
  { id: 'sign', name: 'Stop Sign', rarity: 'uncommon', wins: 30, line: 'Plant it. The chaser has to stop at it for 2.5 s.' },
  { id: 'skateboard', name: 'Skateboard', rarity: 'uncommon', wins: 75, line: 'Ride 35% faster than sprinting for 9 s. Uses no stamina.' },
  { id: 'boombox', name: 'Boombox', rarity: 'rare', wins: 200, line: 'The chaser keeps stopping to dance for 10 s.' },
  { id: 'balloons', name: 'Bunch of Balloons', rarity: 'rare', wins: 600, line: 'Your load is 60% lighter for the whole run.' },
  { id: 'gum', name: 'Bubble Gum', rarity: 'epic', wins: 1.5e3, line: 'Leave a sticky patch. It slows the chaser by 55% for 8 s.' },
  { id: 'slingshot', name: 'Giant Slingshot', rarity: 'epic', wins: 4e3, line: 'Fires your load ahead. Run free until you reach it.' },
  { id: 'extinguisher', name: 'Fire Extinguisher', rarity: 'epic', wins: 10e3, line: 'Blasts the chaser back 300 studs.' },
  { id: 'anvil', name: 'Giant Anvil', rarity: 'legendary', wins: 30e3, line: 'Lands on the chaser: 30% slower for the whole run.' },
]
export const itemById = (id) => ITEMS.find((i) => i.id === id)
export const ITEM_MAX = 99

// --- Rewards ----------------------------------------------------------------------

/*
 * What's given away is worth `runs` of the best WIN pad you've stood on, and `steps` of
 * your own steps, so a present stays one however far you've got (logic.js giftOf).
 */

/** The chest in the lobby, once a day; missing a day starts the week again. */
export const DAILY_REWARDS = [
  { wins: 5, runs: 2 },
  { runs: 2, steps: 150 },
  { runs: 3, item: 'skateboard' },
  { runs: 4, steps: 300 },
  { runs: 5, item: 'boombox' },
  { runs: 6, boost: 'strength', ms: 15 * 60 * 1000 },
  { runs: 12, item: 'slingshot', steps: 600 },
]

/** The Free Gift: one more every few minutes played this visit. */
export const PLAYTIME_REWARDS = [
  { minutes: 1, icon: 'arm', grant: { steps: 60 } },
  { minutes: 3, icon: 'trophy', grant: { wins: 3, runs: 1 } },
  { minutes: 6, icon: 'arm', label: 'x2 Strength 3 min', grant: { boost: 'strength', ms: 3 * 60 * 1000 } },
  { minutes: 10, icon: 'item:shaker', label: 'Protein Shaker', grant: { item: 'shaker' } },
  { minutes: 15, icon: 'trophy', grant: { runs: 3 } },
  { minutes: 25, icon: 'arm', grant: { steps: 400 } },
  { minutes: 40, icon: 'item:balloons', label: 'Balloons', grant: { item: 'balloons' } },
  { minutes: 60, icon: 'trophy', grant: { runs: 8 } },
]

/** The Wheel: a free spin every so often. `weight` out of 100. */
export const WHEEL_MS = 10 * 60 * 1000
export const WHEEL = [
  { icon: 'arm', color: '#ff5b6e', weight: 26, grant: { steps: 100 } },
  { icon: 'trophy', color: '#ffb02e', weight: 20, grant: { wins: 2, runs: 1 } },
  { icon: 'bolt', color: '#ffe14a', weight: 14, label: 'x2 Strength', grant: { boost: 'strength', ms: 5 * 60 * 1000 } },
  { icon: 'item:shaker', color: '#66db4c', weight: 14, label: 'Shaker', grant: { item: 'shaker' } },
  { icon: 'trophy', color: '#3fd0c9', weight: 10, grant: { runs: 3 } },
  { icon: 'arm', color: '#4ca3f8', weight: 8, grant: { steps: 400 } },
  { icon: 'item:skateboard', color: '#9a6bff', weight: 6, label: 'Skateboard', grant: { item: 'skateboard' } },
  { icon: 'trophy', color: '#ff70c8', weight: 2, tag: 'JACKPOT', grant: { runs: 15 } },
]

// --- For sale ---------------------------------------------------------------------

/** What the shop and the offers sell, by sku. All of it for Wins: nothing costs anything else. */
export const PRODUCTS = {
  strength_x2: { name: 'x2 Strength', blurb: 'Double Strength from every step. Keep it forever!', icon: 'arm', wins: 400, grant: { pass: 'strengthX2' } },
  wins_x2: { name: 'x2 Wins', blurb: 'Opens the purple WIN pads: double Wins, forever', icon: 'trophy', wins: 3e3, grant: { pass: 'winsX2' } },
  vortex: { name: 'x100 Vortex', blurb: 'The Vortex treadmill: a hundred times the Strength', icon: 'treadmill', wins: 25e6, grant: { pass: 'vortex' } },
  strength_1: { name: 'Strength', blurb: 'Strength, right now', icon: 'arm', pack: 1 },
  strength_2: { name: 'Strength', blurb: 'Ten times as much, right now', icon: 'arm', pack: 10 },
  strength_3: { name: 'Strength', blurb: 'A hundred times as much, right now', icon: 'arm', pack: 100 },
}
export const PASSES = ['strengthX2', 'winsX2', 'vortex']

/** The Strength in a pack: 1K, 10K and 100K to begin with, and more as you grow. */
export const packStrength = (pack, strength) => pack * 1e3 * Math.max(1, strength / 400)
/** What pulling `strength` pays: the Wins of the stages either side of it, evenly between. */
function winsAround(strength) {
  let i = 1
  while (i < STAGES.length - 1 && strength > STAGES[i].need) i += 1
  const [a, b] = [STAGES[i - 1], STAGES[i]]
  return a.wins * (b.wins / a.wins) ** (Math.log(Math.max(1, strength) / a.need) / Math.log(b.need / a.need))
}
const tidy = (n) => {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1)
  return Math.round(n / unit) * unit
}
/** What product `sku` costs somebody with `strength`, in Wins. */
export function priceOf(sku, strength) {
  const { wins, pack } = PRODUCTS[sku]
  return wins ?? tidy(4 * winsAround(packStrength(pack, strength)))
}
/** Getting up again after being caught on `stage`. Once a run. */
export const chancePrice = (stage) => Math.max(1, Math.round(STAGES[stage].wins * 0.4))
export const CHANCE_SECONDS = 6

/** Rewarded ads (Bloxity), in the shop. */
export const AD_REWARDS = {
  'xp-boost': { label: 'x2 Strength 3 min', icon: 'arm', grant: { boost: 'strength', ms: 3 * 60 * 1000 }, cooldownMs: 3 * 60 * 1000 },
  'wins-boost': { label: 'x2 Wins 3 min', icon: 'trophy', grant: { boost: 'wins', ms: 3 * 60 * 1000 }, cooldownMs: 3 * 60 * 1000 },
}

// --- Tutorial ---------------------------------------------------------------------

export const GUIDE_STEPS = 10
/** The guide for new players, once. `event` is what completes each step (session.js). */
export const TUTORIAL = [
  { id: 'train', text: 'TRAIN ON A TREADMILL!', event: 'trained' },
  { id: 'start', text: 'Cross the start line to begin a run!', event: 'start' },
  { id: 'run', text: 'RUN! Reach a win pad before the car catches you!', event: 'win' },
  { id: 'egg', text: 'OPEN YOUR FREE EGG!', event: 'egg' },
  { id: 'upgrade', text: 'Step on the upgrade pad for more Strength!', event: 'upgrade' },
]
