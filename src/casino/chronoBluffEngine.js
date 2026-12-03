import { EXHIBITS } from '../data/exhibitData'

// Moteur IA Croupier & Probabilités — CHRONO-BLUFF 2046 (Défi CGI)
// 100 % local, Jetons de Mémoire fictifs (0 € réel, aucune monnaie réelle)

export const INITIAL_TOKENS = 500

const CARD_POOL = [
  // [2012] CRISPR-Cas9
  {
    id: 'cb-crispr-t1',
    exhibitId: 'ARC-2012-001',
    title: 'CRISPR-Cas9',
    year: '2012',
    category: 'BIOTECHNOLOGIE',
    difficulty: 1,
    isTruth: true,
    statement:
      'En 2012, Emmanuelle Charpentier et Jennifer Doudna ont démontré comment programmer CRISPR-Cas9 grâce à un ARN guide unique.',
    explanation:
      'VÉRITÉ — Cette publication fondatrice de 2012 leur a valu le prix Nobel de chimie en 2020.',
  },
  {
    id: 'cb-crispr-t2',
    exhibitId: 'ARC-2012-001',
    title: 'CRISPR-Cas9',
    year: '2012',
    category: 'BIOTECHNOLOGIE',
    difficulty: 2,
    isTruth: true,
    statement:
      'Le mécanisme immunitaire naturel à l’origine de CRISPR a d’abord été étudié dans des bactéries utilisées pour fabriquer du yaourt.',
    explanation:
      'VÉRITÉ — Dès 2007, des chercheurs en microbiologie laitière ont mis en évidence le rôle défensif de CRISPR face aux virus bactériophages.',
  },
  {
    id: 'cb-crispr-b1',
    exhibitId: 'ARC-2012-001',
    title: 'CRISPR-Cas9',
    year: '2012',
    category: 'BIOTECHNOLOGIE',
    difficulty: 1,
    isTruth: false,
    statement:
      'CRISPR-Cas9 a été mis au point en 2018 à bord de la Station Spatiale Internationale pour modifier des alliages métalliques.',
    explanation:
      'BLUFF — CRISPR-Cas9 date de 2012 et sert à l’édition précise de l’ADN biologique, pas à la métallurgie spatiale.',
  },
  {
    id: 'cb-crispr-b2',
    exhibitId: 'ARC-2012-001',
    title: 'CRISPR-Cas9',
    year: '2012',
    category: 'BIOTECHNOLOGIE',
    difficulty: 3,
    isTruth: false,
    statement:
      'L’endonucléase Cas9 coupe l’ADN uniquement lorsqu’elle est refroidie à -196 °C dans de l’azote liquide.',
    explanation:
      'BLUFF — Cas9 fonctionne à température biologique (autour de 37 °C) guidée par un ARN synthétique.',
  },

  // [2020] Vaccins à ARNm
  {
    id: 'cb-mrna-t1',
    exhibitId: 'ARC-2020-002',
    title: 'Vaccins à ARNm',
    year: '2020',
    category: 'SANTÉ',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les vaccins à ARNm transmettent une instruction temporaire aux cellules sans injecter de virus actif ou vivant.',
    explanation:
      'VÉRITÉ — L’ARN messager guide temporairement la production d’une protéine cible avant d’être dégradé naturellement.',
  },
  {
    id: 'cb-mrna-t2',
    exhibitId: 'ARC-2020-002',
    title: 'Vaccins à ARNm',
    year: '2020',
    category: 'SANTÉ',
    difficulty: 2,
    isTruth: true,
    statement:
      'Katalin Karikó et Drew Weissman ont reçu le prix Nobel de médecine 2023 pour leurs travaux sur la modification des nucléosides de l’ARNm.',
    explanation:
      'VÉRITÉ — Leurs décennies de recherche ont supprimé l’inflammation indésirable de l’ARNm synthétique.',
  },
  {
    id: 'cb-mrna-b1',
    exhibitId: 'ARC-2020-002',
    title: 'Vaccins à ARNm',
    year: '2020',
    category: 'SANTÉ',
    difficulty: 2,
    isTruth: false,
    statement:
      'L’ARNm vaccinal s’intègre définitivement dans le noyau cellulaire humain pour remplacer un chromosome entier.',
    explanation:
      'BLUFF — L’ARNm reste dans le cytoplasme, n’entre pas dans le noyau et ne modifie jamais le génome humain.',
  },
  {
    id: 'cb-mrna-b2',
    exhibitId: 'ARC-2020-002',
    title: 'Vaccins à ARNm',
    year: '2020',
    category: 'SANTÉ',
    difficulty: 3,
    isTruth: false,
    statement:
      'Le premier déploiement mondial de vaccins à ARNm a nécessité 9 années d’essais avant d’aboutir en 2024.',
    explanation:
      'BLUFF — Grâce aux recherches préalables de Karikó et Weissman, le déploiement mondial a eu lieu dès 2020 en moins d’un an.',
  },

  // [2026] IA Frugale & Open-Source
  {
    id: 'cb-ai-t1',
    exhibitId: 'ARC-2026-003',
    title: 'IA Frugale & Open-Source',
    year: '2026',
    category: 'NUMÉRIQUE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Grâce à la quantification (4-bit) et à la distillation, une IA frugale open-source fonctionne localement sans dépendre d’un cloud énergivore.',
    explanation:
      'VÉRITÉ — La sobriété algorithmique divise la consommation énergétique tout en protégeant la vie privée.',
  },
  {
    id: 'cb-ai-b1',
    exhibitId: 'ARC-2026-003',
    title: 'IA Frugale & Open-Source',
    year: '2026',
    category: 'NUMÉRIQUE',
    difficulty: 2,
    isTruth: false,
    statement:
      'L’IA frugale de 2026 impose un abonnement cloud propriétaire et au moins 64 cartes GPU dédiées par utilisateur.',
    explanation:
      'BLUFF — C’est l’exact opposé : poids ouverts, budget sobre et exécution locale sur matériel modeste.',
  },
  {
    id: 'cb-ai-b2',
    exhibitId: 'ARC-2026-003',
    title: 'IA Frugale & Open-Source',
    year: '2026',
    category: 'NUMÉRIQUE',
    difficulty: 3,
    isTruth: false,
    statement:
      'Les modèles distillés de 2026 consomment trois fois plus d’électricité que les modèles géants car ils recalculent leurs poids à chaque requête.',
    explanation:
      'BLUFF — La distillation transfère les connaissances dans un modèle beaucoup plus compact, réduisant fortement l’énergie par inférence.',
  },

  // [2035] Fusion Compacte & Stockage Solide
  {
    id: 'cb-fusion-t1',
    exhibitId: 'ARC-2035-004',
    title: 'Fusion Compacte & Stockage Solide',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Les aimants supraconducteurs à haute température (REBCO) permettent de réduire drastiquement la taille des réacteurs à fusion magnétique.',
    explanation:
      'VÉRITÉ — Un champ magnétique plus intense permet un confinement compact couplé au stockage solide décentralisé.',
  },
  {
    id: 'cb-fusion-b1',
    exhibitId: 'ARC-2035-004',
    title: 'Fusion Compacte & Stockage Solide',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les batteries à électrolyte solide de 2035 brûlent du charbon liquéfié pour stabiliser les micro-réseaux urbains.',
    explanation:
      'BLUFF — Elles reposent sur des électrolytes sodium-céramique sans métaux critiques ni combustibles fossiles.',
  },
  {
    id: 'cb-fusion-b2',
    exhibitId: 'ARC-2035-004',
    title: 'Fusion Compacte & Stockage Solide',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    difficulty: 3,
    isTruth: false,
    statement:
      'La percée de fusion compacte de l’archive date de 2014 et repose exclusivement sur des aimants permanents en fer doux.',
    explanation:
      'BLUFF — Ce jalon prospectif est daté de 2035 et s’appuie sur des rubans supraconducteurs haute température REBCO.',
  },

  // [2044] Bio-Matériaux Auto-Cicatrisants
  {
    id: 'cb-bio-t1',
    exhibitId: 'ARC-2044-005',
    title: 'Bio-Matériaux Auto-Cicatrisants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 1,
    isTruth: true,
    statement:
      'Inspirés du bio-béton bactérien de Henk Jonkers, les bio-matériaux auto-cicatrisants produisent du calcaire au contact de l’humidité pour sceller leurs fissures.',
    explanation:
      'VÉRITÉ — Des spores bactériennes dormantes s’activent dès qu’une microfissure laisse entrer l’eau et minéralisent la brèche.',
  },
  {
    id: 'cb-bio-b1',
    exhibitId: 'ARC-2044-005',
    title: 'Bio-Matériaux Auto-Cicatrisants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 2,
    isTruth: false,
    statement:
      'Les bio-matériaux de 2044 doublent les émissions de CO₂ du bâtiment mais permettent de reconstruire chaque pont tous les 5 ans.',
    explanation:
      'BLUFF — Ils visent un bilan carbone négatif (capture de CO₂) et doublent au contraire la durée de vie des ouvrages.',
  },
  {
    id: 'cb-bio-b2',
    exhibitId: 'ARC-2044-005',
    title: 'Bio-Matériaux Auto-Cicatrisants',
    year: '2044',
    category: 'ARCHITECTURE',
    difficulty: 3,
    isTruth: false,
    statement:
      'Les composites mycéliens auto-cicatrisants ne fonctionnent qu’en l’absence totale d’eau et fondent dès la première pluie.',
    explanation:
      'BLUFF — C’est précisément l’infiltration d’humidité qui déclenche la minéralisation réparatrice des spores intégrées.',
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
    const adapted = candidates.filter((c) => c.difficulty >= targetMinDiff)
    const pool = adapted.length > 0 ? adapted : candidates
    const chosen = pool[Math.floor(Math.random() * pool.length)]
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
