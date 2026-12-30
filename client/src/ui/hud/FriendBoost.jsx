import { useEffect, useState } from 'react'

import { friendBoost } from '@shared/logic'

import { getInviteLink, useFriends } from '../../bloxity/services'
import { actions } from '../../net/actions'
import { guideOver, useGame } from '../../store/game'
import { ChunkyButton, Label } from './parts'
import { COLORS, u, um } from './style'

/** Strength for having Boxity friends in the room, and a link to get them here. */
export function FriendBoost() {
  const friends = useFriends()
  const lobbyId = useGame((s) => s.net.lobbyId)
  const boost = useGame((s) => Math.round(friendBoost(s.session) * 100))
  const shown = useGame((s) => s.zone.stage < 0 && guideOver(s))
  const training = useGame((s) => s.zone.pad >= 0)
  const [copied, setCopied] = useState(false)

  // The room works out which of them are in it.
  useEffect(() => {
    if (friends?.length) actions.friends(friends.map((f) => f._id).filter(Boolean))
  }, [friends, lobbyId])
  useEffect(() => {
    if (!copied) return undefined
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])

  if (!shown) return null
  const invite = async () => {
    const link = getInviteLink() ?? window.location.href
    try {
      if (navigator.share) await navigator.share({ title: '+1 Train Per Step', url: link })
      else {
        await navigator.clipboard.writeText(link)
        setCopied(true)
      }
    } catch {
      // Closed without sharing, or not allowed to copy: nothing to do about it.
    }
  }
  return (
    <div className={`hud-friends pointer-events-none absolute flex items-center ${training ? 'portrait:hidden' : ''}`} style={{ gap: u(14) }}>
      <Label size={38} min={12}>
        Friend Boost:
      </Label>
      <Label size={38} min={12} fill="#6dff4a">
        {copied ? 'Link copied!' : `${boost}%`}
      </Label>
      <ChunkyButton onClick={invite} title="Invite friends" face={COLORS.green} style={{ width: um(42, 22), height: um(42, 22) }}>
        <Label size={36} min={15}>
          +
        </Label>
      </ChunkyButton>
    </div>
  )
}
