import { useEffect, useRef } from 'react'
import { CINEMATIC_TOTAL_DURATION, WAKEUP_START_SEC } from '../../data/cinematicActs'
import { buildFilmGrainPattern, clamp, seeded, smoothstep } from './cinema/cinemaPools'
import { renderAct1, renderAct2, renderAct3 } from './cinema/renderActsEarly'
import { renderAct4, renderAct5, renderAct6Wakeup } from './cinema/renderActsLate'

export function CinematicIntroCanvas({ startedAt }) {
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
  }, [startedAt])

  return (
    <>
      <div ref={blurVeilRef} className="cinema-blur-veil" aria-hidden="true" />
      <canvas ref={canvasRef} className="cinema-canvas" aria-hidden="true" />
    </>
  )
}
