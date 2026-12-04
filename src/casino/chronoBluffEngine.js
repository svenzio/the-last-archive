import { EXHIBITS } from '../data/exhibitData'

// Moteur IA Croupier & Probabilités — CHRONO-BLUFF 2046 (Défi CGI)
// 100 % local, Jetons de Mémoire fictifs (0 € réel, aucune monnaie réelle)

export const INITIAL_TOKENS = 500

const CARD_POOL = [
  {
    id: 'cb-ai-t1',
    exhibitId: 'ARC-2028-001',
    title: 'IA Frugale & Sobriété Numérique',
    year: '2028',
    category: 'NUMÉRIQUE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Grâce à la quantification (4-bit) et à la distillation, une IA frugale fonctionne localement hors ligne sans datacenter géant.',
    explanation:
      'VÉRITÉ — La sobriété algorithmique divise la consommation énergétique tout en protégeant la vie privée.',
  },
  {
    id: 'cb-ai-b1',
    exhibitId: 'ARC-2028-001',
    title: 'IA Frugale & Sobriété Numérique',
    year: '2028',
    category: 'NUMÉRIQUE',
    difficulty: 2,
    isTruth: false,
    statement:
      'L’IA frugale de 2028 impose un abonnement cloud propriétaire et 64 cartes GPU par utilisateur.',
    explanation:
      'BLUFF — C’est l’exact opposé : poids ouverts, budget sobre et exécution locale sur matériel modeste.',
  },
  {
    id: 'cb-fusion-t1',
    exhibitId: 'ARC-2035-002',
    title: 'Fusion Compacte Civile',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les aimants supraconducteurs à haute température (REBCO) réduisent drastiquement la taille des réacteurs à fusion magnétique.',
    explanation:
      'VÉRITÉ — Un champ magnétique > 20 Tesla permet un confinement compact couplé au stockage solide.',
  },
  {
    id: 'cb-fusion-b1',
    exhibitId: 'ARC-2035-002',
    title: 'Fusion Compacte Civile',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les batteries solides associées à la fusion de 2035 brûlent du charbon liquéfié pour équilibrer le réseau.',
    explanation:
      'BLUFF — Elles utilisent des électrolytes sodium-céramique sans combustibles fossiles ni métaux critiques.',
  },
  {
    id: 'cb-solar-t1',
    exhibitId: 'ARC-2038-003',
    title: 'Villes Solaires & Bio-Architecture',
    year: '2038',
    category: 'URBANISME',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les vitrages solaires transparents et les corridors végétalisés abaissent jusqu’à 6 °C les pics de chaleur urbains.',
    explanation:
      'VÉRITÉ — Les façades produisent de l’électricité tout en rafraîchissant passivement les quartiers denses.',
  },
  {
    id: 'cb-solar-b1',
    exhibitId: 'ARC-2038-003',
    title: 'Villes Solaires & Bio-Architecture',
    year: '2038',
    category: 'URBANISME',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les villes solaires de 2038 imposent de peindre toutes les fenêtres en noir opaque pour capter la chaleur.',
    explanation:
      'BLUFF — Les vitrages tandem pérovskite-silicium restent translucides afin de préserver la lumière naturelle.',
  },
  {
    id: 'cb-carbon-t1',
    exhibitId: 'ARC-2039-004',
    title: 'Capture Carbone Atmosphérique',
    year: '2039',
    category: 'CLIMAT',
    difficulty: 1,
    isTruth: true,
    statement:
      'Des membranes électrochimiques basse énergie extraient le CO₂ ambiant pour le minéraliser durablement en carbonates.',
    explanation:
      'VÉRITÉ — La minéralisation géologique piège le carbone sous forme de roche stable pour des millénaires.',
  },
  {
    id: 'cb-carbon-b1',
    exhibitId: 'ARC-2039-004',
    title: 'Capture Carbone Atmosphérique',
    year: '2039',
    category: 'CLIMAT',
    difficulty: 2,
    isTruth: false,
    statement:
      'La capture carbone de 2039 consiste à stocker le CO₂ dans des ballons gonflés à l’hélium au-dessus des stades.',
    explanation:
      'BLUFF — Le CO₂ capté est transformé en carbonates minéraux solides et durables dans la roche.',
  },
  {
    id: 'cb-med-t1',
    exhibitId: 'ARC-2041-005',
    title: 'Médecine Cellulaire Programmable',
    year: '2041',
    category: 'SANTÉ',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les thérapies cellulaires de 2041 délivrent des instructions temporaires non héréditaires pour régénérer les tissus lésés.',
    explanation:
      'VÉRITÉ — Ces protocoles s’auto-désactivent après réparation sans modifier le patrimoine héréditaire.',
  },
  {
    id: 'cb-med-b1',
    exhibitId: 'ARC-2041-005',
    title: 'Médecine Cellulaire Programmable',
    year: '2041',
    category: 'SANTÉ',
    difficulty: 2,
    isTruth: false,
    statement:
      'La médecine cellulaire programmable de 2041 impose l’implantation définitive d’un processeur en titane dans chaque cellule.',
    explanation:
      'BLUFF — Elle repose sur des nanoparticules lipidiques biodégradables et des signaux biologiques transitoires.',
  },
  {
    id: 'cb-quantum-t1',
    exhibitId: 'ARC-2042-006',
    title: 'Informatique Quantique Verte',
    year: '2042',
    category: 'CALCUL SCIENTIFIQUE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les processeurs quantiques photoniques sur silicium fonctionnent sans réfrigération cryogénique massive.',
    explanation:
      'VÉRITÉ — Les qubits photoniques réduisent radicalement la consommation énergétique du calcul scientifique.',
  },
  {
    id: 'cb-quantum-b1',
    exhibitId: 'ARC-2042-006',
    title: 'Informatique Quantique Verte',
    year: '2042',
    category: 'CALCUL SCIENTIFIQUE',
    difficulty: 2,
    isTruth: false,
    statement:
      'L’informatique quantique verte de 2042 consomme l’équivalent d’une centrale nucléaire pour une seule addition.',
    explanation:
      'BLUFF — Son objectif est précisément la sobriété énergétique pour simuler des molécules et matériaux durables.',
  },
  {
    id: 'cb-bio-t1',
    exhibitId: 'ARC-2044-007',
    title: 'Bio-Matériaux Auto-Réparants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les bio-matériaux auto-réparants activent des spores bactériennes au contact de l’humidité pour produire du calcaire et colmater leurs fissures.',
    explanation:
      'VÉRITÉ — Inspirés du bio-béton de Delft, ils prolongent la vie des bâtiments tout en captant du CO₂.',
  },
  {
    id: 'cb-bio-b1',
    exhibitId: 'ARC-2044-007',
    title: 'Bio-Matériaux Auto-Réparants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les composites mycéliens auto-réparants fondent instantanément dès la première pluie.',
    explanation:
      'BLUFF — C’est au contraire l’infiltration d’eau qui réveille les spores calcifiantes pour sceller la microfissure.',
  },
  {
    id: 'cb-orbit-t1',
    exhibitId: 'ARC-2046-008',
    title: "Réseau Orbital d'Énergie Propre",
    year: '2046',
    category: 'ÉNERGIE SPATIALE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Des voiles solaires civiles assemblées en orbite relaient une électricité propre continue vers des rectennas terrestres sécurisées.',
    explanation:
      'VÉRITÉ — Ce relais géostationnaire complète les renouvelables terrestres pendant les pics nocturnes et hivernaux.',
  },
  {
    id: 'cb-orbit-b1',
    exhibitId: 'ARC-2046-008',
    title: "Réseau Orbital d'Énergie Propre",
    year: '2046',
    category: 'ÉNERGIE SPATIALE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Le réseau orbital de 2046 déroule des câbles en cuivre longs de 36 000 km directement depuis l’espace jusqu’aux toits.',
    explanation:
      'BLUFF — L’énergie est transmise par faisceau micro-onde basse densité inoffensif vers des stations réceptrices dédiées.',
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
  const aggression = profile.allInCount / profile.totalPlayed
  if (aggression >= 0.35) return 'AUDACIEUX (ALL-IN)'
  if (accuracy >= 0.72) return 'STRATÈGE ARCHIVISTE'
  return 'PRUDENT'
}

function buildCroupierAdvice(card, profile) {
  const accuracy = profile.totalPlayed > 0 ? profile.totalWins / profile.totalPlayed : 0.5
  const catStat = profile.categoryStats[card.category]
  const catAcc = catStat && catStat.total > 0 ? catStat.wins / catStat.total : accuracy

  // Plus le joueur est précis ou en série, plus le Croupier IA augmente sa probabilité de bluff
  const bluffChance = Math.min(0.4, 0.14 + (accuracy > 0.65 ? 0.12 : 0) + profile.streak * 0.04)
  const croupierIsBluffing = Math.random() < bluffChance

  // Calcul d'un indice de fiabilité crédible (entre 26 % et 88 %)
  const trueSignal = card.isTruth
    ? 66 + Math.round(Math.random() * 20)
    : 22 + Math.round(Math.random() * 22)
  const displayedReliability = croupierIsBluffing ? 100 - trueSignal : trueSignal

  const themeNote =
    catAcc < 0.5 && catStat?.total >= 1
      ? 'Secteur instable dans votre mémoire.'
      : 'Secteur maîtrisé.'

  return {
    reliabilityPct: displayedReliability,
    bluffRiskPct: Math.round(bluffChance * 100),
    croupierBluffed: croupierIsBluffing,
    message: `Indice IA : ${displayedReliability} % de fiabilité — ou est-ce un bluff ? (${themeNote})`,
  }
}

export function dealAdaptiveRound(profile) {
  const accuracy = profile.totalPlayed > 0 ? profile.totalWins / profile.totalPlayed : 0.5
  const targetMinDiff = accuracy >= 0.75 || profile.streak >= 2 ? 2 : 1

  // Sélectionne 3 archives distinctes parmi les 5 jalons 2006–2046
  const shuffledExhibits = [...EXHIBITS].sort(() => Math.random() - 0.5).slice(0, 3)

  return shuffledExhibits.map((exhibit, index) => {
    const candidates = CARD_POOL.filter((c) => c.exhibitId === exhibit.id)
    const safeCandidates = candidates.length > 0 ? candidates : CARD_POOL
    const adapted = safeCandidates.filter((c) => c.difficulty >= targetMinDiff)
    const pool = adapted.length > 0 ? adapted : safeCandidates
    const chosen = pool[Math.floor(Math.random() * pool.length)] || CARD_POOL[0]
    const advice = buildCroupierAdvice(chosen, profile)

    return {
      ...chosen,
      slotIndex: index,
      accentColor: exhibit.accentColor,
      advice,
      revealed: false,
      playerChoice: null,
      betUsed: 0,
      won: null,
      deltaTokens: 0,
    }
  })
}

export function resolveCardDecision(casinoState, cardSlotIndex, betAmount, choiceIsTruth) {
  const { profile, cards, roundNumber } = casinoState
  const targetCard = cards[cardSlotIndex]
  if (!targetCard || targetCard.revealed) return casinoState

  const effectiveBet = Math.max(1, Math.min(betAmount, Math.max(1, profile.tokens)))
  const isAllIn = effectiveBet >= profile.tokens && profile.tokens > 0
  const won = targetCard.isTruth === choiceIsTruth

  const currentMultiplier = getStreakMultiplier(profile.streak)
  const deltaTokens = won ? Math.round(effectiveBet * currentMultiplier) : -effectiveBet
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
      choice: choiceIsTruth ? 'VÉRITÉ' : 'BLUFF',
      bet: effectiveBet,
      won,
      deltaTokens,
      multiplier: currentMultiplier,
    },
    ...profile.history,
  ].slice(0, 8)

  const nextCards = cards.map((c, idx) =>
    idx === cardSlotIndex
      ? {
          ...c,
          revealed: true,
          playerChoice: choiceIsTruth ? 'VÉRITÉ' : 'BLUFF',
          betUsed: effectiveBet,
          won,
          deltaTokens,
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
      categoryStats: nextCategoryStats,
      history: nextHistory,
    },
  }
}
