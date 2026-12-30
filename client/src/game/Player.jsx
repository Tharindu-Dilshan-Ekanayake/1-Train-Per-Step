import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'

import { headingAngle, stepMover } from '@shared/mover'
import { createRun, pullOf, ram, stepRun, WALK_SPEED } from '@shared/run'
import { inLobby, TREADMILL, treadmillAt, treadmillZ } from '@shared/world'

import { sfx } from '../audio/sfx'
import { useBloxity } from '../bloxity/BloxityContext'
import { actions } from '../net/actions'
import { shareLook } from '../net/connection'
import { getGame } from '../store/game'
import Body from './body/Body'
import { STRIDE, TREAD_PHASE } from './body/poses'
import { clearScrapes } from './body/scrapes'
import { keepEmote } from './emotes'
import { footsteps } from './footsteps'
import { caught, rammed, runStarted } from './moments'
import { placePlayer, runtime } from './runtime'
import useKeyboard from './useKeyboard'

/** How hard the chaser throws you (m/s), along and up. */
const KNOCK = 17
const KNOCK_UP = 8.5

/** Feet on treadmill `index`, facing its screen. */
function getOn(index) {
  const { player } = runtime
  placePlayer(TREADMILL.x + 0.2, TREADMILL.h, treadmillZ(index), { hx: -1, hz: 0, soft: true })
  player.pad = index
  actions.tread(index)
  sfx.treadmillEnter()
}

function getOff() {
  const { player } = runtime
  player.left = player.pad
  player.pad = -1
  actions.hop()
  sfx.treadmillStop()
}

/**
 * You, moved by your keys or the joystick, relative to the camera.
 *
 * No physics engine: the ground is flat and everything solid in the lobby is a box, which
 * shared/mover.js keeps you out of. Walking onto an open treadmill sets you running on it
 * until you walk or jump off; crossing the start line starts a run, stepped here with the same
 * rules the server decides by (shared/run.js).
 *
 * Reads and writes `runtime`; never touches React state per frame.
 *
 * @param {{ onAvatarReady?: () => void }} props
 */
export function Player({ onAvatarReady }) {
  const keys = useKeyboard()
  const held = useRef(false)
  /** On a treadmill: the stick has been let go since you walked on. */
  const rested = useRef(false)

  const { avatar, proportions } = useBloxity()
  const { person } = runtime.player
  useEffect(() => shareLook(avatar, proportions), [avatar, proportions])

  useFrame((_state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const { player, input, camera } = runtime
    // The same one for good; taken from here since React minds what's drawn being written to.
    const { person: me } = player
    const m = player.mover
    const k = keys.current
    const now = performance.now()

    const still = player.frozen || Boolean(runtime.run?.caught)
    const pressed = k.jump || input.jump
    const jump = pressed && !held.current && !still
    held.current = pressed
    input.sprint = k.sprint || input.boost

    let side = 0
    let ahead = 0
    if (!still) {
      side = (k.right ? 1 : 0) - (k.left ? 1 : 0) + input.joyX
      ahead = (k.forward ? 1 : 0) - (k.backward ? 1 : 0) + input.joyY
      const l = Math.hypot(side, ahead)
      if (l > 1) {
        side /= l
        ahead /= l
      }
    }
    const pushing = Math.hypot(side, ahead) > 0.3

    if (player.pad >= 0) {
      if (!pushing) rested.current = true
      if (jump || (pushing && rested.current)) getOff()
      else {
        // Running on the spot.
        me.phase += TREAD_PHASE * dt
        me.stride += (1 - me.stride) * Math.min(1, 10 * dt)
        me.speed = 0
        me.air += (0 - me.air) * Math.min(1, 12 * dt)
        me.at.set(m.x, m.y, m.z)
        me.yaw = headingAngle(m.hx, m.hz)
        me.anim = player.anim = 'run'
        keepEmote(now, false)
        return
      }
    }

    const sin = Math.sin(camera.yaw)
    const cos = Math.cos(camera.yaw)
    const { run } = runtime
    stepMover(m, -sin * ahead + cos * side, -cos * ahead - sin * side, jump, dt, run ? run.speed : WALK_SPEED)
    if (m.event === 'jump') sfx.jump()
    else if (m.event === 'land') sfx.jumpLand()
    player.position.set(m.x, m.y, m.z)

    // Over the line, a run begins; back over it, it's off.
    if (inLobby(m.z)) {
      if (run && !run.caught) runtime.run = null
    } else if (!run && !player.frozen) {
      runtime.run = createRun()
      clearScrapes()
      runStarted()
    } else if (run && !run.caught) {
      const { strength } = getGame().profile
      const before = run.boost
      stepRun(run, m, strength, m.speed > 1.5, dt, input.sprint)
      if (run.boost && !before) sfx.boost()
      if (run.caught) {
        actions.caught()
        caught()
      }
      me.strain = Math.max(0, 1 - Math.min(1, pullOf(run, strength)))
    } else if (run?.caught && ram(run, m, dt)) {
      // Thrown the way it was going, face first.
      const { hx, hz } = run.chaser
      m.hx = hx
      m.hz = hz
      m.vx = hx * KNOCK
      m.vz = hz * KNOCK
      m.vy = KNOCK_UP
      m.ground = false
      rammed()
    }
    const going = runtime.run
    me.load = going ? going.stage + 1 : 0
    me.boost = Boolean(going?.boost && !going.caught)
    if (me.pose) me.pose.uHot.value += ((going?.tired ? 1 : 0) - me.pose.uHot.value) * Math.min(1, 4 * dt)

    footsteps(m, dt)
    const moving = m.speed > 0.6
    me.phase += m.speed * STRIDE * dt * (me.load && me.strain > 0.6 ? 1.3 : 1)
    me.stride += ((moving && m.ground ? Math.min(1, 0.35 + m.speed / 14) : 0) - me.stride) * Math.min(1, 10 * dt)
    me.air += ((m.ground ? 0 : 1) - me.air) * Math.min(1, 12 * dt)
    me.speed = m.speed
    me.at.set(m.x, m.y, m.z)
    me.yaw = headingAngle(m.hx, m.hz)
    player.anim = me.anim = going?.hit > 0 ? 'fall' : m.ground ? (moving ? 'walk' : 'idle') : 'jump'
    keepEmote(now, moving || !m.ground || player.anim === 'fall')

    // Walked onto a treadmill: off you go. (One you just got off has to be left first.)
    if (!m.ground || player.frozen) return
    const pad = treadmillAt(m.x, m.z, -0.3)
    if (pad !== player.left) player.left = -1
    if (pad >= 0 && player.left !== pad && getGame().openPads[pad]) {
      rested.current = false
      getOn(pad)
    }
  })

  return <Body person={person} equipped={avatar} local onReady={onAvatarReady} />
}

export default Player
