import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  CINEMATIC_TOTAL_DURATION,
  PROLOGUE_ANALYSIS_TEXT,
  PROLOGUE_ANOMALY_SUB,
  PROLOGUE_ANOMALY_TITLE,
  PROLOGUE_DURATION,
  PROLOGUE_PROMPT_TEXT,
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

  const [elapsedSec, setElapsedSec] = useState(0)
  const lastTransmittedActRef = useRef(-1)
  const lastTypedStepRef = useRef(0)
  const anomalySoundPlayedRef = useRef(false)

  // Synchronisation fluide du Prologue 6 s + 4 Actes + mode audio HOLO-TRANSMISSION Web Audio (zéro voix robotique)
  useEffect(() => {
    if (!isCinematicPlaying) {
      lastTransmittedActRef.current = -1
      lastTypedStepRef.current = 0
      anomalySoundPlayedRef.current = false
      return undefined
    }

    const syncTimeline = () => {
      const elapsed = Math.max(0, (performance.now() - cinematicStartedAt) / 1000)
      setElapsedSec(elapsed)

      // Micro-impulsions cristallines pendant l'écriture du terminal 2026
      if (elapsed >= 0.15 && elapsed <= 2.55) {
        const step = Math.floor((elapsed - 0.15) * 6)
        if (step > lastTypedStepRef.current) {
          lastTypedStepRef.current = step
          soundEngine.playPrologueTick()
        }
      }

      if (elapsed >= 3.4 && !anomalySoundPlayedRef.current) {
        anomalySoundPlayedRef.current = true
        soundEngine.playActTransition()
      }

      if (elapsed >= PROLOGUE_DURATION) {
        const act = getActForElapsed(elapsed)
        if (lastTransmittedActRef.current !== act.index) {
          if (lastTransmittedActRef.current !== -1) {
            soundEngine.playActTransition()
          }
          lastTransmittedActRef.current = act.index
          soundEngine.playHoloTransmission(1)
        }
      }
    }

    syncTimeline()
    const interval = setInterval(syncTimeline, 65)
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

  // Phase Prologue 6 secondes (0 -> 6.0 s) : Terminal 2026 -> Glitch temporel -> Ouverture 2046
  if (hasEntered && isCinematicPlaying && elapsedSec < PROLOGUE_DURATION) {
    const typeProgress = Math.max(0, Math.min(1, (elapsedSec - 0.15) / 2.4))
    const typedPrompt = PROLOGUE_PROMPT_TEXT.slice(
      0,
      Math.max(1, Math.floor(typeProgress * PROLOGUE_PROMPT_TEXT.length)),
    )
    const showAnalysis = elapsedSec >= 2.65
    const showAnomaly = elapsedSec >= 3.4
    const isGlitching = elapsedSec >= 3.4 && elapsedSec < 5.35
    const isDissolving = elapsedSec >= 5.25
    const prologuePct = Math.min(100, (elapsedSec / PROLOGUE_DURATION) * 100)

    return (
      <div
        className={`prologue-overlay ${isGlitching ? 'prologue-overlay--glitch' : ''} ${
          isDissolving ? 'prologue-overlay--dissolving' : ''
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="prologue-topbar">
          <div className="cinematic-top-meta">
            <span className="cinematic-act-code">PROLOGUE · 2026 → 2046</span>
            <span className="cinematic-act-sep" aria-hidden="true">
              //
            </span>
            <span className="cinematic-act-title">TERMINAL ARCHIVISTIQUE</span>
          </div>
          <button
            type="button"
            className="cinematic-skip-btn"
            onClick={finishCinematic}
            aria-label="Passer le prologue et la cinématique (touche Espace)"
          >
            PASSER [ESPACE]
          </button>
        </div>

        <div className="prologue-terminal">
          <p className="prologue-terminal__meta">
            SESSION_2026-12-03 // ORIGINE INCONNUE · SIGNAL LOCAL
          </p>

          <p className="prologue-terminal__prompt">
            <span>{typedPrompt}</span>
            <span className="prologue-cursor" aria-hidden="true" />
          </p>

          {showAnalysis && (
            <p className="prologue-terminal__analysis">{PROLOGUE_ANALYSIS_TEXT}</p>
          )}

          {showAnomaly && (
            <div className="prologue-anomaly-box">
              <span className="prologue-anomaly-box__title">{PROLOGUE_ANOMALY_TITLE}</span>
              <span className="prologue-anomaly-box__sub">{PROLOGUE_ANOMALY_SUB}</span>
            </div>
          )}

          <div className="prologue-progress-track" aria-hidden="true">
            <div
              className="prologue-progress-fill"
              style={{ width: `${prologuePct.toFixed(1)}%` }}
            />
          </div>
        </div>
      </div>
    )
  }

  // Phase Survol 4 Actes dans le musée lumineux (6.0 -> 41.0 s)
  if (hasEntered && isCinematicPlaying) {
    const currentAct = getActForElapsed(elapsedSec)
    const progressPct = Math.min(100, (elapsedSec / CINEMATIC_TOTAL_DURATION) * 100)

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
          Projeté de 2026 vers 2046 par un prompt inconnu, vos souvenirs du futur s&apos;effacent.
          Explorez la galerie lumineuse et restaurez cinq avancées décisives de l&apos;Humanité
          (2006–2046) avant qu&apos;elles ne disparaissent.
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
            <dt>V · I · T · C · L</dt>
            <dd>Vocal · Guide IA · Capteur IoT · Chrono-Bluff · Dédale</dd>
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
          <span className="intro-audio-note">PROLOGUE 2026→2046 · HOLO-TRANSMISSION WEB AUDIO</span>
        </div>
      </div>
    </section>
  )
}
