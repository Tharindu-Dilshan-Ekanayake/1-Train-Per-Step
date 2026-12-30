import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ExtrudeGeometry, Matrix4, Shape, Vector3 } from 'three'

import { EGG_SPOTS, groundAt, inLobby, stageAt, TREADMILL, treadmillZ, upgradeSpot, winPads } from '@shared/world'

import { getGame, guideStep } from '../../store/game'
import { createToyInstances } from '../blocks'
import { sharedMaterials, STYLE } from '../materials'
import { runtime } from '../runtime'
import { Pen } from './pen'

const MAX_ARROWS = 18
const GAP = 2.4
/** Off the ground they lie on. */
const LIFT = 0.14

const _m = new Matrix4()
const _dir = new Vector3()
const _side = new Vector3()
const _up = new Vector3(0, 1, 0)
const _scale = new Vector3()
const goal = { x: 0, z: 0 }

/** Where the guide's step `id` wants you from z = `z`; false when it's nowhere in sight. */
function goalOf(id, z) {
  const lobby = inLobby(z)
  if (id === 'train' && lobby) Object.assign(goal, { x: TREADMILL.x + 1.4, z: treadmillZ(0) })
  else if (id === 'start' && lobby) Object.assign(goal, { x: 0, z: -4 })
  else if (id === 'egg' && lobby) Object.assign(goal, { x: EGG_SPOTS[0].x, z: EGG_SPOTS[0].z - 2.4 })
  else if (id === 'upgrade' && lobby) Object.assign(goal, upgradeSpot(Math.min(17, getGame().profile.padBest + 1)))
  else if ((id === 'start' || id === 'run') && !lobby) Object.assign(goal, winPads(stageAt(z))[0])
  else return false
  return true
}

/** A white arrow lying flat, pointing along +Z. */
function arrowGeometry() {
  const shape = new Shape()
  const outline = [[0, 0.95], [0.85, 0.05], [0.36, 0.05], [0.36, -0.8], [-0.36, -0.8], [-0.36, 0.05], [-0.85, 0.05]]
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  const flat = new ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }).rotateX(Math.PI / 2)
  flat.setIndex(Array.from({ length: flat.attributes.position.count }, (_, i) => i))
  const g = new Pen().shape(flat, { style: STYLE.GLOW }).build()
  flat.dispose()
  return g
}

/** White arrows along the ground to where the guide wants you, marching that way, gone once you're there. */
export function TutorialArrows() {
  const ref = useRef(null)
  const mesh = useMemo(() => createToyInstances(arrowGeometry(), sharedMaterials().toy, MAX_ARROWS), [])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.dispose()
    },
    [mesh],
  )

  useFrame((state) => {
    const instanced = ref.current
    if (!instanced) return
    const id = guideStep(getGame())?.id
    const { position: player, pad, frozen } = runtime.player
    let count = 0
    if (id && pad < 0 && !frozen && !runtime.run?.caught && goalOf(id, player.z)) {
      _dir.set(goal.x - player.x, 0, goal.z - player.z)
      const length = _dir.length()
      if (length > 1) {
        _dir.divideScalar(length)
        _side.crossVectors(_up, _dir)
        // Every arrow a step on, the first one fading in.
        for (let d = 1.8 + ((state.clock.elapsedTime * 3) % GAP); d < length - 1.2 && count < MAX_ARROWS; d += GAP) {
          _m.makeBasis(_side, _up, _dir).scale(_scale.setScalar(Math.max(0.01, Math.min(1, (d - 1.4) / 1.5, (length - d) / 2))))
          const x = player.x + _dir.x * d
          const z = player.z + _dir.z * d
          _m.setPosition(x, groundAt(x, z) + LIFT, z)
          instanced.setMatrixAt(count, _m)
          count += 1
        }
      }
    }
    instanced.count = count
    if (count) instanced.instanceMatrix.needsUpdate = true
  })

  return <primitive ref={ref} object={mesh} />
}

export default TutorialArrows
