import { useEffect, useState } from 'react'

import { chancePrice, CHANCE_SECONDS, EGGS, PETS, RARITIES } from '@shared/balance'
import { formatMultiplier, formatNumber } from '@shared/format'

import { sfx } from '../../audio/sfx'
import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import Icon from '../Icon'
import StrokeText from '../StrokeText'
import { ChunkyButton, Label, Wins } from './parts'
import { Rays } from './Rays'
import { COLORS, GRADIENTS, u, um } from './style'

const RAIN = Array.from({ length: 16 }, (_, i) => ({ left: `${(i * 41.3 + 4) % 100}%`, delay: `${(i % 7) * 0.13}s`, time: `${1.5 + (i % 4) * 0.35}s`, size: 46 + (i % 4) * 16 }))

/** Back in the lobby: what the WIN pad paid, and what that opens. */
function WinTotal({ win }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {RAIN.map((r, i) => (
        <span key={i} className="pp-confetti absolute" style={{ left: r.left, top: '-14%', animationDelay: r.delay, animationDuration: r.time }}>
          <Icon name="trophy" size={um(r.size, 20)} />
        </span>
      ))}
      <div className="pp-result-in absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '26%', gap: u(10) }}>
        <Label size={110} min={38} gold>
          +{formatNumber(win.wins)} WIN{win.wins === 1 ? '' : 'S'}!
        </Label>
        {win.best && (
          <Label size={48} min={18}>
            New best: Stage {win.stage + 1}
          </Label>
        )}
        {win.upgrade && (
          <Label size={40} min={15} fill="#7dff5a" wrap style={{ padding: '0 8vw' }}>
            You can equip the {win.upgrade} upgrade!
          </Label>
        )}
      </div>
    </div>
  )
}

/** Caught: get up again for a few Wins, within a few seconds. */
function Caught({ caught }) {
  const price = chancePrice(caught.stage)
  const enough = useGame((s) => s.profile.wins >= price)
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end" style={{ background: 'rgba(255, 24, 24, 0.4)', paddingBottom: um(220, 96), gap: u(20) }}>
      <span className="pp-pop-in absolute" style={{ top: '24%' }}>
        <Label size={150} min={52} fill="#ff4a4a">
          CAUGHT!
        </Label>
      </span>
      {/* A moment later: first you see it hit you. */}
      {caught.chance && (
        <div className="pp-drop flex flex-col items-center" style={{ gap: u(20), animationDelay: '0.65s', animationFillMode: 'backwards' }}>
          <ChunkyButton onClick={actions.chance} title="Second chance" face={enough ? COLORS.green : COLORS.grey} border={8} className="flex-col" style={{ width: `min(${um(540, 236)}, 88vw)`, padding: `${um(18, 9)} ${u(30)} ${um(20, 10)}`, gap: u(10) }}>
            <Label size={52} min={22}>
              KEEP RUNNING!
            </Label>
            <span className="flex items-center" style={{ gap: u(12) }}>
              <Label size={28} min={12}>
                Second Chance
              </Label>
              <Wins amount={price} size={30} />
            </span>
            <span className="relative block w-full overflow-hidden" style={{ height: um(30, 12), background: '#4a7a8a', border: `${u(3)} solid #1b2a38` }}>
              <span className="pp-timer absolute inset-0 origin-left" style={{ background: '#ffffff', animationDuration: `${CHANCE_SECONDS}s` }} />
            </span>
          </ChunkyButton>
          <button type="button" onClick={actions.giveUp} className="pp-btn pointer-events-auto" style={{ padding: `${u(8)} ${u(30)}` }}>
            <Label size={34} min={15}>
              No thanks
            </Label>
          </button>
        </div>
      )}
    </div>
  )
}

/** How long the egg shakes, and how long the pet then stays (ms). */
const SHAKE_MS = 1100
const SHOW_MS = 1900

/** An egg opening: it shakes, light bursts out, and there's your pet. */
function Hatch({ hatch }) {
  const [out, setOut] = useState(false)
  const setHatch = useGame((s) => s.setHatch)
  const pet = PETS[hatch.pet]
  const rarity = RARITIES[pet.rarity]
  useEffect(() => {
    const show = setTimeout(() => {
      setOut(true)
      sfx.reveal()
    }, SHAKE_MS)
    const close = setTimeout(() => setHatch(null), SHAKE_MS + SHOW_MS)
    return () => {
      clearTimeout(show)
      clearTimeout(close)
    }
  }, [setHatch])
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center" style={{ background: 'rgba(12, 14, 24, 0.62)', gap: u(18) }} onPointerDown={() => out && setHatch(null)}>
      <span className="relative flex items-center justify-center" style={{ width: `min(${u(460)}, 52vh)`, height: `min(${u(460)}, 52vh)` }}>
        <Rays size={`min(${u(1100)}, 120vh)`} color={out ? rarity.color : EGGS[hatch.egg].color} />
        <span key={out ? 'pet' : 'egg'} className={`relative flex ${out ? 'pp-pop-in' : 'pp-shake'}`} style={{ width: '88%', height: '88%' }}>
          <Icon name={out ? `pet:${hatch.pet}` : `egg:${hatch.egg}`} size="100%" />
        </span>
      </span>
      <span className="flex flex-col items-center" style={{ visibility: out ? 'visible' : 'hidden', gap: u(4) }}>
        <Label size={72} min={28}>
          {pet.name}
          {hatch.fresh ? ' (NEW!)' : ''}
        </Label>
        <Label size={44} min={17} fill={rarity.color}>
          {rarity.name}
        </Label>
        <Label size={40} min={16} fill="#ffb84a">
          +{Math.round(pet.bonus * 100)}% Strength
        </Label>
      </span>
    </div>
  )
}

/** Closes on a click anywhere or a key, but not by the one that opened it. */
function useDismiss(close) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), 700)
    return () => clearTimeout(id)
  }, [])
  useEffect(() => {
    if (!armed) return undefined
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [armed, close])
  return armed ? close : undefined
}

const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37.7) % 100}%`,
  color: ['#ff4f80', '#ffd21f', '#5be03a', '#4fb4ff', '#d99bff', '#ffffff'][i % 6],
  delay: `${(i % 9) * 0.17}s`,
  time: `${2.2 + (i % 5) * 0.4}s`,
}))

function Reborn({ rebirths, multiplier, treadmill }) {
  const setReborn = useGame((s) => s.setReborn)
  const dismiss = useDismiss(() => setReborn(null))
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden" style={{ gap: u(16), background: 'rgba(16, 14, 26, 0.68)' }} onPointerDown={dismiss}>
      {CONFETTI.map((c, i) => (
        <span key={i} className="pp-confetti absolute" style={{ left: c.left, top: '-4%', width: u(16), height: u(26), background: c.color, animationDelay: c.delay, animationDuration: c.time }} />
      ))}
      <span className="pp-pop-in" style={{ fontSize: `min(${u(124)}, 14vw)`, lineHeight: 1 }}>
        <StrokeText stroke="0.16em" gradient={GRADIENTS.gold}>
          REBIRTH!
        </StrokeText>
      </span>
      <span className="relative flex items-center justify-center" style={{ width: u(320), height: u(300) }}>
        <Rays size={u(560)} color="rgba(255, 120, 200, 0.75)" />
        <Icon name="rebirth" size={u(280)} className="relative" />
      </span>
      <Label size={60} min={22} fill="#ffb0e0">
        {formatNumber(rebirths)} Rebirth{rebirths === 1 ? '' : 's'}
      </Label>
      <Label size={52} min={19}>
        {formatMultiplier(multiplier)} Strength from every step, forever!
      </Label>
      {treadmill && (
        <Label size={48} min={18} fill="#7dff5a">
          x{treadmill} treadmill unlocked!
        </Label>
      )}
      <Label size={34} min={14} className="pp-breathe">
        Click anywhere to continue
      </Label>
    </div>
  )
}

/** The full-screen moments, one at a time. */
export function Moments() {
  const win = useGame((s) => s.win)
  const caught = useGame((s) => s.caught)
  const hatch = useGame((s) => s.hatch)
  const reborn = useGame((s) => s.reborn)
  return (
    <>
      {win && <WinTotal key={win.id} win={win} />}
      {caught && <Caught caught={caught} />}
      {hatch && <Hatch key={hatch.id} hatch={hatch} />}
      {reborn && <Reborn {...reborn} />}
    </>
  )
}

export default Moments
