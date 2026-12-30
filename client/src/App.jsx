import { useCallback, useEffect, useState } from 'react'

import { useBloxity } from './bloxity/BloxityContext'
import GameController from './GameController'
import { nearestDressed, startPlaying } from './game/body/turns'
import GameScene from './game/GameScene'
import { runtime } from './game/runtime'
import { useGame } from './store/game'
import HUD from './ui/hud/HUD'
import LoadingScreen from './ui/LoadingScreen'
import NameplateLayer from './ui/NameplateLayer'
import { prefetchPanels } from './ui/panels/panelLoaders'
import Panels from './ui/panels/Panels'
import PopupLayer from './ui/PopupLayer'
import ReplacedOverlay from './ui/ReplacedOverlay'
import ScreenFade from './ui/ScreenFade'
import TouchControls from './ui/TouchControls'

/** Avatars slower than this (ms, once you're in the room) don't keep you waiting: they come on in the game. */
const AVATARS_MS = 4000

function App() {
  const { game } = useBloxity()
  const [ready, setReady] = useState(false)
  /**
   * In the lobby, for good: the scene is up, you're in a room, and you and the nearest others
   * have your avatars on (body/turns.js). Losing the room later doesn't bring the loading screen back.
   */
  const [entered, setEntered] = useState(false)
  const arrived = useGame((s) => s.arrived)
  const handleReady = useCallback(() => {
    setReady(true)
    useGame.getState().setPlayable()
  }, [])

  // The HUD is mounted once the 3D scene is up rather than underneath the loading
  // screen, where its first style/layout/paint (dozens of outlined labels and SVG
  // icons) would delay the scene's own start-up for a screen nobody can see yet.
  useEffect(() => {
    if (!ready) return
    requestAnimationFrame(() => performance.mark('pp:hud-shown'))
  }, [ready])

  useEffect(() => {
    if (!ready || !arrived || entered) return undefined
    performance.mark('pp:arrived')
    game.loadingStep('Loading players…')
    const giveUp = performance.now() + AVATARS_MS
    let frame = 0
    const id = setInterval(() => {
      if (!nearestDressed() && performance.now() < giveUp) return
      clearInterval(id)
      // Drawn a few times behind the loading screen first: that's when they go to the GPU.
      let left = 3
      const next = () => {
        left -= 1
        if (left < 0) setEntered(true)
        else frame = requestAnimationFrame(next)
      }
      next()
    }, 100)
    return () => {
      clearInterval(id)
      cancelAnimationFrame(frame)
    }
  }, [ready, arrived, entered, game])

  useEffect(() => {
    if (!entered) return
    performance.mark('pp:entered')
    runtime.player.frozen = false
    startPlaying()
    game.loadingEnd()
    // Not before: the avatars need the connection more.
    prefetchPanels()
  }, [entered, game])

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <GameController />
      <GameScene onReady={handleReady} />
      <TouchControls />
      {ready && (
        <>
          <NameplateLayer />
          <PopupLayer />
          <HUD />
          <Panels />
        </>
      )}
      <ScreenFade />
      <ReplacedOverlay />
      <LoadingScreen built={ready} done={entered} />
    </div>
  )
}

export default App
