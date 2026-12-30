/**
 * Where everything stands, for the server and the client alike. Flat ground, metres, north is
 * -z: the lobby lies south of the start line (z = 0) and the road runs north from it, one
 * stage after another. How it all looks is the client's business (client/src/game/world/).
 */

// --- The road -----------------------------------------------------------------------

/** Past this line (going north) a run begins. */
export const START_Z = 0
/** Half the road's width, and how far to either side of it you can go. */
export const ROAD_W = 8
export const RUN_W = 19
/** How long the stages are: each longer than the one before. The first seven are timed from the video. */
const LONG = [80, 100, 125, 135, 155, 205, 240]
const longOf = (i) => LONG[i] ?? LONG[LONG.length - 1] + (i - LONG.length + 1) * 4

/** Strength it takes to pull the load through each stage, and what its WIN pad pays. */
const PLAN = [
  ['Green Hills', 7, 3],
  ['Sunflower Plains', 40, 15],
  ['Pinewood Valley', 130, 50],
  ['Wild West', 430, 250],
  ['Windmill Village', 1.7e3, 1e3],
  ['Golden Desert', 3e3, 2.5e3],
  ['Oasis', 21e3, 6e3],
  ['Red Canyon', 84e3, 15e3],
  ['Candy Land', 390e3, 40e3],
  ['Coral Beach', 2e6, 100e3],
  ['Mushroom Marsh', 12e6, 260e3],
  ['Cherry Blossom', 80e6, 700e3],
  ['Frozen Peaks', 600e6, 1.8e6],
  ['Pumpkin Patch', 5e9, 4.8e6],
  ['Crystal Caves', 44e9, 12e6],
  ['Lava Fields', 400e9, 32e6],
  ['Jungle Ruins', 3.6e12, 85e6],
  ['Neon City', 32e12, 220e6],
  ['Pirate Cove', 290e12, 580e6],
  ['Haunted Woods', 2.6e15, 1.5e9],
  ['Cloud Kingdom', 23e15, 4e9],
  ['Toxic Swamp', 210e15, 10e9],
  ['Royal Castle', 1.9e18, 27e9],
  ['Moon Base', 17e18, 70e9],
  ['Rainbow Finish', 150e18, 180e9],
]

let from = START_Z
export const STAGES = PLAN.map(([name, need, wins], index) => {
  const z0 = from
  from -= longOf(index)
  return { index, name, need, wins, z0, z1: from }
})
export const END_Z = STAGES[STAGES.length - 1].z1

/** The stage `z` is in; -1 in the lobby. */
export function stageAt(z) {
  if (z >= START_Z) return -1
  let i = 0
  while (i < STAGES.length - 1 && z <= STAGES[i].z1) i += 1
  return i
}

export const inLobby = (z) => z >= START_Z

/** The middle of the road at `z`: it winds a little, and runs straight out of the lobby. */
export function roadX(z) {
  const d = START_Z - z
  if (d <= 20) return 0
  return Math.min(1, (d - 20) / 60) * (4.2 * Math.sin(d / 47) + 2.4 * Math.sin(d / 23 + 1))
}

/** The WIN pads: beside the road, this far before the end of each stage. Orange pays, purple pays double. */
export const WIN_PAD = { side: 11.5, back: 7, size: 5 }
const winZ = (stage) => STAGES[stage].z1 + WIN_PAD.back
export const winPads = (stage) => {
  const z = winZ(stage)
  const x = roadX(z)
  return [{ x: x + WIN_PAD.side, z, double: false }, { x: x - WIN_PAD.side, z, double: true }]
}

/** The WIN pad at (x, z): `{ stage, double }` or null. */
export function winPadAt(x, z, slack = 0) {
  const stage = stageAt(z)
  if (stage < 0) return null
  const h = WIN_PAD.size / 2 + slack
  if (Math.abs(z - winZ(stage)) > h) return null
  for (const pad of winPads(stage)) if (Math.abs(x - pad.x) <= h) return { stage, double: pad.double }
  return null
}

// --- The lobby ----------------------------------------------------------------------

export const LOBBY = { minX: -44, maxX: 44, maxZ: 100 }
/** Half the grey path's width; it runs from the brown forecourt down to the eggs. */
export const PATH = { half: 8, z0: 11, z1: 77 }
export const SPAWN = { x: 0, y: 0, z: 34 }

/** Treadmills along the west side, facing west, from the start line down. */
export const TREADMILL = { x: -17.4, h: 0.5, long: 4.6, wide: 3, first: 16, gap: 6.6 }
export const TREADMILL_COUNT = 9
export const treadmillZ = (i) => TREADMILL.first + i * TREADMILL.gap
export function treadmillAt(x, z, slack = 0) {
  if (Math.abs(x - TREADMILL.x) > TREADMILL.long / 2 + slack) return -1
  const i = Math.round((z - TREADMILL.first) / TREADMILL.gap)
  return i >= 0 && i < TREADMILL_COUNT && Math.abs(z - treadmillZ(i)) <= TREADMILL.wide / 2 + slack ? i : -1
}

/** Upgrade pads along the east side, in two rows of nine, x1 furthest from the start. */
export const UPGRADE = { size: 4, gap: 5.6, x: [13.4, 19.6], last: 60, rows: 9 }
export const UPGRADE_COUNT = 18
export const upgradeSpot = (i) => ({ x: UPGRADE.x[Math.floor(i / UPGRADE.rows)], z: UPGRADE.last - (i % UPGRADE.rows) * UPGRADE.gap })
export function upgradeAt(x, z, slack = 0) {
  const h = UPGRADE.size / 2 + slack
  for (let i = 0; i < UPGRADE_COUNT; i += 1) {
    const at = upgradeSpot(i)
    if (Math.abs(x - at.x) <= h && Math.abs(z - at.z) <= h) return i
  }
  return -1
}

/** Eggs on their steps at the south end: three in front, four behind and higher. */
export const EGG_SPOTS = [
  { x: -8, z: 84, y: 0.8 },
  { x: 0, z: 84, y: 0.8 },
  { x: 8, z: 84, y: 0.8 },
  { x: -11.5, z: 91, y: 1.6 },
  { x: -4, z: 91, y: 1.6 },
  { x: 4, z: 91, y: 1.6 },
  { x: 11.5, z: 91, y: 1.6 },
]
export function eggAt(x, z, slack = 0) {
  let best = -1
  let near = 3.4 + slack
  EGG_SPOTS.forEach((e, i) => {
    const d = Math.hypot(x - e.x, z - e.z)
    if (d < near) {
      near = d
      best = i
    }
  })
  return best
}

/** The item stall, the daily chest and the portal to World 2. */
export const STALL = { x: -19, z: 81, r: 5 }
export const CHEST = { x: 19, z: 74, r: 3.6 }
export const PORTAL = { x: 28, z: 84, r: 4.5 }
const near = (at, x, z, slack = 0) => Math.hypot(x - at.x, z - at.z) <= at.r + slack
/** What you're beside: 'stall' | 'chest' | 'portal' | ''. */
export const spotAt = (x, z, slack = 0) => (near(STALL, x, z, slack) ? 'stall' : near(CHEST, x, z, slack) ? 'chest' : near(PORTAL, x, z, slack) ? 'portal' : '')

/** The boards of the best, by the start and along the grass. */
export const BOARD = { w: 5, h: 7.4 }
export const LEADERBOARDS = [
  { id: 'rebirths', x: 14.5, z: 5, face: 1 },
]

/** Where the Teleport menu can take you. */
export const TELEPORTS = [
  { id: 'start', name: 'Start Line', x: 0, z: 6, yaw: 0 },
  { id: 'train', name: 'Treadmills', x: -11, z: 18, yaw: Math.PI / 2 },
  { id: 'upgrades', name: 'Upgrades', x: 9, z: 56, yaw: -Math.PI / 2 },
  { id: 'eggs', name: 'Eggs', x: 0, z: 78, yaw: Math.PI },
  { id: 'items', name: 'Items', x: -14, z: 77, yaw: Math.PI * 0.75 },
]

// --- What's solid -------------------------------------------------------------------

/** Raised floors: `[x0, x1, z0, z1, height]`. Each is a step or so above the last. */
export const FLOORS = [
  [-23, -11, 11, 73, 0.25],
  ...Array.from({ length: TREADMILL_COUNT }, (_, i) => [TREADMILL.x - TREADMILL.long / 2, TREADMILL.x + TREADMILL.long / 2, treadmillZ(i) - TREADMILL.wide / 2, treadmillZ(i) + TREADMILL.wide / 2, TREADMILL.h]),
  [10, 23, 11.5, 64, 0.25],
  [-14, 14, 79.6, 96, 0.4],
  [-14, 14, 80.8, 96, 0.8],
  [-15.5, 15.5, 87.4, 96, 1.2],
  [-15.5, 15.5, 88.6, 96, 1.6],
]
/** The floor under (x, z) for feet at height `y`. */
export function groundAt(x, z, y = 9) {
  let h = 0
  if (z < START_Z) return h
  for (const f of FLOORS) if (f[4] > h && f[4] <= y + 0.5 && x > f[0] && x < f[1] && z > f[2] && z < f[3]) h = f[4]
  return h
}

/** Walls and big things in the lobby you can't walk through: `[x0, x1, z0, z1]`. */
export const SOLIDS = [
  // Treadmill consoles.
  ...Array.from({ length: TREADMILL_COUNT }, (_, i) => [TREADMILL.x - 3.4, TREADMILL.x - 2.2, treadmillZ(i) - 1.5, treadmillZ(i) + 1.5]),
  ...EGG_SPOTS.map((e) => [e.x - 1.3, e.x + 1.3, e.z - 1, e.z + 1.3]),
  ...LEADERBOARDS.map((b) => [b.x - BOARD.w / 2 - 0.4, b.x + BOARD.w / 2 + 0.4, b.z - 0.6, b.z + 0.8]),
  [STALL.x - 3, STALL.x + 3, STALL.z - 0.4, STALL.z + 2.4],
  [CHEST.x - 1.4, CHEST.x + 1.4, CHEST.z - 1, CHEST.z + 1],
  [PORTAL.x - 3.4, PORTAL.x + 3.4, PORTAL.z + 0.4, PORTAL.z + 2],
  // The barn, the house and the windmill.
  [30, 43, 34, 48],
  [-41, -31, 24, 36],
  [30, 37, 60, 67],
]

/** Keeps a position inside the world. */
export function clampToWorld(x, y, z) {
  const cz = Math.min(LOBBY.maxZ, Math.max(END_Z + 1, z))
  const cx = cz < START_Z ? Math.min(roadX(cz) + RUN_W, Math.max(roadX(cz) - RUN_W, x)) : Math.min(LOBBY.maxX, Math.max(LOBBY.minX, x))
  return { x: cx, y: Math.min(12, Math.max(0, y)), z: cz }
}
