import { formatNumber } from '@shared/format'
import { mulberry32 } from '@shared/rng'
import { END_Z, ROAD_W, roadX, RUN_W, STAGES, winPads, WIN_PAD } from '@shared/world'

import { asToyInstance } from '../blocks'
import { sharedMaterials, STYLE } from '../materials'
import { ICONS } from '../text/glyphs'
import { TextBuilder } from '../text/TextBuilder'
import { floorGeometry, Pen } from './pen'
import { PROPS } from './props'
import { THEMES } from './themes'

/** How far the ground reaches to either side: out into the haze. */
const WIDE = 110
/** The road's edge is cut in steps this long. */
const STEP = 2.5

/** The road in pieces about this long: what's behind you or far off isn't drawn at all. */
const PIECE = 70
export const PIECES = STAGES.flatMap(({ index, z0, z1 }) => {
  const n = Math.round((z0 - z1) / PIECE)
  const long = (z0 - z1) / n
  return Array.from({ length: n }, (_, i) => ({ stage: index, z0: z0 - i * long, z1: z0 - (i + 1) * long, last: i === n - 1 }))
})

/** One of `list` ([name, weight, options]), by weight. */
function pick(list, rand) {
  let left = rand() * list.reduce((sum, [, weight]) => sum + weight, 0)
  for (const entry of list) {
    left -= entry[1]
    if (left <= 0) return entry
  }
  return list[0]
}

/** Puts one of `list` at (x, z), its face to the road, and its shadow on the grass if that's `floor`. */
function plant(pen, list, x, z, size, rand, floor) {
  const [name, , options] = pick(list, rand)
  const side = Math.sign(x) || 1
  pen.at(x, z, size, -side * Math.PI * 0.5 + (rand() - 0.5) * 0.9)
  if (!floor) PROPS[name](pen, options)
  // Off the road, which has another colour.
  else pen.shade((p) => PROPS[name](p, options), floor, side < 0 ? { maxX: roadX(z) - ROAD_W - 1 } : undefined)
}

/** Lawn, road, lawn: strips cut to each other, so nothing lies on anything. */
function lay(pen, { z0, z1 }, theme, rand) {
  const left = []
  const road = []
  const right = []
  const steps = Math.round((z0 - z1) / STEP)
  const long = (z0 - z1) / steps
  for (let i = 0; i < steps; i += 1) {
    const a = z0 - i * long
    const b = z0 - (i + 1) * long
    const x = roadX((a + b) / 2)
    const x0 = x - ROAD_W - (rand() < 0.3 ? 0.55 : 0)
    const x1 = x + ROAD_W + (rand() < 0.3 ? 0.55 : 0)
    left.push([-WIDE, x0, b, a])
    road.push([x0, x1, b, a])
    right.push([x1, WIDE, b, a])
  }
  pen.at(0, 0)
  pen.shape(floorGeometry(road), { color: theme.road, style: STYLE.LAWN })
  pen.shape(floorGeometry([...left, ...right]), { color: theme.ground, style: STYLE.LAWN })
  // Below it all, so no crack between two strips can let the sky through.
  pen.shape(floorGeometry([[-WIDE, WIDE, z1 - 0.5, z0 + 0.5]], -0.12), { color: theme.ground, style: STYLE.SMOOTH })
}

/** The two WIN pads at the end of a stage. */
function pads(pen, stage) {
  for (const { x, z, double } of winPads(stage)) {
    const color = double ? '#a02cf0' : '#ff9a1c'
    const s = WIN_PAD.size
    pen.at(x, z)
    pen.box(0, 0, 0, s + 0.8, 0.1, s + 0.8, '#3c4150').box(0, 0, 0, s, 0.2, s, color, STYLE.GLOW)
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) pen.box((cx * s) / 2, 0, (cz * s) / 2, 0.5, 1, 0.5, double ? '#d88aff' : '#ffd21f', STYLE.GLOW)
  }
}

/**
 * The words at the end of a stage: what its pads pay and, over the road between them, the
 * Strength the next one takes, green once you have it (`enough`).
 */
function signs(text, stage, enough) {
  const pair = winPads(stage)
  for (const { x, z, double } of pair) {
    text.billboard({
      at: [x, 4.2, z],
      fade: 150,
      lines: [
        { text: double ? '2x WINS' : `+${formatNumber(STAGES[stage].wins)} Wins`, size: 1.5, fill: double ? '#c65cff' : '#ffa92e' },
        { text: 'Return back', size: 0.75 },
      ],
    })
  }
  const next = STAGES[stage + 1]
  if (!next) return
  const { z } = pair[0]
  text.billboard({
    at: [roadX(z), 4.5, z],
    fade: 150,
    lines: [{ text: 'Strength Required:', size: 0.75 }, { text: `${ICONS.arm} ${formatNumber(next.need)}`, size: 1.5, fill: enough ? '#3df52c' : '#f0242f' }],
  })
}

/** The end of World 1. */
function finish(pen) {
  const x = roadX(END_Z)
  pen.at(x, END_Z - 1.4)
  pen.box(-10, 0, 0, 2, 15, 2, '#ff5f8a').box(10, 0, 0, 2, 15, 2, '#38b8ff').box(0, 12, 0, 22, 3.4, 1.6, '#ffc21f').box(0, 0, -0.6, 18, 12, 0.4, '#1c1838', STYLE.STARS)
}

/**
 * Piece `k` of the road, with everything along it: `{ meshes, axles, need, words }`. The
 * words have to wait for the letters (glyphsReady) and say whether you have the Strength
 * (`need`) for what's next, so `words(enough)` makes them, as often as that changes.
 */
export function buildPiece(k) {
  const piece = PIECES[k]
  const { stage, z0, z1, last } = piece
  const theme = THEMES[stage]
  const rand = mulberry32(k * 7919 + 13)
  const pen = new Pen()
  const long = z0 - z1
  // As many things on every metre, however long the piece is.
  const many = (n) => Math.max(1, Math.round((n * long) / PIECE))
  const [small, big, back] = [many(6), many(5), many(2)]

  for (const side of [-1, 1]) {
    // Small things on the grass you can run on, clear of the pads.
    for (let i = 0; i < small; i += 1) {
      const z = z0 - ((i + 0.2 + rand() * 0.6) / small) * long
      if (last && z < z1 + WIN_PAD.back + 6) continue
      plant(pen, theme.small, roadX(z) + side * (ROAD_W + 2.6 + rand() * (RUN_W - ROAD_W - 3.4)), z, 0.9 + rand() * 0.4, rand, theme.ground)
    }
    // Then the big ones, a row to run past, thinning out towards the hills.
    for (let i = 0; i < big; i += 1) plant(pen, theme.big, side * (25.5 + rand() * 6), z0 - ((i + 0.2 + rand() * 0.6) / big) * long, 1.05 + rand() * 0.5, rand, theme.ground)
    for (let i = 0; i < back; i += 1) plant(pen, theme.big, side * (39 + rand() * 9), z0 - ((i + rand()) / back) * long, 1.4 + rand() * 0.5, rand, theme.ground)
    plant(pen, theme.far, side * (68 + rand() * 14), z0 - rand() * long, 1.5 + rand() * 0.6, rand)
  }
  if (last) pads(pen, stage)
  const end = k === PIECES.length - 1
  if (end) finish(pen)
  lay(pen, piece, theme, rand)

  const { toy } = sharedMaterials()
  const props = asToyInstance(pen.build(), toy)
  props.matrixAutoUpdate = false
  // The ground is in it, last: what stands on it is drawn first and hides it.
  props.renderOrder = 0.5
  const meshes = [...pen.set.buildAll(), props]
  const words = (enough) => {
    const text = new TextBuilder()
    if (last) signs(text, stage, enough)
    if (end) text.flat({ at: [roadX(END_Z), 13.7, END_Z - 0.5], lines: [{ text: 'WORLD 1 COMPLETE!', size: 2 }], maxWidth: 19 })
    return text.build()
  }
  return { meshes, axles: pen.axles, need: last && !end ? STAGES[stage + 1].need : 0, words }
}
