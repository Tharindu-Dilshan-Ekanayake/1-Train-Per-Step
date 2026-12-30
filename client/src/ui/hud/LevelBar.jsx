import { levelOf, MAX_LEVEL, packStrength, PRODUCTS, strengthAtLevel, strengthForLevel } from '@shared/balance'
import { formatNumber } from '@shared/format'

import { guideOver, useGame } from '../../store/game'
import Icon from '../Icon'
import { BuyButton, ChunkyButton, Label, Price } from './parts'
import { COLORS, u, um } from './style'

function Bar() {
  const strength = useGame((s) => s.profile.strength)
  const level = levelOf(strength)
  const have = strength - strengthAtLevel(level)
  const need = strengthForLevel(level)
  const full = level >= MAX_LEVEL
  return (
    <div style={{ width: `min(${u(700)}, 92vw)` }}>
      <div className="flex items-end justify-between" style={{ padding: `0 ${u(4)} ${u(6)}` }}>
        <Label size={33} min={13} fill="#cfe6f6">
          Level {level}
        </Label>
        <Label size={33} min={13} fill="#ffb02e" style={{ marginRight: '16%' }}>
          Strength: {formatNumber(strength)}
        </Label>
      </div>
      <div className="relative overflow-hidden" style={{ height: um(66, 26), background: COLORS.slate, border: `${u(5)} solid #1b2a38` }}>
        <div className="absolute inset-0 origin-left" style={{ transform: `scaleX(${full ? 1 : Math.min(1, have / need)})`, transition: 'transform 0.2s ease-out', background: COLORS.orange }} />
        <div className="absolute inset-0 flex items-center justify-between" style={{ padding: `0 ${u(22)} 0 ${u(6)}` }}>
          <Icon name="arm" size={um(52, 21)} />
          <Label size={32} min={13}>
            {full ? 'MAX' : `${formatNumber(have)}/${formatNumber(need)}`}
          </Label>
        </div>
      </div>
    </div>
  )
}

const PACKS = [
  { sku: 'strength_1', face: COLORS.pink, grow: 1 },
  { sku: 'strength_2', face: COLORS.purple, grow: 1 },
  { sku: 'strength_3', rainbow: true, grow: 1.5 },
]

function Pack({ sku, face, rainbow, grow }) {
  const amount = useGame((s) => formatNumber(packStrength(PRODUCTS[sku].pack, s.profile.strength)))
  return (
    <BuyButton sku={sku} title={`+${amount} Strength`} face={face} rainbow={rainbow} className="flex-col" style={{ flex: grow, height: um(76, 34), minWidth: 0 }}>
      <Label size={23} min={8} className="relative">
        +{amount} Strength
      </Label>
      <span className="relative flex">
        <Price sku={sku} size={22} />
      </span>
    </BuyButton>
  )
}

/** The bottom of the screen in the lobby: your level, the way to the next one, and Strength for sale. */
export function LevelBar() {
  const selling = useGame(guideOver)
  const running = useGame((s) => s.zone.pad >= 0)
  const setMiniGame = useGame((s) => s.setMiniGame)
  return (
    <div className="hud-bottom pointer-events-none absolute flex flex-col items-center" style={{ gap: u(12) }}>
      {running && selling && (
        <ChunkyButton onClick={() => setMiniGame('menu')} title="Mini games" face={COLORS.pink} style={{ height: um(66, 30), padding: `0 ${u(34)}`, marginBottom: u(6) }}>
          <Label size={32} min={13}>
            MINI GAMES
          </Label>
        </ChunkyButton>
      )}
      <Bar />
      {selling && (
        <div className="flex" style={{ gap: u(14), width: `min(${u(700)}, 92vw)` }}>
          {PACKS.map((pack) => (
            <Pack key={pack.sku} {...pack} />
          ))}
        </div>
      )}
    </div>
  )
}

export default LevelBar
