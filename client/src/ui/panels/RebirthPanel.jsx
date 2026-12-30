import { REBIRTH_WINS, rebirthMultiplier, TREADMILLS } from '@shared/balance'
import { formatMultiplier, formatNumber } from '@shared/format'
import { rebirthsReady } from '@shared/logic'

import { sfx } from '../../audio/sfx'
import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import { ChunkyButton, Label } from '../hud/parts'
import { brick, COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import Panel from './Panel'

function Side({ title, face, rebirths }) {
  return (
    <span className="pp-studs flex flex-1 flex-col items-center" style={{ padding: `${u(18)} ${u(8)}`, gap: u(10), ...brick(face), border: `${u(5)} solid #1b1b1f`, borderRadius: u(8) }}>
      <Label size={30} min={12}>
        {title}
      </Label>
      <span className="flex items-center" style={{ gap: u(10) }}>
        <Icon name="rebirth" size={um(56, 22)} />
        <Label size={46} min={17}>
          {formatNumber(rebirths)}
        </Label>
      </span>
      <Label size={36} min={13} fill="#ffe14a">
        {formatMultiplier(rebirthMultiplier(rebirths))} Strength
      </Label>
    </span>
  )
}

/** Trade every thousand Wins for a rebirth: more Strength from every step, forever. */
export function RebirthPanel() {
  const rebirths = useGame((s) => s.profile.rebirths)
  const wins = useGame((s) => s.profile.wins)
  const count = useGame((s) => rebirthsReady(s.profile))
  const next = TREADMILLS.find((t) => t.rebirths > rebirths)
  return (
    <Panel
      title="Rebirth" icon="rebirth" width={900} tint="122 28 84"
      foot={
        <ChunkyButton onClick={count ? actions.rebirth : sfx.error} title="Rebirth" face={count ? COLORS.green : COLORS.grey} style={{ minWidth: um(420, 190), height: um(100, 42), padding: `0 ${u(24)}` }}>
          <Label size={46} min={18}>
            {count > 1 ? `REBIRTH x${formatNumber(count)}!` : count ? 'REBIRTH!' : 'Not enough Wins'}
          </Label>
        </ChunkyButton>
      }
    >
      <div className="flex flex-col items-center" style={{ gap: u(20) }}>
        <div className="flex w-full items-center" style={{ gap: u(22) }}>
          <Side title="Now" face={COLORS.blue} rebirths={rebirths} />
          <Icon name="arrow" size={um(64, 24)} style={{ transform: 'scaleX(-1)' }} />
          <Side title="After" face={COLORS.pink} rebirths={rebirths + Math.max(1, count)} />
        </div>
        <Label size={30} min={12} wrap className="text-center">
          Every {formatNumber(REBIRTH_WINS)} Wins is 1 rebirth. Your Strength, Wins and upgrades start again; pets, items and passes stay.
        </Label>
        {next && (
          <Label size={28} min={11} fill="#8dff7a">
            {formatNumber(next.rebirths)} Rebirth{next.rebirths === 1 ? '' : 's'}: x{next.mult} treadmill
          </Label>
        )}
        <div className="relative w-full overflow-hidden" style={{ height: um(62, 26), background: COLORS.slate, border: `${u(5)} solid #1b2a38` }}>
          <div className="absolute inset-0 origin-left" style={{ transform: `scaleX(${Math.min(1, wins / REBIRTH_WINS)})`, background: COLORS.orange }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <Label size={32} min={13}>
              {formatNumber(wins)}/{formatNumber(REBIRTH_WINS)} Wins
            </Label>
          </div>
        </div>
      </div>
    </Panel>
  )
}

export default RebirthPanel
