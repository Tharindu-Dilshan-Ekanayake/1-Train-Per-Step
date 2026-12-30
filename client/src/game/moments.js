import { AURA_FORMS, auraParts, CHANCE_SECONDS, PRODUCTS, TREADMILLS } from '@shared/balance'
import { formatNumber } from '@shared/format'

import { sfx } from '../audio/sfx'
import { actions } from '../net/actions'
import { getGame } from '../store/game'
import { fadeThrough } from '../ui/fade'
import { playEmote, stopEmote } from './emotes'
import { burst } from './fx/fxQueue'
import { goHome, goTo, runtime } from './runtime'

/**
 * The game's big moments, which move you about: a run beginning, a WIN pad, being caught, and
 * the Teleport menu.
 */

/** How long the trophy and your new total stay up, back in the lobby (ms). */
const WIN_BANNER_MS = 3200

let winTimer = 0
let chanceTimer = 0
let travelling = false

/** Somewhere else behind a white flash, holding still until you're there. */
function travel(go) {
  if (travelling) return
  travelling = true
  runtime.player.frozen = true
  sfx.treadmillStop()
  fadeThrough(() => {
    runtime.run = null
    go()
    runtime.player.frozen = false
    travelling = false
  })
}

/** Over the start line: something starts up behind you. */
export function runStarted() {
  const game = getGame()
  game.closePanel()
  game.setCaught(null)
  sfx.engine()
}

/** A WIN pad paid: a burst of light, and straight back to the lobby with the Wins. */
export function playWin(win) {
  const p = runtime.player.position
  burst({ x: p.x, y: p.y + 1.2, z: p.z, count: 44, palette: 'gold', speed: 7 })
  sfx.trophy()
  clearTimeout(winTimer)
  travel(() => {
    goHome()
    playEmote('flex', { ms: 2400, still: true, quiet: true })
    getGame().setWin({ ...win, id: Date.now() })
    sfx.wins()
    winTimer = setTimeout(() => getGame().setWin(null), WIN_BANNER_MS)
  })
}

/** The chaser drives into you (Player.jsx throws you). */
export function rammed() {
  const p = runtime.player.position
  sfx.splat()
  burst({ x: p.x, y: p.y + 1, z: p.z, count: 26, palette: 'gold', speed: 8 })
}

/** The chaser has you. What comes next is the server's to say. */
export function caught() {
  const { run } = runtime
  if (!run) return
  run.caught = true
  if (getGame().caught) return
  stopEmote()
  getGame().setCaught({ stage: run.stage, chance: false, until: 0 })
}

/** The server's word on it: `chance` when you can still get up again, for Wins. */
export function caughtNews({ stage, chance }) {
  caught()
  clearTimeout(chanceTimer)
  getGame().setCaught({ stage, chance, until: Date.now() + CHANCE_SECONDS * 1000 })
  if (chance) chanceTimer = setTimeout(() => getGame().caught?.chance && actions.giveUp(), CHANCE_SECONDS * 1000)
}

/** Up again, and the chaser thrown back. */
export function secondWind() {
  clearTimeout(chanceTimer)
  getGame().setCaught(null)
  sfx.reveal()
  const p = runtime.player.position
  burst({ x: p.x, y: p.y + 1, z: p.z, count: 30, palette: 'power', speed: 7 })
}

/** Caught for good: home. */
export function sentHome() {
  clearTimeout(chanceTimer)
  setTimeout(() => travel(() => {
    goHome()
    getGame().setCaught(null)
  }), 700)
}

/** By the Teleport menu. */
export function teleport(place) {
  if (runtime.run) return
  getGame().closePanel()
  if (runtime.player.pad >= 0) actions.hop()
  travel(() => goTo(place))
}

/** A new aura, or a new form of the one you have. */
export function auraNews(aura) {
  const { number, form } = auraParts(aura)
  sfx.reveal()
  getGame().showToast(form ? `Aura ${number} evolved: ${AURA_FORMS[form]}!` : `New aura unlocked: Aura ${number}!`)
}

/** Stepped on a treadmill that's still shut. */
export function lockedPad(index) {
  const { rebirths, sku, mult } = TREADMILLS[index]
  sfx.error()
  if (sku) getGame().openPanel('store')
  getGame().showToast(sku ? `The x${mult} treadmill: ${formatNumber(PRODUCTS[sku].wins)} Wins in the Shop!` : `${formatNumber(rebirths)} Rebirth${rebirths > 1 ? 's' : ''} required!`)
}

