import { PETS } from '@shared/balance'
import { emoteId } from '@shared/emotes'

import { createPerson } from '../game/body/persons'

/**
 * Other players, as the network last described them. Network callbacks write here;
 * the renderer reads it each frame and interpolates between snapshots, drawing
 * everyone ~110 ms in the past so 10 Hz updates still move smoothly.
 */

/** sessionId -> remote player */
export const remotePlayers = new Map()

const MAX_SNAPSHOTS = 24

const listeners = new Set()
/** Calls `fn` when someone joins, leaves or changes their outfit; returns the undo. */
export function onRemotePlayersChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
/** Who is here and what they wear, as a new list whenever that changes. */
let list = []
export const roster = () => list
function changed() {
  list = [...remotePlayers.values()].map((r) => ({ player: r, look: r.look, key: r.sessionId }))
  for (const fn of listeners) fn()
}

export function upsertRemotePlayer(sessionId, state) {
  let r = remotePlayers.get(sessionId)
  let news = false
  if (!r) {
    r = {
      sessionId,
      name: '',
      /** Their verified Bloxity user id ('' for guests): matches Bloxity chat to them. */
      uid: '',
      snaps: [],
      emote: '',
      load: 0,
      /** Their avatar's outfit, parsed from `look`; `lookKey` is the raw string. */
      look: null,
      lookKey: '',
      petKey: '',
      /** Them, as they are drawn. */
      person: createPerson(),
    }
    r.person.at.set(state.x, state.y, state.z)
    r.person.yaw = state.rotY
    remotePlayers.set(sessionId, r)
    news = true
  }
  const { person } = r
  r.name = state.name
  r.uid = state.uid || ''
  r.emote = emoteId(state.emote)
  r.load = state.load || 0
  person.anim = state.anim
  if (state.level > person.level && !person.fresh) person.bounce = 0.6
  person.level = Math.max(1, state.level || 1)
  person.aura = state.aura || 0
  const pet = state.pet || ''
  if (pet !== r.petKey) {
    r.petKey = pet
    person.pets = PETS[pet] ? [pet] : []
  }
  if (state.look !== r.lookKey) {
    r.lookKey = state.look
    try {
      r.look = state.look ? JSON.parse(state.look) : null
    } catch {
      r.look = null
    }
    news = true
  }
  const last = r.snaps[r.snaps.length - 1]
  if (!last || last.x !== state.x || last.y !== state.y || last.z !== state.z || last.r !== state.rotY) {
    r.snaps.push({ t: performance.now(), x: state.x, y: state.y, z: state.z, r: state.rotY })
    if (r.snaps.length > MAX_SNAPSHOTS) r.snaps.shift()
  }
  if (news) changed()
}

export function removeRemotePlayer(sessionId) {
  if (!remotePlayers.delete(sessionId)) return
  changed()
}

export function clearRemotePlayers() {
  for (const id of [...remotePlayers.keys()]) removeRemotePlayer(id)
}
