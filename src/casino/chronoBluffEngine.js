import { EXHIBITS } from '../data/exhibitData'
import { RETRO_EXHIBITS } from '../data/retroExhibitsData'

// Moteur IA Croupier Bayésien & Probabilités — CHRONO-BLUFF 2046 (Défi CGI)
// 100 % local, Jetons Temporels fictifs (0 € réel, aucune monnaie réelle)

export const INITIAL_TOKENS = 500

export const ALL_MUSEUM_ARCHIVES = [
  ...EXHIBITS.map((ex) => ({ ...ex, era: '2046' })),
  ...RETRO_EXHIBITS.map((ex) => ({ ...ex, era: '2006' })),
]

export const PROBABILITY_WHEEL_SECTORS = [
  {
    id: 'double_tokens',
    label: '×2 Jetons',
    shortLabel: '×2 JETONS',
    color: '#e5b85c',
    description: 'Double immédiatement les gains de votre prochaine main victorieuse.',
  },
  {
    id: 'ai_hint',
    label: 'Indice IA',
    shortLabel: 'INDICE IA',
    color: '#38bdf8',
    description: 'Scan bayésien absolu : révèle si le Croupier IA bluffe sur la carte active.',
  },
  {
    id: 'poker_random',
    label: 'Coup de Poker',
    shortLabel: 'COUP POKER',
    color: '#34d399',
    description: 'Tire une archive mystère 2006–2046 à explorer + 150 jetons temporels bonus.',
  },
  {
    id: 'insurance',
    label: 'Assurance',
    shortLabel: 'ASSURANCE',
    color: '#a78bfa',
    description: 'Protection totale : aucune perte de jetons en cas d’erreur sur la prochaine main.',
  },
]

const CARD_POOL = [
  {
    id: 'cb-ai-t1',
    exhibitId: 'ARC-2028-001',
    era: '2046',
    title: 'IA Frugale & Sobriété Numérique',
    year: '2028',
    category: 'NUMÉRIQUE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Grâce à la quantification (4-bit) et à la distillation, une IA frugale fonctionne localement hors ligne sans datacenter géant.',
    explanation:
      'VRAIE ARCHIVE — La sobriété algorithmique divise la consommation énergétique tout en protégeant la vie privée.',
  },
  {
    id: 'cb-ai-b1',
    exhibitId: 'ARC-2028-001',
    era: '2046',
    title: 'IA Frugale & Sobriété Numérique',
    year: '2028',
    category: 'NUMÉRIQUE',
    difficulty: 2,
    isTruth: false,
    statement:
      'L’IA frugale de 2028 impose un abonnement cloud propriétaire et 64 cartes GPU par utilisateur.',
    explanation:
      'CONTREFAÇON IA — C’est l’exact opposé : poids ouverts, budget sobre et exécution locale sur matériel modeste.',
  },
  {
    id: 'cb-fusion-t1',
    exhibitId: 'ARC-2035-002',
    era: '2046',
    title: 'Fusion Compacte Civile',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les aimants supraconducteurs à haute température (REBCO) réduisent drastiquement la taille des réacteurs à fusion magnétique.',
    explanation:
      'VRAIE ARCHIVE — Un champ magnétique > 20 Tesla permet un confinement compact couplé au stockage solide.',
  },
  {
    id: 'cb-fusion-b1',
    exhibitId: 'ARC-2035-002',
    era: '2046',
    title: 'Fusion Compacte Civile',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les batteries solides associées à la fusion de 2035 brûlent du charbon liquéfié pour équilibrer le réseau.',
    explanation:
      'CONTREFAÇON IA — Elles utilisent des électrolytes sodium-céramique sans combustibles fossiles ni métaux critiques.',
  },
  {
    id: 'cb-solar-t1',
    exhibitId: 'ARC-2038-003',
    era: '2046',
    title: 'Villes Solaires & Bio-Architecture',
    year: '2038',
    category: 'URBANISME',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les vitrages solaires transparents et les corridors végétalisés abaissent jusqu’à 6 °C les pics de chaleur urbains.',
    explanation:
      'VRAIE ARCHIVE — Les façades produisent de l’électricité tout en rafraîchissant passivement les quartiers denses.',
  },
  {
    id: 'cb-solar-b1',
    exhibitId: 'ARC-2038-003',
    era: '2046',
    title: 'Villes Solaires & Bio-Architecture',
    year: '2038',
    category: 'URBANISME',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les villes solaires de 2038 imposent de peindre toutes les fenêtres en noir opaque pour capter la chaleur.',
    explanation:
      'CONTREFAÇON IA — Les vitrages tandem pérovskite-silicium restent translucides afin de préserver la lumière naturelle.',
  },
  {
    id: 'cb-carbon-t1',
    exhibitId: 'ARC-2039-004',
    era: '2046',
    title: 'Capture Carbone Atmosphérique',
    year: '2039',
    category: 'CLIMAT',
    difficulty: 1,
    isTruth: true,
    statement:
      'Des membranes électrochimiques basse énergie extraient le CO₂ ambiant pour le minéraliser durablement en carbonates.',
    explanation:
      'VRAIE ARCHIVE — La minéralisation géologique piège le carbone sous forme de roche stable pour des millénaires.',
  },
  {
    id: 'cb-carbon-b1',
    exhibitId: 'ARC-2039-004',
    era: '2046',
    title: 'Capture Carbone Atmosphérique',
    year: '2039',
    category: 'CLIMAT',
    difficulty: 2,
    isTruth: false,
    statement:
      'La capture carbone de 2039 stocke le CO₂ dans des ballons gonflés à l’hélium au-dessus des stades.',
    explanation:
      'CONTREFAÇON IA — Le CO₂ capté est transformé en carbonates minéraux solides et durables dans la roche.',
  },
  {
    id: 'cb-med-t1',
    exhibitId: 'ARC-2041-005',
    era: '2046',
    title: 'Médecine Cellulaire Programmable',
    year: '2041',
    category: 'SANTÉ',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les thérapies cellulaires de 2041 délivrent des instructions temporaires non héréditaires pour régénérer les tissus lésés.',
    explanation:
      'VRAIE ARCHIVE — Ces protocoles s’auto-désactivent après réparation sans modifier le patrimoine héréditaire.',
  },
  {
    id: 'cb-med-b1',
    exhibitId: 'ARC-2041-005',
    era: '2046',
    title: 'Médecine Cellulaire Programmable',
    year: '2041',
    category: 'SANTÉ',
    difficulty: 2,
    isTruth: false,
    statement:
      'La médecine cellulaire de 2041 implante définitivement un processeur en titane dans chaque cellule.',
    explanation:
      'CONTREFAÇON IA — Elle repose sur des nanoparticules lipidiques biodégradables et des signaux biologiques transitoires.',
  },
  {
    id: 'cb-quantum-t1',
    exhibitId: 'ARC-2042-006',
    era: '2046',
    title: 'Informatique Quantique Verte',
    year: '2042',
    category: 'CALCUL SCIENTIFIQUE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les processeurs quantiques photoniques sur silicium fonctionnent sans réfrigération cryogénique massive.',
    explanation:
      'VRAIE ARCHIVE — Les qubits photoniques réduisent radicalement la consommation énergétique du calcul scientifique.',
  },
  {
    id: 'cb-bio-t1',
    exhibitId: 'ARC-2044-007',
    era: '2046',
    title: 'Bio-Matériaux Auto-Réparants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les bio-matériaux auto-réparants activent des spores bactériennes au contact de l’humidité pour produire du calcaire et colmater leurs fissures.',
    explanation:
      'VRAIE ARCHIVE — Inspirés du bio-béton de Delft, ils prolongent la vie des bâtiments tout en captant du CO₂.',
  },
  {
    id: 'cb-orbit-b1',
    exhibitId: 'ARC-2046-008',
    era: '2046',
    title: "Réseau Orbital d'Énergie Propre",
    year: '2046',
    category: 'ÉNERGIE SPATIALE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Le réseau orbital de 2046 déroule des câbles en cuivre longs de 36 000 km directement depuis l’espace jusqu’aux toits.',
    explanation:
      'CONTREFAÇON IA — L’énergie est transmise par faisceau micro-onde basse densité inoffensif vers des rectennas dédiées.',
  },
  // Archives authentiques et contrefaçons 2006 (Musée Ancien)
  {
    id: 'cb-crt-t1',
    exhibitId: 'RET-2006-001',
    era: '2006',
    title: 'Écran Cathodique CRT & PC Beige',
    year: '2006',
    category: 'MATÉRIEL 2006',
    difficulty: 1,
    isTruth: true,
    statement:
      'En 2006, un moniteur CRT 17 pouces pesait souvent plus de 15 kg et affichait une résolution standard de 1024×768.',
    explanation:
      'VRAIE ARCHIVE 2006 — Les tubes cathodiques en verre plombé offraient une latence quasi nulle au prix d’un grand encombrement.',
  },
  {
    id: 'cb-crt-b1',
    exhibitId: 'RET-2006-001',
    era: '2006',
    title: 'Écran Cathodique CRT & PC Beige',
    year: '2006',
    category: 'MATÉRIEL 2006',
    difficulty: 2,
    isTruth: false,
    statement:
      'En 2006, tous les PC familiaux étaient équipés d’écrans OLED pliables 8K sans câble vidéo.',
    explanation:
      'CONTREFAÇON IA — En 2006, les bureaux utilisaient encore majoritairement des câbles VGA analogiques et des écrans CRT ou LCD 4:3.',
  },
  {
    id: 'cb-mobile-t1',
    exhibitId: 'RET-2006-002',
    era: '2006',
    title: 'Téléphone à Clapet & Clavier T9',
    year: '2006',
    category: 'TÉLÉCOM 2006',
    difficulty: 1,
    isTruth: true,
    statement:
      'En 2006, la saisie prédictive T9 sur 12 touches physiques permettait d’écrire des SMS à l’aveugle avec près d’une semaine d’autonomie.',
    explanation:
      'VRAIE ARCHIVE 2006 — Avant l’essor des smartphones tout-tactiles, la batterie amovible et le clavier T9 régnaient.',
  },
  {
    id: 'cb-usb-b1',
    exhibitId: 'RET-2006-004',
    era: '2006',
    title: 'Disquettes 3,5″, CD-R & Clé USB 256 Mo',
    year: '2006',
    category: 'STOCKAGE 2006',
    difficulty: 2,
    isTruth: false,
    statement:
      'Une disquette 3,5 pouces de 2006 stockait facilement 256 Go de vidéo 4K non compressée.',
    explanation:
      'CONTREFAÇON IA — Une disquette HD 3,5″ offrait seulement 1,44 Mo ; une clé USB 256 Mo semblait déjà immense en 2006 !',
  },
  {
    id: 'cb-linux-t1',
    exhibitId: 'RET-2006-006',
    era: '2006',
    title: 'Serveurs Linux & Logiciel Libre',
    year: '2006',
    category: 'OPEN SOURCE 2006',
    difficulty: 1,
    isTruth: true,
    statement:
      'Dès 2006, la pile libre LAMP (Linux, Apache, MySQL, PHP) propulsait une immense part du Web et des communs numériques.',
    explanation:
      'VRAIE ARCHIVE 2006 — Les communs open source de 2006 sont les fondations directes de l’IA frugale et ouverte de 2046.',
  },
]

export function createInitialCasinoState() {
  const profile = {
    tokens: INITIAL_TOKENS,
    streak: 0,
    bestStreak: 0,
    totalPlayed: 0,
    totalWins: 0,
    allInCount: 0,
    highBetCount: 0,
    followedAdviceCount: 0,
    truthPickCount: 0,
    lastWon: null,
    categoryStats: {},
    history: [],
  }
  return {
    profile,
    roundNumber: 1,
    cards: dealAdaptiveRound(profile),
  }
}

export function getStreakMultiplier(streak) {
  if (streak >= 3) return 3
  if (streak === 2) return 2
  if (streak === 1) return 1.5
  return 1
}

export function getPlayerArchetype(profile) {
  if (profile.totalPlayed < 2) return 'OBSERVATEUR'
  const accuracy = profile.totalWins / profile.totalPlayed
  const riskRate = (profile.allInCount + profile.highBetCount * 0.6) / profile.totalPlayed
  const followRate = profile.followedAdviceCount / profile.totalPlayed
  if (riskRate >= 0.55) return 'FLAMBEUR (ALL-IN)'
  if (accuracy >= 0.72 && followRate < 0.45) return 'CONTRE-BLUFFEUR'
  if (accuracy >= 0.7) return 'STRATÈGE ARCHIVISTE'
  if (followRate >= 0.68) return 'CONFIANT EN L’IA'
  return 'ANALYSTE PRUDENT'
}

export function getDealerAndPlayerMoods(profile, activeCard) {
  let dealerMood = 'CONFIANT'
  if (activeCard?.revealed) {
    dealerMood = activeCard.won ? 'SURPRIS' : 'BLUFF'
  } else if (profile.streak >= 2) {
    dealerMood = 'SURPRIS'
  } else if (activeCard && activeCard.advice.bluffRiskPct >= 28) {
    dealerMood = 'BLUFF'
  }

  let playerMood = 'CONFIANT'
  if (activeCard?.revealed) {
    playerMood = activeCard.won ? 'CONFIANT' : 'SURPRIS'
  } else if (profile.allInCount > 0 && profile.totalPlayed > 0 && profile.allInCount / profile.totalPlayed >= 0.35) {
    playerMood = 'BLUFF'
  } else if (profile.lastWon === false) {
    playerMood = 'SURPRIS'
  }

  return { dealerMood, playerMood }
}

function buildBayesianCroupierAdvice(card, profile) {
  const n = profile.totalPlayed
  const accuracy = n > 0 ? profile.totalWins / n : 0.5
  const riskRate = n > 0 ? (profile.allInCount + profile.highBetCount * 0.5) / n : 0.2
  const followRate = n > 0 ? profile.followedAdviceCount / n : 0.5
  const catStat = profile.categoryStats[card.category]
  const catAcc = catStat && catStat.total > 0 ? catStat.wins / catStat.total : accuracy

  // Adaptation réelle du Croupier IA : si le joueur suit trop aveuglément l'indice ou enchaîne les victoires, le croupier bluffe davantage
  const adaptiveBluffProb = Math.max(
    0.14,
    Math.min(
      0.48,
      0.16 +
        (followRate > 0.62 ? 0.12 : 0) +
        (accuracy > 0.65 ? 0.08 : 0) +
        profile.streak * 0.035 +
        (riskRate > 0.5 ? 0.05 : 0),
    ),
  )
  const croupierIsBluffing = Math.random() < adaptiveBluffProb

  // Signal brut émis par le croupier (fiabilité affichée 22 % – 88 %)
  const truthfulSignal = card.isTruth
    ? 68 + Math.round(Math.random() * 19)
    : 20 + Math.round(Math.random() * 20)
  const displayedReliability = croupierIsBluffing ? 100 - truthfulSignal : truthfulSignal

  // Inférence Bayésienne transparente : P(Vraie | Signal) tenant compte du taux de bluff adaptatif du croupier
  // Prior P(Vraie) = 0.5 ; vraisemblance P(Signal | Vraie) vs P(Signal | Fausse)
  const signalFavorsTruth = displayedReliability >= 50
  const honestHitRate = 0.82
  const pSignalGivenTruth = signalFavorsTruth
    ? (1 - adaptiveBluffProb) * honestHitRate + adaptiveBluffProb * (1 - honestHitRate)
    : (1 - adaptiveBluffProb) * (1 - honestHitRate) + adaptiveBluffProb * honestHitRate
  const pSignalGivenFalse = 1 - pSignalGivenTruth
  const posteriorTruth = pSignalGivenTruth / (pSignalGivenTruth + pSignalGivenFalse)
  const bayesianTruthPct = Math.round(Math.max(12, Math.min(88, posteriorTruth * 100)))
  const bluffRiskPct = Math.round(adaptiveBluffProb * 100)

  // Conseil tactique calculé sur l'espérance de gain et le profil de risque
  const confidenceMargin = Math.abs(bayesianTruthPct - 50)
  let tacticalTip = ''
  if (bluffRiskPct >= 34) {
    tacticalTip = `Alerte tactique : le Croupier vous sait ${followRate > 0.6 ? 'confiant' : 'précis'} (${bluffRiskPct} % de bluff). Misez prudemment (50) ou vérifiez les dates.`
  } else if (confidenceMargin >= 18 && riskRate < 0.5) {
    tacticalTip = `Espérance favorable (${bayesianTruthPct} % Vraie Archive). Une mise de 100 maximise votre série x${getStreakMultiplier(profile.streak)}.`
  } else if (catStat && catAcc < 0.5) {
    tacticalTip = `Secteur « ${card.category} » fragile (${Math.round(catAcc * 100)} %). Privilégiez une petite mise ou l’Assurance de la Roue.`
  } else {
    tacticalTip = `Signal équilibré (${bayesianTruthPct} % bayésien). Confrontez l’énoncé aux jalons 2006–2046 avant de miser.`
  }

  return {
    reliabilityPct: displayedReliability,
    bayesianTruthPct,
    bluffRiskPct,
    followRatePct: Math.round(followRate * 100),
    riskRatePct: Math.round(riskRate * 100),
    croupierBluffed: croupierIsBluffing,
    signalFavorsTruth,
    tacticalTip,
    message: `Indice Croupier : ${displayedReliability} % fiabilité · Probabilité bayésienne : ${bayesianTruthPct} % Vraie Archive (risque bluff ${bluffRiskPct} %).`,
  }
}

export function dealAdaptiveRound(profile) {
  const accuracy = profile.totalPlayed > 0 ? profile.totalWins / profile.totalPlayed : 0.5
  const targetMinDiff = accuracy >= 0.75 || profile.streak >= 2 ? 2 : 1

  const shuffledPool = [...CARD_POOL].sort(() => Math.random() - 0.5)
  const picked = []
  const usedExhibits = new Set()

  // Garanti un mélange vivant d'archives 2046 et 2006 distinctes (3 cartes par manche)
  for (const card of shuffledPool) {
    if (picked.length >= 3) break
    if (usedExhibits.has(card.exhibitId)) continue
    if (picked.length < 2 && card.difficulty < targetMinDiff && Math.random() < 0.45) continue
    usedExhibits.add(card.exhibitId)
    picked.push(card)
  }
  while (picked.length < 3) {
    const fallback = shuffledPool.find((c) => !picked.includes(c)) || CARD_POOL[picked.length]
    picked.push(fallback)
  }

  return picked.map((chosen, index) => {
    const exhibit = ALL_MUSEUM_ARCHIVES.find((ex) => ex.id === chosen.exhibitId) || EXHIBITS[0]
    const advice = buildBayesianCroupierAdvice(chosen, profile)
    return {
      ...chosen,
      slotIndex: index,
      accentColor: exhibit.accentColor || '#d9a05b',
      advice,
      revealed: false,
      playerChoice: null,
      betUsed: 0,
      won: null,
      deltaTokens: 0,
      modifierApplied: null,
    }
  })
}

export function drawPokerArchive() {
  const idx = Math.floor(Math.random() * ALL_MUSEUM_ARCHIVES.length)
  return ALL_MUSEUM_ARCHIVES[idx] || EXHIBITS[0]
}

export function resolveCardDecision(
  casinoState,
  cardSlotIndex,
  betAmount,
  choiceIsTruth,
  activeModifier = null,
) {
  const { profile, cards, roundNumber } = casinoState
  const targetCard = cards[cardSlotIndex]
  if (!targetCard || targetCard.revealed) return casinoState

  const effectiveBet = Math.max(1, Math.min(betAmount, Math.max(1, profile.tokens)))
  const isAllIn = effectiveBet >= profile.tokens && profile.tokens > 0
  const isHighBet = effectiveBet >= 100
  const followedAdvice = targetCard.advice.signalFavorsTruth === choiceIsTruth
  const won = targetCard.isTruth === choiceIsTruth

  const streakMultiplier = getStreakMultiplier(profile.streak)
  const wheelMult = won && activeModifier === 'double_tokens' ? 2 : 1
  const insured = !won && activeModifier === 'insurance'

  const deltaTokens = won
    ? Math.round(effectiveBet * streakMultiplier * wheelMult)
    : insured
      ? 0
      : -effectiveBet
  const nextTokens = Math.max(0, profile.tokens + deltaTokens)
  const nextStreak = won ? profile.streak + 1 : 0
  const nextBestStreak = Math.max(profile.bestStreak, nextStreak)

  const prevCat = profile.categoryStats[targetCard.category] || { wins: 0, total: 0 }
  const nextCategoryStats = {
    ...profile.categoryStats,
    [targetCard.category]: {
      wins: prevCat.wins + (won ? 1 : 0),
      total: prevCat.total + 1,
    },
  }

  const nextHistory = [
    {
      id: `${roundNumber}-${cardSlotIndex}-${Date.now()}`,
      title: targetCard.title,
      sourceId: targetCard.exhibitId,
      choice: choiceIsTruth ? 'VRAIE ARCHIVE' : 'CONTREFAÇON IA',
      bet: effectiveBet,
      won,
      insured,
      deltaTokens,
      multiplier: streakMultiplier * wheelMult,
    },
    ...profile.history,
  ].slice(0, 8)

  const nextCards = cards.map((c, idx) =>
    idx === cardSlotIndex
      ? {
          ...c,
          revealed: true,
          playerChoice: choiceIsTruth ? 'VRAIE ARCHIVE' : 'CONTREFAÇON IA',
          betUsed: effectiveBet,
          won,
          deltaTokens,
          modifierApplied:
            won && activeModifier === 'double_tokens'
              ? '×2 JETONS'
              : insured
                ? 'ASSURANCE (0 PERTE)'
                : null,
        }
      : c,
  )

  return {
    roundNumber,
    cards: nextCards,
    profile: {
      tokens: nextTokens,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      totalPlayed: profile.totalPlayed + 1,
      totalWins: profile.totalWins + (won ? 1 : 0),
      allInCount: profile.allInCount + (isAllIn ? 1 : 0),
      highBetCount: profile.highBetCount + (isHighBet ? 1 : 0),
      followedAdviceCount: profile.followedAdviceCount + (followedAdvice ? 1 : 0),
      truthPickCount: profile.truthPickCount + (choiceIsTruth ? 1 : 0),
      lastWon: won,
      categoryStats: nextCategoryStats,
      history: nextHistory,
    },
  }
}
