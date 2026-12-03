// Moteur combinatoire « FORGE D'AVENIR 2046 » — 100 % Offline, 0 € strict
// 10 synthèses uniques pour les C(5, 2) paires d'innovations 2006–2046 + persistance localStorage

const STORAGE_KEY = 'the-last-archive-forge-v1'

export function makePairKey(idA, idB) {
  if (!idA || !idB || idA === idB) return null
  return idA < idB ? `${idA}+${idB}` : `${idB}+${idA}`
}

export const FORGE_SYNTHESES = [
  {
    code: 'SYN-2046-01',
    pair: ['ARC-2012-001', 'ARC-2020-002'],
    title: 'Immunité Programmable Universelle',
    year: '2041',
    summary:
      "Thérapies combinées où des instructions d'ARNm temporaires guident une édition CRISPR ultra-ciblée pour neutraliser les pathogènes mutants et réparer les défenses immunitaires sans modification héréditaire.",
    impact: { ecologie: 76, sante: 99, accessibilite: 88 },
    accent: '#22d3ee',
  },
  {
    code: 'SYN-2046-02',
    pair: ['ARC-2012-001', 'ARC-2026-003'],
    title: 'Médecine Préventive de Poche',
    year: '2042',
    summary:
      "Station de diagnostic génomique 100 % locale propulsée par une IA frugale quantifiée 4-bit : les dispensaires ruraux conçoivent et vérifient des séquences guides CRISPR hors ligne, sans aucun datacenter.",
    impact: { ecologie: 86, sante: 96, accessibilite: 98 },
    accent: '#2cd997',
  },
  {
    code: 'SYN-2046-03',
    pair: ['ARC-2012-001', 'ARC-2035-004'],
    title: 'Bio-Réacteurs Photosynthétiques Décarbonés',
    year: '2043',
    summary:
      "Micro-algues optimisées par CRISPR et alimentées en continu par fusion compacte propre, transformant le CO₂ industriel capté en protéines durables et précurseurs pharmaceutiques.",
    impact: { ecologie: 97, sante: 85, accessibilite: 84 },
    accent: '#4e94ff',
  },
  {
    code: 'SYN-2046-04',
    pair: ['ARC-2012-001', 'ARC-2044-005'],
    title: 'Architecture Vivante Génétiquement Résiliente',
    year: '2045',
    summary:
      "Bio-bétons bactériens et façades mycéliennes programmés par édition génomique douce pour absorber deux fois plus de CO₂, filtrer les particules fines urbaines et sceller chaque microfissure en 48 heures.",
    impact: { ecologie: 99, sante: 88, accessibilite: 86 },
    accent: '#f07b5c',
  },
  {
    code: 'SYN-2046-05',
    pair: ['ARC-2020-002', 'ARC-2026-003'],
    title: 'Bouclier Épidémique Souverain Hors Ligne',
    year: '2040',
    summary:
      "Modèles frugaux open-source déployés dans les hôpitaux publics pour concevoir en quelques jours des prototypes d'ARNm ciblés face aux infections émergentes, en garantissant la souveraineté des données.",
    impact: { ecologie: 84, sante: 97, accessibilite: 96 },
    accent: '#e6a245',
  },
  {
    code: 'SYN-2046-06',
    pair: ['ARC-2020-002', 'ARC-2035-004'],
    title: 'Chaîne Sanitaire Autonome Zéro Carbone',
    year: '2043',
    summary:
      "Micro-unités mobiles de synthèse et conservation de vaccins à ARNm alimentées par fusion compacte et batteries sodium-solide, supprimant la vulnérabilité de la chaîne du froid en zones isolées.",
    impact: { ecologie: 92, sante: 95, accessibilite: 94 },
    accent: '#4e94ff',
  },
  {
    code: 'SYN-2046-07',
    pair: ['ARC-2020-002', 'ARC-2044-005'],
    title: 'Matrices & Hôpitaux Bio-Régénératifs',
    year: '2044',
    summary:
      "Bio-matériaux vivants libérant localement des signaux ARNm temporaires pour accélérer la cicatrisation tissulaire tout en offrant des surfaces hospitalières naturellement auto-assainissantes.",
    impact: { ecologie: 89, sante: 98, accessibilite: 85 },
    accent: '#f07b5c',
  },
  {
    code: 'SYN-2046-08',
    pair: ['ARC-2026-003', 'ARC-2035-004'],
    title: 'Micro-Réseaux Intelligents Sobres',
    year: '2041',
    summary:
      "Pilotage local temps réel de la fusion compacte et du stockage solide par des agents d'IA frugale (< 15 Ko, 0 W cloud), équilibrant l'énergie de quartiers entiers avec zéro perte thermique.",
    impact: { ecologie: 98, sante: 80, accessibilite: 95 },
    accent: '#2cd997',
  },
  {
    code: 'SYN-2046-09',
    pair: ['ARC-2026-003', 'ARC-2044-005'],
    title: 'Urbanisme Bioclimatique Auto-Adaptatif',
    year: '2044',
    summary:
      "Capteurs sobres open-source noyés dans des façades auto-cicatrisantes pour réguler passivement la fraîcheur estivale, la ventilation et la capture carbone sans aucun serveur distant.",
    impact: { ecologie: 96, sante: 87, accessibilite: 92 },
    accent: '#2cd997',
  },
  {
    code: 'SYN-2046-10',
    pair: ['ARC-2035-004', 'ARC-2044-005'],
    title: 'Éco-Cités Autonomes Auto-Régénérantes',
    year: '2045',
    summary:
      "Quartiers entiers bâtis en bio-matériaux à bilan carbone négatif et alimentés par fusion compacte + stockage sodium-solide : des villes souveraines qui produisent leur énergie propre et se réparent d'elles-mêmes.",
    impact: { ecologie: 100, sante: 91, accessibilite: 93 },
    accent: '#7ce8b8',
  },
]

export const TOTAL_SYNTHESES = FORGE_SYNTHESES.length

const SYNTHESIS_BY_KEY = new Map()
const SYNTHESIS_BY_CODE = new Map()
for (const item of FORGE_SYNTHESES) {
  const key = makePairKey(item.pair[0], item.pair[1])
  if (key) SYNTHESIS_BY_KEY.set(key, item)
  SYNTHESIS_BY_CODE.set(item.code, item)
}

export function lookupSynthesis(idA, idB) {
  const key = makePairKey(idA, idB)
  return key ? SYNTHESIS_BY_KEY.get(key) || null : null
}

export function getSynthesisByCode(code) {
  return SYNTHESIS_BY_CODE.get(code) || null
}

export function loadDiscoveredSyntheses() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((code) => SYNTHESIS_BY_CODE.has(code))
  } catch {
    return []
  }
}

export function saveDiscoveredSynthesis(code) {
  const current = loadDiscoveredSyntheses()
  const isNew = SYNTHESIS_BY_CODE.has(code) && !current.includes(code)
  const next = isNew ? [...current, code] : current
  if (typeof window !== 'undefined' && isNew) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Dégradation gracieuse si localStorage indisponible
    }
  }
  return { isNew, discoveredCodes: next }
}
