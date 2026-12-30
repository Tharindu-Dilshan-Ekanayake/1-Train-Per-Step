/** Scrapes in the road behind your own load: one every so many metres, the oldest go first. */
export const SCRAPES = 14
export const SCRAPE_GAP = 3.4

/** A ring of them: where, which way, and how many metres ago the last one was. */
export const scrapes = { x: new Float32Array(SCRAPES), z: new Float32Array(SCRAPES).fill(1), yaw: new Float32Array(SCRAPES), next: 0, since: 0 }

/** Wipes them off the road: a new run. */
export function clearScrapes() {
  scrapes.z.fill(1)
  scrapes.since = 0
}
