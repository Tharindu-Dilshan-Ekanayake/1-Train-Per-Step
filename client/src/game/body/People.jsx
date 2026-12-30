import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'

import { PETS } from '@shared/balance'
import { RUN_SPEED } from '@shared/run'
import { groundAt, roadX } from '@shared/world'

import { getQuality, useQuality } from '../../store/quality'
import { disposeBlocks } from '../blocks'
import { runtime } from '../runtime'
import { createKit } from './kit'
import { CHASERS, LOADS, NOSES, PET_MODELS, PROPS, SCRAPE } from './models'
import { drawPerson, people, pointOn } from './persons'
import { createRings, ringCorners, RINGED, ringMaterial } from './rings'
import { SCRAPE_GAP, SCRAPES, scrapes } from './scrapes'

const SHADOWS = 64
/** Length of the rope, and into how many pieces it's cut to hang. */
const ROPE = 3.4
const PIECES = 6
const STRANDS = [new Color('#c98f3f'), new Color('#e2b260')]

const CHASER_SIZE = 1.25
/** Half its width and a bit: a load it catches up with goes to the side. */
const CHASER_HALF = 2.3

const _v = new Vector3()
/** Where the chaser stands. */
const _car = new Vector3()
const _m = new Matrix4()

const nearest = []
const byDistance = (a, b) => a.distance - b.distance

/** Soft round shadows on the ground, all in one draw call. */
function createShadows() {
  const geometry = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { float d = dot(vAt, vAt); if (d > 1.0) discard; gl_FragColor = vec4(0.05, 0.07, 0.12, 0.42 * (1.0 - d)); }',
  })
  const mesh = new InstancedMesh(geometry, material, SHADOWS)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  mesh.count = 0
  return mesh
}

/** Trails a pet after `person`, `slot` 0-2 at their side, and draws it. */
function drawPet(kit, person, id, slot, dt, time) {
  // The third walks behind you, or behind the first when there's a load there.
  const side = slot === 0 ? 1 : slot === 1 ? -1 : person.load ? 1 : 0
  // Clear of the arms, however thick those are.
  pointOn(person, side * (1.25 + 0.7 * person.bulk), 0, slot < 2 ? -0.7 : person.load ? -3.1 : -1.9, _v)
  const at = person.petsAt[slot]
  const dx = _v.x - at.x
  const dz = _v.z - at.z
  const gap = Math.hypot(dx, dz)
  if (gap > 14) {
    at.x = _v.x
    at.z = _v.z
    at.yaw = person.yaw
  } else {
    const k = 1 - Math.exp(-7 * dt)
    at.x += dx * k
    at.z += dz * k
    if (gap > 0.35) at.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - at.yaw), Math.cos(Math.atan2(dx, dz) - at.yaw)) * Math.min(1, 10 * dt)
  }
  const going = Math.min(1, gap * 1.4)
  const hop = Math.abs(Math.sin(time * 11 + slot)) * going
  const size = PETS[id].rarity === 'legendary' ? 1.5 : 1.15
  kit.put(PET_MODELS[id], at.x, groundAt(at.x, at.z) + hop * 0.34, at.z, at.yaw, size, going * Math.sin(time * 11 + slot) * 0.12, 0, 1 + Math.sin(time * 3 + slot) * 0.02)
  return at
}

/** The load on its rope, or fired off up the road. */
function drawLoad(kit, person, dt, time) {
  const { loadAt: at, joints, bulk } = person
  const run = person.local ? runtime.run : null
  const model = LOADS[Math.min(LOADS.length, person.load) - 1]
  if (person.pulled !== person.load && !person.pulled) {
    pointOn(person, 0, 0, -2.4, at)
    person.loadYaw = person.yaw
  }
  person.pulled = person.load
  const size = 1.05 + 0.25 * bulk
  if (run && run.shot !== null) {
    // Off on its own, bouncing up the road, until you get to it.
    at.z = Math.max(run.shot, at.z - 60 * dt)
    at.x = roadX(at.z)
    at.y = Math.abs(Math.sin(time * 6)) * (at.z > run.shot + 1 ? 2.2 : 0)
    kit.put(model, at.x, at.y, at.z, person.loadYaw + time * 6, size)
    return
  }
  // From the back of the belt.
  pointOn(person, 0, joints ? joints.waist : 1.1, -(0.12 + 0.24 * bulk), _v)
  const dx = _v.x - at.x
  const dz = _v.z - at.z
  const gap = Math.hypot(dx, dz)
  if (gap > 20) {
    at.x = _v.x
    at.z = _v.z
  } else if (gap > ROPE) {
    at.x += dx * (1 - ROPE / gap)
    at.z += dz * (1 - ROPE / gap)
    const to = Math.atan2(dx, dz)
    person.loadYaw += Math.atan2(Math.sin(to - person.loadYaw), Math.cos(to - person.loadYaw)) * Math.min(1, 8 * dt)
  }
  if (run) {
    const { chaser: c } = run
    const along = (at.x - c.x) * c.hx + (at.z - c.z) * c.hz
    const across = (at.x - c.x) * c.hz - (at.z - c.z) * c.hx
    if (along < 0.8 && along > -6 && Math.abs(across) < CHASER_HALF) {
      const push = ((across < 0 ? -CHASER_HALF : CHASER_HALF) - across) * Math.min(1, 10 * dt)
      at.x += c.hz * push
      at.z -= c.hx * push
    }
  }
  const rattle = person.speed > 2 ? Math.abs(Math.sin(time * 17)) * 0.09 : 0
  const light = run && run.load < 1
  at.y = groundAt(at.x, at.z) + rattle + (light ? 0.5 + Math.sin(time * 3) * 0.15 : 0)
  kit.put(model, at.x, at.y, at.z, person.loadYaw, size, 0, Math.sin(time * 13) * rattle * 0.5)
  if (light) kit.put(PROPS.balloons, at.x, at.y + 1, at.z, 0, 1.2, 0, Math.sin(time * 2) * 0.08)

  // The rope hangs between the two; tight when you're pulling.
  const l = Math.max(0.01, Math.hypot(_v.x - at.x, _v.z - at.z))
  const ex = at.x + ((_v.x - at.x) / l) * 0.55 * size
  const ez = at.z + ((_v.z - at.z) / l) * 0.55 * size
  const ey = at.y + 0.6 * size
  const sag = 0.12 + Math.max(0, ROPE - gap) * 0.35
  let px = _v.x
  let py = _v.y
  let pz = _v.z
  for (let i = 1; i <= PIECES; i += 1) {
    const t = i / PIECES
    const x = _v.x + (ex - _v.x) * t
    const y = Math.max(0.08, _v.y + (ey - _v.y) * t - sag * 4 * t * (1 - t))
    const z = _v.z + (ez - _v.z) * t
    kit.bar(px, py, pz, x, y, z, 0.11, STRANDS[i % 2])
    px = x
    py = y
    pz = z
  }
  if (person.local && person.speed > 2 && !light) {
    scrapes.since += person.speed * dt
    if (scrapes.since > SCRAPE_GAP) {
      scrapes.since = 0
      const i = scrapes.next
      scrapes.x[i] = at.x
      scrapes.z[i] = at.z
      scrapes.yaw[i] = person.loadYaw
      scrapes.next = (i + 1) % SCRAPES
    }
  }
}

/** Whoever is after you, and what you've left in its way. */
function drawChase(kit, time) {
  const { run } = runtime
  for (let i = 0; i < SCRAPES; i += 1) if (scrapes.z[i] < 0) kit.put(SCRAPE, scrapes.x[i], 0.045, scrapes.z[i], scrapes.yaw[i])
  if (!run) return
  const { chaser: c } = run
  if (run.trap) kit.put(PROPS[run.trap.kind], run.trap.x, 0, run.trap.z, 0, 1.3)
  if (runtime.player.person.speed > 0 && run.skate > 0) {
    const p = runtime.player.person
    kit.put(PROPS.skateboard, p.at.x, p.at.y, p.at.z, p.yaw, 1.3)
  }
  // The run knows where its bumper is; the model stands on its middle.
  const back = NOSES[run.stage] * CHASER_SIZE
  const x = c.x - c.hx * back
  const z = c.z - c.hz * back
  const yaw = Math.atan2(c.hx, c.hz)
  _car.set(x, 0, z)
  const dance = c.dance > 0 && Math.floor(c.dance) % 2 === 1
  const idle = c.wait > 0 || c.stop > 0 || dance || run.hit > 0
  // Hitting you throws its tail up.
  const jolt = run.hit > 0 ? Math.exp(-5 * run.hit) * Math.sin(run.hit * 16) * 0.2 : 0
  const shake = idle ? 0.02 : 0.05
  const y = Math.abs(Math.sin(time * 15)) * shake + (dance ? Math.abs(Math.sin(time * 9)) * 0.6 : 0)
  // On its toes when it's nearly got you.
  const roll = dance ? Math.sin(time * 9) * 0.22 : Math.sin(time * 11) * 0.015
  kit.put(CHASERS[run.stage], x, y + Math.max(0, jolt) * 2, z, dance ? yaw + Math.sin(time * 4.5) * 0.5 : yaw, CHASER_SIZE, jolt + (idle ? 0 : -0.02 - run.danger * 0.05), roll)
  if (c.mult < 1) kit.put(PROPS.anvil, x, y + 2.8, z, yaw + 0.4, 1.1)
  if (c.dance > 0) kit.put(PROPS.boombox, c.x - c.hz * 2.6, 0, c.z + c.hx * 2.6, yaw, 1.2)
}

/** Colours of an aura, by its number: the streaks, and the arcs round them. */
const AURAS = [
  ['#7fe9ff', '#ffffff'],
  ['#8dff6a', '#e8ff9a'],
  ['#ff5fe0', '#c86bff'],
  ['#ffd84a', '#fff6c0'],
  ['#ff8a2e', '#ffe14a'],
  ['#38c8ff', '#3f6bff'],
  ['#ff3b4a', '#ff9a5a'],
  ['#b15cff', '#ff8ae8'],
  ['#ffe53b', '#ff9a1c'],
  ['#4effc0', '#38e0ff'],
  ['#ffffff', '#ffd84a'],
  ['#ff4f9a', '#5fd0ff'],
].map((pair) => pair.map((c) => new Color(c).convertLinearToSRGB()))
const auraColors = (aura) => AURAS[Math.floor((aura - 1) / 3) % AURAS.length]
const auraForm = (aura) => (aura - 1) % 3

const AURA_QUADS = 120

/**
 * Auras: streaks of light rising off the body, and in their later forms arcs sweeping round
 * it. Thin quads in one draw call; the shader moves them, the CPU only says where people are.
 */
function createAuras() {
  const geometry = new BufferGeometry()
  const n = AURA_QUADS * 4
  const corner = new Float32Array(n * 3)
  const seed = new Float32Array(n * 4)
  const index = new Uint16Array(AURA_QUADS * 6)
  for (let i = 0; i < AURA_QUADS; i += 1) {
    const r = [0, 0.37, 0.71, 0.13].map((o, k) => (i * [0.618, 0.317, 0.733, 0.151][k] + o) % 1)
    for (let k = 0; k < 4; k += 1) {
      corner.set([k === 0 || k === 3 ? -1 : 1, k < 2 ? 0 : 1, 0], (i * 4 + k) * 3)
      seed.set(r, (i * 4 + k) * 4)
    }
    index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6)
  }
  geometry.setAttribute('position', new BufferAttribute(corner, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 4))
  // Feet, and size (below 0: an arc).
  geometry.setAttribute('aOwner', new BufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage))
  geometry.setAttribute('aTint', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage))
  geometry.setIndex(new BufferAttribute(index, 1))
  return geometry
}
const auraMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      attribute vec4 aOwner;
      attribute vec3 aTint;
      uniform float uTime;
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vArc;
      varying float vFade;
      void main() {
        float size = abs(aOwner.w);
        vArc = aOwner.w < 0.0 ? 1.0 : 0.0;
        vAt = position.xy;
        vTint = aTint;
        vec3 at = aOwner.xyz;
        if (vArc > 0.5) {
          // A blade of light, sweeping round at the waist.
          float a = aSeed.x * 6.283 + uTime * (2.0 + aSeed.y * 1.6) * (aSeed.z > 0.5 ? 1.0 : -1.0) + position.x * 0.9;
          float r = (1.25 + aSeed.y * 0.5) * size;
          at += vec3(cos(a) * r, (0.7 + aSeed.w * 1.1 + position.y * 0.34 + sin(a + aSeed.x * 9.0) * 0.22) * size, sin(a) * r);
          vFade = 0.55 + 0.45 * sin(uTime * 3.0 + aSeed.x * 20.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        } else {
          float t = fract(uTime * (0.55 + aSeed.y * 0.5) + aSeed.z);
          float a = aSeed.x * 6.283;
          float r = (0.3 + 0.35 * aSeed.w) * size;
          at += vec3(cos(a) * r, (t * 2.1 - 0.1) * size, sin(a) * r);
          vec4 eye = viewMatrix * vec4(at, 1.0);
          eye.xy += vec2(position.x * (0.07 + 0.06 * aSeed.w), position.y * (0.7 + aSeed.y * 0.7)) * size;
          vFade = sin(t * 3.14159);
          gl_Position = projectionMatrix * eye;
        }
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vArc;
      varying float vFade;
      void main() {
        float across = 1.0 - abs(vAt.x);
        float a = vArc > 0.5 ? across * smoothstep(0.0, 0.5, across) * (1.0 - abs(vAt.y * 2.0 - 1.0)) : across * vAt.y * (1.0 - vAt.y) * 4.0;
        gl_FragColor = vec4(mix(vTint, vec3(1.0), a * 0.5), a * vFade * 0.85);
      }
    `,
  })

/** Points of the ribbon of light behind somebody running, and how many of them have one. */
const TRAIL_POINTS = 14
const TRAILS = 5
const TRAIL_GAP = 0.05
/** Nobody's legs alone go this fast (m/s). */
const BURNING = RUN_SPEED * 1.1
function createTrails() {
  const geometry = new BufferGeometry()
  const n = TRAILS * TRAIL_POINTS * 2
  const index = []
  for (let t = 0; t < TRAILS; t += 1) {
    for (let i = 0; i < TRAIL_POINTS - 1; i += 1) {
      const k = (t * TRAIL_POINTS + i) * 2
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('aGlow', new BufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage))
  geometry.setIndex(index)
  return geometry
}
const trailMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    vertexShader: 'attribute vec4 aGlow; varying vec4 vGlow; void main() { vGlow = aGlow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec4 vGlow; void main() { gl_FragColor = vGlow; }',
  })

/** Remembers where `person` has been, and lays the ribbon along it. */
function layTrail(person, slot, dt, position, glow) {
  const trail = person.trail
  trail.since += dt
  const moving = person.speed > 4
  if (trail.since >= TRAIL_GAP) {
    trail.since %= TRAIL_GAP
    for (let i = TRAIL_POINTS - 1; i > 0; i -= 1) {
      trail.x[i] = trail.x[i - 1]
      trail.y[i] = trail.y[i - 1]
      trail.z[i] = trail.z[i - 1]
    }
  }
  if (Math.hypot(person.at.x - trail.x[0], person.at.z - trail.z[0]) > 6) {
    trail.x.fill(person.at.x)
    trail.y.fill(person.at.y)
    trail.z.fill(person.at.z)
  }
  trail.x[0] = person.at.x
  trail.y[0] = person.at.y
  trail.z[0] = person.at.z
  trail.show += ((moving ? 1 : 0) - trail.show) * Math.min(1, 5 * dt)
  const color = person.aura ? auraColors(person.aura)[1] : AURAS[10][0]
  // Faster than legs alone: the boost burns, for everybody to see.
  trail.burn += ((person.boost || person.speed > BURNING ? 1 : 0) - trail.burn) * Math.min(1, 7 * dt)
  const { burn } = trail
  const wide = (0.2 + 0.16 * person.bulk) * (1 + 0.9 * burn)
  for (let i = 0; i < TRAIL_POINTS; i += 1) {
    const a = Math.max(0, i - 1)
    const b = Math.min(TRAIL_POINTS - 1, i + 1)
    const dx = trail.x[a] - trail.x[b]
    const dz = trail.z[a] - trail.z[b]
    const l = Math.hypot(dx, dz) || 1
    const w = (wide * (1 - (i / TRAIL_POINTS) * 0.5)) / l
    const k = ((slot * TRAIL_POINTS + i) * 2) * 3
    const y = trail.y[i] + 0.9 * person.size * (1 - i / TRAIL_POINTS) + 0.2
    position[k] = trail.x[i] - dz * w
    position[k + 1] = y
    position[k + 2] = trail.z[i] + dx * w
    position[k + 3] = trail.x[i] + dz * w
    position[k + 4] = y
    position[k + 5] = trail.z[i] - dx * w
    const along = i / (TRAIL_POINTS - 1)
    const alpha = trail.show * (0.62 + 0.28 * burn) * (1 - along)
    const flame = Math.max(0, 0.85 - along * 1.3)
    const g = ((slot * TRAIL_POINTS + i) * 2) * 4
    for (let e = 0; e < 2; e += 1) {
      glow[g + e * 4] = color.r + (1 - color.r) * burn
      glow[g + e * 4 + 1] = color.g + (0.12 + flame - color.g) * burn
      glow[g + e * 4 + 2] = color.b + (flame * 0.35 - color.b) * burn
      glow[g + e * 4 + 3] = alpha
    }
  }
}

/**
 * Draws everybody once they've all moved: bodies, soft shadows, and what goes along with
 * them. Beside a draw call a body, five for the whole room.
 */
export function People() {
  const camera = useThree((s) => s.camera)
  const blobs = useQuality((s) => s.settings.shadows !== 'realtime')
  const parts = useMemo(
    () => ({ kit: createKit(), shadows: createShadows(), auras: createAuras(), auraLook: auraMaterial(), trails: createTrails(), trailLook: trailMaterial(), rings: createRings(), ringLook: ringMaterial() }),
    [],
  )
  /** The same, for the frame loop to write to. */
  const live = useRef(null)
  useEffect(() => {
    live.current = parts
    return () => {
      live.current = null
      disposeBlocks(parts.kit.mesh)
      parts.shadows.geometry.dispose()
      parts.shadows.material.dispose()
      parts.shadows.dispose()
      for (const p of [parts.auras, parts.auraLook, parts.trails, parts.trailLook, parts.rings, parts.ringLook]) p.dispose()
    }
  }, [parts])

  useFrame((state, rawDelta) => {
    if (!live.current) return
    const dt = Math.min(rawDelta, 0.05)
    const time = state.clock.elapsedTime
    const settings = getQuality()
    const { kit, shadows, auras, auraLook, trails, rings, ringLook } = live.current
    let shade = 0
    const shadow = (x, y, z, r) => {
      if (shade >= SHADOWS) return
      shadows.setMatrixAt(shade, _m.makeScale(r, 1, r).setPosition(x, y + 0.05, z))
      shade += 1
    }

    nearest.length = 0
    for (const p of people) {
      p.distance = p.local ? 0 : camera.position.distanceTo(p.at)
      p.visible = p.distance < settings.remoteDrawDistance
      nearest.push(p)
    }
    nearest.sort(byDistance)

    kit.begin()
    for (let i = 0; i < nearest.length; i += 1) {
      const p = nearest[i]
      p.close = i <= settings.closePeople && p.distance < settings.closeTo
      drawPerson(p, dt)
      if (!p.visible) continue
      const floor = groundAt(p.at.x, p.at.z, p.at.y)
      if (blobs) shadow(p.at.x, floor, p.at.z, (0.55 + 0.45 * p.bulk) * p.size)
      if (p.distance > settings.kitDistance) continue
      const pets = p.close ? p.pets.length : Math.min(1, p.pets.length)
      for (let k = 0; k < pets; k += 1) {
        const at = drawPet(kit, p, p.pets[k], k, dt, time)
        if (p.close) shadow(at.x, groundAt(at.x, at.z), at.z, 0.5)
      }
      if (p.load) {
        drawLoad(kit, p, dt, time)
        shadow(p.loadAt.x, groundAt(p.loadAt.x, p.loadAt.z), p.loadAt.z, 0.95)
      } else p.pulled = 0
    }
    drawChase(kit, time)
    if (runtime.run) shadow(_car.x, 0, _car.z, 3)
    kit.end()
    shadows.count = shade
    shadows.instanceMatrix.needsUpdate = true

    // Auras: the closest have theirs, as much of it as they've earned.
    auraLook.uniforms.uTime.value = time
    const owner = auras.attributes.aOwner.array
    const tint = auras.attributes.aTint.array
    let quads = 0
    let trailed = 0
    let ringed = 0
    for (let i = 0; i < nearest.length; i += 1) {
      const p = nearest[i]
      if (!p.close || !p.visible) continue
      if (trailed < TRAILS) {
        layTrail(p, trailed, dt, trails.attributes.position.array, trails.attributes.aGlow.array)
        trailed += 1
      }
      if (!p.aura || p.fallen > 0.5) continue
      const [a, b] = auraColors(p.aura)
      const form = auraForm(p.aura)
      const streaks = Math.round((8 + form * 3) * settings.auraShare)
      const arcs = form * 2
      if (form && ringed < RINGED) {
        const { uWho, uTint, uCount } = ringLook.uniforms
        uWho.value[ringed].set(p.at.x, p.at.y, p.at.z, p.size * (0.85 + 0.3 * p.bulk))
        uTint.value[ringed].set(a.r, a.g, a.b)
        uCount.value[ringed] = form === 1 ? 1 : 3
        ringed += 1
      }
      for (let k = 0; k < streaks + arcs && quads < AURA_QUADS; k += 1) {
        const arc = k >= streaks
        const color = arc || k % 3 === 0 ? b : a
        for (let v = 0; v < 4; v += 1) {
          const o = (quads * 4 + v) * 4
          owner[o] = p.at.x
          owner[o + 1] = p.at.y
          owner[o + 2] = p.at.z
          owner[o + 3] = p.size * (0.85 + 0.45 * p.bulk) * (arc ? -1 : 1)
          const c = (quads * 4 + v) * 3
          tint[c] = color.r
          tint[c + 1] = color.g
          tint[c + 2] = color.b
        }
        quads += 1
      }
    }
    ringLook.uniforms.uTime.value = time
    rings.setDrawRange(0, ringCorners(ringed))
    auras.setDrawRange(0, quads * 6)
    auras.attributes.aOwner.needsUpdate = true
    auras.attributes.aTint.needsUpdate = true
    trails.setDrawRange(0, trailed * (TRAIL_POINTS - 1) * 6)
    trails.attributes.position.needsUpdate = true
    trails.attributes.aGlow.needsUpdate = true
  })

  return (
    <group>
      <primitive object={parts.kit.mesh} castShadow={!blobs} />
      <primitive object={parts.shadows} />
      <mesh geometry={parts.auras} material={parts.auraLook} frustumCulled={false} renderOrder={5} />
      <mesh geometry={parts.rings} material={parts.ringLook} frustumCulled={false} renderOrder={5} />
      <mesh geometry={parts.trails} material={parts.trailLook} frustumCulled={false} renderOrder={4} />
    </group>
  )
}

export default People
