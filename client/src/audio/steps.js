/**
 * The sound of one foot: a soft brush of the sole, and in it a small round knock on wood, like
 * a kalimba heard through a cushion.
 *
 * It's the most heard sound in the game, so it's calm: soft at the front (no click), nothing low
 * (a thud in time is a drum), and well under the music. The knocks wander up and down the five
 * notes that suit every chord of the music (music.js is in C), never the same one twice running:
 * that's what makes walking nice to listen to. Walking is slow and mostly brush, running lighter,
 * shorter and a little higher.
 *
 * Everything is worked out once, while the audio engine is built; a step then only plays it
 * back, which takes two audio nodes.
 */

/** Enough for a sound this soft, and half the memory of the usual rate. */
const RATE = 24000
const SECONDS = 0.26
const VOLUME = 0.042
/**
 * The two ways to go. `notes` in Hz (C pentatonic); `knock` and `brush`: how loud each is;
 * `ring` and `sweep`: seconds until each has faded to a third; `rise`: how soft it starts;
 * `dark`: Hz above which the brush is dulled.
 */
const WALK = { notes: [392, 440, 523.3, 587.3, 659.3], knock: 0.62, brush: 0.55, ring: 0.05, sweep: 0.034, rise: 0.009, dark: 1500 }
const RUN = { notes: [523.3, 587.3, 659.3, 784, 880], knock: 0.6, brush: 0.4, ring: 0.036, sweep: 0.022, rise: 0.006, dark: 2100 }

/** One foot coming down, at `note` Hz. */
function bake(ctx, { knock, brush, ring, sweep, rise, dark }, note) {
  const buffer = ctx.createBuffer(1, SECONDS * RATE, RATE)
  const data = buffer.getChannelData(0)
  const turn = (2 * Math.PI * note) / RATE
  const dull = 1 - Math.exp((-2 * Math.PI * dark) / RATE)
  const lows = 1 - Math.exp((-2 * Math.PI * 350) / RATE)
  let a = 0
  let b = 0
  let low = 0
  for (let i = 0; i < data.length; i += 1) {
    const t = i / RATE
    // Noise dulled twice, with its lows taken out.
    a += (Math.random() * 2 - 1 - a) * dull
    b += (a - b) * dull
    low += (b - low) * lows
    const wood = Math.sin(turn * i) + 0.12 * Math.sin(turn * 3.9 * i) * Math.exp(-t / 0.008)
    const start = t < rise ? 0.5 - 0.5 * Math.cos((Math.PI * t) / rise) : 1
    const end = Math.min(1, (data.length - i) / 480)
    data[i] = start * end * (wood * knock * Math.exp(-t / ring) + (b - low) * 2.6 * brush * Math.exp(-t / sweep))
  }
  return buffer
}

export function createSteps(ctx, destination) {
  const walk = WALK.notes.map((note) => bake(ctx, WALK, note))
  const run = RUN.notes.map((note) => bake(ctx, RUN, note))
  let at = 2

  /** One step at time `t`; `loud` 1 for a plain one. */
  return function step(t, loud = 1, running = false) {
    // One or two notes up or down, turning back at the ends.
    const by = (Math.random() < 0.7 ? 1 : 2) * (Math.random() < 0.5 ? 1 : -1)
    at = at + by < 0 || at + by >= walk.length ? at - by : at + by
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = (running ? run : walk)[at]
    source.playbackRate.value = 0.99 + Math.random() * 0.02
    gain.gain.value = VOLUME * loud * (0.88 + Math.random() * 0.24)
    source.connect(gain).connect(destination)
    source.start(t)
  }
}
