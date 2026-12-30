import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three'

import { TREADMILLS } from '@shared/balance'
import { TREADMILL, treadmillZ } from '@shared/world'

import { useQuality } from '../../store/quality'
import { runtime } from '../runtime'
import { MILL_LOOKS } from './treadmills'

const RING = 0
const ARM = 1
const SPARK = 2
const SIDES = 28
const SPARKS = 14
/** Out of sight from this far up the road. */
const HIDDEN_FROM_Z = -70

/**
 * Bands of light, all in one mesh that never changes: `aLight` says what a corner belongs to
 * (ring, vortex arm or spark), how far along it and on which side, and when it starts.
 */
function createGlow(sparks) {
  const center = []
  const light = []
  const tint = []
  const index = []
  const color = new Color()
  const corner = (at, kind, along, side, phase, css) => {
    center.push(...at)
    light.push(kind, along, side, phase)
    color.set(css).convertLinearToSRGB()
    tint.push(color.r, color.g, color.b)
  }
  const band = (at, kind, steps, phase, css) => {
    for (let i = 0; i <= steps; i += 1) for (const side of [-1, 1]) corner(at, kind, i / steps, side, phase, css)
    const v = center.length / 3 - (steps + 1) * 2
    for (let i = 0; i < steps; i += 1) index.push(v + i * 2, v + i * 2 + 1, v + i * 2 + 2, v + i * 2 + 1, v + i * 2 + 3, v + i * 2 + 2)
  }
  TREADMILLS.forEach((mill, i) => {
    // The first is a plain one.
    if (!i) return
    const { glow } = MILL_LOOKS[i]
    const at = [TREADMILL.x, 0.35, treadmillZ(i)]
    // The better the treadmill, the more of it.
    const rings = i < 3 ? 1 : i < 7 ? 2 : 3
    for (let k = 0; k < rings; k += 1) band(at, RING, SIDES, k / rings + i * 0.17, glow[k % 2])
    if (mill.pass || i >= TREADMILLS.length - 2) for (let k = 0; k < 3; k += 1) band([TREADMILL.x - 3, 4.7, treadmillZ(i)], ARM, 16, k / 3, glow[k % 2])
    if (sparks) {
      for (let k = 0; k < SPARKS; k += 1) {
        const phase = (k * 0.618) % 1
        const v = center.length / 3
        for (const [along, side] of [[0, -1], [0, 1], [1, 1], [1, -1]]) corner(at, SPARK, along, side, phase + k, glow[k % 2])
        index.push(v, v + 1, v + 2, v, v + 2, v + 3)
      }
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(center), 3))
  g.setAttribute('aLight', new BufferAttribute(new Float32Array(light), 4))
  g.setAttribute('aTint', new BufferAttribute(new Float32Array(tint), 3))
  g.setIndex(index)
  return g
}

const createMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aLight;
      attribute vec3 aTint;
      uniform float uTime;
      varying vec3 vTint;
      varying float vSide;
      varying float vShow;
      void main() {
        vTint = aTint;
        vSide = aLight.z;
        vec3 at = position;
        float a = aLight.y * 6.28319;
        vec4 eye;
        if (aLight.x < 0.5) {
          // A ring rising round the treadmill, and gone at the top.
          float t = fract(uTime * 0.32 + aLight.w);
          float r = 2.75 - t * 0.35;
          at += vec3(cos(a) * r, t * 2.6 + aLight.z * 0.09, sin(a) * r);
          vShow = sin(t * 3.14159) * (0.7 + 0.3 * sin(a * 3.0 + uTime * 4.0));
          eye = viewMatrix * vec4(at, 1.0);
        } else if (aLight.x < 1.5) {
          // An arm of the vortex, winding in.
          float turn = aLight.y * 4.4 - uTime * 2.1 + aLight.w * 6.28319;
          float r = 0.55 + aLight.y * 1.75 + aLight.z * (0.24 - aLight.y * 0.16);
          at += vec3(0.0, sin(turn) * r, cos(turn) * r);
          vShow = 1.35 - aLight.y;
          eye = viewMatrix * vec4(at, 1.0);
        } else {
          float t = fract(uTime * (0.35 + 0.3 * fract(aLight.w * 7.3)) + aLight.w);
          float s = aLight.w * 2.4;
          at += vec3(cos(s) * 2.2, 0.2 + t * 3.4, sin(s) * 1.5);
          eye = viewMatrix * vec4(at, 1.0);
          eye.xy += vec2(aLight.z, aLight.y * 2.0 - 1.0) * 0.1 * (1.0 - t * 0.6);
          vShow = sin(t * 3.14159) * 1.4;
          vSide = 0.0;
        }
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vTint;
      varying float vSide;
      varying float vShow;
      void main() {
        float across = 1.0 - abs(vSide);
        gl_FragColor = vec4(mix(vTint, vec3(1.0), across * 0.45), min(1.0, across * 1.6) * min(1.0, vShow) * 0.9);
      }
    `,
  })

/**
 * What the treadmills give off: rings of light rising round them, and the arms of the two
 * vortexes. Thin bands, so hardly any pixel is painted twice; one draw call, and the GPU
 * moves it all by itself. Sparks too, where the level of graphics has particles.
 */
export function MillGlow() {
  const sparks = useQuality((s) => s.settings.particles)
  const parts = useMemo(() => ({ geometry: createGlow(sparks), material: createMaterial() }), [sparks])
  const ref = useRef(null)
  useEffect(
    () => () => {
      parts.geometry.dispose()
      parts.material.dispose()
    },
    [parts],
  )
  useFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    mesh.visible = runtime.player.position.z > HIDDEN_FROM_Z
    mesh.material.uniforms.uTime.value = state.clock.elapsedTime
  })
  return <mesh ref={ref} geometry={parts.geometry} material={parts.material} frustumCulled={false} renderOrder={4.5} />
}

export default MillGlow
