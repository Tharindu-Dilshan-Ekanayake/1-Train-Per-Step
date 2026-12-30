import { UPGRADES } from '@shared/balance'
import { formatNumber } from '@shared/format'
import { knobValues, setKnobs } from '@shared/knobs'
import { applyItem, secondChance } from '@shared/run'

import { sfx } from '../audio/sfx'
import { burst, queueStepFx } from '../game/fx/fxQueue'
import { caughtNews, playWin, secondWind, sentHome } from '../game/moments'
import { runtime } from '../game/runtime'
import { getGame } from '../store/game'

/** A point above you. */
const atPlayer = (dy = 1.2) => {
  const p = runtime.player.position
  return { x: p.x, y: p.y + dy, z: p.z }
}

function leveledUp(to) {
  sfx.levelUp()
  queueStepFx({ text: `LEVEL ${to}!`, big: true })
  burst({ ...atPlayer(1.6), count: 20, palette: 'power', speed: 6 })
}

/**
 * Applies one authority event to the client: updates the store and kicks off any
 * visual effect. The same handler serves the Colyseus connection and offline mode.
 */
export function handleServerEvent(type, payload) {
  const game = getGame()
  switch (type) {
    case 'profile':
      game.setProfile(payload.profile, payload.session)
      break

    case 'knobs':
      // What a Boxity event changes: rules here, looks in game/Haze.jsx.
      setKnobs(payload.knobs)
      game.setKnobs(knobValues())
      break

    case 'step': {
      const { gain, strength, from, to, count } = payload
      game.patchProfile({ strength })
      if (count !== game.guideSteps) game.setGuideSteps(count)
      queueStepFx({ text: `+${formatNumber(gain)}` })
      sfx.gain(true)
      if (to > from) leveledUp(to)
      break
    }

    case 'levels':
      leveledUp(payload.to)
      break

    case 'win':
      playWin(payload)
      break

    case 'caught':
      caughtNews(payload)
      break

    case 'chance':
      if (runtime.run) secondChance(runtime.run)
      secondWind()
      break

    case 'home':
      sentHome()
      break

    case 'item':
      if (runtime.run) applyItem(runtime.run, payload.id, runtime.player.position)
      sfx.power()
      burst({ ...atPlayer(1.4), count: 24, palette: 'power', speed: 6 })
      break

    case 'bought':
      sfx.buy()
      break

    case 'pad':
      if (payload.opened) {
        sfx.buy()
        burst({ ...atPlayer(1), count: 40, palette: 'confetti', speed: 8 })
        game.showToast(`Upgrade unlocked! Strength gain x${formatNumber(payload.mult)}`)
      } else {
        sfx.click()
        game.showToast(`${UPGRADES[payload.index].name}: Strength gain x${formatNumber(payload.mult)}`)
      }
      break

    case 'egg':
      sfx.egg()
      game.setHatch({ ...payload, id: Date.now() })
      break

    case 'spin':
      game.setSpin({ ...payload, id: Date.now() })
      break

    case 'rebirth':
      sfx.rebirth()
      game.closePanel()
      game.setReborn(payload)
      burst({ ...atPlayer(2), count: 60, palette: 'confetti', speed: 9 })
      break

    case 'reward':
      // The chest, a gift, a rewarded ad or something bought landed.
      sfx.buy()
      burst({ ...atPlayer(2), count: 40, palette: 'gold', speed: 8 })
      game.showToast(`${payload.label}!`)
      break

    case 'refused':
      sfx.error()
      if (payload.reason === 'wins') game.showToast(`You need ${formatNumber(payload.need)} more Wins!`)
      else if (payload.reason === 'double') game.showToast('Get x2 Wins in the Shop to use this pad!')
      break

    default:
      break
  }
}
