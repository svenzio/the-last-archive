import { useArchiveStore } from '../../store/useArchiveStore'

export function IntroOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const enterArchive = useArchiveStore((state) => state.enterArchive)

  if (hasEntered) return null

  return (
    <section className="intro-overlay" aria-labelledby="intro-title">
      <div className="intro-panel">
        <p className="intro-eyebrow">NUIT DE L&apos;INFO 2026 // ARCHIVE ORBITALE 01</p>

        <h1 id="intro-title" className="intro-title">
          THE LAST ARCHIVE
        </h1>

        <p className="intro-subtitle">
          Cinq fragments préservés de la mémoire humaine, suspendus dans le silence spatial.
          Parcourez la galerie et restaurez chaque notice.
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
            <dd>Consulter une archive holographique</dd>
          </div>
          <div className="intro-controls__row">
            <dt>M</dt>
            <dd>Activer ou couper l&apos;ambiance sonore</dd>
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
