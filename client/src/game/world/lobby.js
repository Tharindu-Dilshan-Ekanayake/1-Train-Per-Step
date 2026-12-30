import { ExtrudeGeometry, Shape } from 'three'

import { EGGS, TREADMILLS, UPGRADES } from '@shared/balance'
import { formatNumber } from '@shared/format'
import { BOARD, CHEST, EGG_SPOTS, FLOORS, LEADERBOARDS, PATH, PORTAL, ROAD_W, STALL, TREADMILL, treadmillZ, UPGRADE, upgradeSpot } from '@shared/world'

import { STYLE } from '../materials'
import { ICONS } from '../text/glyphs'
import { buildEggs } from './eggs'
import { pave } from './paving'
import { floorGeometry } from './pen'
import { PROPS } from './props'
import { buildTreadmills } from './treadmills'

const { SMOOTH, GLOW, STARS, LAWN } = STYLE

const LAWN_GREEN = '#5fd22c'
const DIRT = '#9a4a2a'
const GREY = '#8b91a1'
const STONE = '#7c8394'
const RIM = '#4a5064'
const HALF = Math.PI / 2

/** How far the lobby's ground reaches: well past where you can walk, out into the haze. */
const AREA = [-110, 110, 0, 170]

/** Lawn, the grey path down the middle, and the brown forecourt before the start line. */
function ground(pen) {
  const layers = [
    { at: AREA, color: LAWN_GREEN },
    { at: [-19, 19, 0, PATH.z0], color: DIRT },
    { at: [-PATH.half, PATH.half, PATH.z0, PATH.z1 + 2.6], color: GREY },
    // Across the path's foot, to the stall and the chest.
    { at: [-24, 32, 74.5, 79.6], color: GREY },
  ]
  pen.at(0, 0)
  pave(AREA, layers).forEach((rects, i) => pen.shape(floorGeometry(rects), { color: layers[i].color, style: LAWN }))
}

/** An arrow lying flat, pointing north. */
function arrowShape() {
  const shape = new Shape()
  ;[[0, 2.6], [2.2, 0.3], [0.95, 0.3], [0.95, -2.3], [-0.95, -2.3], [-0.95, 0.3], [-2.2, 0.3]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  const g = new ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false }).rotateX(-HALF)
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  return g
}

/** What stands about: [prop, x, z, size, yaw, options]. */
const SCENERY = [
  ['house', -36, 30, 1.25, HALF], ['stall', -33, 45, 1.1, HALF, { a: '#ffd21f', wood: '#c8622a' }], ['barn', 36.5, 41, 1.12, -HALF], ['windmill', 33.5, 63.5, 1.15, -HALF - 0.5],
  ['stall', STALL.x, STALL.z + 1.2, 1, Math.PI],
  ['cart', -28, 38, 1, 0.6], ['cart', 27.5, 32, 1.05, -0.7, { load: '#ffd03a' }], ['cart', -27.5, 66, 1, 2.2], ['hay', 29, 50, 1.1, 0.5], ['hay', 27.4, 28, 1, 1.2],
  ['bunting', -28, 20, 1.1, 1.2], ['bunting', 28, 23, 1.1, -0.6], ['bunting', -24, 76.5, 1, 0.2], ['bunting', 34, 76, 1.1, -0.9], ['bunting', -40, 58, 1.1, 1.3],
  ['signpost', -26, 12, 1, 0.5], ['signpost', 26, 68, 1, -0.6], ['signpost', -30, 56, 1, 1.1],
  ['fence', -24, 1.2, 1, 0], ['fence', -31, 1.2, 1, 0], ['fence', -38, 1.2, 1, 0], ['fence', 38, 1.2, 1, 0], ['fence', 28, 54, 1, HALF], ['fence', -30, 34, 1, HALF], ['fence', 28.5, 37, 1, HALF], ['fence', -27, 50, 1, HALF], ['fence', 40, 70, 1, 0.2], ['fence', -36, 88, 1, 0.5],
  ['flowers', -26, 26, 1.2, 0], ['flowers', -30, 41, 1.1, 1], ['flowers', 25.5, 44, 1.2, 0], ['flowers', 25, 57, 1.1, 2], ['flowers', -9.6, 24, 1, 1], ['flowers', 9.1, 38, 0.8, 0, { color: '#ff5f5f' }], ['flowers', -9.5, 52, 1, 2, { color: '#8a6cff' }], ['flowers', 26, 14, 1.2, 0], ['flowers', -34, 70, 1.2, 1], ['flowers', -20, 6, 1.1, 0], ['flowers', 21.5, 88, 1.2, 0], ['flowers', 38, 90, 1.2, 1],
  ['bush', -30, 15, 1.1, 0.4], ['bush', -40, 40, 1.2, 1], ['bush', 27, 18.5, 1, 2], ['bush', 41, 55, 1.2, 0.3], ['bush', -25, 90, 1.1, 1], ['bush', 22, 94, 1.2, 2], ['bush', -41, 14, 1.2, 0.2],
  ['rock', -35, 63, 1.1, 0.5, { color: '#3f62b8' }], ['rock', 40, 30, 1.2, 1, { color: '#3f62b8' }], ['rock', -39, 80, 1.3, 2, { color: '#3f62b8' }], ['rock', 24.5, 72, 0.8, 0, { color: '#3f62b8' }],
  ['grass', -24.6, 32, 1.4, 0], ['grass', -25, 46, 1.4, 1], ['grass', 24.6, 26, 1.4, 0], ['grass', 25, 62, 1.4, 1], ['grass', -32, 74, 1.4, 2], ['grass', 36, 20, 1.4, 0],
  // Beyond where you can walk.
  ...[[-49, 8], [-53, 24], [-48, 47], [-55, 60], [-49, 78], [-46, 96], [-30, 106], [-12, 109], [10, 111], [27, 106], [47, 98], [50, 82], [49, 56], [54, 36], [48, 18], [56, 6]].map(([x, z], i) => ['tree', x, z, 1.25 + (i % 3) * 0.22, i, i % 2 ? { fruit: '#ff2f3f' } : undefined]),
  ...[[-60, 40], [-58, 88], [-22, 120], [20, 122], [62, 70], [60, 24]].map(([x, z]) => ['pine', x, z, 1.8, 0]),
  ...[[-86, 20, 1.6], [-92, 70, 1.9], [-70, 118, 1.7], [-24, 142, 1.8], [30, 146, 2], [76, 122, 1.7], [94, 74, 1.9], [88, 26, 1.5]].map(([x, z, s], i) => ['hill', x, z, s, i]),
  ['tower', -64, 66, 1.4, HALF, { wall: '#c8622a', trim: '#7a3c1c' }], ['tower', 66, 48, 1.4, -HALF, { wall: '#c8622a', trim: '#7a3c1c' }],
  ['mesa', -100, 104, 2, 0, { color: '#3f7ad0', top: '#5fa0e8' }], ['mesa', 102, 104, 2.2, 1, { color: '#3f7ad0', top: '#5fa0e8' }], ['mesa', 2, 162, 2.3, 1, { color: '#3f7ad0', top: '#5fa0e8' }],
  ['peak', -60, 156, 1.7, 0], ['peak', 64, 160, 1.8, 1], ['peak', -106, 44, 1.5, 2],
]

export const BOARD_LOOKS = {
  rebirths: { title: 'Most Rebirths', face: '#2c2420' },
}
/** Height of a board's lower edge. */
export const BOARD_Y = 1.1

/** Everything in the lobby that never changes, into `pen`, and its words into `text`. */
export function buildLobby(pen, text) {
  // The start line.
  pen.at(0, 0)
  const squares = 10
  const size = (ROAD_W * 2) / squares
  for (let i = 0; i < squares; i += 1) for (let k = 0; k < 2; k += 1) pen.box(-ROAD_W + (i + 0.5) * size, 0, 0.9 + k * size, size, 0.05, size, (i + k) % 2 ? '#22242c' : '#f4f6fa')

  // Arrows on the path: gold ones the way to go, pale ones to either side.
  const arrow = arrowShape()
  for (const [x, z, yaw, gold] of [[0, 21, 0, true], [0, 45, 0, true], [0, 66, Math.PI, true], [-4.4, 36, HALF], [4.4, 36, -HALF], [-4.4, 56, HALF], [4.4, 56, -HALF], [-12, 77, HALF], [13, 77, -HALF]]) {
    pen.at(x, z, 0.6, yaw).shape(arrow, { color: gold ? '#ffb81f' : '#cfd4de', style: STYLE.STUDS })
  }

  // The grey decks under the treadmills and the pads, and the steps to the eggs.
  pen.at(0, 0)
  FLOORS.forEach(([x0, x1, z0, z1, h]) => {
    if (h === TREADMILL.h) return
    const deck = h === 0.25
    pen.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h, z1 - z0, deck ? '#767c8e' : STONE, deck ? LAWN : STYLE.STUDS)
    if (deck) for (const s of [x0, x1]) pen.box(s, 0, (z0 + z1) / 2, 0.5, h + 0.08, z1 - z0 + 0.5, RIM)
  })

  buildTreadmills(pen, '#767c8e')
  buildEggs(pen)
  for (const [name, x, z, s, yaw, options] of SCENERY) {
    pen.at(x, z, s, yaw)
    // Nobody sees the shadow of a hill.
    if (Math.abs(x) > 58 || z > 112) PROPS[name](pen, options)
    else pen.shade((p) => PROPS[name](p, options), LAWN_GREEN, { maxX: x < -23 ? -23.2 : Infinity })
  }

  // The daily chest, on gold.
  pen.at(CHEST.x, CHEST.z)
  pen.tube(0, 0, 0, 2.9, 2.7, 0.3, '#ffb81f', { sides: 12, style: GLOW }).tube(0, 0.3, 0, 2.3, 2.2, 0.16, '#fff08a', { sides: 12, style: GLOW })
  pen.at(CHEST.x, CHEST.z, 1.35, Math.PI + 0.35, 0.46).shade((p) => PROPS.chest(p), LAWN_GREEN)

  // The way to World 2, shut.
  pen.at(PORTAL.x, PORTAL.z + 1.2, 1, Math.PI)
  pen.box(0, 0, 0, 7.4, 0.5, 2.6, STONE).box(0, 0.5, 0, 5.6, 7.4, 0.9, '#15151c').box(0, 1, 0.1, 4.4, 6.3, 0.9, '#cfd4de', SMOOTH).box(0, 1.15, 0.2, 4.1, 6, 0.85, '#0c0c14', STARS)

  // The boards of the best, in dark wood.
  for (const { x, z, face } of LEADERBOARDS) {
    pen.at(x, z)
    pen.box(0, 0, 0, BOARD.w + 1, BOARD_Y - 0.1, 1.2, '#4a3226')
    pen.shade((p) => p.box(0, BOARD_Y - 0.3, 0, BOARD.w + 0.9, BOARD.h + 0.6, 0.8, '#5a3c2c'), DIRT, { maxX: 18.8, minZ: 0.1 })
    pen.box(0, BOARD_Y + BOARD.h + 0.2, 0, BOARD.w + 1.4, 0.7, 1.1, '#7a5238')
    pen.box(0, BOARD_Y, face * 0.1, BOARD.w, BOARD.h, 0.7, '#2c2420', SMOOTH)
  }

  text.billboard({ at: [0, 9.8, 93], fade: 160, lines: [{ text: 'EGGS', size: 4.4, fill: '#ff9a2e' }] })
  text.billboard({ at: [TREADMILL.x - 8, 11.5, 45], fade: 160, lines: [{ text: 'TRAIN', size: 4.4, fill: '#ffe53b' }] })
  text.billboard({ at: [UPGRADE.x[1] + 7, 9.2, 40], fade: 160, lines: [{ text: 'UPGRADES', size: 3.2, fill: '#ff5f5f' }] })
  text.billboard({ at: [CHEST.x, 5.4, CHEST.z], fade: 60, lines: [{ text: 'FREE CHEST', size: 1.1, fill: '#ffb02e' }] })
  text.billboard({ at: [STALL.x, 6.6, STALL.z], fade: 60, lines: [{ text: 'ITEMS', size: 1.4, fill: '#7dff5a' }] })
  text.billboard({ at: [PORTAL.x, 9.9, PORTAL.z], fade: 90, lines: [{ text: 'World 2', size: 1.4, fill: '#b85cff' }, { text: 'REACH STAGE 25', size: 0.8 }] })
  EGG_SPOTS.forEach(({ x, y, z }, i) => text.billboard({ at: [x, y + 4.7, z], fade: 60, lines: [{ text: ICONS.trophy, size: 1 }, { text: `${formatNumber(EGGS[i].wins)} Wins`, size: 0.85, fill: '#ffe53b' }] }))
  ground(pen)
}

/** The upgrade pads in the colour of what you have, and what's over them and the treadmills. */
export function buildSigns(set, text, { pad, padBest, rebirths, vortex }) {
  UPGRADES.forEach(({ mult, wins }, i) => {
    const { x, z } = upgradeSpot(i)
    const worn = i === pad
    const open = i <= padBest
    set.addOn(x, 0.2, z, UPGRADE.size, 0.11, UPGRADE.size, RIM)
    set.addOn(x, 0.2, z, UPGRADE.size - 0.7, 0.17, UPGRADE.size - 0.7, worn ? '#ffe11f' : open ? '#5ae04a' : '#ee2f38')
    text.billboard({
      at: [x, 2.1, z],
      fade: 27,
      lines: [
        { text: ICONS.arm, size: 0.8 },
        { text: `${formatNumber(mult)}x Strength`, size: 0.5 },
        { text: worn ? 'Equipped' : open ? 'Unlocked' : `${formatNumber(wins)} Wins Required`, size: 0.42, fill: worn ? '#ffe11f' : open ? '#5dff4a' : '#ffb84a' },
      ],
    })
  })
  TREADMILLS.forEach((mill, i) => {
    const open = mill.pass ? vortex : rebirths >= mill.rebirths
    const lines = [{ text: i ? ICONS.rebirth : ICONS.arm, size: 1.15 }, { text: `${mill.mult}x Strength`, size: 0.72 }]
    if (open) {
      if (i) lines.push({ text: 'Unlocked', size: 0.72, fill: '#5dff4a' })
    } else lines.push({ text: mill.pass ? 'Vortex Pass' : `${formatNumber(mill.rebirths)} Rebirth${mill.rebirths > 1 ? 's' : ''} Required`, size: 0.58, fill: '#ffe53b' })
    text.billboard({ at: [TREADMILL.x - 2.6, i > 6 ? 8.2 : 6.1, treadmillZ(i)], fade: 34, lines })
  })
}

