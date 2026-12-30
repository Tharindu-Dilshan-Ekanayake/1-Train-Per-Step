import { sfx } from '../audio/sfx'
import { RUN_SPEED, WALK_SPEED } from '@shared/run'

/**
 * Your feet, heard: one calm sound (audio/steps.js) for every floor, lighter when you run.
 * Yours only: sixteen players' feet at once is just noise.
 */

/** Seconds from one step to the next: this long standing nearly still, less for every m/s, never under the last. */
const SLOWEST = 0.44
const PER_SPEED = 0.0088
const QUICKEST = 0.25
/** Faster than this is running. */
const RUNNING = (WALK_SPEED + RUN_SPEED) / 2
/** On a long way they fade to this much, over about so many steps; standing still brings them back. */
const FADED = 0.6
const FADE_STEPS = 14

/** How far towards the next step; how many so far; and how rested your ears are (0-1). */
let gone = 0
let count = 0
let fresh = 1

/** After every step of your mover `m` (shared/mover.js), `dt` seconds long. */
export function footsteps(m, dt) {
  if (!m.ground) {
    // The first one comes soon after landing.
    gone = 0.6
    return
  }
  if (m.speed < 0.5) {
    fresh = Math.min(1, fresh + dt)
    return
  }
  gone += dt / Math.max(QUICKEST, SLOWEST - m.speed * PER_SPEED)
  if (gone < 1) return
  // Never quite in time: feet that keep time are a drum.
  gone = -0.15 * Math.random()
  count += 1
  fresh -= fresh / FADE_STEPS
  sfx.step((FADED + (1 - FADED) * fresh) * (count % 2 ? 1 : 0.78), m.speed > RUNNING)
}
