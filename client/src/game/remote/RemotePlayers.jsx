import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useSyncExternalStore } from 'react'
import { Vector3 } from 'three'

import { emoteById } from '@shared/emotes'
import { groundAt, inLobby } from '@shared/world'

import { sfx } from '../../audio/sfx'
import { onRemotePlayersChange, remotePlayers, roster } from '../../net/remotePlayers'
import { getQuality } from '../../store/quality'
import Body from '../body/Body'
import { HEIGHT } from '../body/avatar'
import { setEmote } from '../body/persons'
import { STRIDE, TREAD_PHASE } from '../body/poses'
import { hideNameplatesFrom, NAMEPLATE_POOL_SIZE, placeNameplate } from './nameplates'

/** Remote players are drawn this far in the past, so 10 Hz updates interpolate. */
const INTERP_DELAY_MS = 110

/** Close enough to hear someone's emote (m). */
const EARSHOT = 16

const _v = new Vector3()

function lerpAngle(a, b, t) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

/** Interpolates a remote player to `renderTime`. */
function interpolate(r, renderTime) {
  const { snaps, person } = r
  if (snaps.length === 0) return
  let i = snaps.length - 1
  while (i > 0 && snaps[i - 1].t > renderTime) i -= 1
  const b = snaps[i]
  const a = snaps[Math.max(0, i - 1)]
  const span = b.t - a.t
  const t = span > 0 ? Math.min(1, Math.max(0, (renderTime - a.t) / span)) : 1
  // Sent home, or teleported: there at once, not gliding across the map.
  const jumped = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) > 9
  if (jumped) person.at.set(b.x, b.y, b.z)
  else person.at.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t)
  person.yaw = lerpAngle(a.r, b.r, t)
  const speed = jumped || span <= 0 || t >= 1 ? 0 : (Math.hypot(b.x - a.x, b.z - a.z) / span) * 1000
  person.speed += (speed - person.speed) * 0.2
  // Drop snapshots we've moved past, keeping one to interpolate from.
  while (snaps.length > 2 && snaps[1].t < renderTime) snaps.shift()
}

/** Puts a name tag over `at`, if it's on screen; returns the next free tag. */
function writeNameplate(plate, name, at, distance, maxDistance, camera, size, uid, line) {
  if (plate >= NAMEPLATE_POOL_SIZE) return plate
  if (distance < maxDistance) {
    _v.copy(at).project(camera)
    if (_v.z < 1) {
      const fade = Math.min(1, (maxDistance - distance) / 6)
      placeNameplate(plate, name, (_v.x * 0.5 + 0.5) * size.width, (-_v.y * 0.5 + 0.5) * size.height, fade, uid, line)
      return plate + 1
    }
  }
  placeNameplate(plate, '', null)
  return plate + 1
}

/**
 * Everyone else in the room: moves them from what the network said (body/People.jsx draws
 * them with you), and puts their names over them. Nobody past the preset's draw distance is
 * drawn.
 */
export function RemotePlayers() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  // Who is here and what they wear: only changes as people come, go or dress up.
  const players = useSyncExternalStore(onRemotePlayersChange, roster)
  useEffect(() => () => hideNameplatesFrom(0), [])

  useFrame((_state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const settings = getQuality()
    const renderTime = performance.now() - INTERP_DELAY_MS
    let plate = 0
    for (const r of remotePlayers.values()) {
      const { person } = r
      interpolate(r, renderTime)
      const { at } = person
      const running = person.anim === 'run'
      const flying = person.anim === 'jump' && at.y - groundAt(at.x, at.z, at.y) > 0.08
      person.phase += (running ? TREAD_PHASE : person.speed * STRIDE) * dt
      const going = running ? 1 : person.speed > 0.8 && !flying ? Math.min(1, 0.35 + person.speed / 14) : 0
      person.stride += (going - person.stride) * Math.min(1, 8 * dt)
      person.air += ((flying ? 1 : 0) - person.air) * Math.min(1, 12 * dt)
      // Home again: the rope comes off with the last of the run.
      if (inLobby(at.z)) person.load = 0
      else person.load = r.load

      const distance = camera.position.distanceTo(at)
      if (person.emote !== r.emote) {
        setEmote(person, r.emote)
        if (r.emote && distance < EARSHOT) sfx.emote(r.emote, true)
      }
      if (distance > settings.remoteDrawDistance) continue
      _v.set(at.x, at.y + (HEIGHT + 0.35) * person.size, at.z)
      plate = writeNameplate(plate, r.name, _v, distance, settings.remoteNameDistance, camera, size, r.uid, emoteById(r.emote)?.line)
    }
    hideNameplatesFrom(plate)
  })

  return players.map(({ player, look, key }) => <Body key={key} person={player.person} equipped={look?.equipped} />)
}

export default RemotePlayers
