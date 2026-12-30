/**
 * three's mergeVertices, on whole numbers instead of text: fifteen times faster (2 ms for a
 * body, not 35), and bodies are made while the game is being played.
 */

/** Finds rows of whole numbers again: `find(row)` is the first row that says the same. */
function finder(rows, width, count) {
  let size = 1024
  while (size < count * 2) size *= 2
  const table = new Int32Array(size).fill(-1)
  return (n) => {
    const at = n * width
    let hash = 0
    for (let k = 0; k < width; k += 1) hash = Math.imul(hash ^ rows[at + k], 0x9e3779b1) ^ (hash >>> 15)
    for (let i = (hash ^ (hash >>> 13)) & (size - 1); ; i = (i + 1) & (size - 1)) {
      const other = table[i]
      if (other < 0) {
        table[i] = n
        return n
      }
      let k = 0
      while (k < width && rows[other * width + k] === rows[at + k]) k += 1
      if (k === width) return other
    }
  }
}

/**
 * Corners the same in every list (to a ten-thousandth), once.
 * @param {[Float32Array, number][]} lists each with how many numbers a corner has in it
 * @returns {{ lists: Float32Array[], index: Uint16Array | Uint32Array }}
 */
export function weld(lists) {
  const count = lists[0][0].length / lists[0][1]
  const width = lists.reduce((n, [, size]) => n + size, 0)
  const rows = new Int32Array(count * width)
  let from = 0
  for (const [list, size] of lists) {
    for (let i = 0; i < count; i += 1) for (let k = 0; k < size; k += 1) rows[i * width + from + k] = Math.trunc(list[i * size + k] * 1e4 + 0.5)
    from += size
  }
  const find = finder(rows, width, count)
  const place = new Int32Array(count)
  const kept = new Int32Array(count)
  const all = new Uint32Array(count)
  let n = 0
  for (let i = 0; i < count; i += 1) {
    const first = find(i)
    if (first === i) {
      place[i] = n
      kept[n] = i
      n += 1
    }
    all[i] = place[first]
  }
  return {
    lists: lists.map(([list, size]) => {
      const out = new Float32Array(n * size)
      for (let i = 0; i < n; i += 1) for (let k = 0; k < size; k += 1) out[i * size + k] = list[kept[i] * size + k]
      return out
    }),
    index: n < 65536 ? new Uint16Array(all) : all,
  }
}
