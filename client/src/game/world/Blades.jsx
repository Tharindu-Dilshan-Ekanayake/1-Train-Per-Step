import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { DynamicDrawUsage, Matrix4 } from 'three'

import { createToyInstances, disposeBlocks } from '../blocks'
import { sharedMaterials } from '../materials'
import { runtime } from '../runtime'
import { mills } from './mills'
import { Pen } from './pen'

const MOST = 12
/** Mills further off than this (m) aren't drawn: their sails are a pixel wide. */
const FAR = 150
const _m = new Matrix4()
const _turn = new Matrix4()

/** Four sails round their axle, facing +z. */
function sails() {
  const pen = new Pen()
  for (const a of [0, Math.PI / 2]) {
    pen.slab(0, 0, a ? 0.05 : 0, 9.4, 0.9, 0.16, '#ffffff', [0, 0, a])
    pen.slab(0, 0, a ? 0.17 : 0.12, 9.6, 0.2, 0.16, '#8a4a1c', [0, 0, a])
  }
  return pen.build()
}

/** The turning sails of every windmill in sight, in one draw call. */
export function Blades() {
  const mesh = useMemo(() => {
    const made = createToyInstances(sails(), sharedMaterials().toy, MOST)
    made.instanceMatrix.setUsage(DynamicDrawUsage)
    return made
  }, [])
  const live = useRef(null)
  useEffect(() => {
    live.current = mesh
    return () => {
      live.current = null
      disposeBlocks(mesh)
    }
  }, [mesh])

  useFrame((state) => {
    if (!live.current) return
    const { z } = runtime.player.position
    let n = 0
    for (const at of mills) {
      if (n >= MOST || Math.abs(at.elements[14] - z) > FAR) continue
      live.current.setMatrixAt(n, _m.multiplyMatrices(at, _turn.makeRotationZ(state.clock.elapsedTime * 0.8 + at.elements[14])))
      n += 1
    }
    live.current.count = n
    live.current.visible = n > 0
    live.current.instanceMatrix.needsUpdate = true
  })

  return <primitive object={mesh} />
}

export default Blades
