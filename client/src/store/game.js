import { create } from 'zustand'

import { TUTORIAL } from '@shared/balance'
import { knobValues } from '@shared/knobs'
import { createProfile, createSession, guideDone } from '@shared/logic'

/**
 * Everything the UI renders from. Written by the network layer (profile, events) and
 * the 10 Hz game ticker (where you are, your breath) - never from a frame loop.
 *
 * Components must select narrowly (`useGame((s) => s.profile.wins)`), so a step's
 * Strength re-renders the level bar and nothing else.
 */

/** Players in one room (server/src/rooms/GameRoom.js MAX_CLIENTS). */
export const MAX_PLAYERS = 16

export const useGame = create((set) => ({
  /** Authoritative copy of the player's save, as last sent by the server. */
  profile: createProfile('local', 'Player'),
  /** Per-connection state: session start, claimed playtime rewards. */
  session: createSession(Date.now()),
  /** True once the first real profile has arrived. */
  profileLoaded: false,
  /** True once the 3D scene is up; non-essential start-up work waits for it. */
  playable: false,
  /** True once you stand in a room (or play offline): the loading screen stays until then. */
  arrived: false,

  net: {
    /** 'connecting' | 'online' | 'offline' | 'replaced' */
    mode: 'connecting',
    lobbyId: null,
    /** Short code friends join with, for private lobbies. */
    code: null,
    isPrivate: false,
    players: 1,
    maxPlayers: MAX_PLAYERS,
    message: null,
  },
  leaderboards: null,
  /** What a Boxity event may change (shared/knobs.js), as it is now. */
  knobs: knobValues(),

  /**
   * Where you are: the stage (-1 lobby), the treadmill you run on, the one you stand at, the
   * egg you're by (-1 none) and the 'stall', 'chest' or 'portal' ('' none).
   */
  zone: { stage: -1, pad: -1, near: -1, egg: -1, spot: '' },
  /** Which treadmills you may use. */
  openPads: [true],
  /** Out of breath on a run. */
  tired: false,
  /** Steps on a treadmill towards the guide's ten. */
  guideSteps: 0,

  /** Which modal panel is open: 'rebirth' | 'gifts' | 'store' | 'pets' | ... */
  panel: null,
  /** A mini game played while you train: 'menu' | 'blocks' | 'gems' | 'fruit', or null. */
  miniGame: null,

  /** The Wins just brought home: { stage, wins, total, best, upgrade, id }. */
  win: null,
  /** The chaser has you: { stage, chance, until }. */
  caught: null,
  /** An egg opening: { egg, pet, fresh, id }. */
  hatch: null,
  /** Where the wheel stops: { slot, label, id }. */
  spin: null,
  /** The rebirth just made: { count, rebirths, multiplier, treadmill }. */
  reborn: null,
  /** A short celebration banner: { text, id }. */
  toast: null,

  // --- Actions -----------------------------------------------------------------

  setProfile: (profile, session) => set((s) => ({ profile, session: session || s.session, profileLoaded: true })),
  patchProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
  setNet: (patch) => set((s) => ({ net: { ...s.net, ...patch } })),
  setKnobs: (knobs) => set({ knobs }),
  // Off the treadmill, the mini game you played on it goes too.
  setZone: (zone) => set((s) => ({ zone, miniGame: zone.pad < 0 ? null : s.miniGame })),
  setOpenPads: (openPads) => set({ openPads }),
  setTired: (tired) => set({ tired }),
  setGuideSteps: (guideSteps) => set({ guideSteps }),
  setPlayable: () => set({ playable: true }),
  setArrived: (arrived) => set({ arrived }),
  setLeaderboards: (leaderboards) => set({ leaderboards }),

  openPanel: (panel) => set({ panel }),
  closePanel: () => set({ panel: null }),
  togglePanel: (panel) => set((s) => ({ panel: s.panel === panel ? null : panel })),

  setMiniGame: (miniGame) => set({ miniGame }),
  setWin: (win) => set({ win }),
  setCaught: (caught) => set({ caught }),
  setHatch: (hatch) => set({ hatch }),
  setSpin: (spin) => set({ spin }),
  setReborn: (reborn) => set({ reborn }),
  showToast: (text) => set({ toast: { text, id: Date.now() } }),
  clearToast: () => set({ toast: null }),
}))

/** Non-reactive snapshot for timers and non-React code. */
export const getGame = () => useGame.getState()

/**
 * The guide's step for a new player, or null: when it's over, and until the save has
 * arrived - somebody who has played before mustn't be greeted as if they were new.
 */
export const guideStep = (s) => (s.profileLoaded && TUTORIAL[s.profile.tutorialStep]) || null
export const guideOver = (s) => guideDone(s.profile)
