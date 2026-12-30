import { createProfile } from '../../shared/logic.js'
import { PlayerSession } from '../../shared/session.js'
import { roadX, SPAWN, STAGES, TREADMILL, treadmillZ, WIN_PAD, winPads } from '../../shared/world.js'

export const NOW = 1_800_000_000_000

/** Someone playing, for the tests and scripts/balance-sim.mjs: a session with a body to move. */
export function play(edit = () => {}, { rand = () => 0.5, tick = 0.1 } = {}) {
  const profile = createProfile('a', 'A')
  edit(profile)
  const pos = { ...SPAWN }
  const events = []
  let now = NOW
  const session = new PlayerSession(profile, { now, emit: (type, payload) => events.push({ type, ...payload }), getPosition: () => pos, rand })
  const g = {
    profile,
    pos,
    events,
    session,
    now: () => now,
    go: (x, z) => Object.assign(pos, { x, z }),
    send: (type, payload) => session.handle(type, payload, now),
    of: (type) => events.filter((e) => e.type === type),
    /** `seconds` of ticks, standing where you are. */
    wait(seconds) {
      for (let t = 0; t < seconds - 1e-9; t += tick) {
        now += tick * 1000
        session.tick(tick, now)
      }
    },
    /** On treadmill `i` for `seconds`. */
    train(i, seconds) {
      g.go(TREADMILL.x, treadmillZ(i))
      g.wait(tick)
      g.send('tread', { index: i })
      g.wait(seconds)
      g.send('hop')
    },
    /** Up the road as fast as you can, the boost held, onto stage `to`'s pad. `on` may do things on the way. */
    race(to, { double = false, sprint = true, on } = {}) {
      g.go(0, 2)
      g.wait(tick)
      const pad = winPads(to)[double ? 1 : 0]
      const wins = g.of('win').length
      const homes = g.of('home').length
      session.setSprint(sprint)
      for (let t = 0; t < 600; t += tick) {
        const speed = session.run?.speed ?? 17
        const near = pos.z - pad.z < WIN_PAD.side
        const tx = near ? pad.x : roadX(pos.z)
        const dx = tx - pos.x
        const dz = near ? pad.z - pos.z : -speed
        const l = Math.hypot(dx, dz) || 1
        const step = Math.min(l, speed * tick)
        if (!session.run?.caught) g.go(pos.x + (dx / l) * step, pos.z + (dz / l) * step)
        on?.(session.run, pos)
        g.wait(tick)
        if (g.of('win').length > wins) {
          g.go(SPAWN.x, SPAWN.z)
          g.wait(tick)
          return g.of('win').at(-1)
        }
        if (g.of('home').length > homes) break
      }
      g.go(SPAWN.x, SPAWN.z)
      g.wait(tick)
      return null
    },
    /** The furthest stage that can be cleared outright. */
    reach: () => Math.max(0, STAGES.findLastIndex((s) => s.need <= profile.strength)),
  }
  return g
}
