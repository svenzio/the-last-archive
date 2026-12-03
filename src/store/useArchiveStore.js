import { create } from 'zustand'
import { EXHIBITS } from '../data/exhibitData'
import { soundEngine } from '../audio/soundEngine'

export const useArchiveStore = create((set, get) => ({
  hasEntered: false,
  isMuted: false,
  isComplete: false,
  isIndexOpen: false,
  isEpilogueOpen: false,
  recenterNonce: 0,
  selectedExhibit: null,
  hoveredExhibit: null,
  isPointerLocked: false,
  discoveredIds: [],

  enterArchive: () => {
    const { isMuted } = get()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    set({ hasEntered: true })
  },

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
    })),

  toggleIndex: () =>
    set((state) => {
      const nextOpen = !state.isIndexOpen
      return {
        isIndexOpen: nextOpen,
        selectedExhibit: nextOpen ? null : state.selectedExhibit,
        isEpilogueOpen: nextOpen ? false : state.isEpilogueOpen,
      }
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
    })
  },

  closeEpilogue: () => set({ isEpilogueOpen: false }),

  requestRecenter: () =>
    set((state) => ({
      recenterNonce: state.recenterNonce + 1,
      isIndexOpen: false,
      isEpilogueOpen: false,
      selectedExhibit: null,
    })),

  restartVisit: () =>
    set((state) => ({
      discoveredIds: [],
      isComplete: false,
      selectedExhibit: null,
      hoveredExhibit: null,
      isIndexOpen: false,
      isEpilogueOpen: false,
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
