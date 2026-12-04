import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import {
  PROBABILITY_WHEEL_SECTORS,
  createInitialCasinoState,
  dealAdaptiveRound,
  drawPokerArchive,
  getDealerAndPlayerMoods,
  getPlayerArchetype,
  getStreakMultiplier,
  resolveCardDecision,
} from '../../casino/chronoBluffEngine'

const VIP_EASTER_SEQUENCE = ['a', 'l', 'l', 'i', 'n']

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

// Portrait SVG thématisé du Croupier IA 2046 ou du Joueur (humeur réactive Bluff / Confiant / Surpris)
function CasinoAvatar({ role, mood, isVip }) {
  const isDealer = role === 'dealer'
  const accent = isVip
    ? '#f5c26b'
    : mood === 'BLUFF'
      ? '#f59e0b'
      : mood === 'SURPRIS'
        ? '#38bdf8'
        : '#34d399'

  return (
    <div
      className={`casino-avatar casino-avatar--${role} casino-avatar--${mood.toLowerCase()}`}
      data-mood={mood}
    >
      <svg className="casino-avatar__svg" viewBox="0 0 64 64" aria-hidden="true">
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="10"
          fill={isDealer ? '#0c1624' : '#121a24'}
          stroke={accent}
          strokeWidth="2"
        />
        {isDealer ? (
          <>
            {/* Chapeau / coiffe Croupier 2046 + visière néon */}
            <rect x="14" y="10" width="36" height="8" rx="3" fill="#1e293b" stroke={accent} strokeWidth="1.4" />
            <rect x="18" y="20" width="28" height="24" rx="8" fill="#dbe6f2" />
            <rect x="21" y="26" width="22" height="7" rx="3" fill="#0b1220" />
            {mood === 'BLUFF' && (
              <>
                <line x1="24" y1="29.5" x2="30" y2="29.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="38" cy="29.5" r="2.2" fill={accent} />
                <path d="M26 39 Q33 36 39 39" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              </>
            )}
            {mood === 'CONFIANT' && (
              <>
                <circle cx="27" cy="29.5" r="2.2" fill={accent} />
                <circle cx="37" cy="29.5" r="2.2" fill={accent} />
                <path d="M26 38 Q32 42 38 38" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              </>
            )}
            {mood === 'SURPRIS' && (
              <>
                <circle cx="27" cy="29.5" r="3" fill="none" stroke={accent} strokeWidth="1.8" />
                <circle cx="37" cy="29.5" r="3" fill="none" stroke={accent} strokeWidth="1.8" />
                <circle cx="32" cy="39" r="2.6" fill="#1e293b" />
              </>
            )}
            {/* Nœud papillon doré */}
            <polygon points="24,52 32,48 24,45" fill="#d9a05b" />
            <polygon points="40,52 32,48 40,45" fill="#d9a05b" />
            <circle cx="32" cy="48.5" r="2" fill="#f7e2b3" />
          </>
        ) : (
          <>
            {/* Avatar Archiviste Joueur */}
            <circle cx="32" cy="28" r="13" fill="#e9b894" />
            <path d="M19 25 Q24 12 32 13 Q41 12 45 25 Q41 20 32 20 Q23 20 19 25 Z" fill="#2b211b" />
            <path d="M14 58 Q18 45 32 45 Q46 45 50 58 Z" fill="#234162" />
            {mood === 'BLUFF' && (
              <>
                <line x1="25" y1="28" x2="29" y2="27" stroke="#1b1b1f" strokeWidth="2" strokeLinecap="round" />
                <circle cx="37" cy="28" r="1.9" fill="#1b1b1f" />
                <path d="M27 35 Q33 34 38 32.5" fill="none" stroke="#6f3f2d" strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
            {mood === 'CONFIANT' && (
              <>
                <circle cx="27" cy="28" r="1.9" fill="#1b1b1f" />
                <circle cx="37" cy="28" r="1.9" fill="#1b1b1f" />
                <path d="M27 34 Q32 38 37 34" fill="none" stroke="#6f3f2d" strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
            {mood === 'SURPRIS' && (
              <>
                <circle cx="27" cy="27.5" r="2.4" fill="#1b1b1f" />
                <circle cx="37" cy="27.5" r="2.4" fill="#1b1b1f" />
                <circle cx="32" cy="35" r="2.4" fill="#6f3f2d" />
              </>
            )}
          </>
        )}
      </svg>
      <div className="casino-avatar__meta">
        <span className="casino-avatar__name">{isDealer ? 'CROUPIER IA 2046' : 'ARCHIVISTE'}</span>
        <span className="casino-avatar__mood" style={{ color: accent }}>
          {mood}
        </span>
      </div>
    </div>
  )
}

export function CasinoTableModal() {
  const dialogRef = useRef(null)
  const spinTimerRef = useRef(null)
  const tickTimersRef = useRef([])
  const vipSeqRef = useRef(0)
  const vipUnlockedRef = useRef(false)
  const titleId = useId()

  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const setCasinoOpen = useArchiveStore((state) => state.setCasinoOpen)
  const focusExhibit = useArchiveStore((state) => state.focusExhibit)
  const set404Open = useArchiveStore((state) => state.set404Open)

  const [casino, setCasino] = useState(() => createInitialCasinoState())
  const [activeSlot, setActiveSlot] = useState(0)
  const [selectedBet, setSelectedBet] = useState(50)

  // Roue des Probabilités (1 spin bonus toutes les 2 manches : manches 1, 3, 5...)
  const [wheelOpen, setWheelOpen] = useState(false)
  const [wheelAngle, setWheelAngle] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [lastSpinRound, setLastSpinRound] = useState(-1)
  const [activeModifier, setActiveModifier] = useState(null) // 'double_tokens' | 'ai_hint' | 'insurance' | null
  const [wheelBanner, setWheelBanner] = useState('')

  // Mode Aléatoire « Coup de Poker » (tirage d'une archive 2006–2046 avec bonus jetons)
  const [pokerArchive, setPokerArchive] = useState(null)

  // Easter Egg Casino : taper A L L I N dans la modale -> Table VIP 2046 + 500 jetons
  const [vipUnlocked, setVipUnlocked] = useState(false)
  const [vipNotice, setVipNotice] = useState('')

  const clearWheelTimers = () => {
    if (spinTimerRef.current) {
      clearTimeout(spinTimerRef.current)
      spinTimerRef.current = null
    }
    tickTimersRef.current.forEach((id) => clearTimeout(id))
    tickTimersRef.current = []
  }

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
      clearWheelTimers()
    }
  }, [])

  // Easter Egg clavier « A L L I N » actif uniquement quand la table Casino est ouverte
  useEffect(() => {
    if (!isCasinoOpen) {
      vipSeqRef.current = 0
      return undefined
    }
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }
      const key = typeof event.key === 'string' ? event.key.toLowerCase() : ''
      if (!key || key.length !== 1) return

      if (key === VIP_EASTER_SEQUENCE[vipSeqRef.current]) {
        vipSeqRef.current += 1
        if (vipSeqRef.current >= VIP_EASTER_SEQUENCE.length) {
          vipSeqRef.current = 0
          soundEngine.playJackpot()
          if (!vipUnlockedRef.current) {
            vipUnlockedRef.current = true
            setVipUnlocked(true)
            setCasino((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                tokens: prev.profile.tokens + 500,
              },
            }))
            setVipNotice('TABLE VIP 2046 DÉBLOQUÉE (+500 JETONS TEMPORELS BONUS !)')
          } else {
            setVipNotice('TABLE VIP 2046 DÉJÀ ACTIVE — BIENVENUE HAUT-ROULEUR !')
          }
        }
      } else {
        vipSeqRef.current = key === VIP_EASTER_SEQUENCE[0] ? 1 : 0
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isCasinoOpen])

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
    clearWheelTimers()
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
  const { dealerMood, playerMood } = getDealerAndPlayerMoods(profile, activeCard)
  const wheelSpinAvailable =
    !isSpinning && (lastSpinRound < 0 || roundNumber - lastSpinRound >= 2)

  const handleSelectBet = (amount) => {
    soundEngine.playChipClick()
    setSelectedBet(amount)
  }

  const handleDecision = (choiceIsTruth) => {
    if (!activeCard || activeCard.revealed) return
    const betToUse = selectedBet === 'ALL_IN' ? Math.max(1, profile.tokens) : selectedBet
    const nextState = resolveCardDecision(
      casino,
      activeSlot,
      betToUse,
      choiceIsTruth,
      activeModifier,
    )
    const resolvedCard = nextState.cards[activeSlot]

    soundEngine.playCardFlip()
    if (resolvedCard?.won && (nextState.profile.streak >= 2 || activeModifier === 'double_tokens')) {
      soundEngine.playJackpot()
    }

    if (activeModifier === 'double_tokens' || activeModifier === 'insurance' || activeModifier === 'ai_hint') {
      setActiveModifier(null)
    }

    setCasino(nextState)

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

  // Roue des Probabilités (1 spin bonus toutes les 2 manches + clics Web Audio réalistes)
  const handleSpinProbabilityWheel = () => {
    if (!wheelSpinAvailable) return
    clearWheelTimers()
    soundEngine.playChipClick()
    setWheelOpen(true)
    setIsSpinning(true)
    setWheelBanner('Rotation de la Roue des Probabilités...')

    const count = PROBABILITY_WHEEL_SECTORS.length
    const sliceDeg = 360 / count
    const chosenIndex = Math.floor(Math.random() * count)
    const targetCenter = chosenIndex * sliceDeg + sliceDeg / 2
    const nextRotation = wheelAngle + 1080 + (360 - ((wheelAngle + targetCenter) % 360))
    setWheelAngle(nextRotation)

    // Clics décélérés de la roue (Web Audio)
    const tickSchedule = [90, 180, 280, 395, 530, 690, 880, 1110, 1340]
    tickTimersRef.current = tickSchedule.map((ms, i) =>
      setTimeout(() => {
        soundEngine.playWheelTick(1.12 - i * 0.03)
      }, ms),
    )

    spinTimerRef.current = setTimeout(() => {
      const sector = PROBABILITY_WHEEL_SECTORS[chosenIndex]
      setIsSpinning(false)
      setLastSpinRound(roundNumber)
      soundEngine.playJackpot()

      if (sector.id === 'poker_random') {
        const picked = drawPokerArchive()
        setPokerArchive(picked)
        setCasino((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            tokens: prev.profile.tokens + 150,
          },
        }))
        setWheelBanner(`COUP DE POKER ! +150 jetons & archive mystère [${picked.year}] ${picked.title}.`)
      } else {
        setActiveModifier(sector.id)
        setWheelBanner(`MODIFICATEUR ACTIF : ${sector.label.toUpperCase()} — ${sector.description}`)
      }
    }, 1480)
  }

  // Mode Aléatoire « Coup de Poker » : tire une archive du musée à visiter + récompense en jetons
  const handleRandomPokerDraw = () => {
    soundEngine.playCardFlip()
    const picked = drawPokerArchive()
    setPokerArchive(picked)
    setCasino((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        tokens: prev.profile.tokens + 100,
      },
    }))
  }

  const handleOpenCasino404 = () => {
    handleClose()
    window.location.hash = '#/404'
    set404Open(true)
  }

  return (
    <dialog
      ref={dialogRef}
      className={`archive-dialog casino-dialog ${vipUnlocked ? 'casino-dialog--vip' : ''}`}
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      data-vip={vipUnlocked ? 'true' : 'false'}
    >
      {isCasinoOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header casino-header">
            <div className="casino-header__top">
              <span className="archive-tag">
                {vipUnlocked
                  ? 'TABLE VIP 2046 // DÉFI CGI · ALL IN UX · 0 € RÉEL'
                  : "DÉFI CGI // ALL IN SUR L'EXPÉRIENCE UTILISATEUR · 0 € RÉEL"}
              </span>
              <span className="casino-round-badge">MANCHE #{roundNumber}</span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              {vipUnlocked ? 'CHRONO-BLUFF 2046 · TABLE VIP' : 'CHRONO-BLUFF 2046'}
            </h1>

            {vipNotice && (
              <div className="casino-vip-banner" role="status" data-testid="casino-vip-banner">
                ★ {vipNotice}
              </div>
            )}

            {/* Face-à-face Avatars thématisés (Croupier IA 2046 vs Joueur) */}
            <div className="casino-avatars-row">
              <CasinoAvatar role="dealer" mood={dealerMood} isVip={vipUnlocked} />
              <div className="casino-avatars-vs">
                <span className="casino-avatars-vs__tag">DUEL BAYÉSIEN</span>
                <span className="casino-avatars-vs__sub">
                  {activeModifier === 'double_tokens'
                    ? 'BONUS ×2 JETONS ACTIF'
                    : activeModifier === 'insurance'
                      ? 'ASSURANCE ACTIVE (0 PERTE)'
                      : activeModifier === 'ai_hint'
                        ? 'SCAN INDICE IA ACTIF'
                        : `PROFIL : ${archetype}`}
                </span>
              </div>
              <CasinoAvatar role="player" mood={playerMood} isVip={vipUnlocked} />
            </div>

            {/* Télémétrie Jetons Temporels & IA adaptative */}
            <div className="casino-stats-bar">
              <div className="casino-stat">
                <span className="casino-stat__label">JETONS TEMPORELS</span>
                <span
                  className="casino-stat__value casino-stat__value--gold"
                  data-testid="casino-tokens-value"
                >
                  {profile.tokens}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">SÉRIE / MULT.</span>
                <span className="casino-stat__value">
                  {profile.streak} · {multiplier >= 3 ? 'JACKPOT ×3' : `×${multiplier}`}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">PRÉCISION</span>
                <span className="casino-stat__value">
                  {profile.totalPlayed > 0 ? `${accuracyPct} %` : '—'}
                </span>
              </div>
              <div className="casino-stat">
                <span className="casino-stat__label">BLUFF CROUPIER</span>
                <span className="casino-stat__value">
                  {activeCard ? `${activeCard.advice.bluffRiskPct} %` : '18 %'}
                </span>
              </div>
            </div>
          </header>

          <div className="archive-sheet__body casino-body">
            {/* 3 cartes d'archives 2006–2046 à retourner (Flip 3D CSS) */}
            <div className="casino-cards-row" role="list" aria-label="Cartes d'archives de la manche">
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
                      <div className="casino-card__face casino-card__face--front">
                        <span
                          className="casino-card__swatch"
                          style={{ backgroundColor: card.accentColor }}
                        />
                        <span className="casino-card__num">
                          CARTE 0{idx + 1} · {card.era}
                        </span>
                        <span className="casino-card__cat">{card.category}</span>
                        <span className="casino-card__title">{card.title}</span>
                        <span className="casino-card__year">{card.year}</span>
                      </div>

                      <div
                        className={`casino-card__face casino-card__face--back ${
                          card.won ? 'casino-card__face--win' : 'casino-card__face--loss'
                        }`}
                      >
                        <span className="casino-card__verdict">
                          {card.isTruth ? 'VRAIE ARCHIVE' : 'CONTREFAÇON IA'}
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

            {/* Console de la carte active + Panneau Bayésien & Conseil Tactique */}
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

                {/* Panneau Probabilités Bayésiennes & Conseil Tactique en direct */}
                <div className="casino-bayes-panel" data-testid="casino-bayes-panel">
                  <div className="casino-bayes-panel__top">
                    <span className="casino-ai-hint__tag">PROBABILITÉS BAYÉSIENNES &amp; CONSEIL IA</span>
                    <span className="casino-bayes-panel__pct">
                      P(Vraie Archive | Indice) : {activeCard.advice.bayesianTruthPct} %
                    </span>
                  </div>
                  <div className="casino-bayes-bar" aria-hidden="true">
                    <div
                      className="casino-bayes-bar__fill"
                      style={{ width: `${activeCard.advice.bayesianTruthPct}%` }}
                    />
                  </div>
                  <p className="casino-ai-hint__text">{activeCard.advice.tacticalTip}</p>
                  {activeModifier === 'ai_hint' && !activeCard.revealed && (
                    <p className="casino-ai-hint__scan" role="status">
                      SCAN INDICE IA :{' '}
                      {activeCard.advice.croupierBluffed
                        ? 'ALERTE — Le Croupier IA bluffe sur cette main !'
                        : 'CONFIRMÉ — Le Croupier IA dit la vérité sur cette main.'}
                    </p>
                  )}
                </div>

                {!activeCard.revealed ? (
                  <div className="casino-decision-bar">
                    <div className="casino-bets" role="group" aria-label="Mise en jetons temporels">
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
                        data-testid="btn-casino-truth"
                        onClick={() => handleDecision(true)}
                        disabled={profile.tokens === 0}
                      >
                        VRAIE ARCHIVE
                      </button>
                      <button
                        type="button"
                        className="casino-verdict-btn casino-verdict-btn--bluff"
                        data-testid="btn-casino-bluff"
                        onClick={() => handleDecision(false)}
                        disabled={profile.tokens === 0}
                      >
                        CONTREFAÇON IA
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="casino-reveal-box" data-testid="casino-reveal-box">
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
                        {activeCard.modifierApplied ? ` (${activeCard.modifierApplied})` : ''}
                      </span>
                      <span className="frugal-source-tag">SOURCE : [{activeCard.exhibitId}]</span>
                    </div>
                    <p className="casino-reveal-box__text">{activeCard.explanation}</p>
                  </div>
                )}
              </div>
            )}

            {/* Boutons Nouvelle donne + Roue des Probabilités + Coup de Poker Aléatoire */}
            <div className="casino-bonus-bar">
              {allRevealed && (
                <button type="button" className="archive-close-btn" onClick={handleNextRound}>
                  Nouvelle donne (3 cartes)
                </button>
              )}
              <button
                type="button"
                className="index-read-btn"
                data-testid="btn-casino-wheel"
                onClick={handleSpinProbabilityWheel}
                disabled={!wheelSpinAvailable}
              >
                {isSpinning
                  ? 'Roue en cours...'
                  : wheelSpinAvailable
                    ? 'Roue des Probabilités (Bonus)'
                    : `Roue rechargée manche #${lastSpinRound + 2}`}
              </button>
              <button
                type="button"
                className="index-read-btn"
                data-testid="btn-casino-poker"
                onClick={handleRandomPokerDraw}
              >
                Coup de Poker (Archive Aléatoire +100)
              </button>
            </div>

            {/* Roue des Probabilités SVG (4 modificateurs : ×2 Jetons, Indice IA, Coup de Poker, Assurance) */}
            {wheelOpen && (
              <div className="casino-wheel-panel" data-testid="casino-wheel-panel">
                <div className="casino-wheel-wrap">
                  <div className="casino-wheel-pointer" aria-hidden="true" />
                  <svg
                    className="casino-wheel-svg"
                    viewBox="0 0 180 180"
                    style={{ transform: `rotate(${wheelAngle}deg)` }}
                    role="img"
                    aria-label="Roue des Probabilités : ×2 Jetons, Indice IA, Coup de Poker, Assurance"
                  >
                    {PROBABILITY_WHEEL_SECTORS.map((sec, i) => {
                      const slice = 360 / PROBABILITY_WHEEL_SECTORS.length
                      const start = i * slice
                      const end = start + slice
                      const mid = start + slice / 2
                      const labelPos = polarToCartesian(90, 90, 52, mid)
                      return (
                        <g key={sec.id}>
                          <path
                            d={buildSlicePath(90, 90, 84, start, end)}
                            fill={sec.color}
                            fillOpacity="0.26"
                            stroke={sec.color}
                            strokeWidth="1.4"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill="#f6efe2"
                            fontSize="8.2"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {sec.shortLabel}
                          </text>
                        </g>
                      )
                    })}
                    <circle cx="90" cy="90" r="14" fill="#0d111a" stroke="#d9a05b" strokeWidth="1.5" />
                  </svg>
                </div>

                <div className="casino-wheel-info">
                  <span className="archive-section-label">
                    ROUE DES PROBABILITÉS · 1 SPIN BONUS TOUTES LES 2 MANCHES
                  </span>
                  <p className="casino-wheel-result">{wheelBanner}</p>
                </div>
              </div>
            )}

            {/* Carte tirée par le Mode Aléatoire « Coup de Poker » */}
            {pokerArchive && (
              <div className="casino-poker-card" data-testid="casino-poker-result">
                <div className="casino-poker-card__copy">
                  <span className="archive-section-label">
                    COUP DE POKER · ARCHIVE MYSTÈRE ({pokerArchive.era})
                  </span>
                  <strong>
                    [{pokerArchive.year}] {pokerArchive.title}
                  </strong>
                  <span>{pokerArchive.subtitle}</span>
                </div>
                <button
                  type="button"
                  className="index-read-btn"
                  onClick={() => focusExhibit(pokerArchive)}
                >
                  Visiter cette archive →
                </button>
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
                        {item.title} · {item.choice} ({item.bet}) →{' '}
                        {item.deltaTokens >= 0 ? `+${item.deltaTokens}` : item.deltaTokens} jetons
                        {item.insured ? ' (Assurance)' : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <footer className="archive-sheet__footer">
            <div className="casino-footer-left">
              <span className="archive-sheet__hint">
                JETONS TEMPORELS · 0 € RÉEL · ASTUCE SECRÈTE : « ALLIN »
              </span>
              <button
                type="button"
                className="index-secret-btn"
                data-testid="btn-casino-404"
                onClick={handleOpenCasino404}
              >
                #404 Casino
              </button>
            </div>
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

export const ChronoBluffModal = CasinoTableModal
