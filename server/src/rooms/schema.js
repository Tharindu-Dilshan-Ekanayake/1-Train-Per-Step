import { schema, t } from '@colyseus/schema'

/**
 * Synced state, kept deliberately small: only what other players need to draw you.
 * Everything private (Strength, passes, boosts...) goes to its owner alone as
 * 'profile' messages, never through the shared state.
 */
export const PlayerState = schema(
  {
    name: t.string(),
    /** Their verified Boxity account id ('' for guests), so chat can be matched to them. */
    uid: t.string(),
    x: t.float32(),
    y: t.float32(),
    z: t.float32(),
    /** Heading: 0 faces south. */
    rotY: t.float32(),
    /** 'idle' | 'walk' | 'run' (on a treadmill) | 'jump' | 'fall' (caught) */
    anim: t.string(),
    /** The emote they're doing (shared/emotes.js), '' for none. */
    emote: t.string(),
    /** What their Bloxity avatar wears, as JSON `{ equipped, proportions }` ('' = base). */
    look: t.string(),
    /** How strong they are: how built the body is, and the aura round it (balance.js). */
    level: t.uint8(),
    aura: t.uint8(),
    /** On a run: the stage they're in, from 1, so the load they pull; 0 in the lobby. */
    load: t.uint8(),
    /** The pet at their side (balance PETS), '' for none. */
    pet: t.string(),
    wins: t.float64(),
    rebirths: t.float64(),
  },
  'PlayerState',
)

export const GameState = schema(
  {
    /** sessionId -> player */
    players: t.map(PlayerState),
    /** Short code for private lobbies ('' for public ones). */
    code: t.string(),
    isPrivate: t.boolean(),
  },
  'GameState',
)
