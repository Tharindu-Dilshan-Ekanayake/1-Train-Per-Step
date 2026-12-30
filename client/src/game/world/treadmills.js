import { TREADMILLS } from '@shared/balance'
import { TREADMILL, treadmillZ } from '@shared/world'

import { STYLE } from '../materials'

const { SMOOTH, GLOW, BELT, NEON, STARS, WATER } = STYLE

/** The colours of each treadmill, from the start line down, and what crackles about it; `glow` is its light (MillGlow.jsx). */
export const MILL_LOOKS = [
  { frame: '#7a8296', trim: '#59617a', belt: '#4c5264', light: '#7fd4ff', post: '#4a5064' },
  { frame: '#8dff2a', trim: '#5ac818', belt: '#1f2a1a', light: '#d8ffa0', post: '#6ee01c', extra: skulls, glow: ['#8dff2a', '#d8ffa0'] },
  { frame: '#9a35f0', trim: '#c86bff', belt: '#2a1048', light: '#ff9af0', post: '#7a1fd0', extra: tongues('#e05cff', '#9a35f0'), glow: ['#c86bff', '#ff9af0'] },
  { frame: '#5fb8f6', trim: '#d8f6ff', belt: '#a8dcf6', light: '#ffffff', post: '#2f6fd8', extra: flake, glow: ['#7fe9ff', '#ffffff'] },
  { frame: '#ff5a1c', trim: '#ffb02e', belt: '#ff7a1c', light: '#ffe08a', post: '#8a2a14', beltStyle: NEON, extra: tongues('#ffc21f', '#ff4a14'), glow: ['#ff8a2e', '#ffe14a'] },
  { frame: '#ffc21f', trim: '#fff08a', belt: '#5a3a0c', light: '#fffbd0', post: '#d88a0c', extra: bolts, glow: ['#ffe53b', '#fffbd0'] },
  { frame: '#c81428', trim: '#ff3b4a', belt: '#3a060c', light: '#ff8a94', post: '#7a0a18', extra: tongues('#ff3b4a', '#a80c1c'), glow: ['#ff3b4a', '#ff9a8a'] },
  { frame: '#5a1fd0', trim: '#c84cff', belt: '#1a0a4a', light: '#f0b0ff', post: '#3a1290', beltStyle: STARS, extra: vortex, glow: ['#c84cff', '#ff9af0'] },
  { frame: '#123a9a', trim: '#2fd0ff', belt: '#0a1c50', light: '#a0f0ff', post: '#0e2a78', beltStyle: STARS, extra: vortex, glow: ['#3fd8ff', '#5f8cff'] },
]

function skulls(p) {
  for (const [x, y, z, s] of [[0, 0.52, 0.9, 1], [0.95, 3.3, -2.3, 0.62], [-0.95, 3.3, -2.3, 0.62]]) {
    const flat = y < 1
    const put = (dx, dy, w, h, c) => (flat ? p.box(x + dx * s, y, z - dy * s, w * s, 0.04, h * s, c, GLOW) : p.box(x + dx * s, y + (dy - h / 2) * s, z, w * s, h * s, 0.08, c, GLOW))
    put(0, 0.1, 0.9, 0.7, '#c8ff3a')
    put(0, -0.38, 0.5, 0.26, '#c8ff3a')
    for (const e of [-0.2, 0.2]) {
      if (flat) p.box(x + e * s, y + 0.03, z - 0.05 * s, 0.22 * s, 0.03, 0.26 * s, '#1f2a1a', SMOOTH)
      else p.box(x + e * s, y - 0.06 * s, z + 0.03, 0.22 * s, 0.26 * s, 0.08, '#1f2a1a', SMOOTH)
    }
  }
}

/** Flames, or anything that licks up round the edges. */
function tongues(light, deep) {
  return (p) => {
    for (const [x, z, h] of [[-1.62, -1.5, 1.3], [-1.66, 0.2, 0.9], [-1.6, 1.7, 1.2], [1.62, -0.9, 1.1], [1.66, 0.9, 1.4], [1.6, 2, 0.8], [-0.9, 2.45, 0.9], [0.5, 2.48, 1.1], [1.3, -2.9, 4.3], [-1.3, -2.9, 4.5]]) {
      const base = h > 4 ? 3.2 : 0.25
      p.tube(x, base, z, 0.3, 0.02, h - (h > 4 ? 3.2 : 0), z % 2 > 0.5 ? light : deep, { sides: 4, style: GLOW, rotation: [0, 0, x * 0.06] })
    }
  }
}

function flake(p) {
  for (let i = 0; i < 3; i += 1) p.box(0, 0.51, 0.7, 0.2, 0.03 + i * 0.012, 2, '#ffffff', GLOW, (i * Math.PI) / 3)
  for (const x of [-1.2, -0.4, 0.4, 1.2]) p.tube(x, 2.9, -2.3, 0.13, 0.02, 0.55, '#d8f6ff', { sides: 4, style: GLOW, rotation: [Math.PI, 0, 0] })
}

function bolts(p) {
  for (const [x, y, z, s, r] of [[-1.75, 1, 1.6, 1, 0.3], [1.8, 1.2, 0.2, 1.2, -0.4], [-1.8, 1.6, -1, 1.3, 0.5], [1.5, 4.2, -2.7, 1.2, -0.3], [-1.4, 4.3, -2.7, 1, 0.4], [0.2, 0.7, 2.6, 0.9, 1.2]]) {
    p.slab(x, y, z, 0.13, 1.1 * s, 0.13, '#fff08a', [0, 0.4, r], GLOW)
    p.slab(x + 0.25 * s, y + 0.75 * s, z, 0.13, 0.8 * s, 0.13, '#ffd21f', [0, 0.4, r - 1], GLOW)
  }
}

/** The dark middle of a vortex over the console; its arms turn round it in MillGlow.jsx. */
function vortex(p) {
  p.tube(0, 4.7, -3, 0.62, 0.62, 0.12, '#0c0620', { sides: 10, style: GLOW, rotation: [Math.PI / 2, 0, 0] })
}

/** The treadmills, each on the deck (of colour `floor`), its runner facing west. */
export function buildTreadmills(pen, floor) {
  TREADMILLS.forEach((_, i) => {
    const t = MILL_LOOKS[i]
    const { h, long, wide } = TREADMILL
    // The last has a floor of its own, edged in light.
    if (i === TREADMILLS.length - 1) pen.at(TREADMILL.x, treadmillZ(i), 1, Math.PI / 2).box(0, 0.25, 0.1, 5.6, 0.06, 7.4, '#ff5cf0', GLOW).box(0, 0.25, 0.1, 5.1, 0.1, 6.9, '#8a1fd8', WATER)
    pen.at(TREADMILL.x, treadmillZ(i), 1, Math.PI / 2)
    pen.shade(() => {
      pen.box(0, 0.05, 0, wide + 0.3, h - 0.16, long + 0.3, t.trim)
      pen.box(0, 0.06, 0, wide - 0.6, h - 0.06, long, t.belt, t.beltStyle ?? BELT)
      for (const s of [-1, 1]) {
        pen.box(s * (wide / 2 - 0.12), 0.06, 0, 0.42, h + 0.12, long + 0.1, t.frame)
        pen.box(s * (wide / 2 - 0.2), 0.06, -2.75, 0.5, 3, 0.5, t.post)
        pen.slab(s * (wide / 2 - 0.2), 1.9, -2.1, 0.24, 0.24, 1.6, t.frame, [0.25, 0, 0], SMOOTH)
      }
      // The console and its screen.
      pen.box(0, 2.3, -2.85, wide - 0.9, 0.35, 0.36, t.post)
      pen.slab(0, 3.25, -2.75, wide + 0.4, 1.15, 0.5, t.frame, [-0.35, 0, 0])
      pen.slab(0, 3.33, -2.53, wide - 0.8, 0.72, 0.2, t.light, [-0.35, 0, 0], GLOW)
    }, floor, { y: 0.25, maxX: -11.3 })
    t.extra?.(pen)
  })
}
