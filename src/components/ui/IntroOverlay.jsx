import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  CINEMATIC_ACTS,
  CINEMATIC_TOTAL_DURATION,
  WAKEUP_START_SEC,
  getActForElapsed,
} from '../../data/cinematicActs'
import { soundEngine } from '../../audio/soundEngine'
import { CinematicIntroCanvas } from './CinematicIntroCanvas'

function formatTimecode(sec) {
  const s = Math.max(0, Math.min(Math.floor(sec), Math.floor(CINEMATIC_TOTAL_DURATION)))
  return `00:${String(s).padStart(2, '0')}`
}

export function IntroOverlay() {
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const cinematicStartedAt = useArchiveStore((state) => state.cinematicStartedAt)
  const cinematicFadeOut = useArchiveStore((state) => state.cinematicFadeOut)
  const introRunId = useArchiveStore((state) => state.introRunId)
  const enterArchive = useArchiveStore((state) => state.enterArchive)
  const finishCinematic = useArchiveStore((state) => state.finishCinematic)
  const setBedroomIntroActive = useArchiveStore((state) => state.setBedroomIntroActive)

  const [elapsedSec, setElapsedSec] = useState(0)
  const firedCuesRef = useRef(new Set())

  // Timeline audio & voix d'Eliott synchronisée au millimètre sur 24 s (zéro temps mort)
  useEffect(() => {
    if (!isCinematicPlaying) {
      firedCuesRef.current.clear()
      setBedroomIntroActive(false)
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
      // Bascule silencieuse pendant le noir complet (18.75..20.25 s) : démonte BedroomIntro3D et réactive le musée
      setBedroomIntroActive(elapsed < 19.25)

      // 0.0 s -> 3.5 s : pénombre 2026, froissement des draps + fermeture des paupières
      if (elapsed >= 0.0 && elapsed < 3.5) {
        triggerOnce('t1_sheets', () => {
          soundEngine.duckCinematicDrone(0.05, 0.35)
          soundEngine.playBedSheetsRustle()
        })
      }

      // 3.5 s : bascule lumineuse 2046 + alarme sobre + ambiance ville 2046 (navettes Doppler)
      if (elapsed >= 3.5 && elapsed < 18.2) {
        triggerOnce('t2_2046_city', () => {
          soundEngine.playAlarm2046()
          soundEngine.startCity2046Ambience(0.36)
        })
      }

      // 4.8 s : voix réelle Eliott (« Mmh... attends... il est quelle heure là ? », ducking -5 dB auto)
      if (elapsed >= 4.8 && elapsed < 9.5) {
        triggerOnce('t2_voice_wakeup', () => {
          soundEngine.playVoiceWakeup()
        })
      }

      // 9.5 s : approche baie vitrée (2 pas) + fixe 2046 -> voix choc Eliott + acouphène
      if (elapsed >= 9.5 && elapsed < 15.5) {
        triggerOnce('t3_shock_voice', () => {
          soundEngine.playFootstep()
          soundEngine.playVoiceShock2046()
          soundEngine.playShockTinnitus()
        })
      }
      if (elapsed >= 10.35 && elapsed < 12.0) {
        triggerOnce('t3_step2', () => soundEngine.playFootstep())
      }

      // 15.5 s : vertige progressif -> voix évanouissement Eliott
      if (elapsed >= 15.5 && elapsed < 18.2) {
        triggerOnce('t4_voice_faint', () => {
          soundEngine.playVoiceFaint()
        })
      }

      // 18.2 s : basculement caméra au sol + impact lourd parquet + coupure étouffée de la ville 2046
      if (elapsed >= 18.2 && elapsed < WAKEUP_START_SEC) {
        triggerOnce('t4_faint_thud', () => {
          soundEngine.duckCinematicDrone(0.03, 0.4)
          soundEngine.muffleAndStopCity2046Ambience()
          soundEngine.playFaintThud()
        })
      }

      // 20.0 s -> 24.0 s : réveil dans Salle 1 lumineuse du musée 2046
      if (elapsed >= WAKEUP_START_SEC) {
        triggerOnce('t5_awakening', () => {
          soundEngine.playAwakeningChime()
          soundEngine.duckCinematicDrone(0.14, 1.4)
        })
      }
    }

    syncTimeline()
    const interval = setInterval(syncTimeline, 55)
    return () => {
      clearInterval(interval)
    }
  }, [isCinematicPlaying, cinematicStartedAt, introRunId, setBedroomIntroActive])

  if (hasEntered && !isCinematicPlaying && cinematicFadeOut) {
    return (
      <div className="cinematic-letterbox cinematic-letterbox--closing" aria-hidden="true">
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--top" />
        <div className="cinematic-letterbox__bar cinematic-letterbox__bar--bottom" />
      </div>
    )
  }

  // Intro 3D temps réel « Réveil en 2046 » (24 s, 5 temps, voix réelles + trafic aérien)
  if (hasEntered && isCinematicPlaying) {
    const currentAct = getActForElapsed(elapsedSec)
    const progressPct = Math.min(100, (elapsedSec / CINEMATIC_TOTAL_DURATION) * 100)

    return (
      <div
        className={`intro-overlay cinema-intro cinema-intro--live3d ${
          currentAct.index === 4 ? 'cinema-intro--wakeup' : ''
        }`}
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
                {formatTimecode(elapsedSec)} / 00:24
              </span>
            </div>
            <button
              type="button"
              className="cinematic-skip-btn"
              onClick={() => finishCinematic(true)}
              aria-label="Passer l'introduction (touche Espace)"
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
          Endormi le 3 décembre 2026 à Lille, vous vous réveillez vingt ans plus tard en 2046.
          Explorez la galerie lumineuse, restaurez cinq avancées décisives de l&apos;Humanité et
          ramenez-les vingt ans en arrière, jusqu&apos;en 2006.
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
            <dd>Restaurer une archive · Interagir</dd>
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
            INTRO 3D TEMPS RÉEL (24 S) · VOIX &amp; VILLE 2046 · 20 PISTES MP3
          </span>
        </div>
      </div>
    </section>
  )
}
