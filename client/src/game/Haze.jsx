import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color } from 'three'

import { knobValues } from '@shared/knobs'

import { useGame } from '../store/game'
import { useQuality } from '../store/quality'
import { skyUniforms, stageSkies } from './skyState'

/** At the thickest haze, how much of its usual reach is left. */
const THICK = 0.55
/** How fast one stage's sky turns into the next one's (per second). */
const TURN = 1.6
const PLAIN = knobValues()

const _top = new Color()
const _horizon = new Color()

/**
 * The haze far hills fade into, and the colours of the sky: the lobby's, each stage's own, or
 * what a Boxity event makes of them (shared/knobs.js). Numbers in what's drawn anyway, so it
 * costs nothing on any level of graphics.
 */
export function Haze() {
  const scene = useThree((s) => s.scene)
  const eventTop = useGame((s) => s.knobs.skyColor)
  const eventHorizon = useGame((s) => s.knobs.fogColor)
  const stage = useGame((s) => s.zone.stage)
  const reach = useGame((s) => 1 - s.knobs.fogDensity * (1 - THICK))
  const near = useQuality((s) => s.settings.fogNear)
  const far = useQuality((s) => s.settings.viewDistance * 0.95)

  const goal = useMemo(() => {
    const own = stageSkies[stage]
    return {
      top: new Color(own && eventTop === PLAIN.skyColor ? own.top : eventTop),
      horizon: new Color(own && eventHorizon === PLAIN.fogColor ? own.horizon : eventHorizon),
      clouds: own ? own.clouds : 0.92,
    }
  }, [stage, eventTop, eventHorizon])

  // The fog's colour is where the turning starts from, so it's set once and then left alone.
  useEffect(() => {
    if (!scene.fog) return
    scene.fog.color.set(useGame.getState().knobs.fogColor)
    skyUniforms.topColor.value.set(useGame.getState().knobs.skyColor).convertLinearToSRGB()
  }, [scene])

  useFrame((_state, dt) => {
    const { fog } = scene
    if (!fog) return
    const k = 1 - Math.exp(-TURN * Math.min(dt, 0.1))
    fog.color.lerp(goal.horizon, k)
    skyUniforms.horizonColor.value.copy(_horizon.copy(fog.color).convertLinearToSRGB())
    skyUniforms.topColor.value.lerp(_top.copy(goal.top).convertLinearToSRGB(), k)
    skyUniforms.clouds.value += (goal.clouds - skyUniforms.clouds.value) * k
  })

  return <fog attach="fog" near={near * reach} far={far * reach} />
}
