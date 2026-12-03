export const PORTAL_QUIZ_PASS_PERCENT = 80

export const PORTAL_QUIZ_QUESTIONS = [
  {
    id: 'q-crispr-2012',
    exhibitId: 'ARC-2012-001',
    year: '2012',
    topic: 'CRISPR-Cas9',
    question:
      "Quel composant permet de programmer les ciseaux moléculaires Cas9 pour cibler et couper l'ADN à un endroit précis ?",
    options: [
      'Un faisceau laser ultraviolet haute fréquence',
      'Un ARN guide synthétique complémentaire de la séquence visée',
      'Une électrode nanométrique en graphène',
      'Un champ magnétique pulsé à très basse température',
    ],
    correctIndex: 1,
    explanation:
      "En 2012, Emmanuelle Charpentier et Jennifer Doudna ont démontré qu'un simple ARN guide suffit à diriger l'endonucléase Cas9 sur la séquence d'ADN souhaitée.",
  },
  {
    id: 'q-mrna-2020',
    exhibitId: 'ARC-2020-002',
    year: '2020',
    topic: 'Vaccins à ARNm',
    question:
      "Quelle percée majeure de Katalin Karikó et Drew Weissman a rendu les vaccins à ARNm tolérés et efficaces chez l'humain ?",
    options: [
      "Le remplacement complet de l'ARN par des fragments de silicium",
      "L'injection directe de virus vivants cultivés en laboratoire",
      "La modification chimique des nucléosides pour éviter une réaction inflammatoire excessive",
      'La congélation des cellules immunitaires avant la vaccination',
    ],
    correctIndex: 2,
    explanation:
      "La modification chimique des nucléosides (2005) couplée aux nanoparticules lipidiques a permis à l'ARNm synthétique d'être toléré sans déclencher d'inflammation destructrice.",
  },
  {
    id: 'q-frugal-ai-2026',
    exhibitId: 'ARC-2026-003',
    year: '2026',
    topic: 'IA Frugale & Open-Source',
    question:
      "Quelles méthodes permettent à une IA frugale open-source de fonctionner en local en divisant drastiquement sa consommation d'énergie ?",
    options: [
      "La distillation, l'élagage et la quantification (4-bit / 2-bit)",
      'La multiplication obligatoire du nombre de datacenters cloud',
      'La suppression des données vérifiées au profit du hasard pur',
      'Le refroidissement cryogénique permanent de chaque smartphone',
    ],
    correctIndex: 0,
    explanation:
      "La distillation, l'élagage et la quantification 4-bit réduisent la taille et l'énergie par requête tout en permettant une exécution locale, souveraine et hors ligne.",
  },
  {
    id: 'q-fusion-2035',
    exhibitId: 'ARC-2035-004',
    year: '2035',
    topic: 'Fusion Compacte & Stockage Solide',
    question:
      'Quelle technologie clé a permis de réduire radicalement la taille des réacteurs de fusion magnétique par rapport aux tokamaks historiques ?',
    options: [
      'Des turbines à charbon haute pression',
      'Des panneaux solaires placés au fond des océans',
      'Des moteurs thermiques à combustion interne',
      'Des aimants supraconducteurs haute température (REBCO) à très fort champ magnétique',
    ],
    correctIndex: 3,
    explanation:
      'Les bobines supraconductrices REBCO (> 20 Tesla) confinent le plasma dans un volume bien plus compact, couplé à un stockage sur batteries solides sans métaux critiques.',
  },
  {
    id: 'q-biomaterials-2044',
    exhibitId: 'ARC-2044-005',
    year: '2044',
    topic: 'Bio-Matériaux Auto-Cicatrisants',
    question:
      "Comment les bio-matériaux auto-cicatrisants réparent-ils spontanément les microfissures d'un ouvrage urbain ?",
    options: [
      'En faisant fondre la façade sous un arc électrique automatique',
      "En activant des spores bactériennes au contact de l'humidité pour minéraliser du calcaire",
      'En aspirant le sable des rues voisines grâce à des ventilateurs',
      'En pulvérisant un vernis pétrochimique issu du raffinage',
    ],
    correctIndex: 1,
    explanation:
      "Inspirés du bio-béton de Henk Jonkers, des micro-organismes dormants s'activent à l'infiltration d'eau pour produire du calcaire et colmater durablement les fissures.",
  },
]
