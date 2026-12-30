import { useEffect, useState } from 'react'

import { EGG_ODDS, EGGS, PETS, RARITIES } from '@shared/balance'
import { eggPrice } from '@shared/logic'

import { actions } from '../../net/actions'
import { guideOver, useGame } from '../../store/game'
import Icon from '../Icon'
import { useTouch } from '../useTouch'
import { ChunkyButton, KeyCap, Label, Wins } from './parts'
import { brick, COLORS, PLATE, u, um } from './style'
import useKey from './useKey'

/** Auto opens another one this long after the last has been shown (ms). */
const AUTO_MS = 350

/** The egg you're standing at: who may be in it, how likely, and what it costs. */
export function EggCard({ index }) {
  const egg = EGGS[index]
  const price = useGame((s) => eggPrice(s.profile, index))
  const enough = useGame((s) => s.profile.wins >= price)
  const known = useGame((s) => s.profile.pets)
  const busy = useGame((s) => s.hatch !== null || s.panel !== null)
  const guided = useGame((s) => !guideOver(s))
  const [auto, setAuto] = useState(false)
  const touch = useTouch()
  if (auto && !enough) setAuto(false)
  const open = () => !busy && actions.egg(index)
  const toggle = () => setAuto(!auto && enough)
  useKey('KeyE', open)
  useKey('KeyR', toggle)

  useEffect(() => {
    if (!auto || busy) return undefined
    const id = setTimeout(() => actions.egg(index), AUTO_MS)
    return () => clearTimeout(id)
  }, [auto, busy, index])

  if (busy) return null
  return (
    <div className="pp-drop flex flex-col items-center" style={{ gap: u(12), padding: `${u(12)} ${u(20)} ${u(18)}`, background: PLATE, borderRadius: u(12) }}>
      <Label size={34} min={14}>
        {egg.name}
      </Label>
      <div className="flex" style={{ gap: u(10) }}>
        {egg.pets.map((id, i) => (
          <span key={id} className="pp-studs flex flex-col items-center justify-end" style={{ width: um(86, 40), height: um(92, 44), ...brick(RARITIES[PETS[id].rarity].color), border: `${u(4)} solid #1b1b1f`, borderRadius: u(6) }}>
            {/* In the dark until you've had one. */}
            <Icon name={`pet:${id}`} size="68%" style={known[id] ? undefined : { filter: 'brightness(0)', opacity: 0.8 }} />
            <Label size={20} min={9}>
              {EGG_ODDS[i]}%
            </Label>
          </span>
        ))}
      </div>
      <div className="flex" style={{ gap: u(14) }}>
        <ChunkyButton onClick={open} title={`Open ${egg.name}`} face={enough ? COLORS.green : COLORS.grey} style={{ minWidth: um(180, 84), height: um(64, 32), gap: u(12), padding: `0 ${u(14)}` }}>
          {!touch && <KeyCap size={32}>E</KeyCap>}
          {price ? <Wins amount={price} size={32} /> : <Label size={34}>FREE!</Label>}
        </ChunkyButton>
        {!guided && (
          <ChunkyButton onClick={toggle} title="Open one after another" face={auto ? COLORS.red : COLORS.green} style={{ minWidth: um(150, 70), height: um(64, 32), gap: u(12), padding: `0 ${u(14)}` }}>
            {!touch && <KeyCap size={32}>R</KeyCap>}
            <Label size={32} min={12}>
              {auto ? 'Stop' : 'Auto'}
            </Label>
          </ChunkyButton>
        )}
      </div>
    </div>
  )
}
