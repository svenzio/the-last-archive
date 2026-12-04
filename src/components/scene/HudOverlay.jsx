import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'
import { narratorEngine } from '../../ai/narratorEngine'
import { QuestTracker } from '../ui/QuestTracker'
import { renderMetrics } from './playerPoseBridge'

// Mini-moniteur éco-conception & WebGL live (activé via [G] ou Index [Tab]) — 0 setState dans useFrame, MÀJ DOM refs 250 ms
function TechEcoBadge({ onClose }) {
  const callsValRef = useRef(null)
  const fpsValRef = useRef(null)

  useEffect(() => {
    const syncDom = () => {
      const glCalls = renderMetrics.gl?.info?.render?.calls ?? 0
      if (glCalls > 0) {
        renderMetrics.calls = glCalls
      }
      const calls = Math.max(0, Math.round(renderMetrics.calls || 0))
      const fps = Math.max(0, Math.round(renderMetrics.fps || 0))
      if (callsValRef.current) {
        callsValRef.current.textContent = `${calls} / 96`
        callsValRef.current.classList.toggle('hud-tech-eco__val--ok', calls < 96)
        callsValRef.current.classList.toggle('hud-tech-eco__val--warn', calls >= 96)
      }
      if (fpsValRef.current) {
        fpsValRef.current.textContent = `${fps}`
      }
    }

    syncDom()
    const timer = window.setInterval(syncDom, 250)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <aside
      className="hud-tech-eco"
      aria-label="Badge technique et éco-conception live"
      data-testid="tech-eco-overlay"
    >
      <div className="hud-tech-eco__head">
        <span className="hud-tech-eco__dot" aria-hidden="true" />
        <span className="hud-tech-eco__title">TÉLÉMÉTRIE ÉCO-TECH [G]</span>
        <button
          type="button"
          className="hud-tech-eco__close"
          onClick={onClose}
          aria-label="Masquer le badge technique (touche G)"
        >
          ×
        </button>
      </div>
      <div className="hud-tech-eco__row">
        <span>WEBGL DRAW CALLS :</span>
        <strong ref={callsValRef} className="hud-tech-eco__val hud-tech-eco__val--ok">
          0 / 96
        </strong>
      </div>
      <div className="hud-tech-eco__row">
        <span>FPS :</span>
        <strong ref={fpsValRef} className="hud-tech-eco__val">
          60
        </strong>
      </div>
      <div className="hud-tech-eco__mode">
        MODE : 100 % OFFLINE PWA · BUDGET 0 € · 0 ALLOC/FRAME
      </div>
    </aside>
  )
}

export function HudOverlay() {
  const [holoAudioOn, setHoloAudioOn] = useState(false)
  const hasStarted = useArchiveStore((state) => state.hasStarted)
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const introDone = useArchiveStore((state) => state.introDone)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const teleportState = useArchiveStore((state) => state.teleportState)
  const isMuted = useArchiveStore((state) => state.isMuted)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const gameMode = useArchiveStore((state) => state.gameMode)
  const quiz1Passed = useArchiveStore((state) => state.quiz1Passed)
  const quiz2Passed = useArchiveStore((state) => state.quiz2Passed)
  const storyCompleted = useArchiveStore((state) => state.storyCompleted)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const modeMenuOpen = useArchiveStore((state) => state.modeMenuOpen)
  const portalQuizOpen = useArchiveStore((state) => state.portalQuizOpen)
  const tutorialOpen = useArchiveStore((state) => state.tutorialOpen)
  const tutorialHintDismissed = useArchiveStore((state) => state.tutorialHintDismissed)
  const techOverlayOpen = useArchiveStore((state) => state.techOverlayOpen)
  const toggleTechOverlay = useArchiveStore((state) => state.toggleTechOverlay)
  const relief2026Open = useArchiveStore((state) => state.relief2026Open)
  const ending2006Open = useArchiveStore((state) => state.ending2006Open)
  const isComplete = useArchiveStore((state) => state.isComplete)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const isForgeOpen = useArchiveStore((state) => state.isForgeOpen)
  const greenSkillOpen = useArchiveStore((state) => state.greenSkillOpen)
  const is404Open = useArchiveStore((state) => state.is404Open)
  const isPointerLocked = useArchiveStore((state) => state.isPointerLocked)
  const hoveredExhibit = useArchiveStore((state) => state.hoveredExhibit)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const clearSelectedExhibit = useArchiveStore((state) => state.clearSelectedExhibit)
  const toggleMute = useArchiveStore((state) => state.toggleMute)
  const toggleEraMode = useArchiveStore((state) => state.toggleEraMode)
  const toggleIndex = useArchiveStore((state) => state.toggleIndex)
  const toggleGuide = useArchiveStore((state) => state.toggleGuide)
  const openGuideVoice = useArchiveStore((state) => state.openGuideVoice)
  const toggleIot = useArchiveStore((state) => state.toggleIot)
  const toggleCasino = useArchiveStore((state) => state.toggleCasino)
  const toggleLasergame = useArchiveStore((state) => state.toggleLasergame)
  const toggleForge = useArchiveStore((state) => state.toggleForge)
  const openModeMenu = useArchiveStore((state) => state.openModeMenu)
  const openPortalQuiz = useArchiveStore((state) => state.openPortalQuiz)
  const openTutorial = useArchiveStore((state) => state.openTutorial)
  const dismissTutorialHint = useArchiveStore((state) => state.dismissTutorialHint)

  // Auto-fermeture du mini-bandeau d'accueil après 12 secondes d'exploration
  useEffect(() => {
    if (!introDone || isCinematicPlaying || tutorialHintDismissed || collapsePhase !== 'idle') {
      return undefined
    }
    const timer = window.setTimeout(() => {
      dismissTutorialHint()
    }, 12_000)
    return () => window.clearTimeout(timer)
  }, [introDone, isCinematicPlaying, tutorialHintDismissed, collapsePhase, dismissTutorialHint])

  // Raccourcis clavier globaux : H (Aide), Q (QCM), M (Son), Tab (Index), I (Guide IA), V (Vocal), T (IoT), C (Bluff), L (Dédale), F (Forge), X (Chrono-Shift)
  useEffect(() => {
    const onKeyDown = (event) => {
      const state = useArchiveStore.getState()
      if (
        !state.hasStarted ||
        !state.introDone ||
        state.isCinematicPlaying ||
        state.teleportState ||
        state.collapsePhase !== 'idle' ||
        state.relief2026Open ||
        state.ending2006Open ||
        state.is404Open
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      // Ne jamais intercepter les touches pendant la saisie dans un champ texte
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }

      if (event.code === 'KeyG' || event.key === 'g' || event.key === 'G') {
        event.preventDefault()
        state.toggleTechOverlay()
      } else if (event.code === 'KeyH' || event.key === 'h' || event.key === 'H') {
        event.preventDefault()
        state.toggleTutorial()
      } else if (event.code === 'KeyQ') {
        event.preventDefault()
        if (state.portalQuizOpen) {
          state.closePortalQuiz()
        } else {
          state.openPortalQuiz()
        }
      } else if (event.code === 'KeyM' || event.key === 'm' || event.key === 'M') {
        state.toggleMute()
      } else if (event.code === 'Tab' || event.key === 'Tab') {
        event.preventDefault()
        state.toggleIndex()
      } else if (event.code === 'KeyI' || event.key === 'i' || event.key === 'I') {
        event.preventDefault()
        state.toggleGuide()
      } else if (event.code === 'KeyV' || event.key === 'v' || event.key === 'V') {
        event.preventDefault()
        state.openGuideVoice()
      } else if (event.code === 'KeyT' || event.key === 't' || event.key === 'T') {
        event.preventDefault()
        state.toggleIot()
      } else if (event.code === 'KeyC' || event.key === 'c' || event.key === 'C') {
        event.preventDefault()
        state.toggleCasino()
      } else if (event.code === 'KeyL' || event.key === 'l' || event.key === 'L') {
        event.preventDefault()
        state.toggleLasergame()
      } else if (event.code === 'KeyF' || event.key === 'f' || event.key === 'F') {
        event.preventDefault()
        state.toggleForge()
      } else if (event.code === 'KeyX' || event.key === 'x' || event.key === 'X') {
        const modalOpen =
          Boolean(state.selectedExhibit && state.selectedExhibit.era === '2006') ||
          state.isIndexOpen ||
          state.isEpilogueOpen ||
          state.isGuideOpen ||
          state.isIotOpen ||
          state.isCasinoOpen ||
          state.isLasergameOpen ||
          state.isForgeOpen ||
          state.greenSkillOpen ||
          state.modeMenuOpen ||
          state.portalQuizOpen ||
          state.tutorialOpen
        if (!modalOpen) {
          event.preventDefault()
          state.toggleEraMode()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (
    !hasStarted ||
    !hasEntered ||
    isCinematicPlaying ||
    teleportState ||
    collapsePhase !== 'idle' ||
    Boolean(selectedExhibit && selectedExhibit.era === '2006') ||
    isIndexOpen ||
    isEpilogueOpen ||
    isGuideOpen ||
    isIotOpen ||
    isCasinoOpen ||
    isLasergameOpen ||
    isForgeOpen ||
    greenSkillOpen ||
    modeMenuOpen ||
    portalQuizOpen ||
    tutorialOpen ||
    relief2026Open ||
    ending2006Open ||
    is404Open
  ) {
    return null
  }

  const isRetro2006 = eraMode === '2006'
  const activeHolo3D =
    selectedExhibit && selectedExhibit.era !== '2006' && !isRetro2006 ? selectedExhibit : null
  const activeHoloIdx = activeHolo3D
    ? EXHIBITS.findIndex((ex) => ex.id === activeHolo3D.id)
    : -1
  const nextHoloExhibit =
    activeHoloIdx >= 0 ? EXHIBITS[(activeHoloIdx + 1) % EXHIBITS.length] : EXHIBITS[0]

  const handleCloseHolo3D = () => {
    narratorEngine.stop()
    setHoloAudioOn(false)
    clearSelectedExhibit()
  }

  const handleNextHolo3D = () => {
    narratorEngine.stop()
    setHoloAudioOn(false)
    selectExhibit(nextHoloExhibit)
  }

  const handleToggleHoloAudio = () => {
    if (!activeHolo3D) return
    if (holoAudioOn) {
      narratorEngine.stop()
      setHoloAudioOn(false)
    } else {
      setHoloAudioOn(true)
      narratorEngine.speak(
        `${activeHolo3D.title}, ${activeHolo3D.year}. ${activeHolo3D.description} ${activeHolo3D.humanImpact || ''}`,
        () => setHoloAudioOn(false),
      )
    }
  }
  const activeExhibits = isRetro2006 ? RETRO_EXHIBITS : EXHIBITS
  const totalExhibits = activeExhibits.length
  const discoveredCount = activeExhibits.filter((ex) => discoveredIds.includes(ex.id)).length
  const memoryStability = Math.min(100, Math.round(20 + (discoveredCount / totalExhibits) * 80))
  const memoryTone =
    memoryStability >= 100
      ? 'hud-memory__fill--stable'
      : memoryStability >= 65
        ? 'hud-memory__fill--recovering'
        : 'hud-memory__fill--fragile'
  const isHoveredDiscovered = hoveredExhibit ? discoveredIds.includes(hoveredExhibit.id) : false

  const stopAnd = (fn) => (event) => {
    event.stopPropagation()
    fn()
  }

  const objectiveText =
    gameMode === 'free'
      ? isRetro2006
        ? 'VISITE LIBRE — MUSÉE ANCIEN (2006) · TOUCHE [X] POUR PASSER EN 2046'
        : 'VISITE LIBRE — MUSÉE DU FUTUR (2046) · TOUCHE [X] POUR PASSER EN 2006'
      : isRetro2006
        ? quiz2Passed
          ? 'MUSÉE ANCIEN (2006) — QCM 2 VALIDÉ · BOUCLE REFERMÉE'
          : `MUSÉE ANCIEN (2006) — EXPLOREZ LES PIÈCES (${discoveredCount}/${totalExhibits}) PUIS PASSEZ LE QCM 2 [Q]`
        : storyCompleted
          ? 'RETOUR EN 2026 ACCOMPLI — EXPLOREZ LIBREMENT LES DEUX MUSÉES [X]'
          : quiz1Passed
            ? 'PORTE NORD DÉVERROUILLÉE — FRANCHISSEZ LE PORTAIL NORD VERS LA SALLE 2'
            : `OBJECTIF : EXPLOREZ LE MUSÉE DU FUTUR 2046 (${discoveredCount}/${totalExhibits}) PUIS PASSEZ LE QCM 1 [Q]`

  return (
    <div
      className={`hud-layer ${isRetro2006 ? 'hud-layer--retro2006' : ''}`}
      data-era-mode={eraMode}
    >
      {/* Boussole directionnelle temps réel (haut centre) + Suivi de quêtes repliable (haut gauche en Mode Histoire) */}
      <QuestTracker />

      {/* Pile centrale haute sans chevauchement : objectif dynamique */}
      <div className="hud-top-banners">
        <div
          className={`hud-quest-banner ${
            gameMode === 'free'
              ? 'hud-quest-banner--free'
              : (isRetro2006 ? quiz2Passed : quiz1Passed)
                ? 'hud-quest-banner--unlocked'
                : ''
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="hud-quest-banner__dot" aria-hidden="true" />
          <span className="hud-quest-banner__text">{objectiveText}</span>
          <button
            type="button"
            className="hud-quest-banner__switch"
            onClick={stopAnd(openModeMenu)}
            aria-label="Changer de mode de visite (Histoire ou Visite Libre)"
          >
            MODE
          </button>
        </div>

        {isComplete && !isRetro2006 && (
          <div className="hud-complete-banner" role="status" aria-live="polite">
            <span className="hud-complete-banner__dot" aria-hidden="true" />
            <span>GALERIE 2046 COMPLÈTE — {EXHIBITS.length}/{EXHIBITS.length} ARCHIVES CONSULTÉES</span>
          </div>
        )}
      </div>

      {/* Colonne haut-droite sans chevauchement : Badge Technique Éco-Conception [G] (optionnel) + En-tête archival */}
      <div className="hud-right-rail">
        {techOverlayOpen && <TechEcoBadge onClose={stopAnd(toggleTechOverlay)} />}

        <header className="hud-header">
        <span className="hud-brand">
          {isRetro2006 ? 'ARCHIVES HISTORIQUES' : 'THE LAST ARCHIVE'}
        </span>
        <span className={`hud-sector ${isRetro2006 ? 'hud-sector--2006' : ''}`}>
          {isRetro2006 ? 'MUSÉE ANCIEN · ÉPOQUE 2006' : 'MUSÉE DU FUTUR · ÉPOQUE 2046'}
        </span>

        {/* En 2006 : barre sobre de progression collection (zéro jargon cybernétique) */}
        {!isRetro2006 && (
          <div className="hud-memory">
            <div className="hud-memory__row">
              <span className="hud-memory__label">STABILITÉ MÉMORIELLE : {memoryStability} %</span>
            </div>
            <div
              className="hud-memory__track"
              role="progressbar"
              aria-label="Stabilité mémorielle"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={memoryStability}
            >
              <div
                className={`hud-memory__fill ${memoryTone}`}
                style={{ width: `${memoryStability}%` }}
              />
            </div>
          </div>
        )}

        <div className="hud-progress">
          <span className="hud-progress__label">
            {isRetro2006
              ? `PIÈCES 2006 CONSULTÉES : ${discoveredCount} / ${totalExhibits}`
              : `ARCHIVES 2046 CONSULTÉES : ${discoveredCount} / ${totalExhibits}`}
          </span>
          <div className="hud-progress__segments" aria-hidden="true">
            {activeExhibits.map((exhibit) => {
              const done = discoveredIds.includes(exhibit.id)
              return (
                <span
                  key={exhibit.id}
                  className={`hud-progress__segment ${done ? 'hud-progress__segment--done' : ''}`}
                />
              )
            })}
          </div>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className={`hud-action-btn ${
              gameMode === 'free' ? 'hud-action-btn--mint' : 'hud-action-btn--gold'
            }`}
            onClick={stopAnd(openModeMenu)}
            aria-label="Choisir le mode de jeu (Histoire ou Visite Libre)"
          >
            {gameMode === 'free' ? 'MODE : LIBRE' : 'MODE : HISTOIRE'}
          </button>

          <button
            type="button"
            className={`hud-action-btn ${
              (isRetro2006 ? quiz2Passed : quiz1Passed)
                ? 'hud-action-btn--mint'
                : 'hud-action-btn--gold'
            }`}
            onClick={stopAnd(() => openPortalQuiz())}
            aria-label={
              isRetro2006
                ? 'Passer le QCM 2 du Musée Ancien 2006 (touche Q)'
                : 'Passer le QCM 1 du Musée du Futur 2046 (touche Q)'
            }
          >
            {isRetro2006
              ? quiz2Passed
                ? 'QCM 2006 : OK [Q]'
                : 'QCM 2006 [Q]'
              : quiz1Passed
                ? 'QCM 2046 : OK [Q]'
                : 'QCM PORTE [Q]'}
          </button>

          <button
            type="button"
            className={`hud-action-btn hud-audio-btn--full ${
              isRetro2006 ? 'hud-action-btn--gold' : 'hud-action-btn--cyan'
            }`}
            onClick={stopAnd(toggleEraMode)}
            aria-pressed={isRetro2006}
            aria-label="Changer de musée : 2046 Futur ou 2006 Ancien (touche X)"
            data-testid="btn-switch-museum"
          >
            {isRetro2006 ? 'ALLER AU MUSÉE 2046 [X]' : 'MUSÉE : 2046 → 2006 [X]'}
          </button>

          {!isRetro2006 && (
            <>
              <button
                type="button"
                className="hud-action-btn hud-action-btn--mint"
                onClick={stopAnd(toggleForge)}
                aria-label="Ouvrir la Forge d'Avenir 2046 (touche F)"
              >
                FORGE [F]
              </button>

              <button
                type="button"
                className="hud-action-btn"
                onClick={stopAnd(toggleGuide)}
                aria-label="Ouvrir le Guide IA Frugal hors ligne (touche I)"
              >
                GUIDE IA [I]
              </button>

              <button
                type="button"
                className="hud-action-btn hud-action-btn--cyan"
                onClick={stopAnd(openGuideVoice)}
                aria-label="Parler à l'Archive — dialogue vocal (touche V)"
              >
                <svg
                  viewBox="0 0 14 14"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <rect x="4.8" y="1.5" width="4.4" height="6.8" rx="2.2" />
                  <path d="M2.8 6.8a4.2 4.2 0 0 0 8.4 0M7 11v1.8M5 12.8h4" strokeLinecap="round" />
                </svg>
                <span>VOCAL [V]</span>
              </button>

              <button
                type="button"
                className="hud-action-btn"
                onClick={stopAnd(toggleIot)}
                aria-label="Ouvrir le Jumeau Numérique Chrono-Pulse 2046 (touche T)"
              >
                CAPTEUR IoT [T]
              </button>

              <button
                type="button"
                className="hud-action-btn hud-action-btn--gold"
                onClick={stopAnd(toggleCasino)}
                aria-label="Ouvrir Chrono-Bluff 2046 (touche C)"
              >
                CHRONO-BLUFF [C]
              </button>

              <button
                type="button"
                className="hud-action-btn hud-action-btn--cyan"
                onClick={stopAnd(toggleLasergame)}
                aria-label="Ouvrir le Dédale Temporel Lasergame (touche L)"
              >
                DÉDALE [L]
              </button>
            </>
          )}

          <button
            type="button"
            className="hud-action-btn"
            onClick={stopAnd(toggleIndex)}
            aria-label="Ouvrir l'index des archives (touche Tab)"
          >
            INDEX [TAB]
          </button>

          <button
            type="button"
            className="hud-action-btn hud-action-btn--gold"
            onClick={stopAnd(openTutorial)}
            aria-label="Ouvrir le guide de navigation et les contrôles (touche H)"
            data-testid="btn-open-tutorial"
          >
            AIDE [H]
          </button>

          <button
            type="button"
            className={`hud-audio-btn hud-audio-btn--full ${isMuted ? 'hud-audio-btn--muted' : ''}`}
            onClick={stopAnd(toggleMute)}
            aria-pressed={!isMuted}
            aria-label={isMuted ? 'Activer le son (touche M)' : 'Couper le son (touche M)'}
          >
            <svg
              className="hud-audio-btn__icon"
              viewBox="0 0 16 16"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M2.5 6v4h2.8L9 13V3L5.3 6H2.5z" />
              {isMuted ? (
                <path d="M11.5 6l3 4m0-4l-3 4" />
              ) : (
                <path d="M11.4 5.5a3.6 3.6 0 0 1 0 5m1.8-6.8a6 6 0 0 1 0 8.6" />
              )}
            </svg>
            <span>{isMuted ? 'SON : OFF [M]' : 'SON : ON [M]'}</span>
          </button>
        </div>
      </header>
      </div>

      {/* Réticule géométrique central */}
      <div
        className={`hud-reticle ${hoveredExhibit ? 'hud-reticle--active' : ''}`}
        aria-hidden="true"
      >
        <span className="hud-reticle__dot" />
      </div>

      {/* Invite d'interaction contextuelle lorsqu'une œuvre, le portail ou le monolithe est visé */}
      {hoveredExhibit && (
        <div className="hud-prompt" aria-hidden="true">
          <span className="hud-prompt__key">CLIC / E</span>
          <span className="hud-prompt__label">
            {hoveredExhibit.id} — {hoveredExhibit.title}
          </span>
          {isHoveredDiscovered && <span className="hud-prompt__badge">CONSULTÉE</span>}
        </div>
      )}

      {/* Niveau 1 : Mini-guide rapide non bloquant au réveil dans le musée */}
      {introDone && !tutorialHintDismissed && collapsePhase === 'idle' && (
        <aside
          className="hud-tutorial-hint"
          aria-label="Guide rapide des contrôles"
          data-testid="tutorial-welcome-hint"
        >
          <div className="hud-tutorial-hint__head">
            <span className="hud-tutorial-hint__dot" aria-hidden="true" />
            <strong className="hud-tutorial-hint__title">BIENVENUE DANS THE LAST ARCHIVE</strong>
          </div>

          <div className="hud-tutorial-hint__grid">
            <div className="hud-tutorial-hint__item">
              <kbd className="tutorial-kbd tutorial-kbd--sm">CLIC</kbd>
              <span>Activer la vue souris</span>
            </div>
            <div className="hud-tutorial-hint__item">
              <span className="tutorial-kbd-group">
                <kbd className="tutorial-kbd tutorial-kbd--sm">Z Q S D</kbd>
                <span className="hud-tutorial-hint__slash">/</span>
                <kbd className="tutorial-kbd tutorial-kbd--sm">Flèches</kbd>
              </span>
              <span>Se déplacer</span>
            </div>
            <div className="hud-tutorial-hint__item">
              <kbd className="tutorial-kbd tutorial-kbd--sm">E</kbd>
              <span>Interagir (Archives / Portail)</span>
            </div>
            <div className="hud-tutorial-hint__item">
              <kbd className="tutorial-kbd tutorial-kbd--sm">Q</kbd>
              <span>Passer le QCM (80 %)</span>
            </div>
          </div>

          <div className="hud-tutorial-hint__actions">
            <button
              type="button"
              className="hud-tutorial-hint__btn hud-tutorial-hint__btn--primary"
              onClick={stopAnd(openTutorial)}
            >
              VOIR TOUS LES CONTRÔLES [H]
            </button>
            <button
              type="button"
              className="hud-tutorial-hint__btn"
              onClick={stopAnd(dismissTutorialHint)}
            >
              OK, COMPRIS
            </button>
          </div>
        </aside>
      )}

      {/* Mini-barre discrète non bloquante lorsqu'un hologramme 3D est projeté au-dessus d'un modèle 2046 */}
      {activeHolo3D && (
        <div className="holo-3d-bar" data-testid="holo-3d-bar" role="status" aria-live="polite">
          <span className="holo-3d-bar__dot" aria-hidden="true" />
          <span className="holo-3d-bar__title">
            HOLOGRAMME 3D · {activeHolo3D.title.toUpperCase()} ({activeHolo3D.year})
          </span>
          <div className="holo-3d-bar__actions">
            <button
              type="button"
              className="holo-3d-bar__btn"
              onClick={stopAnd(handleToggleHoloAudio)}
            >
              {holoAudioOn ? 'STOP AUDIO' : 'VOIX OS'}
            </button>
            <button
              type="button"
              className="holo-3d-bar__btn"
              onClick={stopAnd(handleNextHolo3D)}
            >
              SUIVANT →
            </button>
            <button
              type="button"
              className="holo-3d-bar__btn holo-3d-bar__btn--close"
              onClick={stopAnd(handleCloseHolo3D)}
              data-testid="btn-close-holo3d"
            >
              FERMER [ÉCHAP]
            </button>
          </div>
        </div>
      )}

      {/* Légende des commandes en bas à gauche (masquée si barre hologramme 3D centrée pour zéro chevauchement) */}
      {!activeHolo3D && (
        <footer className="hud-controls" aria-hidden="true">
          {!isPointerLocked ? (
            <>
              <span className="hud-controls__status">
                EXPLORATION ACTIVE — ZQSD POUR MARCHER · GLISSER OU CLIQUER POUR REGARDER
              </span>
              <span className="hud-controls__keys">
                {isRetro2006
                  ? 'H : AIDE · Q : QCM 2006 · X : MUSÉE 2046 · CLIC/E : FICHE · TAB : INDEX'
                  : 'H : AIDE · Q : QCM PORTE · X : MUSÉE 2006 · F : FORGE · CLIC/E : ARCHIVE · TAB : INDEX'}
              </span>
            </>
          ) : (
            <span className="hud-controls__keys">
              {isRetro2006
                ? 'ZQSD : MARCHER · H : AIDE · Q : QCM 2006 · X : MUSÉE 2046 · CLIC/E : FICHE · ÉCHAP : CURSEUR'
                : 'ZQSD : MARCHER · H : AIDE · Q : QCM PORTE · X : MUSÉE 2006 · CLIC/E : ARCHIVE · ÉCHAP : CURSEUR'}
            </span>
          )}
        </footer>
      )}
    </div>
  )
}
