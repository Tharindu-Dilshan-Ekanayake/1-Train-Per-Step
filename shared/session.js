import { CHANCE_SECONDS, GUIDE_STEPS, STEP_INTERVAL, TREADMILLS, UPGRADES, WHEEL_MS } from './balance.js'
import { earned } from './knobs.js'
import {
  addStrength,
  advanceTutorial,
  applyAdReward,
  applyRebirth,
  applyWin,
  bestTeam,
  buyItem,
  buyProduct,
  claimDaily,
  claimPlaytime,
  createSession,
  guideCaught,
  isTreadmillOpen,
  openEgg,
  payChance,
  spendItem,
  spinWheel,
  stepGain,
  togglePet,
  usePad,
} from './logic.js'
import { applyItem, createRun, RUN_SPEED, secondChance, stepRun, TOP_SPEED, WALK_SPEED } from './run.js'
import { eggAt, inLobby, spotAt, treadmillAt, upgradeAt, winPadAt } from './world.js'

/** Slower than this (m/s) doesn't count as walking. */
const MOVING_SPEED = 1.5
/** Positions arrive ten times a second, not every tick: still walking for this long after one. */
const MOVING_GRACE = 0.35
/** How far off a pad or a stand still counts as at it (network lag). */
const SLACK = 1.6
/** Further ahead of what your legs allow than this (m), and the chaser has you anyway. */
const LEAD = 16

/**
 * One player's game: everything the server decides about them. Transport-agnostic on purpose.
 * The Colyseus room wraps one of these per client; the offline mode wraps one for the local
 * player. Either way the same rules run.
 *
 * Events emitted (type, payload):
 * - 'profile' { profile, session }  full state, after anything structural
 * - 'step'    { gain, strength, from, to, count }  one step's Strength; `from`, `to` levels
 * - 'levels'  { from, to }  levels gained all at once
 * - 'win'     { stage, wins, total, best, upgrade }  a WIN pad paid; you're back in the lobby
 * - 'caught'  { stage, chance }  the chaser has you; `chance`: whether you can still get up
 * - 'chance'  {}  up again; 'home' {}  no: back to the lobby
 * - 'item'    { id }  used on this run
 * - 'pad'     { index, opened }  an upgrade put on
 * - 'egg'     { egg, pet, fresh }
 * - 'spin'    { slot, label }
 * - 'rebirth' { count, rebirths, multiplier, treadmill }
 * - 'reward'  { label }  a chest, gift or ad reward, or something bought, landed
 * - 'refused' { reason, need? }  'wins': `need` more of them; 'double': the purple pad
 *             without x2 Wins
 */
export class PlayerSession {
  /**
   * @param {object} profile normalized profile (see logic.normalizeProfile)
   * @param {{ now: number, emit: (type: string, payload?: object) => void,
   *           getPosition: () => {x: number, y: number, z: number},
   *           rand?: () => number }} options
   */
  constructor(profile, { now, emit, getPosition, rand = Math.random }) {
    this.profile = profile
    this.session = createSession(now)
    this.emit = emit
    this.getPosition = getPosition
    this.rand = rand
    this.dirty = false

    const p = getPosition()
    this.last = { x: p.x, z: p.z }
    /** Seconds since the last real movement, and towards the next step. */
    this.still = Infinity
    this.stepTime = 0
    /** Steps on a treadmill towards the guide's ten. */
    this.guideSteps = 0
    /** The treadmill you're running on, or -1. */
    this.pad = -1
    this.sprint = false
    /** The run you're on (run.js), or null; `down` is how long you've got to get up again. */
    this.run = null
    this.down = 0
    /** How far your legs could have taken you, less how far you've gone. */
    this.lead = 0
    /** Home as far as the game goes; waiting for your position to say so too. */
    this.sentHome = false
    /** The upgrade pad stood on, and whether a closed WIN pad has said why. */
    this.onPad = -1
    this.told = false
    if (!profile.wheelAt) profile.wheelAt = now + WHEEL_MS
  }

  sendProfile() {
    this.dirty = false
    this.emit('profile', { profile: this.profile, session: this.session })
  }

  tutorial(event) {
    if (advanceTutorial(this.profile, event)) this.dirty = true
  }

  // --- Intents ---------------------------------------------------------------------

  /** Dispatches one client message. Unknown types are ignored. */
  handle(type, payload = {}, now) {
    if (!Object.hasOwn(this.handlers, type)) return
    this.handlers[type].call(this, payload || {}, now)
    if (this.dirty) this.sendProfile()
  }

  handlers = {
    /** Got on treadmill `index`. */
    tread({ index }) {
      const i = Number(index)
      if (!TREADMILLS[i] || !isTreadmillOpen(this.profile, i) || this.run) return
      const p = this.getPosition()
      if (treadmillAt(p.x, p.z, SLACK) !== i || this.pad === i) return
      this.pad = i
      this.stepTime = 0
    },

    /** Hopped off. */
    hop() {
      this.pad = -1
    },

    egg({ index }) {
      const p = this.getPosition()
      const i = Number(index)
      if (!inLobby(p.z) || eggAt(p.x, p.z, SLACK) !== i) return
      const result = openEgg(this.profile, i, this.rand)
      if (!result.ok) return this.refuse(result)
      this.dirty = true
      this.emit('egg', result)
      this.tutorial('egg')
    },

    pet({ id }) {
      if (togglePet(this.profile, String(id)).ok) this.dirty = true
    },
    petsBest() {
      this.profile.team = bestTeam(this.profile)
      this.dirty = true
    },

    buyItem({ id }) {
      const p = this.getPosition()
      if (spotAt(p.x, p.z, SLACK) !== 'stall') return
      const result = buyItem(this.profile, String(id))
      if (!result.ok) return this.refuse(result)
      this.dirty = true
      this.emit('bought', { id: result.id })
    },
    /** Which item is in the slot. */
    pick({ id }) {
      if (!this.profile.items[id]) return
      this.profile.item = id
      this.dirty = true
    },
    use() {
      if (!this.run || this.run.caught) return
      const id = spendItem(this.profile)
      if (!id) return
      applyItem(this.run, id, this.getPosition())
      this.dirty = true
      this.emit('item', { id })
    },

    /** The client saw the chaser reach you first. */
    caught() {
      if (this.run && !this.run.caught && this.run.danger > 0.6) this.catch()
    },
    /** Up again, for Wins; or not. */
    chance() {
      if (!this.down) return
      const result = payChance(this.profile, this.run.stage)
      if (!result.ok) return this.refuse(result)
      this.down = 0
      secondChance(this.run)
      this.lead = LEAD
      this.dirty = true
      this.emit('chance', {})
    },
    giveUp() {
      if (this.run) this.goHome()
    },

    buy({ sku }) {
      const result = buyProduct(this.profile, String(sku))
      if (!result.ok) return this.refuse(result)
      this.dirty = true
      this.reward(result)
    },

    rebirth() {
      if (this.run) return
      const result = applyRebirth(this.profile)
      if (!result.ok) return
      this.dirty = true
      this.emit('rebirth', result)
    },

    claimDaily(_payload, now) {
      const p = this.getPosition()
      if (spotAt(p.x, p.z, SLACK) === 'chest') this.reward(claimDaily(this.profile, this.session, now))
    },
    claimPlaytime({ index }, now) {
      this.reward(claimPlaytime(this.profile, this.session, Number(index), now))
    },
    spin(_payload, now) {
      const result = spinWheel(this.profile, this.session, now, this.rand)
      if (!result.ok) return
      this.dirty = true
      this.emit('spin', { slot: result.slot, label: result.label })
      if (result.levels) this.leveled(result.levels)
    },
  }

  // --- Granted by the host, never by a client message --------------------------------

  /** A rewarded ad the host has verified with Bloxity. */
  grantAdReward(placement, now) {
    const result = applyAdReward(this.profile, this.session, placement, now)
    this.reward(result)
    if (this.dirty) this.sendProfile()
    return result
  }

  /** How many Boxity friends are in the room: the host counts them. */
  setFriends(count) {
    if (this.session.friends === count) return
    this.session.friends = count
    this.sendProfile()
  }

  /** Says how many Wins are missing, if that's all that was wrong. */
  refuse({ need }) {
    if (need) this.emit('refused', { reason: 'wins', need })
  }

  reward(result) {
    if (!result?.ok) return
    this.dirty = true
    this.emit('reward', { label: result.label })
    if (result.levels) this.leveled(result.levels)
  }

  leveled({ from, to }) {
    if (to > from) this.emit('levels', { from, to })
  }

  // --- The run ---------------------------------------------------------------------

  catch() {
    const { run } = this
    run.caught = true
    const chance = run.chances === 0
    this.down = chance ? CHANCE_SECONDS + 1 : 0
    this.emit('caught', { stage: run.stage, chance })
    if (!chance) this.goHome()
  }

  /** The run is over without a win. */
  goHome() {
    this.endRun()
    if (guideCaught(this.profile)) this.dirty = true
    this.emit('home', {})
  }

  endRun() {
    this.run = null
    this.down = 0
    this.sentHome = true
  }

  /** Whether the boost is held: the host hears it along with your position. */
  setSprint(held) {
    this.sprint = held
  }

  /** The fastest you could be going now: what the host checks positions against. */
  get topSpeed() {
    if (!this.run) return Math.max(WALK_SPEED, RUN_SPEED)
    return Math.min(TOP_SPEED, Math.max(RUN_SPEED, this.run.speed))
  }

  /** Runs `dt` seconds. */
  tick(dt, now) {
    const { profile } = this
    const p = this.getPosition()
    profile.stats.playtime += dt

    const moved = Math.hypot(p.x - this.last.x, p.z - this.last.z)
    this.last.x = p.x
    this.last.z = p.z
    // Being moved by the game isn't walking.
    this.still = moved > MOVING_SPEED * dt && moved < 8 ? 0 : this.still + dt

    this.tickRun(p, moved, dt, now)
    this.tickSteps(p, dt, now)
    if (inLobby(p.z)) this.tickUpgrades(p)
    if (this.dirty) this.sendProfile()
  }

  tickRun(p, moved, dt, now) {
    if (inLobby(p.z)) {
      this.sentHome = false
      if (this.run && !this.run.caught) this.run = null
      if (!this.run) return
    }
    if (this.sentHome) return
    if (!this.run) {
      this.run = createRun()
      this.lead = LEAD
      this.pad = -1
      this.told = false
      this.tutorial('start')
    }
    const { run } = this
    if (run.caught) {
      this.down -= dt
      if (this.down <= 0) this.goHome()
      return
    }
    stepRun(run, p, this.profile.strength, this.still <= MOVING_GRACE, dt, this.sprint)
    this.lead = Math.min(LEAD, this.lead + run.speed * 1.1 * dt - (moved < 8 ? moved : 0))
    if (run.caught || this.lead < 0) return this.catch()

    const pad = winPadAt(p.x, p.z)
    const closed = Boolean(pad?.double && !this.profile.passes.winsX2)
    if (closed && !this.told) this.emit('refused', { reason: 'double' })
    this.told = closed
    if (!pad || closed) return
    const result = applyWin(this.profile, pad.stage, now, { double: pad.double })
    this.endRun()
    this.dirty = true
    this.tutorial('win')
    this.emit('win', result)
  }

  tickSteps(p, dt, now) {
    let mult = 1
    if (this.pad >= 0) {
      if (treadmillAt(p.x, p.z, SLACK) !== this.pad) {
        this.pad = -1
        return
      }
      mult = TREADMILLS[this.pad].mult
    } else if (this.still > MOVING_GRACE || this.run?.caught) return
    this.stepTime += dt
    while (this.stepTime >= STEP_INTERVAL) {
      this.stepTime -= STEP_INTERVAL
      this.step(mult, now)
    }
  }

  step(mult, now) {
    const { profile } = this
    const gain = earned('xp', stepGain(profile, this.session, now) * mult)
    const { from, to } = addStrength(profile, gain)
    profile.stats.steps += 1
    if (this.pad >= 0 && this.guideSteps < GUIDE_STEPS) this.guideSteps += 1
    this.emit('step', { gain, strength: profile.strength, from, to, count: this.guideSteps })
    if (this.guideSteps >= GUIDE_STEPS) this.tutorial('trained')
  }

  tickUpgrades(p) {
    const at = upgradeAt(p.x, p.z)
    if (at === this.onPad) return
    this.onPad = at
    if (at < 0) return
    const result = usePad(this.profile, at)
    if (!result.ok) return this.refuse(result)
    this.dirty = true
    this.emit('pad', { index: at, opened: result.opened, mult: UPGRADES[at].mult })
    if (at > 0) this.tutorial('upgrade')
  }
}

