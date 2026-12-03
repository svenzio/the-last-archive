import { useEffect } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'

export function HudOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isMuted = useArchiveStore((state) => state.isMuted)
  const isComplete = useArchiveStore((state) => state.isComplete)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const isPointerLocked = useArchiveStore((state) => state.isPointerLocked)
  const hoveredExhibit = useArchiveStore((state) => state.hoveredExhibit)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const toggleMute = useArchiveStore((state) => state.toggleMute)
  const toggleIndex = useArchiveStore((state) => state.toggleIndex)

  // Raccourcis clavier globaux : M (Son ON/OFF) et Tab (Index rapide jury)
  useEffect(() => {
    const onKeyDown = (event) => {
      const state = useArchiveStore.getState()
      if (!state.hasEntered) return
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.code === 'KeyM' || event.key === 'm' || event.key === 'M') {
        state.toggleMute()
      } else if (event.code === 'Tab' || event.key === 'Tab') {
        event.preventDefault()
        state.toggleIndex()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!hasEntered || selectedExhibit || isIndexOpen || isEpilogueOpen) return null

  const totalExhibits = EXHIBITS.length
  const discoveredCount = discoveredIds.length
  const isHoveredDiscovered = hoveredExhibit ? discoveredIds.includes(hoveredExhibit.id) : false

  const handleAudioClick = (event) => {
    event.stopPropagation()
    toggleMute()
  }

  const handleIndexClick = (event) => {
    event.stopPropagation()
    toggleIndex()
  }

  return (
    <div className="hud-layer">
      {/* Bandeau de synthèse complet (non bloquant) lorsque les 5/5 archives sont restaurées */}
      {isComplete && (
        <div className="hud-complete-banner" role="status" aria-live="polite">
          <span className="hud-complete-banner__dot" aria-hidden="true" />
          <span>SYNTHÈSE COMPLÈTE — 5/5 ARCHIVES RESTAURÉES</span>
        </div>
      )}

      {/* En-tête archival & progression en haut à droite */}
      <header className="hud-header">
        <span className="hud-brand">THE LAST ARCHIVE</span>
        <span className="hud-sector">GALERIE PRINCIPALE · 5 SECTEURS</span>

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
            className="hud-action-btn"
            onClick={handleIndexClick}
            aria-label="Ouvrir l'index des archives (touche Tab)"
          >
            INDEX [TAB]
          </button>

          <button
            type="button"
            className={`hud-audio-btn ${isMuted ? 'hud-audio-btn--muted' : ''}`}
            onClick={handleAudioClick}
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

      {/* Invite d'interaction contextuelle lorsqu'une œuvre est visée/survolée */}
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
              MODE LIBRE — CLIQUEZ SUR LA SCÈNE POUR EXPLORER
            </span>
            <span className="hud-controls__keys">
              ZQSD / FLÈCHES : DÉPLACEMENT · SOURIS : REGARD · CLIC : ARCHIVE · TAB : INDEX · M : SON
            </span>
          </>
        ) : (
          <span className="hud-controls__keys">
            ZQSD / FLÈCHES : MARCHER · CLIC / E : CONSULTER · TAB : INDEX · M : SON · ÉCHAP : CURSEUR
          </span>
        )}
      </footer>
    </div>
  )
}
