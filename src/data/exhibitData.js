// Musée 1 — Salle du Futur (2028–2046) : 8 innovations prospectives sur 2 rangées équilibrées
export const EXHIBITS = [
  {
    id: 'ARC-2028-001',
    era: '2046',
    title: 'IA Frugale & Sobriété Numérique',
    subtitle: 'Modèles locaux ouverts basse consommation',
    year: '2028',
    category: 'NUMÉRIQUE',
    sector: 'AILE OUEST — TRAVÉE 01',
    origin: 'Collectifs universitaires européens & laboratoires ouverts',
    integrity: '99.4 %',
    classification: 'MUSÉE DU FUTUR 2046 // SOBRIÉTÉ',
    description:
      "Bascule mondiale vers des modèles d'intelligence artificielle compacts, auditables et quantifiés capables de tourner hors ligne sur matériel modeste, rompant avec la dérive énergivore des datacenters géants.",
    humanImpact:
      "Division par cent de l'empreinte électrique par requête, souveraineté native des données personnelles et déploiement d'assistants pédagogiques et médicaux dans les zones non connectées.",
    inventorsAnecdote:
      "Portée dès 2026–2028 par des réseaux de chercheurs open-source qui ont démontré par la distillation et la quantification 4-bit que la qualité des corpus surpasse le gigantisme matériel.",
    milestones: [
      { year: '2026', label: 'Standardisation des petits modèles locaux quantifiés sans cloud.' },
      { year: '2028', label: 'Généralisation des IA frugales certifiées dans les écoles et hôpitaux.' },
      { year: '2046', label: 'Communs numériques sobres intégrés à toute l’infrastructure civique.' },
    ],
    quizFact:
      "Grâce à la distillation et à la quantification 4-bit, une IA frugale fonctionne en local hors ligne en divisant drastiquement sa consommation électrique.",
    technicalNotes: [
      'Architecture : modèles spécialisés distillés et quantifiés 4-bit / 2-bit',
      'Énergie : inférence locale souveraine, zéro datacenter cloud requis',
      'Statut 2046 : norme publique de sobriété numérique',
    ],
    accentColor: '#2cd997',
    rimColor: '#8affd1',
    position: [-7.2, 0, 10.6],
    plaqueRotationY: Math.PI / 2.5,
    shape: 'icosahedron',
    holoType: 'neuralNet',
    impactMetrics: [
      { label: 'CO₂ évité / requête', valueText: '-84 %', percent: 84 },
      { label: 'Sobriété énergétique', valueText: '96 %', percent: 96 },
      { label: 'Adoption publique 2046', valueText: '91 %', percent: 91 },
    ],
    pioneer: {
      portraitId: 'verhoeven',
      name: 'Dr. Amélie Verhoeven',
      role: 'Chercheuse en IA frugale & distillation 4-bit',
      institution: 'Collectif Open-Weights Lille · 2028',
      quote:
        "Une intelligence utile n'a pas besoin de brûler un fleuve : elle tient dans la main et appartient à tous.",
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2035-002',
    era: '2046',
    title: 'Fusion Compacte Civile',
    subtitle: 'Énergie propre décentralisée par aimants REBCO',
    year: '2035',
    category: 'CLIMAT & ÉNERGIE',
    sector: 'AILE EST — TRAVÉE 01',
    origin: 'Consortium coopératif européen & Pacifique de fusion civile',
    integrity: '98.8 %',
    classification: 'MUSÉE DU FUTUR 2046 // ÉNERGIE',
    description:
      "Réacteurs à confinement magnétique compacts dotés de bobines supraconductrices haute température (REBCO), couplés à un stockage solide sodium-céramique sans métaux critiques.",
    humanImpact:
      "Sortie définitive du charbon et du gaz pour l'industrie lourde et le chauffage urbain, offrant une électricité pilotable, sûre et sans déchets radioactifs à vie longue.",
    inventorsAnecdote:
      "Fruit de la convergence entre cinquante ans de recherche publique sur les plasmas et les percées open-hardware sur les rubans supraconducteurs dépassant 20 Tesla.",
    milestones: [
      { year: '2029', label: 'Premiers prototypes compacts à bilan énergétique net positif.' },
      { year: '2035', label: 'Mise en service des premières centrales civiles modulaires de quartier.' },
      { year: '2046', label: 'Colonne vertébrale décarbonée des micro-réseaux urbains.' },
    ],
    quizFact:
      'Les aimants supraconducteurs haute température (REBCO) ont permis de confiner le plasma dans des réacteurs à fusion nettement plus compacts que les tokamaks historiques.',
    technicalNotes: [
      'Confinement : aimants supraconducteurs REBCO > 20 Tesla',
      'Stockage : couplage natif aux batteries solides sodium-céramique',
      'Statut 2046 : énergie de base décarbonée des éco-métropoles',
    ],
    accentColor: '#4e94ff',
    rimColor: '#9ec5ff',
    position: [7.2, 0, 10.6],
    plaqueRotationY: -Math.PI / 2.5,
    shape: 'orbitalRings',
    holoType: 'fusionTorus',
    impactMetrics: [
      { label: 'CO₂ évité mondial', valueText: '-4,8 Gt/an', percent: 92 },
      { label: 'Rendement net plasma', valueText: 'Q > 12', percent: 88 },
      { label: 'Adoption micro-réseaux', valueText: '74 %', percent: 74 },
    ],
    pioneer: {
      portraitId: 'takahashi',
      name: 'Pr. Kenji Takahashi',
      role: 'Physicien des plasmas & aimants REBCO',
      institution: 'Consortium Fusion Civile · 2035',
      quote:
        'Le vrai tournant de la fusion ne fut pas la taille du réacteur, mais le partage ouvert de ses plans supraconducteurs.',
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2038-003',
    era: '2046',
    title: 'Villes Solaires & Bio-Architecture',
    subtitle: 'Façades photovoltaïques transparentes & îlots frais',
    year: '2038',
    category: 'URBANISME',
    sector: 'AILE OUEST — TRAVÉE 02',
    origin: 'Ateliers d’architecture bioclimatique de Lille, Lyon & Delft',
    integrity: '99.1 %',
    classification: 'MUSÉE DU FUTUR 2046 // URBANISME',
    description:
      "Transformation des façades urbaines en capteurs solaires pérovskite-silicium translucides associés à des terrasses végétalisées passives et des corridors de fraîcheur climatique.",
    humanImpact:
      "Baisse de 6 °C des pics de chaleur estivaux en centre-ville, autonomie énergétique des immeubles résidentiels et retour massif de la biodiversité en milieu dense.",
    inventorsAnecdote:
      "Inspirée des grands plans de rénovation bioclimatique des années 2030, chaque vitre d'immeuble produit désormais de l'électricité sans altérer la lumière naturelle.",
    milestones: [
      { year: '2031', label: 'Industrialisation des vitrages solaires transparents longue durée.' },
      { year: '2038', label: 'Premiers quartiers européens 100 % à énergie positive.' },
      { year: '2046', label: 'Standard architectural des métropoles climatiquement résilientes.' },
    ],
    quizFact:
      "Les villes solaires de 2038 combinent des vitrages photovoltaïques translucides et des corridors végétalisés pour rafraîchir les centres urbains tout en produisant de l'énergie locale.",
    technicalNotes: [
      'Enveloppe : vitrages solaires tandem pérovskite-silicium',
      'Thermique : ventilation passive et canopées rafraîchissantes intégrées',
      'Statut 2046 : autonomie énergétique à l’échelle de l’îlot urbain',
    ],
    accentColor: '#e6a245',
    rimColor: '#ffd48a',
    position: [-7.2, 0, 3.6],
    plaqueRotationY: Math.PI / 2.4,
    shape: 'octahedron',
    holoType: 'solarCity',
    impactMetrics: [
      { label: 'CO₂ bâtiment réduit', valueText: '-62 %', percent: 78 },
      { label: 'Autonomie énergétique', valueText: '108 %', percent: 94 },
      { label: 'Métropoles équipées', valueText: '82 %', percent: 82 },
    ],
    pioneer: {
      portraitId: 'deschamps',
      name: 'Clara Deschamps',
      role: 'Architecte bioclimatique & vitrages solaires',
      institution: 'Ateliers Solaires Lyon–Delft · 2038',
      quote:
        "Quand chaque fenêtre produit de l'électricité et chaque rue offre de l'ombre, la ville respire de nouveau.",
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2039-004',
    era: '2046',
    title: 'Capture Carbone Atmosphérique',
    subtitle: 'Minéralisation directe du CO₂ en roche durable',
    year: '2039',
    category: 'CLIMAT',
    sector: 'AILE EST — TRAVÉE 02',
    origin: 'Réseau géochimique Islande–Europe du Nord',
    integrity: '98.5 %',
    classification: 'MUSÉE DU FUTUR 2046 // RÉGÉNÉRATION',
    description:
      "Unités modulaires d'extraction directe du CO₂ ambiant par membranes électrochimiques basse température, transformant le carbone capté en carbonates minéraux stables pour des millénaires.",
    humanImpact:
      "Complète la réduction drastique des émissions en retirant progressivement le surplus historique de carbone accumulé depuis l'ère industrielle.",
    inventorsAnecdote:
      "Les membranes électrochimiques mises au point en 2036 ont divisé par quatre la chaleur nécessaire au captage, permettant de les alimenter uniquement en énergie solaire et géothermique.",
    milestones: [
      { year: '2033', label: 'Percée des membranes électrochimiques basse énergie.' },
      { year: '2039', label: 'Déploiement de stations couplées à la minéralisation basaltique.' },
      { year: '2046', label: 'Stabilisation mesurable de la concentration atmosphérique de CO₂.' },
    ],
    quizFact:
      "La capture carbone atmosphérique de 2039 utilise des membranes électrochimiques basse énergie pour minéraliser durablement le CO₂ ambiant sous forme de carbonates stables.",
    technicalNotes: [
      'Procédé : membranes électrochimiques alimentées en énergie propre',
      'Séquestration : minéralisation géologique permanente en carbonates',
      'Statut 2046 : outil complémentaire de restauration climatique',
    ],
    accentColor: '#34d399',
    rimColor: '#9cf5cf',
    position: [7.2, 0, 3.6],
    plaqueRotationY: -Math.PI / 2.4,
    shape: 'wireframeSphere',
    holoType: 'carbonLattice',
    impactMetrics: [
      { label: 'CO₂ minéralisé', valueText: '2,6 Gt/an', percent: 86 },
      { label: 'Énergie thermique sauvée', valueText: '-75 %', percent: 89 },
      { label: 'Bassins déployés', valueText: '68 %', percent: 68 },
    ],
    pioneer: {
      portraitId: 'jonsdottir',
      name: 'Dr. Sigrún Jónsdóttir',
      role: 'Géochimiste & membranes électrochimiques',
      institution: 'Station Basaltique de Reykjanes · 2039',
      quote:
        "Nous ne cachons pas le carbone : nous le rendons patiemment à la roche qui l'a toujours su garder.",
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2041-005',
    era: '2046',
    title: 'Médecine Cellulaire Programmable',
    subtitle: 'Réparation tissulaire & immunité ciblée sans chirurgie lourde',
    year: '2041',
    category: 'SANTÉ',
    sector: 'AILE OUEST — TRAVÉE 03',
    origin: 'Instituts publics de biologie synthétique & oncologie',
    integrity: '99.2 %',
    classification: 'MUSÉE DU FUTUR 2046 // BIOMÉDECINE',
    description:
      "Thérapies cellulaires transitoires combinant ARN messager de nouvelle génération et édition génomique non héréditaire pour régénérer les tissus lésés et neutraliser les tumeurs précoces.",
    humanImpact:
      "Prise en charge personnalisée en quelques jours dans des hôpitaux publics, allongement de l'espérance de vie en bonne santé et recul majeur des maladies dégénératives.",
    inventorsAnecdote:
      "Prolongeant les travaux pionniers sur l'ARN messager et l'édition génique des années 2010–2020, ces protocoles sont conçus pour s'auto-désactiver sitôt la réparation achevée.",
    milestones: [
      { year: '2034', label: 'Premiers essais cliniques de régénération cardiaque par ARN guidé.' },
      { year: '2041', label: 'Accès hospitalier universel aux thérapies cellulaires programmables.' },
      { year: '2046', label: 'Médecine préventive et régénérative devenue soin courant.' },
    ],
    quizFact:
      "La médecine cellulaire programmable de 2041 associe des instructions génétiques temporaires non héréditaires pour régénérer des tissus et cibler précisément les cellules malades.",
    technicalNotes: [
      'Vecteurs : nanoparticules lipidiques ciblées et biodégradables',
      'Sécurité : action strictement temporaire et non transmissible',
      'Statut 2046 : pilier des hôpitaux publics de médecine régénérative',
    ],
    accentColor: '#14c8ff',
    rimColor: '#7be8ff',
    position: [-7.2, 0, -3.6],
    plaqueRotationY: Math.PI / 2.4,
    shape: 'torusKnot',
    holoType: 'dnaHelix',
    impactMetrics: [
      { label: 'Rémission tissulaire', valueText: '+78 %', percent: 91 },
      { label: 'Accès hôpitaux publics', valueText: '87 %', percent: 87 },
      { label: 'Réversibilité cellulaire', valueText: '99,6 %', percent: 99 },
    ],
    pioneer: {
      portraitId: 'benali',
      name: 'Dr. Nadia Benali',
      role: 'Biologiste cellulaire & immunologie ARNm',
      institution: 'Institut Public de Biomédecine · 2041',
      quote:
        "Programmer une cellule pour réparer puis s'effacer, c'est passer de la réparation brute au dialogue vivant.",
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2042-006',
    era: '2046',
    title: 'Informatique Quantique Verte',
    subtitle: 'Processeurs photoniques à température ambiante',
    year: '2042',
    category: 'CALCUL SCIENTIFIQUE',
    sector: 'AILE EST — TRAVÉE 03',
    origin: 'Laboratoires européens de photonique intégrée',
    integrity: '98.0 %',
    classification: 'MUSÉE DU FUTUR 2046 // CALCUL',
    description:
      "Accélérateurs quantiques basés sur des photons guidés sur puce silicium, fonctionnant sans cryogénie lourde pour simuler des molécules, des catalyseurs propres et des réseaux climatiques.",
    humanImpact:
      "Découverte en quelques heures de nouveaux matériaux de batteries, d'engrais sans gaz fossile et de molécules thérapeutiques, avec une fraction de l'énergie des supercalculateurs classiques.",
    inventorsAnecdote:
      "L'abandon des chambres cryogéniques géantes au profit de guides d'ondes photoniques a rendu le calcul quantique sobre, silencieux et partageable entre universités.",
    milestones: [
      { year: '2036', label: 'Correction d’erreurs stable sur puces photoniques intégrées.' },
      { year: '2042', label: 'Premiers clusters quantiques verts dédiés à la chimie durable.' },
      { year: '2046', label: 'Outil ouvert de modélisation climatique et biomédicale.' },
    ],
    quizFact:
      "L'informatique quantique verte de 2042 s'appuie sur des puces photoniques à température ambiante, évitant la cryogénie énergivore pour simuler molécules et matériaux propres.",
    technicalNotes: [
      'Support : qubits photoniques sur circuits intégrés silicium',
      'Thermique : fonctionnement sans réfrigération cryogénique massive',
      'Statut 2046 : moteur de découverte en chimie verte et climatologie',
    ],
    accentColor: '#38bdf8',
    rimColor: '#a5e6ff',
    position: [7.2, 0, -3.6],
    plaqueRotationY: -Math.PI / 2.4,
    shape: 'icosahedron',
    holoType: 'quantumBloch',
    impactMetrics: [
      { label: 'Énergie vs cryogénie', valueText: '-94 %', percent: 94 },
      { label: 'Fidélité simulation', valueText: '98 %', percent: 98 },
      { label: 'Partage universitaire', valueText: '79 %', percent: 79 },
    ],
    pioneer: {
      portraitId: 'pellegrini',
      name: 'Pr. Matteo Pellegrini',
      role: 'Directeur en photonique quantique silicium',
      institution: 'Laboratoire Européen de Pise · 2042',
      quote:
        "La lumière calcule sans geler la planète : nos puces photoniques tournent à la température d'une bibliothèque.",
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2044-007',
    era: '2046',
    title: 'Bio-Matériaux Auto-Réparants',
    subtitle: 'Bétons vivants & composites mycéliens à bilan carbone négatif',
    year: '2044',
    category: 'ARCHITECTURE',
    sector: 'AILE OUEST — TRAVÉE 04',
    origin: 'Coopératives d’architecture vivante & biologie des matériaux',
    integrity: '99.5 %',
    classification: 'MUSÉE DU FUTUR 2046 // MATÉRIAUX',
    description:
      "Matériaux constructifs associant géopolymères bas-carbone, fibres de mycélium et spores bactériennes calcifiantes qui scellent spontanément les microfissures dès l'apparition d'humidité.",
    humanImpact:
      "Double la durée de vie des ponts et des logements tout en transformant le secteur du bâtiment — jadis fortement émetteur — en puits de carbone urbain durable.",
    inventorsAnecdote:
      "Directement hérités des premiers bio-bétons bactériens imaginés à Delft au début du siècle, désormais produits localement à partir de déchets agricoles.",
    milestones: [
      { year: '2035', label: 'Certification structurelle des composites mycéliens porteurs.' },
      { year: '2044', label: 'Généralisation des ouvrages auto-réparants à bilan carbone négatif.' },
      { year: '2046', label: 'Norme constructive des bâtiments publics durables.' },
    ],
    quizFact:
      "Les bio-matériaux auto-réparants activent des spores bactériennes dormantes au contact de l'humidité pour produire du calcaire et colmater durablement les microfissures.",
    technicalNotes: [
      'Cicatrisation : minéralisation calcaire activée par infiltration d’eau',
      'Carbone : séquestration nette de CO₂ sur tout le cycle de vie',
      'Statut 2046 : matériau de référence de l’urbanisme régénératif',
    ],
    accentColor: '#f07b5c',
    rimColor: '#ffb59e',
    position: [-7.2, 0, -10.6],
    plaqueRotationY: Math.PI / 2.5,
    shape: 'wireframeSphere',
    holoType: 'bioCrystal',
    impactMetrics: [
      { label: 'Séquestration carbone', valueText: '-115 kg/m³', percent: 95 },
      { label: 'Longévité ouvrages', valueText: '×2,2', percent: 88 },
      { label: 'Norme construction 2046', valueText: '76 %', percent: 76 },
    ],
    pioneer: {
      portraitId: 'vandijk',
      name: 'Ing. Hendrik van Dijk',
      role: 'Ingénieur bio-bétons & composites mycéliens',
      institution: 'Coopérative Constructive de Delft · 2044',
      quote:
        'Nos immeubles ne vieillissent plus contre la nature : ils cicatrisent patiemment avec elle.',
    },
    modelUrl: null,
  },
  {
    id: 'ARC-2046-008',
    era: '2046',
    title: "Réseau Orbital d'Énergie Propre",
    subtitle: 'Relais solaires géostationnaires & partage intercontinental',
    year: '2046',
    category: 'ÉNERGIE SPATIALE',
    sector: 'AILE EST — TRAVÉE 04',
    origin: 'Agence spatiale civile coopérative internationale',
    integrity: '99.7 %',
    classification: 'MUSÉE DU FUTUR 2046 // HORIZON',
    description:
      "Constellation civile de collecteurs solaires ultra-légers assemblés en orbite, relayant une énergie propre continue vers des rectennas terrestres sécurisées afin d'équilibrer les réseaux nocturnes.",
    humanImpact:
      "Sécurise l'alimentation électrique propre des régions hivernales ou sinistrées sans interruption jour/nuit, sous gouvernance scientifique ouverte et transparente.",
    inventorsAnecdote:
      "L'assemblage modulaire robotisé en orbite a permis de lancer des voiles photovoltaïques ultraminces sans encombrer les orbites basses.",
    milestones: [
      { year: '2039', label: 'Démonstration orbitale de transmission micro-onde basse densité.' },
      { year: '2044', label: 'Mise en réseau des trois premières stations solaires civiles.' },
      { year: '2046', label: 'Interconnexion mondiale de secours énergétique propre.' },
    ],
    quizFact:
      "Le réseau orbital d'énergie propre capte le rayonnement solaire en continu hors atmosphère et relaie l'électricité vers des stations réceptrices terrestres pour sécuriser les pics nocturnes.",
    technicalNotes: [
      'Collecte : voiles photovoltaïques modulaires assemblées en orbite',
      'Sécurité : faisceau micro-onde basse densité inoffensif vers rectennas',
      'Statut 2046 : réserve propre continue pour les réseaux terrestres',
    ],
    accentColor: '#f5c26b',
    rimColor: '#ffe3a8',
    position: [7.2, 0, -10.6],
    plaqueRotationY: -Math.PI / 2.5,
    shape: 'orbitalRings',
    holoType: 'orbitalRing',
    impactMetrics: [
      { label: 'Continuité nocturne', valueText: '99,4 %', percent: 99 },
      { label: 'Part solaire propre', valueText: '100 %', percent: 100 },
      { label: 'Régions interconnectées', valueText: '84 %', percent: 84 },
    ],
    pioneer: {
      portraitId: 'kowalski',
      name: 'Dr. Léa Kowalski',
      role: 'Architecte systèmes orbitaux civils',
      institution: 'Agence Solaire Coopérative · 2046',
      quote:
        "L'orbite géostationnaire n'est plus une frontière : c'est le réservoir d'entraide qui éclaire les nuits d'hiver.",
    },
    modelUrl: null,
  },
]

export const FUTURE_EXHIBITS = EXHIBITS
