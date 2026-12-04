import { useArchiveStore } from '../../store/useArchiveStore'

const JURY_CHALLENGES = [
  { id: 'casino', label: 'CASINO IA (CGI)', testId: 'jury-pill-casino', tone: 'gold' },
  { id: 'frugal', label: 'IA FRUGALE (FST-UN)', testId: 'jury-pill-frugal', tone: 'cyan' },
  { id: 'greenskill', label: 'GREENSKILL (SALVIA)', testId: 'jury-pill-greenskill', tone: 'mint' },
  { id: 'iot', label: 'JUMEAU IoT (EPSI)', testId: 'jury-pill-iot', tone: 'blue' },
  { id: 'laser', label: 'DÉDALE LASER', testId: 'jury-pill-laser', tone: 'violet' },
]

export function LandingOverlay() {
  const hasStarted = useArchiveStore((state) => state.hasStarted)
  const startStoryMode = useArchiveStore((state) => state.startStoryMode)
  const startFreeMode = useArchiveStore((state) => state.startFreeMode)
  const openJuryChallenge = useArchiveStore((state) => state.openJuryChallenge)

  if (hasStarted) return null

  return (
    <section
      className="landing-overlay"
      aria-labelledby="intro-title"
      data-testid="landing-overlay"
    >
      <div className="landing-shell">
        <header className="landing-header">
          <p className="landing-eyebrow">
            NUIT DE L&apos;INFO 2026 // DOUBLE MUSÉE INTERACTIF 3D · 100 % HORS LIGNE
          </p>
          <h1 id="intro-title" className="landing-title">
            THE LAST ARCHIVE
          </h1>
          <p className="landing-subtitle">
            « 2046 · 2006 · 2026 — Vingt ans pour comprendre, vingt ans pour revenir. »
          </p>
        </header>

        <div className="landing-cards" role="group" aria-label="Choix du mode de départ">
          {/* Carte 1 : Mode Immersif — Histoire & Quêtes */}
          <button
            type="button"
            className="landing-card landing-card--story"
            onClick={startStoryMode}
            data-testid="btn-start-story"
            autoFocus
          >
            <div className="landing-card__top">
              <span className="landing-badge landing-badge--story">EXPÉRIENCE COMPLÈTE</span>
              <span className="landing-card__tag">24 S INTRO 3D + 2 QCM</span>
            </div>

            <h2 className="landing-card__title">MODE IMMERSIF — HISTOIRE &amp; QUÊTES</h2>

            <p className="landing-card__desc">
              Vivez l&apos;aventure scénarisée complète : réveil en 2046, exploration du Musée du
              Futur (8 innovations) et QCM 1 (80 %), effondrement vers le Musée Ancien (2006) puis
              QCM 2 (80 %) pour revenir sain et sauf en 2026.
            </p>

            <ol className="landing-steps" aria-hidden="true">
              <li>
                <span>01</span> Intro 3D chambre 2046 (passable par Espace)
              </li>
              <li>
                <span>02</span> Musée du Futur 2046 → QCM 1 → Trou Noir
              </li>
              <li>
                <span>03</span> Musée Ancien 2006 → QCM 2 → Retour en 2026
              </li>
            </ol>

            <span className="landing-card__cta">LANCER L&apos;HISTOIRE COMPLÈTE →</span>
          </button>

          {/* Carte 2 : Mode Visiteur Direct — Visite Libre */}
          <button
            type="button"
            className="landing-card landing-card--free"
            onClick={startFreeMode}
            data-testid="btn-start-free"
          >
            <div className="landing-card__top">
              <span className="landing-badge landing-badge--free">ACCÈS IMMÉDIAT</span>
              <span className="landing-card__tag">SANS QUÊTE · SANS QCM</span>
            </div>

            <h2 className="landing-card__title">MODE VISITEUR DIRECT — VISITE LIBRE</h2>

            <p className="landing-card__desc">
              Entrez immédiatement dans les galeries sans cinématique ni verrou : parcourez à votre
              rythme le Musée du Futur (2046) et le Musée Ancien (2006) avec leurs visiteurs 3D et
              changez d&apos;époque à tout moment.
            </p>

            <ul className="landing-steps landing-steps--free" aria-hidden="true">
              <li>
                <span>2046</span> 8 pièces prospectives (IA frugale, Fusion, Bio-matériaux…)
              </li>
              <li>
                <span>2006</span> 6 pièces rétro authentiques (CRT, Clapet, MP3, Web 2.0…)
              </li>
              <li>
                <span>[X]</span> Bascule instantanée entre les deux musées · Aide [H]
              </li>
            </ul>

            <span className="landing-card__cta">ENTRER EN VISITE LIBRE →</span>
          </button>
        </div>

        <nav
          className="jury-bar"
          aria-label="Accès direct défis Jury"
          data-testid="landing-jury-bar"
        >
          <span className="jury-bar__label">ACCÈS DIRECT DÉFIS (JURY)</span>
          <div className="jury-bar__pills">
            {JURY_CHALLENGES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`jury-pill jury-pill--${item.tone}`}
                data-testid={item.testId}
                onClick={() => openJuryChallenge(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <footer className="landing-footer">
          <span>ZQSD / Flèches : Marcher · Souris : Regarder · E : Archive · H : Guide complet</span>
          <span>Audio débloqué au démarrage · 0 € · 100 % Offline PWA</span>
        </footer>
      </div>
    </section>
  )
}
