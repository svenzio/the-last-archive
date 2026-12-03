import { useEffect, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

const TELEPORT_DURATION = 1.15
const PEAK_TIME = 0.55
const STREAK_COUNT = 110

// Pool statique pré-alloué hors boucle RAF (0 allocation par frame à 60 FPS)
const STREAK_POOL = Array.from({ length: STREAK_COUNT }, () => ({
  angle: 0,
  dist: 0,
  speed: 0,
  width: 1,
  isAmber: false,
}))

function seedStreaks() {
  for (let i = 0; i < STREAK_COUNT; i += 1) {
    const s = STREAK_POOL[i]
    s.angle = (i / STREAK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.08
    s.dist = 0.04 + Math.random() * 0.65
    s.speed = 0.55 + Math.random() * 1.15
    s.width = 1 + Math.random() * 1.6
    s.isAmber = i % 4 === 0
  }
}

export function TeleportOverlay() {
  const canvasRef = useRef(null)
  const teleportState = useArchiveStore((state) => state.teleportState)
  const finishTeleport = useArchiveStore((state) => state.finishTeleport)

  useEffect(() => {
    if (!teleportState) return undefined

    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    seedStreaks()

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    window.addEventListener('resize', syncSize)

    let rafId = 0
    let lastNow = performance.now()
    const startedAt = teleportState.startedAt

    const renderFrame = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      const elapsed = Math.max(0, (now - startedAt) / 1000)
      if (elapsed >= TELEPORT_DURATION) {
        finishTeleport()
        return
      }

      const w = window.innerWidth
      const h = window.innerHeight
      const cx = w * 0.5
      const cy = h * 0.5
      const maxR = Math.hypot(cx, cy)

      // Courbe d'intensité : accélération (0 -> 0.55s) puis décélération (0.55s -> 1.15s)
      const accelT = elapsed <= PEAK_TIME ? elapsed / PEAK_TIME : 1
      const decelT =
        elapsed > PEAK_TIME ? (elapsed - PEAK_TIME) / (TELEPORT_DURATION - PEAK_TIME) : 0
      const intensity =
        elapsed <= PEAK_TIME ? accelT * accelT : Math.pow(1 - decelT, 1.55)

      ctx.clearRect(0, 0, w, h)

      // Vignette radiale sombre + légère teinte spatiale
      const vignetteAlpha = Math.min(0.84, intensity * 0.85)
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR)
      grad.addColorStop(0, `rgba(10, 22, 38, ${(vignetteAlpha * 0.25).toFixed(3)})`)
      grad.addColorStop(0.55, `rgba(6, 10, 20, ${(vignetteAlpha * 0.62).toFixed(3)})`)
      grad.addColorStop(1, `rgba(4, 6, 12, ${vignetteAlpha.toFixed(3)})`)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // Tunnel de lignes de vitesse / étoiles radiales avec aberration chromatique cyan & ambre
      const speedMul = 0.7 + intensity * 3.4
      const streakLenFactor = 0.06 + intensity * 0.34
      const chromaShift = intensity * 3.2

      ctx.lineCap = 'round'
      for (let i = 0; i < STREAK_COUNT; i += 1) {
        const s = STREAK_POOL[i]
        s.dist += s.speed * speedMul * dt
        if (s.dist > 1.25) {
          s.dist = 0.03 + (s.dist % 0.12)
        }

        const r1 = s.dist * maxR
        const r0 = Math.max(8, (s.dist - streakLenFactor * s.speed) * maxR)
        const cosA = Math.cos(s.angle)
        const sinA = Math.sin(s.angle)

        const x0 = cx + cosA * r0
        const y0 = cy + sinA * r0
        const x1 = cx + cosA * r1
        const y1 = cy + sinA * r1

        const alpha = Math.min(0.95, intensity * (0.4 + s.dist * 0.7))
        ctx.lineWidth = s.width * (0.7 + intensity * 0.75)

        // Légère frange d'aberration chromatique en périphérie
        if (chromaShift > 0.6) {
          ctx.strokeStyle = s.isAmber
            ? `rgba(34, 211, 238, ${(alpha * 0.35).toFixed(3)})`
            : `rgba(230, 162, 69, ${(alpha * 0.28).toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(x0 - chromaShift, y0)
          ctx.lineTo(x1 - chromaShift, y1)
          ctx.stroke()
        }

        ctx.strokeStyle = s.isAmber
          ? `rgba(240, 184, 96, ${alpha.toFixed(3)})`
          : `rgba(103, 232, 249, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }

      // Flash lumineux doux cyan/blanc exactement au pic (0.55 s) lors du saut de coordonnées
      const distFromPeak = Math.abs(elapsed - PEAK_TIME)
      if (distFromPeak < 0.24) {
        const flashStrength = Math.exp(-Math.pow(distFromPeak / 0.095, 2))
        const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.95)
        flashGrad.addColorStop(0, `rgba(235, 252, 255, ${(flashStrength * 0.92).toFixed(3)})`)
        flashGrad.addColorStop(0.45, `rgba(110, 236, 255, ${(flashStrength * 0.65).toFixed(3)})`)
        flashGrad.addColorStop(1, `rgba(16, 48, 72, ${(flashStrength * 0.35).toFixed(3)})`)
        ctx.fillStyle = flashGrad
        ctx.fillRect(0, 0, w, h)
      }

      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', syncSize)
    }
  }, [teleportState, finishTeleport])

  if (!teleportState) return null

  return (
    <div className="teleport-overlay" role="status" aria-live="polite">
      <canvas ref={canvasRef} className="teleport-canvas" />
      <div className="teleport-banner">
        <span className="teleport-banner__dot" aria-hidden="true" />
        <span>SAUT TEMPOREL — DESTINATION : {teleportState.destinationLabel}</span>
      </div>
    </div>
  )
}
