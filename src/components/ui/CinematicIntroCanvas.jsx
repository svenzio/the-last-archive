import { useEffect, useRef } from 'react'
import { CINEMATIC_TOTAL_DURATION, WAKEUP_START_SEC } from '../../data/cinematicActs'
import { buildFilmGrainPattern, clamp, seeded, smoothstep } from './cinema/cinemaPools'

// Ouverture des paupières 0..1 synchronisée sur la timeline 24 s (voix d'Eliott + chambre 2046)
function computeBedroomEyelidOpen(sec) {
  // Temps 1 (0 -> 3.5 s) : paupières qui se ferment lentement en 2026
  if (sec < 3.5) {
    return 0.72 * (1 - smoothstep(0.8, 3.25, sec))
  }
  // Temps 2 (3.5 -> 9.5 s) : ouverture matinale 2046 avec un léger clignement naturel
  if (sec < 4.55) {
    return smoothstep(3.6, 4.55, sec) * 0.56
  }
  if (sec < 4.92) {
    return 0.56 - smoothstep(4.55, 4.92, sec) * 0.4
  }
  if (sec < 5.95) {
    return 0.16 + smoothstep(4.92, 5.95, sec) * 0.84
  }
  // Temps 3 (9.5 -> 15.5 s) : vision grande ouverte sur le trafic volant et l'horloge 2046
  if (sec < 15.5) {
    return 1.0
  }
  // Temps 4 (15.5 -> 20.0 s) : vertige, chute au sol à 18.2 s, puis noir complet (18.75 -> 20.0 s)
  if (sec < 18.75) {
    return 1.0 - smoothstep(16.1, 18.68, sec)
  }
  if (sec < WAKEUP_START_SEC) {
    return 0.0
  }
  // Temps 5 (20.0 -> 24.0 s) : réveil directement dans la Salle 1 du musée 2046
  const lt = sec - WAKEUP_START_SEC
  if (lt < 0.25) return 0
  if (lt < 1.15) return smoothstep(0.25, 1.15, lt) * 0.54
  if (lt < 1.48) return 0.54 - smoothstep(1.15, 1.48, lt) * 0.36
  if (lt < 3.15) return 0.18 + smoothstep(1.48, 3.15, lt) * 0.82
  return 1.0
}

function drawEyelids(ctx, w, h, open) {
  if (open >= 0.996) return
  if (open <= 0.004) {
    ctx.fillStyle = '#020408'
    ctx.fillRect(0, 0, w, h)
    return
  }

  const cy = h * 0.5
  const gapHalf = open * h * 0.64
  const curveDepth = (1 - open * 0.76) * h * 0.14
  const feather = Math.max(8, (1 - open) * 52)

  ctx.save()
  ctx.fillStyle = '#020408'
  ctx.shadowColor = '#020408'
  ctx.shadowBlur = feather
  ctx.shadowOffsetX = 0

  ctx.shadowOffsetY = 12 * (1 - open)
  ctx.beginPath()
  ctx.moveTo(-40, -40)
  ctx.lineTo(w + 40, -40)
  ctx.lineTo(w + 40, cy - gapHalf + curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy - gapHalf - curveDepth, -40, cy - gapHalf + curveDepth)
  ctx.closePath()
  ctx.fill()

  ctx.shadowOffsetY = -12 * (1 - open)
  ctx.beginPath()
  ctx.moveTo(-40, h + 40)
  ctx.lineTo(w + 40, h + 40)
  ctx.lineTo(w + 40, cy + gapHalf - curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy + gapHalf + curveDepth, -40, cy + gapHalf - curveDepth)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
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
      const sec = clamp((performance.now() - startedAt) / 1000, 0, CINEMATIC_TOTAL_DURATION)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const cx = w * 0.5
      const cy = h * 0.5
      const maxR = Math.hypot(cx, cy)

      // 1. Halo optique matinal discret lors de la bascule lumineuse 2046 (3.5 -> 6.8 s)
      if (sec >= 3.5 && sec < 6.8) {
        const glare = Math.sin(clamp((sec - 3.5) / 3.3, 0, 1) * Math.PI) * 0.2
        if (glare > 0.005) {
          ctx.fillStyle = `rgba(255, 245, 224, ${glare.toFixed(3)})`
          ctx.fillRect(0, 0, w, h)
        }
      }

      // 2. Vignette cinématographique sobre (resserrée sur le choc 12..15.5 s et le vertige 15.5..19 s)
      const shockPulse =
        sec >= 12.0 && sec < 15.5
          ? smoothstep(12.0, 15.2, sec) * (0.24 + 0.08 * Math.sin(sec * 11.5))
          : 0
      const faintTunnel =
        sec >= 15.5 && sec < WAKEUP_START_SEC ? smoothstep(15.5, 18.4, sec) * 0.6 : 0
      const vigStrength = clamp(0.3 + shockPulse + faintTunnel, 0.28, 0.92)
      const innerFrac = clamp(0.46 - faintTunnel * 0.28 - shockPulse * 0.14, 0.14, 0.52)

      const vig = ctx.createRadialGradient(cx, cy, maxR * innerFrac, cx, cy, maxR)
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)')
      vig.addColorStop(1, `rgba(4, 6, 12, ${vigStrength.toFixed(3)})`)
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)

      // 3. Grain pellicule 35 mm très subtil sur la caméra FPS
      if (grainPattern) {
        const grainAlpha =
          sec < WAKEUP_START_SEC ? 0.3 : (1 - smoothstep(WAKEUP_START_SEC, 23.2, sec)) * 0.3
        if (grainAlpha > 0.02) {
          ctx.save()
          ctx.globalAlpha = grainAlpha
          const ox = Math.floor(seeded(sec * 91.3) * 128)
          const oy = Math.floor(seeded(sec * 53.7 + 4) * 128)
          ctx.translate(-ox, -oy)
          ctx.fillStyle = grainPattern
          ctx.fillRect(ox, oy, w + 128, h + 128)
          ctx.restore()
        }
      }

      // 4. Paupières réalistes + écran noir complet lors de l'évanouissement (18.75 -> 20.0 s)
      const open = computeBedroomEyelidOpen(sec)
      drawEyelids(ctx, w, h, open)

      // 5. Flou optique (sommeil -> réveil matinal -> vertige -> réveil Salle 1)
      const blurEl = blurVeilRef.current
      if (blurEl) {
        let blurPx = 0
        if (sec < 3.5) {
          blurPx = smoothstep(1.2, 3.25, sec) * 9.5
        } else if (sec < 6.2) {
          blurPx = (1 - smoothstep(3.7, 6.2, sec)) * 12.5
        } else if (sec >= 15.5 && sec < WAKEUP_START_SEC) {
          blurPx = smoothstep(15.5, 18.4, sec) * 12.0
        } else if (sec >= WAKEUP_START_SEC && sec < 23.2) {
          blurPx = (1 - smoothstep(WAKEUP_START_SEC + 0.25, 23.2, sec)) * 12.5
        }
        const rounded = Math.round(blurPx * 10) / 10
        if (rounded !== lastBlurPx) {
          lastBlurPx = rounded
          blurEl.style.backdropFilter = rounded > 0.15 ? `blur(${rounded}px)` : 'none'
          blurEl.style.webkitBackdropFilter = rounded > 0.15 ? `blur(${rounded}px)` : 'none'
          blurEl.style.opacity = rounded > 0.15 ? '1' : '0'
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
