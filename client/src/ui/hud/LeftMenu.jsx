import { formatNumber } from '@shared/format'
import { rebirthsReady } from '@shared/logic'

import { useGame } from '../../store/game'
import Icon from '../Icon'
import { AlertBadge, ChunkyButton, Label } from './parts'
import { COLORS, PLATE, u, um } from './style'

/** A number with its icon on a see-through plate. */
function Counter({ icon, value, fill }) {
  return (
    <div className="flex items-center" style={{ minWidth: u(190), height: um(60, 24), padding: `0 ${u(18)} 0 ${u(8)}`, gap: u(12), background: PLATE, borderRadius: u(6) }}>
      <Icon name={icon} size={um(50, 20)} />
      {/* Remounted on every change, so each new total pops. */}
      <Label key={value} size={42} min={15} fill={fill} className="pp-bump">
        {value}
      </Label>
    </div>
  )
}

/** A square studded tile with its name along the bottom. */
export function Tile({ icon, label, face, onClick, alert = false, size = 112, children }) {
  return (
    <ChunkyButton onClick={onClick} title={label} face={face} className="flex-col" style={{ width: um(size, 42), height: um(size, 42), paddingBottom: u(2) }}>
      <Icon name={icon} size="60%" />
      <Label size={24} min={9} style={{ marginTop: u(-6) }}>
        {label}
      </Label>
      {alert && <AlertBadge />}
      {children}
    </ChunkyButton>
  )
}

/** The left side of the lobby: your Wins and rebirths over the menu. On a run only the numbers stay. */
export function LeftMenu() {
  const lobby = useGame((s) => s.zone.stage < 0)
  const openPanel = useGame((s) => s.openPanel)
  const rebirthReady = useGame((s) => rebirthsReady(s.profile) > 0)
  const wins = useGame((s) => formatNumber(s.profile.wins))
  const rebirths = useGame((s) => formatNumber(s.profile.rebirths))
  // Nothing in the way of the guide's first steps.
  const early = useGame((s) => !s.profileLoaded || s.profile.tutorialStep < 3)
  return (
    <div className="hud-left pointer-events-none absolute flex flex-col items-start" style={{ gap: u(10) }}>
      <Counter icon="trophy" value={wins} fill="#ffe9b0" />
      <Counter icon="rebirth" value={rebirths} fill="#e6c8ff" />
      {lobby && !early && (
        <div className="grid grid-cols-2" style={{ gap: u(18), marginTop: u(12) }}>
          <Tile icon="pets" label="Pets" face={COLORS.purple} onClick={() => openPanel('pets')} />
          <Tile icon="shop" label="Shop" face={COLORS.blue} onClick={() => openPanel('store')} />
          <Tile icon="teleport" label="Teleport" face={COLORS.red} onClick={() => openPanel('teleport')} />
          <Tile icon="rebirth" label="Rebirth" face={COLORS.yellow} alert={rebirthReady} onClick={() => openPanel('rebirth')} />
        </div>
      )}
    </div>
  )
}

export default LeftMenu
