import { H, W } from './blocks'

/** Fruit Merge: drop fruit in the crate; two of a kind that touch become the next one up. */
const FRUIT = [
  { r: 11, color: '#e8203a' }, { r: 15, color: '#ff5a7a' }, { r: 20, color: '#8a4dd8' }, { r: 25, color: '#ffa62b' }, { r: 31, color: '#ff4a3a' },
  { r: 37, color: '#d8e04a' }, { r: 44, color: '#ffb0a0' }, { r: 52, color: '#ffd21f' }, { r: 61, color: '#7ad84a' }, { r: 72, color: '#2f9a3a' },
]
/** Above this line for too long and it's over. */
const LINE = 78
const MOST = 60
const next = () => Math.floor(Math.random() * 4)

export const fruit = {
  name: 'Fruit Merge',
  hint: 'Drop fruit, merge two of a kind',
  score: 0,
  best: 0,
  over: false,
  /** Each { k, x, y, vx, vy, age }. */
  list: [],
  held: 0,
  x: W / 2,
  wait: 0,

  restart() {
    this.list = []
    this.score = 0
    this.over = false
    this.held = next()
    this.wait = 0
  },
  down(x) {
    this.x = x
  },
  move(x) {
    this.x = x
  },
  up() {
    if (this.wait > 0 || this.over || this.list.length >= MOST) return
    const { r } = FRUIT[this.held]
    this.list.push({ k: this.held, x: Math.max(r, Math.min(W - r, this.x)), y: 34, vx: 0, vy: 0, age: 0 })
    this.held = next()
    this.wait = 0.45
  },
  step(dt) {
    this.wait -= dt
    const { list } = this
    for (let sub = 0; sub < 3; sub += 1) {
      const h = dt / 3
      for (const f of list) {
        f.vy += 900 * h
        f.x += f.vx * h
        f.y += f.vy * h
        const { r } = FRUIT[f.k]
        if (f.x < r || f.x > W - r) {
          f.x = Math.max(r, Math.min(W - r, f.x))
          f.vx *= -0.2
        }
        if (f.y > H - r) {
          f.y = H - r
          f.vy *= -0.15
          f.vx *= 0.96
        }
      }
      for (let i = 0; i < list.length; i += 1) {
        for (let j = list.length - 1; j > i; j -= 1) {
          const a = list[i]
          const b = list[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) || 0.01
          const deep = FRUIT[a.k].r + FRUIT[b.k].r - d
          if (deep <= 0) continue
          if (a.k === b.k && a.k < FRUIT.length - 1) {
            a.k += 1
            a.x = (a.x + b.x) / 2
            a.y = (a.y + b.y) / 2
            a.vx = a.vy = 0
            list.splice(j, 1)
            this.score += (a.k + 1) * 5
            this.best = Math.max(this.best, this.score)
            continue
          }
          const nx = dx / d
          const ny = dy / d
          const ma = FRUIT[a.k].r ** 2
          const mb = FRUIT[b.k].r ** 2
          const share = mb / (ma + mb)
          a.x -= nx * deep * share
          a.y -= ny * deep * share
          b.x += nx * deep * (1 - share)
          b.y += ny * deep * (1 - share)
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
          if (v < 0) {
            a.vx += nx * v * share
            a.vy += ny * v * share
            b.vx -= nx * v * (1 - share)
            b.vy -= ny * v * (1 - share)
          }
        }
      }
    }
    for (const f of list) {
      f.age = f.y - FRUIT[f.k].r < LINE ? f.age + dt : 0
      if (f.age > 2) this.over = true
    }
  },
  draw(ctx) {
    ctx.fillStyle = '#ffe9c0'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#e8604a'
    ctx.lineWidth = 2
    ctx.setLineDash([8, 7])
    ctx.beginPath()
    ctx.moveTo(0, LINE)
    ctx.lineTo(W, LINE)
    ctx.stroke()
    ctx.setLineDash([])
    const one = (k, x, y) => {
      const { r, color } = FRUIT[k]
      ctx.beginPath()
      ctx.arc(x, y, r - 1.5, 0, 7)
      ctx.fillStyle = color
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#1b1b1f'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.2, 0, 7)
      ctx.fillStyle = 'rgba(255,255,255,0.6)'
      ctx.fill()
      ctx.fillStyle = '#1b1b1f'
      ctx.fillRect(x - r * 0.32, y, r * 0.16, r * 0.26)
      ctx.fillRect(x + r * 0.16, y, r * 0.16, r * 0.26)
    }
    for (const f of this.list) one(f.k, f.x, f.y)
    if (!this.over) {
      const { r } = FRUIT[this.held]
      ctx.globalAlpha = this.wait > 0 ? 0.4 : 1
      one(this.held, Math.max(r, Math.min(W - r, this.x)), 34)
      ctx.globalAlpha = 1
    }
  },
}
fruit.restart()
