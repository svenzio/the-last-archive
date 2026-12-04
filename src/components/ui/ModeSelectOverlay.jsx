import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

export function ModeSelectOverlay() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const modeMenuOpen = useArchiveStore((state) => state.modeMenuOpen)
  const gameMode = useArchiveStore((state) => state.gameMode)
  const quizBestScore = useArchiveStore((state) => state.quizBestScore)
  const quizPassed = useArchiveStore((state) => state.quizPassed)
  const selectGameMode = useArchiveStore((state) => state.selectGameMode)
  const closeModeMenu = useArchiveStore((state) => state.closeModeMenu)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (modeMenuOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [modeMenuOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const onPointerDown = (event) => {
      pressedOutside = isOutside(event)
    }
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    closeModeMenu()
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog mode-select-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {modeMenuOpen && (
        <section className="archive-sheet mode-select-sheet">
          <header className="archive-sheet__header mode-select-header">
            <div className="archive-sheet__eyebrow">
              <span className="archive-tag">CONFIGURATION DE VISITE // THE LAST ARCHIVE</span>
              <span className="archive-divider" aria-hidden="true">
                /
              </span>
              <span>MODE ACTIF : {gameMode === 'free' ? 'VISITE LIBRE' : 'HISTOIRE & QUÊTES'}</span>
            </div>
            <h1 id={titleId} className="archive-sheet__title">
              Choisissez votre mode d&apos;exploration
            </h1>
            <p className="archive-sheet__subtitle">
              Basculez librement à tout moment entre l&apos;expérience scénarisée par quêtes et la
              visite libre immédiate de l&apos;ensemble du musée.
            </p>
          </header>

          <div className="archive-sheet__body mode-select-body">
            <div className="mode-cards-grid">
              {/* Carte 1 : Mode Immersif — Histoire & Quêtes */}
              <button
                type="button"
                className={`mode-card mode-card--story ${
                  gameMode === 'story' ? 'mode-card--active' : ''
                }`}
                onClick={() => selectGameMode('story')}
                aria-pressed={gameMode === 'story'}
                data-mode="story"
              >
                <div className="mode-card__top">
                  <span className="mode-badge mode-badge--recommended">RECOMMANDÉ</span>
                  {gameMode === 'story' && <span className="mode-card__state">ACTIF</span>}
                </div>

                <h2 className="mode-card__title">MODE IMMERSIF — HISTOIRE &amp; QUÊTES</h2>

                <p className="mode-card__desc">
                  Démarrez en 2046 dans la Salle 1. Restaurez les archives, réussissez le QCM
                  d&apos;accès (80 % min.) et franchissez la Porte Nord vers la Salle 2...
                </p>

                <ul className="mode-card__chips" aria-hidden="true">
                  <li>ÉPOQUE 2046 INITIALE</li>
                  <li>QCM PORTE NORD : 80 % MIN.</li>
                  <li>
                    {quizPassed
                      ? `QCM VALIDÉ (${quizBestScore} %)`
                      : quizBestScore > 0
                        ? `MEILLEUR SCORE : ${quizBestScore} %`
                        : 'PROGRESSION SCÉNARISÉE'}
                  </li>
                </ul>

                <span className="mode-card__cta">
                  {gameMode === 'story' ? 'CONTINUER EN MODE HISTOIRE' : 'ACTIVER MODE HISTOIRE'}
                </span>
              </button>

              {/* Carte 2 : Mode Visite Libre — Musée Complet */}
              <button
                type="button"
                className={`mode-card mode-card--free ${
                  gameMode === 'free' ? 'mode-card--active' : ''
                }`}
                onClick={() => selectGameMode('free')}
                aria-pressed={gameMode === 'free'}
                data-mode="free"
              >
                <div className="mode-card__top">
                  <span className="mode-badge mode-badge--direct">ACCÈS DIRECT</span>
                  {gameMode === 'free' && <span className="mode-card__state">ACTIF</span>}
                </div>

                <h2 className="mode-card__title">MODE VISITE LIBRE — MUSÉE COMPLET</h2>

                <p className="mode-card__desc">
                  Toutes les salles (Salle 1 + Salle 2) et les deux époques (2046 &amp; 2006) sont
                  immédiatement ouvertes, sans quête ni QCM.
                </p>

                <ul className="mode-card__chips" aria-hidden="true">
                  <li>SALLE 1 + SALLE 2 OUVERTES</li>
                  <li>CHRONO-SHIFT 2046 ↔ 2006</li>
                  <li>SANS QCM NI VERROU</li>
                </ul>

                <span className="mode-card__cta">
                  {gameMode === 'free' ? 'CONTINUER EN VISITE LIBRE' : 'ACTIVER VISITE LIBRE'}
                </span>
              </button>
            </div>
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              ACCESSIBLE À TOUT MOMENT VIA LE HUD OU L&apos;INDEX [TAB]
            </span>
            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn">
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
