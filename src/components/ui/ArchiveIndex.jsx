import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'

export function ArchiveIndex() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const portalUnlocked = useArchiveStore((state) => state.portalUnlocked)
  const gameMode = useArchiveStore((state) => state.gameMode)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const activeExhibits = eraMode === '2006' ? RETRO_EXHIBITS : EXHIBITS
  const activeDiscoveredCount = activeExhibits.filter((ex) => discoveredIds.includes(ex.id)).length
  const setIndexOpen = useArchiveStore((state) => state.setIndexOpen)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const teleportToExhibit = useArchiveStore((state) => state.teleportToExhibit)
  const requestRecenter = useArchiveStore((state) => state.requestRecenter)
  const replayIntro = useArchiveStore((state) => state.replayIntro)
  const openModeMenu = useArchiveStore((state) => state.openModeMenu)
  const triggerRoom2Collapse = useArchiveStore((state) => state.triggerRoom2Collapse)
  const triggerEnding2006 = useArchiveStore((state) => state.triggerEnding2006)
  const set404Open = useArchiveStore((state) => state.set404Open)
  const techOverlayOpen = useArchiveStore((state) => state.techOverlayOpen)
  const toggleTechOverlay = useArchiveStore((state) => state.toggleTechOverlay)
  const openJuryChallenge = useArchiveStore((state) => state.openJuryChallenge)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isIndexOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isIndexOpen])

  // Fallback progressif de light-dismiss quand closedBy n'est pas supporté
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
      // Ignore un événement 'close' asynchrone issu d'une fermeture programmatique si la modale vient de se rouvrir
      if (dialog.open) return
      dialog.returnValue = ''
    }
    setIndexOpen(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog archive-index-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isIndexOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header">
            <div className="archive-sheet__eyebrow">
              <span className="archive-tag">INDEX DE LA GALERIE</span>
              <span className="archive-divider" aria-hidden="true">
                /
              </span>
              <span>
                {activeDiscoveredCount} / {activeExhibits.length} ARCHIVES CONSULTÉES ({eraMode === '2006' ? '2006' : '2046'})
              </span>
            </div>
            <h1 id={titleId} className="archive-sheet__title">
              Répertoire des Archives
            </h1>
            <p className="archive-sheet__subtitle">
              {portalUnlocked
                ? 'Portail Nord déverrouillé : accédez librement à la Salle 2 et au Sanctuaire.'
                : 'Consultez les archives puis réussissez le QCM [Q] (80 % min.) pour ouvrir la Porte Nord.'}
            </p>
          </header>

          <ul className="index-list">
            {activeExhibits.map((exhibit, idx) => {
              const discovered = discoveredIds.includes(exhibit.id)
              return (
                <li
                  key={exhibit.id}
                  className={`index-row ${discovered ? 'index-row--discovered' : ''}`}
                >
                  <div className="index-row__info">
                    <div className="index-row__meta">
                      <span
                        className="index-row__swatch"
                        style={{ backgroundColor: exhibit.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="index-row__code">
                        0{idx + 1} · {exhibit.id}
                      </span>
                      <span className="index-row__cat">{exhibit.category}</span>
                      <span className="index-row__year">{exhibit.year}</span>
                    </div>
                    <div className="index-row__title">{exhibit.title}</div>
                  </div>

                  <div className="index-row__actions">
                    <span
                      className={`index-status ${discovered ? 'index-status--done' : 'index-status--pending'}`}
                    >
                      {discovered ? 'CONSULTÉE' : 'NON CONSULTÉE'}
                    </span>
                    <button
                      type="button"
                      className="index-read-btn index-warp-btn"
                      onClick={() => teleportToExhibit(exhibit)}
                    >
                      S&apos;y rendre
                    </button>
                    {discovered && (
                      <button
                        type="button"
                        className="index-read-btn"
                        onClick={() => selectExhibit(exhibit)}
                      >
                        Relire
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          <section className="index-session-controls" aria-label="Contrôles de session">
            <div className="index-session-controls__head">
              <span className="index-session-controls__label">CONTRÔLES DE SESSION</span>
              <span className="index-session-controls__mode">
                MODE ACTIF : {gameMode === 'free' ? 'VISITE LIBRE' : 'HISTOIRE'}
              </span>
            </div>
            <div className="index-session-controls__grid">
              <button
                type="button"
                className="index-demo-btn index-demo-btn--cinema"
                data-testid="btn-demo-replay-intro"
                onClick={replayIntro}
              >
                REJOUER LA CINÉMATIQUE
              </button>
              <button
                type="button"
                className="index-demo-btn index-demo-btn--mode"
                data-testid="btn-demo-mode-select"
                onClick={() => {
                  setIndexOpen(false)
                  openModeMenu()
                }}
              >
                CHANGER DE MODE
              </button>
              <button
                type="button"
                className="index-demo-btn index-demo-btn--blackhole"
                data-testid="btn-demo-blackhole"
                onClick={() => triggerRoom2Collapse(true)}
              >
                DÉMO TROU NOIR (SALLE 2)
              </button>
              <button
                type="button"
                className="index-demo-btn index-demo-btn--ending"
                data-testid="btn-demo-ending-2006"
                onClick={triggerEnding2006}
              >
                FINALE : RETOUR EN 2006
              </button>
            </div>
          </section>

          <section
            className="index-jury-challenges"
            aria-label="Accès direct défis Jury"
            data-testid="index-jury-bar"
          >
            <div className="index-session-controls__head">
              <span className="index-session-controls__label">ACCÈS DIRECT DÉFIS (JURY)</span>
              <span className="index-session-controls__mode">1 CLIC · 0 € · HORS LIGNE</span>
            </div>
            <div className="jury-bar__pills">
              <button
                type="button"
                className="jury-pill jury-pill--gold"
                data-testid="index-pill-casino"
                onClick={() => openJuryChallenge('casino')}
              >
                CASINO IA (CGI)
              </button>
              <button
                type="button"
                className="jury-pill jury-pill--cyan"
                data-testid="index-pill-frugal"
                onClick={() => openJuryChallenge('frugal')}
              >
                IA FRUGALE (FST-UN)
              </button>
              <button
                type="button"
                className="jury-pill jury-pill--mint"
                data-testid="index-pill-greenskill"
                onClick={() => openJuryChallenge('greenskill')}
              >
                GREENSKILL (SALVIA)
              </button>
              <button
                type="button"
                className="jury-pill jury-pill--blue"
                data-testid="index-pill-iot"
                onClick={() => openJuryChallenge('iot')}
              >
                JUMEAU IoT (EPSI)
              </button>
              <button
                type="button"
                className="jury-pill jury-pill--violet"
                data-testid="index-pill-laser"
                onClick={() => openJuryChallenge('laser')}
              >
                DÉDALE LASER
              </button>
            </div>
          </section>

          <footer className="archive-sheet__footer index-footer">
            <div className="index-footer__left">
              <button
                type="button"
                className="index-recenter-btn"
                onClick={requestRecenter}
              >
                Se recentrer dans la salle
              </button>
              <button
                type="button"
                className="index-secret-btn"
                data-testid="btn-toggle-tech-overlay"
                aria-pressed={techOverlayOpen}
                onClick={toggleTechOverlay}
              >
                Moniteur Éco-Tech [G] : {techOverlayOpen ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className="index-secret-btn"
                onClick={() => {
                  window.location.hash = '#/404'
                  set404Open(true)
                }}
              >
                Salle 404
              </button>
            </div>

            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn" autoFocus>
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
