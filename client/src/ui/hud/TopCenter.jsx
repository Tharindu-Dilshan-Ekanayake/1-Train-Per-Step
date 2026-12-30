import { GUIDE_STEPS } from '@shared/balance'

import { guideStep, useGame } from '../../store/game'
import { useTouch } from '../useTouch'
import { EggCard } from './EggCard'
import { KeyCap, Label } from './parts'
import { StageTitle } from './RunBar'
import { PLATE, u, um } from './style'
import useKey from './useKey'

/** What to do next, for new players: yellow words over the bar at the bottom. */
export function Guide() {
  const step = useGame(guideStep)
  const steps = useGame((s) => s.guideSteps)
  const atEgg = useGame((s) => s.zone.egg === 0)
  const caught = useGame((s) => s.caught !== null)
  if (!step || caught) return null
  let { text } = step
  if (step.id === 'train') text = `TRAIN ON A TREADMILL (${Math.min(steps, GUIDE_STEPS)}/${GUIDE_STEPS})`
  else if (step.id === 'egg' && atEgg) text = 'Open it!'
  return (
    <div key={step.id} className="pp-drop pointer-events-none absolute inset-x-0 text-center" style={{ bottom: um(300, 140), padding: '0 16vw' }}>
      <Label size={44} min={16} fill="#fff04a" wrap>
        {text}
      </Label>
    </div>
  )
}

const SPOTS = {
  stall: { title: 'Items', panel: 'items' },
  chest: { title: 'Free Chest', panel: 'daily' },
}

/** "E Open", beside the stall or the chest. */
function Prompt({ spot }) {
  const openPanel = useGame((s) => s.openPanel)
  const touch = useTouch()
  const best = useGame((s) => s.profile.stats.bestStage)
  const at = SPOTS[spot]
  const open = () => at && openPanel(at.panel)
  useKey('KeyE', open)
  if (!at) {
    return (
      <span className="pp-drop" style={{ padding: `${u(14)} ${u(30)}`, background: PLATE, borderRadius: u(12) }}>
        <Label size={32} min={13}>
          {best >= 25 ? 'World 2 is still being built!' : `World 2: reach Stage 25 (you: ${best})`}
        </Label>
      </span>
    )
  }
  return (
    <button type="button" onClick={open} className="pp-btn pp-drop pointer-events-auto flex items-center" style={{ gap: u(20), padding: `${um(14, 7)} ${um(30, 14)}`, background: 'rgba(20, 22, 30, 0.82)', borderRadius: u(16) }}>
      {!touch && <KeyCap>E</KeyCap>}
      <span className="flex flex-col items-start">
        <span style={{ fontSize: um(20, 9), color: '#b8c0d0', lineHeight: 1.1 }}>{at.title}</span>
        <Label size={32} min={14}>
          Open
        </Label>
      </span>
    </button>
  )
}

/** News: gone again in three seconds. */
export function Toast() {
  const toast = useGame((s) => s.toast)
  const clear = useGame((s) => s.clearToast)
  if (!toast) return null
  return (
    <div className="hud-toast pointer-events-none absolute inset-x-0 flex justify-center">
      <span key={toast.id} onAnimationEnd={clear} className="pp-hint text-center" style={{ padding: `${u(8)} ${u(60)}`, background: PLATE, borderRadius: u(10), maxWidth: '86vw' }}>
        <Label size={36} min={14} wrap>
          {toast.text}
        </Label>
      </span>
    </div>
  )
}

/** Everything that hangs from the top of the screen, stacked so nothing overlaps. */
export function TopCenter() {
  const { stage, egg, spot } = useGame((s) => s.zone)
  const quiet = useGame((s) => s.caught !== null || s.win !== null)
  if (quiet) return null
  return (
    <div className="hud-top pointer-events-none absolute inset-x-0 flex flex-col items-center" style={{ gap: u(12) }}>
      {stage >= 0 && <StageTitle stage={stage} />}
      {egg >= 0 && <EggCard key={egg} index={egg} />}
      {spot && <Prompt key={spot} spot={spot} />}
    </div>
  )
}
