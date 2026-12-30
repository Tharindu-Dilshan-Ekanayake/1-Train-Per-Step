/**
 * Shared HUD styling. Sizes are in reference-layout pixels (a 1920x1080 screen) and
 * scaled by the --px CSS variable, so the whole HUD keeps its proportions on any screen.
 */

/** `u(48)` -> a CSS length equal to 48 reference pixels. */
export const u = (n) => `calc(var(--px) * ${n})`

/** The same, but never smaller than `min` real pixels: for words that have to be read on a phone. */
export const um = (n, min) => `max(calc(var(--px) * ${n}), ${min}px)`

/** For lettering only: a gradient on a box freezes the game (see index.css). */
export const GRADIENTS = {
  gold: 'linear-gradient(180deg, #fff3a0 0%, #ffd23a 50%, #ffab1a 100%)',
}

/** Buttons, tiles and bars: flat, like toy bricks. */
export const COLORS = {
  orange: '#ffa62b',
  yellow: '#ffc42e',
  blue: '#3f8fe8',
  red: '#e33b45',
  green: '#4ccf3a',
  pink: '#e6148c',
  purple: '#9238dd',
  grey: '#8f98a8',
  slate: '#47627a',
}

/** The colours of the rainbow offers, side by side as flat stripes. */
export const RAINBOW = ['#ff5a5a', '#ffa62b', '#ffe14a', '#5fdc4a', '#3fb8ff', '#8a5cf6', '#e84fd8']

/** The studded face of a brick. */
export const brick = (face) => ({ backgroundColor: face, backgroundImage: 'var(--studs)' })

/** The dark see-through plate behind numbers. */
export const PLATE = 'rgba(22, 26, 38, 0.55)'
/** The solid dark bar behind panels' numbers. */
export const BAR = '#1f2433'
