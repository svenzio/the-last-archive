import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { narratorEngine } from '../../ai/narratorEngine'
import { ArchiveVideoPlayer } from './ArchiveVideoPlayer'

export function ArchiveModal() {
  const dialogRef = useRef(null)
  const titleId = useId()
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const clearSelectedExhibit = useArchiveStore((state) => state.clearSelectedExhibit)

  // Synchronise l'ouverture/fermeture native du <dialog> via showModal()
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (selectedExhibit) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [selectedExhibit])

  // Fallback progressif de light-dismiss (clic en dehors) quand closedBy n'est pas supporté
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
    narratorEngine.stop()
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    clearSelectedExhibit()
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      style={
        selectedExhibit?.accentColor
          ? { '--modal-accent': selectedExhibit.accentColor }
          : undefined
      }
    >
      {selectedExhibit && (
        <article className="archive-sheet">
          <header className="archive-sheet__header">
            <div className="archive-sheet__eyebrow">
              <span className="archive-tag">{selectedExhibit.id}</span>
              <span className="archive-divider" aria-hidden="true">
                /
              </span>
              <span>{selectedExhibit.category}</span>
              <span className="archive-divider" aria-hidden="true">
                /
              </span>
              <span>{selectedExhibit.sector}</span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              {selectedExhibit.title}
            </h1>
            <p className="archive-sheet__subtitle">{selectedExhibit.subtitle}</p>
          </header>

          <div className="archive-sheet__scroll">
            <div className="archive-sheet__media">
              <ArchiveVideoPlayer key={selectedExhibit.id} exhibit={selectedExhibit} />
            </div>

            <dl className="archive-meta">
              <div className="archive-meta__item">
                <dt>ANNÉE CLÉ</dt>
                <dd>{selectedExhibit.year}</dd>
              </div>
              <div className="archive-meta__item">
                <dt>ORIGINE</dt>
                <dd>{selectedExhibit.origin}</dd>
              </div>
              <div className="archive-meta__item">
                <dt>INTÉGRITÉ MÉMORIELLE</dt>
                <dd className="archive-meta__accent">{selectedExhibit.integrity}</dd>
              </div>
              <div className="archive-meta__item">
                <dt>CLASSIFICATION</dt>
                <dd>{selectedExhibit.classification}</dd>
              </div>
            </dl>

            <section className="archive-sheet__body archive-sheet__body--nested">
              <h2 className="archive-section-label">SYNTHÈSE HISTORIQUE</h2>
              <p className="archive-sheet__summary">
                {selectedExhibit.description || selectedExhibit.summary}
              </p>

              {selectedExhibit.humanImpact && (
                <>
                  <h2 className="archive-section-label">IMPACT SUR L&apos;HUMANITÉ</h2>
                  <p className="archive-sheet__detail">{selectedExhibit.humanImpact}</p>
                </>
              )}

              {selectedExhibit.inventorsAnecdote && (
                <>
                  <h2 className="archive-section-label">INVENTEURS &amp; COLLECTIFS</h2>
                  <p className="archive-sheet__detail">{selectedExhibit.inventorsAnecdote}</p>
                </>
              )}

              {selectedExhibit.quizFact && (
                <aside className="archive-fact-box">
                  <span className="archive-fact-box__label">REPÈRE MÉMORIEL CLÉ</span>
                  <p className="archive-fact-box__text">{selectedExhibit.quizFact}</p>
                </aside>
              )}

              {selectedExhibit.technicalNotes?.length > 0 && (
                <>
                  <h2 className="archive-section-label">REPÈRES TECHNIQUES</h2>
                  <ul className="archive-notes">
                    {selectedExhibit.technicalNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          <form method="dialog" className="archive-sheet__footer">
            <span className="archive-sheet__hint">ÉCHAP POUR REPRENDRE LA VISITE</span>
            <button type="submit" value="close" className="archive-close-btn" autoFocus>
              Fermer
            </button>
          </form>
        </article>
      )}
    </dialog>
  )
}
