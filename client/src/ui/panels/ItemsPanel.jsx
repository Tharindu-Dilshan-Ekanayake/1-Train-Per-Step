import { useCallback, useEffect, useState } from 'react'

import { ITEMS, RARITIES } from '@shared/balance'

import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import { ChunkyButton, Label, Wins } from '../hud/parts'
import { brick, COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import useKey from '../hud/useKey'

const WOOD = '#6a3a14'
const GREEN = '#1c8a2c'

/** An arrow at either end of the counter. */
function Turn({ side, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={side < 0 ? 'Previous item' : 'Next item'} className="pp-btn flex shrink-0">
      <Icon name="arrow" size={um(130, 46)} style={side > 0 ? { transform: 'scaleX(-1)' } : undefined} />
    </button>
  )
}

/** The item stall, right up at its counter: one thing at a time, its neighbours to either side. */
export function ItemsPanel() {
  const close = useGame((s) => s.closePanel)
  const items = useGame((s) => s.profile.items)
  const held = useGame((s) => s.profile.item)
  const wins = useGame((s) => s.profile.wins)
  const [index, setIndex] = useState(0)
  const turn = useCallback((by) => setIndex((i) => (i + by + ITEMS.length) % ITEMS.length), [])
  const back = useCallback(() => turn(-1), [turn])
  const on = useCallback(() => turn(1), [turn])
  useKey('ArrowLeft', back)
  useKey('ArrowRight', on)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const item = ITEMS[index]
  const rarity = RARITIES[item.rarity]
  const owned = items[item.id] ?? 0
  const enough = wins >= item.wins
  const beside = (by) => ITEMS[(index + by + ITEMS.length) % ITEMS.length].id
  return (
    <div className="pp-font pp-panel-in pointer-events-auto absolute inset-0 z-40 flex flex-col" style={{ backgroundColor: '#8ad8a0' }}>
      {/* The awning and the sign. */}
      <div className="flex" style={{ height: '3%' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="flex-1" style={{ background: i % 2 ? '#f4f8f4' : '#23b83a' }} />
        ))}
      </div>
      <div className="pp-studs relative flex items-center justify-center" style={{ height: '17%', ...brick(GREEN), borderBottom: `${u(6)} solid #0e4a18` }}>
        <span className="pp-studs flex items-center justify-center" style={{ width: um(430, 170), height: um(96, 38), ...brick('#ffc42e'), border: `${u(5)} solid #7a5208` }}>
          <Label size={58} min={22}>
            ITEMS
          </Label>
        </span>
        <ChunkyButton onClick={close} title="Close" face={COLORS.red} style={{ position: 'absolute', right: um(60, 12), width: um(104, 42), height: um(104, 42) }}>
          <Icon name="close" size="62%" />
        </ChunkyButton>
      </div>
      <div className="relative flex min-h-0 flex-1 items-stretch">
        <span className="pp-studs" style={{ width: '6%', ...brick('#5a2f10') }} />
        <div className="flex min-w-0 flex-1 items-center justify-between" style={{ background: 'rgba(40, 90, 50, 0.45)', padding: `0 ${u(20)}` }}>
          <Turn side={-1} onClick={back} />
          <Icon name={`item:${beside(-1)}`} size="min(12vw, 16dvh)" style={{ opacity: 0.75 }} />
          <span key={item.id} className="pp-pop-in flex">
            <Icon name={`item:${item.id}`} size="min(30vw, 36dvh)" className="pp-turn" />
          </span>
          <Icon name={`item:${beside(1)}`} size="min(12vw, 16dvh)" style={{ opacity: 0.75 }} />
          <Turn side={1} onClick={on} />
        </div>
        <span className="pp-studs" style={{ width: '6%', ...brick('#5a2f10') }} />
      </div>
      <div className="pp-studs" style={{ height: '3%', ...brick(WOOD), borderTop: `${u(5)} solid #3a1e08` }} />
      <div className="pp-studs flex flex-col items-center justify-evenly text-center" style={{ height: '44%', ...brick(GREEN), padding: `${u(10)} 6vw ${u(20)}` }}>
        <Label size={70} min={24}>
          {item.name}
        </Label>
        <Label size={34} min={13} fill={rarity.color}>
          {rarity.name}
        </Label>
        <Label size={42} min={15} fill="#ffd84a" wrap>
          {item.line}
        </Label>
        <Label size={34} min={13}>
          Owned: {owned}
        </Label>
        <div className="flex" style={{ gap: u(20) }}>
          <ChunkyButton onClick={() => actions.buyItem(item.id)} title={`Buy ${item.name}`} face={enough ? COLORS.green : '#3a5a34'} style={{ minWidth: um(420, 170), height: um(112, 44), gap: u(16), padding: `0 ${u(20)}` }}>
            <Label size={enough ? 54 : 40} min={enough ? 20 : 15}>
              {enough ? 'BUY' : 'Not enough Wins'}
            </Label>
            {enough && <Wins amount={item.wins} size={52} plain />}
          </ChunkyButton>
          {owned > 0 && (
            <ChunkyButton onClick={() => actions.pick(item.id)} disabled={held === item.id} title={`Take ${item.name}`} face={held === item.id ? COLORS.grey : COLORS.blue} style={{ minWidth: um(260, 110), height: um(112, 44), padding: `0 ${u(16)}` }}>
              <Label size={38} min={15}>
                {held === item.id ? 'In your slot' : 'Take it'}
              </Label>
            </ChunkyButton>
          )}
        </div>
        {!enough && <Wins amount={item.wins} size={34} />}
      </div>
    </div>
  )
}

export default ItemsPanel
