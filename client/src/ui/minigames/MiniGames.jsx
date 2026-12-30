import { useEffect, useRef, useState } from 'react'

import { useGame } from '../../store/game'
import { AlertBadge, ChunkyButton, Label } from '../hud/parts'
import { brick, COLORS, u, um } from '../hud/style'
import Icon from '../Icon'
import { blocks, H, W } from './blocks'
import { fruit } from './fruit'
import { gems } from './gems'

const GAMES = { blocks, gems, fruit }
const FACES = { blocks: COLORS.blue, gems: COLORS.purple, fruit: COLORS.orange }

/** One game on its canvas, stepped and drawn by itself while it's open. */
function Board({ game }) {
  const canvas = useRef(null)
  const [score, setScore] = useState(game.score)
  const [over, setOver] = useState(game.over)

  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    ctx.setTransform(el.width / W, 0, 0, el.height / H, 0, 0)
    let last = performance.now()
    let frame = 0
    const tick = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      if (!game.over) game.step(dt)
      game.draw(ctx)
      setScore(game.score)
      setOver(game.over)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [game])

  const on = (what) => (e) => {
    if (game.over || (what === 'move' && !e.buttons)) return
    const box = canvas.current.getBoundingClientRect()
    game[what](((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H)
  }
  return (
    <>
      <div className="flex items-center justify-between" style={{ padding: `0 ${u(6)}` }}>
        <Label size={34} min={13}>
          Score: {score}
        </Label>
        <Label size={26} min={11} fill="#ffe14a">
          Best: {game.best}
        </Label>
      </div>
      <div className="relative">
        <canvas
          ref={canvas}
          width={W * 1.5}
          height={H * 1.5}
          onPointerDown={on('down')}
          onPointerMove={on('move')}
          onPointerUp={on('up')}
          className="block touch-none"
          style={{ height: 'min(56dvh, 460px)', aspectRatio: `${W} / ${H}`, border: `${u(5)} solid #1b1b1f`, borderRadius: u(8), cursor: 'pointer' }}
        />
        {over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: 'rgba(16, 18, 30, 0.6)', gap: u(20) }}>
            <Label size={56} min={22}>
              Game over!
            </Label>
            <ChunkyButton onClick={() => game.restart()} title="Again" face={COLORS.green} style={{ height: um(80, 38), padding: `0 ${u(36)}` }}>
              <Label size={36} min={15}>
                Again
              </Label>
            </ChunkyButton>
          </div>
        )}
      </div>
      <Label size={22} min={10} className="text-center">
        {game.hint}
      </Label>
    </>
  )
}

/** Something to do while your legs do the work: three little games, each kept as you left it. */
export function MiniGames() {
  const id = useGame((s) => s.miniGame)
  const set = useGame((s) => s.setMiniGame)
  const game = GAMES[id]
  return (
    <div className="pp-font pointer-events-none absolute inset-0 z-30 flex items-center justify-center text-white">
      <div className="pp-panel-in pp-studs pointer-events-auto relative flex flex-col" style={{ padding: um(24, 10), gap: um(14, 6), ...brick('#3a4468'), border: `${u(6)} solid #1b1b1f`, borderRadius: u(12) }}>
        <div className="flex items-center justify-between" style={{ gap: u(30) }}>
          <Label size={44} min={17}>
            {game ? game.name : 'MINI GAMES'}
          </Label>
          <ChunkyButton onClick={() => set(game ? 'menu' : null)} title={game ? 'Back' : 'Close'} face={COLORS.red} style={{ width: um(72, 36), height: um(72, 36) }}>
            <Icon name={game ? 'arrow' : 'close'} size="62%" />
          </ChunkyButton>
        </div>
        {game ? (
          <Board key={id} game={game} />
        ) : (
          <>
            {Object.entries(GAMES).map(([key, g]) => (
              <ChunkyButton key={key} onClick={() => set(key)} title={g.name} face={FACES[key]} style={{ width: um(520, 230), height: um(110, 46) }}>
                <Label size={42} min={16}>
                  {g.name}
                </Label>
                {g.score > 0 && !g.over && <AlertBadge />}
              </ChunkyButton>
            ))}
            <Label size={24} min={10} wrap className="text-center" style={{ maxWidth: um(520, 230) }}>
              Play while you train! Your game is kept when you close it.
            </Label>
          </>
        )}
      </div>
    </div>
  )
}

export default MiniGames
