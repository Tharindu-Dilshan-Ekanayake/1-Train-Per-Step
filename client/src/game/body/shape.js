/**
 * What training does to a body. Each part of an avatar (a box, more or less) is cut into
 * slices fine enough to bend, and every vertex is given two places: skin and bone, and a
 * mountain of muscle.
 */

export const PART = { TORSO: 0, HEAD: 1, ARM_L: 2, ARM_R: 3, LEG_L: 4, LEG_R: 5 }

/** How wide (or deep) a part is from its bottom (0) to its top (1), next to the avatar's own. */
const THIN = {
  torsoX: [[0, 0.6], [0.45, 0.54], [0.85, 0.7], [1, 0.66]],
  torsoZ: [[0, 0.52], [0.5, 0.46], [0.85, 0.52], [1, 0.48]],
  arm: [[0, 0.56], [0.14, 0.46], [0.3, 0.42], [0.46, 0.38], [0.65, 0.4], [0.9, 0.48], [1, 0.42]],
  leg: [[0, 0.6], [0.12, 0.52], [0.3, 0.44], [0.48, 0.42], [0.75, 0.48], [1, 0.52]],
}
const BIG = {
  // A V: hardly any hips, and wide at the shoulders.
  torsoX: [[0, 0.84], [0.22, 0.82], [0.45, 1.1], [0.7, 1.64], [0.87, 1.8], [1, 1.1]],
  front: [[0, 0.98], [0.25, 0.94], [0.5, 1.04], [0.6, 1.44], [0.74, 1.98], [0.88, 1.66], [1, 0.8]],
  back: [[0, 0.95], [0.3, 0.92], [0.55, 1.25], [0.78, 1.72], [0.92, 1.45], [1, 0.8]],
  arm: [[0, 0.95], [0.13, 0.86], [0.24, 1.26], [0.36, 1.46], [0.47, 1.08], [0.6, 1.9], [0.73, 1.6], [0.82, 1.84], [0.92, 1.68], [1, 0.8]],
  leg: [[0, 0.94], [0.12, 0.84], [0.3, 1.14], [0.47, 0.92], [0.7, 1.2], [0.88, 1.14], [1, 0.98]],
}
/** Where the parts are cut across, from the bottom up, and how often along and through. */
const CUTS = {
  torso: { y: [0.22, 0.45, 0.6, 0.74, 0.87], x: [-0.62, -0.18, 0.18, 0.62], z: [0] },
  arm: { y: [0.14, 0.27, 0.38, 0.47, 0.6, 0.73, 0.82, 0.92], x: [0], z: [0] },
  leg: { y: [0.12, 0.3, 0.42, 0.52, 0.7, 0.88], x: [0], z: [0] },
}
/** A part with more triangles than this is fine enough as it is. */
const FINE = 220

/** The table at `t`, smoothly. */
function at(table, t) {
  if (t <= table[0][0]) return table[0][1]
  for (let i = 1; i < table.length; i += 1) {
    const [t1, v1] = table[i]
    if (t > t1) continue
    const [t0, v0] = table[i - 1]
    const k = (t - t0) / (t1 - t0)
    return v0 + (v1 - v0) * k * k * (3 - 2 * k)
  }
  return table[table.length - 1][1]
}

/** Cuts a list of triangles in two along `axis` = `value`. */
function cut(soup, axis, value) {
  const out = { at: [], uv: [] }
  const put = (v) => {
    out.at.push(v[0], v[1], v[2])
    out.uv.push(v[3], v[4])
  }
  const mix = (a, b) => {
    const k = (value - a[axis]) / (b[axis] - a[axis])
    return a.map((n, i) => n + (b[i] - n) * k)
  }
  for (let i = 0; i < soup.at.length / 3; i += 3) {
    const tri = [0, 1, 2].map((k) => [...soup.at.slice((i + k) * 3, (i + k) * 3 + 3), ...soup.uv.slice((i + k) * 2, (i + k) * 2 + 2)])
    const side = tri.map((v) => Math.sign(Math.abs(v[axis] - value) < 1e-4 ? 0 : v[axis] - value))
    if (!(side.includes(1) && side.includes(-1))) {
      tri.forEach(put)
      continue
    }
    // Turned so the odd one out comes first: alone on its side, or right on the cut.
    let lone = side.indexOf(0)
    if (lone < 0) lone = side.findIndex((s, k) => s !== side[(k + 1) % 3] && s !== side[(k + 2) % 3])
    const [a, b, c] = [0, 1, 2].map((k) => tri[(lone + k) % 3])
    if (side[lone] === 0) {
      const m = mix(b, c)
      for (const v of [a, b, m, a, m, c]) put(v)
    } else {
      const ab = mix(a, b)
      const ac = mix(a, c)
      for (const v of [a, ab, ac, ab, b, c, ab, c, ac]) put(v)
    }
  }
  return out
}

function boxOf(soup) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < soup.at.length; i += 1) {
    min[i % 3] = Math.min(min[i % 3], soup.at[i])
    max[i % 3] = Math.max(max[i % 3], soup.at[i])
  }
  return { mid: min.map((v, k) => (v + max[k]) / 2), half: min.map((v, k) => Math.max(1e-3, (max[k] - v) / 2)), min, max }
}

function sliced(soup, box, cuts) {
  if (soup.at.length / 9 > FINE) return soup
  let out = soup
  for (const t of cuts.y) out = cut(out, 1, box.min[1] + (box.max[1] - box.min[1]) * t)
  for (const u of cuts.x) out = cut(out, 0, box.mid[0] + box.half[0] * u)
  for (const w of cuts.z) out = cut(out, 2, box.mid[2] + box.half[2] * w)
  return out
}

/**
 * Shapes a whole body: `soups` are its parts by PART, in metres, and `worn` what is on the
 * head. Gives each part's `thin` and `big` places, `uv` and `spot` (where on the part it
 * is: -1..1 across, 0..1 up, -1..1 through, and which part), and `joints`, the points its
 * limbs turn on: [thin, big] where that changes. A step for each part, as avatar.js needs it.
 */
export function* shapeSteps(soups, worn) {
  const boxes = soups.map((s) => (s.at.length ? boxOf(s) : null))
  const torso = boxes[PART.TORSO] ?? { mid: [0, 1.35, 0], half: [0.52, 0.45, 0.3], min: [-0.52, 0.9, -0.3], max: [0.52, 1.8, 0.3] }
  const arm = boxes[PART.ARM_L] ?? boxes[PART.ARM_R] ?? { half: [0.22, 0.45, 0.3], min: [0, 0.9, 0], max: [0, 1.8, 0] }
  const leg = boxes[PART.LEG_L] ?? boxes[PART.LEG_R] ?? { half: [0.26, 0.45, 0.3], min: [0, 0, 0], max: [0, 0.9, 0] }
  const chest = torso.half[0]
  const armX = [chest * 0.67 + arm.half[0] * 0.42, chest * 1.48 + arm.half[0] * 1.1]
  const legX = [chest * 0.33, chest * 0.5]
  const armTall = arm.max[1] - arm.min[1]
  const legTall = leg.max[1] - leg.min[1]
  const joints = {
    armX,
    legX,
    shoulder: arm.min[1] + armTall * 0.88,
    elbow: arm.min[1] + armTall * 0.47,
    hip: leg.max[1],
    knee: leg.min[1] + legTall * 0.49,
    neck: torso.max[1],
    hand: arm.min[1] + armTall * 0.08,
    waist: torso.min[1] + (torso.max[1] - torso.min[1]) * 0.2,
    chest: [torso.half[2] * 0.5, torso.half[2]],
  }

  const parts = []
  const shape = (soup, part, place) => {
    if (!soup.at.length) return
    const n = soup.at.length / 3
    const thin = new Float32Array(n * 3)
    const big = new Float32Array(n * 3)
    const spot = new Float32Array(n * 4)
    for (let i = 0; i < n; i += 1) place(soup.at[i * 3], soup.at[i * 3 + 1], soup.at[i * 3 + 2], i * 3, thin, big, spot, i * 4)
    for (let i = 0; i < n; i += 1) spot[i * 4 + 3] = part
    parts.push({ thin, big, uv: soup.uv, spot })
  }
  const set = (list, i, x, y, z) => {
    list[i] = x
    list[i + 1] = y
    list[i + 2] = z
  }

  if (boxes[PART.TORSO]) {
    yield
    shape(sliced(soups[PART.TORSO], torso, CUTS.torso), PART.TORSO, (x, y, z, i, thin, big, spot, s) => {
      const u = (x - torso.mid[0]) / torso.half[0]
      const t = (y - torso.min[1]) / (torso.max[1] - torso.min[1])
      const w = (z - torso.mid[2]) / torso.half[2]
      const round = 1 - 0.1 * w * w
      set(thin, i, torso.half[0] * u * at(THIN.torsoX, t) * round, y, torso.half[2] * w * at(THIN.torsoZ, t) * (1 - 0.18 * u * u))
      // A chest in two halves, and shoulders that rise to the neck.
      const split = w > 0 && t > 0.5 ? 1 - 0.16 * Math.exp(-((u / 0.17) ** 2)) : 1
      const depth = at(w > 0 ? BIG.front : BIG.back, t) * split * (1 - 0.3 * u * u)
      const trap = t > 0.95 ? torso.half[1] * 0.3 * Math.max(0, 1 - Math.abs(u) * 1.1) : 0
      set(big, i, torso.half[0] * u * at(BIG.torsoX, t) * round, y + trap, torso.half[2] * w * depth)
      set(spot, s, u, t, w)
    })
  }
  for (const part of [PART.ARM_L, PART.ARM_R]) {
    const box = boxes[part]
    if (!box) continue
    const side = Math.sign(box.mid[0]) || 1
    yield
    shape(sliced(soups[part], box, CUTS.arm), part, (x, y, z, i, thin, big, spot, s) => {
      const u = (x - box.mid[0]) / box.half[0]
      const t = (y - box.min[1]) / (box.max[1] - box.min[1])
      const w = (z - box.mid[2]) / box.half[2]
      const a = at(THIN.arm, t)
      const b = at(BIG.arm, t)
      const round = 1 - 0.14 * u * u * w * w
      set(thin, i, side * armX[0] + box.half[0] * u * a * round, y, box.half[2] * w * a * 0.86 * round)
      // The biceps to the front, the shoulder round on top.
      const biceps = Math.exp(-(((t - 0.62) / 0.12) ** 2)) * 0.16
      const cap = t > 0.8 ? box.half[1] * (0.1 + 0.9 * Math.max(0, t - 0.9)) : 0
      set(big, i, side * armX[1] + box.half[0] * u * b * round, y + cap, box.half[2] * (w * b * 0.82 * round + biceps))
      set(spot, s, u * side, t, w)
    })
  }
  for (const part of [PART.LEG_L, PART.LEG_R]) {
    const box = boxes[part]
    if (!box) continue
    const side = Math.sign(box.mid[0]) || 1
    yield
    shape(sliced(soups[part], box, CUTS.leg), part, (x, y, z, i, thin, big, spot, s) => {
      const u = (x - box.mid[0]) / box.half[0]
      const t = (y - box.min[1]) / (box.max[1] - box.min[1])
      const w = (z - box.mid[2]) / box.half[2]
      const a = at(THIN.leg, t)
      const b = at(BIG.leg, t)
      const round = 1 - 0.12 * u * u * w * w
      // Feet point forwards; calves bulge to the back.
      const toe = t < 0.1 && w > 0 ? 0.28 : 0
      const calf = w < 0 ? 1 + 0.2 * Math.exp(-(((t - 0.3) / 0.12) ** 2)) : 1
      set(thin, i, side * legX[0] + box.half[0] * u * a * round, y, box.half[2] * (w * a * 0.86 * round + toe * w))
      set(big, i, side * legX[1] + box.half[0] * u * b * 0.88 * round, y, box.half[2] * (w * b * 0.88 * round * calf + toe * w * 0.7))
      set(spot, s, u * side, t, w)
    })
  }
  // The head stays as it is. (On a thin neck it looks huge, on a big one tiny.)
  const head = boxes[PART.HEAD]
  for (const soup of [soups[PART.HEAD], ...worn]) {
    yield
    shape(soup, PART.HEAD, (x, y, z, i, thin, big, spot, s) => {
      set(thin, i, x, y, z)
      set(big, i, x, y + torso.half[1] * 0.1, z + torso.half[2] * 0.12)
      set(spot, s, 0, head ? (y - head.min[1]) / (head.max[1] - head.min[1]) : 0.5, 0)
    })
  }
  return { parts, joints }
}
