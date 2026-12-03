import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import {
  FORGE_SYNTHESES,
  TOTAL_SYNTHESES,
  getSynthesisByCode,
  loadDiscoveredSyntheses,
  lookupSynthesis,
  saveDiscoveredSynthesis,
} from '../../forge/futureForgeEngine'
import { soundEngine } from '../../audio/soundEngine'

const FUSION_DURATION = 0.8
const PARTICLE_COUNT = 32
const TWO_PI = Math.PI * 2

// Pool statique pré-alloué hors boucle RAF (0 allocation par frame, 0 draw call WebGL)
const REACTOR_PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  angle: (i / PARTICLE_COUNT) * TWO_PI,
  radius: 0.32 + (i % 5) * 0.14,
  speed: 1.4 + (i % 4) * 0.55,
  fromLeft: i % 2 === 0,
  size: 1.5 + (i % 3) * 0.7,
}))

function FusionReactorCanvas({ slotA, slotB, fusionStartedAt, resultAccent }) {
  const canvasRef = useRef(null)
  const propsRef = useRef({ slotA, slotB, fusionStartedAt, resultAccent })

  useEffect(() => {
    propsRef.current = { slotA, slotB, fusionStartedAt, resultAccent }
  }, [slotA, slotB, fusionStartedAt, resultAccent])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let cssW = 210
    let cssH = 104

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = Math.max(150, Math.round(rect.width || 210))
      cssH = Math.max(88, Math.round(rect.height || 104))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(cssW * dpr)
      canvas.height = Math.floor(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    let ro = null
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(syncSize)
      ro.observe(canvas)
    }

    let rafId = 0
    const bootMs = performance.now()

    const renderFrame = (now) => {
      const t = (now - bootMs) / 1000
      const { slotA: a, slotB: b, fusionStartedAt: fStart, resultAccent: resCol } = propsRef.current
      const w = cssW
      const h = cssH
      const cx = w * 0.5
      const cy = h * 0.5
      const baseR = Math.min(w, h) * 0.34

      ctx.clearRect(0, 0, w, h)

      // Fond de chambre réacteur sobre
      ctx.fillStyle = '#060a12'
      ctx.fillRect(0, 0, w, h)

      const colA = a?.accentColor || '#4d5b72'
      const colB = b?.accentColor || '#4d5b72'
      const fusionElapsed = fStart > 0 ? Math.max(0, (now - fStart) / 1000) : 99
      const isFusing = fusionElapsed < FUSION_DURATION
      const fusionT = isFusing ? fusionElapsed / FUSION_DURATION : 0

      // Rails horizontaux reliant Innovation A <-> Cœur <-> Innovation B
      ctx.strokeStyle = a ? colA : 'rgba(237, 231, 220, 0.14)'
      ctx.lineWidth = a ? 1.8 : 1
      ctx.beginPath()
      ctx.moveTo(8, cy)
      ctx.lineTo(cx - baseR, cy)
      ctx.stroke()

      ctx.strokeStyle = b ? colB : 'rgba(237, 231, 220, 0.14)'
      ctx.lineWidth = b ? 1.8 : 1
      ctx.beginPath()
      ctx.moveTo(w - 8, cy)
      ctx.lineTo(cx + baseR, cy)
      ctx.stroke()

      // Anneaux d'enceinte du réacteur
      ctx.strokeStyle = 'rgba(237, 231, 220, 0.16)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, baseR, 0, TWO_PI)
      ctx.stroke()

      ctx.strokeStyle = resCol && !isFusing ? resCol : 'rgba(34, 211, 238, 0.45)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(cx, cy, baseR * 0.68, t * 0.9, t * 0.9 + Math.PI * 1.25)
      ctx.stroke()

      if (isFusing) {
        // Animation énergétique 0,8 s : convergence en spirale puis éclosion au pic (0,56 s)
        const collapse = fusionT < 0.7 ? 1 - (fusionT / 0.7) * 0.85 : 0.15 + ((fusionT - 0.7) / 0.3) * 0.85
        const spin = 1 + fusionT * 6.5

        for (let i = 0; i < PARTICLE_COUNT; i += 1) {
          const p = REACTOR_PARTICLES[i]
          const ang = p.angle + t * p.speed * spin
          const dist = baseR * 1.45 * p.radius * collapse
          const px = cx + Math.cos(ang) * dist
          const py = cy + Math.sin(ang) * dist

          ctx.fillStyle = p.fromLeft ? colA : colB
          ctx.beginPath()
          ctx.arc(px, py, p.size * (1 + (1 - collapse) * 0.6), 0, TWO_PI)
          ctx.fill()
        }

        // Flash d'onde de fusion au pic (0,52 -> 0,80 s)
        if (fusionT >= 0.58) {
          const burstT = (fusionT - 0.58) / 0.42
          const alpha = 1 - burstT
          ctx.strokeStyle = `rgba(124, 232, 184, ${alpha.toFixed(2)})`
          ctx.lineWidth = 3 * alpha + 1
          ctx.beginPath()
          ctx.arc(cx, cy, baseR * (0.25 + burstT * 1.45), 0, TWO_PI)
          ctx.stroke()

          ctx.fillStyle = `rgba(232, 255, 246, ${(alpha * 0.72).toFixed(2)})`
          ctx.beginPath()
          ctx.arc(cx, cy, baseR * 0.48 * alpha, 0, TWO_PI)
          ctx.fill()
        }
      } else {
        // Mode veille / prêt : particules douces en orbite si 1 ou 2 réactifs chargés
        const activeCount = a && b ? 16 : a || b ? 8 : 4
        for (let i = 0; i < activeCount; i += 1) {
          const p = REACTOR_PARTICLES[i]
          const ang = p.angle + t * p.speed * 0.65
          const dist = baseR * (0.45 + p.radius * 0.55)
          const px = cx + Math.cos(ang) * dist
          const py = cy + Math.sin(ang) * dist
          ctx.fillStyle = resCol || (p.fromLeft ? colA : colB)
          ctx.beginPath()
          ctx.arc(px, py, p.size * 0.85, 0, TWO_PI)
          ctx.fill()
        }

        // Noyau central
        const coreCol = resCol || (a && b ? '#7ce8b8' : 'rgba(237, 231, 220, 0.32)')
        ctx.fillStyle = coreCol
        ctx.beginPath()
        ctx.arc(cx, cy, a && b ? 5 + Math.sin(t * 4) * 1.2 : 3.5, 0, TWO_PI)
        ctx.fill()
      }

      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => {
      window.cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="forge-reactor-canvas"
      role="img"
      aria-label="Chambre de fusion énergétique combinatoire"
    />
  )
}

export function FutureForgeModal() {
  const dialogRef = useRef(null)
  const fusionTimerRef = useRef(null)
  const copyTimerRef = useRef(null)
  const titleId = useId()

  const isForgeOpen = useArchiveStore((state) => state.isForgeOpen)
  const setForgeOpen = useArchiveStore((state) => state.setForgeOpen)
  const sendSynthesisToGuide = useArchiveStore((state) => state.sendSynthesisToGuide)

  const [slotAId, setSlotAId] = useState(null)
  const [slotBId, setSlotBId] = useState(null)
  const [isSynthesizing, setIsSynthesizing] = useState(false)
  const [fusionStartedAt, setFusionStartedAt] = useState(0)
  const [result, setResult] = useState(null)
  const [isNewResult, setIsNewResult] = useState(false)
  const [copied, setCopied] = useState(false)
  const [discoveredCodes, setDiscoveredCodes] = useState(() => loadDiscoveredSyntheses())

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isForgeOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isForgeOpen])

  useEffect(() => {
    return () => {
      if (fusionTimerRef.current) window.clearTimeout(fusionTimerRef.current)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  // Fallback progressif light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const onPointerDown = (event) => {
      pressedOutside = isOutside(event)
    }
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  const slotA = EXHIBITS.find((e) => e.id === slotAId) || null
  const slotB = EXHIBITS.find((e) => e.id === slotBId) || null
  const canSynthesize = Boolean(slotA && slotB && !isSynthesizing)

  const handlePickExhibit = (id) => {
    if (isSynthesizing) return
    setCopied(false)
    if (slotAId === id) {
      setSlotAId(null)
      return
    }
    if (slotBId === id) {
      setSlotBId(null)
      return
    }
    if (!slotAId) {
      setSlotAId(id)
    } else if (!slotBId) {
      setSlotBId(id)
    } else {
      // Remplace le slot B si les deux sont déjà remplis
      setSlotBId(id)
    }
  }

  const handleSynthesize = () => {
    if (!slotA || !slotB || isSynthesizing) return
    const match = lookupSynthesis(slotA.id, slotB.id)
    if (!match) return

    setIsSynthesizing(true)
    setCopied(false)
    setFusionStartedAt(performance.now())
    soundEngine.playForgeSynthesis()

    if (fusionTimerRef.current) window.clearTimeout(fusionTimerRef.current)
    fusionTimerRef.current = window.setTimeout(() => {
      const { isNew, discoveredCodes: nextCodes } = saveDiscoveredSynthesis(match.code)
      setDiscoveredCodes(nextCodes)
      setResult(match)
      setIsNewResult(isNew)
      setIsSynthesizing(false)
      fusionTimerRef.current = null
    }, Math.round(FUSION_DURATION * 1000))
  }

  const handleReset = () => {
    if (fusionTimerRef.current) {
      window.clearTimeout(fusionTimerRef.current)
      fusionTimerRef.current = null
    }
    setSlotAId(null)
    setSlotBId(null)
    setResult(null)
    setIsSynthesizing(false)
    setCopied(false)
  }

  const handleInspectDiscovered = (code) => {
    const item = getSynthesisByCode(code)
    if (!item || isSynthesizing) return
    setSlotAId(item.pair[0])
    setSlotBId(item.pair[1])
    setResult(item)
    setIsNewResult(false)
    setCopied(false)
  }

  const handleCopySummary = () => {
    if (!result) return
    const text = `[${result.code}] ${result.title} (${result.year}) — ${result.summary} | Écologie ${result.impact.ecologie}% · Santé ${result.impact.sante}% · Accessibilité ${result.impact.accessibilite}%`
    try {
      navigator.clipboard?.writeText?.(text)?.catch?.(() => {})
    } catch {
      // Dégradation gracieuse hors contexte sécurisé
    }
    setCopied(true)
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
  }

  const handleClose = () => {
    if (fusionTimerRef.current) {
      window.clearTimeout(fusionTimerRef.current)
      fusionTimerRef.current = null
    }
    setIsSynthesizing(false)
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setForgeOpen(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog forge-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isForgeOpen && (
        <article className="archive-sheet">
          <header className="archive-sheet__header forge-header">
            <div className="forge-header__top">
              <span className="archive-tag">ATELIER COMBINATOIRE // 2006–2046</span>
              <span className="forge-counter">
                {discoveredCodes.length} / {TOTAL_SYNTHESES} SYNTHÈSES DÉCOUVERTES
              </span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              FORGE D&apos;AVENIR 2046
            </h1>
            <p className="archive-sheet__subtitle">
              Combinez deux avancées du musée pour synthétiser une innovation de demain (10
              combinaisons uniques).
            </p>
          </header>

          <div className="archive-sheet__body forge-body">
            {/* Chambre de réacteur : Emplacement A + Canvas 2D + Emplacement B */}
            <div className="forge-reactor-row">
              <button
                type="button"
                className={`forge-slot ${slotA ? 'forge-slot--filled' : ''}`}
                style={slotA ? { '--slot-accent': slotA.accentColor } : undefined}
                onClick={() => slotA && !isSynthesizing && setSlotAId(null)}
                aria-label={
                  slotA
                    ? `Emplacement A : ${slotA.title} (cliquer pour vider)`
                    : 'Emplacement A vide — sélectionnez une innovation'
                }
              >
                <span className="forge-slot__label">INNOVATION A</span>
                <span className="forge-slot__value">
                  {slotA ? `${slotA.year} · ${slotA.title}` : 'SÉLECTIONNER CI-DESSOUS'}
                </span>
              </button>

              <FusionReactorCanvas
                slotA={slotA}
                slotB={slotB}
                fusionStartedAt={fusionStartedAt}
                resultAccent={result?.accent || null}
              />

              <button
                type="button"
                className={`forge-slot ${slotB ? 'forge-slot--filled' : ''}`}
                style={slotB ? { '--slot-accent': slotB.accentColor } : undefined}
                onClick={() => slotB && !isSynthesizing && setSlotBId(null)}
                aria-label={
                  slotB
                    ? `Emplacement B : ${slotB.title} (cliquer pour vider)`
                    : 'Emplacement B vide — sélectionnez une seconde innovation'
                }
              >
                <span className="forge-slot__label">INNOVATION B</span>
                <span className="forge-slot__value">
                  {slotB ? `${slotB.year} · ${slotB.title}` : 'SÉLECTIONNER CI-DESSOUS'}
                </span>
              </button>
            </div>

            {/* Sélecteur des 5 innovations du musée */}
            <div className="forge-picker" role="group" aria-label="Innovations sources 2006-2046">
              {EXHIBITS.map((ex) => {
                const slotTag = slotAId === ex.id ? 'A' : slotBId === ex.id ? 'B' : null
                return (
                  <button
                    key={ex.id}
                    type="button"
                    className={`forge-exhibit-btn ${slotTag ? 'forge-exhibit-btn--selected' : ''}`}
                    style={{ '--ex-accent': ex.accentColor }}
                    aria-pressed={Boolean(slotTag)}
                    onClick={() => handlePickExhibit(ex.id)}
                  >
                    <span className="forge-exhibit-btn__top">
                      <span>{ex.year}</span>
                      {slotTag && <span className="forge-slot-pill">SLOT {slotTag}</span>}
                    </span>
                    <span className="forge-exhibit-btn__title">{ex.title}</span>
                  </button>
                )
              })}
            </div>

            {/* Barre d'action Synthèse */}
            <div className="forge-actions">
              <button
                type="button"
                className="forge-synth-btn"
                disabled={!canSynthesize}
                onClick={handleSynthesize}
              >
                {isSynthesizing ? 'FUSION EN COURS...' : "SYNTHÉTISER L'AVENIR"}
              </button>
              <button type="button" className="index-read-btn" onClick={handleReset}>
                Réinitialiser
              </button>
            </div>

            {/* Fiche résultat de l'invention 2046 synthétisée */}
            {result && (
              <section
                className="forge-result"
                style={{ '--result-accent': result.accent }}
                aria-live="polite"
              >
                <div className="forge-result__head">
                  <div className="forge-result__codes">
                    <span className="forge-result__code">[{result.code}]</span>
                    <span className="forge-result__year">HORIZON {result.year}</span>
                  </div>
                  <span className="forge-result__badge">
                    {isNewResult ? 'NOUVELLE SYNTHÈSE' : 'SYNTHÈSE ARCHIVÉE'}
                  </span>
                </div>

                <h2 className="forge-result__title">{result.title}</h2>
                <p className="forge-result__summary">{result.summary}</p>

                {/* 3 jauges d'impact : Écologie / Santé / Accessibilité */}
                <div className="forge-gauges">
                  {[
                    { key: 'ecologie', label: 'ÉCOLOGIE', val: result.impact.ecologie },
                    { key: 'sante', label: 'SANTÉ', val: result.impact.sante },
                    { key: 'accessibilite', label: 'ACCESSIBILITÉ', val: result.impact.accessibilite },
                  ].map((g) => (
                    <div key={g.key} className="forge-gauge">
                      <div className="forge-gauge__row">
                        <span>{g.label}</span>
                        <span>{g.val} %</span>
                      </div>
                      <div
                        className="forge-gauge__track"
                        role="progressbar"
                        aria-label={g.label}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={g.val}
                      >
                        <div className="forge-gauge__fill" style={{ width: `${g.val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="forge-result__actions">
                  <button
                    type="button"
                    className="forge-guide-btn"
                    onClick={() => sendSynthesisToGuide(result)}
                  >
                    ENVOYER AU GUIDE IA
                  </button>
                  <button type="button" className="index-read-btn" onClick={handleCopySummary}>
                    {copied ? 'RÉSUMÉ COPIÉ ✓' : 'COPIER LE RÉSUMÉ'}
                  </button>
                </div>
              </section>
            )}

            {/* Index compact des 10 synthèses */}
            <div className="forge-codex" aria-label="Registre des 10 synthèses">
              {FORGE_SYNTHESES.map((item, idx) => {
                const unlocked = discoveredCodes.includes(item.code)
                const active = result?.code === item.code
                return (
                  <button
                    key={item.code}
                    type="button"
                    className={`forge-codex__chip ${
                      unlocked ? 'forge-codex__chip--unlocked' : ''
                    } ${active ? 'forge-codex__chip--active' : ''}`}
                    disabled={!unlocked}
                    onClick={() => handleInspectDiscovered(item.code)}
                  >
                    {unlocked ? `SYN-${String(idx + 1).padStart(2, '0')}` : `··`}
                  </button>
                )
              })}
            </div>
          </div>

          <form method="dialog" className="archive-sheet__footer">
            <span className="archive-sheet__hint">TOUCHE [F] OU ÉCHAP POUR FERMER LA FORGE</span>
            <button type="submit" value="close" className="archive-close-btn" autoFocus>
              Fermer
            </button>
          </form>
        </article>
      )}
    </dialog>
  )
}
