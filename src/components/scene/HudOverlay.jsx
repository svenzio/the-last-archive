import { useEffect } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'

export function HudOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const teleportState = useArchiveStore((state) => state.teleportState)
  const isMuted = useArchiveStore((state) => state.isMuted)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const gameMode = useArchiveStore((state) => state.gameMode)
  const quizPassed = useArchiveStore((state) => state.quizPassed)
  const storyCompleted = useArchiveStore((state) => state.storyCompleted)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const modeMenuOpen = useArchiveStore((state) => state.modeMenuOpen)
  const portalQuizOpen = useArchiveStore((state) => state.portalQuizOpen)
  const ending2006Open = useArchiveStore((state) => state.ending2006Open)
  const isComplete = useArchiveStore((state) => state.isComplete)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const isForgeOpen = useArchiveStore((state) => state.isForgeOpen)
  const is404Open = useArchiveStore((state) => state.is404Open)
  const isPointerLocked = useArchiveStore((state) => state.isPointerLocked)
  const hoveredExhibit = useArchiveStore((state) => state.hoveredExhibit)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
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

  // Raccourcis clavier globaux : Q (QCM), M (Son), Tab (Index), I (Guide IA), V (Vocal), T (IoT), C (Bluff), L (Dédale), F (Forge), X (Chrono-Shift)
  useEffect(() => {
    const onKeyDown = (event) => {
      const state = useArchiveStore.getState()
      if (
        !state.introDone ||
        state.isCinematicPlaying ||
        state.teleportState ||
        state.collapsePhase !== 'idle' ||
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

      if (event.code === 'KeyQ') {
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
          state.selectedExhibit ||
          state.isIndexOpen ||
          state.isEpilogueOpen ||
          state.isGuideOpen ||
          state.isIotOpen ||
          state.isCasinoOpen ||
          state.isLasergameOpen ||
          state.isForgeOpen ||
          state.modeMenuOpen ||
          state.portalQuizOpen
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
    !hasEntered ||
    isCinematicPlaying ||
    teleportState ||
    collapsePhase !== 'idle' ||
    selectedExhibit ||
    isIndexOpen ||
    isEpilogueOpen ||
    isGuideOpen ||
    isIotOpen ||
    isCasinoOpen ||
    isLasergameOpen ||
    isForgeOpen ||
    modeMenuOpen ||
    portalQuizOpen ||
    ending2006Open ||
    is404Open
  ) {
    return null
  }

  const totalExhibits = EXHIBITS.length
  const discoveredCount = discoveredIds.length
  const memoryStability = Math.min(100, 20 + discoveredCount * 16)
  const memoryTone =
    memoryStability >= 100
      ? 'hud-memory__fill--stable'
      : memoryStability >= 68
        ? 'hud-memory__fill--recovering'
        : 'hud-memory__fill--fragile'
  const isHoveredDiscovered = hoveredExhibit ? discoveredIds.includes(hoveredExhibit.id) : false

  const stopAnd = (fn) => (event) => {
    event.stopPropagation()
    fn()
  }

  const objectiveText =
    gameMode === 'free'
      ? 'VISITE LIBRE — SALLE 1 & SALLE 2 OUVERTES · CHRONO-SHIFT [X]'
      : storyCompleted
        ? 'RETOUR EN 2026 — PARADOXE SURVÉCU · LES 2 SALLES & LE CHRONO-SHIFT [X] SONT DÉBLOQUÉS'
        : quizPassed
          ? 'PORTE NORD DÉVERROUILLÉE — FRANCHISSEZ LE PORTAIL NORD'
          : `OBJECTIF : EXPLOREZ LES ARCHIVES DE 2046 (${discoveredCount}/${totalExhibits}) PUIS PASSEZ LE QCM [Q]`

  return (
    <div className="hud-layer">
      {/* Pile centrale haute sans chevauchement : objectif dynamique de mode + bannière complétion */}
      <div className="hud-top-banners">
        <div
          className={`hud-quest-banner ${
            gameMode === 'free'
              ? 'hud-quest-banner--free'
              : quizPassed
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

        {isComplete && (
          <div className="hud-complete-banner" role="status" aria-live="polite">
            <span className="hud-complete-banner__dot" aria-hidden="true" />
            <span>SYNTHÈSE COMPLÈTE — 5/5 ARCHIVES RESTAURÉES</span>
          </div>
        )}
      </div>

      {/* En-tête archival, stabilité mémorielle & accès rapide aux modules en haut à droite */}
      <header className="hud-header">
        <span className="hud-brand">THE LAST ARCHIVE</span>
        <span className={`hud-sector ${eraMode === '2026' ? 'hud-sector--2026' : ''}`}>
          {eraMode === '2026'
            ? 'ÉPOQUE 2026 · FAILLE DU PRÉSENT'
            : 'ÉPOQUE 2046 · FUTUR ACCOMPLI'}
        </span>

        {/* Mécanique "Mémoire qui s'efface" : 20% -> 100% (+16% / archive) */}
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

        <div className="hud-progress">
          <span className="hud-progress__label">
            ARCHIVES CONSULTÉES : {discoveredCount} / {totalExhibits}
          </span>
          <div className="hud-progress__segments" aria-hidden="true">
            {EXHIBITS.map((exhibit) => {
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
              quizPassed ? 'hud-action-btn--mint' : 'hud-action-btn--gold'
            }`}
            onClick={stopAnd(openPortalQuiz)}
            aria-label="Passer le QCM d'accès à la Porte Nord (touche Q)"
          >
            {quizPassed ? 'QCM : VALIDÉ [Q]' : 'QCM PORTE [Q]'}
          </button>

          <button
            type="button"
            className={`hud-action-btn hud-audio-btn--full ${
              eraMode === '2026' ? 'hud-action-btn--gold' : 'hud-action-btn--cyan'
            }`}
            onClick={stopAnd(toggleEraMode)}
            aria-pressed={eraMode === '2026'}
            aria-label="Basculer d'époque Chrono-Shift 2026 / 2046 (touche X)"
          >
            CHRONO-SHIFT : {eraMode === '2026' ? '2026 → 2046' : '2046 → 2026'} [X]
          </button>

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
            className={`hud-audio-btn ${isMuted ? 'hud-audio-btn--muted' : ''}`}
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

      {/* Légende des commandes en bas à gauche */}
      <footer className="hud-controls" aria-hidden="true">
        {!isPointerLocked ? (
          <>
            <span className="hud-controls__status">
              EXPLORATION ACTIVE — ZQSD POUR MARCHER · GLISSER OU CLIQUER POUR REGARDER
            </span>
            <span className="hud-controls__keys">
              Q : QCM PORTE · X : CHRONO-SHIFT · F : FORGE · CLIC/E : ARCHIVE · V : VOCAL · TAB : INDEX
            </span>
          </>
        ) : (
          <span className="hud-controls__keys">
            ZQSD : MARCHER · Q : QCM PORTE · X : CHRONO-SHIFT · F : FORGE · CLIC/E : ARCHIVE · ÉCHAP : CURSEUR
          </span>
        )}
      </footer>
    </div>
  )
}
