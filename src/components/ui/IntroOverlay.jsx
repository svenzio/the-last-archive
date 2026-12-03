import { useEffect, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

export function IntroOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const enterArchive = useArchiveStore((state) => state.enterArchive)
  const finishCinematic = useArchiveStore((state) => state.finishCinematic)

  const [cinematicPhase, setCinematicPhase] = useState(0)

  // Séquençage chronologique discret des 2 sous-titres pendant la cinématique de 5 secondes
  useEffect(() => {
    if (!isCinematicPlaying) {
      return undefined
    }
    const resetTimer = setTimeout(() => setCinematicPhase(0), 0)
    const phaseTimer = setTimeout(() => setCinematicPhase(1), 2100)
    return () => {
      clearTimeout(resetTimer)
      clearTimeout(phaseTimer)
    }
  }, [isCinematicPlaying])

  if (hasEntered && isCinematicPlaying) {
    return (
      <div className="cinematic-overlay" role="status" aria-live="polite">
        <div className="cinematic-bar">
          <div className="cinematic-bar__text">
            <span className="cinematic-bar__tag">
              {cinematicPhase === 0 ? 'SAUT TEMPOREL · 2046 → 2026' : 'ALERTE MÉMORIELLE · 20 %'}
            </span>
            <p className="cinematic-bar__subtitle">
              {cinematicPhase === 0
                ? 'ANOMALIE TEMPORELLE : 2046 → 2026'
                : "VOS SOUVENIRS DU FUTUR S'EFFACENT. RESTAUREZ LES 5 INNOVATIONS CLÉS."}
            </p>
          </div>
          <button
            type="button"
            className="cinematic-skip-btn"
            onClick={finishCinematic}
            aria-label="Passer la cinématique (touche Espace)"
          >
            [ESPACE] PASSER
          </button>
        </div>
      </div>
    )
  }

  if (hasEntered) return null

  return (
    <section className="intro-overlay" aria-labelledby="intro-title">
      <div className="intro-panel">
        <p className="intro-eyebrow">
          NUIT DE L&apos;INFO 2026 // MUSÉE DES RÉUSSITES DE L&apos;HUMANITÉ · 2006–2046
        </p>

        <h1 id="intro-title" className="intro-title">
          THE LAST ARCHIVE
        </h1>

        <p className="intro-subtitle">
          De retour de 2046, vos souvenirs du futur s&apos;effacent. Explorez la galerie et
          restaurez cinq avancées décisives de l&apos;Humanité (2006–2046) avant qu&apos;elles ne
          disparaissent.
        </p>

        <dl className="intro-controls">
          <div className="intro-controls__row">
            <dt>ZQSD / FLÈCHES</dt>
            <dd>Déplacement dans la galerie</dd>
          </div>
          <div className="intro-controls__row">
            <dt>SOURIS</dt>
            <dd>Regard libre à la première personne</dd>
          </div>
          <div className="intro-controls__row">
            <dt>CLIC / E</dt>
            <dd>Restaurer et consulter une archive</dd>
          </div>
          <div className="intro-controls__row">
            <dt>TAB / M</dt>
            <dd>Index rapide des archives · Son ON/OFF</dd>
          </div>
        </dl>

        <div className="intro-actions">
          <button
            type="button"
            className="intro-enter-btn"
            onClick={enterArchive}
            autoFocus
          >
            ENTRER DANS L&apos;ARCHIVE
          </button>
          <span className="intro-audio-note">AMBIANCE SONORE PROCÉDURALE · WEB AUDIO</span>
        </div>
      </div>
    </section>
  )
}
