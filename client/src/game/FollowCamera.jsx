import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'

import { getBloxityState } from '../bloxity/store'
import { placeLocalBubble } from './remote/nameplates'
import { runtime } from './runtime'

/** How far over your feet the camera looks. */
const LOOK_UP = 1.7

const MIN_DISTANCE = 4.5
const MAX_DISTANCE = 26
/** Pitch limits, in radians: never under the ground. */
const MIN_PITCH = 0.03
const MAX_PITCH = 1.25
/** On a run it stands further off, so you see the road and what's behind you. */
const RUN_ROOM = 3
/** How much wider you see while boosting (degrees). */
const BOOST_FOV = 9

const DRAG_SENSITIVITY = 0.005
const TOUCH_SENSITIVITY = 0.007
const ZOOM_SENSITIVITY = 0.012

// Higher = snappier. Framerate-independent via the exp() smoothing below.
const LOOK_SMOOTHING = 11
/** Turning by itself (treadmills, the start of a run) waits this long after you last turned it (ms). */
const HANDS_OFF_MS = 2500

const _target = new Vector3()

/** The short way round from angle `a` to `b`. */
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/**
 * Third-person orbit camera around the player.
 *
 * Mouse: drag (either button) orbits, wheel zooms. Touch: one-finger drag orbits (the
 * joystick owns the left side of the screen as a separate element), pinch zooms.
 *
 * It swings round behind you on a treadmill and as a run begins, and shakes a little when the
 * chaser is on your heels. Drag speed is scaled by the player's Bloxity camera_sensitivity
 * setting. Also places your own chat bubble each frame, once the camera has moved.
 */
export function FollowCamera() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const lookAt = useRef(new Vector3())
  const initialised = useRef(false)
  const shownDistance = useRef(15)

  useEffect(() => {
    const el = gl.domElement
    if (!el) return undefined

    /** pointerId -> last { x, y } */
    const pointers = new Map()
    let pinchDistance = 0

    const orbit = runtime.camera

    const onPointerDown = (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      el.setPointerCapture?.(e.pointerId)
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinchDistance = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }

    const onPointerMove = (e) => {
      const last = pointers.get(e.pointerId)
      if (!last) return

      if (pointers.size >= 2) {
        last.x = e.clientX
        last.y = e.clientY
        const [a, b] = [...pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        orbit.distance = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, orbit.distance - (d - pinchDistance) * 0.04))
        pinchDistance = d
        return
      }

      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      last.x = e.clientX
      last.y = e.clientY
      const sensitivity =
        (e.pointerType === 'touch' ? TOUCH_SENSITIVITY : DRAG_SENSITIVITY) * getBloxityState().cameraSensitivity
      orbit.yaw -= dx * sensitivity
      orbit.pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, orbit.pitch + dy * sensitivity))
      orbit.touchedAt = performance.now()
    }

    const endDrag = (e) => {
      pointers.delete(e.pointerId)
      el.releasePointerCapture?.(e.pointerId)
    }

    const onWheel = (e) => {
      // Without this the page scrolls behind the canvas.
      e.preventDefault()
      orbit.distance = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, orbit.distance + e.deltaY * ZOOM_SENSITIVITY))
    }

    // Right-dragging otherwise opens the browser context menu mid-orbit.
    const onContextMenu = (e) => e.preventDefault()

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endDrag)
    el.addEventListener('pointercancel', endDrag)
    el.addEventListener('contextmenu', onContextMenu)
    // passive:false is required for preventDefault() on wheel to take effect.
    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endDrag)
      el.removeEventListener('pointercancel', endDrag)
      el.removeEventListener('contextmenu', onContextMenu)
      el.removeEventListener('wheel', onWheel)
    }
  }, [gl])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const orbit = runtime.camera
    const { position: p, pad, person } = runtime.player
    const { run } = runtime
    _target.set(p.x, p.y + LOOK_UP * person.size, p.z)

    const handsOff = performance.now() - orbit.touchedAt > HANDS_OFF_MS
    // Behind you, a little to the side, while you run on a treadmill; straight behind on the road.
    if (pad >= 0 && handsOff) orbit.yaw += turnTo(orbit.yaw, Math.PI / 2 - 0.5) * (1 - Math.exp(-3 * delta))
    else if (run && run.time < 2.5 && handsOff) orbit.yaw += turnTo(orbit.yaw, 0) * (1 - Math.exp(-4 * delta))

    if (orbit.snap) {
      orbit.snap = false
      initialised.current = false
    }
    const fresh = !initialised.current
    initialised.current = true
    if (fresh) lookAt.current.copy(_target)
    else lookAt.current.lerp(_target, 1 - Math.exp(-LOOK_SMOOTHING * delta))

    // Bigger bodies need more room.
    const want = Math.min(MAX_DISTANCE, orbit.distance * (0.85 + 0.15 * person.size + 0.1 * person.bulk) + (run ? RUN_ROOM : 0))
    shownDistance.current += (want - shownDistance.current) * (fresh ? 1 : 1 - Math.exp(-4 * delta))

    // The boost pulls the view wide.
    const lens = state.camera
    const wide = (lens.userData.fov ?? lens.fov) + (run?.boost && !run.caught ? BOOST_FOV : 0)
    if (Math.abs(wide - lens.fov) > 0.02) {
      lens.fov += (wide - lens.fov) * (1 - Math.exp(-6 * delta))
      lens.updateProjectionMatrix()
    }

    // Spherical -> cartesian. yaw 0 puts the camera south of the player, looking north.
    const cos = Math.cos(orbit.pitch)
    const d = shownDistance.current
    const at = lookAt.current
    // A tremble as it comes close, a jolt when it hits.
    const shake = !run ? 0 : run.hit > 0 ? 0.55 * Math.exp(-5 * run.hit) : run.danger * run.danger * 0.12
    const t = state.clock.elapsedTime
    camera.position.set(
      at.x + Math.sin(orbit.yaw) * cos * d + Math.sin(t * 41) * shake,
      Math.max(0.6, at.y + Math.sin(orbit.pitch) * d + Math.sin(t * 53) * shake),
      at.z + Math.cos(orbit.yaw) * cos * d,
    )
    camera.lookAt(at)
    camera.updateMatrixWorld()
    placeLocalBubble(camera, state.size.width, state.size.height)
  })

  return null
}

export default FollowCamera
