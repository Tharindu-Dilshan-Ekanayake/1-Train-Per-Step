import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Color } from 'three'

import { useGame } from '../../store/game'
import { getQuality, useQuality } from '../../store/quality'
import { runtime } from '../runtime'
import { stageSkies } from '../skyState'
import { glyphsReady } from '../text/glyphs'
import { mills } from './mills'
import { buildPiece, PIECES } from './stage'
import { THEMES } from './themes'

/** A dark sky has hardly any clouds in it. */
const cloudsOf = (sky) => {
  const { r, g, b } = new Color(sky)
  return Math.min(0.92, Math.max(0.05, (r * 0.3 + g * 0.6 + b * 0.25) * 3.4))
}
THEMES.forEach(({ sky, haze }, i) => {
  stageSkies[i] = { top: sky, horizon: haze, clouds: cloudsOf(sky) }
})

/** How far behind you the road stays up, and how much further than you can see it's kept. */
const BEHIND = 45
const SLACK = 40
/** The first of it can always be seen from the lobby, and is there when you come home. */
const KEPT = 2

const strongFor = (need) => useGame.getState().profile.strength >= need

/** Whether piece `k` should be up, seen from `z`. */
const wanted = (k, z, slack) => k < KEPT || (PIECES[k].z0 > z - getQuality().viewDistance * 0.92 - slack && PIECES[k].z1 < z + BEHIND + slack)

/**
 * The road and its twenty-five stages, built piece by piece as you come near and taken down
 * behind you. A piece is a few draw calls and one is put together at a time, in between
 * frames, long before it's near enough to see.
 */
export function Road() {
  const shadows = useQuality((s) => s.settings.shadows === 'realtime')
  const ref = useRef(null)
  const state = useRef({ pieces: null, at: Infinity, busy: false })

  useEffect(() => {
    const holder = ref.current
    const s = state.current
    const pieces = new Map()
    s.pieces = pieces
    // The sky over each stage came with this file: have the haze look again.
    useGame.getState().setZone({ ...useGame.getState().zone })
    return () => {
      for (const piece of pieces.values()) takeDown(holder, piece)
      pieces.clear()
      s.pieces = null
      s.at = Infinity
    }
  }, [])

  useFrame(() => {
    const s = state.current
    const { z } = runtime.player.position
    // Looked at again every few metres, not every frame.
    if (s.busy || !s.pieces || Math.abs(z - s.at) < 6) return
    s.at = z
    for (const [k, piece] of s.pieces) {
      if (!wanted(k, z, SLACK)) {
        takeDown(ref.current, piece)
        s.pieces.delete(k)
      } else if (piece.need && piece.enough !== strongFor(piece.need)) later(() => write(ref.current, piece))
    }
    let next = -1
    for (let k = 0; k < PIECES.length; k += 1) {
      if (s.pieces.has(k) || !wanted(k, z, 0)) continue
      // The one you're on first, then on up the road.
      if (next < 0 || Math.abs(PIECES[k].z0 - z) < Math.abs(PIECES[next].z0 - z)) next = k
    }
    if (next < 0) return
    s.busy = true
    later(() => {
      s.busy = false
      s.at = Infinity
      if (s.pieces && !s.pieces.has(next)) s.pieces.set(next, putUp(ref.current, next, shadows))
    })
  })

  return <group ref={ref} />
}

/** When the browser has a moment, and within a tenth of a second whatever happens. */
const later = (run) => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 100 }) : setTimeout(run, 0))

function putUp(holder, k, shadows) {
  const { meshes, axles, need, words } = buildPiece(k)
  const piece = { meshes, axles, need, make: words, enough: false, words: [], gone: false }
  for (const at of axles) mills.add(at)
  for (const mesh of meshes) {
    mesh.castShadow = mesh.receiveShadow = shadows
    holder.add(mesh)
  }
  glyphsReady().then(() => write(holder, piece))
  return piece
}

/** The words of a piece, again when you got strong enough for the next stage. */
function write(holder, piece) {
  if (piece.gone) return
  wipe(holder, piece)
  piece.enough = strongFor(piece.need)
  piece.words = piece.make(piece.enough)
  for (const mesh of piece.words) holder.add(mesh)
}

/** The letters' texture and material are everybody's. */
function wipe(holder, piece) {
  for (const mesh of piece.words) {
    holder.remove(mesh)
    mesh.geometry.dispose()
  }
}

function takeDown(holder, piece) {
  piece.gone = true
  for (const at of piece.axles) mills.delete(at)
  for (const mesh of piece.meshes) {
    holder.remove(mesh)
    mesh.geometry.dispose()
    mesh.dispose()
  }
  wipe(holder, piece)
}

export default Road
