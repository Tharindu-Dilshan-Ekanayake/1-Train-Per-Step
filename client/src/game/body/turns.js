import { remotePlayers } from '../../net/remotePlayers'
import { runtime } from '../runtime'

/**
 * Who gets their avatar when. Behind the loading screen you do, and the few nearest to you:
 * it waits for those (App.jsx). The rest come on in the game, a few at a time and the nearest
 * first, so a full room neither keeps you waiting nor stops the game.
 */

/** How many others the loading screen waits for. */
const FIRST = 4
/** Downloads at a time, in the game. What they give is put together a step a frame (avatar.js). */
const LATER = 3
/** A download that hangs doesn't hold up the ones after it for longer than this (ms). */
const STUCK_MS = 10_000

let playing = false
let busy = 0
let due = 0
/** `{ person, go }`, in no order. */
const waiting = []

function dressedOthers() {
  let n = 0
  for (const r of remotePlayers.values()) if (r.person.dressed) n += 1
  return n
}

function next() {
  due = 0
  const { at } = runtime.player.person
  while (waiting.length > 0 && busy < (playing ? LATER : FIRST - dressedOthers())) {
    let best = 0
    for (let i = 1; i < waiting.length; i += 1) {
      if (waiting[i].person.at.distanceToSquared(at) < waiting[best].person.at.distanceToSquared(at)) best = i
    }
    busy += 1
    waiting.splice(best, 1)[0].go()
  }
}
/** In a moment, not now: people come a roomful at a time, and the nearest is among all of them. */
const callNext = () => {
  due ||= setTimeout(next, 0)
}

/**
 * Calls `start` when it's `person`'s turn. Returns what to call when they're done, or gone:
 * then it's the next one's.
 */
export function takeTurn(person, start) {
  let stuck = 0
  let over = false
  const turn = {
    person,
    go: () => {
      stuck = setTimeout(done, STUCK_MS)
      start()
    },
  }
  function done() {
    if (over) return
    over = true
    clearTimeout(stuck)
    const i = waiting.indexOf(turn)
    if (i >= 0) waiting.splice(i, 1)
    else busy -= 1
    callNext()
  }
  waiting.push(turn)
  callNext()
  return done
}

/** The loading screen is gone: from here on nothing may take long. */
export function startPlaying() {
  playing = true
  callNext()
}
export const isPlaying = () => playing

/** Whether you and the nearest others have your avatars on (or can't have them). */
export const nearestDressed = () => runtime.player.person.dressed && dressedOthers() >= Math.min(FIRST, remotePlayers.size)
