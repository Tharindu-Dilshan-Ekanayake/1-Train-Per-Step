import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'

import { useGame } from '../../store/game'
import { getQuality, useQuality } from '../../store/quality'
import { asToyInstance, BlockSet, disposeBlocks } from '../blocks'
import { sharedMaterials, toyTime } from '../materials'
import { runtime } from '../runtime'
import { glyphsReady, textMaterial } from '../text/glyphs'
import { TextBuilder } from '../text/TextBuilder'
import { buildLobby, buildSigns } from './lobby'
import { mills } from './mills'
import { Pen } from './pen'

const disposeText = (meshes) => {
  for (const mesh of meshes) mesh.geometry.dispose()
}

/**
 * The lobby: every upright box in one InstancedMesh (and those whose pattern moves in
 * another), everything round or tilted merged into one mesh with the ground, and the
 * lettering as two on the shared glyph texture. The upgrade pads and the signs over them
 * change as you go, so they are two of their own.
 */
export function World() {
  const shadows = useQuality((s) => s.settings.shadows === 'realtime')
  const labelDistance = useQuality((s) => s.settings.labelDistance)
  const pad = useGame((s) => s.profile.pad)
  const padBest = useGame((s) => s.profile.padBest)
  const rebirths = useGame((s) => s.profile.rebirths)
  const vortex = useGame((s) => Boolean(s.profile.passes.vortex))
  const groupRef = useRef(null)
  const [lettered, setLettered] = useState(false)

  useFrame((state) => {
    // The clock of every animated pattern in the game.
    toyTime.value = state.clock.elapsedTime
    // Far enough up the road the lobby is lost in the haze: not drawn at all.
    if (groupRef.current) groupRef.current.visible = runtime.player.position.z > 20 - getQuality().viewDistance
  })

  useEffect(() => {
    let cancelled = false
    glyphsReady().then(() => !cancelled && setLettered(true))
    return () => {
      cancelled = true
    }
  }, [])
  useEffect(() => {
    textMaterial('billboard').uniforms.uMaxDistance.value = labelDistance
  }, [labelDistance])

  const { blocks, props, words, axles } = useMemo(() => {
    performance.mark('pp:world-start')
    const pen = new Pen()
    const text = new TextBuilder()
    buildLobby(pen, text)
    const out = { blocks: pen.set.buildAll(), props: asToyInstance(pen.build(), sharedMaterials().toy), words: text, axles: pen.axles }
    performance.mark('pp:world-end')
    return out
  }, [])
  useEffect(
    () => {
      for (const at of axles) mills.add(at)
      return () => {
        for (const at of axles) mills.delete(at)
        blocks.forEach(disposeBlocks)
        props.geometry.dispose()
        props.dispose()
      }
    },
    [blocks, props, axles],
  )

  const lettering = useMemo(() => (lettered ? words.build() : []), [lettered, words])
  useEffect(() => () => disposeText(lettering), [lettering])

  const { pads, signs } = useMemo(() => {
    const set = new BlockSet()
    const text = new TextBuilder()
    buildSigns(set, text, { pad, padBest, rebirths, vortex })
    return { pads: set.build(sharedMaterials().toy), signs: lettered ? text.build() : [] }
  }, [lettered, pad, padBest, rebirths, vortex])
  useEffect(
    () => () => {
      disposeBlocks(pads)
      disposeText(signs)
    },
    [pads, signs],
  )

  return (
    <group ref={groupRef}>
      {[...blocks, pads].map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} castShadow={shadows} receiveShadow={shadows} />
      ))}
      {/* The ground is in this one, last: after all that stands on it, so what is hidden is never painted. */}
      <primitive object={props} castShadow={shadows} receiveShadow={shadows} renderOrder={0.5} />
      {[...lettering, ...signs].map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  )
}

export default World
