const between = (from, to, lines) => [...new Set([from, to, ...lines.filter((v) => v > from && v < to)])].sort((a, b) => a - b)

const covers = ([x0, x1, z0, z1], x, z) => x > x0 && x < x1 && z > z0 && z < z1

/**
 * A floor in several colours, with nothing lying on anything: `layers` ({ at: [x0, x1, z0,
 * z1], ... }, later ones on top) are cut along each other's edges and only the top one is
 * kept. So no two surfaces can flicker through each other, however far off they are, and each
 * pixel of ground is drawn once.
 *
 * Every cut runs right across `area`, so neighbouring pieces share their corners exactly
 * and no cracks open between them.
 *
 * @returns {number[][][]} for each layer the rectangles left of it, for floorGeometry (pen.js)
 */
export function pave([x0, x1, z0, z1], layers) {
  const xs = between(x0, x1, layers.flatMap(({ at }) => [at[0], at[1]]))
  const zs = between(z0, z1, layers.flatMap(({ at }) => [at[2], at[3]]))
  const pieces = layers.map(() => [])
  for (let i = 1; i < xs.length; i += 1) {
    for (let k = 1; k < zs.length; k += 1) {
      const x = (xs[i - 1] + xs[i]) / 2
      const z = (zs[k - 1] + zs[k]) / 2
      let top = layers.length - 1
      while (top >= 0 && !covers(layers[top].at, x, z)) top -= 1
      if (top >= 0) pieces[top].push([xs[i - 1], xs[i], zs[k - 1], zs[k]])
    }
  }
  return pieces
}
