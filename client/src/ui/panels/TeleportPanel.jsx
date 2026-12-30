import { TELEPORTS } from '@shared/world'

import { teleport } from '../../game/moments'
import { ChunkyButton, Label } from '../hud/parts'
import { COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import Panel from './Panel'

const LOOKS = {
  start: ['bolt', COLORS.orange],
  train: ['treadmill', COLORS.blue],
  upgrades: ['arm', COLORS.red],
  eggs: ['egg:0', COLORS.purple],
  items: ['item:shaker', COLORS.green],
}

/** Straight to anywhere in the lobby. */
export function TeleportPanel() {
  return (
    <Panel title="Teleport" icon="teleport" width={760} tint="112 30 40">
      <div className="flex flex-col" style={{ gap: u(16) }}>
        {TELEPORTS.map((place) => {
          const [icon, face] = LOOKS[place.id]
          return (
            <ChunkyButton key={place.id} onClick={() => teleport(place)} title={place.name} face={face} style={{ height: um(96, 42), justifyContent: 'flex-start', gap: u(24), paddingLeft: u(24) }}>
              <Icon name={icon} size={um(72, 30)} />
              <Label size={42} min={16}>
                {place.name}
              </Label>
            </ChunkyButton>
          )
        })}
      </div>
    </Panel>
  )
}

export default TeleportPanel
