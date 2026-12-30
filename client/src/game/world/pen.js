import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, Matrix3, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { BlockSet, toColor } from '../blocks'
import { getQuality } from '../../store/quality'
import { isMoving, STYLE } from '../materials'
import { LIGHTS } from '../sceneStyle'

/** Faces, not curves: every side of a tree or a hill catches the light on its own. */
const faceted = (geometry) => {
  const loose = geometry.toNonIndexed()
  loose.deleteAttribute('uv')
  loose.computeVertexNormals()
  const g = mergeVertices(loose, 1e-4)
  geometry.dispose()
  loose.dispose()
  return g
}
const tubes = new Map()
function tube(top, sides) {
  const key = `${top.toFixed(2)}:${sides}`
  if (!tubes.has(key)) tubes.set(key, faceted(new CylinderGeometry(top, 1, 1, sides, 1, false, Math.PI / sides)))
  return tubes.get(key)
}
const cube = new BoxGeometry(1, 1, 1)
let round = null

/** How far a shadow falls along x and z for every metre of height. */
const [SUN_X, SUN_Y, SUN_Z] = LIGHTS.sunDirection
const FALL_X = -SUN_X / SUN_Y
const FALL_Z = -SUN_Z / SUN_Y
/** The biggest parts of a prop make its shadow: this many. */
const CASTERS = 3
const FIELDS = 13
const dimmed = new Map()
/** `color` in the shade. */
function dim(color) {
  if (!dimmed.has(color)) dimmed.set(color, `#${new Color(color).multiplyScalar(0.5).getHexString()}`)
  return dimmed.get(color)
}

/** The outline round `points` ([x, z]), as a flat shape facing up; null if they're in a line. */
function outline(points, y) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list) => {
    const out = []
    for (const p of list) {
      while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 1e-6) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  const hull = [...half(points), ...half(points.reverse())]
  if (hull.length < 3) return null
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(hull.flatMap(([x, z]) => [x, y, z])), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(hull.flatMap(() => [0, 1, 0])), 3))
  g.setIndex(Array.from({ length: hull.length - 2 }, (_, i) => [0, i + 2, i + 1]).flat())
  return g
}

const _c = new Vector3()
const _p = new Vector3()
const _q = new Quaternion()
const _s = new Vector3()
const _e = new Euler()
const _n = new Matrix3()
const _v = new Vector3()

/**
 * Draws props where it's told to: `at()` picks the spot, everything after is in the prop's
 * own metres. Upright boxes go into one BlockSet, everything else (round, tilted, the floor)
 * into one merged mesh, so a whole stage is a handful of draw calls.
 *
 * Parts are only noted down as they come and written out once by `build()`: a stage is put
 * together while you run, and has to be quick about it.
 */
export class Pen {
  constructor() {
    this.set = new BlockSet()
    this.parts = []
    /** Where windmills need their sails (Blades.jsx). */
    this.axles = []
    this.at(0, 0)
  }

  /** From now on at (x, z), `size` as big and turned `yaw`; `y` off the ground. */
  at(x, z, size = 1, yaw = 0, y = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.size = size
    this.yaw = yaw
    this.sin = Math.sin(yaw)
    this.cos = Math.cos(yaw)
    this.matrix = new Matrix4().makeRotationY(yaw).scale(_s.setScalar(size)).setPosition(x, y, z)
    return this
  }

  /** A box standing on `base`. */
  box(x, base, z, w, h, d, color, style = STYLE.STUDS, turn = 0) {
    const s = this.size
    this.set.add(this.x + (x * this.cos + z * this.sin) * s, this.y + (base + h / 2) * s, this.z + (z * this.cos - x * this.sin) * s, w * s, h * s, d * s, color, style, this.yaw + turn)
    return this
  }

  /** Any geometry, by its middle. */
  shape(geometry, { position = [0, 0, 0], rotation, scale = [1, 1, 1], color = '#ffffff', style = STYLE.SMOOTH }) {
    // The merged mesh has no moving patterns: what would flow just glows.
    if (isMoving(style)) style = STYLE.GLOW
    _q.identity()
    if (rotation) _q.setFromEuler(_e.fromArray(rotation))
    const matrix = new Matrix4().compose(_p.fromArray(position), _q, _s.fromArray(scale)).premultiply(this.matrix)
    this.parts.push({ geometry, matrix, color: toColor(color), style })
    return this
  }

  /** A box by its middle, tipped by `rotation` (radians round x, y, z). */
  slab(x, y, z, w, h, d, color, rotation, style = STYLE.STUDS) {
    return this.shape(cube, { position: [x, y, z], scale: [w, h, d], color, style, rotation })
  }

  /** Something round standing on `base`: `r0` wide at the bottom, `r1` at the top. */
  tube(x, base, z, r0, r1, h, color, { sides = 8, style = STYLE.STUDS, turn = 0, rotation } = {}) {
    return this.shape(tube(r1 / r0, sides), { position: [x, base + h / 2, z], scale: [r0, h, r0], color, style, rotation: rotation ?? (turn ? [0, turn, 0] : undefined) })
  }

  ball(x, y, z, r, color, style = STYLE.SMOOTH) {
    round ??= new SphereGeometry(1, 8, 6)
    return this.shape(round, { position: [x, y, z], scale: Array.isArray(r) ? r : [r, r, r], color, style })
  }

  /** The axle of a windmill, its sails in front of (x, y, z). */
  axle(x, y, z) {
    this.axles.push(new Matrix4().makeTranslation(x, y, z).premultiply(this.matrix))
    return this
  }

  /**
   * Draws something with `draw`, and its shadow on a floor of `color`: flat shapes in the
   * floor's own colour, only darker, so it's no draw call more and nothing see-through. It
   * stays west of `maxX` and south of `minZ`, on the floor it's meant for. (HIGH has real ones.)
   */
  shade(draw, color, { y = 0, maxX = Infinity, minZ = -Infinity } = {}) {
    const { data } = this.set
    const firstBox = data.length
    const firstPart = this.parts.length
    draw(this)
    if (getQuality().shadows === 'realtime') return this
    const casters = []
    for (let i = firstBox; i < data.length; i += FIELDS) {
      const [w, h, d] = [data[i + 3], data[i + 4], data[i + 5]]
      casters.push({ area: w * h + h * d + w * d, box: i })
    }
    for (let i = firstPart; i < this.parts.length; i += 1) {
      const { matrix, geometry } = this.parts[i]
      const e = matrix.elements
      // A tube and a ball measure two across, a box one.
      const wide = geometry === cube ? 1 : 2
      const a = Math.hypot(e[0], e[1], e[2]) * wide
      const b = Math.hypot(e[4], e[5], e[6])
      const c = Math.hypot(e[8], e[9], e[10]) * wide
      casters.push({ area: a * b + b * c + a * c, part: this.parts[i] })
    }
    casters.sort((a, b) => b.area - a.area)
    const own = this.matrix
    this.matrix = new Matrix4()
    for (const { box, part } of casters.slice(0, CASTERS)) {
      const points = []
      const drop = (px, py, pz) => {
        const up = Math.max(0, py - y)
        points.push([Math.min(maxX, px + up * FALL_X), Math.max(minZ, pz + up * FALL_Z)])
      }
      if (part) {
        const from = part.geometry.attributes.position.array
        for (let k = 0; k < from.length; k += 3) {
          _c.set(from[k], from[k + 1], from[k + 2]).applyMatrix4(part.matrix)
          drop(_c.x, _c.y, _c.z)
        }
      } else {
        const [x, by, z, w, h, d, , turn] = data.slice(box, box + 8)
        const sin = Math.sin(turn)
        const cos = Math.cos(turn)
        for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) for (const sy of [-h / 2, h / 2]) drop(x + sx * cos + sz * sin, by + sy, z + sz * cos - sx * sin)
      }
      const geometry = outline(points, y + 0.04)
      if (geometry) this.shape(geometry, { color: dim(color), style: STYLE.LAWN })
    }
    this.matrix = own
    return this
  }

  /** Everything but the upright boxes, as one geometry (see asToyInstance); null if there's nothing. */
  build() {
    let vertices = 0
    let corners = 0
    for (const { geometry } of this.parts) {
      vertices += geometry.attributes.position.count
      corners += geometry.index.count
    }
    if (!vertices) return null
    const position = new Float32Array(vertices * 3)
    const normal = new Float32Array(vertices * 3)
    const color = new Float32Array(vertices * 3)
    const style = new Float32Array(vertices)
    const index = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners)
    let v = 0
    let i = 0
    for (const part of this.parts) {
      const from = part.geometry.attributes.position.array
      const facing = part.geometry.attributes.normal.array
      const { array: order } = part.geometry.index
      _n.getNormalMatrix(part.matrix)
      for (let k = 0; k < order.length; k += 1) index[i + k] = order[k] + v
      i += order.length
      for (let k = 0; k < from.length; k += 3) {
        const o = v * 3
        _v.set(from[k], from[k + 1], from[k + 2]).applyMatrix4(part.matrix)
        position[o] = _v.x
        position[o + 1] = _v.y
        position[o + 2] = _v.z
        _v.set(facing[k], facing[k + 1], facing[k + 2]).applyMatrix3(_n).normalize()
        normal[o] = _v.x
        normal[o + 1] = _v.y
        normal[o + 2] = _v.z
        color[o] = part.color.r
        color[o + 1] = part.color.g
        color[o + 2] = part.color.b
        style[v] = part.style
        v += 1
      }
    }
    this.parts = []
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('normal', new BufferAttribute(normal, 3))
    g.setAttribute('color', new BufferAttribute(color, 3))
    g.setAttribute('aStyle', new BufferAttribute(style, 1))
    g.setIndex(new BufferAttribute(index, 1))
    g.computeBoundingSphere()
    return g
  }
}

/** A flat floor at height `y` from rectangles `[x0, x1, z0, z1]`, facing up. */
export function floorGeometry(rects, y = 0) {
  const g = new BufferGeometry()
  const position = new Float32Array(rects.length * 12)
  const normal = new Float32Array(rects.length * 12)
  const index = new Uint16Array(rects.length * 6)
  rects.forEach(([x0, x1, z0, z1], n) => {
    position.set([x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0], n * 12)
    for (let k = 0; k < 4; k += 1) normal[n * 12 + k * 3 + 1] = 1
    const v = n * 4
    index.set([v, v + 1, v + 2, v, v + 2, v + 3], n * 6)
  })
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3))
  g.setIndex(new BufferAttribute(index, 1))
  return g
}
