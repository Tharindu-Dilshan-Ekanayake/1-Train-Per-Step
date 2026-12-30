import { useEffect, useState } from 'react'

import { WHEEL } from '@shared/balance'
import { formatClock } from '@shared/format'
import { grantLabel } from '@shared/logic'

import { sfx } from '../../audio/sfx'
import { iconUrl } from '../icons'
import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import { ChunkyButton, Label } from '../hud/parts'
import { COLORS, u, um } from '../hud/style'
import useNow from '../useNow'
import Panel from './Panel'

const N = WHEEL.length
const at = (deg, r) => `${(r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(-r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`
/** How long it turns before it stops (ms), and how many times round. */
const SPIN_MS = 3600
const ROUNDS = 5

/** The slices, the first one's middle at the top. */
function Slices({ labels }) {
  return WHEEL.map(({ color, icon, tag }, i) => {
    const mid = (i * 360) / N
    return (
      <g key={i}>
        <path d={`M0 0L${at(mid - 180 / N, 48)}A48 48 0 0 1 ${at(mid + 180 / N, 48)}Z`} fill={color} stroke="#1b1b1f" strokeWidth="1.2" />
        <g transform={`rotate(${mid})`}>
          <image href={iconUrl(icon)} x="-7" y="-42" width="14" height="14" />
          <text className="wheel-words" y="-22.5" textAnchor="middle" fontSize={tag ? 3.9 : 4.1} fill="#fff" stroke="#1b1b1f" strokeWidth="1.1" paintOrder="stroke" strokeLinejoin="round">
            {tag ?? labels[i]}
          </text>
        </g>
      </g>
    )
  })
}

/** What's on it, in words beside it: on a phone they're too small to read on the slices. */
function Prizes({ labels }) {
  return (
    <ul className="wheel-legend">
      {WHEEL.map(({ color, icon, tag }, i) => (
        <li key={i} className="flex items-center" style={{ gap: 5 }}>
          <span style={{ width: 9, height: 9, background: color, border: '1px solid #1b1b1f' }} />
          <img src={iconUrl(icon)} alt="" width="13" height="13" />
          <Label size={24} min={11}>
            {tag ?? labels[i]}
          </Label>
        </li>
      ))}
    </ul>
  )
}

/** A free spin every ten minutes. The server decides where it stops; this only turns there. */
export function WheelPanel() {
  const profile = useGame((s) => s.profile)
  const session = useGame((s) => s.session)
  const spin = useGame((s) => s.spin)
  const setSpin = useGame((s) => s.setSpin)
  const now = useNow(1000)
  const [angle, setAngle] = useState(0)
  const [seen, setSeen] = useState(spin?.id)
  const [won, setWon] = useState(null)
  if (spin && spin.id !== seen) {
    setSeen(spin.id)
    setWon(null)
    setAngle((Math.ceil(angle / 360) + ROUNDS) * 360 - (spin.slot * 360) / N)
  }
  const turning = spin !== null && won === null && spin.id === seen && angle > 0

  useEffect(() => {
    if (!spin) return undefined
    const id = setTimeout(() => {
      sfx.reveal()
      setWon(spin.label)
    }, SPIN_MS)
    return () => clearTimeout(id)
  }, [spin])
  useEffect(() => () => setSpin(null), [setSpin])

  const wait = profile.wheelAt - now
  const labels = WHEEL.map((w) => grantLabel(profile, session, w, now))
  return (
    <Panel
      title="Lucky Wheel" icon="wheel" width={900} tint="96 30 104"
      foot={
        <ChunkyButton onClick={actions.spin} disabled={turning || wait > 0 || !profile.wheelAt} title="Spin" face={wait > 0 || turning ? COLORS.grey : COLORS.green} style={{ minWidth: um(380, 170), height: um(92, 40) }}>
          <Label size={44} min={18}>
            {turning ? 'Good luck!' : wait > 0 ? formatClock(wait) : 'SPIN!'}
          </Label>
        </ChunkyButton>
      }
    >
      <div className="flex flex-col items-center" style={{ gap: u(20) }}>
        <div className="flex items-center justify-center portrait:flex-col" style={{ gap: u(40) }}>
          <div className="wheel-box relative">
            <svg viewBox="-50 -50 100 100" className="h-full w-full" style={{ transform: `rotate(${angle}deg)`, transition: angle ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.1, 1)` : 'none', fontFamily: 'Montserrat, sans-serif' }}>
              <circle r="49" fill="#1b1b1f" />
              <Slices labels={labels} />
              <circle r="7" fill="#ffffff" stroke="#1b1b1f" strokeWidth="2" />
            </svg>
            <svg viewBox="0 0 24 24" className="absolute" style={{ left: '50%', top: '-4%', width: '13%', marginLeft: '-6.5%' }}>
              <path d="M3 2h18L12 22z" fill="#ff3b4a" stroke="#1b1b1f" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
          </div>
          <Prizes labels={labels} />
        </div>
        {won && (
          <Label size={44} min={17} gold>
            You won {won}!
          </Label>
        )}
      </div>
    </Panel>
  )
}

export default WheelPanel
