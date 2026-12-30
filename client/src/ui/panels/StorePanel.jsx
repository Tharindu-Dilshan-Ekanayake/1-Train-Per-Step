import { useState } from 'react'

import { AD_REWARDS, packStrength, PRODUCTS } from '@shared/balance'
import { formatClock, formatNumber } from '@shared/format'

import { isRewardedAvailable, watchRewardedAd } from '../../bloxity/services'
import { useGame } from '../../store/game'
import { BuyButton, ChunkyButton, Label, Price, Wins } from '../hud/parts'
import { COLORS, GRADIENTS, u, um } from '../hud/style'
import Icon from '../Icon'
import StrokeText from '../StrokeText'
import useNow from '../useNow'
import Panel from './Panel'

const SECTIONS = [
  { title: 'Forever', skus: ['strength_x2', 'wins_x2', 'vortex'] },
  { title: 'Strength', skus: ['strength_1', 'strength_2', 'strength_3'] },
]

function Card({ sku }) {
  const { name, blurb, icon, grant, pack } = PRODUCTS[sku]
  const owned = useGame((s) => Boolean(grant && s.profile.passes[grant.pass]))
  const amount = useGame((s) => (pack ? formatNumber(packStrength(pack, s.profile.strength)) : ''))
  return (
    <div className="flex items-center" style={{ padding: u(16), gap: u(16), background: 'rgba(12, 16, 34, 0.55)', border: `${u(4)} solid #1b1b1f`, borderRadius: u(8) }}>
      <Icon name={icon} size={um(100, 38)} />
      <div className="flex min-w-0 flex-1 flex-col" style={{ gap: u(6) }}>
        <Label size={34} min={13}>
          {pack ? `+${amount}` : name}
        </Label>
        <span style={{ fontSize: `max(${u(22)}, 10px)`, lineHeight: 1.2, color: '#d8e6ff' }}>{blurb}</span>
      </div>
      {owned ? (
        <span className="flex items-center" style={{ gap: u(6) }}>
          <Icon name="check" size={um(40, 16)} />
          <Label size={30} min={12} fill="#a8ff5c">
            OWNED
          </Label>
        </span>
      ) : (
        <BuyButton sku={sku} title={`Buy ${name}`} face={COLORS.green} style={{ minWidth: um(160, 70), height: um(76, 34), padding: `0 ${u(16)}` }}>
          <Price sku={sku} size={36} />
        </BuyButton>
      )}
    </div>
  )
}

function Heading({ children }) {
  return (
    <h2 className="m-0" style={{ fontSize: u(42), marginBottom: u(10), fontWeight: 'inherit' }}>
      <StrokeText stroke={u(9)} gradient={GRADIENTS.gold}>
        {children}
      </StrokeText>
    </h2>
  )
}

/** Watch an ad for a few minutes of boost; only where Bloxity has ads to show. */
function AdCard({ placement }) {
  const { label, icon, cooldownMs } = AD_REWARDS[placement]
  const [busy, setBusy] = useState(false)
  const lastAt = useGame((s) => s.session.adAt?.[placement] || 0)
  const now = useNow(1000)
  const wait = lastAt + cooldownMs - now
  const watch = async () => {
    setBusy(true)
    await watchRewardedAd(placement)
    setBusy(false)
  }
  return (
    <ChunkyButton onClick={watch} disabled={busy || wait > 0} title={label} face={COLORS.pink} style={{ padding: u(14), gap: u(14) }}>
      <Icon name={icon} size={u(70)} />
      <span style={{ fontSize: u(32) }}>
        <StrokeText stroke={u(7)}>{wait > 0 ? formatClock(wait) : `FREE ${label}`}</StrokeText>
      </span>
    </ChunkyButton>
  )
}

/** Everything there is to buy, by kind, and the Wins you have to spend. */
export function StorePanel() {
  const wins = useGame((s) => s.profile.wins)
  return (
    <Panel title="Shop" icon="shop" width={1100} tint="46 40 92">
      {/* Clear of the cross in the corner, which is 38 px or more on a phone. */}
      <div className="flex justify-end" style={{ marginTop: u(-20), paddingRight: `max(${u(50)}, 30px)` }}>
        <Wins amount={wins} size={40} plain />
      </div>
      {isRewardedAvailable() && (
        <div className="shop-grid grid" style={{ gap: u(14), marginBottom: u(12) }}>
          {Object.keys(AD_REWARDS).map((placement) => (
            <AdCard key={placement} placement={placement} />
          ))}
        </div>
      )}
      {SECTIONS.map(({ title, skus }) => (
        <section key={title} style={{ marginBottom: u(20) }}>
          <Heading>{title}</Heading>
          <div className="shop-grid grid" style={{ gap: u(14) }}>
            {skus.map((sku) => (
              <Card key={sku} sku={sku} />
            ))}
          </div>
        </section>
      ))}
    </Panel>
  )
}

export default StorePanel
