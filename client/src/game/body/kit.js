import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'

import { createBoxInstances } from '../blocks'
import { sharedMaterials, STYLE } from '../materials'

/**
 * Everything small that moves - pets, loads, ropes, the chaser, what items leave on the road -
 * out of one pool of boxes, put together afresh every frame: one draw call for all of it.
 */

export const KIT_SIZE = 900

const _c = new Color()
const _e = new Euler()
const _q = new Quaternion()
const _p = new Vector3()
const _s = new Vector3()
const _m = new Matrix4()
const _base = new Matrix4()

/**
 * A model out of boxes `[x, y, z, width, height, depth, color, turn?, tip?, roll?]`: where
 * each one's middle is, its size, and its turns in radians round y, x and z.
 */
export function makeModel(boxes) {
  const count = boxes.length
  const matrices = new Float32Array(count * 16)
  const colors = new Float32Array(count * 3)
  boxes.forEach(([x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0], i) => {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(w, h, d)).toArray(matrices, i * 16)
    _c.set(color).toArray(colors, i * 3)
  })
  return { count, matrices, colors }
}

export function createKit() {
  const mesh = createBoxInstances(KIT_SIZE, sharedMaterials().toy, STYLE.SMOOTH)
  const places = mesh.instanceMatrix.array
  const paints = mesh.instanceColor.array
  let n = 0
  let painted = false

  const paint = (r, g, b) => {
    const o = n * 3
    if (paints[o] === r && paints[o + 1] === g && paints[o + 2] === b) return
    paints[o] = r
    paints[o + 1] = g
    paints[o + 2] = b
    painted = true
  }

  return {
    mesh,
    begin() {
      n = 0
      painted = false
    },
    end() {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
      if (painted) mesh.instanceColor.needsUpdate = true
    },
    /** `model` with its foot at (x, y, z), turned `yaw`, tipped forward `pitch` and over `roll`. */
    put(model, x, y, z, yaw = 0, size = 1, pitch = 0, roll = 0, tall = 1) {
      _base.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), _s.set(size, size * tall, size))
      _e.order = 'XYZ'
      const a = _base.elements
      const { count, matrices: b, colors } = model
      for (let i = 0; i < count && n < KIT_SIZE; i += 1) {
        const o = n * 16
        const l = i * 16
        // (Neither has any perspective in it, so the bottom rows stay 0 0 0 1.)
        for (let col = 0; col < 4; col += 1) {
          const k = l + col * 4
          const w = col === 3 ? 1 : 0
          for (let row = 0; row < 3; row += 1) places[o + col * 4 + row] = a[row] * b[k] + a[4 + row] * b[k + 1] + a[8 + row] * b[k + 2] + a[12 + row] * w
          places[o + col * 4 + 3] = w
        }
        const c = i * 3
        paint(colors[c], colors[c + 1], colors[c + 2])
        n += 1
      }
    },
    /** A bar from (x0, y0, z0) to (x1, y1, z1). */
    bar(x0, y0, z0, x1, y1, z1, thick, color) {
      if (n >= KIT_SIZE) return
      const dx = x1 - x0
      const dy = y1 - y0
      const dz = z1 - z0
      const flat = Math.hypot(dx, dz)
      _q.setFromEuler(_e.set(-Math.atan2(dy, flat), Math.atan2(dx, dz), 0, 'YXZ'))
      _e.order = 'XYZ'
      _m.compose(_p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), _q, _s.set(thick, thick, Math.hypot(flat, dy) + thick * 0.4))
      _m.toArray(places, n * 16)
      paint(color.r, color.g, color.b)
      n += 1
    },
  }
}
