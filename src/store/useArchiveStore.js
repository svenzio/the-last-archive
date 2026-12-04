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

const CLOSED_MODALS = {
  selectedExhibit: null,
  isIndexOpen: false,
  isEpilogueOpen: false,
  isGuideOpen: false,
  isIotOpen: false,
  isCasinoOpen: false,
  isLasergameOpen: false,
  isForgeOpen: false,
  modeMenuOpen: false,
  portalQuizOpen: false,
  ending2006Open: false,
}

export const useArchiveStore = create((set, get) => ({
  hasEntered: false,
  introDone: false,
  bedroomIntroActive: false,
  introRunId: 0,
  isCinematicPlaying: false,
  cinematicStartedAt: 0,
  cinematicFadeOut: false,
  eraMode: '2046',
  chronoShiftAt: 0,
  teleportState: null,
  isMuted: false,
  isComplete: false,
  gameMode: 'story', // 'story' | 'free'
  modeMenuOpen: false,
  portalUnlocked: false,
  quizPassed: false,
  quizBestScore: 0,
  portalQuizOpen: false,
  collapsePhase: 'idle', // 'idle' | 'alert' | 'blackhole' | 'vortex' | 'respawn'
  collapseProgress: 0,
  collapseStartedAt: 0,
  collapseForcePlacement: null,
  storyCompleted: false,
  ending2006Open: false,
  ending2006StartedAt: 0,
  isIndexOpen: false,
  isEpilogueOpen: false,
  isGuideOpen: false,
  guideVoiceNonce: 0,
  isIotOpen: false,
  isCasinoOpen: false,
  isLasergameOpen: false,
  isForgeOpen: false,
  forgeGuidePayload: null,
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
    soundEngine.startCinematicScore()
    set((state) => ({
      hasEntered: true,
      introDone: false,
      bedroomIntroActive: true,
      introRunId: state.introRunId + 1,
      isCinematicPlaying: true,
      cinematicStartedAt: performance.now(),
      cinematicFadeOut: false,
    }))
  },

  setBedroomIntroActive: (active) =>
    set((state) => (state.bedroomIntroActive === active ? state : { bedroomIntroActive: active })),

  replayIntro: () => {
    const { isMuted } = get()
    soundEngine.stopCollapseAlarm()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    soundEngine.startCinematicScore()
    set((state) => ({
      ...CLOSED_MODALS,
      is404Open: false,
      hasEntered: true,
      introDone: false,
      bedroomIntroActive: true,
      introRunId: state.introRunId + 1,
      isCinematicPlaying: true,
      cinematicStartedAt: performance.now(),
      cinematicFadeOut: false,
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      teleportState: null,
      hoveredExhibit: null,
      recenterNonce: state.recenterNonce + 1,
    }))
  },

  finishCinematic: (shouldRecenter = true) => {
    narratorEngine.stop()
    soundEngine.stopCinematicScore()
    const doRecenter = shouldRecenter !== false
    set((state) => ({
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
      isCinematicPlaying: false,
      cinematicFadeOut: true,
      recenterNonce: doRecenter ? state.recenterNonce + 1 : state.recenterNonce,
    }))
    setTimeout(() => {
      set({ cinematicFadeOut: false })
    }, 600)
  },

  selectGameMode: (mode) =>
    set((state) => {
      const nextMode = mode === 'free' ? 'free' : 'story'
      if (nextMode === 'free') {
        return {
          gameMode: 'free',
          modeMenuOpen: false,
          portalUnlocked: true,
        }
      }
      return {
        gameMode: 'story',
        modeMenuOpen: false,
        eraMode: '2046',
        portalUnlocked: state.quizPassed,
      }
    }),

  openModeMenu: () =>
    set({
      ...CLOSED_MODALS,
      modeMenuOpen: true,
    }),

  closeModeMenu: () => set({ modeMenuOpen: false }),

  openPortalQuiz: () =>
    set({
      ...CLOSED_MODALS,
      portalQuizOpen: true,
    }),

  closePortalQuiz: () => set({ portalQuizOpen: false }),

  submitPortalQuiz: (scorePercent) =>
    set((state) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(scorePercent)))
      const passedNow = clampedScore >= 80
      const nextPassed = state.quizPassed || passedNow
      return {
        quizBestScore: Math.max(state.quizBestScore, clampedScore),
        quizPassed: nextPassed,
        portalUnlocked: state.gameMode === 'free' || nextPassed,
      }
    }),

  triggerRoom2Collapse: (force = false) => {
    const state = get()
    if (!force) {
      if (
        state.gameMode !== 'story' ||
        state.storyCompleted ||
        state.collapsePhase !== 'idle'
      ) {
        return false
      }
    }
    if (force && state.isCinematicPlaying) {
      narratorEngine.stop()
      soundEngine.stopCinematicScore()
    }
    set({
      ...CLOSED_MODALS,
      is404Open: false,
      hasEntered: true,
      introDone: true,
      isCinematicPlaying: false,
      teleportState: null,
      hoveredExhibit: null,
      collapsePhase: 'alert',
      collapseProgress: 0.08,
      collapseStartedAt: performance.now(),
      collapseForcePlacement: force
        ? {
            id: Date.now() + Math.random(),
            pos: [0, 1.65, -17.5],
            lookAt: [0, 2.4, -21],
          }
        : null,
    })
    return true
  },

  setCollapsePhase: (phase) =>
    set((state) => {
      const progressByPhase = {
        idle: 0,
        alert: 0.12,
        blackhole: 0.42,
        vortex: 0.74,
        respawn: 0.92,
      }
      return {
        collapsePhase: phase,
        collapseProgress: progressByPhase[phase] ?? state.collapseProgress,
        eraMode: phase === 'respawn' ? '2026' : state.eraMode,
      }
    }),

  completeCollapseRespawn: () => {
    soundEngine.stopCinematicScore()
    soundEngine.stopCollapseAlarm()
    set((state) => ({
      ...CLOSED_MODALS,
      eraMode: '2026',
      storyCompleted: true,
      portalUnlocked: true,
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      teleportState: null,
      hoveredExhibit: null,
      recenterNonce: state.recenterNonce + 1,
    }))
  },

  triggerEnding2006: () => {
    soundEngine.stopCollapseAlarm()
    soundEngine.stopCinematicScore()
    set({
      ...CLOSED_MODALS,
      is404Open: false,
      hasEntered: true,
      introDone: true,
      isCinematicPlaying: false,
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      teleportState: null,
      hoveredExhibit: null,
      ending2006Open: true,
      ending2006StartedAt: performance.now(),
    })
  },

  closeEnding2006: () => {
    soundEngine.stopCinematicScore()
    set({
      ending2006Open: false,
      ending2006StartedAt: 0,
    })
  },

  toggleEraMode: () => {
    const state = get()
    if (!state.introDone || state.isCinematicPlaying || state.teleportState) return
    const nextEra = state.eraMode === '2046' ? '2026' : '2046'
    soundEngine.playChronoShift(nextEra)
    set({
      eraMode: nextEra,
      chronoShiftAt: performance.now(),
    })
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
    set((state) => (open ? { ...CLOSED_MODALS, isIndexOpen: true } : { ...state, isIndexOpen: false })),

  toggleIndex: () =>
    set((state) => (state.isIndexOpen ? { isIndexOpen: false } : { ...CLOSED_MODALS, isIndexOpen: true })),

  setGuideOpen: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, isGuideOpen: true } : { ...state, isGuideOpen: false })),

  openGuideVoice: () =>
    set((state) => ({
      ...CLOSED_MODALS,
      isGuideOpen: true,
      guideVoiceNonce: state.guideVoiceNonce + 1,
    })),

  toggleGuide: () =>
    set((state) => (state.isGuideOpen ? { isGuideOpen: false } : { ...CLOSED_MODALS, isGuideOpen: true })),

  setIotOpen: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, isIotOpen: true } : { ...state, isIotOpen: false })),

  toggleIot: () =>
    set((state) => (state.isIotOpen ? { isIotOpen: false } : { ...CLOSED_MODALS, isIotOpen: true })),

  setCasinoOpen: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, isCasinoOpen: true } : { ...state, isCasinoOpen: false })),

  toggleCasino: () =>
    set((state) => (state.isCasinoOpen ? { isCasinoOpen: false } : { ...CLOSED_MODALS, isCasinoOpen: true })),

  setLasergameOpen: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, isLasergameOpen: true } : { ...state, isLasergameOpen: false })),

  toggleLasergame: () =>
    set((state) =>
      state.isLasergameOpen ? { isLasergameOpen: false } : { ...CLOSED_MODALS, isLasergameOpen: true },
    ),

  setForgeOpen: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, isForgeOpen: true } : { ...state, isForgeOpen: false })),

  toggleForge: () =>
    set((state) => (state.isForgeOpen ? { isForgeOpen: false } : { ...CLOSED_MODALS, isForgeOpen: true })),

  sendSynthesisToGuide: (synthesis) => {
    if (!synthesis) return
    set({
      ...CLOSED_MODALS,
      isGuideOpen: true,
      forgeGuidePayload: {
        ...synthesis,
        nonce: Date.now() + Math.random(),
      },
    })
  },

  set404Open: (open) =>
    set((state) => (open ? { ...CLOSED_MODALS, is404Open: true } : { ...state, is404Open: false })),

  startTeleport: ({ destinationLabel, targetPos, targetYaw }) => {
    const state = get()
    if (state.teleportState) return
    soundEngine.playTeleportWarp()
    set({
      ...CLOSED_MODALS,
      teleportState: {
        id: Date.now() + Math.random(),
        startedAt: performance.now(),
        destinationLabel: destinationLabel || 'ARCHIVE 2046',
        targetPos,
        targetYaw,
      },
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
      ...CLOSED_MODALS,
      isEpilogueOpen: true,
    })
  },

  closeEpilogue: () => set({ isEpilogueOpen: false }),

  requestRecenter: () =>
    set((state) => ({
      ...CLOSED_MODALS,
      recenterNonce: state.recenterNonce + 1,
    })),

  restartVisit: () =>
    set((state) => ({
      ...CLOSED_MODALS,
      discoveredIds: [],
      isComplete: false,
      introDone: true,
      isCinematicPlaying: false,
      eraMode: '2046',
      quizPassed: false,
      quizBestScore: 0,
      portalUnlocked: state.gameMode === 'free',
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      storyCompleted: false,
      teleportState: null,
      hoveredExhibit: null,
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
        ...CLOSED_MODALS,
        selectedExhibit: exhibit,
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
