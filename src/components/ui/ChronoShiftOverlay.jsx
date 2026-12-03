import { useEffect, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

const SHIFT_DURATION = 0.48

// Onde de choc visuelle rapide 2D (0 draw call WebGL, 0 allocation par frame, pointer-events: none)
export function ChronoShiftOverlay() {
  const canvasRef = useRef(null)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const chronoShiftAt = useArchiveStore((state) => state.chronoShiftAt)
  const [activeShift, setActiveShift] = useState(null)

  useEffect(() => {
    if (!chronoShiftAt) return undefined
    const id = window.setTimeout(() => {
      setActiveShift({ startedAt: chronoShiftAt, era: eraMode })
    }, 0)
    const endId = window.setTimeout(() => {
      setActiveShift(null)
    }, Math.round(SHIFT_DURATION * 1000) + 40)

    return () => {
      window.clearTimeout(id)
      window.clearTimeout(endId)
    }
  }, [chronoShiftAt, eraMode])

  useEffect(() => {
    if (!activeShift) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    let rafId = 0
    const { startedAt, era } = activeShift
    const to2026 = era === '2026'

    const draw = (now) => {
      const elapsed = Math.max(0, (now - startedAt) / 1000)
      if (elapsed >= SHIFT_DURATION) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
        return
      }

      const t = elapsed / SHIFT_DURATION
      const easeOut = 1 - Math.pow(1 - t, 3)
      const fade = 1 - t
      const w = window.innerWidth
      const h = window.innerHeight
      const cx = w * 0.5
      const cy = h * 0.5
      const maxR = Math.hypot(cx, cy)

      ctx.clearRect(0, 0, w, h)

      // Flash radial subtil + légère vignette de distorsion
      const flashAlpha = Math.sin(t * Math.PI) * (to2026 ? 0.36 : 0.42)
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR)
      if (to2026) {
        grad.addColorStop(0, `rgba(34, 211, 238, ${(flashAlpha * 0.55).toFixed(3)})`)
        grad.addColorStop(0.6, `rgba(230, 162, 69, ${(flashAlpha * 0.32).toFixed(3)})`)
        grad.addColorStop(1, `rgba(4, 10, 24, ${(flashAlpha * 0.9).toFixed(3)})`)
      } else {
        grad.addColorStop(0, `rgba(255, 248, 230, ${(flashAlpha * 0.85).toFixed(3)})`)
        grad.addColorStop(0.55, `rgba(103, 232, 249, ${(flashAlpha * 0.38).toFixed(3)})`)
        grad.addColorStop(1, `rgba(214, 228, 244, ${(flashAlpha * 0.28).toFixed(3)})`)
      }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // Double anneau d'onde de choc radiale (aberration chromatique légère cyan / ambre)
      const ringR = maxR * (0.08 + easeOut * 1.08)
      ctx.lineWidth = Math.max(1.5, 9 * fade)
      ctx.strokeStyle = to2026
        ? `rgba(245, 158, 11, ${(fade * 0.85).toFixed(3)})`
        : `rgba(240, 198, 116, ${(fade * 0.88).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
      ctx.stroke()

      ctx.lineWidth = Math.max(1, 5 * fade)
      ctx.strokeStyle = `rgba(34, 211, 238, ${(fade * 0.78).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(cx, cy, Math.max(6, ringR - 14), 0, Math.PI * 2)
      ctx.stroke()

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [activeShift])

  if (!activeShift) return null

  const is2026 = activeShift.era === '2026'

  return (
    <div className="chrono-shift-overlay" aria-hidden="true">
      <canvas ref={canvasRef} className="chrono-shift-canvas" />
      <div className={`chrono-shift-pill ${is2026 ? 'chrono-shift-pill--2026' : 'chrono-shift-pill--2046'}`}>
        <span className="chrono-shift-pill__dot" />
        <span>
          {is2026
            ? 'CHRONO-SHIFT // ÉPOQUE 2026 — FAILLE DU PRÉSENT'
            : 'CHRONO-SHIFT // ÉPOQUE 2046 — FUTUR ACCOMPLI'}
        </span>
      </div>
    </div>
  )
}
