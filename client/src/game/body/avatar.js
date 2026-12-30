import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Matrix4, NearestFilter, Sphere, SRGBColorSpace, Vector3 } from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'

import { assetUrls, baseBodyUrl, HAT_BONE, isRealId, PART_SLOTS, skinCompositeUrl, skinIdOrDefault, WORN_SLOTS } from '../../bloxity/avatarAssets'
import { loadCharacterGLB, loadOBJ, loadPartGLB, loadTexture } from '../../bloxity/avatarLoader'
import { getSDK, safeCall } from '../../bloxity/sdk'
import { applyPart, collectRig } from './avatarRig'
import { PART, shapeSteps } from './shape'
import { weld } from './weld'

/**
 * A player's Bloxity avatar as one mesh: body, face, clothes, hair, hat and mask baked into
 * a single geometry with one small texture, so a player is one draw call whatever they wear.
 *
 * Every vertex has two places: on somebody who has never trained, and on a mountain of
 * muscle (shape.js). The shader (bodyMaterial.js) goes from one to the other as they grow
 * and swings the limbs, so the CPU never touches a vertex again.
 */

/** Feet to crown without the hair, in metres. */
export const HEIGHT = 2.4
/** Worn on the head. */
const HEADWEAR = ['hair', 'hat', 'mask']
/** An item with more triangles than this isn't worn, and a custom character isn't drawn. */
const MAX_ITEM_TRIANGLES = 2500
const MAX_BODY_TRIANGLES = 5000

const _v = new Vector3()
const _m = new Matrix4()

function atlasTexture(canvas) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.flipY = false
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  return texture
}

/** One texture for all of it: skin, hair, hat and mask in its four quarters. */
function createAtlas(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas
}

/** Draws `image` into quarter `cell` (0-3) of the atlas. */
function drawCell(canvas, image, cell) {
  const half = canvas.width / 2
  const g = canvas.getContext('2d')
  // Pixel art stays crisp blown up; big textures are smoothed down.
  g.imageSmoothingEnabled = image.width > half
  g.drawImage(image, (cell % 2) * half, (cell >> 1) * half, half, half)
}

/** Moves texture coordinates (a list of u, v) into quarter `cell`, a hair in from its edges. */
function fitUv(uv, cell) {
  const inset = 0.002
  for (let i = 0; i < uv.length; i += 6) {
    // Tiled coordinates come back to 0-1, a whole triangle at a time.
    const u0 = Math.floor(Math.min(uv[i], uv[i + 2], uv[i + 4]) + 1e-3)
    const v0 = Math.floor(Math.min(uv[i + 1], uv[i + 3], uv[i + 5]) + 1e-3)
    for (let k = i; k < i + 6; k += 2) {
      uv[k] = (Math.min(1 - inset, Math.max(inset, uv[k] - u0)) + (cell % 2)) / 2
      uv[k + 1] = (Math.min(1 - inset, Math.max(inset, uv[k + 1] - v0)) + (cell >> 1)) / 2
    }
  }
}

/** The part of the body a bone belongs to. */
function partOfBone(name) {
  if (/^(Neck|Head)/i.test(name)) return PART.HEAD
  if (/^Arm.?L/i.test(name)) return PART.ARM_L
  if (/^Arm.?R/i.test(name)) return PART.ARM_R
  if (/^Leg.?L/i.test(name)) return PART.LEG_L
  if (/^Leg.?R/i.test(name)) return PART.LEG_R
  return PART.TORSO
}

/** A skinned mesh's triangles in its rest pose, into `soups` by part; all into `part` if given. */
function readSkinned(mesh, bones, soups, part) {
  const { index } = mesh.geometry
  const { uv, skinIndex, skinWeight, position } = mesh.geometry.attributes
  const count = index ? index.count : position.count
  const boneOf = (v) => {
    let best = 0
    for (let k = 1; k < 4; k += 1) if (skinWeight.getComponent(v, k) > skinWeight.getComponent(v, best)) best = k
    return skinIndex.getComponent(v, best)
  }
  for (let i = 0; i + 2 < count; i += 3) {
    const a = index ? index.getX(i) : i
    const soup = soups[part ?? partOfBone(bones[boneOf(a)]?.name ?? '')]
    for (let k = 0; k < 3; k += 1) {
      const v = index ? index.getX(i + k) : i + k
      mesh.getVertexPosition(v, _v).applyMatrix4(mesh.matrixWorld)
      soup.at.push(_v.x, _v.y, _v.z)
      soup.uv.push(uv ? uv.getX(v) : 0, uv ? uv.getY(v) : 0)
    }
  }
}

/** Everything in a loaded OBJ, placed by `matrix`, as a list of triangles; null if there's too much of it. */
function readItem(object, matrix) {
  const soup = { at: [], uv: [] }
  object.updateMatrixWorld(true)
  object.traverse((child) => {
    if (!child.isMesh) return
    const { index } = child.geometry
    const { position, uv } = child.geometry.attributes
    _m.multiplyMatrices(matrix, child.matrixWorld)
    const count = index ? index.count : position.count
    for (let i = 0; i < count - (count % 3); i += 1) {
      const v = index ? index.getX(i) : i
      _v.fromBufferAttribute(position, v).applyMatrix4(_m)
      soup.at.push(_v.x, _v.y, _v.z)
      soup.uv.push(uv ? uv.getX(v) : 0, uv ? uv.getY(v) : 0)
    }
  })
  return soup.at.length === 0 || soup.at.length / 9 > MAX_ITEM_TRIANGLES ? null : soup
}

const trianglesOf = (soups) => soups.reduce((n, s) => n + s.at.length / 9, 0)

/**
 * Puts a body together from its parts (`soups`, by PART: lists of triangles in the rig's own
 * units, feet down, facing +z) and what's worn on the head.
 * In steps, for whoever can't have it all at once: it takes a slow phone a tenth of a second.
 * @returns {Generator<void, { geometry: BufferGeometry, joints: object }>}
 */
function* assembleSteps(soups, worn) {
  let floor = Infinity
  let crown = -Infinity
  for (const soup of soups) {
    for (let i = 1; i < soup.at.length; i += 3) {
      floor = Math.min(floor, soup.at[i])
      crown = Math.max(crown, soup.at[i])
    }
  }
  const scale = HEIGHT / Math.max(1e-3, crown - floor)
  for (const soup of [...soups, ...worn]) {
    for (let i = 0; i < soup.at.length; i += 3) {
      soup.at[i] *= scale
      soup.at[i + 1] = (soup.at[i + 1] - floor) * scale
      soup.at[i + 2] *= scale
    }
  }
  const { parts, joints } = yield* shapeSteps(soups, worn)
  yield
  let count = 0
  for (const p of parts) count += p.thin.length / 3
  const thin = new Float32Array(count * 3)
  const big = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  const spot = new Float32Array(count * 4)
  let n = 0
  for (const p of parts) {
    thin.set(p.thin, n * 3)
    big.set(p.big, n * 3)
    uv.set(p.uv, n * 2)
    spot.set(p.spot, n * 4)
    n += p.thin.length / 3
  }
  // Rounded where it bends gently, sharp at the edges: for the thin body and the big one.
  const normals = (at) => toCreasedNormals(new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)), 0.95).getAttribute('normal').array
  const thinNormals = normals(thin)
  yield
  const bigNormals = normals(big)
  yield
  const sizes = { position: 3, normal: 3, uv: 2, aBig: 3, aBigN: 3, aSpot: 4 }
  const { lists, index } = weld([thin, thinNormals, uv, big, bigNormals, spot].map((list, i) => [list, Object.values(sizes)[i]]))
  const geometry = new BufferGeometry()
  Object.entries(sizes).forEach(([name, size], i) => geometry.setAttribute(name, new BufferAttribute(lists[i], size)))
  geometry.setIndex(new BufferAttribute(index, 1))
  // Arms up, legs out, twice the size: always inside this.
  geometry.boundingSphere = new Sphere(new Vector3(0, HEIGHT / 2, 0), HEIGHT * 1.1)
  return { geometry, joints }
}

/** All of it now. */
function assemble(soups, worn) {
  const steps = assembleSteps(soups, worn)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}
/** The next frame that nobody else making an avatar has. */
let line = Promise.resolve()
const ownFrame = () => (line = line.then(() => new Promise(requestAnimationFrame)))
/** While `gently()` says so, each step gets a frame of its own. */
async function assembleGently(soups, worn, gently) {
  const steps = assembleSteps(soups, worn)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
    if (gently()) await ownFrame()
  }
}

/** The six parts of a plain blocky body, in the units of player.glb. */
const BLOCKS = [
  [0, 3.6, 0, 2.8, 2.4, 1.6, '#3b6fd8'],
  [0, 5.6, 0, 1.6, 1.6, 1.6, '#f3d2ae'],
  [2, 3.6, 0, 1.2, 2.4, 1.6, '#f3d2ae'],
  [-2, 3.6, 0, 1.2, 2.4, 1.6, '#f3d2ae'],
  [0.7, 1.2, 0, 1.4, 2.4, 1.6, '#2b3040'],
  [-0.7, 1.2, 0, 1.4, 2.4, 1.6, '#2b3040'],
]

/**
 * A plain blocky body for while the real one loads, or if it can't. Also what gets the
 * shader compiled before the game starts.
 */
export function createPlainAvatar() {
  const canvas = createAtlas(64)
  const g = canvas.getContext('2d')
  const soups = BLOCKS.map(([x, y, z, sx, sy, sz, color], i) => {
    g.fillStyle = color
    g.fillRect(i * 8, 0, 8, 8)
    const box = new BoxGeometry(sx, sy, sz).toNonIndexed().translate(x, y, z)
    const uv = Array.from({ length: box.attributes.position.count }, () => [(i * 8 + 4) / 64, 4 / 64]).flat()
    // The face, on the front of the head (the box's fifth side).
    if (i === PART.HEAD) for (let k = 24; k < 30; k += 1) uv.splice(k * 2, 2, box.attributes.uv.getX(k) * 0.24 + 0.005, 0.745 - box.attributes.uv.getY(k) * 0.24)
    const soup = { at: [...box.attributes.position.array], uv }
    box.dispose()
    return soup
  })
  g.fillStyle = BLOCKS[1][6]
  g.fillRect(0, 32, 16, 16)
  g.fillStyle = '#7a4a22'
  g.fillRect(0, 32, 16, 3)
  g.fillStyle = '#20222b'
  g.fillRect(4, 38, 2, 3)
  g.fillRect(10, 38, 2, 3)
  g.fillRect(5, 44, 6, 1)
  return { ...assemble(soups, []), texture: atlasTexture(canvas) }
}

/** The player's own uploaded character, if they wear one: { info, scene } or null. */
async function customCharacter(equipped, local) {
  if (!isRealId(equipped?.characterId)) return null
  const avatar = getSDK()?.avatar
  const describe = local ? avatar?.getCharacter : avatar?.getCharacterFor
  if (typeof describe !== 'function') return null
  const info = await Promise.resolve(safeCall(describe.bind(avatar), equipped)).catch(() => null)
  const scene = info?.glbUrl ? await loadCharacterGLB(info.glbUrl) : null
  return scene ? { info, scene } : null
}

/**
 * Loads and bakes the avatar wearing `equipped`: `{ geometry, joints, texture }`, or null if
 * it can't be had - then the plain one stays.
 *
 * @param {{ equipped?: object, local?: boolean, atlas?: number, gently?: () => boolean }} options
 */
export async function loadAvatar({ equipped, local = false, atlas = 512, gently = () => false }) {
  let custom = await customCharacter(equipped, local)
  const base = custom?.scene ?? (await loadPartGLB(baseBodyUrl()))
  if (!base) return null
  let model = cloneSkeleton(base)
  let rig = collectRig(model)
  if (custom) {
    const triangles = rig.skinnedMeshes.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0)
    if (!rig.skeleton || triangles > MAX_BODY_TRIANGLES) {
      custom = null
      const plain = await loadPartGLB(baseBodyUrl())
      if (!plain) return null
      model = cloneSkeleton(plain)
      rig = collectRig(model)
    }
  }
  if (!rig.skeleton) return null

  if (!custom) {
    await Promise.all(
      Object.entries(PART_SLOTS).map(async ([slot, { idKey }]) => {
        if (isRealId(equipped?.[idKey])) applyPart(rig, slot, await loadPartGLB(assetUrls.part(slot, equipped[idKey])))
      }),
    )
  }

  // Skin (with the face, shirt and trousers drawn on), then whatever is on the head.
  let skin
  if (custom) skin = custom.info?.textureUrl ? await loadTexture(custom.info.textureUrl) : (rig.skinnedMeshes[0]?.material?.map ?? null)
  else {
    const composite = skinCompositeUrl(equipped)
    skin = (composite && (await loadTexture(composite))) || (await loadTexture(assetUrls.skinTexture(skinIdOrDefault(equipped?.skinId))))
  }
  if (!skin?.image) return null
  const items = await Promise.all(
    HEADWEAR.map(async (slot) => {
      const cfg = WORN_SLOTS[slot]
      const id = equipped?.[cfg.idKey]
      if (!isRealId(id)) return null
      const [object, texture] = await Promise.all([loadOBJ(cfg.mesh(id)), loadTexture(cfg.texture(id))])
      return object && texture?.image ? { cfg, object, texture } : null
    }),
  )

  // (The files of several people can come in together.)
  if (gently()) await ownFrame()
  model.updateMatrixWorld(true)
  const canvas = createAtlas(atlas)
  drawCell(canvas, skin.image, 0)
  const soups = Array.from({ length: 6 }, () => ({ at: [], uv: [] }))
  const slots = { torso: PART.TORSO, head: PART.HEAD, arm_L: PART.ARM_L, arm_R: PART.ARM_R, leg_L: PART.LEG_L, leg_R: PART.LEG_R }
  if (custom) for (const mesh of rig.skinnedMeshes) readSkinned(mesh, mesh.skeleton.bones, soups)
  else for (const [slot, part] of Object.entries(slots)) if (rig.partMeshes[slot]) readSkinned(rig.partMeshes[slot], rig.skeleton.bones, soups, part)
  if (trianglesOf(soups) === 0) return null
  for (const soup of soups) fitUv(soup.uv, 0)

  const neck = rig.bones[HAT_BONE]?.bone
  const fit = custom && getSDK()?.avatar?.characterAccessoryMatrix
  const worn = []
  items.forEach((item, i) => {
    if (!item || !neck) return
    const placed = new Matrix4().copy(neck.matrixWorld)
    const fitted = fit ? safeCall(fit.bind(getSDK().avatar), custom.info, item.cfg.bone) : null
    if (Array.isArray(fitted) && fitted.length === 16) placed.multiply(new Matrix4().fromArray(fitted)).multiply(new Matrix4().makeTranslation(...item.cfg.model))
    else placed.multiply(new Matrix4().makeTranslation(...item.cfg.local))
    const soup = readItem(item.object, placed)
    if (!soup) return
    drawCell(canvas, item.texture.image, i + 1)
    fitUv(soup.uv, i + 1)
    worn.push(soup)
  })
  return { ...(await assembleGently(soups, worn, gently)), texture: atlasTexture(canvas) }
}

export function disposeAvatar(avatar) {
  avatar.geometry.dispose()
  avatar.texture.dispose()
}
