import { auraOf, levelOf, TREADMILLS } from '@shared/balance'
import { isTreadmillOpen } from '@shared/logic'
import { eggAt, inLobby, spotAt, stageAt, treadmillAt } from '@shared/world'

import { sfx } from '../audio/sfx'
import { getGame, useGame } from '../store/game'
import { auraNews, lockedPad } from './moments'
import { runtime } from './runtime'

const TICK_MS = 100

/** The parts of your save that show on you. */
function syncProfile(profile) {
  const { person } = runtime.player
  const level = levelOf(profile.strength)
  const aura = auraOf(profile.strength)
  if (level !== person.level) person.bounce = level > person.level && !person.fresh ? 0.6 : 0
  person.level = level
  if (aura !== person.aura) {
    const news = aura > person.aura && getGame().profileLoaded && !person.fresh
    person.aura = aura
    if (news) auraNews(aura)
  }
  person.pets = profile.team
  const open = TREADMILLS.map((_, i) => isTreadmillOpen(profile, i))
  if (open.some((o, i) => o !== getGame().openPads[i])) getGame().setOpenPads(open)
}

/** Writes `value` (0-1) into a bar of the HUD, if it's there and has changed. */
function setBar(name, value) {
  const bar = runtime.bars[name]
  if (!bar) return
  const next = value.toFixed(2)
  if (bar.dataset.at === next) return
  bar.dataset.at = next
  if (name === 'danger') bar.style.opacity = next
  else bar.style.transform = `scaleX(${next})`
}

/**
 * The 10 Hz bridge between the frame-rate world and the UI: which stage, treadmill, egg or
 * stall you're at, your breath and how close the chaser is. This - not the render loop - is
 * what writes them into the store, and only when something actually changed.
 *
 * @returns {() => void} stop
 */
export function startGameTicker() {
  syncProfile(getGame().profile)
  const unsubscribe = useGame.subscribe((state, prev) => {
    if (state.profile !== prev.profile) syncProfile(state.profile)
  })

  const tick = () => {
    const game = getGame()
    const { player, run } = runtime
    const { x, z } = player.position
    const lobby = inLobby(z)
    const free = lobby && player.pad < 0
    const near = free ? treadmillAt(x, z) : -1
    const stage = lobby ? -1 : stageAt(z)
    const egg = free ? eggAt(x, z) : -1
    const spot = free && egg < 0 ? spotAt(x, z) : ''
    const { zone } = game
    if (zone.stage !== stage || zone.pad !== player.pad || zone.near !== near || zone.egg !== egg || zone.spot !== spot) {
      if (near >= 0 && near !== zone.near && !game.openPads[near]) lockedPad(near)
      game.setZone({ stage, pad: player.pad, near, egg, spot })
    }
    if (run) {
      setBar('stamina', run.stamina / run.full)
      if (run.tired !== game.tired) game.setTired(run.tired)
      if (run.danger > 0.25 && !run.caught) sfx.heartbeat(run.danger)
    }
    setBar('danger', run && !run.caught ? Math.min(1, run.danger * 1.25) : 0)
  }

  const id = setInterval(tick, TICK_MS)
  return () => {
    clearInterval(id)
    unsubscribe()
  }
}
