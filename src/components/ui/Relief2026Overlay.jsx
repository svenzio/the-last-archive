import { useEffect } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'

export function Relief2026Overlay() {
  const relief2026Open = useArchiveStore((state) => state.relief2026Open)
  const quiz1BestScore = useArchiveStore((state) => state.quiz1BestScore)
  const quiz2BestScore = useArchiveStore((state) => state.quiz2BestScore)
  const enterFreeVisitFromEnding = useArchiveStore((state) => state.enterFreeVisitFromEnding)
  const returnToLanding = useArchiveStore((state) => state.returnToLanding)

  useEffect(() => {
    if (!relief2026Open) return
    soundEngine.playAwakeningChime()
  }, [relief2026Open])

  if (!relief2026Open) return null

  return (
    <section
      className="relief2026-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="relief-2026-title"
      data-testid="relief-2026-overlay"
    >
      <div className="relief2026-glow" aria-hidden="true" />

      <div className="relief2026-card">
        <header className="relief2026-header">
          <span className="relief2026-eyebrow">
            BOUCLE TEMPORELLE REFERMÉE · 2046 → 2006 → 2026
          </span>
          <h1 id="relief-2026-title" className="relief2026-title">
            3 DÉCEMBRE 2026 — DE RETOUR CHEZ VOUS
          </h1>
          <p className="relief2026-message">
            Vous ouvrez les yeux en 2026, sain et sauf. Vous avez vu ce que l&apos;humanité a bâti
            en 2046 et d&apos;où tout est parti en 2006.
          </p>
        </header>

        <div className="relief2026-summary" aria-label="Bilan de votre traversée">
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">QCM 1 · MUSÉE DU FUTUR (2046)</span>
            <strong className="relief2026-stat__val">
              VALIDÉ ✓ {quiz1BestScore > 0 ? `(${quiz1BestScore} %)` : ''}
            </strong>
          </div>
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">QCM 2 · MUSÉE ANCIEN (2006)</span>
            <strong className="relief2026-stat__val">
              VALIDÉ ✓ {quiz2BestScore > 0 ? `(${quiz2BestScore} %)` : ''}
            </strong>
          </div>
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">ACCÈS PERMANENT</span>
            <strong className="relief2026-stat__val">2046 ↔ 2006 DÉBLOQUÉS [X]</strong>
          </div>
        </div>

        <p className="relief2026-note">
          Les deux galeries restent désormais ouvertes sans contrainte : explorez librement le
          Musée du Futur (2046) et le Musée Ancien (2006) à l&apos;aide de la touche{' '}
          <kbd className="tutorial-kbd tutorial-kbd--inline">X</kbd>, ou recommencez l&apos;aventure
          depuis l&apos;écran d&apos;accueil.
        </p>

        <footer className="relief2026-actions">
          <button
            type="button"
            className="relief2026-btn relief2026-btn--primary"
            onClick={enterFreeVisitFromEnding}
            data-testid="btn-ending-free-visit"
            autoFocus
          >
            VISITER LES DEUX MUSÉES LIBREMENT (SANS QUÊTE)
          </button>

          <button
            type="button"
            className="relief2026-btn relief2026-btn--secondary"
            onClick={returnToLanding}
            data-testid="btn-ending-replay-story"
          >
            REJOUER L&apos;HISTOIRE DEPUIS LE DÉBUT
          </button>
        </footer>
      </div>
    </section>
  )
}
