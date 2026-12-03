import { create } from 'zustand'
import { EXHIBITS } from '../data/exhibitData'
import { soundEngine } from '../audio/soundEngine'

export const useArchiveStore = create((set, get) => ({
  hasEntered: false,
  isCinematicPlaying: false,
  isMuted: false,
  isComplete: false,
  isIndexOpen: false,
  isEpilogueOpen: false,
  isGuideOpen: false,
  isIotOpen: false,
  isCasinoOpen: false,
  isLasergameOpen: false,
  is404Open: false,
  recenterNonce: 0,
  focusTarget: null,
  selectedExhibit: null,
  hoveredExhibit: null,
  isPointerLocked: false,
  discoveredIds: [],

  enterArchive: () => {
    const { isMuted } = get()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    soundEngine.playTimeWarp()
    set({ hasEntered: true, isCinematicPlaying: true })
  },

  finishCinematic: () => set({ isCinematicPlaying: false }),

  setMuted: (muted) => {
    const nextMuted = Boolean(muted)
    soundEngine.setMuted(nextMuted)
    set({ isMuted: nextMuted })
  },

  toggleMute: () => {
    const nextMuted = !get().isMuted
    soundEngine.setMuted(nextMuted)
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

  focusExhibit: (exhibit) =>
    set({
      focusTarget: { exhibit, nonce: Date.now() },
      isCasinoOpen: false,
      isLasergameOpen: false,
      isIndexOpen: false,
      isGuideOpen: false,
      isIotOpen: false,
      isEpilogueOpen: false,
      selectedExhibit: null,
    }),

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
