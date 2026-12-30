import { Vector3 } from 'three'

import { createMover, placeMover } from '@shared/mover'
import { SPAWN } from '@shared/world'

import { createPerson } from './body/persons'

/**
 * Per-frame mutable state shared between systems.
 *
 * Deliberately outside React and zustand: it changes every frame, nothing should
 * re-render because of it, and every reader lives in a `useFrame` or a timer. UI that
 * needs a slow-changing derivative of it (which stage the player is in, say) gets it
 * from the 10 Hz game ticker, which is the only thing that copies from here into the
 * store.
 */
export const runtime = {
  player: {
    /** Where your feet are. */
    position: new Vector3(SPAWN.x, SPAWN.y, SPAWN.z),
    /** How you move (shared/mover.js); Player.jsx steps it. */
    mover: createMover(SPAWN.x, SPAWN.y, SPAWN.z),
    /** You, as People.jsx draws you. */
    person: Object.assign(createPerson(), { local: true }),
    /** 'idle' | 'walk' | 'run' (on a treadmill) | 'jump' | 'fall' (caught). */
    anim: 'idle',
    /** Input is ignored while a moment plays (a win, an egg), and behind the loading screen. */
    frozen: true,
    /** The treadmill you're running on, or -1; and the one you just got off. */
    pad: -1,
    left: -1,
    /** Your emote goes on until then (performance.now()); `emoteStill` = only while you stand still. */
    emoteUntil: 0,
    emoteStill: false,
  },

  /** Your run up the road (shared/run.js), or null in the lobby. The server has its own, which counts. */
  run: null,

  /** Touch input, written by the on-screen controls. -1..1, +y = forward. */
  input: {
    joyX: 0,
    joyY: 0,
    jump: false,
    /** The boost button is held; `sprint`: that or Shift. */
    boost: false,
    sprint: false,
  },

  camera: {
    yaw: 0,
    pitch: 0.42,
    distance: 15,
    /** Set to jump the camera straight to its target next frame. */
    snap: false,
    /** When the player last turned the camera by hand (performance.now()). */
    touchedAt: 0,
  },

  /** Elements the ticker writes straight to, by name: the stamina bar, the red round the screen. */
  bars: {},
}

/** Puts you at (x, y, z) on your feet, facing (hx, hz). */
export function placePlayer(x, y, z, { hx = 0, hz = -1, soft = false } = {}) {
  const { player, camera } = runtime
  const m = player.mover
  placeMover(m, x, y, z)
  m.hx = hx
  m.hz = hz
  player.position.set(x, y, z)
  player.pad = -1
  camera.snap = !soft
}

/** Somewhere else altogether, looking along `yaw` (0 = north). */
export function goTo({ x, y = 0, z, yaw = 0 }) {
  runtime.camera.yaw = yaw
  runtime.camera.pitch = 0.42
  placePlayer(x, y, z, { hx: -Math.sin(yaw), hz: -Math.cos(yaw) })
}

/** Back to the lobby, where you first stood. */
export const goHome = () => goTo(SPAWN)
