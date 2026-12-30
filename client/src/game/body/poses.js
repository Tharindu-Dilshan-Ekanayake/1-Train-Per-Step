/**
 * How a body holds itself: standing, running with a load, in the air, flat on its face, and
 * every emote (shared/emotes.js). Only angles; bodyMaterial.js turns them into limbs.
 */

/** Strides a metre, and radians a second on a treadmill. */
export const STRIDE = 0.62
export const TREAD_PHASE = 11.5

const lift = { y: 0, spin: 0 }
const { sin, cos, abs, min, max, PI } = Math

/** Emotes: `t` seconds in; sets angles straight on the pose. `m` 0-1 is how much of it shows. */
const EMOTES = {
  /** Both arms up and bent, chest out, side to side. */
  flex: (t, p) => {
    const beat = sin(t * 4)
    p.armL.set(0.15, 1.5, 1.9 + beat * 0.25)
    p.armR.set(0.15, 1.5, 1.9 - beat * 0.25)
    p.lean.set(-0.12, sin(t * 2) * 0.4, 0)
    p.head.set(-0.1, sin(t * 2) * 0.35, 0)
    p.legL.y = p.legR.y = 0.2
  },
  hi: (t, p) => {
    p.armR.set(0.1, 2.6 + sin(t * 11) * 0.35, 0.3)
    p.head.z = sin(t * 5) * 0.12
  },
  dance: (t, p) => {
    const b = t * 7
    p.armL.set(1.2 + sin(b) * 0.9, 0.4, 1.3)
    p.armR.set(1.2 - sin(b) * 0.9, 0.4, 1.3)
    p.legL.set(max(0, sin(b)) * 0.7, 0.12, max(0, sin(b)) * 1.1)
    p.legR.set(max(0, -sin(b)) * 0.7, 0.12, max(0, -sin(b)) * 1.1)
    p.lean.set(0.05, sin(b) * 0.35, sin(b / 2) * 0.2)
    p.head.x = sin(b * 2) * 0.15
    lift.y += abs(sin(b)) * 0.12
  },
  laugh: (t, p) => {
    const h = sin(t * 16) * 0.08
    p.armL.set(0.75, 0.05, 1.5)
    p.armR.set(0.75, 0.05, 1.5)
    p.lean.set(-0.22 + h, 0, 0)
    p.head.set(-0.35 + h, 0, 0)
    lift.y += abs(h) * 0.3
  },
  spin: (t, p) => {
    p.armL.set(0, 1.5, 0)
    p.armR.set(0, 1.5, 0)
    p.legR.set(0.5, 0, 1.2)
    lift.spin = t * 13
  },
  cry: (t, p) => {
    const h = sin(t * 9) * 0.06
    p.armL.set(1.9, -0.25, 1.5 + h)
    p.armR.set(1.9, -0.25, 1.5 - h)
    p.lean.set(0.25 + h, 0, 0)
    p.head.set(0.35, 0, 0)
  },
  angry: (t, p) => {
    const s = sin(t * 18)
    p.armL.set(-0.2, 0.35, 0.5 + s * 0.1)
    p.armR.set(-0.2, 0.35, 0.5 - s * 0.1)
    p.lean.set(0.18, s * 0.05, 0)
    p.head.set(0.2, s * 0.15, 0)
    p.legR.set(max(0, sin(t * 9)) * 0.7, 0, max(0, sin(t * 9)) * 1.2)
  },
  /** Asleep on their feet. */
  sleep: (t, p) => {
    const b = sin(t * 1.6)
    p.armL.set(0.05, 0.05, 0.1)
    p.armR.set(0.05, 0.05, 0.1)
    p.lean.set(0.3 + b * 0.05, 0, 0.05)
    p.head.set(0.6 + b * 0.08, 0, 0.12)
  },
}

const p = { armL: null, armR: null, legL: null, legR: null, head: null, lean: null }

/** Poses `person` for this frame; returns how far off the ground and round it takes them. */
export function poseBody(person, pose) {
  p.armL = pose.uArmL.value
  p.armR = pose.uArmR.value
  p.legL = pose.uLegL.value
  p.legR = pose.uLegR.value
  p.head = pose.uHead.value
  p.lean = pose.uLean.value
  lift.y = 0
  lift.spin = 0
  const { phase, stride: k, air, bulk, strain, emote } = person
  const t = person.emoteTime
  // Big arms don't hang straight down.
  const out = 0.07 + bulk * 0.2
  const breath = sin(phase * 0.15 + t * 2) * 0.03

  const s = sin(phase)
  const c = cos(phase)
  // Leaning into the load: all the more the heavier it is.
  const push = k * (0.12 + 0.12 * min(1, person.speed / 17) + (person.load ? 0.12 + strain * 0.35 : 0))
  p.legL.set(k * s * 0.95, 0.03 + bulk * 0.05, k * max(0, -c) * 1.35 + k * 0.15)
  p.legR.set(-k * s * 0.95, 0.03 + bulk * 0.05, k * max(0, c) * 1.35 + k * 0.15)
  p.armL.set(-k * s * 1.05 + push * 0.4, out + breath, 0.12 + k * 1.15)
  p.armR.set(k * s * 1.05 + push * 0.4, out + breath, 0.12 + k * 1.15)
  p.lean.set(push, k * s * 0.16, 0)
  p.head.set(-push * 0.7 + breath, 0, 0)
  lift.y = k * abs(c) * 0.09

  if (air > 0.01) {
    const a = air
    p.armL.set(p.armL.x * (1 - a) + 0.5 * a, out + 1.3 * a, 0.5)
    p.armR.set(p.armR.x * (1 - a) + 0.5 * a, out + 1.3 * a, 0.5)
    p.legL.set(p.legL.x * (1 - a) + 0.8 * a, 0.08, p.legL.z * (1 - a) + 1.2 * a)
    p.legR.set(p.legR.x * (1 - a) - 0.2 * a, 0.08, p.legR.z * (1 - a) + 0.6 * a)
  }
  if (person.fallen > 0.01) {
    // Face down, arms and legs going.
    const w = sin(phase * 0.5 + t * 14)
    p.armL.set(2.6, 0.5, 0.3 + w * 0.3)
    p.armR.set(2.6, 0.5, 0.3 - w * 0.3)
    p.legL.set(0, 0.2, 0.7 + w * 0.6)
    p.legR.set(0, 0.2, 0.7 - w * 0.6)
    p.lean.set(0, 0, 0)
    p.head.set(-0.5, w * 0.2, 0)
    return lift
  }
  EMOTES[emote]?.(t, p)
  if (emote && k > 0.1) {
    // On the move the legs go on running.
    p.legL.set(k * s * 0.95, 0.05, k * max(0, -c) * 1.35)
    p.legR.set(-k * s * 0.95, 0.05, k * max(0, c) * 1.35)
  }
  lift.spin %= PI * 2
  return lift
}
