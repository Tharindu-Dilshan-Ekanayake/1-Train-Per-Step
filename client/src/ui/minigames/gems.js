import { H, W } from './blocks'

/** Gem Match: swap two neighbours to put three or more in a row. It never ends. */
const N = 7
const CELL = W / N
const TOP = (H - N * CELL) / 2
const COLORS = ['#ff4f5e', '#ffb02e', '#ffe94a', '#4fd84a', '#3fa8ff', '#b05cff']
const kind = () => Math.floor(Math.random() * COLORS.length)

export const gems = {
  name: 'Gem Match',
  hint: 'Swap gems to match 3',
  score: 0,
  best: 0,
  over: false,
  /** `grid[row][column]` = { k, y }: `y` how far above its place it still is. */
  grid: [],
  picked: null,
  rest: 0,

  restart() {
    this.grid = Array.from({ length: N }, () => Array.from({ length: N }, () => ({ k: kind(), y: 0 })))
    while (this.matches().size) for (const at of this.matches()) this.grid[Math.floor(at / N)][at % N].k = kind()
    this.score = 0
    this.picked = null
  },
  /** Every gem that's in a row of three or more, as row * N + column. */
  matches() {
    const found = new Set()
    for (let a = 0; a < N; a += 1) {
      for (let b = 0; b < N - 2; b += 1) {
        const across = this.grid[a][b].k
        if (across === this.grid[a][b + 1].k && across === this.grid[a][b + 2].k) for (let i = 0; i < 3; i += 1) found.add(a * N + b + i)
        const down = this.grid[b][a].k
        if (down === this.grid[b + 1][a].k && down === this.grid[b + 2][a].k) for (let i = 0; i < 3; i += 1) found.add((b + i) * N + a)
      }
    }
    return found
  },
  swap(a, b) {
    const { grid } = this
    const k = grid[a.r][a.c].k
    grid[a.r][a.c].k = grid[b.r][b.c].k
    grid[b.r][b.c].k = k
  },
  at(x, y) {
    const c = Math.floor(x / CELL)
    const r = Math.floor((y - TOP) / CELL)
    return c >= 0 && c < N && r >= 0 && r < N ? { r, c } : null
  },
  try(to) {
    const from = this.picked
    if (!from || !to || Math.abs(from.r - to.r) + Math.abs(from.c - to.c) !== 1) return false
    this.swap(from, to)
    if (!this.matches().size) this.swap(from, to)
    this.picked = null
    this.rest = 0.18
    return true
  },
  down(x, y) {
    const to = this.at(x, y)
    if (!this.try(to)) this.picked = to
  },
  move(x, y) {
    this.try(this.at(x, y))
  },
  up() {},
  step(dt) {
    let falling = false
    for (const row of this.grid) {
      for (const gem of row) {
        if (gem.y <= 0) continue
        gem.y = Math.max(0, gem.y - 420 * dt)
        falling = true
      }
    }
    this.rest -= dt
    if (falling || this.rest > 0) return
    const found = this.matches()
    if (!found.size) return
    this.score += found.size * 10
    this.best = Math.max(this.best, this.score)
    for (let c = 0; c < N; c += 1) {
      const left = []
      for (let r = N - 1; r >= 0; r -= 1) if (!found.has(r * N + c)) left.push({ k: this.grid[r][c].k, r })
      for (let r = N - 1, i = 0; r >= 0; r -= 1, i += 1) {
        const from = left[i]
        this.grid[r][c] = from ? { k: from.k, y: (r - from.r) * CELL } : { k: kind(), y: (N - left.length) * CELL }
      }
    }
    this.rest = 0.12
  },
  draw(ctx) {
    ctx.fillStyle = '#2a2450'
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, TOP, W, N * CELL)
    ctx.clip()
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        ctx.fillStyle = (r + c) % 2 ? '#3a3268' : '#443a78'
        ctx.fillRect(c * CELL, TOP + r * CELL, CELL, CELL)
      }
    }
    this.grid.forEach((row, r) =>
      row.forEach((gem, c) => {
        const x = (c + 0.5) * CELL
        const y = TOP + (r + 0.5) * CELL - gem.y
        const picked = this.picked?.r === r && this.picked?.c === c
        // Each kind has its own number of corners, so it doesn't take colours to tell them apart.
        const corners = [4, 3, 6, 8, 5, 12][gem.k]
        ctx.beginPath()
        for (let i = 0; i < corners; i += 1) {
          const a = (i / corners) * Math.PI * 2 - Math.PI / 2
          ctx.lineTo(x + Math.cos(a) * CELL * (picked ? 0.46 : 0.38), y + Math.sin(a) * CELL * (picked ? 0.46 : 0.38))
        }
        ctx.closePath()
        ctx.fillStyle = COLORS[gem.k]
        ctx.fill()
        ctx.lineWidth = picked ? 4 : 2.5
        ctx.strokeStyle = picked ? '#ffffff' : '#1b1b1f'
        ctx.stroke()
      }),
    )
    ctx.restore()
  },
}
gems.restart()
