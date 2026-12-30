import { priceOf } from '@shared/balance'
import { formatNumber } from '@shared/format'

import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import Icon from '../Icon'
import StrokeText from '../StrokeText'
import { brick, COLORS, GRADIENTS, RAINBOW, u, um } from './style'

/** Red circular "!" attention badge. */
export function AlertBadge({ size = 38, style }) {
  return (
    <span
      className="pointer-events-none absolute flex items-center justify-center rounded-full"
      style={{ width: u(size), height: u(size), background: '#ee2436', boxShadow: `0 0 0 ${u(4)} #1b1b1f`, fontSize: u(size * 0.7), top: u(-12), right: u(-12), ...style }}
    >
      <StrokeText stroke={u(4)}>!</StrokeText>
    </span>
  )
}

/** A key to press, on a white cap. */
export function KeyCap({ children, size = 40 }) {
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: um(size, 18), height: um(size, 18), borderRadius: u(8), background: '#ffffff', color: '#1b1b1f', fontSize: um(size * 0.68, 12), lineHeight: 1 }}>
      {children}
    </span>
  )
}

/** An amount of Wins with its trophy; golden once you have that many (`need`). */
export function Wins({ amount, size = 34, plain = false }) {
  const enough = useGame((s) => s.profile.wins >= amount)
  return (
    <span className="inline-flex items-center" style={{ gap: u(size * 0.16), fontSize: um(size, 11), lineHeight: 1 }}>
      <Icon name="trophy" size="1.15em" />
      <StrokeText stroke="0.24em" fill={plain || enough ? '#ffe14a' : '#ffffff'}>
        {formatNumber(amount)}
      </StrokeText>
    </span>
  )
}

/** What `sku` costs you now. */
export function Price({ sku, size = 34 }) {
  const price = useGame((s) => priceOf(sku, s.profile.strength))
  return <Wins amount={price} size={size} />
}

/** The colours of the rainbow side by side, filling what they're put in. */
export function Rainbow() {
  return (
    <span aria-hidden="true" className="absolute inset-0 flex overflow-hidden" style={{ borderRadius: 'inherit' }}>
      {RAINBOW.map((c) => (
        <span key={c} className="h-full flex-1" style={{ background: c }} />
      ))}
    </span>
  )
}

/**
 * The game's studded toy-brick button: a flat bright face with a light top edge, a black
 * outline, and a dark lip it presses down into (see .pp-chunky). Children are centred.
 */
export function ChunkyButton({ onClick, face = COLORS.blue, rainbow = false, className = '', style, children, disabled, title, radius = 6, border = 4 }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`pp-btn pp-chunky pointer-events-auto relative flex items-center justify-center ${className}`}
      style={{ ...brick(face), borderRadius: u(radius), border: `${u(border)} solid #1b1b1f`, ...style }}
    >
      {rainbow && <Rainbow />}
      {children}
    </button>
  )
}

/** A button that buys `sku` with Wins; short of them, the server says how many are missing. */
export function BuyButton({ sku, ...props }) {
  return <ChunkyButton onClick={() => actions.buy(sku)} {...props} />
}

/** White words with a black line round them, `size` reference pixels and never under `min` real ones. */
export function Label({ size = 30, min = 11, children, fill, gold = false, wrap = false, className, style }) {
  return (
    <span className={className} style={{ fontSize: um(size, min), lineHeight: 1.1, ...style }}>
      <StrokeText stroke="0.22em" fill={fill} gradient={gold ? GRADIENTS.gold : undefined} style={wrap ? { whiteSpace: 'normal' } : undefined}>
        {children}
      </StrokeText>
    </span>
  )
}
