import { PET_SLOTS, PETS, RARITIES } from '@shared/balance'
import { petBonus } from '@shared/logic'

import { actions } from '../../net/actions'
import { useGame } from '../../store/game'
import { ChunkyButton, Label } from '../hud/parts'
import { brick, COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import Panel from './Panel'

/** One kind of pet you have: a tap puts it at your side or sends it home. */
function Pet({ id, have, worn }) {
  const { name, bonus, rarity } = PETS[id]
  return (
    <button
      type="button"
      onClick={() => actions.pet(id)}
      title={worn ? `Send ${name} home` : `Take ${name} along`}
      className="pp-btn pp-studs relative flex flex-col items-center"
      style={{ padding: `${u(10)} ${u(4)}`, gap: u(4), ...brick(RARITIES[rarity].color), border: `${u(worn ? 8 : 4)} solid ${worn ? '#ffffff' : '#1b1b1f'}`, borderRadius: u(8) }}
    >
      <Icon name={`pet:${id}`} size={um(104, 42)} />
      <Label size={22} min={9}>
        {name}
      </Label>
      <Label size={26} min={10} fill="#ffe14a">
        +{Math.round(bonus * 100)}%
      </Label>
      {have > 1 && (
        <Label size={24} min={10} className="absolute" style={{ right: u(8), top: u(6) }}>
          x{have}
        </Label>
      )}
      {worn > 0 && (
        <span className="absolute" style={{ left: u(4), top: u(4) }}>
          <Icon name="check" size={um(36, 16)} />
        </span>
      )}
    </button>
  )
}

/** Your pets: up to three walk with you, and each makes your steps worth more. */
export function PetsPanel() {
  const pets = useGame((s) => s.profile.pets)
  const team = useGame((s) => s.profile.team)
  const bonus = useGame((s) => Math.round(petBonus(s.profile) * 100))
  const list = Object.keys(pets).sort((a, b) => PETS[b].bonus - PETS[a].bonus)
  return (
    <Panel title="Pets" icon="pets" width={1040} tint="74 34 118">
      <div className="flex flex-wrap items-center justify-between" style={{ gap: u(16), marginBottom: u(18), paddingRight: `max(${u(40)}, 26px)` }}>
        <Label size={34} min={13}>
          With you: {team.length}/{PET_SLOTS}
        </Label>
        <Label size={34} min={13} fill="#ffb84a">
          +{bonus}% Strength
        </Label>
        <ChunkyButton onClick={actions.petsBest} disabled={!list.length} title="Equip the best" face={COLORS.green} style={{ height: um(66, 30), padding: `0 ${u(24)}` }}>
          <Label size={30} min={12}>
            Equip best
          </Label>
        </ChunkyButton>
      </div>
      {list.length ? (
        <div className="pet-grid grid" style={{ gap: u(14) }}>
          {list.map((id) => (
            <Pet key={id} id={id} have={pets[id]} worn={team.filter((t) => t === id).length} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center" style={{ gap: u(14), padding: u(30) }}>
          <Icon name="egg:0" size={um(150, 60)} />
          <Label size={34} min={13} wrap className="text-center">
            No pets yet. Open an egg at the end of the lobby!
          </Label>
        </div>
      )}
    </Panel>
  )
}

export default PetsPanel
