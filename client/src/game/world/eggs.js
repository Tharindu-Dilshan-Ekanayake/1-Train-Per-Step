import { LatheGeometry, Vector2 } from 'three'

import { EGG_SPOTS } from '@shared/world'
import { EGGS } from '@shared/balance'

import { STYLE } from '../materials'

const { SMOOTH, GLOW } = STYLE

const PROFILE = [[0, 0], [0.62, 0.1], [0.95, 0.42], [1.05, 0.85], [0.98, 1.35], [0.76, 1.85], [0.42, 2.22], [0, 2.38]]
/** An egg 2.4 m tall, its foot at 0. */
export const eggGeometry = new LatheGeometry(PROFILE.map(([x, y]) => new Vector2(x, y)), 10)

/** Little lumps on an egg's shell: [angle, height, size]. */
const spots = (p, color, style, list) => {
  for (const [a, y, s] of list) {
    const r = 1.02 - Math.max(0, y - 1) * 0.42
    p.slab(Math.sin(a) * r, y, Math.cos(a) * r, s, s, 0.22, color, [0, a, 0], style)
  }
}
const AROUND = [[0.4, 0.8, 0.42], [-0.7, 1.2, 0.36], [1.5, 1.4, 0.36], [2.6, 0.9, 0.42], [-1.9, 0.7, 0.4], [-2.8, 1.5, 0.34], [0.1, 1.6, 0.3]]

const LOOKS = [
  (p) => {
    spots(p, '#4fb82e', SMOOTH, AROUND)
    p.slab(0.35, 2.55, 0, 0.9, 0.12, 0.42, '#3fbf2a', [0, 0.3, 0.5], SMOOTH).slab(-0.35, 2.55, 0, 0.9, 0.12, 0.42, '#5fd83a', [0, -0.3, -0.5], SMOOTH)
  },
  (p) => {
    spots(p, '#ffd9a0', SMOOTH, AROUND.slice(1))
    p.tube(0, 1.9, 0, 1.35, 1.25, 0.16, '#7a3c1c', { sides: 10, style: SMOOTH }).tube(0, 2.04, 0, 0.78, 0.62, 0.7, '#8a4a22', { sides: 8, style: SMOOTH }).tube(0, 2.06, 0, 0.82, 0.8, 0.16, '#ffc21f', { sides: 8, style: SMOOTH })
  },
  (p) => {
    p.tube(0, 1.35, 0, 1.5, 1.25, 0.4, '#ee3b3b', { sides: 10 }).tube(0, 1.75, 0, 1.25, 0.5, 0.95, '#ee3b3b', { sides: 10 })
    for (const [x, y, z] of [[1.1, 1.75, 0.75], [-0.75, 1.8, 1.15], [0.3, 2.3, 0.75], [-1.15, 1.7, -0.6], [0.6, 1.8, -1.1]]) p.box(x, y - 0.18, z, 0.42, 0.36, 0.42, '#ffffff', SMOOTH)
  },
  (p) => {
    for (const [x, z, h, r] of [[0.8, 0.3, 1.5, -0.4], [-0.8, 0.2, 1.2, 0.45], [0.1, -0.8, 1.6, 0]]) p.tube(x, 1.5, z, 0.32, 0.03, h, '#e8fbff', { sides: 5, style: GLOW, rotation: [0, 0, r] })
    spots(p, '#ffffff', GLOW, AROUND.slice(0, 5))
  },
  (p) => {
    p.tube(0, 0.62, 0, 1.08, 1.09, 0.26, '#ffffff', { sides: 10, style: SMOOTH }).tube(0, 1.22, 0, 1.07, 1, 0.26, '#ff3b6c', { sides: 10, style: SMOOTH })
    p.box(0, 2.3, 0, 0.18, 0.9, 0.18, '#ffffff', SMOOTH).ball(0, 3.3, 0, 0.42, '#ff3b6c')
  },
  (p) => {
    for (const [x, z, h, r] of [[0.95, 0.2, 1.7, -0.5], [-0.95, 0.1, 1.5, 0.55], [0.2, -0.9, 2, 0], [0.4, 0.8, 1.2, -0.2]]) p.tube(x, 1, z, 0.34, 0.03, h, '#d88aff', { sides: 5, style: GLOW, rotation: [r ? 0 : -0.3, 0, r] })
  },
  (p) => {
    spots(p, '#ffe53b', GLOW, AROUND)
    p.tube(0, 1.05, 0, 1.75, 1.72, 0.1, '#7fe6ff', { sides: 12, style: GLOW, rotation: [0.3, 0, 0.2] })
  },
]

/** One egg standing where the pen is. */
export function drawEgg(pen, i) {
  pen.shape(eggGeometry, { color: i === 2 ? '#fff0d8' : EGGS[i].color, style: i === 5 || i === 6 ? GLOW : SMOOTH })
  LOOKS[i](pen)
}

/** The eggs on their steps, each on a red plate. */
export function buildEggs(pen) {
  EGG_SPOTS.forEach(({ x, y, z }, i) => {
    pen.at(x, z, 1, Math.PI, y)
    pen.box(0, 0, 0, 3.2, 0.2, 3, '#3c4150').box(0, 0.05, 0, 2.6, 0.27, 2.4, '#d8283a')
    pen.at(x, z, 1, Math.PI, y + 0.32)
    drawEgg(pen, i)
  })
}
