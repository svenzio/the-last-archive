import { create } from 'zustand'
import { EXHIBITS } from '../data/exhibitData'
import { soundEngine } from '../audio/soundEngine'
import { narratorEngine } from '../ai/narratorEngine'

function computeExhibitApproach(exhibit) {
  const [ex, , ez] = exhibit.position
  let px = 0
  let pz = 3.6
  if (Math.abs(ex) > 0.5 || Math.abs(ez) > 0.5) {
    const len = Math.hypot(ex, ez) || 1
    px = ex - (ex / len) * 3.4
    pz = ez - (ez / len) * 3.4
  }
  const targetYaw = Math.atan2(-(ex - px), -(ez - pz))
  return {
    targetPos: [px, 1.15, pz],
    targetYaw,
  }
}

export const useArchiveStore = create((set, get) => ({
  hasEntered: false,
  isCinematicPlaying: false,
  cinematicStartedAt: 0,
  cinematicFadeOut: false,
  teleportState: null,
  isMuted: false,
  isComplete: false,
  isIndexOpen: false,
  isEpilogueOpen: false,
  isGuideOpen: false,
  guideVoiceNonce: 0,
  isIotOpen: false,
  isCasinoOpen: false,
  isLasergameOpen: false,
  is404Open: false,
  recenterNonce: 0,
  selectedExhibit: null,
  hoveredExhibit: null,
  isPointerLocked: false,
  discoveredIds: [],

  enterArchive: () => {
    const { isMuted } = get()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    soundEngine.playTimeWarp()
    soundEngine.startCinematicScore()
    set({
      hasEntered: true,
      isCinematicPlaying: true,
      cinematicStartedAt: performance.now(),
      cinematicFadeOut: false,
    })
  },

  replayIntro: () => {
    const { isMuted } = get()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    soundEngine.playTimeWarp()
    soundEngine.startCinematicScore()
    set((state) => ({
      hasEntered: true,
      isCinematicPlaying: true,
      cinematicStartedAt: performance.now(),
      cinematicFadeOut: false,
      teleportState: null,
      isIndexOpen: false,
      isEpilogueOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isCasinoOpen: false,
      isLasergameOpen: false,
      selectedExhibit: null,
      recenterNonce: state.recenterNonce + 1,
    }))
  },

  finishCinematic: () => {
    narratorEngine.stop()
    soundEngine.stopCinematicScore()
    set({ isCinematicPlaying: false, cinematicFadeOut: true })
    setTimeout(() => {
      set({ cinematicFadeOut: false })
    }, 650)
  },

  setMuted: (muted) => {
    const nextMuted = Boolean(muted)
    soundEngine.setMuted(nextMuted)
    narratorEngine.setMuted(nextMuted)
    set({ isMuted: nextMuted })
  },

  toggleMute: () => {
    const nextMuted = !get().isMuted
    soundEngine.setMuted(nextMuted)
    narratorEngine.setMuted(nextMuted)
    set({ isMuted: nextMuted })
  },

  setIndexOpen: (open) =>
    set((state) => ({
      isIndexOpen: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isGuideOpen: open ? false : state.isGuideOpen,
      isIotOpen: open ? false : state.isIotOpen,
      isCasinoOpen: open ? false : state.isCasinoOpen,
      isLasergameOpen: open ? false : state.isLasergameOpen,
    })),

  toggleIndex: () =>
    set((state) => {
      const nextOpen = !state.isIndexOpen
      return {
        isIndexOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
        isGuideOpen: nextOpen ? false : state.isGuideOpen,
        isIotOpen: nextOpen ? false : state.isIotOpen,
        isCasinoOpen: nextOpen ? false : state.isCasinoOpen,
        isLasergameOpen: nextOpen ? false : state.isLasergameOpen,
      }
    }),

  setGuideOpen: (open) =>
    set((state) => ({
      isGuideOpen: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isIndexOpen: open ? false : state.isIndexOpen,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isIotOpen: open ? false : state.isIotOpen,
      isCasinoOpen: open ? false : state.isCasinoOpen,
      isLasergameOpen: open ? false : state.isLasergameOpen,
    })),

  openGuideVoice: () =>
    set((state) => ({
      isGuideOpen: true,
      guideVoiceNonce: state.guideVoiceNonce + 1,
      selectedExhibit: null,
      isIndexOpen: false,
      isEpilogueOpen: false,
      isIotOpen: false,
      isCasinoOpen: false,
      isLasergameOpen: false,
    })),

  toggleGuide: () =>
    set((state) => {
      const nextOpen = !state.isGuideOpen
      return {
        isGuideOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isIndexOpen: nextOpen ? false : state.isIndexOpen,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
        isIotOpen: nextOpen ? false : state.isIotOpen,
        isCasinoOpen: nextOpen ? false : state.isCasinoOpen,
        isLasergameOpen: nextOpen ? false : state.isLasergameOpen,
      }
    }),

  setIotOpen: (open) =>
    set((state) => ({
      isIotOpen: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isIndexOpen: open ? false : state.isIndexOpen,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isGuideOpen: open ? false : state.isGuideOpen,
      isCasinoOpen: open ? false : state.isCasinoOpen,
      isLasergameOpen: open ? false : state.isLasergameOpen,
    })),

  toggleIot: () =>
    set((state) => {
      const nextOpen = !state.isIotOpen
      return {
        isIotOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isIndexOpen: nextOpen ? false : state.isIndexOpen,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
        isGuideOpen: nextOpen ? false : state.isGuideOpen,
        isCasinoOpen: nextOpen ? false : state.isCasinoOpen,
        isLasergameOpen: nextOpen ? false : state.isLasergameOpen,
      }
    }),

  setCasinoOpen: (open) =>
    set((state) => ({
      isCasinoOpen: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isIndexOpen: open ? false : state.isIndexOpen,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isGuideOpen: open ? false : state.isGuideOpen,
      isIotOpen: open ? false : state.isIotOpen,
      isLasergameOpen: open ? false : state.isLasergameOpen,
    })),

  toggleCasino: () =>
    set((state) => {
      const nextOpen = !state.isCasinoOpen
      return {
        isCasinoOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isIndexOpen: nextOpen ? false : state.isIndexOpen,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
        isGuideOpen: nextOpen ? false : state.isGuideOpen,
        isIotOpen: nextOpen ? false : state.isIotOpen,
        isLasergameOpen: nextOpen ? false : state.isLasergameOpen,
      }
    }),

  setLasergameOpen: (open) =>
    set((state) => ({
      isLasergameOpen: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isIndexOpen: open ? false : state.isIndexOpen,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isGuideOpen: open ? false : state.isGuideOpen,
      isIotOpen: open ? false : state.isIotOpen,
      isCasinoOpen: open ? false : state.isCasinoOpen,
    })),

  toggleLasergame: () =>
    set((state) => {
      const nextOpen = !state.isLasergameOpen
      return {
        isLasergameOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isIndexOpen: nextOpen ? false : state.isIndexOpen,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
        isGuideOpen: nextOpen ? false : state.isGuideOpen,
        isIotOpen: nextOpen ? false : state.isIotOpen,
        isCasinoOpen: nextOpen ? false : state.isCasinoOpen,
      }
    }),

  set404Open: (open) =>
    set((state) => ({
      is404Open: Boolean(open),
      selectedExhibit: open ? null : state.selectedExhibit,
      isIndexOpen: open ? false : state.isIndexOpen,
      isEpilogueOpen: open ? false : state.isEpilogueOpen,
      isGuideOpen: open ? false : state.isGuideOpen,
      isIotOpen: open ? false : state.isIotOpen,
      isCasinoOpen: open ? false : state.isCasinoOpen,
      isLasergameOpen: open ? false : state.isLasergameOpen,
    })),

  startTeleport: ({ destinationLabel, targetPos, targetYaw }) => {
    const state = get()
    if (state.teleportState) return
    soundEngine.playTeleportWarp()
    set({
      teleportState: {
        id: Date.now() + Math.random(),
        startedAt: performance.now(),
        destinationLabel: destinationLabel || 'ARCHIVE 2046',
        targetPos,
        targetYaw,
      },
      isCasinoOpen: false,
      isLasergameOpen: false,
      isIndexOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isEpilogueOpen: false,
      selectedExhibit: null,
      hoveredExhibit: null,
    })
  },

  finishTeleport: () => set({ teleportState: null }),

  teleportToExhibit: (exhibit) => {
    if (!exhibit) return
    const { targetPos, targetYaw } = computeExhibitApproach(exhibit)
    get().startTeleport({
      destinationLabel: `${exhibit.title.toUpperCase()} (${exhibit.year})`,
      targetPos,
      targetYaw,
    })
  },

  focusExhibit: (exhibit) => {
    get().teleportToExhibit(exhibit)
  },

  openEpilogue: () => {
    const state = get()
    if (state.hasEntered) {
      soundEngine.playEpilogueChord()
    }
    set({
      isEpilogueOpen: true,
      selectedExhibit: null,
      isIndexOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isCasinoOpen: false,
      isLasergameOpen: false,
    })
  },

  closeEpilogue: () => set({ isEpilogueOpen: false }),

  requestRecenter: () =>
    set((state) => ({
      recenterNonce: state.recenterNonce + 1,
      isIndexOpen: false,
      isEpilogueOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isCasinoOpen: false,
      isLasergameOpen: false,
      selectedExhibit: null,
    })),

  restartVisit: () =>
    set((state) => ({
      discoveredIds: [],
      isComplete: false,
      isCinematicPlaying: false,
      teleportState: null,
      selectedExhibit: null,
      hoveredExhibit: null,
      isIndexOpen: false,
      isEpilogueOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isCasinoOpen: false,
      isLasergameOpen: false,
      recenterNonce: state.recenterNonce + 1,
    })),

  selectExhibit: (exhibit) =>
    set((state) => {
      if (!exhibit) return { selectedExhibit: null }

      const alreadyDiscovered = state.discoveredIds.includes(exhibit.id)
      const nextDiscovered = alreadyDiscovered
        ? state.discoveredIds
        : [...state.discoveredIds, exhibit.id]
      const nextComplete = nextDiscovered.length >= EXHIBITS.length

      if (state.hasEntered) {
        soundEngine.playOpenArchive()
        if (!state.isComplete && nextComplete) {
          soundEngine.playArchiveComplete()
        }
      }

      return {
        selectedExhibit: exhibit,
        isIndexOpen: false,
        isEpilogueOpen: false,
        isGuideOpen: false,
        isIotOpen: false,
        isCasinoOpen: false,
        isLasergameOpen: false,
        discoveredIds: nextDiscovered,
        isComplete: nextComplete,
      }
    }),

  clearSelectedExhibit: () => set({ selectedExhibit: null }),
  setHoveredExhibit: (exhibit) => set({ hoveredExhibit: exhibit }),
  setPointerLocked: (locked) => set({ isPointerLocked: locked }),
}))

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__ARCHIVE_STORE__ = useArchiveStore
}
