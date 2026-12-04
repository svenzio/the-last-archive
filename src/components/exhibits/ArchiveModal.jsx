import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'
import { narratorEngine } from '../../ai/narratorEngine'
import { PioneerPortrait } from '../ui/PioneerPortrait'

// En 2046, les informations sont projetées directement en 3D au-dessus du modèle (ExhibitHolo3D.jsx).
// Cette modale 2D ne s'ouvre donc QUE pour les pièces du Musée Ancien 2006 (fenêtre authentique Windows XP / Encarta 2006).
function RetroXpArticleBody({
  selectedExhibit,
  titleId,
  currentIdx,
  activeListLength,
  nextExhibit,
  onClose,
  onNextArchive,
}) {
  const [xpTab, setXpTab] = useState('article')

  return (
    <article className="xp-window" data-testid="article-retro-xp">
      {/* Barre de titre Windows XP Luna bleue dégradée authentique */}
      <header className="xp-titlebar">
        <div className="xp-titlebar__left">
          <span className="xp-titlebar__icon" aria-hidden="true">
            CD
          </span>
          <span className="xp-titlebar__caption">
            Archive_2006.exe — Encyclopédie Numérique ({selectedExhibit.year})
          </span>
        </div>
        <div className="xp-titlebar__controls">
          <button type="button" className="xp-win-btn" aria-label="Réduire" onClick={onClose}>
            _
          </button>
          <button type="button" className="xp-win-btn" aria-label="Agrandir" disabled>
            □
          </button>
          <button
            type="button"
            className="xp-win-btn xp-win-btn--close"
            aria-label="Fermer la fenêtre Archive_2006.exe"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </header>

      {/* Barre de menus classique 2006 */}
      <nav className="xp-menubar" aria-label="Menu de l'encyclopédie 2006">
        <span>Fichier</span>
        <span>Édition</span>
        <span>Affichage</span>
        <span>Favoris</span>
        <span>Outils</span>
        <span>?</span>
      </nav>

      {/* Barre d'adresse rétro C:\Archives\2006\... */}
      <div className="xp-addressbar">
        <span className="xp-addressbar__label">Adresse</span>
        <div className="xp-addressbar__field" aria-label="Chemin d'archive">
          {selectedExhibit.retroPath || `C:\\Archives\\2006\\${selectedExhibit.id}.htm`}
        </div>
        <button type="button" className="xp-addressbar__go" onClick={onNextArchive}>
          OK →
        </button>
      </div>

      {/* Onglets gris biseautés Windows XP */}
      <div className="xp-tabs" role="tablist" aria-label="Vues de la fiche 2006">
        <button
          type="button"
          role="tab"
          aria-selected={xpTab === 'article'}
          className={`xp-tab ${xpTab === 'article' ? 'xp-tab--active' : ''}`}
          onClick={() => setXpTab('article')}
        >
          Article Encyclopédie
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={xpTab === 'timeline'}
          className={`xp-tab ${xpTab === 'timeline' ? 'xp-tab--active' : ''}`}
          onClick={() => setXpTab('timeline')}
        >
          Chronologie ({selectedExhibit.milestones?.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={xpTab === 'specs'}
          className={`xp-tab ${xpTab === 'specs' ? 'xp-tab--active' : ''}`}
          onClick={() => setXpTab('specs')}
        >
          Fiche Technique
        </button>
      </div>

      {/* Corps façon Encarta 2006 / magazine informatique papier blanc cassé */}
      <div className="xp-paper-scroll">
        <div className="xp-encarta-grid">
          <div className="xp-encarta-main">
            <div className="xp-encarta-kicker">
              <span>{selectedExhibit.category}</span>
              <span>·</span>
              <span>{selectedExhibit.id}</span>
              <span>·</span>
              <span>Édition CD-ROM 2006</span>
            </div>

            <h1 id={titleId} className="archive-sheet__title xp-article-title">
              {selectedExhibit.title}
            </h1>
            <p className="xp-article-subtitle">{selectedExhibit.subtitle}</p>

            <dl className="xp-meta-bar">
              <div>
                <dt>Époque</dt>
                <dd>{selectedExhibit.year}</dd>
              </div>
              <div>
                <dt>Origine</dt>
                <dd>{selectedExhibit.origin}</dd>
              </div>
              <div>
                <dt>État</dt>
                <dd>{selectedExhibit.integrity}</dd>
              </div>
            </dl>

            {xpTab === 'article' && (
              <>
                <h2 className="xp-section-heading">1. Présentation de la pièce</h2>
                <p className="xp-paragraph">{selectedExhibit.description}</p>
                {selectedExhibit.inventorsAnecdote && (
                  <p className="xp-paragraph">{selectedExhibit.inventorsAnecdote}</p>
                )}

                {selectedExhibit.humanImpact && (
                  <>
                    <h2 className="xp-section-heading">2. Impact dans le quotidien de 2006</h2>
                    <p className="xp-paragraph">{selectedExhibit.humanImpact}</p>
                  </>
                )}

                {selectedExhibit.quizFact && (
                  <div className="xp-memo-strip">
                    <strong>Point clé à retenir pour le QCM 2006 :</strong>{' '}
                    {selectedExhibit.quizFact}
                  </div>
                )}
              </>
            )}

            {xpTab === 'timeline' && (
              <>
                <h2 className="xp-section-heading">Chronologie historique</h2>
                <ol className="xp-timeline-list">
                  {(selectedExhibit.milestones || []).map((m) => (
                    <li key={`${selectedExhibit.id}-${m.year}`}>
                      <strong>{m.year}</strong> — {m.label}
                    </li>
                  ))}
                </ol>
              </>
            )}

            {xpTab === 'specs' && (
              <>
                <h2 className="xp-section-heading">Spécifications matérielles & repères</h2>
                <ul className="xp-specs-list">
                  {(selectedExhibit.technicalNotes || []).map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Colonne droite Encarta : Portrait Pionnier sépia + Encadré jaune « Le saviez-vous en 2006 ? » */}
          <aside className="xp-encarta-aside">
            {selectedExhibit.pioneer && (
              <PioneerPortrait
                pioneer={selectedExhibit.pioneer}
                era="2006"
                accentColor={selectedExhibit.accentColor}
              />
            )}

            <div className="xp-did-you-know" data-testid="xp-did-you-know">
              <div className="xp-did-you-know__head">
                <span className="xp-did-you-know__badge" aria-hidden="true">
                  ?
                </span>
                <strong>Le saviez-vous en 2006 ?</strong>
              </div>
              <p className="xp-did-you-know__text">
                {selectedExhibit.didYouKnow2006 || selectedExhibit.inventorsAnecdote}
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Barre d'état Windows XP en bas */}
      <footer className="xp-statusbar">
        <span className="xp-statusbar__info">
          Prêt · Pièce {currentIdx + 1} / {activeListLength} · CD-ROM Encyclopédie 2006 (D:)
        </span>
        <div className="xp-statusbar__actions">
          <button
            type="button"
            className="xp-btn"
            onClick={onNextArchive}
            aria-label={`Pièce suivante : ${nextExhibit.title}`}
          >
            Pièce suivante →
          </button>
          <form method="dialog">
            <button
              type="submit"
              value="close"
              className="xp-btn xp-btn--primary archive-close-btn"
              autoFocus
            >
              Fermer
            </button>
          </form>
        </div>
      </footer>
    </article>
  )
}

export function ArchiveModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const clearSelectedExhibit = useArchiveStore((state) => state.clearSelectedExhibit)

  const retroExhibit = selectedExhibit?.era === '2006' ? selectedExhibit : null

  // N'ouvre la fenêtre 2D Windows XP QUE pour les pièces rétro 2006
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (retroExhibit) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [retroExhibit])

  // Fallback progressif de light-dismiss (clic en dehors) quand closedBy n'est pas supporté
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined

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
    narratorEngine.stop()
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    if (useArchiveStore.getState().selectedExhibit?.era === '2006') {
      clearSelectedExhibit()
    }
  }

  const currentIdx = retroExhibit
    ? RETRO_EXHIBITS.findIndex((ex) => ex.id === retroExhibit.id)
    : -1
  const nextExhibit =
    currentIdx >= 0
      ? RETRO_EXHIBITS[(currentIdx + 1) % RETRO_EXHIBITS.length]
      : RETRO_EXHIBITS[0]

  const handleNextArchive = () => {
    narratorEngine.stop()
    selectExhibit(nextExhibit)
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog archive-dialog--xp2006"
      data-article-theme="retro-xp-2006"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      style={
        retroExhibit?.accentColor ? { '--modal-accent': retroExhibit.accentColor } : undefined
      }
    >
      {retroExhibit && (
        <RetroXpArticleBody
          key={retroExhibit.id}
          selectedExhibit={retroExhibit}
          titleId={titleId}
          currentIdx={currentIdx}
          activeListLength={RETRO_EXHIBITS.length}
          nextExhibit={nextExhibit}
          onClose={handleClose}
          onNextArchive={handleNextArchive}
        />
      )}
    </dialog>
  )
}
