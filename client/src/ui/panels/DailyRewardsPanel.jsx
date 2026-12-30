import { DAILY_REWARDS, itemById } from '@shared/balance'
import { formatClock, formatNumber } from '@shared/format'
import { dailyStatus, giftOf } from '@shared/logic'

import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import { ChunkyButton, Label } from '../hud/parts'
import { brick, COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import useNow from '../useNow'
import Panel from './Panel'

/** One day's chest: Wins, and whatever comes with them. */
function Day({ index, state, now }) {
  const reward = DAILY_REWARDS[index]
  const profile = useGame((s) => s.profile)
  const session = useGame((s) => s.session)
  const { wins, strength } = giftOf(profile, session, reward, now)
  const last = index === DAILY_REWARDS.length - 1
  const extra = reward.item ? itemById(reward.item).name : reward.boost ? 'x2 Strength' : strength ? `+${formatNumber(strength)}` : ''
  return (
    <div
      className={`pp-studs relative flex flex-col items-center ${last ? 'daily-last' : ''}`}
      style={{ padding: `${u(14)} ${u(4)}`, gap: u(8), ...brick(state === 'ready' ? COLORS.green : last ? COLORS.yellow : COLORS.blue), border: `${u(5)} solid #1b1b1f`, borderRadius: u(8), opacity: state === 'claimed' ? 0.55 : 1 }}
    >
      <Label size={28} min={11}>
        Day {index + 1}
      </Label>
      <Icon name={state === 'claimed' ? 'check' : last ? 'chest' : 'trophy'} size={um(84, 32)} />
      <Label size={30} min={11} fill="#ffe14a">
        +{formatNumber(wins)}
      </Label>
      <span className="flex items-center" style={{ gap: u(4), minHeight: um(34, 14) }}>
        {extra && <Icon name={reward.item ? `item:${reward.item}` : 'arm'} size={um(32, 14)} />}
        <Label size={reward.item || reward.boost ? 18 : 24} min={8} className={reward.item || reward.boost ? 'daily-word' : ''}>
          {extra}
        </Label>
      </span>
    </div>
  )
}

/** The chest in the lobby: once a day, better each day in a row; then round again. */
export function DailyRewardsPanel() {
  const profile = useGame((s) => s.profile)
  const now = useNow(1000)
  const { day, streak, ready, resetsIn } = dailyStatus(profile, now)
  // The seventh opened today: the whole week shows as done until tomorrow.
  const done = !ready && day === 0 && streak > 0 ? DAILY_REWARDS.length : day
  return (
    <Panel
      title="Free Chest"
      icon="chest"
      width={1100}
      foot={
        <>
        <ChunkyButton onClick={actions.claimDaily} disabled={!ready} title="Open the chest" face={ready ? COLORS.green : COLORS.grey} style={{ minWidth: um(480, 210), height: um(96, 42), padding: `0 ${u(20)}` }}>
          <Label size={42} min={17}>
            {ready ? 'OPEN!' : `Next in ${formatClock(resetsIn)}`}
          </Label>
        </ChunkyButton>
        <Label size={24} min={10} fill="#ffc0b8" wrap className="text-center">
          Come back every day: missing one starts again from Day 1
        </Label>
        </>
      }
    >
      <div className="daily-grid grid" style={{ gap: u(14) }}>
        {DAILY_REWARDS.map((_, i) => (
          <Day key={i} index={i} now={now} state={i < done ? 'claimed' : i === day && ready ? 'ready' : 'later'} />
        ))}
      </div>
    </Panel>
  )
}

export default DailyRewardsPanel
