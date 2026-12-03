import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { soundEngine } from '../../audio/soundEngine'
import {
  createInitialCasinoState,
  dealAdaptiveRound,
  getPlayerArchetype,
  getStreakMultiplier,
  resolveCardDecision,
} from '../../casino/chronoBluffEngine'

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function buildSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`
}

export function CasinoTableModal() {
  const dialogRef = useRef(null)
  const spinTimerRef = useRef(null)
  const titleId = useId()

  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const setCasinoOpen = useArchiveStore((state) => state.setCasinoOpen)
  const focusExhibit = useArchiveStore((state) => state.focusExhibit)

  const [casino, setCasino] = useState(() => createInitialCasinoState())
  const [activeSlot, setActiveSlot] = useState(0)
  const [selectedBet, setSelectedBet] = useState(50)

  // État de la Roue du Destin SVG
  const [wheelOpen, setWheelOpen] = useState(false)
  const [wheelAngle, setWheelAngle] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [wheelResult, setWheelResult] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isCasinoOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isCasinoOpen])

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) {
        clearTimeout(spinTimerRef.current)
      }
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

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setCasinoOpen(false)
  }

  const { profile, cards, roundNumber } = casino
  const activeCard = cards[activeSlot] || cards[0]
  const allRevealed = cards.every((c) => c.revealed)
  const multiplier = getStreakMultiplier(profile.streak)
  const accuracyPct =
    profile.totalPlayed > 0 ? Math.round((profile.totalWins / profile.totalPlayed) * 100) : 0
  const archetype = getPlayerArchetype(profile)

  const handleSelectBet = (amount) => {
    soundEngine.playChipClick()
    setSelectedBet(amount)
  }

  const handleDecision = (choiceIsTruth) => {
    if (!activeCard || activeCard.revealed) return
    const betToUse = selectedBet === 'ALL_IN' ? Math.max(1, profile.tokens) : selectedBet
    const nextState = resolveCardDecision(casino, activeSlot, betToUse, choiceIsTruth)
    const resolvedCard = nextState.cards[activeSlot]

    soundEngine.playCardFlip()
    if (resolvedCard?.won && nextState.profile.streak >= 2) {
      soundEngine.playJackpot()
    }

    setCasino(nextState)

    // Sélectionne automatiquement la prochaine carte non retournée s'il en reste une
    const nextPendingIdx = nextState.cards.findIndex((c) => !c.revealed)
    if (nextPendingIdx !== -1) {
      setTimeout(() => setActiveSlot(nextPendingIdx), 420)
    }
  }

  const handleNextRound = () => {
    soundEngine.playChipClick()
    const nextCards = dealAdaptiveRound(profile)
    setCasino((prev) => ({
      ...prev,
      roundNumber: prev.roundNumber + 1,
      cards: nextCards,
    }))
    setActiveSlot(0)
  }

  const handleRefillTokens = () => {
    soundEngine.playChipClick()
    setCasino((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        tokens: prev.profile.tokens + 250,
      },
    }))
  }

  const handleSpinWheel = () => {
    if (isSpinning) return
    soundEngine.playChipClick()
    setWheelOpen(true)
    setIsSpinning(true)

    const sliceDeg = 360 / EXHIBITS.length
    const chosenIndex = Math.floor(Math.random() * EXHIBITS.length)
    // Aligne le centre du secteur choisi sous le pointeur en haut (0°)
    const targetCenter = chosenIndex * sliceDeg + sliceDeg / 2
    const nextRotation = wheelAngle + 1080 + (360 - ((wheelAngle + targetCenter) % 360))

    setWheelAngle(nextRotation)
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current)
    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false)
      setWheelResult(EXHIBITS[chosenIndex])
      soundEngine.playJackpot()
    }, 1550)
  }

  const handleGuideToExhibit = () => {
    if (!wheelResult) return
    focusExhibit(wheelResult)
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog casino-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isCasinoOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header casino-header">
            <div className="casino-header__top">
              <span className="archive-tag">
                DÉFI CGI // ALL IN SUR L&apos;EXPÉRIENCE UTILISATEUR · 0 € RÉEL
              </span>
              <span className="casino-round-badge">MANCHE #{roundNumber}</span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              CHRONO-BLUFF 2046
            </h1>

            {/* Télémétrie du joueur & IA adaptative */}
            <div className="casino-stats-bar">
              <div className="casino-stat">
                <span className="casino-stat__label">JETONS DE MÉMOIRE</span>
                <span className="casino-stat__value casino-stat__value--gold">
                  {profile.tokens}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">SÉRIE / MULTIPLICATEUR</span>
                <span className="casino-stat__value">
                  {profile.streak} · {multiplier >= 3 ? 'JACKPOT x3' : `x${multiplier}`}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">PRÉCISION</span>
                <span className="casino-stat__value">
                  {profile.totalPlayed > 0 ? `${accuracyPct} %` : '—'}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">PROFIL IA</span>
                <span className="casino-stat__value">{archetype}</span>
              </div>
            </div>
          </header>

          <div className="archive-sheet__body casino-body">
            {/* 3 cartes de la manche avec animation de retournement 3D */}
            <div className="casino-cards-row" role="list" aria-label="Cartes de la manche">
              {cards.map((card, idx) => {
                const isSelected = idx === activeSlot
                return (
                  <button
                    key={card.id}
                    type="button"
                    role="listitem"
                    className={`casino-card ${isSelected ? 'casino-card--selected' : ''} ${
                      card.revealed ? 'casino-card--flipped' : ''
                    }`}
                    onClick={() => {
                      soundEngine.playChipClick()
                      setActiveSlot(idx)
                    }}
                  >
                    <div className="casino-card__inner">
                      {/* Face cachée / en attente */}
                      <div className="casino-card__face casino-card__face--front">
                        <span
                          className="casino-card__swatch"
                          style={{ backgroundColor: card.accentColor }}
                        />
                        <span className="casino-card__num">CARTE 0{idx + 1}</span>
                        <span className="casino-card__cat">{card.category}</span>
                        <span className="casino-card__title">{card.title}</span>
                        <span className="casino-card__year">{card.year}</span>
                      </div>

                      {/* Face révélée */}
                      <div
                        className={`casino-card__face casino-card__face--back ${
                          card.won ? 'casino-card__face--win' : 'casino-card__face--loss'
                        }`}
                      >
                        <span className="casino-card__verdict">
                          {card.isTruth ? 'VÉRITÉ' : 'BLUFF'}
                        </span>
                        <span className="casino-card__delta">
                          {card.deltaTokens >= 0 ? `+${card.deltaTokens}` : card.deltaTokens} JETONS
                        </span>
                        <span className="casino-card__source">[{card.exhibitId}]</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Console de la carte active */}
            {activeCard && (
              <div className="casino-stage">
                <div className="casino-stage__meta">
                  <span className="casino-stage__id">
                    CARTE 0{activeSlot + 1} · {activeCard.title} ({activeCard.year})
                  </span>
                  <span className="casino-stage__diff">
                    DIFFICULTÉ IA : NIVEAU {activeCard.difficulty}
                  </span>
                </div>

                <p className="casino-stage__statement">« {activeCard.statement} »</p>

                <div className="casino-ai-hint">
                  <span className="casino-ai-hint__tag">CROUPIER IA ADAPTATIF</span>
                  <p className="casino-ai-hint__text">{activeCard.advice.message}</p>
                </div>

                {!activeCard.revealed ? (
                  <div className="casino-decision-bar">
                    <div className="casino-bets" role="group" aria-label="Mise en jetons">
                      {[50, 100, 'ALL_IN'].map((betVal) => {
                        const label =
                          betVal === 'ALL_IN' ? `ALL-IN (${profile.tokens})` : `${betVal}`
                        const isActive = selectedBet === betVal
                        return (
                          <button
                            key={String(betVal)}
                            type="button"
                            className={`casino-bet-btn ${isActive ? 'casino-bet-btn--active' : ''}`}
                            onClick={() => handleSelectBet(betVal)}
                            disabled={profile.tokens === 0}
                          >
                            {label}
                          </button>
                        )
                      })}
                      {profile.tokens === 0 && (
                        <button
                          type="button"
                          className="index-read-btn"
                          onClick={handleRefillTokens}
                        >
                          +250 Jetons (Gratuit)
                        </button>
                      )}
                    </div>

                    <div className="casino-actions">
                      <button
                        type="button"
                        className="casino-verdict-btn casino-verdict-btn--truth"
                        onClick={() => handleDecision(true)}
                        disabled={profile.tokens === 0}
                      >
                        VÉRITÉ
                      </button>
                      <button
                        type="button"
                        className="casino-verdict-btn casino-verdict-btn--bluff"
                        onClick={() => handleDecision(false)}
                        disabled={profile.tokens === 0}
                      >
                        BLUFF
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="casino-reveal-box">
                    <div className="casino-reveal-box__head">
                      <span
                        className={
                          activeCard.won ? 'casino-result--win' : 'casino-result--loss'
                        }
                      >
                        {activeCard.won ? 'BIEN JOUÉ' : 'PIÈGE DU CROUPIER'} ·{' '}
                        {activeCard.deltaTokens >= 0
                          ? `+${activeCard.deltaTokens}`
                          : activeCard.deltaTokens}{' '}
                        JETONS
                      </span>
                      <span className="frugal-source-tag">SOURCE : [{activeCard.exhibitId}]</span>
                    </div>
                    <p className="casino-reveal-box__text">{activeCard.explanation}</p>
                  </div>
                )}
              </div>
            )}

            {/* Bouton Nouvelle donne + Bonus Roue du Destin */}
            <div className="casino-bonus-bar">
              {allRevealed && (
                <button type="button" className="archive-close-btn" onClick={handleNextRound}>
                  Nouvelle donne (3 cartes)
                </button>
              )}
              <button
                type="button"
                className="index-read-btn"
                onClick={handleSpinWheel}
                disabled={isSpinning}
              >
                {isSpinning ? 'Rotation en cours...' : 'Roue du Destin (Mode Aléatoire)'}
              </button>
            </div>

            {/* Roue du Destin SVG pure (5 secteurs 2006-2046) */}
            {wheelOpen && (
              <div className="casino-wheel-panel">
                <div className="casino-wheel-wrap">
                  <div className="casino-wheel-pointer" aria-hidden="true" />
                  <svg
                    className="casino-wheel-svg"
                    viewBox="0 0 180 180"
                    style={{ transform: `rotate(${wheelAngle}deg)` }}
                    role="img"
                    aria-label="Roue du Destin des 5 innovations 2006–2046"
                  >
                    {EXHIBITS.map((ex, i) => {
                      const slice = 360 / EXHIBITS.length
                      const start = i * slice
                      const end = start + slice
                      const mid = start + slice / 2
                      const labelPos = polarToCartesian(90, 90, 56, mid)
                      return (
                        <g key={ex.id}>
                          <path
                            d={buildSlicePath(90, 90, 84, start, end)}
                            fill={ex.accentColor}
                            fillOpacity="0.24"
                            stroke={ex.accentColor}
                            strokeWidth="1.2"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill="#ede7dc"
                            fontSize="9"
                            fontFamily="IBM Plex Mono, monospace"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {ex.year}
                          </text>
                        </g>
                      )
                    })}
                    <circle cx="90" cy="90" r="14" fill="#0d111a" stroke="#d9a05b" strokeWidth="1.5" />
                  </svg>
                </div>

                <div className="casino-wheel-info">
                  <span className="archive-section-label">ROUE DU DESTIN · EXPLORATION ALÉATOIRE</span>
                  {wheelResult ? (
                    <>
                      <p className="casino-wheel-result">
                        [{wheelResult.year}] {wheelResult.title} — {wheelResult.subtitle}
                      </p>
                      <button
                        type="button"
                        className="index-read-btn"
                        onClick={handleGuideToExhibit}
                      >
                        Me guider vers cette archive
                      </button>
                    </>
                  ) : (
                    <p className="casino-wheel-result">
                      Tirage aléatoire d&apos;un jalon 2006–2046 en cours...
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Historique des mains jouées */}
            {profile.history.length > 0 && (
              <div className="iot-log-box">
                <span className="archive-section-label">HISTORIQUE DES MAINS</span>
                <ul className="iot-log-list">
                  {profile.history.slice(0, 4).map((item) => (
                    <li
                      key={item.id}
                      className={`iot-log-item ${item.won ? 'iot-log-item--ok' : 'iot-log-item--warn'}`}
                    >
                      <span className="iot-log-item__time">[{item.sourceId}]</span>
                      <span>
                        {item.title} · Pari {item.choice} ({item.bet}) →{' '}
                        {item.deltaTokens >= 0 ? `+${item.deltaTokens}` : item.deltaTokens} jetons
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              JETONS FICTIFS · 0 € RÉEL · TOUCHE C OU ÉCHAP POUR FERMER
            </span>
            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn">
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
