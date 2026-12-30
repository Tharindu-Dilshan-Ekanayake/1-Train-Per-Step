/**
 * Block Stack: a block slides back and forth over the tower; a tap drops it, and what hangs
 * over the edge is cut off. Miss altogether and it's over.
 *
 * Every mini game is an object with `score`, `over`, `restart()`, `step(dt)`, `draw(ctx)` and
 * what the finger does, on a board W x H; its state stays in it, so closing it loses nothing.
 */
export const W = 300
export const H = 400

const TALL = 24
const COLORS = ['#ff5a5a', '#ffa62b', '#ffe14a', '#5fdc4a', '#3fb8ff', '#8a5cf6', '#e84fd8']

export const blocks = {
  name: 'Block Stack',
  hint: 'Tap to drop the block',
  score: 0,
  best: 0,
  over: false,
  tower: [],
  x: 0,
  dir: 1,
  low: 0,

  restart() {
    this.tower = [{ x: 90, w: 120 }]
    this.score = 0
    this.over = false
    this.low = 0
    this.x = 0
    this.dir = 1
  },
  down() {
    const top = this.tower[this.tower.length - 1]
    const from = Math.max(this.x, top.x)
    const to = Math.min(this.x + top.w, top.x + top.w)
    if (to - from < 2) {
      this.over = true
      return
    }
    // Close enough is spot on.
    const neat = Math.abs(this.x - top.x) < 4
    this.tower.push(neat ? { ...top } : { x: from, w: to - from })
    this.score += neat ? 2 : 1
    this.best = Math.max(this.best, this.score)
    if (this.tower.length > 40) this.tower.shift()
    else this.low += this.tower.length > 7 ? TALL : 0
    this.dir = this.score % 2 ? -1 : 1
    this.x = this.dir > 0 ? 0 : W - this.tower[this.tower.length - 1].w
  },
  move() {},
  up() {},
  step(dt) {
    const { w } = this.tower[this.tower.length - 1]
    this.x += this.dir * (110 + Math.min(150, this.score * 5)) * dt
    if (this.x < 0 || this.x + w > W) {
      this.x = Math.max(0, Math.min(W - w, this.x))
      this.dir *= -1
    }
  },
  draw(ctx) {
    ctx.fillStyle = '#5fc8f2'
    ctx.fillRect(0, 0, W, H)
    const shown = this.tower.slice(-12)
    const first = this.tower.length - shown.length
    const base = this.tower.length > 7 ? H - 40 - 7 * TALL + (shown.length - 1) * TALL : H - 40
    const box = (x, y, w, i) => {
      ctx.fillStyle = COLORS[(i + 700) % 7]
      ctx.fillRect(x, y, w, TALL)
      ctx.fillStyle = 'rgba(255,255,255,0.3)'
      for (let s = x + 8; s < x + w - 6; s += 18) {
        ctx.beginPath()
        ctx.arc(s + 3, y + TALL / 2, 5, 0, 7)
        ctx.fill()
      }
      ctx.strokeStyle = '#1b1b1f'
      ctx.lineWidth = 2
      ctx.strokeRect(x, y, w, TALL)
    }
    shown.forEach((b, i) => box(b.x, base - i * TALL, b.w, first + i + this.score))
    if (!this.over) box(this.x, base - shown.length * TALL - 26, shown[shown.length - 1].w, first + shown.length + this.score)
  },
}
blocks.restart()
