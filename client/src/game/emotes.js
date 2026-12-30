import { emoteById } from '@shared/emotes'

import { sfx } from '../audio/sfx'
import { setEmote } from './body/persons'
import { runtime } from './runtime'

/**
 * Your emotes. The room hears of them with your position (net/connection.js), and everyone
 * sees the same: the pose, and what it says in a bubble (remote/nameplates.js).
 */

/**
 * Plays emote `id` from the start, for `ms` if given. `still` ends it as soon as you move;
 * `quiet` when it's the game's idea, not yours.
 */
export function playEmote(id, { ms, still, quiet = false } = {}) {
  const emote = emoteById(id)
  const { player } = runtime
  if (!emote || ((player.frozen || runtime.run?.caught) && !quiet)) return
  player.emoteUntil = performance.now() + (ms ?? emote.seconds * 1000)
  player.emoteStill = still ?? emote.still ?? false
  setEmote(player.person, id)
  if (!quiet) sfx.emote(id)
}

export function stopEmote() {
  setEmote(runtime.player.person, '')
}

/** Once a frame: over, or cut short. */
export function keepEmote(now, moving) {
  const { player } = runtime
  if (!player.person.emote) return
  if (now > player.emoteUntil || player.anim === 'fall' || (moving && player.emoteStill)) stopEmote()
}
