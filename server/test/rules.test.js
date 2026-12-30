import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  AD_REWARDS,
  auraOf,
  auraParts,
  bulkOf,
  chancePrice,
  DAILY_REWARDS,
  DAY_MS,
  EGG_ODDS,
  EGGS,
  ITEMS,
  levelOf,
  PETS,
  PLAYTIME_REWARDS,
  priceOf,
  PRODUCTS,
  sizeOf,
  STEP_GAIN,
  strengthAtLevel,
  strengthForLevel,
  TREADMILLS,
  TUTORIAL,
  UPGRADES,
  WHEEL,
  WHEEL_MS,
} from '../../shared/balance.js'
import { EMOTES, emoteId } from '../../shared/emotes.js'
import { formatNumber } from '../../shared/format.js'
import {
  applyAdReward,
  applyRebirth,
  applyWin,
  buyItem,
  buyProduct,
  claimDaily,
  claimPlaytime,
  createProfile,
  createSession,
  dailyStatus,
  guideDone,
  normalizeProfile,
  openEgg,
  playtimeStatus,
  spendItem,
  stepGain,
  togglePet,
  usePad,
} from '../../shared/logic.js'
import { createMover, stepMover } from '../../shared/mover.js'
import { createRun, ITEM_IDS, ram, RUN_SPEED, stepRun, TOP_SPEED } from '../../shared/run.js'
import {
  CHEST,
  clampToWorld,
  EGG_SPOTS,
  eggAt,
  END_Z,
  FLOORS,
  groundAt,
  LOBBY,
  roadX,
  RUN_W,
  SOLIDS,
  SPAWN,
  STAGES,
  stageAt,
  STALL,
  TELEPORTS,
  treadmillAt,
  UPGRADE_COUNT,
  upgradeAt,
  upgradeSpot,
  WIN_PAD,
  winPadAt,
  winPads,
} from '../../shared/world.js'
import { NOW, play } from './player.js'

const guided = (p) => (p.tutorialStep = TUTORIAL.length)
const session = () => createSession(NOW)

// --- Levels and the body ------------------------------------------------------------

test('levels come from Strength and only ever go up with it', () => {
  assert.equal(levelOf(0), 1)
  assert.equal(levelOf(4.99), 1)
  assert.equal(levelOf(5), 2)
  for (let level = 1; level < 120; level++) {
    assert.equal(levelOf(strengthAtLevel(level)), level)
    assert.ok(strengthForLevel(level + 1) > strengthForLevel(level))
  }
  assert.ok(levelOf(1e300) <= 200)
})

test('the body bulks up and grows with every level, and stops at a mountain', () => {
  assert.equal(bulkOf(1), 0)
  assert.equal(sizeOf(1), 1)
  for (let level = 1; level < 150; level++) {
    assert.ok(bulkOf(level + 1) > bulkOf(level) && bulkOf(level + 1) <= 1, `bulk at ${level}`)
    assert.ok(sizeOf(level + 1) > sizeOf(level) && sizeOf(level + 1) < 1.46, `size at ${level}`)
  }
  assert.ok(bulkOf(10) > 0.33 && bulkOf(20) > 0.5, 'seen early on')
  assert.ok(bulkOf(60) - bulkOf(30) > 0.12 && bulkOf(100) - bulkOf(60) > 0.08 && bulkOf(150) - bulkOf(100) > 0.05, 'and still growing past level 100')
})

test('auras come from level 2, in three forms each', () => {
  assert.equal(auraOf(0), 0)
  assert.equal(auraOf(5), 1)
  assert.deepEqual([1, 2, 3, 4].map((a) => auraParts(a)), [
    { number: 1, form: 0 },
    { number: 1, form: 1 },
    { number: 1, form: 2 },
    { number: 2, form: 0 },
  ])
  let last = 0
  for (let s = 1; s < 1e9; s *= 1.1) {
    assert.ok(auraOf(s) >= last)
    last = auraOf(s)
  }
})

test('a step is worth more with pads, rebirths, pets, friends, time, x2 and a boost', () => {
  const p = createProfile('a', 'A')
  const s = session()
  assert.equal(stepGain(p, s, NOW), STEP_GAIN)
  p.pad = 2
  assert.equal(stepGain(p, s, NOW), STEP_GAIN * 5)
  p.rebirths = 3
  p.passes.strengthX2 = true
  p.boosts.strength = NOW + 1
  assert.equal(stepGain(p, s, NOW), STEP_GAIN * 5 * 4 * 4)
  p.pets = { capy: 1 }
  p.team = ['capy']
  s.friends = 9
  assert.ok(Math.abs(stepGain(p, s, NOW) - STEP_GAIN * 80 * (1 + PETS.capy.bonus) * 1.5) < 1e-9)
  assert.ok(stepGain(p, s, NOW - 1 + 11 * 60_000) > 0)
  assert.equal(formatNumber(1733), '1.73K')
})

test('only real emotes are passed on, and each says and lasts something', () => {
  assert.equal(new Set(EMOTES.map((e) => e.id)).size, EMOTES.length)
  assert.ok(EMOTES.length <= 9, 'one number key each')
  for (const e of EMOTES) assert.ok(e.name && e.line && e.seconds > 0 && emoteId(e.id) === e.id)
  assert.equal(emoteId('nope'), '')
})

// --- Money ----------------------------------------------------------------------------

test('every table climbs: stages, pads, treadmills, eggs, items', () => {
  const up = (list, of) => list.forEach((x, i) => i && assert.ok(of(x) > of(list[i - 1]), `${i}`))
  up(STAGES, (s) => s.need)
  up(STAGES, (s) => s.wins)
  up(UPGRADES, (u) => u.wins)
  up(UPGRADES, (u) => u.mult)
  up(TREADMILLS, (t) => t.mult)
  up(EGGS, (e) => e.wins)
  up(ITEMS, (i) => i.wins)
  assert.equal(UPGRADES.length, UPGRADE_COUNT)
  assert.equal(EGGS.length, EGG_SPOTS.length)
  assert.deepEqual(ITEMS.map((i) => i.id), ITEM_IDS)
  assert.equal(WHEEL.reduce((sum, w) => sum + w.weight, 0), 100)
  assert.equal(EGG_ODDS.reduce((a, b) => a + b), 100)
})

test('a WIN pad pays, doubles with a boost, and says what it opened', () => {
  const p = createProfile('a', 'A')
  assert.deepEqual(applyWin(p, 0, NOW), { stage: 0, wins: 3, total: 3, best: true, upgrade: 'Rookie' })
  p.boosts.wins = NOW + 1
  const second = applyWin(p, 1, NOW, { double: true })
  assert.equal(second.wins, STAGES[1].wins * 4)
  assert.equal(p.stats.bestStage, 2)
  assert.equal(applyWin(p, 0, NOW).best, false)
})

test('upgrade pads want Wins but cost none, and an old one can be worn again', () => {
  const p = createProfile('a', 'A')
  assert.deepEqual(usePad(p, 1), { ok: false, need: 3 })
  p.wins = 15
  assert.deepEqual(usePad(p, 2), { ok: true, index: 2, opened: true })
  assert.equal(p.wins, 15)
  assert.equal(usePad(p, 1).opened, false)
  p.wins = 0
  assert.ok(usePad(p, 2).ok, 'once open, always open')
  assert.equal(usePad(p, 99).ok, false)
})

test('rebirth: a thousand Wins each, back to skin and bone, pets and passes stay', () => {
  const p = createProfile('a', 'A')
  p.wins = 999
  assert.equal(applyRebirth(p).ok, false)
  Object.assign(p, { wins: 8500, strength: 1e4, pad: 4, padBest: 4, pets: { capy: 1 }, team: ['capy'], passes: { winsX2: true } })
  const r = applyRebirth(p)
  assert.deepEqual([r.count, r.rebirths, r.multiplier, r.treadmill], [8, 8, 9, 3])
  assert.deepEqual([p.wins, p.strength, p.pad, p.padBest], [0, 0, 0, 0])
  assert.deepEqual([p.team, p.passes], [['capy'], { winsX2: true }])
})

test('eggs: the first is free, the odds hold, the best three walk with you', () => {
  const p = createProfile('a', 'A')
  assert.equal(openEgg(p, 0, () => 0).pet, 'capy')
  assert.equal(openEgg(p, 0, () => 0).ok, false, 'the second is not')
  p.wins = 1e12
  assert.deepEqual([0.39, 0.41, 0.71, 0.95].map((r) => openEgg(p, 0, () => r).pet), EGGS[0].pets)
  assert.equal(p.team.length, 3)
  assert.equal(p.team[0], 'fox')
  togglePet(p, 'fox')
  assert.ok(!p.team.includes('fox'))
  assert.equal(togglePet(p, 'dragon').ok, false)
  assert.equal(openEgg(p, 42).ok, false)
})

test('items: bought for Wins, one goes with every use, the next takes the slot', () => {
  const p = createProfile('a', 'A')
  assert.deepEqual(buyItem(p, 'shaker'), { ok: false, need: 2 })
  p.wins = 20
  buyItem(p, 'shaker')
  buyItem(p, 'chili')
  assert.equal(p.item, 'chili')
  assert.equal(p.wins, 6)
  assert.equal(spendItem(p), 'chili')
  assert.equal(p.item, 'shaker')
  assert.equal(spendItem(p), 'shaker')
  assert.equal(spendItem(p), null)
})

test('everything is sold for Wins, once if it lasts, and never on credit', () => {
  for (const sku of Object.keys(PRODUCTS)) {
    const p = createProfile('a', 'A')
    const price = priceOf(sku, 0)
    assert.ok(price > 0 && Number.isInteger(price), sku)
    p.wins = price - 1
    assert.deepEqual(buyProduct(p, sku), { ok: false, need: 1 })
    p.wins = price
    assert.ok(buyProduct(p, sku).ok)
    assert.equal(p.wins, 0)
    if (PRODUCTS[sku].grant) {
      p.wins = 1e12
      assert.equal(buyProduct(p, sku).ok, false, 'twice')
    } else assert.ok(p.strength >= 1000)
  }
  let last = 0
  for (let s = 1; s < 1e15; s *= 10) {
    const price = priceOf('strength_1', s)
    assert.ok(price >= last && Number.isFinite(price))
    last = price
  }
  assert.equal(buyProduct(createProfile('a', 'A'), 'toString').ok, false)
})

test('the daily chest: once a day, a missed day starts again, seven wrap round', () => {
  const p = createProfile('a', 'A')
  const s = session()
  for (let d = 0; d < 7; d++) {
    assert.equal(claimDaily(p, s, NOW + d * DAY_MS).day, d)
    assert.equal(claimDaily(p, s, NOW + d * DAY_MS).ok, false)
  }
  assert.equal(dailyStatus(p, NOW + 7 * DAY_MS).day, 0)
  assert.equal(dailyStatus(p, NOW + 9 * DAY_MS).streak, 0)
  assert.equal(DAILY_REWARDS.length, 7)
})

test('gifts open with time, once a visit; the wheel comes round; ads cool down', () => {
  const p = createProfile('a', 'A')
  const s = session()
  assert.equal(claimPlaytime(p, s, 0, NOW).ok, false)
  const later = NOW + 61 * 60_000
  assert.ok(playtimeStatus(s, later).every((g) => g.state === 'ready'))
  PLAYTIME_REWARDS.forEach((_, i) => assert.ok(claimPlaytime(p, s, i, later).label))
  assert.equal(claimPlaytime(p, s, 0, later).ok, false)

  const g = play(guided)
  g.send('spin')
  assert.equal(g.of('spin').length, 0)
  g.wait(WHEEL_MS / 1000 + 1)
  g.send('spin')
  g.send('spin')
  assert.equal(g.of('spin').length, 1)

  const [ad] = Object.keys(AD_REWARDS)
  assert.ok(applyAdReward(p, s, ad, later).ok)
  assert.equal(applyAdReward(p, s, ad, later + 1).ok, false)
  assert.equal(applyAdReward(p, s, 'constructor', later).ok, false)
})

test('a save survives a round trip; damaged ones and older games start fresh or clean', () => {
  const g = play()
  g.train(0, 6)
  g.race(0)
  const copy = normalizeProfile(JSON.parse(JSON.stringify(g.profile)), 'a', 'A')
  assert.deepEqual(copy, g.profile)
  assert.equal(normalizeProfile({ v: 2, wins: 1e9, level: 90 }, 'a', 'A').wins, 0)
  assert.deepEqual(normalizeProfile(null, 'a', 'A'), createProfile('a', 'A'))
  const bad = normalizeProfile(
    { v: 3, wins: 'x', strength: NaN, pad: 50, padBest: 3, pets: { capy: 2, nope: 4, fox: -1 }, team: ['capy', 'capy', 'capy', 'fox'], items: { shaker: 1e9 }, item: 'gum', passes: { winsX2: 1 }, stats: { bestStage: 1e9 } },
    'a',
    'A',
  )
  assert.deepEqual([bad.wins, bad.strength, bad.pad], [0, 0, 3])
  assert.deepEqual([bad.pets, bad.team], [{ capy: 2 }, ['capy', 'capy']])
  assert.deepEqual([bad.items, bad.item, bad.passes], [{ shaker: 99 }, 'shaker', {}])
  assert.equal(bad.stats.bestStage, STAGES.length)
})

// --- The world --------------------------------------------------------------------------

test('stages follow on from one another and the pads lie beside the road', () => {
  assert.equal(stageAt(1), -1)
  STAGES.forEach((s, i) => {
    assert.equal(stageAt(s.z0 - 0.01), i)
    assert.equal(stageAt(s.z1 + 0.01), i)
    if (i) assert.equal(s.z0, STAGES[i - 1].z1)
    if (i) assert.ok(s.z0 - s.z1 > STAGES[i - 1].z0 - STAGES[i - 1].z1, 'each longer than the last')
    const [orange, purple] = winPads(i)
    assert.deepEqual(winPadAt(orange.x, orange.z), { stage: i, double: false })
    assert.deepEqual(winPadAt(purple.x, purple.z), { stage: i, double: true })
    assert.equal(winPadAt(roadX(orange.z), orange.z), null)
    for (const pad of [orange, purple]) assert.ok(Math.abs(pad.x - roadX(pad.z)) + WIN_PAD.size / 2 < RUN_W)
  })
  assert.equal(stageAt(END_Z - 50), STAGES.length - 1)
  assert.deepEqual(clampToWorld(999, -5, 999), { x: LOBBY.maxX, y: 0, z: LOBBY.maxZ })
})

test('nothing in the lobby stands in the way of something else', () => {
  const free = (x, z) => SOLIDS.every((s) => x < s[0] || x > s[1] || z < s[2] || z > s[3])
  assert.ok(free(SPAWN.x, SPAWN.z))
  for (const t of TELEPORTS) assert.ok(free(t.x, t.z), t.id)
  for (let i = 0; i < UPGRADE_COUNT; i++) {
    const at = upgradeSpot(i)
    assert.ok(free(at.x, at.z))
    assert.equal(upgradeAt(at.x, at.z), i)
  }
  for (const f of FLOORS) assert.ok(f[0] < f[1] && f[2] < f[3] && f[4] > 0)
})

/** Walks from where `m` stands towards (x, z); true if it gets within `near`. */
function walk(m, x, z, near, seconds = 20) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    const dx = x - m.x
    const dz = z - m.z
    const l = Math.hypot(dx, dz)
    if (l < near) return true
    stepMover(m, dx / l, dz / l, false, 1 / 60, 12)
  }
  return false
}

test('you can walk to everything, up the steps and all', () => {
  for (const [i, e] of EGG_SPOTS.entries()) {
    const m = createMover(e.x, 0, 70)
    assert.ok(walk(m, e.x, e.z - 2.4, 0.8), `egg ${i}: ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`)
    assert.equal(eggAt(m.x, m.z), i)
    for (let t = 0; t < 30; t++) stepMover(m, 0, 0, false, 1 / 60, 12)
    assert.ok(Math.abs(m.y - groundAt(m.x, m.z)) < 0.05)
    assert.ok(Math.abs(m.y - e.y) < 0.05, 'on its step')
  }
  for (let i = 0; i < TREADMILLS.length; i++) {
    const m = createMover(-9, 0, 16 + i * 6.6)
    assert.ok(walk(m, -17.4, 16 + i * 6.6, 0.3))
    assert.equal(treadmillAt(m.x, m.z), i)
  }
  for (const at of [STALL, CHEST]) {
    const m = createMover(0, 0, 70)
    assert.ok(walk(m, at.x, at.z - 1.6, at.r - 0.5))
  }
})

// --- A game played -----------------------------------------------------------------------

test('standing still pays nothing; every step does', () => {
  const g = play()
  g.wait(5)
  assert.equal(g.of('step').length, 0)
  g.train(0, 4.05)
  assert.equal(g.of('step').length, 10)
  assert.equal(g.profile.strength, 5)
  g.wait(1)
  const before = g.of('step').length
  g.train(1, 3)
  assert.ok(g.of('step').length <= before + 1, 'one that is still shut: no more than the step onto it')
})

test('the guide: train, start, run, a free egg, an upgrade', () => {
  const g = play()
  const at = () => TUTORIAL[g.profile.tutorialStep]?.id
  g.train(0, 5)
  assert.equal(at(), 'start')
  assert.ok(g.race(0), 'the first stage can be done with what the guide gives')
  assert.equal(at(), 'egg')
  g.go(EGG_SPOTS[0].x, EGG_SPOTS[0].z - 2)
  g.send('egg', { index: 0 })
  assert.equal(at(), 'upgrade')
  const pad = upgradeSpot(1)
  g.go(pad.x, pad.z)
  g.wait(0.2)
  assert.ok(guideDone(g.profile))
  assert.equal(g.profile.pad, 1)
})

test('a load too heavy gets you caught; strong enough, you always make it', () => {
  STAGES.forEach((s, i) => {
    const strong = play((p) => {
      guided(p)
      p.strength = s.need
    })
    assert.equal(strong.race(i)?.stage, i, `stage ${i + 1} with what it asks for`)
    const weak = play((p) => {
      guided(p)
      p.strength = s.need * 0.12
    })
    // The first two are short, and your steps on the way there are half of what they ask.
    if (i > 1) assert.equal(weak.race(i), null, `stage ${i + 1} with an eighth of it`)
  })
})

test('caught: a second chance once a run, for Wins, or home', () => {
  const g = play((p) => {
    guided(p)
    p.wins = 1e6
  })
  g.go(0, -3)
  g.wait(6)
  const [first] = g.of('caught')
  assert.deepEqual([first.stage, first.chance], [0, true])
  g.send('chance')
  assert.equal(g.profile.wins, 1e6 - chancePrice(0))
  assert.equal(g.of('chance').length, 1)
  g.wait(8)
  assert.equal(g.of('caught')[1].chance, false)
  assert.equal(g.of('home').length, 1)
  g.go(SPAWN.x, SPAWN.z)
  g.wait(0.2)
  g.go(0, -3)
  g.wait(5)
  g.wait(9)
  assert.equal(g.of('home').length, 2, 'time runs out')
  assert.equal(g.of('win').length, 0)
})

test('the chaser comes after you off the road too, and right up to you', () => {
  for (const side of [-1, 1]) {
    const run = createRun()
    const at = { x: roadX(-60) + side * 17, z: -60 }
    for (let t = 0; t < 12 && !run.caught; t += 0.1) stepRun(run, at, 1e9, false, 0.1)
    assert.ok(run.caught)
    const { x, z, hx, hz } = run.chaser
    assert.ok(Math.hypot(x - at.x, z - at.z) < 1.2, `off by ${x - at.x}, ${z - at.z}`)
    assert.ok(Math.abs(Math.hypot(hx, hz) - 1) < 1e-6)
    // The last bit, then it stops.
    let hits = 0
    for (let t = 0; t < 2; t += 0.02) if (ram(run, at, 0.02)) hits += 1
    assert.equal(hits, 1)
  }
})

test('every item helps', () => {
  for (const { id } of ITEMS) {
    // Strength enough for most of the way: how far before it's over?
    const far = (item) => {
      const g = play((p) => {
        guided(p)
        p.strength = 40
        if (item) {
          p.items = { [item]: 1 }
          p.item = item
        }
      })
      let best = 0
      g.race(24, {
        on: (run, pos) => {
          best = Math.min(best, pos.z)
          if (item && run && !run.caught && run.stage >= 2 && run.stamina < 60) g.send('use')
        },
      })
      return -best
    }
    const plain = far('')
    assert.ok(far(id) > plain + 3, `${id}: ${far(id).toFixed(0)} m against ${plain.toFixed(0)} m`)
  }
})

test('nobody runs faster than the server allows', () => {
  const run = createRun()
  run.skate = 9
  run.chili = 7
  run.shot = -900
  for (let t = 0; t < 7; t += 0.1) {
    stepRun(run, { x: 0, z: -10 - t * 17 }, 1e9, true, 0.1)
    assert.ok(run.speed <= TOP_SPEED)
  }
  const g = play(guided)
  assert.equal(g.session.topSpeed, RUN_SPEED)
})

test('going further than your legs could is being caught, not winning', () => {
  const g = play(guided)
  g.go(0, -3)
  g.wait(0.5)
  const pad = winPads(0)[0]
  for (let z = -3; z > pad.z; z -= 6) {
    g.go(roadX(z), z)
    g.wait(0.1)
  }
  g.go(pad.x, pad.z)
  g.wait(0.2)
  assert.equal(g.of('win').length, 0)
  assert.equal(g.of('caught').length, 1)
})

test('the purple pad pays double, for those with x2 Wins', () => {
  const g = play((p) => {
    guided(p)
    p.strength = 100
  })
  assert.equal(g.race(0, { double: true }), null)
  assert.equal(g.of('refused')[0].reason, 'double')
  g.profile.passes.winsX2 = true
  assert.equal(g.race(0, { double: true }).wins, 6)
})

test('things are bought where they stand, and unknown messages are ignored', () => {
  const g = play((p) => {
    guided(p)
    p.wins = 1e6
  })
  g.send('egg', { index: 0 })
  g.send('buyItem', { id: 'shaker' })
  g.send('claimDaily')
  assert.deepEqual([g.profile.eggs, g.profile.items, g.profile.daily.streak], [0, {}, 0])
  g.go(STALL.x, STALL.z - 2)
  g.send('buyItem', { id: 'shaker' })
  assert.equal(g.profile.items.shaker, 1)
  g.go(CHEST.x, CHEST.z - 2)
  g.send('claimDaily')
  assert.equal(g.profile.daily.streak, 1)
  const before = JSON.stringify(g.profile)
  for (const type of ['nope', 'toString', '__proto__', 'grantAdReward', 'setFriends']) g.send(type, {})
  for (const type of ['tread', 'egg', 'pet', 'buyItem', 'pick', 'use', 'caught', 'chance', 'giveUp', 'buy', 'claimPlaytime', 'spin']) {
    g.send(type, null)
    g.send(type, { index: {}, id: [], sku: '__proto__' })
  }
  assert.equal(JSON.stringify(g.profile), before)
})
