import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

import { priceOf, STEP_GAIN, WHEEL_MS } from '../../shared/balance.js'
import { earned, knob, KNOBS, knobValues, setKnobs } from '../../shared/knobs.js'
import { applyWin, buyProduct, claimDaily, createProfile, createSession, spinWheel } from '../../shared/logic.js'
import { createRun, stepRun } from '../../shared/run.js'
import { STAGES } from '../../shared/world.js'
import { knobNews, liveEvents, onKnobsChange, startEvents } from '../src/events.js'
import { NOW, play } from './player.js'

const ENV = { BLOXITY_API_URL: 'https://api.stage.example/', BLOXITY_GAME_ID: 'legs', BLOXITY_GAME_SLUG: 'leg slug', BLOXITY_REPORT_TOKEN: 'secret' }

const KINDS = ['multiplier', 'number', 'color', 'choice', 'toggle']
const GROUPS = ['reward', 'look', 'rules', 'spawn', 'content']
const ROLES = ['skyColor', 'fogColor', 'fogDensity', 'lightTint', 'lightIntensity', 'weather', 'timeOfDay', 'moveSpeed', 'jumpPower', 'gravity', 'coins', 'xp', 'bonusSpawn']
const TAGS = 'generous harder easier chaotic cozy spooky festive competitive any weekend winter christmas new_year lunar_new_year valentines spring easter ramadan eid summer back_to_school autumn halloween thanksgiving diwali'.split(' ')

afterEach(() => setKnobs({}))

/** Boxity, answering in turn from `answers`; and a clock that only runs when told to. */
function boxity(answers) {
  const calls = []
  const waits = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method ?? 'GET', auth: init.headers.Authorization, body: init.body && JSON.parse(init.body) })
    const answer = answers.shift()
    if (!answer) throw new Error('ECONNREFUSED')
    return { status: answer.status ?? 200, json: async () => answer.body }
  }
  const wait = (fn, ms) => {
    waits.push({ fn, ms })
    return () => waits.splice(0)
  }
  const settle = () => new Promise((r) => setImmediate(r))
  return { calls, waits, fetchImpl, wait, settle, next: async () => (waits.shift().fn(), settle()) }
}

test('every knob is one Boxity takes', () => {
  assert.equal(new Set(KNOBS.map((k) => k.key)).size, KNOBS.length)
  for (const k of KNOBS) {
    assert.ok(KINDS.includes(k.kind) && GROUPS.includes(k.group) && k.label && k.describe, k.key)
    assert.ok(!k.role || ROLES.includes(k.role), k.key)
    assert.ok(k.tags.length && k.tags.every((t) => TAGS.includes(t)), k.key)
    if (k.kind === 'color') assert.match(k.default, /^#[0-9a-f]{6}$/)
    else assert.ok(k.min <= k.default && k.default <= k.max, k.key)
    if (k.kind === 'multiplier') assert.ok(k.min >= 0 && k.max <= 10 && k.default === 1)
  }
})

test('declares the whole list, then follows the live values', async () => {
  const b = boxity([
    { status: 503 },
    { body: { active: ['winsMultiplier'], rejected: [{ key: 'x', reason: 'why' }] } },
    { body: { version: 'a', knobs: { winsMultiplier: 2, skyColor: '#FF8A3D' }, events: [{ id: 'e', name: 'Double' }], pollSeconds: 5 } },
    { body: { version: 'a', knobs: { winsMultiplier: 3 }, events: [] } },
    { body: { version: 'b', knobs: {}, events: [], pollSeconds: 120 } },
  ])
  let told = 0
  const off = onKnobsChange(() => (told += 1))
  const stop = startEvents({ env: ENV, ...b })
  await b.settle()
  assert.equal(b.waits[0].ms, 30_000, 'again in half a minute')
  await b.next()
  await b.settle()
  const [first, second, third] = b.calls
  assert.equal(first.url, 'https://api.stage.example/v1/game-events/hosted/legs/declare')
  assert.deepEqual(second.body, { gameSlug: 'leg slug', knobs: KNOBS })
  assert.equal(third.url, 'https://api.stage.example/v1/game-events/hosted/legs/active?gameSlug=leg%20slug')
  assert.ok(b.calls.every((c) => c.auth === 'Bearer secret'))
  assert.equal(told, 1)
  assert.equal(knob('winsMultiplier'), 2)
  assert.equal(knobNews().knobs.skyColor, '#ff8a3d')
  assert.equal(knob('xpMultiplier'), 1, 'left out: as always')
  assert.equal(liveEvents()[0].name, 'Double')
  assert.equal(b.waits[0].ms, 15_000, 'never more often')
  await b.next()
  assert.equal(told, 1, 'same version, nothing new')
  assert.equal(b.waits[0].ms, 60_000)
  await b.next()
  assert.equal(told, 2)
  assert.equal(knob('winsMultiplier'), 1, 'over')
  assert.equal(b.waits[0].ms, 120_000)
  await b.next()
  assert.equal(b.waits.length, 1, 'unreachable: asks again later')
  stop()
  assert.equal(b.waits.length, 0)
  off()
})

test('no hosting, no calls; a refused token is not tried again', async () => {
  for (const gone of ['BLOXITY_API_URL', 'BLOXITY_GAME_ID', 'BLOXITY_REPORT_TOKEN']) {
    const b = boxity([])
    startEvents({ env: { ...ENV, [gone]: '' }, ...b })
    await b.settle()
    assert.equal(b.calls.length, 0)
  }
  for (const status of [401, 403]) {
    const b = boxity([{ status }])
    startEvents({ env: ENV, ...b })
    await b.settle()
    assert.deepEqual([b.calls.length, b.waits.length], [1, 0])
  }
})

test('nonsense falls back to normal, and nothing leaves its range', () => {
  setKnobs({ winsMultiplier: 99, xpMultiplier: 'lots', gripBoost: -1, skyColor: 'red', fogColor: '#12345', fogDensity: NaN, __proto__: null, other: 5 })
  const v = knobValues()
  assert.equal(v.winsMultiplier, 3)
  assert.equal(v.xpMultiplier, 1)
  assert.equal(v.gripBoost, 1)
  assert.equal(v.skyColor, '#0aa6ee')
  assert.equal(v.fogColor, '#93e6f2')
  assert.equal(v.fogDensity, 0)
  assert.equal(v.other, undefined)
  setKnobs(null)
  assert.equal(knob('winsMultiplier'), 1)
})

test('rewards earned in play multiply; things bought do not', () => {
  const p = createProfile('a', 'A')
  const s = createSession(NOW)
  setKnobs({ winsMultiplier: 1.5, xpMultiplier: 3 })
  assert.equal(earned('wins', 3), 5)
  assert.equal(earned('wins', 0), 0)
  assert.equal(applyWin(p, 1, NOW).wins, Math.round(STAGES[1].wins * 1.5))
  const g = play()
  g.train(0, 1)
  assert.equal(g.of('step')[0].gain, STEP_GAIN * 3)
  setKnobs({ winsMultiplier: 3 })
  const tripled = claimDaily(p, s, NOW).wins
  setKnobs({})
  const q = createProfile('b', 'B')
  q.stats.bestStage = p.stats.bestStage
  assert.equal(tripled, 3 * claimDaily(q, s, NOW).wins)
  setKnobs({ winsMultiplier: 3, xpMultiplier: 3 })
  q.strength = 0
  q.wins = priceOf('strength_1', 0)
  assert.ok(buyProduct(q, 'strength_1').ok)
  assert.equal(q.strength, 1000)
  assert.equal(q.wins, 0)
})

test('endless energy: the boost lasts longer', () => {
  const lasts = () => {
    const run = createRun()
    // Nobody behind: only the stamina counts.
    run.chaser.wait = 99
    let t = 0
    for (let z = -1; !run.tired; t += 0.1) stepRun(run, { x: 0, z: (z -= 0.6) }, 3, true, 0.1, true)
    return t
  }
  const plain = lasts()
  setKnobs({ gripBoost: 1.5 })
  assert.ok(Math.abs(lasts() / plain - 1.5) < 0.1)
})

test('wheel rush: up to three times as often', () => {
  const gap = () => {
    const p = createProfile('a', 'A')
    p.wheelAt = NOW
    assert.ok(spinWheel(p, createSession(NOW), NOW, () => 0).ok)
    return p.wheelAt - NOW
  }
  assert.equal(gap(), WHEEL_MS)
  setKnobs({ bubbleRush: 3 })
  assert.equal(gap(), WHEEL_MS / 3)
})
