import { Mesh, Quaternion, Vector3 } from 'three'

import { bulkOf, PET_SLOTS, sizeOf } from '@shared/balance'

import { createPlainAvatar, disposeAvatar } from './avatar'
import { createBodyMaterial } from './bodyMaterial'
import { poseBody } from './poses'

/**
 * Everybody in the room, you included, as they are drawn. Player.jsx and RemotePlayers.jsx
 * move them; People.jsx poses them once a frame; their pets, loads and auras go by the same
 * numbers.
 */
export const people = new Set()

export function createPerson() {
  return {
    /** The mesh, once Body.jsx has made it for the renderer there is now. */
    mesh: null,
    pose: null,
    joints: null,
    local: false,
    /** Their avatar is on, or can't be had: the loading screen waits for it (App.jsx). */
    dressed: false,
    visible: true,
    /** Metres from the camera, and whether they're among the nearest: those get everything. */
    distance: 0,
    close: true,

    /** Feet, and heading as an angle (0 = south). */
    at: new Vector3(),
    yaw: Math.PI,
    level: 1,
    /** Muscle (0-1) and size, following the level smoothly. */
    bulk: 0,
    size: 1,
    /** The aura (balance.js auraOf), the load being pulled (its stage from 1, 0 none), the pets at their side. */
    aura: 0,
    load: 0,
    pets: [],

    /** How far through the stride, how much of one (0-1), how much in the air (0-1). */
    phase: Math.random() * 6,
    stride: 0,
    air: 0,
    /** Metres a second over the ground. */
    speed: 0,
    /** How hard the load is to pull (0-1). */
    strain: 0,
    /** 'idle' | 'walk' | 'run' | 'jump' | 'fall'. */
    anim: 'idle',
    /** How far over they've fallen (0-1), when caught. */
    fallen: 0,
    /** A landing or a new level squashes and stretches the body: time left of it (s). */
    bounce: 0,
    emote: '',
    emoteTime: 0,

    /** What follows them (People.jsx): the load and which one it was, the pets, the ribbon of light. */
    loadAt: new Vector3(),
    loadYaw: 0,
    pulled: 0,
    petsAt: Array.from({ length: PET_SLOTS }, () => ({ x: 0, z: 1e6, yaw: 0 })),
    trail: { x: new Float32Array(14), y: new Float32Array(14), z: new Float32Array(14), since: 0, show: 0, burn: 0 },
    /** Boosting: known of you; of others, their speed tells. */
    boost: false,
    fresh: true,
  }
}

export function setDressed(person, dressed) {
  person.dressed = dressed
}

export function setEmote(person, id) {
  person.emote = id
  person.emoteTime = 0
}

const _q = new Quaternion()
const _q2 = new Quaternion()
const _s = new Vector3()
const _p = new Vector3()
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)

/** Gives `person` a body: a plain one until dress() has theirs. */
export function embody(person) {
  const { material, depth, pose } = createBodyMaterial()
  const plain = createPlainAvatar()
  const mesh = new Mesh(plain.geometry, material)
  material.map = plain.texture
  mesh.matrixAutoUpdate = false
  mesh.castShadow = true
  if (depth) mesh.customDepthMaterial = depth
  // First of everything: what stands behind them is never painted.
  mesh.renderOrder = -1
  person.mesh = mesh
  person.pose = pose
  person.avatar = plain
  person.joints = plain.joints
  return mesh
}

/** Swaps the plain body for `avatar` (avatar.js). */
export function dress(person, avatar) {
  if (person.avatar) disposeAvatar(person.avatar)
  person.avatar = avatar
  person.joints = avatar.joints
  person.mesh.geometry = avatar.geometry
  person.mesh.material.map = avatar.texture
}

export function disembody(person) {
  if (!person.mesh) return
  person.mesh.parent?.remove(person.mesh)
  person.mesh.material.dispose()
  person.mesh.customDepthMaterial?.dispose()
  disposeAvatar(person.avatar)
  person.mesh = person.pose = person.avatar = person.joints = null
}

/** Once a frame, after everyone has moved: growth, pose and place. */
export function drawPerson(person, dt) {
  const { mesh, pose, joints } = person
  // Growing takes a moment: you see the muscles come.
  const k = person.fresh ? 1 : 1 - Math.exp(-2.5 * dt)
  person.fresh = false
  person.bulk += (bulkOf(person.level) - person.bulk) * k
  person.size += (sizeOf(person.level) - person.size) * k
  person.emoteTime += dt
  person.bounce = Math.max(0, person.bounce - dt)
  person.fallen += ((person.anim === 'fall' ? 1 : 0) - person.fallen) * Math.min(1, 9 * dt)
  if (!mesh) return
  mesh.visible = person.visible
  if (!person.visible) return

  const { bulk } = person
  pose.uBulk.value = bulk
  const mix = (pair) => pair[0] + (pair[1] - pair[0]) * bulk
  pose.uJoint.value.set(mix(joints.armX), joints.shoulder, mix(joints.legX), joints.hip)
  pose.uBend.value.set(joints.elbow, joints.knee, joints.neck, joints.waist)
  const lift = poseBody(person, pose)

  const wobble = person.bounce > 0 ? Math.sin(person.bounce * 22) * person.bounce * 0.28 : 0
  _s.set(person.size * (1 - wobble * 0.5), person.size * (1 + wobble), person.size * (1 - wobble * 0.5))
  _q.setFromAxisAngle(Y, person.yaw + lift.spin)
  // Flat on their face, when caught.
  if (person.fallen > 0.01) _q.multiply(_q2.setFromAxisAngle(X, person.fallen * 1.45))
  _p.copy(person.at)
  _p.y += (lift.y + person.fallen * 0.28) * person.size
  mesh.matrix.compose(_p, _q, _s)
  mesh.matrixWorldNeedsUpdate = true
}

/** Where a point of the body is, by the last frame: `(x, y, z)` in the body's own metres. */
export function pointOn(person, x, y, z, out) {
  const s = Math.sin(person.yaw)
  const c = Math.cos(person.yaw)
  const { size, at } = person
  return out.set(at.x + (x * c + z * s) * size, at.y + y * size, at.z + (-x * s + z * c) * size)
}

