import { lazy, Suspense } from 'react'

import { useGame } from '../../store/game'
import ErrorBoundary from '../ErrorBoundary'
import Panel from './Panel'
import { loadMiniGames, PANEL_LOADERS } from './panelLoaders'

const PANELS = Object.fromEntries(Object.entries(PANEL_LOADERS).map(([id, load]) => [id, lazy(load)]))
const MiniGames = lazy(loadMiniGames)

/** A panel whose code couldn't be downloaded says so; the game carries on underneath. */
function Unavailable() {
  return (
    <Panel title="Oops!" width={700}>
      <p className="m-0 text-center" style={{ color: '#ffffff', fontSize: 'max(14px, calc(var(--px) * 32))' }}>
        This couldn&apos;t be loaded. Check your connection and refresh the page.
      </p>
    </Panel>
  )
}

/** Mounts whichever modal panel is open, only one at a time; and the mini game you play while you train. */
export function Panels() {
  const panel = useGame((s) => s.panel)
  const playing = useGame((s) => s.miniGame !== null && s.zone.pad >= 0)
  const Component = PANELS[panel]
  return (
    <>
      {playing && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <MiniGames />
          </Suspense>
        </ErrorBoundary>
      )}
      {Component && (
        <ErrorBoundary key={panel} fallback={<Unavailable />}>
          <Suspense fallback={null}>
            <Component />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  )
}

export default Panels
