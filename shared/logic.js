import {
  AD_REWARDS,
  chancePrice,
  DAILY_REWARDS,
  DAY_MS,
  dayNumber,
  EGG_ODDS,
  EGGS,
  FRIEND_BOOST,
  ITEM_MAX,
  itemById,
  ITEMS,
  levelOf,
  packStrength,
  PASSES,
  PET_MAX,
  PET_SLOTS,
  PETS,
  PLAYTIME_BOOST,
  PLAYTIME_REWARDS,
  priceOf,
  PRODUCTS,
  REBIRTH_WINS,
  rebirthMultiplier,
  STEP_GAIN,
  TREADMILLS,
  TUTORIAL,
  UPGRADES,
  WHEEL,
  WHEEL_MS,
} from './balance.js'
import { formatNumber } from './format.js'
import { earned, knob } from './knobs.js'
import { STAGES } from './world.js'

/**
 * The rules, as functions over a player's profile (a plain JSON object). Mutating
 * functions change the profile in place and return a small result.
 *
 * `session` is the per-connection state that is never saved.
 */

/** Saves from before version 3 are other games': nothing in them fits this one. */
export const PROFILE_VERSION = 3

export function createProfile(id, name) {
  return {
    v: PROFILE_VERSION,
    id,
    name,
    /** All the Strength since the last rebirth; levels come from it. */
    strength: 0,
    wins: 0,
    rebirths: 0,
    /** The upgrade pad worn, and the best one opened. */
    pad: 0,
    padBest: 0,
    /** How many of each pet, and the ones at your side. */
    pets: {},
    team: [],
    eggs: 0,
    /** How many of each item, and the one in the slot ('' = none). */
    items: {},
    item: '',
    passes: {},
    /** When each boost runs out (ms since 1970). */
    boosts: { strength: 0, wins: 0 },
    /** The daily chest: how many days in a row, and the last one. */
    daily: { streak: 0, day: -1 },
    /** When the next free spin is due; 0 until the first visit sets it. */
    wheelAt: 0,
    tutorialStep: 0,
    /** `bestStage` is how many stages you've stood on the WIN pad of. */
    stats: { totalWins: 0, playtime: 0, steps: 0, clears: 0, bestStage: 0 },
    lastSeen: 0,
  }
}

const whole = (n, min = 0) => (Number.isFinite(n) ? Math.max(min, Math.floor(n)) : min)
const counts = (raw, ids, most) => Object.fromEntries(ids.map((id) => [id, Math.min(most, whole(raw?.[id]))]).filter(([, n]) => n > 0))

/** Fills in anything missing from a partial save. Never throws. */
export function normalizeProfile(raw, id, name) {
  const base = createProfile(id, name)
  if (!raw || typeof raw !== 'object' || raw.v !== PROFILE_VERSION) return base
  const p = { ...base, id, name: name || raw.name || base.name }
  p.strength = Number.isFinite(raw.strength) ? Math.max(0, raw.strength) : 0
  p.wins = whole(raw.wins)
  p.rebirths = whole(raw.rebirths)
  p.padBest = Math.min(UPGRADES.length - 1, whole(raw.padBest))
  p.pad = Math.min(p.padBest, whole(raw.pad))
  p.pets = counts(raw.pets, Object.keys(PETS), PET_MAX)
  p.team = cleanTeam(p, raw.team)
  p.eggs = whole(raw.eggs)
  p.items = counts(raw.items, ITEMS.map((i) => i.id), ITEM_MAX)
  p.item = p.items[raw.item] ? raw.item : (Object.keys(p.items)[0] ?? '')
  p.passes = Object.fromEntries(PASSES.filter((pass) => raw.passes?.[pass] === true).map((pass) => [pass, true]))
  p.boosts = { strength: whole(raw.boosts?.strength), wins: whole(raw.boosts?.wins) }
  p.daily = { streak: whole(raw.daily?.streak), day: Number.isInteger(raw.daily?.day) ? raw.daily.day : -1 }
  p.wheelAt = whole(raw.wheelAt)
  p.stats = Object.fromEntries(Object.keys(base.stats).map((k) => [k, Math.max(0, Number(raw.stats?.[k]) || 0)]))
  p.stats.bestStage = Math.min(STAGES.length, whole(p.stats.bestStage))
  p.tutorialStep = p.rebirths > 0 ? TUTORIAL.length : Math.min(TUTORIAL.length, whole(raw.tutorialStep))
  p.lastSeen = whole(raw.lastSeen)
  return p
}

export function createSession(now) {
  return { start: now, playtimeClaimed: [], adAt: {}, friends: 0 }
}

// --- What a step is worth -------------------------------------------------------------

export const isBoostActive = (profile, kind, now) => (profile.boosts[kind] || 0) > now
export const levelNow = (profile) => levelOf(profile.strength)

export const petBonus = (profile) => profile.team.reduce((sum, id) => sum + PETS[id].bonus, 0)
export const playtimeBoost = (session, now) => Math.min(PLAYTIME_BOOST.most, Math.floor((now - session.start) / PLAYTIME_BOOST.every) * PLAYTIME_BOOST.add)
export const friendBoost = (session) => Math.min(FRIEND_BOOST.most, session.friends * FRIEND_BOOST.each)

/** Strength of one step, before a treadmill's share. */
export function stepGain(profile, session, now) {
  return (
    STEP_GAIN *
    UPGRADES[profile.pad].mult *
    rebirthMultiplier(profile.rebirths) *
    (1 + petBonus(profile)) *
    (1 + playtimeBoost(session, now)) *
    (1 + friendBoost(session)) *
    (profile.passes.strengthX2 ? 2 : 1) *
    (isBoostActive(profile, 'strength', now) ? 2 : 1)
  )
}

/** Adds Strength; returns how much it came to and the level before. */
export function addStrength(profile, amount) {
  const from = levelOf(profile.strength)
  profile.strength += Math.max(0, amount)
  return { gain: amount, from, to: levelOf(profile.strength) }
}

export function isTreadmillOpen(profile, index) {
  const t = TREADMILLS[index]
  if (!t) return false
  return t.pass ? Boolean(profile.passes[t.pass]) : profile.rebirths >= t.rebirths
}

// --- Wins -----------------------------------------------------------------------------

export function addWins(profile, amount) {
  profile.wins += amount
  profile.stats.totalWins += amount
}

/** Pays stage `index`'s WIN pad. */
export function applyWin(profile, index, now, { double = false } = {}) {
  const before = profile.wins
  const wins = earned('wins', STAGES[index].wins * (double ? 2 : 1) * (isBoostActive(profile, 'wins', now) ? 2 : 1))
  addWins(profile, wins)
  profile.stats.clears += 1
  const best = index + 1 > profile.stats.bestStage
  if (best) profile.stats.bestStage = index + 1
  // The best pad these Wins open that the ones before didn't.
  let upgrade = null
  UPGRADES.forEach((u, i) => {
    if (i > profile.padBest && u.wins <= profile.wins && u.wins > before) upgrade = u.name
  })
  return { stage: index, wins, total: profile.wins, best, upgrade }
}

/** Steps on upgrade pad `index`: opens it if you've the Wins, and puts it on. */
export function usePad(profile, index) {
  const pad = UPGRADES[index]
  if (!pad || profile.pad === index) return { ok: false }
  const opened = index > profile.padBest
  if (opened && profile.wins < pad.wins) return { ok: false, need: pad.wins - profile.wins }
  if (opened) profile.padBest = index
  profile.pad = index
  return { ok: true, index, opened }
}

// --- Rebirth ----------------------------------------------------------------------

export const rebirthsReady = (profile) => Math.floor(profile.wins / REBIRTH_WINS)

/** Turns Wins into rebirths, and starts again from skin and bone. Pets, items and passes stay. */
export function applyRebirth(profile) {
  const count = rebirthsReady(profile)
  if (count < 1) return { ok: false }
  const before = profile.rebirths
  profile.rebirths += count
  profile.wins = 0
  profile.strength = 0
  profile.pad = 0
  profile.padBest = 0
  profile.tutorialStep = TUTORIAL.length
  const opened = TREADMILLS.findLast((t) => t.rebirths > before && t.rebirths <= profile.rebirths)
  return { ok: true, count, rebirths: profile.rebirths, multiplier: rebirthMultiplier(profile.rebirths), treadmill: opened?.mult ?? null }
}

// --- Eggs and pets ------------------------------------------------------------------

/** The first egg is on the house. */
export const eggPrice = (profile, index) => (index === 0 && profile.eggs === 0 ? 0 : EGGS[index].wins)

function cleanTeam(profile, raw) {
  const left = { ...profile.pets }
  const team = []
  for (const id of Array.isArray(raw) ? raw : []) {
    if (team.length >= PET_SLOTS || !Object.hasOwn(left, id) || left[id] < 1) continue
    left[id] -= 1
    team.push(id)
  }
  return team
}

/** The best team of what you have. */
export function bestTeam(profile) {
  return Object.entries(profile.pets)
    .flatMap(([id, n]) => Array.from({ length: Math.min(PET_SLOTS, n) }, () => id))
    .sort((a, b) => PETS[b].bonus - PETS[a].bonus)
    .slice(0, PET_SLOTS)
}

export function openEgg(profile, index, rand = Math.random) {
  const egg = EGGS[index]
  if (!egg) return { ok: false }
  const price = eggPrice(profile, index)
  if (profile.wins < price) return { ok: false, need: price - profile.wins }
  profile.wins -= price
  profile.eggs += 1
  let roll = rand() * EGG_ODDS.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < EGG_ODDS.length - 1 && roll >= EGG_ODDS[i]) roll -= EGG_ODDS[i++]
  const pet = egg.pets[i]
  const fresh = !profile.pets[pet]
  profile.pets[pet] = Math.min(PET_MAX, (profile.pets[pet] || 0) + 1)
  profile.team = bestTeam(profile)
  return { ok: true, egg: index, pet, fresh }
}

/** Puts a pet at your side, or sends it home. */
export function togglePet(profile, id) {
  if (!profile.pets[id]) return { ok: false }
  const at = profile.team.indexOf(id)
  if (at >= 0) profile.team.splice(at, 1)
  else {
    if (profile.team.length >= PET_SLOTS) profile.team.pop()
    profile.team.unshift(id)
  }
  return { ok: true }
}

// --- Items --------------------------------------------------------------------------

export function addItem(profile, id) {
  profile.items[id] = Math.min(ITEM_MAX, (profile.items[id] || 0) + 1)
  if (!profile.item) profile.item = id
}

export function buyItem(profile, id) {
  const item = itemById(id)
  if (!item) return { ok: false }
  if (profile.wins < item.wins) return { ok: false, need: item.wins - profile.wins }
  if ((profile.items[id] || 0) >= ITEM_MAX) return { ok: false }
  profile.wins -= item.wins
  addItem(profile, id)
  profile.item = id
  return { ok: true, id }
}

/** Takes the item in the slot out of the bag; the next one you have takes its place. */
export function spendItem(profile) {
  const id = profile.item
  if (!profile.items[id]) return null
  profile.items[id] -= 1
  if (!profile.items[id]) {
    delete profile.items[id]
    profile.item = Object.keys(profile.items)[0] ?? ''
  }
  return id
}

// --- Rewards ----------------------------------------------------------------------

/** What a present of `{ wins, runs, steps }` comes to for you: see balance.js, Rewards. */
export function giftOf(profile, session, { wins = 0, runs = 0, steps = 0 }, now) {
  const best = STAGES[Math.max(0, profile.stats.bestStage - 1)]
  return {
    wins: wins || runs ? earned('wins', Math.max(wins, Math.round(runs * best.wins))) : 0,
    strength: steps ? steps * stepGain(profile, session, now) : 0,
  }
}

/** Applies a present: { wins, runs, steps, boost + ms, item, pass }. Returns what it came to, with a `label`. */
export function applyGrant(profile, session, grant, now) {
  const { wins, strength } = giftOf(profile, session, grant, now)
  const said = []
  const result = { ok: true, wins, levels: null }
  if (grant.pass) profile.passes[grant.pass] = true
  if (wins) {
    addWins(profile, wins)
    said.push(`+${formatNumber(wins)} Wins`)
  }
  if (strength) {
    result.levels = addStrength(profile, strength)
    said.push(`+${formatNumber(strength)} Strength`)
  }
  if (grant.item) {
    addItem(profile, grant.item)
    said.push(itemById(grant.item).name)
  }
  if (grant.boost) {
    profile.boosts[grant.boost] = Math.max(profile.boosts[grant.boost] || 0, now) + grant.ms
    said.push(`x2 ${grant.boost === 'wins' ? 'Wins' : 'Strength'} ${Math.round(grant.ms / 60000)} min`)
  }
  result.label = said.join(', ')
  return result
}

/** Where the daily chest stands: `day` (0-6) is the one to open next, `ready` whether it's due. */
export function dailyStatus(profile, now) {
  const today = dayNumber(now)
  const { streak, day } = profile.daily
  const claimed = day >= today - 1 ? streak : 0
  return { day: claimed % DAILY_REWARDS.length, streak: claimed, ready: day < today, resetsIn: (today + 1) * DAY_MS - now }
}

export function claimDaily(profile, session, now) {
  const status = dailyStatus(profile, now)
  if (!status.ready) return { ok: false }
  const result = applyGrant(profile, session, DAILY_REWARDS[status.day], now)
  profile.daily = { streak: status.streak + 1, day: dayNumber(now) }
  return { ...result, day: status.day }
}

/** What a present says on it. */
export function grantLabel(profile, session, { label, grant }, now) {
  if (label) return label
  const { wins, strength } = giftOf(profile, session, grant, now)
  return wins ? `${formatNumber(wins)} Win${wins === 1 ? '' : 's'}` : `${formatNumber(strength)} Strength`
}

export function playtimeStatus(session, now) {
  const minutes = (now - session.start) / 60000
  return PLAYTIME_REWARDS.map((reward, index) => {
    if (session.playtimeClaimed.includes(index)) return { index, state: 'claimed' }
    if (minutes >= reward.minutes) return { index, state: 'ready' }
    return { index, state: 'locked', unlocksIn: (reward.minutes - minutes) * 60000 }
  })
}

export function claimPlaytime(profile, session, index, now) {
  if (playtimeStatus(session, now)[index]?.state !== 'ready') return { ok: false }
  session.playtimeClaimed.push(index)
  return applyGrant(profile, session, PLAYTIME_REWARDS[index].grant, now)
}

/** Spins the wheel if it's due: `slot` is where it stops. */
export function spinWheel(profile, session, now, rand = Math.random) {
  if (now < profile.wheelAt || !profile.wheelAt) return { ok: false }
  profile.wheelAt = now + WHEEL_MS / knob('bubbleRush')
  let roll = rand() * WHEEL.reduce((sum, w) => sum + w.weight, 0)
  const slot = Math.max(0, WHEEL.findIndex((w) => (roll -= w.weight) < 0))
  return { ...applyGrant(profile, session, WHEEL[slot].grant, now), slot }
}

/** Buys product `sku` with Wins. `need` is how many are missing, when that's what's wrong. */
export function buyProduct(profile, sku) {
  if (!Object.hasOwn(PRODUCTS, sku)) return { ok: false }
  const { name, grant, pack } = PRODUCTS[sku]
  if (grant && profile.passes[grant.pass]) return { ok: false }
  const price = priceOf(sku, profile.strength)
  if (profile.wins < price) return { ok: false, need: price - profile.wins }
  profile.wins -= price
  if (grant) profile.passes[grant.pass] = true
  // Bought, not earned: no event makes more of it.
  const levels = pack ? addStrength(profile, packStrength(pack, profile.strength)) : null
  return { ok: true, levels, label: pack ? `+${formatNumber(levels.gain)} Strength` : name }
}

/** Pays for getting up again on `stage`. */
export function payChance(profile, stage) {
  const price = chancePrice(stage)
  if (profile.wins < price) return { ok: false, need: price - profile.wins }
  profile.wins -= price
  return { ok: true }
}

/** A rewarded ad's prize for `placement`, if it's off cooldown (`session.adAt`). */
export function applyAdReward(profile, session, placement, now) {
  if (!Object.hasOwn(AD_REWARDS, placement)) return { ok: false }
  const reward = AD_REWARDS[placement]
  if (now - (session.adAt[placement] || 0) < reward.cooldownMs) return { ok: false }
  session.adAt[placement] = now
  return { ...applyGrant(profile, session, reward.grant, now), placement, label: reward.label }
}

// --- Tutorial ---------------------------------------------------------------------

export const guideDone = (profile) => profile.tutorialStep >= TUTORIAL.length

/**
 * Moves the guide on if `event` is what it's waiting for, or what a later step would be:
 * it never asks for what's been done. ('start' only in its turn: it comes round every run.)
 */
export function advanceTutorial(profile, event) {
  const at = TUTORIAL.findIndex((step, i) => i >= profile.tutorialStep && step.event === event)
  if (at < 0 || (event === 'start' && at > profile.tutorialStep)) return false
  profile.tutorialStep = at + 1
  return true
}

/** Caught in the middle of the guide: back to the start line. */
export function guideCaught(profile) {
  if (TUTORIAL[profile.tutorialStep]?.id !== 'run') return false
  profile.tutorialStep -= 1
  return true
}
