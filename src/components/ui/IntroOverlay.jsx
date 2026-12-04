import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  CINEMATIC_ACTS,
  CINEMATIC_TOTAL_DURATION,
  getActForElapsed,
} from '../../data/cinematicActs'
import { soundEngine } from '../../audio/soundEngine'
import { CinematicIntroCanvas } from './CinematicIntroCanvas'

function formatTimecode(sec) {
  const s = Math.max(0, Math.min(Math.floor(sec), Math.floor(CINEMATIC_TOTAL_DURATION)))
  return `00:${String(s).padStart(2, '0')}`
}

// Jalons sonores multicouches (en secondes) synchronisés aux 6 actes cinéma
const HOLO_PULSE_TIMES = [18.1, 19.9, 21.7, 23.4, 25.1]

export function IntroOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const cinematicStartedAt = useArchiveStore((state) => state.cinematicStartedAt)
  const cinematicFadeOut = useArchiveStore((state) => state.cinematicFadeOut)
  const introRunId = useArchiveStore((state) => state.introRunId)
  const enterArchive = useArchiveStore((state) => state.enterArchive)
  const finishCinematic = useArchiveStore((state) => state.finishCinematic)

  const [elapsedSec, setElapsedSec] = useState(0)
  const firedCuesRef = useRef(new Set())

  // Orchestration temporelle du sound design multicouche MP3 sur 55 s (zéro voix IA robotique)
  useEffect(() => {
    if (!isCinematicPlaying) {
      firedCuesRef.current.clear()
      return undefined
    }

    firedCuesRef.current.clear()

    const triggerOnce = (cueId, fn) => {
      if (firedCuesRef.current.has(cueId)) return
      firedCuesRef.current.add(cueId)
      fn()
    }

    const syncTimeline = () => {
      const elapsed = Math.max(0, (performance.now() - cinematicStartedAt) / 1000)
      setElapsedSec(elapsed)

      // Acte I (0 -> 9 s) : terminal + battement de cœur & riser de tension
      if (elapsed >= 0.0 && elapsed < 9.0) {
        triggerOnce('act1_typing', () => {
          soundEngine.playTypingGlitch()
          soundEngine.playHeartbeatRiser()
        })
      }

      // Acte II (9 -> 17 s) : emballement du prompt puis impact trou de ver Interstellar/Inception
      if (elapsed >= 9.0 && elapsed < 17.0) {
        triggerOnce('act2_surge', () => {
          soundEngine.playActTransition()
          soundEngine.playTypingGlitch()
        })
      }
      if (elapsed >= 13.8 && elapsed < 17.0) {
        triggerOnce('act2_braam', () => {
          soundEngine.playCinemaBraam(0.56)
        })
      }

      // Acte III (17 -> 27 s) : vortex spatio-temporel + 5 micro-impulsions holo sur les percées
      if (elapsed >= 17.0 && elapsed < 27.0) {
        triggerOnce('act3_warp', () => {
          soundEngine.playTimeWarp(true)
        })
        for (let i = 0; i < HOLO_PULSE_TIMES.length; i += 1) {
          if (elapsed >= HOLO_PULSE_TIMES[i] && elapsed < HOLO_PULSE_TIMES[i] + 1.2) {
            triggerOnce(`act3_holo_${i}`, () => {
              soundEngine.playHoloTransmission(0.52)
            })
          }
        }
      }

      // Acte IV (27 -> 38 s) : nappe harmonique solaire majestueuse + ducking du drone sombre
      if (elapsed >= 26.8 && elapsed < 38.0) {
        triggerOnce('act4_solar', () => {
          soundEngine.duckCinematicDrone(0.11, 1.1)
          soundEngine.playSolarSwell()
        })
      }

      // Acte V (38 -> 47 s) : brisure cristalline + impact grave + aspiration inverse vers 2026
      if (elapsed >= 38.0 && elapsed < 47.0) {
        triggerOnce('act5_rupture', () => {
          soundEngine.duckCinematicDrone(0.24, 0.35)
          soundEngine.playCinemaBraam(0.58)
          soundEngine.playGlassShatter()
        })
      }
      if (elapsed >= 46.1 && elapsed < 47.0) {
        triggerOnce('act5_vacuum', () => {
          soundEngine.duckCinematicDrone(0.05, 0.7)
        })
      }

      // Acte VI (47 -> 55 s) : réveil apaisant, souffle & accord cristallin + Chrono-Scanner
      if (elapsed >= 47.0) {
        triggerOnce('act6_awakening', () => {
          soundEngine.playAwakeningChime()
          soundEngine.duckCinematicDrone(0.16, 1.8)
        })
      }
    }

    syncTimeline()
    const interval = setInterval(syncTimeline, 65)
    return () => {
      clearInterval(interval)
    }
  }, [isCinematicPlaying, cinematicStartedAt, introRunId])

  // Ouverture douce des bandes noires 2.39:1 à la fin de la cinématique
  if (hasEntered && !isCinematicPlaying && cinematicFadeOut) {
    return (
      <div className="cinematic-letterbox cinematic-letterbox--closing" aria-hidden="true">
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--top" />
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--bottom" />
      </div>
    )
  }

  // Court-métrage cinéma 6 actes (55 s)
  if (hasEntered && isCinematicPlaying) {
    const currentAct = getActForElapsed(elapsedSec)
    const progressPct = Math.min(100, (elapsedSec / CINEMATIC_TOTAL_DURATION) * 100)

    return (
      <div
        className={`intro-overlay cinema-intro ${currentAct.index === 5 ? 'cinema-intro--wakeup' : ''}`}
        role="status"
        aria-live="polite"
      >
        <CinematicIntroCanvas startedAt={cinematicStartedAt} runId={introRunId} />

        <div className="cinematic-letterbox cinema-intro__chrome">
          <div className="cinematic-letterbox__bar cinematic-letterbox__bar--top">
            <div className="cinematic-top-meta">
              <span className="cinematic-act-code">{currentAct.code}</span>
              <span className="cinematic-act-sep" aria-hidden="true">
                —
              </span>
              <span className="cinematic-act-title">{currentAct.title}</span>
              <span className="cinema-timecode" aria-hidden="true">
                {formatTimecode(elapsedSec)} / 00:55
              </span>
            </div>
            <button
              type="button"
              className="cinematic-skip-btn"
              onClick={() => finishCinematic(true)}
              aria-label="Passer la cinématique (touche Espace)"
            >
              PASSER [ESPACE]
            </button>
          </div>

          <div className="cinematic-letterbox__bar cinematic-letterbox__bar--bottom">
            <div className="cinematic-sub-wrap">
              <p className="cinematic-bar__subtitle">{currentAct.subtitle}</p>
              <div className="cinema-timeline" aria-hidden="true">
                <div className="cinematic-progress-track">
                  <div
                    className="cinematic-progress-fill"
                    style={{ width: `${progressPct.toFixed(1)}%` }}
                  />
                  {CINEMATIC_ACTS.map((act) => {
                    const leftPct = (act.start / CINEMATIC_TOTAL_DURATION) * 100
                    const isDone = elapsedSec >= act.end
                    const isCurrent = act.index === currentAct.index
                    return (
                      <span
                        key={act.code}
                        className={`cinema-timeline__tick ${
                          isCurrent
                            ? 'cinema-timeline__tick--active'
                            : isDone
                              ? 'cinema-timeline__tick--done'
                              : ''
                        }`}
                        style={{ left: `${leftPct.toFixed(2)}%` }}
                      />
                    )
                  })}
                </div>
                <div className="cinema-timeline__labels">
                  {CINEMATIC_ACTS.map((act) => {
                    const leftPct = (act.start / CINEMATIC_TOTAL_DURATION) * 100
                    const isDone = elapsedSec >= act.end
                    const isCurrent = act.index === currentAct.index
                    return (
                      <span
                        key={act.roman}
                        className={`cinema-timeline__label ${
                          isCurrent
                            ? 'cinema-timeline__label--active'
                            : isDone
                              ? 'cinema-timeline__label--done'
                              : ''
                        }`}
                        style={{ left: `${leftPct.toFixed(2)}%` }}
                      >
                        {act.roman}
                      </span>
                    )
                  })}
                </div>
              </div>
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
            <dt>V · I · T · C · L · F</dt>
            <dd>Vocal · Guide IA · IoT · Bluff · Dédale · Forge</dd>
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
          <span className="intro-audio-note">
            COURT-MÉTRAGE 6 ACTES (55 S) · 10 PISTES MP3 CINÉMA
          </span>
        </div>
      </div>
    </section>
  )
}
