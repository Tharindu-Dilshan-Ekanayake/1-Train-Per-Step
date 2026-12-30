import { useProgress } from '@react-three/drei'
import { useEffect, useState } from 'react'

import { useGame } from '../store/game'
import LoadingRunner from './LoadingRunner'
import StrokeText from './StrokeText'

const TIPS = [
  'Every step makes you stronger!',
  'More Strength, more levels, more muscle.',
  'A load that is too heavy eats your stamina. Train first!',
  'The further the WIN pad, the more it pays.',
  'Yellow upgrade pads make every step worth more.',
  'Three pets can walk with you, and all of them help.',
  'Buy an item at the stall and use it on your run.',
  'A thousand Wins is a rebirth: more Strength, forever!',
  'New auras come with every few levels.',
  'Play with friends: each one in the room is +10% Strength.',
  'The chest by the eggs is free, every day.',
  'Chaser too close? Drop a Stop Sign!',
]

/**
 * The loading screen's backdrop, a road through the hills in plain CSS (no image to
 * download): a few puffy clouds, the lawn, and the brown road. Layers, top first.
 */
const cloud = (x, y, s) =>
  [[-7, 1.6, 4.2], [0, 0, 6], [7, 1.4, 4.6]].map(([dx, dy, r]) => `radial-gradient(circle at ${x + dx * s}% ${y + dy * s}%, #ffffff 0 ${r * s}vmin, transparent ${r * s + 0.15}vmin)`).join(', ')
const BACKDROP = [
  cloud(16, 17, 1),
  cloud(80, 11, 1.2),
  cloud(60, 30, 0.7),
  'repeating-linear-gradient(90deg, #a4522e 0 6vw, #8a4224 6vw 12vw) bottom / 100% 22% no-repeat',
  'repeating-linear-gradient(90deg, #5fd22c 0 6vw, #52b826 6vw 12vw) 0 80% / 100% 11% no-repeat',
  'linear-gradient(180deg, #0aa6ee 0%, #93e6f2 70%)',
].join(', ')

/** Waiting for a room longer than this (ms), the tip makes way for why. */
const LONG_WAIT_MS = 6000

/**
 * Full-screen loading overlay. Progress is drei's asset loader progress, blended with a
 * time-based creep so a single large download never looks frozen, and it only reaches
 * 100% when you're in: the scene drawn, a room joined, your save there, and the
 * avatars on of you and those nearest to you. It never goes back, however many avatars are added to the list on the way.
 *
 * @param {{ built: boolean, done: boolean }} props `built` once the scene is up
 */
export function LoadingScreen({ built, done }) {
  const [creep, setCreep] = useState(0)
  const [hidden, setHidden] = useState(false)
  const [long, setLong] = useState(false)
  const wait = useGame((s) => (s.arrived ? 'Everybody is getting dressed…' : (s.net.message ?? 'Finding you a room…')))
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)])

  useEffect(() => {
    if (done) return undefined
    const id = setInterval(() => setCreep((c) => Math.max(c + ((built ? 99 : 90) - c) * 0.06, Math.min(95, useProgress.getState().progress * 0.95))), 120)
    return () => clearInterval(id)
  }, [built, done])

  useEffect(() => {
    if (!built || done) return undefined
    const id = setTimeout(() => setLong(true), LONG_WAIT_MS)
    return () => clearTimeout(id)
  }, [built, done])

  useEffect(() => {
    if (!done) return undefined
    const id = setTimeout(() => setHidden(true), 450)
    return () => clearTimeout(id)
  }, [done])

  if (hidden) return null
  const shown = done ? 100 : creep

  return (
    <div
      className="pp-font absolute inset-0 z-[100] flex flex-col items-center justify-center transition-opacity duration-500"
      style={{
        opacity: done ? 0 : 1,
        background: BACKDROP,
        // By height as well: on a phone held sideways it all has to fit.
        gap: 'min(32px, 3vh)',
      }}
    >
      <LoadingRunner />

      {/* The game's name, tilted like a sticker. */}
      <h1 className="m-0 flex flex-col items-center text-center leading-none" style={{ transform: 'rotate(-3deg)' }}>
        <span style={{ fontSize: 'clamp(54px, min(10vw, 20vh), 120px)' }}>
          <StrokeText stroke="0.15em" gradient="linear-gradient(180deg, #fff3a0 0%, #ffd23a 50%, #ff9a1a 100%)">
            +1 TRAIN
          </StrokeText>
        </span>
        <span style={{ fontSize: 'clamp(34px, min(6.4vw, 13vh), 76px)', marginTop: '-0.05em' }}>
          <StrokeText stroke="0.16em">PER STEP</StrokeText>
        </span>
      </h1>

      <div className="w-[min(560px,80vw)]">
        <div className="relative h-9 rounded-xl border-4 border-black bg-black/40">
          <div
            // Scaled, not resized: it moves while the game is starting up, and a transform
            // never needs a layout.
            className="h-full origin-left rounded-md transition-transform duration-200"
            style={{ transform: `scaleX(${shown / 100})`, background: 'linear-gradient(180deg, #fff27a 0%, #ffc61e 50%, #ff9a12 100%)' }}
          />
          <div className="absolute inset-0 flex items-center justify-center text-lg">
            <StrokeText stroke={5}>{done ? 'READY!' : `LOADING ${Math.round(shown)}%`}</StrokeText>
          </div>
        </div>
        {/* One line, however long: a little wider than the bar on a phone held upright. */}
        <p className="mt-2 text-center" style={{ margin: '8px -8vw 0', fontSize: 'min(18px, 3.5vw)' }}>
          <StrokeText stroke={4}>{long && !done ? wait : tip}</StrokeText>
        </p>
      </div>
    </div>
  )
}

export default LoadingScreen
