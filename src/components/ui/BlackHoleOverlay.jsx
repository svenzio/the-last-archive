import { useEffect, useRef } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import {
  clamp,
  drawAnamorphicFlare,
  seeded,
  smoothstep,
} from './cinema/cinemaPools'

// Pools statiques pré-alloués hors boucle RAF (0 allocation mémoire par frame)
const VORTEX_STREAKS = Array.from({ length: 180 }, (_, i) => ({
  angle: seeded(i * 17 + 2) * Math.PI * 2,
  phase: seeded(i * 29 + 5),
  speed: 0.55 + seeded(i * 37 + 9) * 1.45,
  width: 0.9 + seeded(i * 43 + 3) * 2.1,
  spiral: 0.65 + seeded(i * 53 + 7) * 1.1,
  tone: i % 5 === 0 ? 'orange' : i % 3 === 0 ? 'violet' : i % 4 === 0 ? 'white' : 'cyan',
}))

const PHOTON_DEBRIS = Array.from({ length: 42 }, (_, i) => ({
  angle: seeded(i * 19 + 4) * Math.PI * 2,
  phase: seeded(i * 31 + 8),
  speed: 0.42 + seeded(i * 41 + 1) * 0.72,
  size: 4 + seeded(i * 47 + 6) * 11,
  rot0: seeded(i * 59 + 3) * Math.PI * 2,
  tone: i % 3 === 0 ? 'orange' : i % 3 === 1 ? 'violet' : 'cyan',
}))

const EDGE_INFLOW = Array.from({ length: 56 }, (_, i) => ({
  angle: (i / 56) * Math.PI * 2 + seeded(i * 13 + 7) * 0.08,
  phase: seeded(i * 23 + 3),
  speed: 0.9 + seeded(i * 31 + 11) * 1.2,
  width: 1.0 + seeded(i * 41 + 5) * 1.8,
  tone: i % 3 === 0 ? 'violet' : i % 2 === 0 ? 'orange' : 'cyan',
}))

function renderAlertAndBlackhole(ctx, w, h, cSec, isBlackhole) {
  ctx.clearRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.5
  const maxR = Math.hypot(cx, cy)

  const pulse = 0.5 + 0.5 * Math.sin(cSec * (isBlackhole ? 11 : 8.5))
  const intensity = isBlackhole
    ? 0.52 + smoothstep(3.0, 6.4, cSec) * 0.42
    : 0.25 + smoothstep(0, 3.0, cSec) * 0.34

  // Vignette périphérique rouge/ambre (alert) -> rouge/violet/cyan (blackhole), centre limpide pour voir la 3D !
  const vig = ctx.createRadialGradient(cx, cy, maxR * (isBlackhole ? 0.28 : 0.38), cx, cy, maxR)
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)')
  if (isBlackhole) {
    vig.addColorStop(0.62, `rgba(116, 26, 178, ${(intensity * (0.28 + pulse * 0.16)).toFixed(3)})`)
    vig.addColorStop(0.86, `rgba(220, 38, 68, ${(intensity * (0.48 + pulse * 0.2)).toFixed(3)})`)
    vig.addColorStop(1, `rgba(12, 4, 24, ${(0.72 + intensity * 0.22).toFixed(3)})`)
  } else {
    vig.addColorStop(0.66, `rgba(220, 38, 38, ${(intensity * (0.22 + pulse * 0.22)).toFixed(3)})`)
    vig.addColorStop(1, `rgba(38, 6, 12, ${(0.45 + pulse * 0.28).toFixed(3)})`)
  }
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, w, h)

  // Lignes d'aspiration périphériques et franges chromatiques durant la phase Trou Noir
  if (isBlackhole) {
    const bhU = smoothstep(3.0, 6.4, cSec)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.lineCap = 'round'
    for (let i = 0; i < EDGE_INFLOW.length; i += 1) {
      const e = EDGE_INFLOW[i]
      // Rentre des bords extérieurs vers la couronne périphérique (laisse le Trou Noir 3D bien net au centre)
      const prog = (e.phase + cSec * e.speed * (0.7 + bhU * 1.1)) % 1
      const rOuter = maxR * (1.06 - prog * 0.56)
      const rInner = Math.max(maxR * 0.32, rOuter - maxR * (0.09 + bhU * 0.14))
      const cosA = Math.cos(e.angle)
      const sinA = Math.sin(e.angle)
      const alpha = Math.sin(prog * Math.PI) * (0.26 + bhU * 0.52)

      ctx.strokeStyle =
        e.tone === 'violet'
          ? `rgba(168, 85, 247, ${alpha.toFixed(3)})`
          : e.tone === 'orange'
            ? `rgba(251, 146, 60, ${alpha.toFixed(3)})`
            : `rgba(56, 224, 255, ${alpha.toFixed(3)})`
      ctx.lineWidth = e.width * (0.8 + bhU * 0.7)
      ctx.beginPath()
      ctx.moveTo(cosA * rOuter, sinA * rOuter)
      ctx.lineTo(cosA * rInner, sinA * rInner)
      ctx.stroke()
    }

    // Aberration chromatique en bordure d'objectif
    ctx.strokeStyle = `rgba(56, 224, 255, ${(0.18 + bhU * 0.26).toFixed(3)})`
    ctx.lineWidth = 3
    ctx.strokeRect(-cx + 6, -cy + 6, w - 12, h - 12)
    ctx.strokeStyle = `rgba(244, 63, 94, ${(0.22 + bhU * 0.28).toFixed(3)})`
    ctx.lineWidth = 2
    ctx.strokeRect(-cx + 10, -cy + 10, w - 20, h - 20)
    ctx.restore()

    // Sursaut d'immersion violet/blanc au passage final dans l'horizon (6.26 -> 6.5 s)
    if (cSec > 6.26) {
      const f = smoothstep(6.26, 6.5, cSec)
      ctx.fillStyle = `rgba(34, 12, 58, ${(f * 0.94).toFixed(3)})`
      ctx.fillRect(0, 0, w, h)
    }
  }
}

function renderVortexPlunge(ctx, w, h, cSec) {
  const lt = clamp(cSec - 6.5, 0, 3.0)
  const u = lt / 3.0
  const cx = w * 0.5
  const cy = h * 0.5
  const maxR = Math.hypot(cx, cy)

  // Fond abyssal relativiste
  ctx.fillStyle = '#03020a'
  ctx.fillRect(0, 0, w, h)

  // Halo gravitationnel violet / orange / cyan
  const bgGlow = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR * 0.85)
  bgGlow.addColorStop(0, 'rgba(18, 8, 36, 0.9)')
  bgGlow.addColorStop(0.24, 'rgba(251, 146, 60, 0.42)')
  bgGlow.addColorStop(0.46, 'rgba(147, 51, 234, 0.32)')
  bgGlow.addColorStop(0.74, 'rgba(34, 211, 238, 0.14)')
  bgGlow.addColorStop(1, 'rgba(3, 2, 10, 0)')
  ctx.fillStyle = bgGlow
  ctx.fillRect(0, 0, w, h)

  const roll = Math.sin(lt * 1.8) * 0.14 + lt * 0.18
  ctx.save()
  ctx.translate(cx + Math.sin(lt * 42) * 3.5, cy + Math.cos(lt * 37) * 2.5)
  ctx.rotate(roll)

  // 16 anneaux de lentille gravitationnelle aspirés vers l'horizon
  for (let i = 0; i < 16; i += 1) {
    const z = (lt * 1.15 + i / 16) % 1
    const r = maxR * (1.02 - z * 0.88)
    const alpha = Math.sin(z * Math.PI) * 0.58
    ctx.strokeStyle =
      i % 3 === 0
        ? `rgba(251, 146, 60, ${alpha.toFixed(3)})`
        : i % 2 === 0
          ? `rgba(168, 85, 247, ${alpha.toFixed(3)})`
          : `rgba(56, 224, 255, ${alpha.toFixed(3)})`
    ctx.lineWidth = 1.2 + (1 - z) * 2.2
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.14, r * 0.84, i * 0.25 - lt * 0.8, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 180 traînées spirales aspirées dans le puits gravitationnel
  ctx.lineCap = 'round'
  for (let i = 0; i < VORTEX_STREAKS.length; i += 1) {
    const s = VORTEX_STREAKS[i]
    const depth = (s.phase + lt * s.speed * 1.15) % 1
    const rOuter = (1.08 - depth * 0.92) * maxR
    const rInner = Math.max(maxR * 0.08, rOuter - (0.06 + (1 - depth) * 0.14) * maxR)
    const a1 = s.angle + depth * s.spiral * 2.4
    const a2 = a1 + 0.16 * s.spiral
    const alpha = Math.sin(depth * Math.PI) * 0.92

    ctx.strokeStyle =
      s.tone === 'orange'
        ? `rgba(251, 146, 60, ${alpha.toFixed(3)})`
        : s.tone === 'violet'
          ? `rgba(192, 132, 252, ${alpha.toFixed(3)})`
          : s.tone === 'white'
            ? `rgba(248, 250, 255, ${alpha.toFixed(3)})`
            : `rgba(56, 224, 255, ${alpha.toFixed(3)})`
    ctx.lineWidth = s.width * (0.7 + (1 - depth) * 0.8)
    ctx.beginPath()
    ctx.moveTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter)
    ctx.lineTo(Math.cos(a2) * rInner, Math.sin(a2) * rInner)
    ctx.stroke()
  }

  // 42 éclats lumineux aspirés en rotation
  for (let i = 0; i < PHOTON_DEBRIS.length; i += 1) {
    const d = PHOTON_DEBRIS[i]
    const p = (d.phase + lt * d.speed * 1.2) % 1
    const r = maxR * (0.95 - p * 0.8)
    const a = d.angle + p * 3.8
    const dx = Math.cos(a) * r
    const dy = Math.sin(a) * r * 0.82
    const sz = d.size * (1 - p * 0.65)
    const alpha = Math.sin(p * Math.PI) * 0.85

    ctx.save()
    ctx.translate(dx, dy)
    ctx.rotate(d.rot0 + lt * 4.2)
    ctx.fillStyle =
      d.tone === 'orange'
        ? `rgba(253, 186, 116, ${alpha.toFixed(3)})`
        : d.tone === 'violet'
          ? `rgba(216, 180, 254, ${alpha.toFixed(3)})`
          : `rgba(165, 243, 252, ${alpha.toFixed(3)})`
    ctx.fillRect(-sz * 0.5, -sz * 0.25, sz, sz * 0.5)
    ctx.restore()
  }

  // Horizon des événements noir + anneau de photons incandescent au centre
  const holeR = Math.min(w, h) * (0.16 + u * 0.06)
  const holeGrad = ctx.createRadialGradient(0, 0, holeR * 0.45, 0, 0, holeR * 1.65)
  holeGrad.addColorStop(0, '#010104')
  holeGrad.addColorStop(0.55, '#04020c')
  holeGrad.addColorStop(0.68, 'rgba(255, 246, 224, 0.96)')
  holeGrad.addColorStop(0.78, 'rgba(251, 146, 60, 0.88)')
  holeGrad.addColorStop(0.9, 'rgba(168, 85, 247, 0.45)')
  holeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = holeGrad
  ctx.beginPath()
  ctx.arc(0, 0, holeR * 1.65, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  drawAnamorphicFlare(ctx, cx, cy, Math.min(w, h) * 0.34, 0.68, 'gold')

  // Compteur temporel qui s'effondre en arrière : 2046 -> 2041 -> 2035 -> 2029 -> 2026
  const revYear = Math.max(2026, Math.round(2046 - Math.pow(clamp(u / 0.86, 0, 1), 1.15) * 20))
  const yearSize = Math.max(54, Math.min(132, Math.floor(w * 0.1)))

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${yearSize}px "IBM Plex Mono", monospace`

  const jitter = Math.sin(cSec * 68) * 3.2
  ctx.fillStyle = 'rgba(244, 63, 94, 0.52)'
  ctx.fillText(String(revYear), cx - 3.5 + jitter, cy - 12)
  ctx.fillStyle = 'rgba(56, 224, 255, 0.5)'
  ctx.fillText(String(revYear), cx + 3.5 + jitter, cy - 12)
  ctx.fillStyle = '#fff9f0'
  ctx.fillText(String(revYear), cx + jitter, cy - 12)

  // Texte choc (sur cartouche sombre pour lisibilité 100 % sur l'anneau lumineux) + jalons de chute
  const headSize = Math.max(15, Math.min(23, Math.floor(w * 0.0185)))
  const headY = cy + yearSize * 0.66
  const headBoxW = Math.min(w - 40, headSize * 27.5)
  ctx.fillStyle = 'rgba(5, 3, 14, 0.84)'
  ctx.fillRect(cx - headBoxW * 0.5, headY - headSize * 0.85, headBoxW, headSize * 1.7)
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - headBoxW * 0.5, headY - headSize * 0.85, headBoxW, headSize * 1.7)
  ctx.font = `600 ${headSize}px "IBM Plex Mono", monospace`
  ctx.fillStyle = '#ffe09c'
  ctx.fillText('SINGULARITÉ ATTEINTE — PROJECTION -20 ANS', cx, headY)

  const scaleY = headY + headSize * 1.55
  ctx.fillStyle = 'rgba(6, 4, 14, 0.82)'
  ctx.fillRect(cx - 204, scaleY - 12, 408, 24)
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.48)'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - 204, scaleY - 12, 408, 24)
  ctx.font = `500 ${Math.max(11, Math.floor(w * 0.0105))}px "IBM Plex Mono", monospace`
  ctx.fillStyle = '#f3e8ff'
  ctx.fillText('2046   //   2041   //   2035   //   2029   //   2026', cx, scaleY)
  ctx.restore()

  // Flash blanc/cyan en sortie vers le Respawn 2026 (9.05 -> 9.5 s)
  if (lt > 2.55) {
    const flash = smoothstep(2.55, 3.0, lt)
    ctx.fillStyle = `rgba(235, 252, 255, ${(flash * 0.98).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }
}

function renderRespawn2026(ctx, w, h, cSec) {
  const lt = clamp(cSec - 9.5, 0, 2.0)
  const u = lt / 2.0
  ctx.clearRect(0, 0, w, h)

  // Paupières optiques qui s'ouvrent rapidement sur le musée 2026 nocturne
  const open = smoothstep(0.18, 1.35, lt)
  if (open < 0.995) {
    const cy = h * 0.5
    const gapHalf = open * h * 0.62
    const curveDepth = (1 - open * 0.72) * h * 0.13
    const feather = Math.max(8, (1 - open) * 44)
    ctx.save()
    ctx.fillStyle = '#02050d'
    ctx.shadowColor = '#02050d'
    ctx.shadowBlur = feather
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

  // Flash blanc/cyan décroissant qui révèle la Galerie 2026
  const flashAlpha = 1 - smoothstep(0, 0.95, lt)
  if (flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(225, 250, 255, ${(flashAlpha * 0.92).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }

  // Surimpression cinéma : LILLE — 3 DÉCEMBRE 2026 — RESPAWN CONFIRMÉ
  const stampAlpha = smoothstep(0.22, 0.58, lt) * (1 - smoothstep(1.65, 2.0, lt))
  if (stampAlpha > 0.01) {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const boxW = Math.min(w - 48, 560)
    const bx = w * 0.5 - boxW * 0.5
    const by = h * 0.72 - 32
    ctx.fillStyle = `rgba(6, 11, 22, ${(stampAlpha * 0.86).toFixed(3)})`
    ctx.fillRect(bx, by, boxW, 64)
    ctx.strokeStyle = `rgba(245, 158, 11, ${(stampAlpha * 0.78).toFixed(3)})`
    ctx.lineWidth = 1.5
    ctx.strokeRect(bx, by, boxW, 64)

    ctx.font = `600 ${Math.max(13, Math.min(18, Math.floor(w * 0.015)))}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(255, 216, 138, ${stampAlpha.toFixed(3)})`
    ctx.fillText('LILLE — 3 DÉCEMBRE 2026 — RESPAWN CONFIRMÉ', w * 0.5, h * 0.72 - 8)

    ctx.font = `500 ${Math.max(10, Math.min(12.5, Math.floor(w * 0.01)))}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(186, 230, 253, ${(stampAlpha * 0.9).toFixed(3)})`
    ctx.fillText(
      `STABILISATION CHRONO-SCANNER · ${Math.round(u * 100)} %`,
      w * 0.5,
      h * 0.72 + 16,
    )
    ctx.restore()
  }
}

export function BlackHoleOverlay() {
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const completeCollapseRespawn = useArchiveStore((state) => state.completeCollapseRespawn)
  const canvasRef = useRef(null)

  // Orchestration audio multicouche synchronisée sur chaque phase de la catastrophe
  useEffect(() => {
    if (collapsePhase === 'idle') return undefined

    if (collapsePhase === 'alert') {
      soundEngine.playCinemaBraam(0.58)
      soundEngine.playCollapseAlarm()
    } else if (collapsePhase === 'blackhole') {
      soundEngine.stopCollapseAlarm()
      soundEngine.playGlassShatter()
      soundEngine.playTimeWarp(true)
    } else if (collapsePhase === 'vortex') {
      soundEngine.playCinemaBraam(0.52)
    } else if (collapsePhase === 'respawn') {
      soundEngine.stopCinematicScore()
      soundEngine.stopCollapseAlarm()
      soundEngine.playAwakeningChime()
    }
    return undefined
  }, [collapsePhase])

  const isActive = collapsePhase !== 'idle'

  // Boucle 2D 60 FPS continue sans reset inter-phases (0 draw call WebGL, 0 allocation par frame)
  useEffect(() => {
    if (!isActive) return undefined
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
      const store = useArchiveStore.getState()
      const phase = store.collapsePhase
      if (phase === 'idle') return

      const cSec = Math.max(0, (performance.now() - store.collapseStartedAt) / 1000)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      if (phase === 'alert') {
        renderAlertAndBlackhole(ctx, w, h, cSec, false)
      } else if (phase === 'blackhole') {
        renderAlertAndBlackhole(ctx, w, h, cSec, true)
      } else if (phase === 'vortex') {
        renderVortexPlunge(ctx, w, h, cSec)
      } else if (phase === 'respawn') {
        renderRespawn2026(ctx, w, h, cSec)
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [isActive])

  if (collapsePhase === 'idle') return null

  return (
    <div
      className={`blackhole-overlay blackhole-overlay--${collapsePhase}`}
      role="alert"
      aria-live="assertive"
      data-phase={collapsePhase}
    >
      <canvas ref={canvasRef} className="blackhole-canvas" aria-hidden="true" />

      {(collapsePhase === 'alert' || collapsePhase === 'blackhole') && (
        <div
          className={`blackhole-alert-banner ${
            collapsePhase === 'blackhole' ? 'blackhole-alert-banner--gravity' : ''
          }`}
        >
          <svg
            viewBox="0 0 18 16"
            width="16"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M9 1.5 16.5 14.5h-15L9 1.5Z" />
            <path d="M9 6v3.6M9 12.1h.01" strokeLinecap="round" />
          </svg>
          <span>
            {collapsePhase === 'alert'
              ? 'ALERTE CRITIQUE — EFFONDREMENT TEMPOREL DE LA SALLE 2'
              : 'RUPTURE GRAVITATIONNELLE — FUITE IMPOSSIBLE'}
          </span>
        </div>
      )}

      <button
        type="button"
        className="blackhole-skip-btn"
        onClick={completeCollapseRespawn}
        aria-label="Passer la séquence d'effondrement (touche Échap)"
      >
        PASSER [ÉCHAP]
      </button>
    </div>
  )
}
