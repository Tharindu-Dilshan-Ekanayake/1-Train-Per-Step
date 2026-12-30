import { useEffect, useLayoutEffect, useRef } from 'react'

import { getQuality } from '../../store/quality'
import { disposeAvatar, loadAvatar } from './avatar'
import { isPlaying, takeTurn } from './turns'
import { disembody, dress, embody, people, setDressed } from './persons'

/**
 * One player's body: a plain one at once, their own Bloxity avatar as soon as it has loaded.
 * One that can't be loaded just leaves the plain one there.
 *
 * @param {{ person: object, equipped?: object, local?: boolean, onReady?: () => void }} props
 */
export function Body({ person, equipped, local = false, onReady }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const group = ref.current
    group.add(embody(person))
    people.add(person)
    return () => {
      people.delete(person)
      disembody(person)
    }
  }, [person])

  useEffect(() => {
    let cancelled = false
    setDressed(person, false)
    let done = () => {}
    const load = () =>
      loadAvatar({ equipped, local, atlas: getQuality().avatarTexture, gently: isPlaying })
        .then((avatar) => {
          if (!avatar) return
          if (cancelled || !person.mesh) disposeAvatar(avatar)
          else dress(person, avatar)
        })
        .catch((err) => console.warn('[avatar] unavailable, showing a plain one', err))
        .finally(() => {
          if (cancelled) return
          setDressed(person, true)
          done()
          onReady?.()
        })
    // You first; the others when it's their turn.
    if (local) load()
    else done = takeTurn(person, load)
    return () => {
      cancelled = true
      done()
    }
  }, [person, equipped, local, onReady])

  return <group ref={ref} />
}

export default Body
