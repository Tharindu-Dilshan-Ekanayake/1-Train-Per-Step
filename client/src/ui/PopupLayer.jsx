import { useEffect, useRef } from 'react'

import { POPUP_POOL_SIZE, registerPopupElements } from '../game/fx/popups'
import { u } from './hud/style'
import { iconUrl } from './icons'

const SLOTS = Array.from({ length: POPUP_POOL_SIZE }, (_, i) => i)

/**
 * The DOM side of the popup pool: renders the fixed set of elements once and hands
 * them to popups.js, which moves them without React.
 */
export function PopupLayer() {
  const refs = useRef([])

  useEffect(() => {
    registerPopupElements(refs.current)
  }, [])

  return (
    <div className="pp-font pointer-events-none absolute inset-0 z-[15] overflow-hidden">
      {SLOTS.map((i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          className="absolute left-0 top-0 flex items-center whitespace-nowrap"
          // Moved every frame (popups.js): its own layer, and contained, so each move
          // restyles this popup alone rather than invalidating the whole page.
          style={{ display: 'none', fontSize: `max(${u(46)}, 18px)`, willChange: 'transform, opacity', contain: 'layout style' }}
        >
          <img data-popup-icon src={iconUrl('arm')} alt="" style={{ width: '1.15em', height: '1.15em', marginRight: '0.15em' }} />
          <span className="pp-text">
            <span data-popup-text aria-hidden="true" className="pp-text-stroke" style={{ WebkitTextStrokeWidth: '0.22em', WebkitTextStrokeColor: '#1b1b1f', color: '#1b1b1f' }} />
            <span data-popup-text className="pp-text-fill" />
          </span>
        </div>
      ))}
    </div>
  )
}

export default PopupLayer
