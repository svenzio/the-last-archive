export const EXHIBITS = [
  {
    id: 'ARC-2012-001',
    title: 'CRISPR-Cas9',
    subtitle: 'Édition génomique de précision',
    year: '2012',
    category: 'BIOTECHNOLOGIE',
    sector: 'SECTEUR 01 — HALL CENTRAL',
    origin: 'UC Berkeley & Université d’Umeå',
    integrity: '99.4 %',
    classification: 'JALON 2006–2046 // PERCÉE BIOLOGIQUE',
    description:
      "Système de ciseaux moléculaires programmables capables de cibler et corriger une séquence d'ADN spécifique avec une précision inédite, transformant la recherche biomédicale et la génétique du XXIe siècle.",
    humanImpact:
      "Développement de thérapies géniques curatives contre la drépanocytose et certaines maladies héréditaires rares, ainsi que création de variétés agricoles sobres en eau et résilientes aux sécheresses climatiques entre 2012 et 2046.",
    inventorsAnecdote:
      "Emmanuelle Charpentier, Jennifer Doudna et leurs équipes (Prix Nobel de chimie 2020) ont adapté un mécanisme de défense naturel observé dès 2007 dans les bactéries utilisées pour fabriquer du yaourt.",
    milestones: [
      {
        year: '2007',
        label: 'Découverte du rôle immunitaire de CRISPR dans des bactéries lactiques.',
      },
      {
        year: '2012',
        label: 'Charpentier & Doudna publient la programmation de Cas9 par simple ARN guide.',
      },
      {
        year: '2023–2046',
        label: 'Premières thérapies géniques curatives et médecine régénérative ciblée.',
      },
    ],
    quizFact:
      "En 2012, Emmanuelle Charpentier et Jennifer Doudna ont montré comment programmer CRISPR-Cas9 avec un simple ARN guide pour couper l'ADN à un endroit précis.",
    technicalNotes: [
      'Mécanisme : endonucléase Cas9 dirigée par un ARN guide synthétique',
      'Avancée clé : édition ciblée plus rapide, précise et accessible',
      'Statut 2046 : base des thérapies régénératives personnalisées',
    ],
    accentColor: '#14c8ff',
    rimColor: '#66f2ff',
    position: [0, 0, 0],
    plaqueRotationY: 0,
    shape: 'octahedron',
    modelUrl: null,
  },
  {
    id: 'ARC-2020-002',
    title: 'Vaccins à ARNm',
    subtitle: 'Médecine programmable rapide',
    year: '2020',
    category: 'SANTÉ',
    sector: 'SECTEUR 02 — AILE NORD-OUEST',
    origin: 'Consortium biomédical international',
    integrity: '98.2 %',
    classification: 'JALON 2006–2046 // RÉPONSE SANITAIRE',
    description:
      "Première démonstration à l'échelle planétaire d'une médecine informationnelle : transmettre aux cellules des instructions temporaires d'ARN messager pour entraîner le système immunitaire sans injecter d'agent pathogène actif.",
    humanImpact:
      "Conception et déploiement de vaccins en moins d'un an lors d'une crise sanitaire mondiale, puis ouverture d'une filière d'immunothérapies personnalisées contre les cancers et les infections émergentes jusqu'en 2046.",
    inventorsAnecdote:
      "Katalin Karikó et Drew Weissman (Prix Nobel de médecine 2023) ont poursuivi leurs travaux pendant des décennies malgré des refus répétés de financements avant de résoudre l'inflammation causée par l'ARNm synthétique.",
    milestones: [
      {
        year: '2005',
        label: 'Karikó & Weissman stabilisent l’ARNm synthétique par modification des nucléosides.',
      },
      {
        year: '2020',
        label: 'Premiers vaccins à ARNm encapsulés en nanoparticules lipidiques déployés en masse.',
      },
      {
        year: '2030–2046',
        label: 'Plateforme universelle de prévention rapide et d’oncologie personnalisée.',
      },
    ],
    quizFact:
      "La modification chimique des nucléosides découverte par Katalin Karikó et Drew Weissman a permis aux vaccins à ARNm d'être tolérés et efficaces chez l'humain.",
    technicalNotes: [
      'Vecteur : nanoparticules lipidiques biodégradables protégeant l’ARNm',
      'Délai de conception : séquençage vers prototype réduit à quelques semaines',
      'Statut 2046 : plateforme standard de prévention et d’oncologie ciblée',
    ],
    accentColor: '#e6a245',
    rimColor: '#ffd48a',
    position: [-5.5, 0, -5.5],
    plaqueRotationY: Math.PI / 4,
    shape: 'torusKnot',
    modelUrl: null,
  },
  {
    id: 'ARC-2026-003',
    title: 'IA Frugale & Open-Source',
    subtitle: 'Intelligence souveraine basse consommation',
    year: '2026',
    category: 'NUMÉRIQUE',
    sector: 'SECTEUR 03 — AILE NORD-EST',
    origin: 'Collectifs de recherche ouverte & laboratoires citoyens',
    integrity: '97.6 %',
    classification: 'JALON 2006–2046 // SOBRIÉTÉ NUMÉRIQUE',
    description:
      "Bascule de l'intelligence artificielle vers des modèles compacts, auditables et ouverts exécutables directement en local, rompant avec la course énergivore aux datacenters géants propriétaires.",
    humanImpact:
      "Accès équitable à des outils éducatifs, médicaux et scientifiques hors ligne dans les territoires peu connectés, division par cent de la consommation électrique par requête et souveraineté native des données personnelles.",
    inventorsAnecdote:
      "Portée par des communautés universitaires et open-source mondiales qui ont prouvé par la distillation, l'élagage et la quantification 4-bit que la qualité des données prime sur le gigantisme matériel.",
    milestones: [
      {
        year: '2023',
        label: 'Essor mondial des poids ouverts, de la distillation et de la quantification 4-bit.',
      },
      {
        year: '2026',
        label: 'Standardisation d’assistants locaux auditables (< 15 Ko à quelques Go, 0 W cloud).',
      },
      {
        year: '2038–2046',
        label: 'Communs numériques souverains intégrés aux écoles, hôpitaux et archives publiques.',
      },
    ],
    quizFact:
      "Grâce à la distillation et à la quantification, une IA frugale open-source tourne localement sur matériel modeste en réduisant drastiquement son empreinte énergétique.",
    technicalNotes: [
      'Architecture : petits modèles spécialisés quantifiés (4-bit / 2-bit)',
      'Souveraineté : poids ouverts, inférence locale sans cloud obligatoire',
      'Statut 2046 : bien commun numérique intégré aux infrastructures publiques',
    ],
    accentColor: '#2cd997',
    rimColor: '#8affd1',
    position: [5.5, 0, -5.5],
    plaqueRotationY: -Math.PI / 4,
    shape: 'icosahedron',
    modelUrl: null,
  },
  {
    id: 'ARC-2035-004',
    title: 'Fusion Compacte & Stockage Solide',
    subtitle: 'Énergie propre décentralisée',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    sector: 'SECTEUR 04 — AILE SUD-OUEST',
    origin: 'Réseau coopératif européen & Pacifique de fusion civile',
    integrity: '96.1 %',
    classification: 'JALON 2006–2046 // TRANSITION ÉNERGÉTIQUE',
    description:
      "Couplage de réacteurs de fusion magnétique compacts à aimants supraconducteurs haute température (REBCO) avec des batteries à électrolyte solide sans métaux critiques, stabilisant les réseaux renouvelables locaux.",
    humanImpact:
      "Sortie accélérée des énergies fossiles pour l'industrie lourde et le chauffage urbain, tout en offrant aux régions isolées une autonomie électrique pilotable, sûre et quasiment sans déchets à vie longue.",
    inventorsAnecdote:
      "Née de la synergie entre des décennies de physique des plasmas publique (tokamaks internationaux) et une percée open-hardware sur les rubans supraconducteurs REBCO et les électrolytes sodium-solide.",
    milestones: [
      {
        year: '2021',
        label: 'Validation de champs magnétiques > 20 Tesla sur bobines supraconductrices REBCO.',
      },
      {
        year: '2035',
        label: 'Premiers réacteurs civils compacts à bilan positif couplés au stockage sodium-solide.',
      },
      {
        year: '2046',
        label: 'Colonne vertébrale décarbonée des micro-réseaux urbains et industriels.',
      },
    ],
    quizFact:
      "Les aimants supraconducteurs à haute température (REBCO) ont permis de concevoir des réacteurs à fusion magnétique nettement plus compacts que les tokamaks historiques.",
    technicalNotes: [
      'Confinement : bobines supraconductrices haute densité de champ magnétique',
      'Stockage : batteries solides sodium-céramique à haute cyclabilité',
      'Statut 2046 : colonne vertébrale des micro-réseaux décarbonés',
    ],
    accentColor: '#4e94ff',
    rimColor: '#9ec5ff',
    position: [-5.5, 0, 5.5],
    plaqueRotationY: (3 * Math.PI) / 4,
    shape: 'orbitalRings',
    modelUrl: null,
  },
  {
    id: 'ARC-2044-005',
    title: 'Bio-Matériaux Auto-Cicatrisants',
    subtitle: 'Villes régénératives à bilan carbone négatif',
    year: '2044',
    category: 'ARCHITECTURE',
    sector: 'SECTEUR 05 — AILE SUD-EST',
    origin: 'Ateliers d’architecture bioclimatique & biologie urbaine',
    integrity: '99.0 %',
    classification: 'JALON 2006–2046 // URBANISME VIVANT',
    description:
      "Matériaux de construction vivants mêlant minéralisation bactérienne, composites mycéliens et géopolymères capables de réparer leurs microfissures tout en séquestrant durablement le CO₂ atmosphérique.",
    humanImpact:
      "Transformation du secteur du bâtiment — jadis l'un des plus émetteurs — en véritable puits de carbone urbain, tout en doublant la durée de vie des ponts, logements et façades climatiques.",
    inventorsAnecdote:
      "Directement inspirés des premiers bio-bétons bactériens développés par Henk Jonkers (TU Delft) dans les années 2000–2010, démocratisés par des coopératives d'architectes et de biologistes urbains.",
    milestones: [
      {
        year: '2009',
        label: 'Henk Jonkers (TU Delft) met au point le premier bio-béton à spores calcifiantes.',
      },
      {
        year: '2034',
        label: 'Normalisation des composites mycéliens et géopolymères bas-carbone en construction.',
      },
      {
        year: '2044–2046',
        label: 'Généralisation d’ouvrages urbains auto-réparants à bilan carbone négatif.',
      },
    ],
    quizFact:
      "Inspirés du bio-béton bactérien, les bio-matériaux auto-cicatrisants activent des micro-organismes dormants au contact de l'humidité pour produire du calcaire et sceller les fissures.",
    technicalNotes: [
      'Réparation : spores minéralisatrices activées par infiltration d’eau',
      'Bilan carbone : capture nette de CO₂ durant la prise et le cycle de vie',
      'Statut 2046 : norme constructive des éco-métropoles résilientes',
    ],
    accentColor: '#f07b5c',
    rimColor: '#ffb59e',
    position: [5.5, 0, 5.5],
    plaqueRotationY: (-3 * Math.PI) / 4,
    shape: 'wireframeSphere',
    modelUrl: null,
  },
]
