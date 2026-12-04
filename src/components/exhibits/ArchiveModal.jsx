import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'
import { narratorEngine } from '../../ai/narratorEngine'
import { ArchiveVideoPlayer } from './ArchiveVideoPlayer'

export function ArchiveModal() {
  const dialogRef = useRef(null)
  const scrollRef = useRef(null)
  const titleId = useId()
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const clearSelectedExhibit = useArchiveStore((state) => state.clearSelectedExhibit)

  // Synchronise l'ouverture/fermeture native du <dialog> via showModal()
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (selectedExhibit) {
      if (!dialog.open) {
        dialog.showModal()
      }
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0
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

  const activeList = selectedExhibit?.era === '2006' ? RETRO_EXHIBITS : EXHIBITS
  const currentIdx = selectedExhibit
    ? activeList.findIndex((ex) => ex.id === selectedExhibit.id)
    : -1
  const nextExhibit =
    currentIdx >= 0 ? activeList[(currentIdx + 1) % activeList.length] : activeList[0]

  const handleNextArchive = () => {
    narratorEngine.stop()
    selectExhibit(nextExhibit)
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

          <div ref={scrollRef} className="archive-sheet__scroll">
            {selectedExhibit.era !== '2006' && (
              <div className="archive-sheet__media">
                <ArchiveVideoPlayer key={selectedExhibit.id} exhibit={selectedExhibit} />
              </div>
            )}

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
              {/* 1. L'Invention */}
              <h2 className="archive-section-label">01 // L&apos;INVENTION</h2>
              <p className="archive-sheet__summary">
                {selectedExhibit.description || selectedExhibit.summary}
              </p>
              {selectedExhibit.inventorsAnecdote && (
                <p className="archive-sheet__detail">{selectedExhibit.inventorsAnecdote}</p>
              )}

              {/* 2. L'Impact Humain (2006-2046) */}
              {selectedExhibit.humanImpact && (
                <>
                  <h2 className="archive-section-label">
                    02 // L&apos;IMPACT HUMAIN (2006–2046)
                  </h2>
                  <p className="archive-sheet__detail">{selectedExhibit.humanImpact}</p>
                </>
              )}

              {/* 3. Mini-frise chronologique — 3 Jalons Clés datés */}
              {selectedExhibit.milestones?.length > 0 && (
                <>
                  <h2 className="archive-section-label">03 // 3 JALONS CLÉS</h2>
                  <ol className="archive-timeline">
                    {selectedExhibit.milestones.map((m) => (
                      <li key={`${selectedExhibit.id}-${m.year}`} className="archive-timeline__item">
                        <span className="archive-timeline__year">{m.year}</span>
                        <span className="archive-timeline__text">{m.label}</span>
                      </li>
                    ))}
                  </ol>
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

          <footer className="archive-sheet__footer archive-modal-footer">
            <span className="archive-sheet__hint">
              ARCHIVE {currentIdx + 1} / {activeList.length} · ÉCHAP POUR REPRENDRE
            </span>
            <div className="archive-footer-actions">
              <button
                type="button"
                className="archive-next-btn"
                onClick={handleNextArchive}
                aria-label={`Archive suivante : ${nextExhibit.title} (${nextExhibit.year})`}
              >
                ARCHIVE SUIVANTE →
              </button>
              <form method="dialog">
                <button type="submit" value="close" className="archive-close-btn" autoFocus>
                  Fermer
                </button>
              </form>
            </div>
          </footer>
        </article>
      )}
    </dialog>
  )
}
