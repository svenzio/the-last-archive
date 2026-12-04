export const PORTAL_QUIZ_PASS_PERCENT = 80

// QCM 1 : Musée du Futur (2028–2046) — Déverrouille la Porte Nord vers la Salle 2
export const QUIZ_2046_QUESTIONS = [
  {
    id: 'q2046-frugal-ai',
    exhibitId: 'ARC-2028-001',
    year: '2028',
    topic: 'IA Frugale & Sobriété Numérique',
    question:
      "Quelles techniques permettent à une IA frugale de 2028 de fonctionner localement hors ligne en divisant sa consommation électrique ?",
    options: [
      "La distillation et la quantification (4-bit / 2-bit) de modèles compacts",
      "L'obligation d'utiliser des datacenters cloud toujours plus massifs",
      "Le refroidissement cryogénique permanent de chaque ordinateur",
      'La suppression complète des données vérifiées au profit du hasard',
    ],
    correctIndex: 0,
    explanation:
      "La distillation et la quantification 4-bit réduisent la taille et l'énergie par requête tout en permettant une exécution locale et souveraine.",
  },
  {
    id: 'q2046-fusion',
    exhibitId: 'ARC-2035-002',
    year: '2035',
    topic: 'Fusion Compacte Civile',
    question:
      'Quelle avancée clé a permis de réduire drastiquement la taille des réacteurs à fusion civile de 2035 ?',
    options: [
      'Des turbines à charbon haute pression',
      'Des panneaux solaires immergés dans les fosses océaniques',
      'Des moteurs thermiques à combustion interne',
      'Des aimants supraconducteurs haute température (REBCO) à très fort champ magnétique',
    ],
    correctIndex: 3,
    explanation:
      'Les bobines supraconductrices REBCO (> 20 Tesla) confinent le plasma dans un volume compact, couplé au stockage sodium-solide.',
  },
  {
    id: 'q2046-carbon',
    exhibitId: 'ARC-2039-004',
    year: '2039',
    topic: 'Capture Carbone Atmosphérique',
    question:
      'Comment les stations de capture carbone de 2039 stockent-elles durablement le CO₂ retiré de l’atmosphère ?',
    options: [
      'En le comprimant dans des ballons flottant au-dessus des villes',
      'En le minéralisant sous forme de carbonates stables dans la roche',
      'En le rejetant simplement dans les couches supérieures des nuages',
      'En le brûlant dans des chaudières industrielles classiques',
    ],
    correctIndex: 1,
    explanation:
      'Des membranes électrochimiques basse énergie extraient le CO₂ ambiant puis le minéralisent durablement sous forme de carbonates géologiques stables.',
  },
  {
    id: 'q2046-quantum',
    exhibitId: 'ARC-2042-006',
    year: '2042',
    topic: 'Informatique Quantique Verte',
    question:
      "Pourquoi l'informatique quantique verte de 2042 consomme-t-elle beaucoup moins d'énergie que les premiers prototypes historiques ?",
    options: [
      'Parce qu’elle fonctionne exclusivement sur papier imprimé',
      'Parce qu’elle remplace tous les calculs par des tirages aléatoires',
      'Parce qu’elle utilise des puces photoniques capables de fonctionner sans cryogénie lourde',
      'Parce qu’elle coupe automatiquement le réseau électrique la nuit',
    ],
    correctIndex: 2,
    explanation:
      "Les processeurs quantiques photoniques sur silicium évitent les chambres cryogéniques énergivores pour simuler des molécules et matériaux propres.",
  },
  {
    id: 'q2046-biomaterials',
    exhibitId: 'ARC-2044-007',
    year: '2044',
    topic: 'Bio-Matériaux Auto-Réparants',
    question:
      "Comment les bio-matériaux auto-réparants de 2044 colmatent-ils spontanément les microfissures d'un bâtiment ?",
    options: [
      'En faisant fondre la façade par arc électrique haute tension',
      "En activant des spores bactériennes au contact de l'humidité pour minéraliser du calcaire",
      'En projetant un vernis pétrochimique issu du raffinage',
      'En aspirant le sable des chaussées voisines par ventilation',
    ],
    correctIndex: 1,
    explanation:
      "Au contact d'une infiltration d'eau, des spores bactériennes dormantes produisent du calcaire et réparent durablement la structure tout en stockant du carbone.",
  },
]

// QCM 2 : Musée Ancien (Époque 2006) — Valide la compréhension de 2006 pour revenir sereinement en 2026
export const QUIZ_2006_QUESTIONS = [
  {
    id: 'q2006-crt',
    exhibitId: 'RET-2001-001',
    year: '2001–2006',
    topic: 'Écran Cathodique CRT & PC Beige',
    question:
      "Quelle caractéristique distinguait les moniteurs d'ordinateur familiaux CRT très répandus au début des années 2000 ?",
    options: [
      'Un écran tactile ultra-fin pliable sans câble',
      'Un boîtier profond et lourd à tube cathodique bombé relié en VGA',
      'Une projection holographique flottant au-dessus du clavier',
      'Une batterie solaire intégrée offrant un mois d’autonomie',
    ],
    correctIndex: 1,
    explanation:
      "Les postes familiaux des années 2001–2006 associaient une tour beige à un lourd écran bombé à tube cathodique (CRT) relié par câble VGA.",
  },
  {
    id: 'q2006-flipphone',
    exhibitId: 'RET-2004-002',
    year: '2004',
    topic: 'Premiers Téléphones à Clapet & SMS',
    question:
      'Quel système de saisie équipait les téléphones à clapet de 2004 pour rédiger rapidement des SMS sur 12 touches physiques ?',
    options: [
      'La dictée neuronale directe sans clavier',
      'Un clavier mécanique complet de 105 touches détachable',
      'La saisie prédictive T9 associée aux SMS limités à 160 caractères',
      'Un stylet optique projeté sur le mur',
    ],
    correctIndex: 2,
    explanation:
      'Les mobiles à clapet de 2004 s’appuyaient sur un clavier numérique 12 touches avec dictionnaire prédictif T9 pour envoyer des SMS de 160 caractères.',
  },
  {
    id: 'q2006-mp3',
    exhibitId: 'RET-2005-003',
    year: '2005',
    topic: 'Baladeur MP3 & CD-ROM Gravés',
    question:
      'Comment emportait-on principalement ses playlists musicales personnelles hors de chez soi en 2005 ?',
    options: [
      'Sur un baladeur MP3 à mémoire flash ou des CD-R 700 Mo gravés sur ordinateur',
      'Uniquement en streaming 5G illimité haute définition',
      'Sur des puces quantiques implantées dans des lunettes connectées',
      'Exclusivement via des bandes magnétiques de studio de cinéma',
    ],
    correctIndex: 0,
    explanation:
      'En 2005, les baladeurs MP3 de poche synchronisés par câble USB et les CD-R de 700 Mo gravés à la maison dominaient la musique nomade.',
  },
  {
    id: 'q2006-web20',
    exhibitId: 'RET-2006-004',
    year: '2006',
    topic: 'Web 2.0, Forums & Premiers Blogs',
    question:
      "Qu'est-ce qui caractérisait particulièrement le Web 2.0 participatif autour de 2006 ?",
    options: [
      'Des pages statiques impossibles à modifier par le public',
      'Des vidéos générées exclusivement par intelligence artificielle',
      "L'absence totale de sites communautaires ou de discussions en ligne",
      'L’essor des forums thématiques, blogs personnels, flux RSS et encyclopédies collaboratives',
    ],
    correctIndex: 3,
    explanation:
      'Le Web 2.0 de 2006 a donné la parole aux internautes à travers les forums phpBB, les blogs personnels, les flux RSS et Wikipédia.',
  },
  {
    id: 'q2006-usb',
    exhibitId: 'RET-2006-006',
    year: '2006',
    topic: 'Clé USB 256 Mo & Disquettes de Secours',
    question:
      'Combien de disquettes 3,5 pouces (1,44 Mo) une simple clé USB de 256 Mo permettait-elle environ de remplacer en 2006 ?',
    options: [
      'À peine 2 disquettes',
      'Environ 175 disquettes réunies dans la poche',
      'Moins d’une demi-disquette',
      'Exactement 10 000 disquettes',
    ],
    correctIndex: 1,
    explanation:
      'Avec 256 Mo de mémoire flash réinscriptible, une seule clé USB contenait environ 175 disquettes 3,5 pouces de 1,44 Mo.',
  },
]

export const PORTAL_QUIZ_QUESTIONS = QUIZ_2046_QUESTIONS

export function getQuizConfig(stage = '2046') {
  if (stage === '2006') {
    return {
      stage: '2006',
      eyebrow: 'MUSÉE ANCIEN 2006 // CONTRÔLE DE MÉMOIRE',
      title: 'QCM 2 — Archives de 2006',
      subtitle:
        'Validez vos connaissances sur les technologies de 2001–2006 (80 % min.) pour refermer la boucle temporelle et rentrer en 2026.',
      passBanner: 'BOUCLE VALIDÉE — RETOUR EN 2026 AUTORISÉ',
      questions: QUIZ_2006_QUESTIONS,
    }
  }

  return {
    stage: '2046',
    eyebrow: 'PORTAIL NORD 2046 // CONTRÔLE DE COHÉRENCE',
    title: 'QCM 1 — Musée du Futur (2046)',
    subtitle:
      'Validez vos connaissances sur les innovations de 2028–2046 (80 % min.) pour déverrouiller le Portail Nord vers la Salle 2.',
    passBanner: 'ACCÈS ACCORDÉ — PORTE NORD DÉVERROUILLÉE',
    questions: QUIZ_2046_QUESTIONS,
  }
}
