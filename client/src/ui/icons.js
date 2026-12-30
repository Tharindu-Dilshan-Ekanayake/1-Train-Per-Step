/**
 * The game's icon set, hand-drawn as SVG: glossy cartoon style with thick dark outlines,
 * shown as <img> (Icon.jsx) so repeated icons share one decoded picture.
 *
 * Every icon uses a 100x100 viewBox. Gradient ids are prefixed per icon so icons can
 * be inlined side by side without clashing.
 */

import { EGGS } from '@shared/balance'

import rebirthImage from '../assets/rebirth.webp'

const OUT = '#1b1b1f'

/** Icons that are artwork rather than drawn SVG, by name. */
const IMAGE_ICONS = {
  // The game's own rebirth art: pink and ice-blue chasing arrows (150 px, 5 KB).
  rebirth: rebirthImage,
}

const svg = (body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${defs}</defs>${body}</svg>`

/** For paths only: a gradient on a rect or a stroke freezes the game the first time it's drawn. */
const vgrad = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`

const GOLD = [
  [0, '#fff6a3'],
  [0.45, '#ffcf2e'],
  [1, '#f08c00'],
]

const trophy = svg(
  `<g stroke="${OUT}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M27 24H11c0 19 9 28 22 30" fill="none" stroke-width="13"/>
    <path d="M73 24h16c0 19-9 28-22 30" fill="none" stroke-width="13"/>
  </g>
  <g fill="none" stroke="#ffcf2e" stroke-width="5" stroke-linecap="round">
    <path d="M27 24H11c0 19 9 28 22 30"/><path d="M73 24h16c0 19-9 28-22 30"/>
  </g>
  <g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" fill="url(#tr-g)">
    <path d="M42 62h16l3 15H39z"/>
    <rect x="27" y="76" width="46" height="15" rx="5" fill="#f79a0a"/>
    <path d="M22 12h56v22c0 19-12 30-28 30S22 53 22 34z"/>
  </g>
  <path d="M50 21l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L50 44.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="#fffbd1" stroke="#d98900" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M30 18v16c0 8 3 14 8 18" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>`,
  vgrad('tr-g', GOLD),
)

/** A chunky cog for Settings. */
const settingsTeeth = Array.from({ length: 8 }, (_, i) => `<rect x="42" y="6" width="16" height="20" rx="4" transform="rotate(${i * 45} 50 50)"/>`).join('')
const settings = svg(
  `<g fill="url(#se-g)" stroke="${OUT}" stroke-width="5" stroke-linejoin="round">${settingsTeeth}<circle cx="50" cy="50" r="31"/></g>
  <g fill="url(#se-g)">${settingsTeeth}</g>
  <circle cx="50" cy="50" r="27" fill="url(#se-g)"/>
  <circle cx="50" cy="50" r="12" fill="#2c344d" stroke="${OUT}" stroke-width="5"/>
  <path d="M30 40c3-7 9-12 16-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`,
  vgrad('se-g', [
    [0, '#e8eef6'],
    [1, '#9aa6b8'],
  ]),
)

const close = svg(
  `<path d="M24 24l52 52M76 24L24 76" stroke="${OUT}" stroke-width="22" stroke-linecap="round"/>
  <path d="M24 24l52 52M76 24L24 76" stroke="#fff" stroke-width="11" stroke-linecap="round"/>`,
)

const arrowDown = svg(
  `<path d="M36 8h28v40h20L50 90 16 48h20z" fill="#ffffff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`,
)

const check = svg(
  `<path d="M16 52l22 22 46-48" fill="none" stroke="${OUT}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 52l22 22 46-48" fill="none" stroke="#5cf064" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
)

const SPEAKER = `<path d="M14 38h16l22-18v60L30 62H14z" fill="url(#sp-g)" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M20 44h8" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`
const SPEAKER_GRADIENT = vgrad('sp-g', [
  [0, '#ffffff'],
  [1, '#c7d3e3'],
])

const sound = svg(
  `${SPEAKER}
  <path d="M62 38c6 7 6 17 0 24M72 30c11 11 11 29 0 40" fill="none" stroke="${OUT}" stroke-width="12" stroke-linecap="round"/>
  <path d="M62 38c6 7 6 17 0 24M72 30c11 11 11 29 0 40" fill="none" stroke="#7fe2ff" stroke-width="5" stroke-linecap="round"/>`,
  SPEAKER_GRADIENT,
)

const soundOff = svg(
  `${SPEAKER}
  <path d="M62 38l22 24M84 38L62 62" stroke="${OUT}" stroke-width="13" stroke-linecap="round"/>
  <path d="M62 38l22 24M84 38L62 62" stroke="#ff5a5a" stroke-width="6" stroke-linecap="round"/>`,
  SPEAKER_GRADIENT,
)


/** Stamina: a chunky lightning bolt, glossy yellow with a white shine. */
const bolt = svg(
  `<path d="M58 6L18 56h24l-8 38 48-54H56z" fill="url(#bo-g)" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M52 16L28 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  vgrad('bo-g', [
    [0, '#fffbd0'],
    [0.45, '#ffd21f'],
    [1, '#ff8a00'],
  ]),
)

/** The shop: a pink crate with a handle. */
const shop = svg(
  `<path d="M30 40L62 8l12 8-20 30" fill="none" stroke="${OUT}" stroke-width="13" stroke-linejoin="round"/>
  <path d="M30 40L62 8l12 8-20 30" fill="none" stroke="#ff6a94" stroke-width="5" stroke-linejoin="round"/>
  <path d="M8 34l42-14 42 14-7 44-35 16-35-16z" fill="url(#sh-g)" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M8 34l42 16 42-16M50 50v44" fill="none" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M8 34l42-14 42 14-42 16z" fill="#7a1236" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M20 50l4 24M34 56l2 26" stroke="#ff9ab8" stroke-width="5" stroke-linecap="round" opacity=".7"/>`,
  vgrad('sh-g', [
    [0, '#ff4f80'],
    [1, '#b8174c'],
  ]),
)

const gift = svg(
  `<rect x="14" y="44" width="72" height="48" rx="6" fill="#e0302f" stroke="${OUT}" stroke-width="6"/>
  <rect x="8" y="30" width="84" height="20" rx="6" fill="#ff5a4a" stroke="${OUT}" stroke-width="6"/>
  <path d="M42 30h16v62H42z" fill="#ffd52a" stroke="${OUT}" stroke-width="5"/>
  <path d="M50 30C36 30 22 24 26 13s20-3 24 17c4-20 20-28 24-17s-10 17-24 17z" fill="#ffd52a" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M22 54v28" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
)

const treadmill = svg(
  `<path d="M58 14h30v14H70l4 44H60z" fill="#4a5578" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M6 66l64-6 22 14v14H14L6 80z" fill="url(#tm-g)" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M22 66l8 20M38 64l8 22M54 62l8 24" stroke="${OUT}" stroke-width="5"/>`,
  vgrad('tm-g', [
    [0, '#ffd21f'],
    [1, '#ff9a12'],
  ]),
)

const lock = svg(
  `<path d="M28 46V32c0-28 44-28 44 0v14" fill="none" stroke="${OUT}" stroke-width="16"/>
  <path d="M28 46V32c0-28 44-28 44 0v14" fill="none" stroke="#dfe6ef" stroke-width="7"/>
  <rect x="16" y="44" width="68" height="48" rx="10" fill="#ffbe35" stroke="${OUT}" stroke-width="6"/>
  <path d="M50 60v14" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/>`,
)

/** Strength: a flexed arm, all biceps. */
const arm = svg(
  `<path d="M31 9c-8 1-13 7-12 15l3 20C11 52 5 65 8 78c3 13 17 15 32 13 19-1 39-2 50-13 8-16 1-33-14-36-10-2-19 2-23 10l-9-2c-2-7-1-12 2-18 5-3 7-9 4-15-3-7-11-10-19-8z" fill="url(#ar-g)" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M28 19c5-2 11-1 15 3M53 52c-4 6-4 13 0 19M20 62c-4 6-4 12-1 16" fill="none" stroke="#b85a08" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M63 51c7-4 15-1 18 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  vgrad('ar-g', [
    [0, '#ffe08a'],
    [0.5, '#ffb52e'],
    [1, '#f28a12'],
  ]),
)

/** Pets: a panda's face. */
const pets = svg(
  `<g fill="#2a2c36" stroke="${OUT}" stroke-width="5"><circle cx="22" cy="24" r="15"/><circle cx="78" cy="24" r="15"/></g>
  <path d="M50 14c26 0 40 17 40 40S74 92 50 92 10 77 10 54s14-40 40-40z" fill="#f6f8fc" stroke="${OUT}" stroke-width="6"/>
  <g fill="#2a2c36"><ellipse cx="32" cy="52" rx="11" ry="14" transform="rotate(20 32 52)"/><ellipse cx="68" cy="52" rx="11" ry="14" transform="rotate(-20 68 52)"/></g>
  <circle cx="34" cy="50" r="4.5" fill="#fff"/><circle cx="66" cy="50" r="4.5" fill="#fff"/><path d="M44 66h12l-6 7z" fill="${OUT}"/><path d="M38 76c6 6 18 6 24 0" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>`,
)

/** Teleport: a blue ring with an arrow going in. */
const teleport = svg(
  `<ellipse cx="62" cy="50" rx="26" ry="42" fill="#1f5fd0" stroke="${OUT}" stroke-width="6"/><ellipse cx="62" cy="50" rx="17" ry="31" fill="#7fe0ff"/><ellipse cx="62" cy="50" rx="8" ry="17" fill="#e8fbff"/>
  <path d="M6 40h28V24l28 26-28 26V60H6z" fill="#ff9a2e" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`,
)

const SLICES = ['#ff5b6e', '#ffb02e', '#ffe14a', '#66db4c', '#3fd0c9', '#4ca3f8', '#9a6bff', '#ff70c8']
const slice = (color, i, r = 40) => {
  const at = (k) => `${(50 + r * Math.sin((k * Math.PI) / 4)).toFixed(1)} ${(50 - r * Math.cos((k * Math.PI) / 4)).toFixed(1)}`
  return `<path d="M50 50L${at(i)}A${r} ${r} 0 0 1 ${at(i + 1)}Z" fill="${color}"/>`
}
const wheel = svg(
  `<circle cx="50" cy="50" r="44" fill="#fff" stroke="${OUT}" stroke-width="6"/>${SLICES.map((c, i) => slice(c, i)).join('')}
  <circle cx="50" cy="50" r="11" fill="#fff" stroke="${OUT}" stroke-width="5"/><path d="M38 2h24L50 24z" fill="#ff3b4a" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>`,
)

/** Playing on pays: a stopwatch. */
const clock = svg(
  `<path d="M42 4h16v14H42z" fill="#dfe6ef" stroke="${OUT}" stroke-width="5"/><circle cx="50" cy="56" r="37" fill="#4ca3f8" stroke="${OUT}" stroke-width="6"/><circle cx="50" cy="56" r="27" fill="#f6f8fc"/>
  <path d="M50 38v18l12 8" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M78 96V76H66l19-22 19 22H92v20z" transform="translate(-6 2)" fill="#5cf064" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>`,
)

const plus = svg(
  `<path d="M38 12h24v26h26v24H62v26H38V62H12V38h26z" fill="#ffffff" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>`,
)

/** Points left. */
const arrow = svg(
  `<path d="M6 50L48 10v22h44v36H48v22z" fill="#5fc8ff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><path d="M22 48l18-17" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,
)

const chest = svg(
  `<path d="M10 44c0-20 12-28 26-28h28c14 0 26 8 26 28z" fill="#b56c30" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><path d="M10 44h80v44H10z" fill="#9a5a26" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M22 20v68M78 20v68" stroke="#ffc21f" stroke-width="9"/><path d="M40 38h20v22H40z" fill="#ffe53b" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>`,
)

/** `d` filled with the black line round it. */
const part = (d, fill, width = 5) => `<path d="${d}" fill="${fill}" stroke="${OUT}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
const line = (d, width = 6, color = OUT) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x, y, r, fill = OUT) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

/** What the stall sells (balance.js ITEMS). */
const ITEM_SVGS = {
  shaker: svg(`${part('M24 34h52l-7 58H31z', '#5fe0f6')}${part('M20 18h60v18H20z', '#2f5fe0')}${part('M36 6h28l6 12H30z', '#d8f03a')}${part('M56 44L40 66h10l-5 18 17-24H52z', '#cfd6e2', 4)}`),
  sweatband: svg(`${part('M10 36v28c0 14 18 22 40 22s40-8 40-22V36z', '#ee2f38')}<path d="M10 44v12c0 14 18 22 40 22s40-8 40-22V44z" fill="#fff"/><path d="M10 34v10c0 14 18 22 40 22s40-8 40-22V34z" fill="#2f5fe0"/><ellipse cx="50" cy="34" rx="40" ry="19" fill="#2f5fe0" stroke="${OUT}" stroke-width="5"/><ellipse cx="50" cy="35" rx="27" ry="10" fill="#e8ecf6" stroke="${OUT}" stroke-width="5"/>`),
  chili: svg(`${part('M66 26c14 6 12 30-4 46-14 14-36 20-52 18 22-8 28-22 30-38 2-18 12-30 26-26z', '#ee2430')}${part('M52 26c6-10 22-10 28 0l-6 10-9-4-8 5z', '#3fae3a')}${line('M68 20c-2-8 2-12 8-14', 7, '#2f8a2a')}${line('M58 40c-3 10-6 18-12 26', 5, '#ff9a9a')}`),
  sign: svg(`${part('M45 60h10v36H45z', '#8a93a6')}${part('M34 6h32l22 20v28L66 72H34L12 54V26z', '#ee2430')}<path d="M36 12h28l18 17v22L64 66H36L18 51V29z" fill="none" stroke="#fff" stroke-width="4"/><text x="50" y="47" font-family="Arial Black,Arial" font-weight="900" font-size="21" fill="#fff" text-anchor="middle">STOP</text>`),
  skateboard: svg(`${part('M6 34c8 0 10 10 18 12h52c8-2 10-12 18-12l2 8c-8 4-10 18-22 18H26C14 60 12 46 4 42z', '#2fc6ff')}${line('M30 53h40', 4, '#fff')}<g fill="#ffd21f" stroke="${OUT}" stroke-width="5"><circle cx="28" cy="72" r="11"/><circle cx="72" cy="72" r="11"/></g>`),
  boombox: svg(`${line('M24 30V14h52v16', 11)}${line('M24 30V14h52v16', 4, '#dfe6ef')}${part('M6 30h88v56H6z', '#ff4f9a')}<g fill="#2a2c36" stroke="${OUT}" stroke-width="4"><circle cx="27" cy="60" r="16"/><circle cx="73" cy="60" r="16"/></g>${dot(27, 60, 7, '#ffd21f')}${dot(73, 60, 7, '#ffd21f')}<path d="M40 36h20v9H40z" fill="#7fe0ff"/>`),
  balloons: svg(`${line('M34 50L50 94M66 46L50 94M50 34v60', 4)}<g stroke="${OUT}" stroke-width="5"><ellipse cx="28" cy="38" rx="19" ry="23" fill="#ff4f6a"/><ellipse cx="72" cy="38" rx="19" ry="23" fill="#4ca3f8"/><ellipse cx="50" cy="28" rx="19" ry="23" fill="#ffd21f"/></g>${line('M42 18c2-4 5-6 9-6', 4, '#fff')}`),
  gum: svg(`${part('M12 66c4-14 18-12 24-20s20-10 30-2 24 6 24 20-10 12-10 22-14 8-20 0-14 6-24 6-10-10-16-12-10-6-8-14z', '#ff70c8')}<circle cx="50" cy="34" r="24" fill="#ff9ae0" stroke="${OUT}" stroke-width="5"/>${line('M38 26c3-5 7-8 13-8', 5, '#fff')}`),
  slingshot: svg(`${part('M42 54L18 14l12-6 20 34L70 8l12 6-24 40v40H42z', '#a8622a')}${line('M22 14c10 26 46 26 56 0', 8)}${line('M22 14c10 26 46 26 56 0', 3, '#ff5a4a')}${part('M38 28h24v14H38z', '#6a3a1c')}`),
  extinguisher: svg(`${part('M30 40c0-12 40-12 40 0v52H30z', '#ee2430')}${part('M42 16h16v18H42z', '#5a6172')}${part('M30 8h36v10H30z', '#2a2c36')}${line('M34 20C12 22 10 40 16 58', 9)}${line('M34 20C12 22 10 40 16 58', 4, '#8a93a6')}<path d="M38 54h24v20H38z" fill="#fff"/>`),
  anvil: svg(`${part('M6 28h74c0 14 8 16 16 16v8c-18 0-28 6-32 12v10h14v18H22V74h14V62C24 60 8 50 6 28z', '#5f6880')}${line('M16 36h50', 5, '#aab4c8')}`),
}

/** A pet's square face: `[fur, dark, ears, muzzle]`. */
const PET_FACES = {
  capy: ['#e0913a', '#8a4d1c', 'round', '#b8702a'], bunny: ['#fbf6f2', '#ffb0c8', 'long', '#ffd8e4'], puppy: ['#d8a25a', '#8a5426', 'flop', '#fff0d8'], fox: ['#ff8a2e', '#fff3e0', 'point', '#fff3e0'],
  pig: ['#ff9ac0', '#e0608f', 'point', '#ff7aa8'], calf: ['#fbf6f2', '#3a3038', 'horn', '#ffb0c0'], horse: ['#a8662c', '#5a3014', 'point', '#e8c49a'], armadillo: ['#b8a088', '#7a6450', 'long', '#d8c4ac'],
  frog: ['#5ad04a', '#2f8a2a', 'eyes', '#c8f0a0'], mouse: ['#a8b0c0', '#ffb0c8', 'big', '#dfe4ee'], turtle: ['#8ad05a', '#3f8a3a', 'none', '#d8f0a8'], toad: ['#ee3b3b', '#ffffff', 'cap', '#fff0d8'],
  penguin: ['#2a3a5a', '#ffffff', 'none', '#ffa21f'], seal: ['#8fb0d0', '#4f7098', 'none', '#dfeeff'], bear: ['#f4f8ff', '#a8c4e0', 'round', '#cfe2f6'], yeti: ['#dff4ff', '#5fb0f0', 'horn', '#8fd0ff'],
  axolotl: ['#ff9ad4', '#e0509a', 'fin', '#ffc6ea'], gummy: ['#ff4f6a', '#b81f3a', 'round', '#ff8a9a'], lamb: ['#ffd8f0', '#ff9ad4', 'flop', '#fff4fb'], unicorn: ['#ffffff', '#ffd21f', 'uni', '#ffd8f0'],
  bat: ['#6a3ab0', '#3a1a6a', 'big', '#a06ae0'], octopus: ['#b04ce0', '#7a1fb0', 'none', '#e0a0ff'], golem: ['#7a6ab8', '#c86bff', 'horn', '#5a4a98'], dragon: ['#8a2cf0', '#ffc21f', 'horn', '#c890ff'],
  alien: ['#7dff5a', '#2f9a2a', 'feel', '#c8ffb0'], robot: ['#b8c4d8', '#38c8ff', 'feel', '#7a86a0'], phoenix: ['#ff7a1c', '#ffd21f', 'fin', '#ffd21f'], titan: ['#3246d8', '#ffe53b', 'uni', '#8fa0ff'],
}
const EARS = {
  none: () => '',
  round: (c, d) => `<g fill="${c}" stroke="${OUT}" stroke-width="5"><circle cx="24" cy="24" r="12"/><circle cx="76" cy="24" r="12"/></g>${dot(24, 24, 5, d)}${dot(76, 24, 5, d)}`,
  big: (c, d) => `<g fill="${c}" stroke="${OUT}" stroke-width="5"><circle cx="20" cy="26" r="18"/><circle cx="80" cy="26" r="18"/></g>${dot(20, 26, 9, d)}${dot(80, 26, 9, d)}`,
  long: (c, d) => `${part('M26 4h14v34H26zM60 4h14v34H60z', c)}<path d="M31 11h4v22h-4zM65 11h4v22h-4z" fill="${d}"/>`,
  point: (c, d) => `${part('M16 40V8l26 20zM84 40V8L58 28z', c)}<path d="M23 32V21l9 7zM77 32V21l-9 7z" fill="${d}"/>`,
  flop: (c, d) => part('M6 34h18v34H6zM76 34h18v34H76z', d),
  horn: (c, d) => part('M22 30L10 8l24 14zM78 30L90 8 66 22z', d),
  eyes: (c) => `<g fill="${c}" stroke="${OUT}" stroke-width="5"><circle cx="30" cy="24" r="14"/><circle cx="70" cy="24" r="14"/></g>${dot(30, 22, 6)}${dot(70, 22, 6)}`,
  cap: (c, d) => `${part('M4 44c0-26 20-38 46-38s46 12 46 38z', c)}${dot(30, 26, 7, d)}${dot(56, 18, 6, d)}${dot(76, 32, 6, d)}`,
  fin: (c, d) => part('M14 36L2 22l16 2L16 8l16 16zM86 36l12-14-16 2 2-16-16 16z', d),
  uni: (c, d) => `${part('M42 28L50 0l8 28z', d)}${part('M18 36V16l18 12zM82 36V16L64 28z', c)}`,
  feel: (c, d) => `${line('M34 30L26 10M66 30l8-20', 6)}${dot(25, 9, 7, d)}${dot(75, 9, 7, d)}`,
}
function petSvg(id) {
  const [fur, dark, ears, muzzle] = PET_FACES[id]
  const face = id === 'toad' ? '#fff0d8' : fur
  return svg(`${ears === 'cap' ? '' : EARS[ears](fur, dark)}<rect x="14" y="26" width="72" height="66" rx="12" fill="${face}" stroke="${OUT}" stroke-width="6"/>
  <rect x="32" y="62" width="36" height="22" rx="7" fill="${muzzle}"/>${ears === 'cap' ? EARS.cap(fur, dark) : ''}${ears === 'eyes' ? '' : '<g fill="#17181f"><rect x="27" y="46" width="11" height="15" rx="3"/><rect x="62" y="46" width="11" height="15" rx="3"/></g><path d="M29 48h4v5h-4zM64 48h4v5h-4z" fill="#fff"/>'}
  <path d="M45 66h10l-5 6z" fill="${OUT}"/>${line('M42 76c4 4 12 4 16 0', 3.5)}`)
}

/** An egg off the steps, by its number. */
function eggSvg(i) {
  const { color } = EGGS[i]
  const shell = `<path d="M50 6c18 0 34 28 34 52S70 95 50 95 16 82 16 58 32 6 50 6z" fill="${i === '2' ? '#fff0d8' : color}" stroke="${OUT}" stroke-width="6"/>`
  const on = [
    `${dot(34, 50, 8, '#4fb82e')}${dot(64, 64, 9, '#4fb82e')}${dot(52, 32, 6, '#4fb82e')}${part('M50 12C40 0 26 2 22 10c12 8 22 8 28 2zM50 12C60 0 74 2 78 10c-12 8-22 8-28 2z', '#5fd83a', 4)}`,
    `${part('M8 34c14 8 70 8 84 0-6-8-16-8-22-8L64 4H36l-6 22c-6 0-16 0-22 8z', '#8a4a22')}<path d="M31 22h38v7H31z" fill="#ffc21f"/>`,
    `${part('M6 50C6 20 26 4 50 4s44 16 44 46z', '#ee3b3b')}${dot(34, 30, 8, '#fff')}${dot(62, 22, 7, '#fff')}${dot(74, 40, 6, '#fff')}`,
    `${part('M36 20L28 0l18 14zM64 20L74 0 56 14z', '#e8fbff', 4)}${line('M50 40v34M35 48l30 18M65 48L35 66', 5, '#fff')}`,
    `${line('M20 46c16 12 44 12 60 0', 11, '#fff')}${line('M18 66c18 12 46 12 64 0', 11, '#ff3b6c')}`,
    `${part('M38 40L46 8l12 32zM26 62l-4-26 20 22zM74 62l6-26-22 22z', '#e0b0ff', 4)}`,
    `${line('M6 66C30 78 76 60 94 38', 8, '#7fe6ff')}${dot(38, 34, 4, '#ffe53b')}${dot(62, 28, 3, '#fff')}${dot(58, 80, 4, '#ffe53b')}`,
  ][i]
  return svg(shell + on)
}

/** The emotes' faces: a square toy head, flat colours only. */
const head = (color, features) =>
  svg(`<rect x="13" y="13" width="74" height="76" rx="16" fill="${color}" stroke="${OUT}" stroke-width="6"/><path d="M24 34c2-8 7-12 15-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>${features}`)
const EYES = `<g fill="${OUT}"><circle cx="37" cy="46" r="6"/><circle cx="63" cy="46" r="6"/></g>`
const SHUT = line('M30 48c3-6 11-6 14 0M56 48c3-6 11-6 14 0')
const MOUTH = part('M30 59h40c0 14-9 21-20 21s-20-7-20-21z', '#8c1230')
const EMOTE_SVGS = {
  flex: arm,
  hi: head('#ffe14a', `${EYES}${line('M36 64c7 9 21 9 28 0')}`),
  laugh: head('#ffd63a', `${SHUT}${MOUTH}<path d="M38 76c7-7 17-7 24 0-7 5-17 5-24 0z" fill="#ff6f8d"/>`),
  dance: head('#ff8ad0', `${EYES}${MOUTH}${line('M88 20V44M88 20l9 4', 6)}<ellipse cx="83" cy="45" rx="7" ry="5" fill="${OUT}"/>`),
  spin: head('#66c6ff', `${line('M44 46a7 7 0 1 1-7-7a4 4 0 1 1 0 7M70 46a7 7 0 1 1-7-7a4 4 0 1 1 0 7', 4)}<circle cx="50" cy="69" r="8" fill="#8c1230" stroke="${OUT}" stroke-width="5"/>`),
  cry: head('#7fb2ff', `${SHUT}${line('M36 74c7-10 21-10 28 0')}<path d="M32 54c-8 11-6 18 0 18s8-7 0-18zM68 54c-8 11-6 18 0 18s8-7 0-18z" fill="#e3f4ff" stroke="${OUT}" stroke-width="3"/>`),
  angry: head('#ff5a4a', `${EYES}${line('M27 34l17 8M73 34l-17 8', 7)}${line('M34 72l8-7 8 7 8-7 8 7')}`),
  sleep: head('#b79bff', `${line('M30 47c4 5 10 5 14 0M56 47c4 5 10 5 14 0')}<circle cx="50" cy="68" r="6" fill="#4b2a96" stroke="${OUT}" stroke-width="4"/>${line('M74 10h16L74 28h16', 10)}${line('M74 10h16L74 28h16', 4, '#fff')}`),
}

/** Icons that come in sets: `<set>:<id>`. */
const SETS = { item: (id) => ITEM_SVGS[id], pet: petSvg, egg: eggSvg, emote: (id) => EMOTE_SVGS[id] }

export const ICON_SVGS = { trophy, arm, bolt, shop, gift, treadmill, lock, settings, close, arrowDown, check, sound, soundOff, pets, teleport, wheel, clock, plus, arrow, chest }

const urlCache = new Map()

/** `data:` URL for an icon name, or for one of a set: `item:<id>`, `pet:<id>`, `egg:<index>`, `emote:<id>`. */
export function iconUrl(name) {
  if (IMAGE_ICONS[name]) return IMAGE_ICONS[name]
  let url = urlCache.get(name)
  if (url) return url
  const [kind, id] = name.split(':')
  const markup = id ? SETS[kind](id) : ICON_SVGS[name]
  if (!markup) return null
  url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  urlCache.set(name, url)
  return url
}
