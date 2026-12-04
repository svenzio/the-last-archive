import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { soundEngine } from '../../audio/soundEngine'
import { clamp, seeded, smoothstep } from './cinema/cinemaPools'

const REWIND_DURATION_SEC = 5.6

// Bandes VHS pré-allouées hors boucle RAF (0 allocation par frame)
const TAPE_TRACKING_BANDS = Array.from({ length: 18 }, (_, i) => ({
  y: seeded(i * 19 + 3),
  h: 0.004 + seeded(i * 31 + 7) * 0.016,
  speed: 0.45 + seeded(i * 43 + 5) * 1.4,
  dir: i % 2 === 0 ? 1 : -1,
}))

function drawClosingEyelids(ctx, w, h, open) {
  if (open >= 0.996) return
  if (open <= 0.004) {
    ctx.fillStyle = '#050608'
    ctx.fillRect(0, 0, w, h)
    return
  }
  const cy = h * 0.5
  const gapHalf = open * h * 0.62
  const curveDepth = (1 - open * 0.74) * h * 0.14
  ctx.save()
  ctx.fillStyle = '#050608'
  ctx.shadowColor = '#050608'
  ctx.shadowBlur = Math.max(8, (1 - open) * 46)
  ctx.beginPath()
  ctx.moveTo(-40, -40)
  ctx.lineTo(w + 40, -40)
  ctx.lineTo(w + 40, cy - gapHalf + curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy - gapHalf - curveDepth, -40, cy - gapHalf + curveDepth)
  ctx.closePath()
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(-40, h + 40)
  ctx.lineTo(w + 40, h + 40)
  ctx.lineTo(w + 40, cy + gapHalf - curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy + gapHalf + curveDepth, -40, cy + gapHalf - curveDepth)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function renderRewindFrame(ctx, w, h, sec) {
  const cx = w * 0.5
  const cy = h * 0.5

  // Phase A (0 -> 1.15 s) : paupières qui se ferment doucement sur la Salle 2
  if (sec < 1.15) {
    ctx.clearRect(0, 0, w, h)
    const open = 1 - smoothstep(0.05, 1.08, sec)
    drawClosingEyelids(ctx, w, h, open)
    return
  }

  // Phase B (1.15 -> 5.6 s) : rembobinage analogique VHS / bande magnétique 2046 -> 2026 -> 2006
  const rt = clamp(sec - 1.15, 0, 4.45)
  const u = clamp(rt / 4.25, 0, 1)

  // Fond cathodique sombre chaleureux (zéro néon violet criard)
  ctx.fillStyle = '#0a0c10'
  ctx.fillRect(0, 0, w, h)

  const warmGlow = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.hypot(cx, cy) * 0.8)
  warmGlow.addColorStop(0, 'rgba(224, 184, 118, 0.14)')
  warmGlow.addColorStop(0.55, 'rgba(92, 128, 114, 0.08)')
  warmGlow.addColorStop(1, 'rgba(8, 10, 14, 0)')
  ctx.fillStyle = warmGlow
  ctx.fillRect(0, 0, w, h)

  // Bandes horizontales de défilement de bande magnétique (VHS tracking)
  ctx.save()
  for (let i = 0; i < TAPE_TRACKING_BANDS.length; i += 1) {
    const b = TAPE_TRACKING_BANDS[i]
    const y = ((b.y - rt * b.speed * 0.75 * b.dir) % 1 + 1) % 1
    const py = y * h
    const ph = Math.max(1.5, b.h * h)
    const alpha = 0.05 + 0.09 * Math.abs(Math.sin(rt * 19 + i * 2.1))
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(232, 198, 140, ${alpha.toFixed(3)})`
        : `rgba(206, 218, 212, ${(alpha * 0.85).toFixed(3)})`
    ctx.fillRect(0, py, w, ph)
  }

  // Scanlines cathodiques très fines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1)
  }
  ctx.restore()

  // Horodatage VCR sobre en haut à gauche
  ctx.save()
  ctx.font = '600 13px "IBM Plex Mono", monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = 'rgba(234, 214, 174, 0.88)'
  ctx.fillText('◄◄ REW  ·  BANDE CHRONOLOGIQUE  ·  -20 ANS AVANT 2026', 32, 28)

  // Compteur qui rembobine fluidement : 2046 -> 2026 -> 2006
  const yearVal = Math.max(2006, Math.round(2046 - smoothstep(0.04, 0.92, u) * 40))
  const yearSize = Math.max(58, Math.min(132, Math.floor(w * 0.1)))
  const jitterX = (1 - smoothstep(0.86, 0.98, u)) * Math.sin(rt * 72) * 3.0

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${yearSize}px "IBM Plex Mono", monospace`
  ctx.fillStyle = 'rgba(130, 201, 158, 0.36)'
  ctx.fillText(String(yearVal), cx - 2.5 + jitterX, cy - 16)
  ctx.fillStyle = 'rgba(226, 180, 107, 0.38)'
  ctx.fillText(String(yearVal), cx + 2.5 + jitterX, cy - 16)
  ctx.fillStyle = '#f2ede2'
  ctx.fillText(String(yearVal), cx + jitterX, cy - 16)

  // Frise chronologique 2046 <- 2026 <- 2006
  const barY = cy + yearSize * 0.62
  ctx.fillStyle = 'rgba(12, 15, 20, 0.85)'
  ctx.fillRect(cx - 210, barY - 15, 420, 30)
  ctx.strokeStyle = 'rgba(226, 180, 107, 0.42)'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - 210, barY - 15, 420, 30)
  ctx.font = '500 13px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#e8dfd0'
  ctx.fillText('2046     ◄     2026     ◄     2006', cx, barY)

  ctx.font = '500 11.5px "IBM Plex Mono", monospace'
  ctx.fillStyle = 'rgba(156, 198, 174, 0.88)'
  ctx.fillText('TRANSFERT MÉMORIEL EN COURS — 5 AVANCÉES SAUVEGARDÉES', cx, barY + 34)
  ctx.restore()

  // Impulsion de démagnétisation CRT chaude à l'arrivée en 2006 (5.15 -> 5.6 s)
  if (sec > 5.15) {
    const flash = smoothstep(5.15, 5.55, sec)
    ctx.fillStyle = `rgba(232, 238, 228, ${(flash * 0.92).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }
}

export function TimeRewind2006Overlay() {
  const ending2006Open = useArchiveStore((state) => state.ending2006Open)
  const ending2006StartedAt = useArchiveStore((state) => state.ending2006StartedAt)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const closeEnding2006 = useArchiveStore((state) => state.closeEnding2006)
  const restartVisit = useArchiveStore((state) => state.restartVisit)
  const replayIntro = useArchiveStore((state) => state.replayIntro)

  const canvasRef = useRef(null)
  const [arrivedRunAt, setArrivedRunAt] = useState(0)
  const arrived2006 = ending2006StartedAt > 0 && arrivedRunAt === ending2006StartedAt
  const lofiStartedRef = useRef(false)
  const rewindStartedRef = useRef(false)

  // Orchestration audio : draps -> rembobinage VHS 2006 -> ambiance PC 2006 + pluie calme
  useEffect(() => {
    if (!ending2006Open) {
      lofiStartedRef.current = false
      rewindStartedRef.current = false
      return undefined
    }

    lofiStartedRef.current = false
    rewindStartedRef.current = false

    const initialSec = Math.max(0, (performance.now() - ending2006StartedAt) / 1000)
    if (initialSec < 1.1) {
      soundEngine.playBedSheetsRustle()
    }

    const syncAudio = () => {
      const st = useArchiveStore.getState()
      const sec = Math.max(0, (performance.now() - st.ending2006StartedAt) / 1000)
      if (sec >= 1.05 && !rewindStartedRef.current && sec < REWIND_DURATION_SEC) {
        rewindStartedRef.current = true
        soundEngine.playRewind2006()
      }
      if (sec >= REWIND_DURATION_SEC) {
        setArrivedRunAt(st.ending2006StartedAt)
        if (!lofiStartedRef.current) {
          lofiStartedRef.current = true
          soundEngine.playLofi2006Room()
        }
      }
    }

    const timer = setInterval(syncAudio, 80)
    return () => {
      clearInterval(timer)
    }
  }, [ending2006Open, ending2006StartedAt])

  // Raccourcis clavier (Espace pour passer le rembobinage, Échap pour revenir au musée)
  useEffect(() => {
    if (!ending2006Open) return undefined
    const onKeyDown = (event) => {
      if (event.code === 'Escape' || event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeEnding2006()
      } else if ((event.code === 'Space' || event.key === ' ') && !arrived2006) {
        event.preventDefault()
        event.stopPropagation()
        setArrivedRunAt(useArchiveStore.getState().ending2006StartedAt)
        if (!lofiStartedRef.current) {
          lofiStartedRef.current = true
          soundEngine.stopCinematicScore()
          soundEngine.playLofi2006Room()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [ending2006Open, arrived2006, closeEnding2006])

  // Boucle canvas 60 FPS pendant la phase de rembobinage (0 draw call WebGL, 0 alloc)
  useEffect(() => {
    if (!ending2006Open || arrived2006) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    let w = window.innerWidth
    let h = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
    }
    resize()
    window.addEventListener('resize', resize)

    let rafId = 0
    const frame = () => {
      const st = useArchiveStore.getState()
      if (!st.ending2006Open) return
      const sec = Math.max(0, (performance.now() - st.ending2006StartedAt) / 1000)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderRewindFrame(ctx, w, h, sec)
      if (sec < REWIND_DURATION_SEC) {
        rafId = requestAnimationFrame(frame)
      }
    }
    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [ending2006Open, arrived2006])

  if (!ending2006Open) return null

  const handleSkipRewind = () => {
    setArrivedRunAt(useArchiveStore.getState().ending2006StartedAt)
    if (!lofiStartedRef.current) {
      lofiStartedRef.current = true
      soundEngine.stopCinematicScore()
      soundEngine.playLofi2006Room()
    }
  }

  const handleReplayStory = () => {
    closeEnding2006()
    restartVisit()
    replayIntro()
  }

  return (
    <div
      className={`ending-2006-overlay ${arrived2006 ? 'ending-2006-overlay--crt' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-2006-title"
      data-stage={arrived2006 ? 'crt-2006' : 'rewind'}
    >
      {!arrived2006 ? (
        <>
          <canvas ref={canvasRef} className="ending-2006-canvas" aria-hidden="true" />
          <button
            type="button"
            className="blackhole-skip-btn"
            onClick={handleSkipRewind}
            aria-label="Passer le rembobinage vers 2006"
          >
            PASSER [ESPACE]
          </button>
        </>
      ) : (
        <section className="crt2006-shell">
          <div className="crt2006-screen">
            <header className="crt2006-topbar">
              <span>POSTE-LILLE-01 // TTY1 · 03/12/2006 · 22:04</span>
              <span className="crt2006-badge">ARC COMPLET : 2026 → 2046 → 2006</span>
            </header>

            <div className="crt2006-body">
              <p className="crt2006-kicker">
                MÉMOIRE TEMPORELLE TRANSFÉRÉE · -20 ANS AVANT LE PRÉSENT
              </p>
              <h1 id="ending-2006-title" className="crt2006-title">
                3 DÉCEMBRE 2006 — LÀ OÙ TOUT A COMMENCÉ
              </h1>
              <p className="crt2006-lead">
                Le ventilateur de l&apos;ordinateur bourdonne doucement tandis que la pluie tombe sur
                Lille. Vingt ans avant la Nuit de l&apos;Info 2026 — et quarante ans avant
                l&apos;Âge d&apos;Or de 2046 — vous déposez ici le plan des cinq percées
                scientifiques et humaines qui ont sauvé le siècle.
              </p>

              <div className="crt2006-archive-box">
                <div className="crt2006-archive-box__head">
                  <span>DOSSIER TRANSMIS EN 2006 (2012–2044)</span>
                  <span>
                    {discoveredIds.length} / {EXHIBITS.length} ARCHIVES CONSULTÉES EN GALERIE
                  </span>
                </div>
                <ul className="crt2006-list">
                  {EXHIBITS.map((ex) => {
                    const restored = discoveredIds.includes(ex.id)
                    return (
                      <li key={ex.id} className="crt2006-list__item">
                        <span className="crt2006-list__year">[{ex.year}]</span>
                        <span className="crt2006-list__name">{ex.title}</span>
                        <span
                          className={`crt2006-list__status ${
                            restored ? 'crt2006-list__status--ok' : ''
                          }`}
                        >
                          {restored ? 'RESTAURÉE & TRANSMISE' : 'ARCHIVE TRANSMISE'}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <footer className="crt2006-footer">
              <button
                type="button"
                className="crt2006-btn crt2006-btn--primary"
                data-testid="btn-ending-continue"
                onClick={closeEnding2006}
                autoFocus
              >
                CONTINUER L&apos;EXPLORATION DU MUSÉE
              </button>
              <button
                type="button"
                className="crt2006-btn crt2006-btn--secondary"
                data-testid="btn-ending-replay"
                onClick={handleReplayStory}
              >
                REJOUER L&apos;HISTOIRE
              </button>
            </footer>
          </div>
        </section>
      )}
    </div>
  )
}
