import { useEffect, useRef } from 'react'
import { CINEMATIC_TOTAL_DURATION, WAKEUP_START_SEC } from '../../data/cinematicActs'
import { buildFilmGrainPattern, clamp, seeded, smoothstep } from './cinema/cinemaPools'
import { renderAct1, renderAct2, renderAct3 } from './cinema/renderActsEarly'
import { renderAct4, renderAct5, renderAct6Wakeup } from './cinema/renderActsLate'

const TRANSITION_HALF_WINDOW = 0.225 // Fenêtre 0.45 s centrée sur chaque frontière d'acte

function boundaryBell(elapsedSec, center) {
  const dist = Math.abs(elapsedSec - center)
  if (dist >= TRANSITION_HALF_WINDOW) return 0
  const u = 1 - dist / TRANSITION_HALF_WINDOW
  return u * u * (3 - 2 * u)
}

// Transitions optiques fluides aux 5 frontières d'actes (fonction pure, 0 allocation mémoire)
function renderActTransition(ctx, w, h, elapsedSec) {
  const cx = w * 0.5
  const cy = h * 0.5

  // 9.0 s (Acte I -> II) : légère surcharge électrique cyan (flash radial bref, alpha <= 0.35)
  const f12 = boundaryBell(elapsedSec, 9.0)
  if (f12 > 0.005) {
    const alpha = f12 * 0.34
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.hypot(cx, cy) * 0.85)
    grad.addColorStop(0, `rgba(125, 240, 255, ${alpha.toFixed(3)})`)
    grad.addColorStop(0.45, `rgba(34, 211, 238, ${(alpha * 0.58).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  // 17.0 s (Acte II -> III) : flash anamorphique horizontal blanc/cyan centré verticalement
  const f23 = boundaryBell(elapsedSec, 17.0)
  if (f23 > 0.005) {
    const bandH = h * (0.045 + f23 * 0.16)
    const vGrad = ctx.createLinearGradient(0, cy - bandH, 0, cy + bandH)
    vGrad.addColorStop(0, 'rgba(103, 232, 249, 0)')
    vGrad.addColorStop(0.32, `rgba(103, 232, 249, ${(f23 * 0.62).toFixed(3)})`)
    vGrad.addColorStop(0.5, `rgba(248, 254, 255, ${(f23 * 0.94).toFixed(3)})`)
    vGrad.addColorStop(0.68, `rgba(103, 232, 249, ${(f23 * 0.62).toFixed(3)})`)
    vGrad.addColorStop(1, 'rgba(103, 232, 249, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = vGrad
    ctx.fillRect(0, cy - bandH, w, bandH * 2)
    ctx.restore()
  }

  // 27.0 s (Acte III -> IV) : éblouissement solaire doré chaud ouvrant sur 2046
  const f34 = boundaryBell(elapsedSec, 27.0)
  if (f34 > 0.005) {
    ctx.save()
    ctx.fillStyle = `rgba(255, 244, 214, ${(f34 * 0.92).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  // 38.0 s (Acte IV -> V) : onde de distorsion / flash d'alerte ambre-rouge
  const f45 = boundaryBell(elapsedSec, 38.0)
  if (f45 > 0.005) {
    ctx.save()
    ctx.fillStyle = `rgba(255, 90, 60, ${(f45 * 0.45).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
    const ringR = Math.hypot(cx, cy) * (0.18 + (1 - f45) * 0.72)
    ctx.strokeStyle = `rgba(255, 196, 140, ${(f45 * 0.55).toFixed(3)})`
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 47.0 s (Acte V -> VI) : fondu noir organique rapide (monte à 0.95 puis redescend à 0)
  const f56 = boundaryBell(elapsedSec, WAKEUP_START_SEC)
  if (f56 > 0.005) {
    ctx.save()
    ctx.fillStyle = `rgba(2, 4, 8, ${(f56 * 0.95).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
}

export function CinematicIntroCanvas({ startedAt, runId = 0 }) {
  const canvasRef = useRef(null)
  const blurVeilRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    let w = window.innerWidth
    let h = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const grainPattern = buildFilmGrainPattern(ctx)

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
    let lastBlurPx = -1

    const frame = () => {
      const elapsed = clamp((performance.now() - startedAt) / 1000, 0, CINEMATIC_TOTAL_DURATION)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Micro-décalage horizontal de 6 px durant l'onde de rupture (38.0 s ± 0.225 s)
      const shift45 = boundaryBell(elapsed, 38.0)
      const microShiftX = shift45 > 0.005 ? Math.sin(elapsed * 96) * 6 * shift45 : 0

      // Encadrement strict save/restore autour de chaque acte (zéro fuite de transform ou d'alpha)
      ctx.save()
      if (microShiftX !== 0) {
        ctx.translate(microShiftX, 0)
      }
      if (elapsed < 9.0) {
        renderAct1(ctx, w, h, elapsed)
      } else if (elapsed < 17.0) {
        renderAct2(ctx, w, h, elapsed)
      } else if (elapsed < 27.0) {
        renderAct3(ctx, w, h, elapsed)
      } else if (elapsed < 38.0) {
        renderAct4(ctx, w, h, elapsed)
      } else if (elapsed < WAKEUP_START_SEC) {
        renderAct5(ctx, w, h, elapsed)
      } else {
        renderAct6Wakeup(ctx, w, h, elapsed)
      }
      ctx.restore()

      // Grain pellicule 35 mm subtil sur les Actes I à V, fondu doux au réveil (0 allocation)
      if (grainPattern && elapsed < WAKEUP_START_SEC + 1.8) {
        const grainAlpha =
          elapsed < WAKEUP_START_SEC
            ? 0.56
            : (1 - smoothstep(WAKEUP_START_SEC, WAKEUP_START_SEC + 1.8, elapsed)) * 0.56
        if (grainAlpha > 0.02) {
          ctx.save()
          ctx.globalAlpha = grainAlpha
          const ox = Math.floor(seeded(elapsed * 91.3) * 128)
          const oy = Math.floor(seeded(elapsed * 53.7 + 4) * 128)
          ctx.translate(-ox, -oy)
          ctx.fillStyle = grainPattern
          ctx.fillRect(ox, oy, w + 128, h + 128)
          ctx.restore()
        }
      }

      // Transitions optiques aux frontières d'actes en fin de frame (0 allocation)
      renderActTransition(ctx, w, h, elapsed)

      // Flou optique de réveil qui se résorbe avec les 2 clignements de paupières (Acte VI)
      const blurEl = blurVeilRef.current
      if (blurEl) {
        if (elapsed >= WAKEUP_START_SEC) {
          const lt = elapsed - WAKEUP_START_SEC
          const blurPx = lt < 5.6 ? Math.round((1 - smoothstep(0.6, 5.6, lt)) * 15 * 10) / 10 : 0
          if (blurPx !== lastBlurPx) {
            lastBlurPx = blurPx
            blurEl.style.backdropFilter = blurPx > 0.1 ? `blur(${blurPx}px)` : 'none'
            blurEl.style.webkitBackdropFilter = blurPx > 0.1 ? `blur(${blurPx}px)` : 'none'
            blurEl.style.opacity = blurPx > 0.1 ? '1' : '0'
          }
        } else if (lastBlurPx !== 0) {
          lastBlurPx = 0
          blurEl.style.backdropFilter = 'none'
          blurEl.style.webkitBackdropFilter = 'none'
          blurEl.style.opacity = '0'
        }
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [startedAt, runId])

  return (
    <>
      <div ref={blurVeilRef} className="cinema-blur-veil" aria-hidden="true" />
      <canvas ref={canvasRef} className="cinema-canvas" aria-hidden="true" />
    </>
  )
}
