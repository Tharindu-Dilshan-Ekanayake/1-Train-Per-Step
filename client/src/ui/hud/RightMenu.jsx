import { formatClock } from '@shared/format'
import { playtimeBoost, playtimeStatus } from '@shared/logic'

import { guideOver, useGame } from '../../store/game'
import Icon from '../Icon'
import useNow from '../useNow'
import { useTouch } from '../useTouch'
import { Tile } from './LeftMenu'
import { BuyButton, Label, Price } from './parts'
import { COLORS, u, um } from './style'

/** Tiles whose labels count down; the only part of the menu that ticks. */
function TimedTiles() {
  const session = useGame((s) => s.session)
  const wheelAt = useGame((s) => s.profile.wheelAt)
  const openPanel = useGame((s) => s.openPanel)
  const now = useNow(1000)
  const gift = playtimeStatus(session, now).some((g) => g.state === 'ready')
  const due = wheelAt > 0 && now >= wheelAt
  return (
    <div className="flex items-start" style={{ gap: u(16) }}>
      <Tile icon="gift" label="Free Gift" face={COLORS.blue} size={100} alert={gift} onClick={() => openPanel('gifts')} />
      <span className="flex flex-col items-center">
        <Tile icon="wheel" label="Wheel" face={COLORS.pink} size={100} alert={due} onClick={() => openPanel('wheel')} />
        <Label size={24} min={10} style={{ marginTop: u(12) }}>
          {due ? 'SPIN!' : formatClock(Math.max(0, wheelAt - now))}
        </Label>
      </span>
    </div>
  )
}

/** How much more a step pays for playing on. */
function Stopwatch() {
  const session = useGame((s) => s.session)
  const now = useNow(5000)
  const touch = useTouch()
  return (
    <div className={`hud-clock pointer-events-none absolute flex flex-col items-center ${touch ? 'hud-clock-touch' : ''}`}>
      <Icon name="clock" size={um(66, 28)} />
      <Label size={28} min={11} style={{ marginTop: u(-10) }}>
        x{(1 + playtimeBoost(session, now)).toFixed(2)}
      </Label>
    </div>
  )
}

/** The right side of the lobby: double Strength, free things, and the stopwatch in the corner. */
export function RightMenu() {
  const shown = useGame((s) => s.zone.stage < 0 && guideOver(s))
  const doubled = useGame((s) => Boolean(s.profile.passes.strengthX2))
  if (!shown) return null
  return (
    <>
      <div className="hud-right pointer-events-none absolute flex flex-col items-end" style={{ gap: u(18) }}>
        {!doubled && (
          <span className="flex flex-col items-center">
            <Label size={20} min={9} fill="#ffe14a">
              Keep it forever!
            </Label>
            <BuyButton sku="strength_x2" title="x2 Strength" rainbow style={{ width: um(222, 92), height: um(58, 26) }}>
              <Label size={33} min={12} className="relative">
                x2 Strength
              </Label>
            </BuyButton>
            <span className="flex" style={{ marginTop: u(12) }}>
              <Price sku="strength_x2" size={28} />
            </span>
          </span>
        )}
        <TimedTiles />
      </div>
      <Stopwatch />
    </>
  )
}

export default RightMenu
