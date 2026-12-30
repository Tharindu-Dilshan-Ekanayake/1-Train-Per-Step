import { knob } from './knobs.js'
import { START_Z, STAGES, stageAt } from './world.js'

/**
 * A run up the road: the load on your rope, your stamina and whoever is chasing you. The
 * server decides with it who is caught; the client steps the same thing to show it. Everything
 * is worked out from where the runner is, a step of time at a time.
 */

export const WALK_SPEED = 12.5
export const RUN_SPEED = 17
/** This much faster with the boost held (Shift, or the button), as long as there's stamina. */
export const SPRINT = 1.28
/** Nobody goes faster than this, whatever they use: what the server checks moves against. */
export const TOP_SPEED = RUN_SPEED * 1.75
export const STAMINA = 100
/** Stamina a second: back while you just run, gone while you boost, and gone faster the more too heavy your load is. */
const REFILL = 3.5
const BURN = 5
const HEAVY_BURN = 20
/** Out of it, there has to be this much back before you can boost again. */
const BREATH = 12
/** The chaser sets off this far behind the start line, after a moment. */
const HEAD_START = 24
const WAIT = 1.4
/** It never falls further behind than this. */
const LEASH = 38
/** Its bumper this close to you (m), it has you. */
const REACH = 1.1
/** Between the lobby's treadmills and pads it keeps to the path, this far either side. */
const LANE = 5
/** Closer than this the screen goes red. */
const DANGER = 24
/** A second chance knocks it back this far. */
const CHANCE_BACK = 60

export const chaserSpeed = (stage) => 14.6 + Math.min(1.5, stage * 0.07)

export const createRun = () => ({
  time: 0,
  stage: 0,
  stamina: STAMINA,
  full: STAMINA,
  /** How fast you can go right now. */
  speed: RUN_SPEED,
  /** Boosting right now. */
  boost: false,
  /** Out of breath: no boost for a moment. */
  tired: false,
  /** Where its front bumper is, on the road or off it, and which way it heads. */
  chaser: { x: 0, z: START_Z + HEAD_START, hx: 0, hz: -1, wait: WAIT, stop: 0, slow: 0, dance: 0, mult: 1, far: 0 },
  /** 0 (far off) to 1 (it has you). */
  danger: 0,
  caught: false,
  /** Seconds since it drove into you, once caught (`ram`); 0 before that. */
  hit: 0,
  /** Second chances taken. */
  chances: 0,
  drain: 1,
  load: 1,
  skate: 0,
  chili: 0,
  /** The load was fired ahead, to this z; null while it's on the rope. */
  shot: null,
  /** Left on the road for the chaser: `{ kind: 'sign' | 'gum', x, z }`. */
  trap: null,
})

/** How much of the load at `stage` you can pull: 1 and over is easy. */
export const pullOf = (run, strength) => strength / (STAGES[run.stage].need * run.load)

const gapTo = (c, at) => Math.hypot(at.x - c.x, at.z - c.z)

/** Drives the chaser straight at the runner, wherever that is, for `far` metres and never past them. */
function drive(c, at, far, turn) {
  const dx = at.x - c.x
  const dz = at.z - c.z
  const gap = Math.hypot(dx, dz)
  if (gap < 1e-3) return
  const part = Math.min(1, far / gap)
  c.x += dx * part
  c.z += dz * part
  if (c.z > START_Z + 2) c.x = Math.min(LANE, Math.max(-LANE, c.x))
  const hx = c.hx + (dx / gap - c.hx) * turn
  const hz = c.hz + (dz / gap - c.hz) * turn
  const l = Math.hypot(hx, hz)
  // (Right round through nothing: it keeps its heading this once.)
  if (l < 0.05) return
  c.hx = hx / l
  c.hz = hz / l
}

/** Runs `run` on for `dt` seconds, with the runner at `at` ({ x, z }), `moving` or standing, and holding the boost (`sprint`) or not. */
export function stepRun(run, at, strength, moving, dt, sprint = false) {
  if (run.caught) return run
  const { z } = at
  run.time += dt
  run.stage = Math.max(0, stageAt(z))
  const pull = pullOf(run, strength)
  if (run.shot !== null && z <= run.shot) run.shot = null
  const light = run.shot !== null || run.skate > 0 ? 1 : Math.min(1, pull)

  // The skateboard goes by itself.
  run.boost = sprint && moving && !run.tired && run.skate <= 0
  if (run.boost) run.stamina = Math.max(0, run.stamina - (BURN + HEAVY_BURN * (1 - light)) * (run.drain / knob('gripBoost')) * dt)
  else run.stamina = Math.min(run.full, run.stamina + REFILL * dt)
  if (run.stamina <= 0) run.tired = true
  else if (run.stamina > BREATH) run.tired = false

  let speed = RUN_SPEED * (0.15 + 0.85 * light)
  if (run.skate > 0) speed *= SPRINT * 1.35
  else if (run.boost) speed *= SPRINT
  if (run.skate <= 0 && run.shot !== null) speed *= 1.15
  if (run.chili > 0) speed *= 1 + 0.1 * Math.min(7, Math.floor(8 - run.chili))
  run.speed = Math.min(TOP_SPEED, speed)
  run.skate = Math.max(0, run.skate - dt)
  run.chili = Math.max(0, run.chili - dt)

  const c = run.chaser
  if (c.wait > 0) c.wait -= dt
  else {
    let v = chaserSpeed(run.stage) * c.mult
    if (c.slow > 0) v *= 0.45
    // It dances a second, drives a second.
    if (c.stop > 0 || (c.dance > 0 && Math.floor(c.dance) % 2 === 1)) v = 0
    drive(c, at, v * dt, Math.min(1, 6 * dt))
    c.stop = Math.max(0, c.stop - dt)
    c.slow = Math.max(0, c.slow - dt)
    c.dance = Math.max(0, c.dance - dt)
    c.far = Math.max(0, c.far - 4 * dt)
    drive(c, at, Math.max(0, gapTo(c, at) - LEASH - c.far), 0)
    if (run.trap && c.z <= run.trap.z) {
      if (run.trap.kind === 'sign') c.stop = 2.5
      else c.slow = 8
      run.trap = null
    }
  }
  const gap = gapTo(c, at)
  run.danger = Math.min(1, Math.max(0, 1 - (gap - REACH) / DANGER))
  if (c.wait <= 0 && gap <= REACH) run.caught = true
  return run
}

/**
 * Caught: the chaser comes the last bit and drives into the runner at `at`. True the moment it
 * hits; then it rolls to a stop. Only for show: the client runs it.
 */
export function ram(run, at, dt) {
  const c = run.chaser
  if (run.hit > 0) {
    const roll = 9 * Math.exp(-6 * run.hit) * dt
    run.hit += dt
    c.x += c.hx * roll
    c.z += c.hz * roll
    return false
  }
  const gap = gapTo(c, at)
  drive(c, at, Math.max(0, Math.min(gap - REACH * 0.7, Math.max(30, gap * 8) * dt)), Math.min(1, 12 * dt))
  if (gapTo(c, at) > REACH) return false
  run.hit = dt
  return true
}

/** What each item (balance.js ITEMS) does when it's used at `at` ({ x, z }). */
const EFFECTS = {
  shaker: (run) => {
    run.full = STAMINA * 1.4
    run.stamina = Math.min(run.full, run.stamina + STAMINA * 0.4)
  },
  sweatband: (run) => (run.drain = 0.65),
  chili: (run) => (run.chili = 7),
  sign: (run, { x, z }) => (run.trap = { kind: 'sign', x, z: z + 3 }),
  skateboard: (run) => (run.skate = 9),
  boombox: (run) => (run.chaser.dance = 10),
  balloons: (run) => (run.load = 0.4),
  gum: (run, { x, z }) => (run.trap = { kind: 'gum', x, z: z + 3 }),
  slingshot: (run, { z }) => (run.shot = z - 90),
  extinguisher: (run) => {
    run.chaser.z += 90
    run.chaser.far = 90
  },
  anvil: (run) => (run.chaser.mult = 0.7),
}
export const ITEM_IDS = Object.keys(EFFECTS)
export function applyItem(run, id, at) {
  EFFECTS[id]?.(run, at)
}

/** Back on your feet: the chaser is knocked back and you have your breath again. */
export function secondChance(run) {
  run.caught = false
  run.hit = 0
  run.chances += 1
  run.stamina = run.full
  run.tired = false
  run.danger = 0
  run.chaser.z += CHANCE_BACK
  run.chaser.far = CHANCE_BACK
  run.chaser.wait = 0.8
}
