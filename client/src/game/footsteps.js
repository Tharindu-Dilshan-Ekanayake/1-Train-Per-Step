import { sfx } from '../audio/sfx'

/**
 * Your feet, heard: one calm sound (audio/steps.js) for every floor. Yours only: sixteen
 * players' feet at once is just noise.
 */

/** One step is heard every so many metres, or every so many seconds if that's longer. */
const STEP = 2.1
const QUICKEST = 0.24
/** On a long way they fade to this much, over about so many steps; standing still brings them back. */
const FADED = 0.45
const FADE_STEPS = 10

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
  gone += (m.speed * dt) / Math.max(STEP, m.speed * QUICKEST)
  if (gone < 1) return
  // Never quite in time: feet that keep time are a drum.
  gone = -0.2 * Math.random()
  count += 1
  fresh -= fresh / FADE_STEPS
  sfx.step((FADED + (1 - FADED) * fresh) * (count % 2 ? 1 : 0.7))
}
