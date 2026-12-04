import { useEffect, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'

const JOURNEY_STEPS = [
  { year: '2026', label: 'Départ Lille' },
  { year: '2046', label: 'Musée du Futur' },
  { year: 'SINGULARITÉ', label: 'Trou Noir' },
  { year: '2006', label: 'Musée Ancien' },
  { year: '2026', label: 'Retour chez vous' },
]

function generateCertificatePngDataUrl({
  quiz1BestScore,
  quiz2BestScore,
  discoveredCount,
  totalArchives,
}) {
  const canvas = document.createElement('canvas')
  canvas.width = 1400
  canvas.height = 920
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const w = canvas.width
  const h = canvas.height

  // 1. Parchemin archival crème lumineux + grain papier subtil
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 80, w * 0.5, h * 0.5, w * 0.68)
  bg.addColorStop(0, '#fbf8f0')
  bg.addColorStop(0.65, '#f3ebdb')
  bg.addColorStop(1, '#e6d8be')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Filigrane rose des vents discret au centre
  ctx.save()
  ctx.translate(w * 0.5, h * 0.54)
  ctx.strokeStyle = 'rgba(155, 118, 62, 0.09)'
  ctx.lineWidth = 2
  for (const r of [165, 225, 240]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(ang) * 90, Math.sin(ang) * 90)
    ctx.lineTo(Math.cos(ang) * 240, Math.sin(ang) * 240)
    ctx.stroke()
  }
  ctx.restore()

  // 2. Double cadre diplomatique or & bronze + coins ouvragés
  ctx.strokeStyle = '#9a7138'
  ctx.lineWidth = 6
  ctx.strokeRect(32, 32, w - 64, h - 64)
  ctx.strokeStyle = '#c89b54'
  ctx.lineWidth = 2
  ctx.strokeRect(48, 48, w - 96, h - 96)
  ctx.strokeStyle = 'rgba(31, 64, 52, 0.28)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(58, 58, w - 116, h - 116)

  // Coins décoratifs
  const corners = [
    [48, 48],
    [w - 48, 48],
    [48, h - 48],
    [w - 48, h - 48],
  ]
  ctx.fillStyle = '#9a7138'
  corners.forEach(([cx, cy]) => {
    ctx.beginPath()
    ctx.arc(cx, cy, 7, 0, Math.PI * 2)
    ctx.fill()
  })

  // 3. En-tête officiel du Passeport / Certificat
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8b5e24'
  ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('NUIT DE L’INFO 2026  ·  PASSEPORT OFFICIEL DE GARDIEN DES ARCHIVES', w * 0.5, 118)

  ctx.fillStyle = '#18212b'
  ctx.font = '700 54px Georgia, "Times New Roman", serif'
  ctx.fillText('THE LAST ARCHIVE', w * 0.5, 188)

  ctx.fillStyle = '#1f6349'
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('3 DÉCEMBRE 2026 — LILLE', w * 0.5, 232)

  // Ligne séparatrice dorée
  ctx.strokeStyle = '#c89b54'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(260, 260)
  ctx.lineTo(w - 260, 260)
  ctx.stroke()

  // 4. Citation de clôture
  ctx.fillStyle = '#333b46'
  ctx.font = 'italic 25px Georgia, serif'
  ctx.fillText(
    '« Vingt ans pour comprendre le futur de 2046, vingt ans pour honorer les pionniers de 2006,',
    w * 0.5,
    314,
  )
  ctx.fillText('et revenir en 2026 prêt à bâtir un numérique libre et durable. »', w * 0.5, 348)

  // 5. Frise de la traversée (2026 -> 2046 -> Trou Noir -> 2006 -> 2026)
  const ribbonY = 428
  const startX = 210
  const endX = w - 210
  ctx.strokeStyle = '#a47a3e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(startX, ribbonY)
  ctx.lineTo(endX, ribbonY)
  ctx.stroke()

  JOURNEY_STEPS.forEach((step, idx) => {
    const sx = startX + ((endX - startX) * idx) / (JOURNEY_STEPS.length - 1)
    ctx.fillStyle = idx === 2 ? '#232a36' : '#1f6349'
    ctx.beginPath()
    ctx.arc(sx, ribbonY, 13, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#f8f3e8'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = '#18212b'
    ctx.font = '700 17px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(step.year, sx, ribbonY - 24)
    ctx.fillStyle = '#5a5043'
    ctx.font = '500 15px "Trebuchet MS", sans-serif'
    ctx.fillText(step.label, sx, ribbonY + 34)
  })

  // 6. Cartouches de scores vérifiés
  const cards = [
    {
      label: 'QCM 1 · MUSÉE DU FUTUR 2046',
      value: `${Math.max(80, quiz1BestScore || 100)} %  ✓`,
      accent: '#1f6349',
    },
    {
      label: 'QCM 2 · MUSÉE ANCIEN 2006',
      value: `${Math.max(80, quiz2BestScore || 100)} %  ✓`,
      accent: '#8b5e24',
    },
    {
      label: 'ARCHIVES RESTAURÉES',
      value: `${discoveredCount} / ${totalArchives} PIÈCES`,
      accent: '#1c4f7a',
    },
  ]

  const cardW = 350
  const cardH = 128
  const gap = 36
  const totalRowW = cardW * 3 + gap * 2
  const rowX = (w - totalRowW) * 0.5
  const rowY = 516

  cards.forEach((card, idx) => {
    const x = rowX + idx * (cardW + gap)
    ctx.fillStyle = 'rgba(255, 252, 245, 0.92)'
    ctx.fillRect(x, rowY, cardW, cardH)
    ctx.strokeStyle = 'rgba(154, 113, 56, 0.45)'
    ctx.lineWidth = 2
    ctx.strokeRect(x, rowY, cardW, cardH)
    ctx.fillStyle = card.accent
    ctx.fillRect(x, rowY, cardW, 6)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#635747'
    ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(card.label, x + cardW * 0.5, rowY + 46)

    ctx.fillStyle = card.accent
    ctx.font = '700 32px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(card.value, x + cardW * 0.5, rowY + 96)
  })

  // 7. Pied de certificat + Signature à gauche
  ctx.textAlign = 'left'
  ctx.fillStyle = '#5a5043'
  ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('DÉLIVRÉ LE : 3 DÉCEMBRE 2026 · LILLE', 120, 738)
  ctx.fillText('STATUT : BOUCLE TEMPORELLE STABILISÉE (100 % HORS LIGNE · 0 €)', 120, 768)
  ctx.fillStyle = '#18212b'
  ctx.font = 'italic 26px Georgia, serif'
  ctx.fillText('Le Conservateur de The Last Archive', 120, 822)
  ctx.strokeStyle = '#9a7138'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(120, 834)
  ctx.lineTo(520, 834)
  ctx.stroke()

  // 8. Tampon officiel incliné « THE LAST ARCHIVE — ÉQUIPE RIP TIAGO »
  ctx.save()
  ctx.translate(w - 255, 765)
  ctx.rotate(-0.16)
  ctx.strokeStyle = '#9b2922'
  ctx.fillStyle = 'rgba(155, 41, 34, 0.08)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, 96, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 84, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeRect(-72, -24, 144, 48)
  ctx.fillStyle = '#9b2922'
  ctx.textAlign = 'center'
  ctx.font = '700 12px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('★  CERTIFIÉ 2026  ★', 0, -44)
  ctx.font = '700 15px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('THE LAST ARCHIVE', 0, -4)
  ctx.font = '700 13px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('ÉQUIPE RIP TIAGO', 0, 16)
  ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('LILLE · 03.12.2026', 0, 52)
  ctx.restore()

  return canvas.toDataURL('image/png')
}

function Relief2026Card({
  quiz1BestScore,
  quiz2BestScore,
  discoveredCount,
  totalArchives,
  enterFreeVisitFromEnding,
  returnToLanding,
}) {
  const [certStatus, setCertStatus] = useState('')

  useEffect(() => {
    soundEngine.playAwakeningChime()
  }, [])

  const handleDownloadCertificate = () => {
    const dataUrl = generateCertificatePngDataUrl({
      quiz1BestScore,
      quiz2BestScore,
      discoveredCount,
      totalArchives,
    })
    if (!dataUrl) return

    const link = document.createElement('a')
    link.href = dataUrl
    link.download = 'the-last-archive-certificat-2026.png'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setCertStatus('Certificat 2026 (.PNG) généré et téléchargé ✓')
  }

  return (
    <section
      className="relief2026-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="relief-2026-title"
      data-testid="relief-2026-overlay"
    >
      <div className="relief2026-glow" aria-hidden="true" />

      <div className="relief2026-card">
        <header className="relief2026-header">
          <span className="relief2026-eyebrow">
            BOUCLE TEMPORELLE REFERMÉE · 3 DÉCEMBRE 2026 — LILLE
          </span>
          <h1 id="relief-2026-title" className="relief2026-title">
            3 DÉCEMBRE 2026 — DE RETOUR CHEZ VOUS
          </h1>
          <p className="relief2026-message">
            Vous ouvrez les yeux en 2026, sain et sauf. Vous avez vu ce que l&apos;humanité a bâti
            en 2046 et d&apos;où tout est parti en 2006.
          </p>
        </header>

        {/* Récapitulatif visuel de la traversée complète */}
        <ol className="relief2026-journey" aria-label="Étapes de votre traversée temporelle">
          {JOURNEY_STEPS.map((step, idx) => (
            <li
              key={`${step.year}-${idx}`}
              className={`relief2026-journey__step ${
                idx === 2 ? 'relief2026-journey__step--singularity' : ''
              }`}
            >
              <span className="relief2026-journey__year">{step.year}</span>
              <span className="relief2026-journey__dot" aria-hidden="true" />
              <span className="relief2026-journey__label">{step.label}</span>
            </li>
          ))}
        </ol>

        <div className="relief2026-summary" aria-label="Bilan de votre traversée">
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">QCM 1 · MUSÉE DU FUTUR (2046)</span>
            <strong className="relief2026-stat__val">
              VALIDÉ ✓ {quiz1BestScore > 0 ? `(${quiz1BestScore} %)` : ''}
            </strong>
          </div>
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">QCM 2 · MUSÉE ANCIEN (2006)</span>
            <strong className="relief2026-stat__val">
              VALIDÉ ✓ {quiz2BestScore > 0 ? `(${quiz2BestScore} %)` : ''}
            </strong>
          </div>
          <div className="relief2026-stat">
            <span className="relief2026-stat__label">ARCHIVES RESTAURÉES</span>
            <strong className="relief2026-stat__val">
              {discoveredCount} / {totalArchives} · 2046 ↔ 2006 [X]
            </strong>
          </div>
        </div>

        {/* Passeport / Certificat téléchargeable .PNG */}
        <div className="relief2026-cert-box">
          <div className="relief2026-cert-box__copy">
            <strong>PASSEPORT DE GARDIEN DES ARCHIVES — ÉQUIPE RIP TIAGO</strong>
            <span>
              Carte souvenir haute définition datée du 3 décembre 2026 (Lille) avec vos scores aux 2
              QCM et le tampon officiel.
            </span>
          </div>
          <button
            type="button"
            className="relief2026-btn relief2026-btn--cert"
            onClick={handleDownloadCertificate}
            data-testid="btn-download-certificate"
          >
            TÉLÉCHARGER MON CERTIFICAT 2026 (.PNG)
          </button>
          {certStatus && (
            <span className="relief2026-cert-status" role="status" data-testid="certificate-status">
              {certStatus}
            </span>
          )}
        </div>

        <footer className="relief2026-actions">
          <button
            type="button"
            className="relief2026-btn relief2026-btn--primary"
            onClick={enterFreeVisitFromEnding}
            data-testid="btn-ending-free-visit"
            autoFocus
          >
            VISITER LES DEUX MUSÉES LIBREMENT (SANS QUÊTE)
          </button>

          <button
            type="button"
            className="relief2026-btn relief2026-btn--secondary"
            onClick={returnToLanding}
            data-testid="btn-ending-replay-story"
          >
            REJOUER L&apos;HISTOIRE DEPUIS LE DÉBUT
          </button>
        </footer>
      </div>
    </section>
  )
}

export function Relief2026Overlay() {
  const relief2026Open = useArchiveStore((state) => state.relief2026Open)
  const quiz1BestScore = useArchiveStore((state) => state.quiz1BestScore)
  const quiz2BestScore = useArchiveStore((state) => state.quiz2BestScore)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const enterFreeVisitFromEnding = useArchiveStore((state) => state.enterFreeVisitFromEnding)
  const returnToLanding = useArchiveStore((state) => state.returnToLanding)

  if (!relief2026Open) return null

  return (
    <Relief2026Card
      quiz1BestScore={quiz1BestScore}
      quiz2BestScore={quiz2BestScore}
      discoveredCount={discoveredIds.length}
      totalArchives={EXHIBITS.length + RETRO_EXHIBITS.length}
      enterFreeVisitFromEnding={enterFreeVisitFromEnding}
      returnToLanding={returnToLanding}
    />
  )
}
