import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'

import { runtime } from '../runtime'
import { drainStepFx } from './fxQueue'
import { spawnPopup, updatePopups } from './popups'

const _at = new Vector3()
const PLAIN = { color: '#ffb84a', icon: true }
const BIG = { color: '#a6ff6a', scale: 1.7, life: 1600, icon: false }

/** Beside you as the camera sees it, a little scattered so a run of them can be read. */
function show({ text, big }) {
  const { position: p, person } = runtime.player
  const { yaw } = runtime.camera
  const wide = person.size ?? 1
  const side = big ? 0 : (Math.random() < 0.5 ? -1 : 1) * (1.3 + Math.random() * 0.9) * wide
  _at.set(p.x + Math.cos(yaw) * side, p.y + (big ? 3.2 : 1.2 + Math.random() * 1.2) * wide, p.z - Math.sin(yaw) * side)
  spawnPopup(text, _at, big ? BIG : PLAIN)
}

/** The Strength that floats up as you train. Moves every live number each frame. */
export function GainFX() {
  const size = useThree((s) => s.size)

  useFrame((state) => {
    drainStepFx(show)
    updatePopups(state.camera, size.width, size.height)
  })

  return null
}

export default GainFX
