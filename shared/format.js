/** Number and time formatting, as in the HUD: 31.5, 950, 1.73K, 14.2K, 253K, 2.5M. */

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']

/** Three figures, cut off rather than rounded up, so 9.999K never shows as 10K. */
export function formatNumber(value) {
  if (!Number.isFinite(value)) return '∞'
  let n = Math.abs(value)
  let unit = 0
  // A hair under a thousand from adding tenths is a thousand.
  while (n >= 999.9999 && unit < UNITS.length - 1) {
    n /= 1000
    unit += 1
  }
  const decimals = unit === 0 ? 1 : n < 10 ? 2 : n < 100 ? 1 : 0
  const step = 10 ** decimals
  const text = String(Math.floor(n * step + 1e-6) / step)
  return `${value < 0 ? '-' : ''}${text}${UNITS[unit]}`
}

/** Multiplier display: x1.05, x12, x1.6K. */
export const formatMultiplier = (value) => `x${value < 10 ? Math.round(value * 100) / 100 : formatNumber(value)}`

/** 23:59:26 for countdowns of an hour or more, 4:05 below that. */
export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (v) => String(v).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Short duration: 5m, 1h 30m, 45s. */
export function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  if (total < 60) return `${total}s`
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}
