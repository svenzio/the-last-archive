import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  CINEMATIC_ACTS,
  CINEMATIC_TOTAL_DURATION,
  getActForElapsed,
} from '../../data/cinematicActs'
import { narratorEngine } from '../../ai/narratorEngine'
import { soundEngine } from '../../audio/soundEngine'

export function IntroOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const cinematicStartedAt = useArchiveStore((state) => state.cinematicStartedAt)
  const cinematicFadeOut = useArchiveStore((state) => state.cinematicFadeOut)
  const enterArchive = useArchiveStore((state) => state.enterArchive)
  const finishCinematic = useArchiveStore((state) => state.finishCinematic)

  const [actIndex, setActIndex] = useState(0)
  const [progressPct, setProgressPct] = useState(0)
  const lastSpokenActRef = useRef(-1)

  // Synchronisation de l'acte courant, de la voix-off FR et de la barre de progression (5 Hz, hors useFrame)
  useEffect(() => {
    if (!isCinematicPlaying) {
      lastSpokenActRef.current = -1
      return undefined
    }

    const syncTimeline = () => {
      const elapsed = Math.max(0, (performance.now() - cinematicStartedAt) / 1000)
      const pct = Math.min(100, (elapsed / CINEMATIC_TOTAL_DURATION) * 100)
      const act = getActForElapsed(elapsed)

      setActIndex(act.index)
      setProgressPct(pct)

      if (lastSpokenActRef.current !== act.index) {
        if (lastSpokenActRef.current !== -1) {
          soundEngine.playActTransition()
        }
        lastSpokenActRef.current = act.index
        narratorEngine.speak(act.voiceover)
      }
    }

    syncTimeline()
    const interval = setInterval(syncTimeline, 200)
    return () => {
      clearInterval(interval)
      narratorEngine.stop()
    }
  }, [isCinematicPlaying, cinematicStartedAt])

  // Ouverture en fondu des bandes noires 2.39:1 à la fin de la cinématique
  if (hasEntered && !isCinematicPlaying && cinematicFadeOut) {
    return (
      <div className="cinematic-letterbox cinematic-letterbox--closing" aria-hidden="true">
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--top" />
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--bottom" />
      </div>
    )
  }

  if (hasEntered && isCinematicPlaying) {
    const currentAct = CINEMATIC_ACTS[actIndex] || CINEMATIC_ACTS[0]
    return (
      <div className="cinematic-letterbox" role="status" aria-live="polite">
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--top">
          <div className="cinematic-top-meta">
            <span className="cinematic-act-code">{currentAct.code}</span>
            <span className="cinematic-act-sep" aria-hidden="true">
              //
            </span>
            <span className="cinematic-act-title">{currentAct.title}</span>
          </div>
          <button
            type="button"
            className="cinematic-skip-btn"
            onClick={finishCinematic}
            aria-label="Passer la cinématique (touche Espace)"
          >
            PASSER [ESPACE]
          </button>
        </div>

        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--bottom">
          <div className="cinematic-sub-wrap">
            <p className="cinematic-bar__subtitle">{currentAct.subtitle}</p>
            <div className="cinematic-progress-track" aria-hidden="true">
              <div
                className="cinematic-progress-fill"
                style={{ width: `${progressPct.toFixed(1)}%` }}
              />
            </div>
          </div>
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
            <dt>I · T · C · L</dt>
            <dd>Guide IA · Capteur IoT · Chrono-Bluff · Dédale</dd>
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
          <span className="intro-audio-note">CINÉMATIQUE 4 ACTES · VOIX-OFF &amp; WEB AUDIO</span>
        </div>
      </div>
    </section>
  )
}
