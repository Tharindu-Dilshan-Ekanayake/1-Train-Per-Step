/**
 * Plays the game the way somebody sensible would and prints how long everything takes.
 *   node scripts/balance-sim.mjs [hours]
 * Trains until the next stage is within reach, runs for Wins, steps on every pad it opens,
 * opens eggs, and rebirths once that pays.
 */
import { EGGS, levelOf, PRODUCTS, TREADMILLS, TUTORIAL, UPGRADES } from '../shared/balance.js'
import { formatDuration, formatNumber } from '../shared/format.js'
import { applyRebirth, buyProduct, eggPrice, isTreadmillOpen, openEgg, rebirthsReady, stepGain, usePad } from '../shared/logic.js'
import { STAGES } from '../shared/world.js'
import { play } from '../server/test/player.js'

const HOURS = Number(process.argv[2]) || 12
/** Seconds lost to walking about between things. */
const WALK = 8
const g = play((p) => (p.tutorialStep = TUTORIAL.length))
const p = g.profile
let t = 0
const say = (what) => console.log(`${formatDuration(t * 1000).padStart(8)}  level ${String(levelOf(p.strength)).padStart(3)}  ${formatNumber(p.strength).padStart(6)} Strength  ${formatNumber(p.wins).padStart(6)} Wins  ${what}`)

/** Seconds a run to stage `i` takes. */
const runTime = (i) => -STAGES[i].z1 / 17 + 6
const mill = () => TREADMILLS.findLast((_, i) => isTreadmillOpen(p, i)).mult
let best = -1
while (t < HOURS * 3600) {
  const rate = (stepGain(p, g.session.session, g.now()) * mill()) / 0.4
  // The furthest stage clear with a little over; train for the next if that's soon.
  let reach = STAGES.findLastIndex((s) => s.need <= p.strength * 1.15)
  const next = STAGES[reach + 1]
  const wait = next ? (next.need / 1.15 - p.strength) / rate : Infinity
  if (reach < 0 || wait < Math.max(40, runTime(reach) * 1.2)) {
    p.strength += rate * wait
    t += wait + WALK
    reach += 1
  }
  p.wins += STAGES[reach].wins
  p.strength += (rate / mill()) * runTime(reach)
  t += runTime(reach) + WALK
  p.stats.bestStage = Math.max(p.stats.bestStage, reach + 1)
  if (reach > best) {
    best = reach
    say(`Stage ${reach + 1}: ${STAGES[reach].name}`)
  }
  const pad = UPGRADES.findLastIndex((u) => u.wins <= p.wins)
  if (pad > p.pad && usePad(p, pad).ok) {
    t += WALK
    say(`pad x${formatNumber(UPGRADES[pad].mult)}`)
  }
  for (const sku of ['strength_x2', 'vortex']) if (p.wins > PRODUCTS[sku].wins * 2.5 && buyProduct(p, sku).ok) say(PRODUCTS[sku].name)
  const egg = EGGS.findLastIndex((_, i) => eggPrice(p, i) < p.wins / 8)
  if (egg >= 0 && !Object.keys(p.pets).some((id) => EGGS[egg].pets.indexOf(id) >= 1)) openEgg(p, egg)
  // Rebirth when it at least doubles the multiplier.
  const ready = rebirthsReady(p)
  if (ready >= Math.max(8, 1.5 * (1 + p.rebirths))) {
    const { rebirths } = applyRebirth(p)
    t += 30
    say(`rebirth, ${formatNumber(rebirths)} in all`)
  }
}
say('the end')
