// Moteur combinatoire « FORGE D'AVENIR 2046 » — 100 % Offline, 0 € strict
// Synthèses curatées + combinateur déterministe pour les 8 innovations du Musée du Futur (2028–2046)
import { EXHIBITS } from '../data/exhibitData'

const STORAGE_KEY = 'the-last-archive-forge-v2'

export function makePairKey(idA, idB) {
  if (!idA || !idB || idA === idB) return null
  return idA < idB ? `${idA}+${idB}` : `${idB}+${idA}`
}

export const FORGE_SYNTHESES = [
  {
    code: 'SYN-2046-01',
    pair: ['ARC-2028-001', 'ARC-2035-002'],
    title: 'Micro-Réseaux de Fusion Sobres',
    year: '2040',
    summary:
      "Pilotage local temps réel de la fusion compacte par des agents d'IA frugale quantifiés 4-bit : chaque quartier équilibre sa production électrique sans datacenter distant.",
    impact: { ecologie: 98, sante: 84, accessibilite: 96 },
    accent: '#2cd997',
  },
  {
    code: 'SYN-2046-02',
    pair: ['ARC-2028-001', 'ARC-2041-005'],
    title: 'Médecine Préventive de Poche',
    year: '2042',
    summary:
      "Station de diagnostic cellulaire 100 % locale propulsée par une IA frugale hors ligne permettant aux dispensaires de calibrer des thérapies ciblées en toute souveraineté.",
    impact: { ecologie: 88, sante: 99, accessibilite: 98 },
    accent: '#14c8ff',
  },
  {
    code: 'SYN-2046-03',
    pair: ['ARC-2035-002', 'ARC-2039-004'],
    title: 'Stations de Minéralisation Carbone Continue',
    year: '2043',
    summary:
      "Couplage de la fusion compacte civile avec des membranes électrochimiques de capture du CO₂ pour accélérer la séquestration géologique sans puiser sur les réseaux domestiques.",
    impact: { ecologie: 100, sante: 86, accessibilite: 85 },
    accent: '#34d399',
  },
  {
    code: 'SYN-2046-04',
    pair: ['ARC-2035-002', 'ARC-2044-007'],
    title: 'Éco-Cités Autonomes Auto-Régénérantes',
    year: '2045',
    summary:
      "Quartiers bâtis en bio-matériaux calcifiants à bilan carbone négatif et alimentés par fusion compacte + stockage sodium-solide : des villes résilientes qui se réparent elles-mêmes.",
    impact: { ecologie: 99, sante: 91, accessibilite: 93 },
    accent: '#7ce8b8',
  },
  {
    code: 'SYN-2046-05',
    pair: ['ARC-2038-003', 'ARC-2044-007'],
    title: 'Façades Solaires Vivantes Bioclimatiques',
    year: '2044',
    summary:
      "Enveloppes urbaines combinant vitrages solaires transparents et bio-bétons mycéliens auto-réparants qui rafraîchissent les rues de 6 °C tout en captant le CO₂.",
    impact: { ecologie: 99, sante: 92, accessibilite: 90 },
    accent: '#e6a245',
  },
  {
    code: 'SYN-2046-06',
    pair: ['ARC-2041-005', 'ARC-2042-006'],
    title: 'Simulation Moléculaire Thérapeutique Instantanée',
    year: '2044',
    summary:
      "Des processeurs quantiques photoniques sans cryogénie modélisent en quelques heures des protéines et vecteurs cellulaires sur mesure pour les hôpitaux publics.",
    impact: { ecologie: 90, sante: 100, accessibilite: 91 },
    accent: '#38bdf8',
  },
  {
    code: 'SYN-2046-07',
    pair: ['ARC-2039-004', 'ARC-2042-006'],
    title: 'Catalyseurs Climatiques de Nouvelle Génération',
    year: '2043',
    summary:
      "Découverte par calcul quantique vert de nouvelles membranes électrochimiques divisant encore par deux l'énergie requise pour minéraliser le CO₂ atmosphérique.",
    impact: { ecologie: 98, sante: 85, accessibilite: 89 },
    accent: '#34d399',
  },
  {
    code: 'SYN-2046-08',
    pair: ['ARC-2038-003', 'ARC-2046-008'],
    title: 'Continuité Solaire Terre–Orbite 24h/24',
    year: '2046',
    summary:
      "Synchronisation des façades photovoltaïques urbaines le jour avec les relais solaires orbitaux la nuit pour garantir 100 % d'électricité propre en continu.",
    impact: { ecologie: 97, sante: 88, accessibilite: 94 },
    accent: '#f5c26b',
  },
  {
    code: 'SYN-2046-09',
    pair: ['ARC-2028-001', 'ARC-2044-007'],
    title: 'Urbanisme Bioclimatique Auto-Adaptatif',
    year: '2045',
    summary:
      "Capteurs locaux sobres open-source intégrés dans des ouvrages auto-réparants pour réguler passivement la fraîcheur, la ventilation et la maintenance des bâtiments.",
    impact: { ecologie: 96, sante: 89, accessibilite: 95 },
    accent: '#2cd997',
  },
  {
    code: 'SYN-2046-10',
    pair: ['ARC-2035-002', 'ARC-2046-008'],
    title: 'Ceinture Énergétique Propre Intercontinentale',
    year: '2046',
    summary:
      "Mutualisation solidaire entre micro-centrales à fusion compacte et faisceaux solaires géostationnaires pour secourir instantanément toute région isolée ou sinistrée.",
    impact: { ecologie: 98, sante: 90, accessibilite: 97 },
    accent: '#4e94ff',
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

const EXHIBIT_BY_ID = new Map(EXHIBITS.map((ex) => [ex.id, ex]))

export function lookupSynthesis(idA, idB) {
  const key = makePairKey(idA, idB)
  if (!key) return null
  const curated = SYNTHESIS_BY_KEY.get(key)
  if (curated) return curated

  // Combinaison déterministe pour toute autre paire parmi les 8 innovations 2046
  const a = EXHIBIT_BY_ID.get(idA)
  const b = EXHIBIT_BY_ID.get(idB)
  if (!a || !b) return null
  const idxA = EXHIBITS.indexOf(a) + 1
  const idxB = EXHIBITS.indexOf(b) + 1
  const low = Math.min(idxA, idxB)
  const high = Math.max(idxA, idxB)
  const code = `SYN-2046-${low}${high}`
  const dynamic = {
    code,
    pair: [a.id, b.id],
    title: `Synergie ${a.category} × ${b.category}`,
    year: String(Math.min(2046, Math.max(Number(a.year) || 2040, Number(b.year) || 2040) + 1)),
    summary: `Convergence opérationnelle entre ${a.title} (${a.year}) et ${b.title} (${b.year}) : associe sobriété, résilience écologique et accès public ouvert pour renforcer les infrastructures de 2046.`,
    impact: {
      ecologie: 86 + ((low * 3 + high * 5) % 14),
      sante: 82 + ((low * 7 + high * 2) % 16),
      accessibilite: 85 + ((low * 4 + high * 3) % 14),
    },
    accent: a.accentColor || '#2cd997',
  }
  SYNTHESIS_BY_KEY.set(key, dynamic)
  SYNTHESIS_BY_CODE.set(code, dynamic)
  return dynamic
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
    return parsed.filter((code) => typeof code === 'string' && code.startsWith('SYN-2046-'))
  } catch {
    return []
  }
}

export function saveDiscoveredSynthesis(code) {
  const current = loadDiscoveredSyntheses()
  const isNew = Boolean(code) && !current.includes(code)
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
