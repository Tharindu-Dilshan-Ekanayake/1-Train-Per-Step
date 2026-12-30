/**
 * Player intents. The UI never changes game state itself: it calls one of these, the
 * authority (the Colyseus room, or the offline stand-in) validates it, and the result
 * comes back as an updated profile or an event.
 */

let transport = null

/** Installs the active connection: `{ send(type, payload) }`. */
export function setTransport(next) {
  transport = next
}

export function send(type, payload) {
  if (!transport) return
  transport.send(type, payload)
}

export const actions = {
  /** Got on treadmill `index`; hopped off it. */
  tread: (index) => send('tread', { index }),
  hop: () => send('hop'),
  /** Opens egg `index`, standing by it. */
  egg: (index) => send('egg', { index }),
  /** Puts pet `id` at your side or sends it home; or the best three at once. */
  pet: (id) => send('pet', { id }),
  petsBest: () => send('petsBest'),
  /** Buys item `id` at the stall; puts it in the slot; uses the one that's there. */
  buyItem: (id) => send('buyItem', { id }),
  pick: (id) => send('pick', { id }),
  use: () => send('use'),
  /** The chaser reached you; get up again for Wins, or don't. */
  caught: () => send('caught'),
  chance: () => send('chance'),
  giveUp: () => send('giveUp'),
  /** Buys `sku` (balance.js PRODUCTS) with Wins. */
  buy: (sku) => send('buy', { sku }),
  rebirth: () => send('rebirth'),
  claimDaily: () => send('claimDaily'),
  claimPlaytime: (index) => send('claimPlaytime', { index }),
  spin: () => send('spin'),
  /** Your Boxity friends' ids: those in the room boost each other. */
  friends: (ids) => send('friends', { ids }),
  /** A rewarded ad Bloxity says was watched; the server verifies the token. */
  adReward: (placement, rewardToken) => send('adReward', { placement, rewardToken }),
}
