import { useEffect, useRef } from 'react'

import { itemById } from '@shared/balance'
import { formatNumber } from '@shared/format'
import { STAGES } from '@shared/world'

import { runtime } from '../../game/runtime'
import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import Icon from '../Icon'
import { useTouch } from '../useTouch'
import { KeyCap, Label } from './parts'
import { PLATE, u, um } from './style'
import useKey from './useKey'

/** Which stage you're in and what its load takes. */
export function StageTitle({ stage }) {
  const { name, need } = STAGES[stage]
  const enough = useGame((s) => s.profile.strength >= need)
  return (
    <div className="flex flex-col items-center" style={{ gap: u(8) }}>
      <span className="pp-drop flex" key={stage} style={{ padding: `${u(8)} ${u(40)}`, background: PLATE, borderRadius: u(40) }}>
        <Label size={36} min={14}>
          Stage {stage + 1}: {name}
        </Label>
      </span>
      <span className="flex items-center" style={{ gap: u(8) }}>
        <Label size={26} min={11}>
          Strength Required:
        </Label>
        <Icon name="arm" size={um(32, 14)} />
        <Label size={28} min={12} fill={enough ? '#6dff5a' : '#ff6a5a'}>
          {formatNumber(need)}
        </Label>
      </span>
    </div>
  )
}

/** The item in your slot: Q, or a tap, uses it. */
function ItemSlot() {
  const item = useGame((s) => itemById(s.profile.item))
  const count = useGame((s) => s.profile.items[s.profile.item] ?? 0)
  const touch = useTouch()
  const use = () => item && !runtime.run?.caught && actions.use()
  useKey('KeyQ', use)
  return (
    <button type="button" onClick={use} aria-label={item ? `Use ${item.name}` : 'No item'} className="pp-btn pointer-events-auto relative flex flex-col items-center justify-center" style={{ width: um(112, 54), height: um(112, 54), background: PLATE, border: `${u(4)} solid #1b1b1f`, borderRadius: u(8) }}>
      <Icon name={item ? `item:${item.id}` : 'plus'} size={item ? '66%' : '42%'} />
      <Label size={20} min={9}>
        {item ? `x${count}` : 'No item'}
      </Label>
      {!touch && (
        <span className="absolute" style={{ left: u(5), top: u(5) }}>
          <KeyCap size={24}>Q</KeyCap>
        </span>
      )}
    </button>
  )
}

/** The bottom of the screen on a run: your item over the green bar of breath the boost runs on, which the ticker moves. */
export function RunBar() {
  const bar = useRef(null)
  const tired = useGame((s) => s.tired)
  // Boosting or not, a load like this gets you caught.
  const heavy = useGame((s) => s.zone.stage >= 0 && s.profile.strength < STAGES[s.zone.stage].need * (s.tired ? 1 : 0.7))
  const touch = useTouch()
  useEffect(() => {
    runtime.bars.stamina = bar.current
    return () => {
      runtime.bars.stamina = null
    }
  }, [])
  return (
    <div className="hud-bottom pointer-events-none absolute flex flex-col items-center" style={{ gap: u(14) }}>
      {heavy && (
        <Label size={40} min={15} fill="#ff6a5a" className="pp-breathe">
          Too heavy! Train more Strength!
        </Label>
      )}
      <ItemSlot />
      <div className="relative overflow-hidden" style={{ width: `min(${u(560)}, 60vw)`, height: um(56, 22), background: '#4a6272', border: `${u(5)} solid #1b2a38` }}>
        <div ref={bar} className="absolute inset-0 origin-left" style={{ background: tired ? '#ff6a4a' : '#62d858', transition: 'transform 0.12s linear' }} />
        <span className="absolute flex items-center" style={{ left: u(8), top: 0, bottom: 0 }}>
          <Icon name="bolt" size={um(44, 18)} />
        </span>
        {!touch && (
          <span className="absolute flex items-center" style={{ right: u(10), top: 0, bottom: 0, gap: u(8) }}>
            <span style={{ padding: `${u(3)} ${u(10)}`, borderRadius: u(6), background: '#ffffff', color: '#1b1b1f', fontSize: um(24, 11), lineHeight: 1.1 }}>SHIFT</span>
            <Label size={26} min={11}>
              Boost
            </Label>
          </span>
        )}
      </div>
    </div>
  )
}

/** The whole screen turning red as the chaser comes close; the ticker sets how much. */
export function Danger() {
  const ref = useRef(null)
  useEffect(() => {
    runtime.bars.danger = ref.current
    return () => {
      runtime.bars.danger = null
    }
  }, [])
  return <div ref={ref} className="pointer-events-none absolute inset-0" style={{ background: 'rgba(255, 24, 24, 0.42)', opacity: 0, transition: 'opacity 0.12s linear' }} />
}
