import { create } from 'zustand'
import { EXHIBITS } from '../data/exhibitData'
import { soundEngine } from '../audio/soundEngine'
import { narratorEngine } from '../ai/narratorEngine'

function computeExhibitApproach(exhibit) {
  const [ex, , ez] = exhibit.position
  let px = 0
  let pz = 3.6
  if (Math.abs(ex) > 1.5) {
    // Galerie à 2 rangées : approche proprement face au socle depuis l'allée centrale
    px = ex > 0 ? ex - 2.65 : ex + 2.65
    pz = ez + 0.35
  } else if (Math.abs(ex) > 0.5 || Math.abs(ez) > 0.5) {
    const len = Math.hypot(ex, ez) || 1
    px = ex - (ex / len) * 3.0
    pz = ez - (ez / len) * 3.0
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
  tutorialOpen: false,
  ending2006Open: false,
  relief2026Open: false,
}

export const useArchiveStore = create((set, get) => ({
  hasStarted: false,
  hasEntered: false,
  introDone: false,
  bedroomIntroActive: false,
  introRunId: 0,
  isCinematicPlaying: false,
  cinematicStartedAt: 0,
  cinematicFadeOut: false,
  eraMode: '2046', // '2046' (Musée du Futur) | '2006' (Musée Ancien) | '2026' (Retour chez soi)
  chronoShiftAt: 0,
  teleportState: null,
  isMuted: false,
  isComplete: false,
  gameMode: 'story', // 'story' | 'free'
  modeMenuOpen: false,
  portalUnlocked: false,
  quizStage: '2046', // '2046' (QCM 1 Futur) | '2006' (QCM 2 Rétro)
  quizPassed: false,
  quiz1Passed: false,
  quiz2Passed: false,
  quizBestScore: 0,
  quiz1BestScore: 0,
  quiz2BestScore: 0,
  portalQuizOpen: false,
  tutorialOpen: false,
  tutorialHintDismissed: false,
  collapsePhase: 'idle', // 'idle' | 'alert' | 'blackhole' | 'vortex' | 'respawn'
  collapseProgress: 0,
  collapseStartedAt: 0,
  collapseForcePlacement: null,
  storyCompleted: false,
  relief2026Open: false,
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

  startStoryMode: () => {
    const { isMuted } = get()
    soundEngine.resume()
    soundEngine.stopCollapseAlarm()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    soundEngine.startCinematicScore()
    set((state) => ({
      ...CLOSED_MODALS,
      is404Open: false,
      hasStarted: true,
      hasEntered: true,
      introDone: false,
      bedroomIntroActive: true,
      tutorialHintDismissed: false,
      introRunId: state.introRunId + 1,
      isCinematicPlaying: true,
      cinematicStartedAt: performance.now(),
      cinematicFadeOut: false,
      gameMode: 'story',
      eraMode: '2046',
      quizStage: '2046',
      quizPassed: false,
      quiz1Passed: false,
      quiz2Passed: false,
      portalUnlocked: false,
      storyCompleted: false,
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      teleportState: null,
      hoveredExhibit: null,
    }))
  },

  startFreeMode: () => {
    const { isMuted } = get()
    soundEngine.resume()
    soundEngine.stopCollapseAlarm()
    soundEngine.stopCinematicScore()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    set((state) => ({
      ...CLOSED_MODALS,
      is404Open: false,
      hasStarted: true,
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
      isCinematicPlaying: false,
      cinematicFadeOut: false,
      tutorialHintDismissed: false,
      gameMode: 'free',
      eraMode: '2046',
      quizStage: '2046',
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

  returnToLanding: () => {
    narratorEngine.stop()
    soundEngine.stopCollapseAlarm()
    soundEngine.stopCinematicScore()
    set((state) => ({
      ...CLOSED_MODALS,
      is404Open: false,
      hasStarted: false,
      hasEntered: false,
      introDone: false,
      bedroomIntroActive: false,
      isCinematicPlaying: false,
      cinematicFadeOut: false,
      gameMode: 'story',
      eraMode: '2046',
      quizStage: '2046',
      quizPassed: false,
      quiz1Passed: false,
      quiz2Passed: false,
      quizBestScore: 0,
      quiz1BestScore: 0,
      quiz2BestScore: 0,
      portalUnlocked: false,
      storyCompleted: false,
      discoveredIds: [],
      isComplete: false,
      tutorialHintDismissed: false,
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      teleportState: null,
      hoveredExhibit: null,
      recenterNonce: state.recenterNonce + 1,
    }))
  },

  enterFreeVisitFromEnding: () => {
    soundEngine.resume()
    set((state) => ({
      ...CLOSED_MODALS,
      hasStarted: true,
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
      isCinematicPlaying: false,
      gameMode: 'free',
      eraMode: '2046',
      quizStage: '2046',
      portalUnlocked: true,
      storyCompleted: true,
      relief2026Open: false,
      recenterNonce: state.recenterNonce + 1,
    }))
  },

  enterArchive: () => {
    get().startStoryMode()
  },

  setBedroomIntroActive: (active) =>
    set((state) => (state.bedroomIntroActive === active ? state : { bedroomIntroActive: active })),

  replayIntro: () => {
    const { isMuted } = get()
    soundEngine.resume()
    soundEngine.stopCollapseAlarm()
    soundEngine.start()
    soundEngine.setMuted(isMuted)
    narratorEngine.setMuted(isMuted)
    soundEngine.startCinematicScore()
    set((state) => ({
      ...CLOSED_MODALS,
      is404Open: false,
      hasStarted: true,
      hasEntered: true,
      introDone: false,
      bedroomIntroActive: true,
      tutorialHintDismissed: false,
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
      hasStarted: true,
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
        eraMode: state.eraMode === '2006' ? '2006' : '2046',
        quizStage: state.eraMode === '2006' ? '2006' : '2046',
        portalUnlocked: state.quiz1Passed,
      }
    }),

  openModeMenu: () =>
    set({
      ...CLOSED_MODALS,
      modeMenuOpen: true,
    }),

  closeModeMenu: () => set({ modeMenuOpen: false }),

  openPortalQuiz: (forcedStage) =>
    set((state) => {
      const nextStage =
        forcedStage === '2006' || forcedStage === '2046'
          ? forcedStage
          : state.eraMode === '2006'
            ? '2006'
            : '2046'
      return {
        ...CLOSED_MODALS,
        quizStage: nextStage,
        portalQuizOpen: true,
      }
    }),

  closePortalQuiz: () => set({ portalQuizOpen: false }),

  openTutorial: () =>
    set({
      ...CLOSED_MODALS,
      tutorialOpen: true,
      tutorialHintDismissed: true,
    }),

  closeTutorial: () => set({ tutorialOpen: false }),

  toggleTutorial: () =>
    set((state) =>
      state.tutorialOpen
        ? { tutorialOpen: false }
        : {
            ...CLOSED_MODALS,
            tutorialOpen: true,
            tutorialHintDismissed: true,
          },
    ),

  dismissTutorialHint: () =>
    set((state) => (state.tutorialHintDismissed ? state : { tutorialHintDismissed: true })),

  submitPortalQuiz: (scorePercent, explicitStage) =>
    set((state) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(scorePercent)))
      const passedNow = clampedScore >= 80
      const stage =
        explicitStage === '2006' || explicitStage === '2046'
          ? explicitStage
          : state.quizStage || (state.eraMode === '2006' ? '2006' : '2046')

      if (stage === '2006') {
        const nextQ2 = state.quiz2Passed || passedNow
        const bothDone = nextQ2 && (state.quiz1Passed || state.gameMode === 'story')
        return {
          quiz2BestScore: Math.max(state.quiz2BestScore, clampedScore),
          quiz2Passed: nextQ2,
          quizPassed: state.quiz1Passed || nextQ2,
          quizBestScore: Math.max(state.quizBestScore, clampedScore),
          portalUnlocked: state.gameMode === 'free' || state.quiz1Passed || nextQ2,
          ...(passedNow && bothDone
            ? {
                storyCompleted: true,
                eraMode: '2026',
                portalQuizOpen: false,
                relief2026Open: true,
              }
            : {}),
        }
      }

      const nextQ1 = state.quiz1Passed || passedNow
      return {
        quiz1BestScore: Math.max(state.quiz1BestScore, clampedScore),
        quizBestScore: Math.max(state.quizBestScore, clampedScore),
        quiz1Passed: nextQ1,
        quizPassed: nextQ1,
        portalUnlocked: state.gameMode === 'free' || nextQ1,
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
      hasStarted: true,
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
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
        eraMode: phase === 'respawn' ? '2006' : state.eraMode,
      }
    }),

  completeCollapseRespawn: () => {
    soundEngine.stopCinematicScore()
    soundEngine.stopCollapseAlarm()
    set((state) => ({
      ...CLOSED_MODALS,
      eraMode: '2006',
      quizStage: '2006',
      portalUnlocked: state.gameMode === 'free',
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
      hasStarted: true,
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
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
    const nextEra = state.eraMode === '2046' ? '2006' : '2046'
    soundEngine.playChronoShift(nextEra === '2006' ? '2026' : '2046')
    set({
      eraMode: nextEra,
      quizStage: nextEra === '2006' ? '2006' : '2046',
      chronoShiftAt: performance.now(),
      hoveredExhibit: null,
    })
  },

  setEraMode: (targetEra) => {
    const state = get()
    const nextEra = targetEra === '2006' ? '2006' : '2046'
    if (state.eraMode === nextEra) return
    soundEngine.playChronoShift(nextEra === '2006' ? '2026' : '2046')
    set({
      eraMode: nextEra,
      quizStage: nextEra,
      chronoShiftAt: performance.now(),
      hoveredExhibit: null,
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
      hasStarted: true,
      hasEntered: true,
      introDone: true,
      bedroomIntroActive: false,
      isCinematicPlaying: false,
      eraMode: '2046',
      quizStage: '2046',
      quizPassed: false,
      quiz1Passed: false,
      quiz2Passed: false,
      quizBestScore: 0,
      quiz1BestScore: 0,
      quiz2BestScore: 0,
      portalUnlocked: state.gameMode === 'free',
      collapsePhase: 'idle',
      collapseProgress: 0,
      collapseStartedAt: 0,
      collapseForcePlacement: null,
      storyCompleted: false,
      relief2026Open: false,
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
      const futureDoneCount = EXHIBITS.filter((ex) => nextDiscovered.includes(ex.id)).length
      const nextComplete = futureDoneCount >= EXHIBITS.length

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
