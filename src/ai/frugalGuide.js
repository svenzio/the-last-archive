import { EXHIBITS } from '../data/exhibitData'
import { RETRO_EXHIBITS } from '../data/retroExhibitsData'

// Guide IA Frugal 100 % Offline — BM25 + Expansion Sémantique FR / EN / AR
// 0 requête réseau, 0 modèle externe, ~14 Ko

export const ENGINE_FOOTPRINT_LABEL = '~14 Ko · BM25/RAG Pur JS'

const STOPWORDS = new Set([
  // Français
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'ce', 'cet', 'cette',
  'ces', 'est', 'sont', 'et', 'ou', 'en', 'dans', 'sur', 'pour', 'par', 'avec', 'sans', 'qui',
  'que', 'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'pourquoi', 'quand', 'ou',
  'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'mon', 'ton', 'son', 'ma', 'ta',
  'sa', 'mes', 'tes', 'ses', 'plus', 'tres', 'tout', 'tous', 'pas', 'ne', 'se', 'a', 'y',
  // English
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'for', 'by', 'with', 'from',
  'is', 'are', 'was', 'were', 'be', 'been', 'what', 'who', 'when', 'where', 'why', 'how',
  'about', 'tell', 'me', 'can', 'you', 'this', 'that', 'these', 'those', 'do', 'does', 'it',
  // Arabe (normalisé)
  'في', 'من', 'على', 'الى', 'عن', 'مع', 'هو', 'هي', 'هم', 'هذا', 'هذه', 'ما', 'ماذا',
  'كيف', 'متى', 'اين', 'لماذا', 'هل', 'و', 'او', 'التي', 'الذي', 'ان', 'كان', 'عن', 'كل',
])

// Groupes de synonymes trilingues (FR / EN / AR) pour recherche sémantique sans LLM
const SYNONYM_GROUPS = [
  ['crispr', 'cas9', 'adn', 'dna', 'gene', 'genetique', 'genomique', 'genome', 'ciseaux', 'charpentier', 'doudna', 'biotech', 'biotechnologie', 'كريسبر', 'جين', 'جينات', 'وراثي', 'حمض'],
  ['arnm', 'arn', 'mrna', 'vaccin', 'vaccins', 'vaccine', 'vaccines', 'sante', 'health', 'medecine', 'medicine', 'kariko', 'weissman', 'covid', 'immunitaire', 'لقاح', 'لقاحات', 'صحه', 'طب', 'مناعه'],
  ['ia', 'ai', 'frugale', 'frugal', 'opensource', 'open', 'source', 'numerique', 'digital', 'local', 'offline', 'sobriete', 'quantification', 'distillation', 'modele', 'model', 'ذكاء', 'اصطناعي', 'مفتوح', 'رقمي', 'محلي'],
  ['fusion', 'energie', 'energy', 'climat', 'climate', 'tokamak', 'supraconducteur', 'rebco', 'batterie', 'battery', 'solide', 'solid', 'stockage', 'storage', 'electricite', 'اندماج', 'طاقه', 'مناخ', 'بطاريه', 'كهرباء'],
  ['biomateriaux', 'biomateriau', 'materiaux', 'materials', 'beton', 'concrete', 'mycelium', 'cicatrisant', 'cicatrisants', 'healing', 'architecture', 'ville', 'villes', 'city', 'cities', 'carbone', 'co2', 'jonkers', 'مواد', 'حيويه', 'عماره', 'مدن', 'كربون', 'خرسانه'],
  ['musee', 'museum', 'archive', '2046', '2006', 'memoire', 'memory', 'stabilite', 'anomalie', 'sanctuaire', 'portail', 'portal', 'monolithe', 'monolith', 'متحف', 'ارشيف', 'ذاكره', 'بوابه', 'معبد'],
  ['commande', 'commandes', 'controle', 'controles', 'controls', 'touche', 'touches', 'clavier', 'keyboard', 'zqsd', 'wasd', 'souris', 'mouse', 'son', 'audio', 'index', 'iot', 'capteur', 'sensor', 'تحكم', 'مفاتيح', 'صوت', 'مستشعر'],
  ['equipe', 'team', 'credits', 'auteur', 'auteurs', 'ripo', 'tiago', 'nuit', 'info', 'فريق', 'مطورون'],
]

const SYNONYM_LOOKUP = new Map()
for (const group of SYNONYM_GROUPS) {
  const canonical = group[0]
  for (const word of group) {
    SYNONYM_LOOKUP.set(word, canonical)
  }
}

export function normalizeText(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}

export function tokenize(raw) {
  const normalized = normalizeText(raw)
  const matches = normalized.match(/[\p{L}\p{N}]+/gu) || []
  const tokens = []
  for (const token of matches) {
    if (token.length < 2 && !/^\d$/.test(token)) continue
    if (STOPWORDS.has(token)) continue
    tokens.push(token)
    const canonical = SYNONYM_LOOKUP.get(token)
    if (canonical && canonical !== token) {
      tokens.push(canonical)
    }
  }
  return tokens
}

// Base de connaissances locale trilingue indexée sur les 8 œuvres 2046 + 6 pièces rétro 2006 + système du musée
const KNOWLEDGE_DOCS = [
  ...EXHIBITS.map((ex) => ({
    id: ex.id,
    year: ex.year,
    keywords: `${ex.title} ${ex.subtitle} ${ex.category} ${ex.year} ${ex.quizFact} futur 2046`,
    answers: {
      fr: `${ex.title} (${ex.year}, ${ex.category}) — ${ex.description} Impact : ${ex.humanImpact} Anecdote : ${ex.inventorsAnecdote}`,
      en: `${ex.title} (${ex.year}, ${ex.category}) — ${ex.subtitle}. ${ex.quizFact}`,
      ar: `${ex.title} (${ex.year}) — ${ex.subtitle}. ${ex.quizFact}`,
    },
  })),
  ...RETRO_EXHIBITS.map((ex) => ({
    id: ex.id,
    year: ex.year,
    keywords: `${ex.title} ${ex.subtitle} ${ex.category} ${ex.year} ${ex.quizFact} retro 2006 ancien crt mp3 usb disquette linux clapet`,
    answers: {
      fr: `${ex.title} (${ex.year}, Musée Ancien 2006) — ${ex.description} Impact : ${ex.humanImpact} Anecdote : ${ex.inventorsAnecdote}`,
      en: `${ex.title} (${ex.year}, 2006 Retro Museum) — ${ex.subtitle}. ${ex.quizFact}`,
      ar: `${ex.title} (${ex.year}، متحف 2006) — ${ex.subtitle}. ${ex.quizFact}`,
    },
  })),
  {
    id: 'ARCH-SYS-000',
    year: '2046',
    keywords: 'musee museum archive 2046 2006 memoire memory stabilite anomalie sanctuaire portail portal monolithe mission histoire objectif متحف ارشيف ذاكره بوابه',
    answers: {
      fr: 'THE LAST ARCHIVE (2006–2046) — De retour de 2046, votre stabilité mémorielle démarre à 20 %. Chaque innovation restaurée (+16 %) stabilise les hologrammes et illumine son conduit au sol vers le Portail Nord. À 5/5 (100 %), le Sanctuaire de Synthèse s’ouvre pour accéder au Monolithe final.',
      en: 'THE LAST ARCHIVE (2006–2046) — Returning from 2046, your memory stability starts at 20%. Each restored milestone (+16%) calms holographic glitches and powers its floor conduit toward the North Portal. At 5/5 (100%), the Synthesis Sanctuary unlocks.',
      ar: 'الأرشيف الأخير (2006–2046) — بعد العودة من عام 2046 يبدأ استقرار ذاكرتك عند 20%. كل ابتكار تستعيده (+16%) يهدّئ التشويش ويضيء المسار الأرضي نحو البوابة الشمالية. عند استعادة 5/5 (100%) تُفتح البوابة نحو المعبد النهائي.',
    },
  },
  {
    id: 'ARCH-CTRL-001',
    year: '2026',
    keywords: 'commandes controls touches clavier keyboard zqsd wasd fleches souris mouse clic e tab m i t son audio index iot capteur chrono pulse تحكم مفاتيح صوت مستشعر',
    answers: {
      fr: 'Commandes de visite : ZQSD / Flèches pour marcher · Souris (clic sur la scène) pour le regard libre · Clic ou E sur une œuvre pour la restaurer · Tab pour l’Index jury · I pour ce Guide IA · T pour le Jumeau IoT Chrono-Pulse 2046 · M pour couper/activer le son · Échap pour libérer le curseur.',
      en: 'Visitor controls: WASD / ZQSD / Arrows to move · Click canvas for Mouse Look · Click or E on any exhibit to inspect · Tab for Jury Index · I for this Frugal AI Guide · T for Chrono-Pulse 2046 IoT Twin · M to mute/unmute audio · Esc to release cursor.',
      ar: 'أوامر الزيارة: ZQSD أو الأسهم للحركة · الفأرة للنظر الحر · النقر أو E لقراءة الأرشيف · Tab للفهرس السريع · I لهذا الدليل الذكي · T لمستشعر Chrono-Pulse 2046 · M لكتم الصوت · Esc لتحرير المؤشر.',
    },
  },
  {
    id: 'ARCH-TEAM-026',
    year: '2026',
    keywords: 'equipe team rip tiago credits seddik cousin gosselin maillard nuit info stack opensource budget 0 فريق مطورون',
    answers: {
      fr: 'Équipe Nuit de l’Info 2026 — RIP Tiago (SEDDIK Mohamed-Anis, COUSIN Florimond, GOSSELIN Baptiste, MAILLARD Lucas). Application 100 % open source à budget 0 € (Vite, React, Three.js, R3F, Rapier, Web Audio API, BM25 local).',
      en: 'Nuit de l’Info 2026 Team — RIP Tiago (SEDDIK Mohamed-Anis, COUSIN Florimond, GOSSELIN Baptiste, MAILLARD Lucas). Built with a strict €0 open-source stack (Vite, React, Three.js, R3F, Rapier, Web Audio API, local BM25).',
      ar: 'فريق ليلة المعلومات 2026 — RIP Tiago (محمد أنيس صديق، فلوريمون كوزان، باتيست غوسلان، لوكاس مايار). مشروع مفتوح المصدر بالكامل بميزانية 0 يورو.',
    },
  },
]

// Pré-calcul de l'index inversé BM25 au chargement du module (< 1 ms)
const INDEXED_DOCS = KNOWLEDGE_DOCS.map((doc) => {
  const combined = `${doc.id} ${doc.year} ${doc.keywords} ${doc.answers.fr} ${doc.answers.en} ${doc.answers.ar}`
  const tokens = tokenize(combined)
  const tf = new Map()
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1)
  }
  return { ...doc, tokens, tf, length: tokens.length }
})

const AVG_DOC_LEN =
  INDEXED_DOCS.reduce((sum, doc) => sum + doc.length, 0) / Math.max(1, INDEXED_DOCS.length)

const DOC_FREQ = new Map()
for (const doc of INDEXED_DOCS) {
  for (const term of doc.tf.keys()) {
    DOC_FREQ.set(term, (DOC_FREQ.get(term) || 0) + 1)
  }
}

const OUT_OF_SCOPE_RESPONSES = {
  fr: {
    sourceId: 'HORS-CORPUS',
    text: "Cette question dépasse mon corpus local (2006–2046). Par sobriété et honnêteté, je n'invente aucune réponse hors archive. Vous pouvez m'interroger sur les 5 innovations (CRISPR-Cas9, ARNm, IA frugale, Fusion compacte, Bio-matériaux), la mission 2046→2026 ou les commandes de visite.",
  },
  en: {
    sourceId: 'OUT-OF-SCOPE',
    text: 'This question falls outside my local 2006–2046 archive corpus. To stay frugal and accurate, I do not guess outside verified records. Ask me about the 5 milestones (CRISPR-Cas9, mRNA, Frugal AI, Compact Fusion, Bio-Materials), the 2046→2026 mission, or navigation controls.',
  },
  ar: {
    sourceId: 'خارج النطاق',
    text: 'هذا السؤال خارج قاعدة المعرفة المحلية للمتحف (2006–2046). حرصاً على الدقة والاقتصاد لا أخترع إجابات خارج الأرشيف. يمكنك سؤالي عن الابتكارات الخمسة (كريسبر، ARNm، الذكاء الاصطناعي المقتصد، الاندماج، المواد الحيوية) أو أوامر الزيارة.',
  },
}

export const QUICK_SUGGESTIONS = {
  fr: [
    'Comment fonctionne CRISPR-Cas9 ?',
    'Pourquoi l’IA frugale en 2026 ?',
    'Comment ouvrir le Portail Nord ?',
    'Quelles sont les commandes ?',
  ],
  en: [
    'What is CRISPR-Cas9?',
    'Explain 2035 compact fusion',
    'How do I unlock the North Portal?',
    'Show visitor controls',
  ],
  ar: [
    'ما هو ابتكار كريسبر 2012؟',
    'كيف يعمل الذكاء الاصطناعي المقتصد؟',
    'كيف أفتح البوابة الشمالية؟',
    'ما هي أوامر التحكم؟',
  ],
}

export function queryFrugalGuide(question, lang = 'fr') {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const safeLang = lang === 'en' || lang === 'ar' ? lang : 'fr'
  const queryTokens = tokenize(question)
  const normalizedQuery = normalizeText(question)

  if (queryTokens.length === 0) {
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
    const fallback = OUT_OF_SCOPE_RESPONSES[safeLang]
    return {
      text: fallback.text,
      sourceId: fallback.sourceId,
      score: 0,
      isOutOfScope: true,
      latencyMs: Math.max(0.05, elapsed),
    }
  }

  const N = INDEXED_DOCS.length
  const k1 = 1.4
  const b = 0.75

  let bestDoc = null
  let bestScore = 0

  for (const doc of INDEXED_DOCS) {
    let score = 0
    for (const term of queryTokens) {
      const freq = doc.tf.get(term) || 0
      if (freq === 0) continue
      const df = DOC_FREQ.get(term) || 1
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
      const denom = freq + k1 * (1 - b + b * (doc.length / AVG_DOC_LEN))
      score += idf * ((freq * (k1 + 1)) / denom)
    }

    // Bonus exact sur identifiant d'archive ou année précise
    if (normalizedQuery.includes(normalizeText(doc.id))) {
      score += 4.5
    } else if (doc.year && normalizedQuery.includes(doc.year)) {
      score += 2.2
    }

    if (score > bestScore) {
      bestScore = score
      bestDoc = doc
    }
  }

  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0

  if (!bestDoc || bestScore < 1.15) {
    const fallback = OUT_OF_SCOPE_RESPONSES[safeLang]
    return {
      text: fallback.text,
      sourceId: fallback.sourceId,
      score: Number(bestScore.toFixed(2)),
      isOutOfScope: true,
      latencyMs: Math.max(0.05, elapsed),
    }
  }

  return {
    text: bestDoc.answers[safeLang] || bestDoc.answers.fr,
    sourceId: bestDoc.id,
    score: Number(bestScore.toFixed(2)),
    isOutOfScope: false,
    latencyMs: Math.max(0.05, elapsed),
  }
}
