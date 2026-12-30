import { clampToWorld, groundAt, SOLIDS, START_Z } from './world.js'

/** Walking, running and jumping on flat ground. The client moves you with it. */

const RADIUS = 0.55
const GRAVITY = 34
const JUMP = 11.5
/** How fast your speed follows the stick (1/s), on the ground and in the air. */
const GRIP = 12
const AIR_GRIP = 5
const TURN = 14

export const createMover = (x = 0, y = 0, z = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, hx: 0, hz: -1, speed: 0, ground: true, event: '' })

export function placeMover(m, x, y, z) {
  m.x = x
  m.y = y
  m.z = z
  m.vx = m.vy = m.vz = m.speed = 0
  m.ground = true
  m.event = ''
}

/**
 * Moves `m` for `dt` seconds towards (ix, iz), each -1..1, at up to `speed` m/s. Sets
 * `m.event` to 'jump' or 'land' when that happens, else ''.
 */
export function stepMover(m, ix, iz, jump, dt, speed) {
  m.event = ''
  const k = 1 - Math.exp(-(m.ground ? GRIP : AIR_GRIP) * dt)
  m.vx += (ix * speed - m.vx) * k
  m.vz += (iz * speed - m.vz) * k
  if (jump && m.ground) {
    m.vy = JUMP
    m.ground = false
    m.event = 'jump'
  }
  let x = m.x + m.vx * dt
  let z = m.z + m.vz * dt
  // Out of anything solid, the shortest way.
  if (z > START_Z - 1) {
    for (const s of SOLIDS) {
      const left = x - (s[0] - RADIUS)
      const right = s[1] + RADIUS - x
      const back = z - (s[2] - RADIUS)
      const front = s[3] + RADIUS - z
      if (left <= 0 || right <= 0 || back <= 0 || front <= 0) continue
      const least = Math.min(left, right, back, front)
      if (least === left) x -= left
      else if (least === right) x += right
      else if (least === back) z -= back
      else z += front
    }
  }
  const at = clampToWorld(x, 0, z)
  m.x = at.x
  m.z = at.z

  const floor = groundAt(m.x, m.z, m.y)
  if (m.ground) {
    // Up and down steps; off a higher edge you fall.
    if (m.y - floor > 0.5) m.ground = false
    else m.y += (floor - m.y) * Math.min(1, 20 * dt)
  }
  if (!m.ground) {
    m.vy -= GRAVITY * dt
    m.y += m.vy * dt
    if (m.y <= floor && m.vy <= 0) {
      m.y = floor
      m.vy = 0
      m.ground = true
      m.event = 'land'
    }
  }
  m.speed = Math.hypot(m.vx, m.vz)
  const push = Math.hypot(ix, iz)
  if (push > 0.05) {
    const t = Math.min(1, TURN * dt)
    let hx = m.hx + (ix / push - m.hx) * t
    let hz = m.hz + (iz / push - m.hz) * t
    // Turning right round would go through nothing: a nudge to one side.
    if (Math.hypot(hx, hz) < 0.1) {
      hx = m.hz
      hz = -m.hx
    }
    const l = Math.hypot(hx, hz)
    m.hx = hx / l
    m.hz = hz / l
  }
  return m
}

/** The heading (hx, hz) as an angle, and back: 0 faces south (+z). */
export const headingAngle = (hx, hz) => Math.atan2(hx, hz)
