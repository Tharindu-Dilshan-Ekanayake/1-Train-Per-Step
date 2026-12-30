import { STYLE } from '../materials'

/**
 * Everything that stands about in the lobby and beside the road, each drawn with a Pen that's
 * already at its spot. Facing +z. Colours can be passed to the ones that come in several.
 */

const { SMOOTH, GLOW, WATER, NEON, PLANK, CHECKER } = STYLE
const WOOD = '#8a4a1c'
const PALE = '#b8743a'
const T = Math.PI / 4

export const PROPS = {
  // --- Trees and plants ---
  tree(p, { leaf = '#3fbf2a', top = '#7fe03a', trunk = '#8a2f22', fruit } = {}) {
    p.tube(0, 0, 0, 0.75, 0.5, 3.2, trunk, { sides: 6 })
    p.tube(0, 2.9, 0, 2.6, 2.9, 1.5, leaf)
    p.tube(0, 4.4, 0, 2.9, 1.7, 1, leaf)
    p.tube(0, 5.4, 0, 1.7, 1.3, 0.8, top)
    if (fruit) for (const [x, y, z] of [[2.5, 3.6, 0.9], [-1.4, 3.9, 2.4], [0.6, 3.3, 2.75], [-2.7, 3.4, -0.4]]) p.box(x, y, z, 0.6, 0.6, 0.6, fruit, SMOOTH)
  },
  pine(p, { leaf = '#1f8f56', snow } = {}) {
    p.tube(0, 0, 0, 0.5, 0.4, 1.4, '#6a3c20', { sides: 6 })
    for (const [i, r] of [2.5, 2, 1.45, 0.9].entries()) {
      p.tube(0, 1.2 + i * 1.5, 0, r, r * 0.35, 1.6, leaf, { turn: i * 0.4 })
      if (snow) p.tube(0, 1.75 + i * 1.5, 0, r * 0.68, r * 0.2, 1.14, snow, { turn: i * 0.4 })
    }
  },
  palm(p, { leaf = '#3fc43a' } = {}) {
    p.tube(0, 0, 0, 0.5, 0.42, 2.2, PALE, { sides: 6 })
    p.tube(0.35, 2, 0, 0.42, 0.34, 2.4, '#a86a34', { sides: 6, rotation: [0, 0, -0.16] })
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2
      p.slab(0.6 + Math.cos(a) * 1.25, 4.35, Math.sin(a) * 1.25, 2.6, 0.18, 0.9, leaf, [0, -a, -0.32])
    }
    p.box(0.85, 3.9, 0.3, 0.45, 0.45, 0.45, '#7a4a20', SMOOTH)
  },
  cactus(p, { color = '#3fae3a' } = {}) {
    p.tube(0, 0, 0, 0.62, 0.55, 3.6, color)
    p.box(1.05, 1.5, 0, 1.2, 0.6, 0.6, color).box(1.4, 1.9, 0, 0.6, 1.4, 0.6, color)
    p.box(-1, 1, 0, 1.1, 0.55, 0.55, color).box(-1.35, 1.4, 0, 0.55, 1, 0.55, color)
    p.box(0, 3.6, 0, 0.5, 0.3, 0.5, '#ff70b8', SMOOTH)
  },
  dead(p, { color = '#4a3a4e' } = {}) {
    p.tube(0, 0, 0, 0.6, 0.35, 3.4, color, { sides: 6 })
    p.slab(0.9, 3.4, 0, 0.3, 2, 0.3, color, [0, 0, -0.9]).slab(-0.8, 3.9, 0.2, 0.3, 2.2, 0.3, color, [0.2, 0, 0.7]).slab(0.1, 4.2, 0, 0.26, 1.6, 0.26, color, [0.3, 0, -0.2])
  },
  sunflower(p) {
    p.box(0, 0, 0, 0.2, 2.2, 0.2, '#3f9a2a', SMOOTH)
    p.slab(0, 2.5, 0.1, 1.3, 1.3, 0.16, '#ffd21f', [-0.2, 0, 0], SMOOTH).slab(0, 2.5, 0.1, 1.3, 1.3, 0.15, '#ffb91f', [-0.2, 0, T], SMOOTH)
    p.slab(0, 2.5, 0.2, 0.66, 0.66, 0.16, '#6d3a14', [-0.2, 0, 0], SMOOTH)
    p.box(0.35, 0.9, 0, 0.6, 0.1, 0.3, '#4fbf34', SMOOTH)
  },
  wheat(p) {
    for (const [x, z] of [[0, 0], [0.5, 0.3], [-0.45, 0.2], [0.2, -0.45], [-0.3, -0.4]]) p.box(x, 0, z, 0.12, 1.2, 0.12, '#d8a02a', SMOOTH).box(x, 1.1, z, 0.26, 0.6, 0.26, '#ffd34a', SMOOTH)
  },
  flowers(p, { color = '#ff7ac0' } = {}) {
    for (const [x, z, c] of [[0, 0, color], [0.7, 0.4, '#ffffff'], [-0.6, 0.5, '#ffe14a'], [0.2, -0.7, color]]) p.box(x, 0, z, 0.12, 0.5, 0.12, '#3f9a2a', SMOOTH).box(x, 0.5, z, 0.44, 0.24, 0.44, c, SMOOTH)
  },
  bush(p, { color = '#2fa02c' } = {}) {
    p.box(0, 0, 0, 2.2, 1, 1.5, color).box(0.4, 0.9, 0.1, 1.2, 0.5, 1, color).box(-1, 0, 0.4, 1, 0.7, 1.1, color)
  },
  grass(p, { color = '#2f9a2a' } = {}) {
    p.slab(0.15, 0.35, 0, 0.16, 0.8, 0.16, color, [0, 0, -0.3], SMOOTH).slab(-0.15, 0.35, 0.1, 0.16, 0.8, 0.16, color, [0.2, 0, 0.35], SMOOTH).slab(0, 0.4, -0.1, 0.16, 0.9, 0.16, color, [-0.2, 0, 0], SMOOTH)
  },
  mushroom(p, { color = '#ee3b3b' } = {}) {
    p.tube(0, 0, 0, 0.7, 0.55, 2.4, '#fff0d8')
    p.tube(0, 2.2, 0, 2.2, 1.6, 0.8, color).tube(0, 3, 0, 1.6, 0.7, 0.8, color)
    for (const [x, y, z] of [[1.7, 2.35, 0.9], [-0.7, 2.4, 1.75], [0.5, 3.3, 0.95], [-1.1, 3.1, 0.6]]) p.box(x, y, z, 0.55, 0.5, 0.55, '#ffffff', SMOOTH)
  },
  coral(p, { color = '#ff6a8a' } = {}) {
    p.box(0, 0, 0, 0.6, 2, 0.6, color).box(0.8, 0.9, 0, 1.1, 0.5, 0.5, color).box(1.1, 1.3, 0, 0.5, 1.2, 0.5, color).box(-0.7, 0.5, 0, 0.9, 0.45, 0.45, color).box(-0.95, 0.9, 0, 0.45, 1, 0.45, color)
  },
  // --- Rocks and hills ---
  rock(p, { color = '#5f7a9a' } = {}) {
    p.tube(0, 0, 0, 1.2, 0.75, 1.1, color, { sides: 6 }).tube(0.9, 0, 0.6, 0.65, 0.4, 0.6, color, { sides: 5 })
  },
  mossy(p) {
    p.tube(0, 0, 0, 1.4, 1, 1.5, '#6f7684', { sides: 6 }).tube(0, 1.5, 0, 1.02, 0.8, 0.25, '#7ed03a', { sides: 6 }).tube(-1.3, 0, 0.8, 0.8, 0.5, 0.8, '#7f8694', { sides: 5 })
  },
  hill(p, { color = '#3fb82c', top = '#8ee03a' } = {}) {
    p.tube(0, 0, 0, 13, 10.5, 4, color, { sides: 10 }).tube(1, 4, 0, 9, 6.8, 3.4, color, { sides: 10, turn: 0.3 }).tube(1.6, 7.4, 0, 5.8, 4, 2.4, color, { sides: 9 }).tube(1.6, 9.8, 0, 4, 3, 0.8, top, { sides: 9 })
  },
  mesa(p, { color = '#d8622a', top = '#f08a4a' } = {}) {
    p.tube(0, 0, 0, 8, 6.6, 5, color, { sides: 8 }).tube(0, 5, 0, 7, 6.8, 1.4, top, { sides: 8 }).tube(0, 6.4, 0, 6, 5.4, 4.6, color, { sides: 8 }).tube(0, 11, 0, 6, 5.6, 1.2, top, { sides: 8 })
  },
  peak(p, { color = '#6f93c8', top = '#ffffff' } = {}) {
    p.tube(0, 0, 0, 14, 5, 15, color, { sides: 6 }).tube(0, 15, 0, 5, 0.6, 7, top, { sides: 6 }).tube(11, 0, 3, 9, 1, 11, color, { sides: 5 })
  },
  dune(p, { color = '#f2b83a' } = {}) {
    p.tube(0, 0, 0, 12, 7, 2.4, color, { sides: 10 }).tube(2, 2.4, 0, 6.5, 2.5, 1.6, color, { sides: 9 })
  },
  crystal(p, { color = '#c86bff', light = '#ff9af0' } = {}) {
    p.tube(0, 0, 0, 0.9, 0.7, 3, color, { sides: 6, style: SMOOTH }).tube(0, 3, 0, 0.7, 0.05, 1.3, light, { sides: 6, style: GLOW })
    p.tube(1.1, -0.2, 0.3, 0.55, 0.05, 2.6, light, { sides: 5, style: GLOW, rotation: [0, 0, -0.35] }).tube(-1, -0.2, 0.2, 0.5, 0.05, 2.2, color, { sides: 5, style: SMOOTH, rotation: [0, 0, 0.4] })
  },
  spike(p, { color = '#9fe6ff', light = '#e8fbff' } = {}) {
    p.tube(0, 0, 0, 1, 0.05, 4.6, color, { sides: 5, style: SMOOTH }).tube(1.2, 0, 0.4, 0.7, 0.05, 2.8, light, { sides: 5, style: SMOOTH }).tube(-1, 0, 0.6, 0.6, 0.05, 2.1, color, { sides: 5, style: SMOOTH })
  },
  lava(p) {
    p.tube(0, 0, 0, 2.4, 1.2, 2.6, '#3a2420', { sides: 7 }).tube(0, 2.45, 0, 1.12, 1.12, 0.22, '#ff7a1c', { sides: 7, style: NEON }).box(1.2, 0.2, 1.4, 0.5, 1.4, 0.4, '#ff8a1c', GLOW)
  },
  pool(p, { color = '#38b8ff', rim = '#e8a24a', style = WATER } = {}) {
    p.tube(0, 0, 0, 4, 3.7, 0.3, rim, { sides: 10 }).tube(0, 0.3, 0, 3.3, 3.3, 0.06, color, { sides: 10, style })
  },
  fall(p) {
    p.tube(0, 0, 0, 5, 3.8, 9, '#e88a3a', { sides: 8 }).tube(0, 9, 0, 4, 3.6, 0.8, '#5ed03a', { sides: 8 })
    p.box(0, 0, 4, 2.4, 9.4, 1, '#38c0ff', WATER).box(0, 0, 5.2, 4.4, 0.35, 2.4, '#9fe6ff', WATER)
  },
  crater(p) {
    p.tube(0, 0, 0, 4, 3, 1, '#b8bccb', { sides: 10 }).tube(0, 1, 0, 2.5, 2.5, 0.05, '#6f7488', { sides: 10, style: SMOOTH })
  },
  // --- Buildings ---
  barn(p) {
    p.box(0, 0, 0, 11, 5, 12, '#d8283a', PLANK)
    for (const s of [-1, 1]) {
      p.slab(s * 4.1, 6.7, 0, 4.6, 0.4, 13, '#8fd4f2', [0, 0, -s * 1]).slab(s * 1.75, 9.2, 0, 4.3, 0.4, 13, '#a8e2fa', [0, 0, -s * 0.42])
      p.box(s * 5.5, 0, 6.03, 0.4, 5, 0.3, '#ffffff', SMOOTH)
    }
    p.box(0, 5, 0, 8.6, 1.9, 11.8, '#d8283a', PLANK).box(0, 6.9, 0, 5.4, 1.4, 11.7, '#d8283a', PLANK)
    // Doors with white crosses, and the loft.
    for (const x of [-1.6, 1.6]) {
      p.box(x, 0, 6.05, 3, 3.6, 0.2, '#b81f30', SMOOTH)
      p.slab(x, 1.8, 6.2, 4.3, 0.34, 0.16, '#ffffff', [0, 0, 0.87], SMOOTH).slab(x, 1.8, 6.2, 4.3, 0.34, 0.14, '#ffffff', [0, 0, -0.87], SMOOTH)
      for (const e of [-1.45, 1.45]) p.box(x + e, 0, 6.2, 0.3, 3.6, 0.18, '#ffffff', SMOOTH)
      p.box(x, 3.4, 6.2, 3, 0.3, 0.19, '#ffffff', SMOOTH)
    }
    p.box(0, 5.2, 6, 2.2, 2, 0.2, '#ffffff', SMOOTH).box(0, 5.45, 6.1, 1.6, 1.5, 0.2, '#ffd34a', SMOOTH)
    p.box(0, 9.8, 0, 1.8, 1.4, 1.8, '#ffffff').tube(0, 11.2, 0, 1.5, 0.1, 1.2, '#38a8f2', { sides: 4 })
  },
  house(p, { wall = '#fff4e4', roof = '#2f86e8', door = '#b8622a' } = {}) {
    p.box(0, 0, 0, 7.6, 0.5, 6.8, '#9aa3b2').box(0, 0.5, 0, 7, 3.6, 6.2, wall)
    for (const s of [-1, 1]) p.slab(s * 2.05, 5.3, 0, 5.2, 0.4, 7.4, roof, [0, 0, -s * 0.66])
    p.box(0, 4.1, 0, 4.4, 1.2, 6, wall).box(0, 5.2, 0, 1.9, 1, 5.9, wall)
    p.box(0, 0.5, 3.1, 1.4, 2.5, 0.2, door, SMOOTH)
    for (const s of [-1, 1]) p.box(s * 2.3, 1.6, 3.1, 1.4, 1.4, 0.16, '#ffffff', SMOOTH).box(s * 2.3, 1.8, 3.16, 1, 1, 0.14, '#8fe0ff', SMOOTH)
    p.box(2, 4.6, -1.4, 0.9, 2.8, 0.9, '#c8402f')
  },
  cabin(p, { snow = '#ffffff' } = {}) {
    p.box(0, 0, 0, 7, 3.6, 5.6, '#7a4526', PLANK)
    for (const s of [-1, 1]) p.slab(s * 2, 4.8, 0, 5, 0.6, 6.8, snow, [0, 0, -s * 0.62])
    p.box(0, 3.6, 0, 4.2, 1.2, 5.5, '#7a4526', PLANK)
    p.box(0, 0, 2.8, 1.4, 2.4, 0.2, '#4a2814', SMOOTH)
    for (const s of [-1, 1]) p.box(s * 2.2, 1.3, 2.8, 1.3, 1.3, 0.16, '#ffd86a', GLOW)
  },
  saloon(p, { wall = '#c8783a', trim = '#7a3c1c' } = {}) {
    p.box(0, 0, 0, 9, 5, 6, wall, PLANK).box(0, 5, 2.9, 9.6, 2.4, 0.5, trim).box(0, 7.4, 2.9, 5.4, 1, 0.5, trim)
    p.box(0, 3.1, 4.4, 9.8, 0.3, 3, trim)
    for (const x of [-4.4, 4.4]) p.box(x, 0, 5.6, 0.35, 3.1, 0.35, trim, SMOOTH)
    p.box(0, 0, 3, 1.8, 2.6, 0.2, '#5a2c14', SMOOTH).box(0, 5.5, 3.1, 6.4, 1.2, 0.3, '#ffe0a0', SMOOTH)
    for (const x of [-2.8, 2.8]) p.box(x, 1.2, 3, 1.5, 1.3, 0.2, '#ffe08a', SMOOTH)
  },
  windmill(p, { wall = '#fff4e4', roof = '#d8283a' } = {}) {
    p.tube(0, 0, 0, 3, 1.9, 8, wall, { sides: 8 }).tube(0, 8, 0, 2.3, 0.2, 2.4, roof, { sides: 8 })
    p.box(0, 0, 2.5, 1.4, 2.4, 0.8, '#8a4a1c', SMOOTH).box(0, 5, 2, 1, 1, 0.6, '#8fe0ff', SMOOTH)
    p.box(0, 7.3, 2.4, 0.5, 0.5, 1.4, '#5a2c14', SMOOTH)
    p.axle(0, 7.55, 3.2)
  },
  stall(p, { a = '#1fb83a', b = '#ffffff', wood = '#8a4a1c' } = {}) {
    p.box(0, 0, 0, 6, 1.6, 2, wood, PLANK).box(0, 1.6, 0.1, 6.4, 0.3, 2.4, PALE)
    for (const x of [-2.9, 2.9]) for (const z of [-0.8, 1.1]) p.box(x, 0, z, 0.35, 4, 0.35, wood, SMOOTH)
    for (let i = 0; i < 6; i += 1) p.slab(-2.9 + i * 1.16, 4.25, 0.3, 1.16, 0.3, 3.6, i % 2 ? b : a, [0.28, 0, 0], SMOOTH)
    for (let i = 0; i < 6; i += 1) p.box(-2.9 + i * 1.16, 3.2, 2.02, 1.1, 0.6, 0.12, i % 2 ? b : a, SMOOTH)
    p.box(0, 1.6, -0.9, 5.4, 1.8, 0.2, wood, PLANK)
  },
  pyramid(p, { color = '#f2b23a', top = '#ffd86a' } = {}) {
    for (let i = 0; i < 5; i += 1) p.box(0, i * 2.2, 0, 14 - i * 2.8, 2.2, 14 - i * 2.8, i === 4 ? top : color)
    p.box(0, 0, 7, 2.2, 3, 0.5, '#8a5a1c', SMOOTH)
  },
  tower(p, { wall = '#b8c2d6', trim = '#8a96ae', roof = '#d8283a' } = {}) {
    p.tube(0, 0, 0, 2.6, 2.3, 9, wall, { sides: 8 }).tube(0, 9, 0, 2.9, 2.9, 0.9, trim, { sides: 8 }).tube(0, 9.9, 0, 2.7, 0.1, 4.4, roof, { sides: 8 })
    p.box(0, 3.5, 2.3, 0.7, 1.5, 0.4, '#3a4258', SMOOTH).box(0, 6.3, 2.2, 0.7, 1.3, 0.4, '#ffe08a', GLOW)
    p.box(0, 14, 0, 0.12, 1.4, 0.12, '#5a6172', SMOOTH).box(0.55, 14.7, 0, 1.1, 0.6, 0.08, '#ffd21f', SMOOTH)
  },
  wall(p, { color = '#b8c2d6' } = {}) {
    p.box(0, 0, 0, 10, 3.6, 1.4, color, CHECKER)
    for (const x of [-4.2, -1.4, 1.4, 4.2]) p.box(x, 3.6, 0, 1.5, 1, 1.4, color)
  },
  block(p, { color = '#1c1838', light = '#ff3bd4', tall = 14 } = {}) {
    p.box(0, 0, 0, 6, tall, 6, color, SMOOTH)
    for (let y = 1.5; y < tall - 1; y += 2.4) p.box(0, y, 0, 6.12, 0.3, 6.12, light, GLOW)
    p.box(0, tall, 0, 0.3, 2.4, 0.3, light, GLOW)
  },
  ruin(p, { color = '#9aa088', moss = '#5ab03a' } = {}) {
    for (const x of [-2.4, 2.4]) p.box(x, 0, 0, 1.3, 5, 1.3, color).box(x, 5, 0, 1.7, 0.5, 1.7, color)
    p.box(0, 5.5, 0, 7, 1, 1.6, color).box(-1.4, 6.5, 0, 3, 0.3, 1.7, moss).box(2.4, 5, 0.1, 1.75, 0.25, 1.8, moss)
  },
  totem(p, { color = '#c8622a' } = {}) {
    for (const [i, c] of [color, '#38a88a', '#ffc21f'].entries()) p.box(0, i * 1.6, 0, 1.6, 1.5, 1.6, c).box(0.38, 0.75 + i * 1.6, 0.8, 0.34, 0.34, 0.12, '#17181f', SMOOTH).box(-0.38, 0.75 + i * 1.6, 0.8, 0.34, 0.34, 0.12, '#17181f', SMOOTH)
    p.box(0, 3.6, 0, 3.6, 0.7, 0.5, '#ffc21f')
  },
  torii(p) {
    for (const x of [-2.6, 2.6]) p.box(x, 0, 0, 0.6, 5.4, 0.6, '#e2382f', SMOOTH)
    p.box(0, 5.4, 0, 7.6, 0.6, 0.9, '#c22a24').box(0, 6, 0, 8.4, 0.4, 1.1, '#3a2c34').box(0, 4.1, 0, 6, 0.45, 0.5, '#e2382f', SMOOTH)
  },
  dome(p) {
    p.tube(0, 0, 0, 3.6, 3.4, 1.4, '#d8dde8', { sides: 10 }).ball(0, 1.4, 0, [3.3, 2.6, 3.3], '#8fe3ff').box(0, 0, 3.4, 1.6, 2, 0.6, '#ff8a2e', SMOOTH)
  },
  rocket(p) {
    p.tube(0, 1.2, 0, 1.4, 1.2, 6, '#f1f4fa').tube(0, 7.2, 0, 1.2, 0.05, 2.6, '#ff3b4a').box(0, 4.4, 1.2, 0.9, 0.9, 0.3, '#38c8ff', GLOW)
    for (let i = 0; i < 4; i += 1) p.slab(Math.cos(i * T * 2) * 1.6, 1.4, Math.sin(i * T * 2) * 1.6, 1.4, 2.4, 0.3, '#ff3b4a', [0, -i * T * 2, 0.3])
  },
  ship(p) {
    p.box(0, 0.4, 0, 4, 2.4, 9, WOOD, PLANK).box(0, 0.8, 5.2, 2.4, 2, 1.8, WOOD, PLANK).box(0, 2.8, -3.4, 4.2, 1.8, 2.4, '#a8662c', PLANK)
    p.box(0, 2.8, 0, 0.4, 8, 0.4, '#5a3014', SMOOTH).box(0, 5, 0.4, 5, 4, 0.2, '#f6f0e0', SMOOTH).box(0, 6.3, 0.52, 1.3, 1.3, 0.1, '#23252d', SMOOTH).box(0.7, 10.6, 0, 1.4, 0.8, 0.1, '#23252d', SMOOTH)
  },
  // --- Bits and pieces ---
  fence(p, { color = '#ffffff' } = {}) {
    for (let i = -2; i <= 2; i += 1) p.box(i * 1.3, 0, 0, 0.3, 1.5, 0.22, color, SMOOTH)
    p.box(0, 0.5, 0.02, 6, 0.24, 0.16, color, SMOOTH).box(0, 1, 0.02, 6, 0.24, 0.16, color, SMOOTH)
  },
  bunting(p, { wood = '#c8522a' } = {}) {
    for (const x of [-3, 3]) p.box(x, 0, 0, 0.36, 4.2, 0.36, wood, SMOOTH).box(x, 4.2, 0, 0.5, 0.3, 0.5, '#ffb91f', SMOOTH)
    ;['#38a8f2', '#ffd21f', '#e2382f', '#ffffff', '#38a8f2', '#ffd21f'].forEach((c, i) => p.box(-2.4 + i * 0.96, 2.8 + Math.abs(i - 2.5) * 0.16, 0, 0.72, 0.9, 0.08, c, SMOOTH))
    p.box(0, 3.75, 0, 6, 0.08, 0.08, '#f6f0e0', SMOOTH)
  },
  signpost(p, { wood = PALE } = {}) {
    p.box(0, 0, 0, 0.35, 3.4, 0.35, WOOD, SMOOTH)
    p.slab(0.3, 2.8, 0.22, 2.2, 0.5, 0.18, wood, [0, 0, 0.06], SMOOTH).slab(-0.25, 2.1, 0.22, 2.1, 0.5, 0.18, '#c8843e', [0, 0, -0.08], SMOOTH).slab(0.2, 1.4, 0.22, 1.9, 0.46, 0.18, wood, [0, 0, 0.04], SMOOTH)
  },
  cart(p, { load = '#b8662c' } = {}) {
    p.box(0, 0.9, 0, 2.2, 0.8, 3.4, '#a85a24', PLANK).box(0, 1.6, 0.6, 1.6, 0.8, 1.4, load).box(0, 1.5, -0.9, 1.5, 0.6, 1.2, load)
    for (const x of [-1.3, 1.3]) for (const z of [-1.1, 1.1]) p.box(x, 0, z, 0.24, 1.3, 1.3, WOOD, SMOOTH).slab(x, 0.65, z, 0.22, 1.3, 1.3, WOOD, [T, 0, 0], SMOOTH)
    p.slab(0, 0.8, 2.6, 0.2, 0.2, 2.2, WOOD, [0.2, 0, 0], SMOOTH)
  },
  hay(p) {
    p.box(0, 0, 0, 2.2, 1.5, 1.6, '#ffd03a', PLANK).box(0.5, 1.5, 0, 1.7, 1.2, 1.5, '#ffc22a', PLANK).box(0, 0.5, 0, 2.24, 0.2, 1.64, '#c8622a', SMOOTH)
  },
  crates(p, { color = '#b8743a' } = {}) {
    p.box(0, 0, 0, 1.6, 1.6, 1.6, color, PLANK).box(1.7, 0, 0.3, 1.3, 1.3, 1.3, color, PLANK, 0.3).box(0.5, 1.6, 0, 1.2, 1.2, 1.2, color, PLANK, 0.5)
  },
  barrel(p, { color = '#a8622a', band = '#5a6172' } = {}) {
    p.tube(0, 0, 0, 0.75, 0.75, 1.8, color, { style: SMOOTH }).tube(0, 0.35, 0, 0.82, 0.82, 0.2, band, { style: SMOOTH }).tube(0, 1.25, 0, 0.82, 0.82, 0.2, band, { style: SMOOTH })
  },
  slime(p) {
    p.tube(0, 0, 0, 0.9, 0.9, 2, '#5a6172', { style: SMOOTH }).tube(0, 1.98, 0, 0.8, 0.8, 0.1, '#8dff2a', { style: GLOW }).box(0.7, 0.4, 0.6, 0.4, 1.5, 0.4, '#8dff2a', GLOW).tube(0.4, 0, 1.4, 1.7, 1.6, 0.12, '#8dff2a', { sides: 9, style: NEON })
  },
  lantern(p, { color = '#3a3f4c', light = '#ffd84a' } = {}) {
    p.box(0, 0, 0, 0.7, 0.4, 0.7, color, SMOOTH).box(0, 0.4, 0, 0.26, 3.4, 0.26, color, SMOOTH).box(0, 3.8, 0, 0.8, 0.9, 0.8, light, GLOW).box(0, 4.7, 0, 1.1, 0.26, 1.1, color, SMOOTH)
  },
  torch(p) {
    p.box(0, 0, 0, 0.4, 2.4, 0.4, '#5a3a24', SMOOTH).box(0, 2.4, 0, 0.7, 0.4, 0.7, '#3a3f4c', SMOOTH).tube(0, 2.8, 0, 0.36, 0.05, 1.1, '#ff9a1c', { sides: 5, style: GLOW })
  },
  lollipop(p, { color = '#ff5fb0' } = {}) {
    p.box(0, 0, 0, 0.3, 3.4, 0.3, '#ffffff', SMOOTH).tube(0, 4.4 - 0.25, 0, 1.6, 1.6, 0.5, color, { sides: 10, style: SMOOTH, rotation: [Math.PI / 2, 0, 0] })
    p.tube(0, 4.4 - 0.31, 0, 1, 1, 0.62, '#ffffff', { sides: 10, style: SMOOTH, rotation: [Math.PI / 2, 0, 0] }).tube(0, 4.4 - 0.36, 0, 0.5, 0.5, 0.72, color, { sides: 8, style: SMOOTH, rotation: [Math.PI / 2, 0, 0] })
  },
  cane(p) {
    for (let i = 0; i < 6; i += 1) p.box(0, i * 0.7, 0, 0.6, 0.7, 0.6, i % 2 ? '#ffffff' : '#ff3b5c', SMOOTH)
    p.box(0.55, 4.2, 0, 1.7, 0.6, 0.6, '#ff3b5c', SMOOTH).box(1.1, 3.6, 0, 0.6, 0.6, 0.6, '#ffffff', SMOOTH)
  },
  cake(p) {
    p.tube(0, 0, 0, 2.6, 2.6, 1.6, '#ffb0d8', { sides: 10 }).tube(0, 1.6, 0, 2.7, 2.6, 0.4, '#ffffff', { sides: 10 }).tube(0, 2, 0, 1.6, 1.6, 1.2, '#a86a3c', { sides: 9 }).tube(0, 3.2, 0, 1.7, 1.5, 0.35, '#ffffff', { sides: 9 }).ball(0, 3.9, 0, 0.45, '#ff2a4a')
  },
  parasol(p, { a = '#ff4f6a' } = {}) {
    p.box(0, 0, 0, 0.2, 3.4, 0.2, '#ffffff', SMOOTH).tube(0, 3, 0, 2.3, 0.15, 1, a, { sides: 8, style: SMOOTH }).box(1.6, 0, 1.2, 1.4, 0.25, 3, '#38c8ff', SMOOTH)
  },
  castle(p) {
    p.box(0, 0, 0, 3.4, 1.4, 2.4, '#ffd98a')
    for (const x of [-1.5, 1.5]) p.tube(x, 0, 0, 0.8, 0.7, 2.6, '#ffd98a').tube(x, 2.6, 0, 0.85, 0.05, 0.9, '#ff9a5a')
    p.box(0, 2.2, 0, 0.1, 1.2, 0.1, '#ffffff', SMOOTH).box(0.35, 3, 0, 0.7, 0.4, 0.08, '#ff3b4a', SMOOTH)
  },
  pumpkin(p) {
    p.tube(0, 0, 0, 0.9, 1.15, 0.8, '#ff7a14', { style: SMOOTH }).tube(0, 0.8, 0, 1.15, 0.7, 0.7, '#ff8a24', { style: SMOOTH }).box(0, 1.5, 0, 0.26, 0.45, 0.26, '#3f7f24', SMOOTH)
    p.box(0.36, 0.85, 0.98, 0.3, 0.3, 0.2, '#ffe14a', GLOW).box(-0.36, 0.85, 0.98, 0.3, 0.3, 0.2, '#ffe14a', GLOW).box(0, 0.35, 0.98, 0.9, 0.24, 0.2, '#ffe14a', GLOW)
  },
  scarecrow(p) {
    p.box(0, 0, 0, 0.24, 3.4, 0.24, WOOD, SMOOTH).box(0, 1.6, 0, 1.2, 1.3, 0.6, '#3b6fd8').box(0, 2.3, 0, 3.2, 0.34, 0.34, '#c8622a', SMOOTH).box(0, 3, 0, 0.9, 0.9, 0.9, '#ffb84a', SMOOTH).box(0, 3.9, 0, 1.5, 0.2, 1.5, '#8a4a1c', SMOOTH).box(0, 4.1, 0, 0.8, 0.6, 0.8, '#8a4a1c', SMOOTH)
  },
  grave(p) {
    p.box(0, 0, 0, 1.4, 1.8, 0.4, '#8b91a8').box(0, 1.8, 0, 1, 0.3, 0.4, '#8b91a8').box(0, 0, 0.9, 1.6, 0.25, 1.6, '#4a3f5e')
  },
  sign(p, { color = '#ff3bd4', light = '#35f0ff' } = {}) {
    p.box(0, 0, 0, 0.4, 3, 0.4, '#3a2c72', SMOOTH).box(0, 3, 0, 4.4, 2, 0.4, '#120e2c', SMOOTH).box(0, 3.3, 0.12, 3.8, 1.4, 0.3, color, GLOW).box(0, 3.65, 0.2, 2.6, 0.7, 0.3, light, GLOW)
  },
  arch(p) {
    ;['#ff4f6a', '#ffa21f', '#ffe53b', '#5af05a', '#3fc8ff', '#a86cff'].forEach((c, k) => {
      for (let i = 0; i < 7; i += 1) {
        const a = ((i + 0.5) / 7) * Math.PI
        const r = 7 - k * 0.6
        p.slab(Math.cos(a) * r, Math.sin(a) * r, 0, 0.6, (Math.PI * r) / 7 + 0.3, 0.8, c, [0, 0, a], GLOW)
      }
    })
  },
  cloud(p) {
    p.box(0, 0, 0, 5, 1.6, 3, '#ffffff').box(1.2, 1.2, 0, 2.6, 1.5, 2.4, '#ffffff').box(-1.4, 1, 0.2, 2, 1.1, 2.2, '#f0f8ff')
  },
  pillar(p) {
    p.box(0, 0, 0, 1.8, 0.5, 1.8, '#ffffff').tube(0, 0.5, 0, 0.7, 0.6, 5, '#fff6e0').box(0, 5.5, 0, 1.8, 0.5, 1.8, '#ffd84a')
  },
  banner(p, { color = '#d8283a' } = {}) {
    p.box(0, 0, 0, 0.26, 5, 0.26, '#5a6172', SMOOTH).box(0.9, 2.4, 0, 1.6, 2.4, 0.1, color, SMOOTH).box(0.9, 3.2, 0.06, 0.7, 0.7, 0.08, '#ffd21f', SMOOTH)
  },
  anchor(p) {
    p.box(0, 0, 0, 0.4, 2.8, 0.4, '#5a6b86', SMOOTH).box(0, 0.2, 0, 2.4, 0.4, 0.4, '#5a6b86', SMOOTH).box(0, 2.2, 0, 1.4, 0.34, 0.34, PALE, SMOOTH)
  },
  chest(p) {
    p.box(0, 0, 0, 2.2, 1.1, 1.4, '#9a5a26', PLANK).box(0, 1.1, 0, 2.2, 0.6, 1.4, '#b56c30', PLANK).box(0.8, 0, 0, 0.24, 1.74, 1.46, '#ffc21f', SMOOTH).box(-0.8, 0, 0, 0.24, 1.74, 1.46, '#ffc21f', SMOOTH).box(0, 0.8, 0.7, 0.5, 0.5, 0.16, '#ffe53b', SMOOTH)
  },
}
