import { useGame } from '../../store/game'
import Icon from '../Icon'
import { Emotes } from './Emotes'
import { FriendBoost } from './FriendBoost'
import LeftMenu from './LeftMenu'
import LevelBar from './LevelBar'
import Moments from './Moments'
import RightMenu from './RightMenu'
import { Danger, RunBar } from './RunBar'
import { BAR, u } from './style'
import { Guide, Toast, TopCenter } from './TopCenter'

/** The cog in the corner. */
function SettingsButton() {
  const openPanel = useGame((s) => s.openPanel)
  return (
    <button
      type="button"
      aria-label="Settings"
      onClick={() => openPanel('settings')}
      className="pp-btn pointer-events-auto absolute flex items-center justify-center rounded-full"
      style={{ right: u(14), top: u(12), width: `max(${u(52)}, 30px)`, height: `max(${u(52)}, 30px)`, background: BAR }}
    >
      <Icon name="settings" size="70%" />
    </button>
  )
}

/** Connecting, reconnecting: a quiet line under the cog. */
function NetStatus() {
  const message = useGame((s) => s.net.message)
  if (!message) return null
  return (
    <div className="pp-font pointer-events-none absolute text-right" style={{ right: `max(${u(80)}, 52px)`, top: u(20), fontSize: `max(${u(26)}, 11px)`, color: '#ffffff', textShadow: '0 1px 2px #000, 0 0 3px #000', maxWidth: '40vw' }}>
      {message}
    </div>
  )
}

/**
 * The heads-up display. In the lobby: Wins and the menu on the left, what's free and worth
 * having on the right, your level along the bottom. On a run: the stage on top, your item and
 * your breath at the bottom.
 *
 * The root ignores pointer events so the canvas and joystick underneath keep working;
 * only the buttons themselves opt back in. It hides behind an egg opening or a rebirth.
 */
export function HUD() {
  const dimmed = useGame((s) => s.hatch !== null || s.reborn !== null)
  const running = useGame((s) => s.zone.stage >= 0)
  const caught = useGame((s) => s.caught !== null)
  return (
    <div className="pp-font pointer-events-none absolute inset-0 z-20 text-white">
      <div className="absolute inset-0" style={{ visibility: dimmed ? 'hidden' : 'visible' }}>
        <Danger />
        <LeftMenu />
        <RightMenu />
        {running ? !caught && <RunBar /> : <LevelBar />}
        <TopCenter />
        <Guide />
        <Toast />
        <FriendBoost />
        <Emotes />
        <SettingsButton />
        <NetStatus />
      </div>
      <Moments />
    </div>
  )
}

export default HUD
