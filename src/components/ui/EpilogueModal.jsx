import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

export function EpilogueModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const closeEpilogue = useArchiveStore((state) => state.closeEpilogue)
  const restartVisit = useArchiveStore((state) => state.restartVisit)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isEpilogueOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isEpilogueOpen])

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
      dialog.returnValue = ''
    }
    closeEpilogue()
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog epilogue-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isEpilogueOpen && (
        <article className="archive-sheet">
          <header className="archive-sheet__header epilogue-header">
            <div className="archive-sheet__eyebrow">
              <span className="epilogue-tag">SANCTUAIRE DE SYNTHÈSE</span>
              <span className="archive-divider" aria-hidden="true">
                /
              </span>
              <span>5 / 5 ARCHIVES RESTAURÉES</span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              SYNTHÈSE FINALE — THE LAST ARCHIVE
            </h1>
            <p className="archive-sheet__subtitle">
              Transmission complète vérifiée · Mémoire humaine stabilisée
            </p>
          </header>

          <section className="archive-sheet__body">
            <h2 className="archive-section-label">ÉPILOGUE</h2>
            <p className="archive-sheet__summary">
              En réunissant les cinq fragments — mémoire optique, temps orbital, semences du vivant,
              cartographie des langues et paysages sonores — vous avez réactivé le noyau central de
              THE LAST ARCHIVE. Ce sanctuaire démontre que la préservation du savoir ne dépend pas
              de la démesure matérielle, mais d&apos;une transmission lucide, ouverte et durable.
            </p>

            <h2 className="archive-section-label">CRÉDITS — NUIT DE L&apos;INFO 2026</h2>
            <dl className="epilogue-credits">
              <div className="epilogue-credits__row">
                <dt>ÉQUIPE</dt>
                <dd>
                  RIP Tiago — SEDDIK Mohamed-Anis · COUSIN Florimond · GOSSELIN Baptiste · MAILLARD
                  Lucas
                </dd>
              </div>
              <div className="epilogue-credits__row">
                <dt>RÔLES</dt>
                <dd>Architecture 3D &amp; Shaders GLSL · Frontend React/R3F · Direction UI · Audio &amp; QA</dd>
              </div>
              <div className="epilogue-credits__row">
                <dt>STACK 100 % OPEN SOURCE (0 €)</dt>
                <dd>
                  Vite · React · Three.js · React Three Fiber · Drei · Rapier · Postprocessing ·
                  Zustand · Web Audio API · Playwright
                </dd>
              </div>
            </dl>
          </section>

          <footer className="archive-sheet__footer epilogue-footer">
            <button
              type="button"
              className="index-recenter-btn"
              onClick={restartVisit}
            >
              Recommencer la visite
            </button>

            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn" autoFocus>
                Continuer l&apos;exploration
              </button>
            </form>
          </footer>
        </article>
      )}
    </dialog>
  )
}
