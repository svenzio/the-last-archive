import { useEffect, useId, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

const CONTROL_GROUPS = [
  {
    id: 'movement',
    tone: 'gold',
    index: '01',
    title: 'DÉPLACEMENT & CAMÉRA',
    items: [
      {
        keys: ['Clic'],
        extra: "sur l'écran",
        desc: 'Verrouiller la souris (vue FPS)',
      },
      {
        keys: ['Z', 'Q', 'S', 'D'],
        altKeys: ['Flèches'],
        desc: 'Marcher dans la galerie',
      },
      {
        keys: ['Souris'],
        desc: 'Regarder autour de soi',
      },
      {
        keys: ['Échap'],
        desc: 'Libérer la souris / Fermer une fenêtre',
      },
    ],
  },
  {
    id: 'interactions',
    tone: 'cyan',
    index: '02',
    title: 'INTERACTIONS & HISTOIRE',
    items: [
      {
        keys: ['E'],
        extra: 'ou clic socle',
        desc: 'Ouvrir une Archive / Activer le Portail / Capsule 2006',
      },
      {
        keys: ['Q'],
        desc: "Lancer le QCM d'accès à la Salle 2 (80 % min.)",
      },
      {
        keys: ['X'],
        desc: 'Chrono-Shift (basculer 2046 ↔ 2026)',
      },
      {
        keys: ['Tab'],
        desc: "Ouvrir l'Index des Archives & Contrôles Démo",
      },
    ],
  },
  {
    id: 'tools',
    tone: 'mint',
    index: '03',
    title: 'OUTILS & CONFORT',
    items: [
      {
        keys: ['F'],
        altKeys: ['I', 'V'],
        altSep: '·',
        desc: "Forge d'Avenir · Guide IA & Vocal",
      },
      {
        keys: ['H'],
        desc: 'Ouvrir / Fermer ce tutoriel',
      },
      {
        keys: ['M'],
        desc: 'Couper / Réactiver le son',
      },
      {
        keys: ['Espace'],
        desc: "Passer la cinématique d'intro",
      },
    ],
  },
]

export function TutorialModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const tutorialOpen = useArchiveStore((state) => state.tutorialOpen)
  const closeTutorial = useArchiveStore((state) => state.closeTutorial)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (tutorialOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [tutorialOpen])

  // Fallback light-dismiss hors <dialog> si le navigateur ne supporte pas closedby="any"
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
    if (!dialog || dialog.open) return
    dialog.returnValue = ''
    closeTutorial()
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog tutorial-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      data-testid="tutorial-modal"
    >
      {tutorialOpen && (
        <section className="archive-sheet tutorial-sheet">
          <header className="archive-sheet__header tutorial-header">
            <div className="tutorial-header__top">
              <div className="archive-sheet__eyebrow">
                <span className="archive-tag">GUIDE DE NAVIGATION // THE LAST ARCHIVE</span>
                <span className="archive-divider" aria-hidden="true">
                  /
                </span>
                <span>AIDE INTERACTIVE [H]</span>
              </div>
              <button
                type="button"
                className="tutorial-close-icon"
                onClick={closeTutorial}
                aria-label="Fermer le guide de navigation (touche Échap)"
              >
                FERMER [ÉCHAP]
              </button>
            </div>
            <h1 id={titleId} className="archive-sheet__title tutorial-title">
              Guide des contrôles &amp; raccourcis
            </h1>
            <p className="archive-sheet__subtitle tutorial-subtitle">
              Toutes les commandes pour explorer la galerie 3D, interagir avec les archives et
              naviguer entre 2046 et 2026.
            </p>
          </header>

          <div className="tutorial-body">
            <div className="tutorial-grid">
              {CONTROL_GROUPS.map((group) => (
                <article
                  key={group.id}
                  className={`tutorial-column tutorial-column--${group.tone}`}
                >
                  <header className="tutorial-column__head">
                    <span className="tutorial-column__index" aria-hidden="true">
                      {group.index}
                    </span>
                    <h2 className="tutorial-column__title">{group.title}</h2>
                  </header>

                  <ul className="tutorial-list">
                    {group.items.map((item) => (
                      <li key={item.desc} className="tutorial-item">
                        <div className="tutorial-item__keys">
                          <span className="tutorial-kbd-group">
                            {item.keys.map((keyLabel) => (
                              <kbd key={keyLabel} className="tutorial-kbd">
                                {keyLabel}
                              </kbd>
                            ))}
                          </span>
                          {item.extra && <span className="tutorial-item__sep">{item.extra}</span>}
                          {item.altKeys && (
                            <>
                              <span className="tutorial-item__sep">{item.altSep ?? 'ou'}</span>
                              <span className="tutorial-kbd-group">
                                {item.altKeys.map((keyLabel) => (
                                  <kbd key={keyLabel} className="tutorial-kbd">
                                    {keyLabel}
                                  </kbd>
                                ))}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="tutorial-item__desc">{item.desc}</p>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <footer className="archive-sheet__footer tutorial-footer">
            <span className="tutorial-footer__tip">
              Appuyez sur <kbd className="tutorial-kbd tutorial-kbd--inline">H</kbd> à tout moment
              pour rouvrir ce guide.
            </span>
            <button
              type="button"
              className="archive-close-btn tutorial-start-btn"
              onClick={closeTutorial}
              data-testid="btn-close-tutorial"
              autoFocus
            >
              COMMENCER L&apos;EXPLORATION
            </button>
          </footer>
        </section>
      )}
    </dialog>
  )
}
