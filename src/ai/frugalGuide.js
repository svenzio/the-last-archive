import { EXHIBITS } from '../data/exhibitData'
import { RETRO_EXHIBITS } from '../data/retroExhibitsData'

// Moteur IA Frugal 100 % Offline — BM25 / TF-IDF multilingue FR / EN / AR / Hassaniya (Mauritanie)
// Défi FST-UN (Frugal AI Challenge 2026) : 0 requête réseau, 0 collecte de données, ~32 Ko

export const ENGINE_FOOTPRINT_LABEL = '~32 Ko · BM25/TF-IDF Pur JS'
export const CO2_LOCAL_LABEL = '0,0001 g CO₂'
export const CO2_CLOUD_LABEL = '~4,3 g CO₂'

const ALL_EXHIBITS_BY_ID = new Map([
  ...EXHIBITS.map((ex) => [ex.id, ex]),
  ...RETRO_EXHIBITS.map((ex) => [ex.id, ex]),
])

const STOPWORDS = new Set([
  // Français
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'ce', 'cet', 'cette',
  'ces', 'est', 'sont', 'et', 'ou', 'en', 'dans', 'sur', 'pour', 'par', 'avec', 'sans', 'qui',
  'que', 'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'pourquoi', 'quand',
  'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'mon', 'ton', 'son', 'ma', 'ta',
  'sa', 'mes', 'tes', 'ses', 'plus', 'tres', 'tout', 'tous', 'pas', 'ne', 'se', 'a', 'y',
  // English
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'for', 'by', 'with', 'from',
  'is', 'are', 'was', 'were', 'be', 'been', 'what', 'who', 'when', 'where', 'why', 'how',
  'about', 'tell', 'me', 'can', 'you', 'this', 'that', 'these', 'those', 'do', 'does', 'it',
  // Arabe & Hassaniya (normalisés)
  'في', 'من', 'على', 'الى', 'عن', 'مع', 'هو', 'هي', 'هم', 'هذا', 'هذه', 'هاذ', 'ما', 'ماذا',
  'شنو', 'اشنو', 'كيف', 'كيفاش', 'متى', 'اين', 'فين', 'لماذا', 'علاش', 'هل', 'و', 'او', 'التي',
  'الذي', 'الي', 'ان', 'كان', 'كل', 'بيك', 'فيك',
])

// Groupes de synonymes quadrilingues (FR / EN / AR / Hassaniya) pour rappel élevé sans LLM cloud
const SYNONYM_GROUPS = [
  ['ia', 'ai', 'frugale', 'frugal', 'sobriete', 'local', 'offline', 'quantification', 'distillation', 'modele', 'model', 'ذكاء', 'اصطناعي', 'مقتصد', 'محلي', 'اقتصاد', 'بلا', 'انترنت'],
  ['fusion', 'energie', 'energy', 'climat', 'climate', 'tokamak', 'supraconducteur', 'rebco', 'batterie', 'battery', 'solide', 'solid', 'stockage', 'electricite', 'اندماج', 'طاقه', 'ضو', 'كهرباء', 'بطاريه', 'مناخ'],
  ['villes', 'ville', 'solaires', 'solaire', 'solar', 'urbanisme', 'vitrage', 'chaleur', 'bioarchitecture', 'مدن', 'شمسيه', 'شمس', 'عماره', 'حراره'],
  ['carbone', 'carbon', 'co2', 'capture', 'atmospherique', 'mineralisation', 'carbonate', 'كربون', 'هواء', 'تنظيف', 'جو'],
  ['medecine', 'medicine', 'cellulaire', 'cell', 'sante', 'health', 'regeneration', 'therapie', 'طب', 'صحه', 'علاج', 'خلايا', 'دواء'],
  ['quantique', 'quantum', 'photonique', 'photonic', 'qubit', 'calcul', 'كمي', 'حاسوب', 'ضوئي'],
  ['biomateriaux', 'biomateriau', 'materiaux', 'materials', 'beton', 'concrete', 'mycelium', 'cicatrisant', 'autoreparant', 'مواد', 'حيويه', 'بناء', 'اسمنت'],
  ['orbital', 'orbit', 'spatiale', 'space', 'voiles', 'rectenna', 'فضاء', 'مدار', 'اقمار'],
  ['crt', 'cathodique', 'beige', 'ecran', 'vga', 'pc', '2006', 'retro', 'ancien', 'شاشه', 'كمبيوتر', 'قديم', 'تلفاز'],
  ['clapet', 't9', 'sms', 'telephone', 'mobile', 'phone', 'nokia', 'هاتف', 'بورتابل', 'تلفون'],
  ['mp3', 'baladeur', 'musique', 'music', 'ecouteurs', 'موسيقى', 'اغاني'],
  ['disquette', 'floppy', 'usb', 'cdr', 'stockage', '256', 'ديسكيت', 'فلاش', 'تخزين'],
  ['web', 'blog', 'forum', 'wikipedia', 'html', 'css', 'انترنت', 'ويب', 'منتدى'],
  ['linux', 'opensource', 'libre', 'serveur', 'lamp', 'apache', 'لينكس', 'مفتوح', 'حر'],
  ['musee', 'museum', 'archive', '2046', '2006', '2026', 'memoire', 'portail', 'portal', 'beffroi', 'lille', 'متحف', 'ارشيف', 'ذاكره', 'بوابه'],
  ['commande', 'commandes', 'controls', 'touche', 'clavier', 'zqsd', 'wasd', 'souris', 'son', 'audio', 'index', 'تحكم', 'مفاتيح', 'صوت'],
  ['equipe', 'team', 'tiago', 'nuit', 'info', 'mauritanie', 'nouakchott', 'fst', 'فريق', 'موريتانيا', 'نواكشوط'],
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

// Traductions naturelles & inclusives (EN / AR / Hassaniya de Mauritanie) pour chaque pièce 2046 et 2006
const EXHIBIT_I18N = {
  'ARC-2028-001': {
    en: 'Frugal AI & Digital Sobriety (2028) — Open quantized local models run offline on modest hardware with 90% less energy and zero cloud surveillance.',
    ar: 'الذكاء الاصطناعي المقتصد والرصانة الرقمية (2028) — نماذج محلية مفتوحة تعمل دون إنترنت على أجهزة بسيطة باستهلاك طاقة أقل بـ 90% ودون جمع بيانات شخصية.',
    has: 'الذكاء الاصطناعي المقتصد (2028) — هاذ الذكاء يخدم محلياً على تلفون ولا كمبيوتر بسيط بلا انترنت، يقتصد الضو وما يجمع حتى معلومة شخصية عن الناس.',
  },
  'ARC-2035-002': {
    en: 'Compact Civil Fusion (2035) — High-temperature REBCO superconducting magnets shrink fusion reactors, delivering clean continuous electricity with solid-state storage.',
    ar: 'الاندماج النووي المدني المدمج (2035) — مغناطيسات فائقة التوصيل REBCO تجعل المفاعلات أصغر لتوفير كهرباء نظيفة ومستمرة دون انبعاثات كربونية.',
    has: 'طاقة الاندماج النظيفة (2035) — مفاعلات صغيرة وآمنة تعطي الضو النظيف ليل ونهار بلا دخان ولا كربون، ومعاها بطاريات تخزن الطاقة للقرى والمدن.',
  },
  'ARC-2038-003': {
    en: 'Solar Cities & Bio-Architecture (2038) — Transparent photovoltaic glass facades and vegetated cooling corridors lower urban heat peaks by up to 6°C.',
    ar: 'المدن الشمسية والعمارة الحيوية (2038) — واجهات زجاجية شفافة منتجة للطاقة الشمسية وممرات خضراء تخفّض حرارة المدن حتى 6 درجات مئوية.',
    has: 'المدن الشمسية والعمارة الخضراء (2038) — ديار ومباني بزجاج شفاف يجيب الضو من الشمس وضل الأشجار يبرد الجو حتى ست درجات وقت الصيف.',
  },
  'ARC-2039-004': {
    en: 'Atmospheric Carbon Capture (2039) — Low-energy electrochemical membranes capture CO₂ from air and permanently mineralize it into stable carbonate rock.',
    ar: 'التقاط الكربون الجوي (2039) — أغشية منخفضة الطاقة تسحب ثاني أكسيد الكربون من الهواء وتحوّله بشكل دائم إلى صخور كربونية آمنة.',
    has: 'تنقية الهواء من الكربون (2039) — آلات تصفّي الهواء من غاز الكربون وتحولو لحجر صلب في الأرض، وذا يعاون المناخ يرجع متوازن.',
  },
  'ARC-2041-005': {
    en: 'Programmable Cellular Medicine (2041) — Biodegradable lipid instructions temporarily guide damaged tissues to regenerate safely without altering heredity.',
    ar: 'الطب الخلوي القابل للبرمجة (2041) — علاجات دقيقة مؤقتة تساعد الأنسجة المصابة على التجدد بأمان دون أي تعديل وراثي دائم.',
    has: 'الطب الخلوي الجديد (2041) — دواء ذكي ولطيف يعاون الجسم يصلّح راسو براسو بسرعة وبأمان، وما يبدّل شي في الوراثة.',
  },
  'ARC-2042-006': {
    en: 'Green Quantum Computing (2042) — Room-temperature photonic silicon qubits simulate clean materials and medicines without massive cryogenic energy drain.',
    ar: 'الحوسبة الكمية الخضراء (2042) — معالجات ضوئية على السيليكون تحاكي الأدوية والمواد النظيفة دون الحاجة لتبريد فائق مستهلك للطاقة.',
    has: 'الحاسوب الكمي الأخضر (2042) — كمبيوتر يخدم بالضو بدل التبريد الثقيل، يعاون العلماء يلقاو أدوية ومواد نظيفة بطاقة قليلة ياسر.',
  },
  'ARC-2044-007': {
    en: 'Self-Healing Bio-Materials (2044) — Living mineral-producing spores inside bio-concrete wake on rainwater contact to seal cracks and double building lifespans.',
    ar: 'المواد الحيوية ذاتية الإصلاح (2044) — خرسانة حيوية تغلق شقوقها تلقائياً عند ملامسة الرطوبة، مما يطيل عمر المباني ويخزّن الكربون.',
    has: 'مواد البناء اللي تصلّح راسها (2044) — اسمنت حيوي إلا تشقّق يلتئم وحدو وقت المطر، وذا يخلي المباني تعيش زمن أطول.',
  },
  'ARC-2046-008': {
    en: 'Orbital Clean Energy Network (2046) — Civilian solar sails in geostationary orbit beam safe low-density renewable power continuously to ground rectennas.',
    ar: 'الشبكة المدارية للطاقة النظيفة (2046) — أشرعة شمسية مدنية في الفضاء تنقل طاقة شمسية نظيفة ومستمرة بأمان إلى محطات الاستقبال الأرضية.',
    has: 'شبكة الطاقة من الفضاء (2046) — ألواح شمسية في السماء تجيب ضو الشمس دايماً وتبعثو بأمان لمحطات على الأرض حتى بالليل.',
  },
  'RET-2006-001': {
    en: 'CRT Monitor & Beige PC (2006) — Heavy 15 kg glass cathode-ray tubes and 1024×768 VGA desktops that powered homes and schools twenty years before 2026.',
    ar: 'شاشة أنبوب الأشعة الكاثودية CRT والحاسوب البيج (2006) — شاشات زجاجية ثقيلة (15 كغ) بدقة 1024×768 شكّلت مكاتب ومنازل عام 2006.',
    has: 'كمبيوتر 2006 وشاشة الزجاج الثقيلة (CRT) — ذوك الشاشات الكبار اللي كانوا ثقال ياسر وكانوا في الديار والمدارس قبل عشرين عام.',
  },
  'RET-2006-002': {
    en: 'Flip Phone & T9 Keypad (2006) — Compact clamshell phones with 12 physical keys, predictive T9 SMS, removable battery, and week-long autonomy.',
    ar: 'الهاتف القابل للطي ولوحة T9 (2006) — هواتف متينة بـ 12 زراً فعلياً وبطارية قابلة للاستبدال تدوم أسبوعاً كاملاً.',
    has: 'تلفون الكلابي ديال 2006 — بورتابل صغير يطوى وفيه أزرار حقيقية وبطارية تشد سيمانة كاملة للرسائل والمكالمات.',
  },
  'RET-2006-003': {
    en: 'MP3 Player & Wired Earphones (2006) — Dedicated 1 GB pocket music players with physical buttons, AAA battery, and zero streaming subscription.',
    ar: 'مشغل MP3 وسماعات سلكية (2006) — جهاز موسيقى محمول بسعة 1 جيغابايت يعمل بلا إنترنت ولا اشتراك.',
    has: 'جهاز MP3 للموسيقى (2006) — جهاز صغير في الجيب يحفظ الأغاني ويخدم بلا انترنت وبلا اشتراك شهري.',
  },
  'RET-2006-004': {
    en: '3.5" Floppy Disks, CD-R & 256 MB USB (2006) — Physical removable media from 1.44 MB floppies to 256 MB USB sticks before cloud storage took over.',
    ar: 'الأقراص المرنة 3.5 بوصة وCD-R ومفتاح USB 256 ميغابايت (2006) — وسائط التخزين المادية التي سبقت السحابة الرقمية.',
    has: 'الديسكيت والفلاش 256 ميغا (2006) — وسائل التخزين القديمة اللي كانوا الناس ينقلو بها ملفاتهم ودروسهم من كمبيوتر لكمبيوتر.',
  },
  'RET-2006-005': {
    en: 'Web 2.0, Blogs & Early Wikipedia (2006) — The participatory web of forums, personal blogs, RSS feeds, and open collaborative encyclopedias.',
    ar: 'ويب 2.0 والمدونات وبدايات ويكيبيديا (2006) — عصر المنتديات والمدونات الشخصية والموسوعات الحرة التشاركية.',
    has: 'ويب 2.0 والمنتديات وويكيبيديا (2006) — بداية الانترنت التشاركي وين الناس يكتبو مقالات ويديرو مدونات ويتقاسمو المعرفة مجاناً.',
  },
  'RET-2006-006': {
    en: 'Linux Servers & Free Software (2006) — The open LAMP stack that built the resilient digital commons behind today’s frugal open-source AI.',
    ar: 'خوادم لينكس والبرمجيات الحرة (2006) — البنية المفتوحة LAMP التي أسّست المشاعات الرقمية وفتحت الطريق للذكاء الاصطناعي المقتصد.',
    has: 'خوادم لينكس والبرامج الحرة (2006) — البرمجيات المفتوحة والمجانية اللي بنات أساس الانترنت واليوم تخلي الذكاء الاصطناعي متاح للجميع.',
  },
}

const KNOWLEDGE_DOCS = [
  ...EXHIBITS.map((ex) => ({
    id: ex.id,
    year: ex.year,
    sourceLabel: `${ex.title} (${ex.year})`,
    exhibitId: ex.id,
    keywords: `${ex.title} ${ex.subtitle} ${ex.category} ${ex.year} ${ex.quizFact} futur 2046`,
    answers: {
      fr: `${ex.title} (${ex.year}, ${ex.category}) — ${ex.description} Impact : ${ex.humanImpact}`,
      en: EXHIBIT_I18N[ex.id]?.en || `${ex.title} (${ex.year}) — ${ex.subtitle}. ${ex.quizFact}`,
      ar: EXHIBIT_I18N[ex.id]?.ar || `${ex.title} (${ex.year}) — ${ex.subtitle}.`,
      has: EXHIBIT_I18N[ex.id]?.has || `${ex.title} (${ex.year}) — ${ex.subtitle}.`,
    },
  })),
  ...RETRO_EXHIBITS.map((ex) => ({
    id: ex.id,
    year: ex.year,
    sourceLabel: `${ex.title} (${ex.year})`,
    exhibitId: ex.id,
    keywords: `${ex.title} ${ex.subtitle} ${ex.category} ${ex.year} ${ex.quizFact} retro 2006 ancien crt mp3 usb disquette linux clapet`,
    answers: {
      fr: `${ex.title} (${ex.year}, Musée Ancien 2006) — ${ex.description} Impact : ${ex.humanImpact}`,
      en: EXHIBIT_I18N[ex.id]?.en || `${ex.title} (${ex.year}, 2006) — ${ex.subtitle}.`,
      ar: EXHIBIT_I18N[ex.id]?.ar || `${ex.title} (${ex.year}) — ${ex.subtitle}.`,
      has: EXHIBIT_I18N[ex.id]?.has || `${ex.title} (${ex.year}) — ${ex.subtitle}.`,
    },
  })),
  {
    id: 'ARCH-SYS-000',
    year: '2046',
    sourceLabel: 'Architecture The Last Archive (2006–2046)',
    exhibitId: null,
    keywords:
      'musee museum archive 2046 2006 2026 memoire memory stabilite sanctuaire portail portal beffroi lille histoire objectif متحف ارشيف ذاكره بوابه',
    answers: {
      fr: 'THE LAST ARCHIVE (2006–2046) — Deux grandes nefs monumentales reliées par une arche directe : explorez les 8 innovations 2046, réussissez le QCM 1 [Q], traversez la faille vers le Musée Ancien 2006 (6 pièces historiques + Beffroi de Lille & Tour Eiffel), puis validez le QCM 2 pour revenir en 2026.',
      en: 'THE LAST ARCHIVE (2006–2046) — Two monumental museum halls linked by a live doorway: explore 8 future 2046 innovations, pass Quiz 1 [Q], travel back to the 2006 Retro Museum (6 authentic pieces + Lille Belfry & Eiffel Tower), and pass Quiz 2 to return safely to 2026.',
      ar: 'الأرشيف الأخير (2006–2046) — متحفان كبيران متصلان ببوابة زمنية مباشرة: استكشف 8 ابتكارات لعام 2046 واجتز الاختبار الأول [Q] ثم انتقل إلى متحف 2006 التاريخي (6 قطع أصلية) للعودة بسلام إلى 2026.',
      has: 'مرحبا بيك في الأرشيف الأخير (2006–2046) — هاذ متحفين كبار: واحد للمستقبل (2046) فيه 8 ابتكارات نافعة، وواحد للماضي (2006) فيه أجهزة زمان. تقدر تدور فيهم بحرية ولا تلعب القصة كاملة وترجع لسنة 2026.',
    },
  },
  {
    id: 'ARCH-CTRL-001',
    year: '2026',
    sourceLabel: 'Guide des Contrôles & Accessibilité',
    exhibitId: null,
    keywords:
      'commandes controls touches clavier keyboard zqsd wasd fleches souris mouse clic drag e q x g h tab m i t c l f son audio index iot capteur تحكم مفاتيح صوت',
    answers: {
      fr: 'Commandes : ZQSD / Flèches pour marcher · Clic ou Clic-Glissé souris/trackpad pour regarder · Clic ou E sur une pièce · Q pour le QCM · X pour changer d’époque (2046 ↔ 2006) · H pour l’Aide · G pour le badge Éco-Tech · Tab pour l’Index Jury · M pour le son.',
      en: 'Controls: WASD / ZQSD / Arrows to walk · Click or Click-Drag (trackpad friendly) to look · Click or E to inspect · Q for Quiz · X to switch 2046 ↔ 2006 · H for Help · G for live Eco-Tech badge · Tab for Jury Index · M to mute.',
      ar: 'أوامر التحكم: الأسهم أو ZQSD للمشي · النقر أو السحب بالفأرة للنظر · E لفتح القطع · Q للاختبار · X للتبديل بين 2046 و2006 · H للمساعدة · G لعرض مؤشر الاقتصاد البيئي · Tab للفهرس · M لكتم الصوت.',
      has: 'التحكم ساهل ياسر: امشي بالأسهم ولا ZQSD، دور الكاميرا بالماوس ولا اسحب على التراكباد، اضغط E باش تقرا أي قطعة، وX باش تبدّل بين متحف 2046 ومتحف 2006، وH للمساعدة.',
    },
  },
  {
    id: 'ARCH-TEAM-026',
    year: '2026',
    sourceLabel: 'Équipe RIP Tiago · Nuit de l’Info 2026',
    exhibitId: null,
    keywords:
      'equipe team rip tiago credits seddik cousin gosselin maillard nuit info stack opensource budget 0 lille mauritanie fst nouakchott فريق مطورون موريتانيا نواكشوط',
    answers: {
      fr: 'Équipe RIP Tiago (Lille — Nuit de l’Info 2026) : projet 100 % open source, budget 0 €, PWA hors ligne, < 96 draw calls WebGL, IA frugale BM25/TF-IDF quadrilingue (FR/EN/AR/Hassaniya) à 0,0001 g CO₂/requête.',
      en: 'Team RIP Tiago (Lille — Nuit de l’Info 2026): 100% open source, strict €0 budget, offline PWA, < 96 WebGL draw calls, 4-language local BM25/TF-IDF Frugal AI (FR/EN/AR/Hassaniya) at 0.0001 g CO₂/query.',
      ar: 'فريق RIP Tiago (ليل — ليلة المعلومات 2026): تطبيق مفتوح المصدر 100% بميزانية 0 يورو، يعمل دون إنترنت مع ذكاء اصطناعي مقتصد بأربع لغات (الفرنسية، الإنجليزية، العربية والحسانية).',
      has: 'فريق RIP Tiago في ليلة المعلومات 2026: مشروع حر ومجاني 100%، يخدم بلا انترنت وبأربع لغات منها الحسانية، وصمّمناه باش يكون خفيف على الأجهزة وصديق للبيئة.',
    },
  },
]

const INDEXED_DOCS = KNOWLEDGE_DOCS.map((doc) => {
  const combined = `${doc.id} ${doc.year} ${doc.keywords} ${doc.answers.fr} ${doc.answers.en} ${doc.answers.ar} ${doc.answers.has}`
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

export const QUICK_SUGGESTIONS = {
  fr: [
    'Explique la Fusion Compacte 2035',
    'Pourquoi l’IA frugale 2028 ?',
    'Qu’est-ce que l’écran CRT 2006 ?',
    'Quelles sont les commandes ?',
  ],
  en: [
    'Explain 2035 Compact Fusion',
    'Why Frugal AI in 2028?',
    'Tell me about the 2006 CRT PC',
    'Show visitor controls',
  ],
  ar: [
    'كيف يعمل الاندماج النووي 2035؟',
    'ما هو الذكاء الاصطناعي المقتصد؟',
    'ما هي شاشة CRT عام 2006؟',
    'ما هي أوامر التحكم؟',
  ],
  has: [
    'اشرحلي طاقة الاندماج 2035',
    'شنو هو الذكاء الاصطناعي المقتصد؟',
    'احكيلي عن تلفون 2006 القديم',
    'كيفاش نتحكم في المتحف؟',
  ],
}

const OUT_OF_SCOPE_RESPONSES = {
  fr: {
    sourceId: 'HORS-CORPUS',
    text: "Je ne sais pas répondre de manière fiable à cette question : elle sort de mon corpus local vérifié (archives 2006–2046). Par éthique et sobriété, je n'invente rien et ne collecte aucune donnée personnelle. Voici 3 sujets sur lesquels je peux vous aider :",
    suggestions: QUICK_SUGGESTIONS.fr.slice(0, 3),
  },
  en: {
    sourceId: 'OUT-OF-SCOPE',
    text: 'I cannot answer this reliably because it falls outside my verified local archive corpus (2006–2046). To prevent hallucinations and protect privacy, I never guess or send data online. Here are 3 relevant topics I can answer:',
    suggestions: QUICK_SUGGESTIONS.en.slice(0, 3),
  },
  ar: {
    sourceId: 'خارج النطاق',
    text: 'لا أملك إجابة موثوقة لهذا السؤال لأنه خارج قاعدة الأرشيف المحلية (2006–2046). حرصاً على الصدق والخصوصية لا أخترع إجابات ولا أجمع أي بيانات شخصية. إليك 3 مواضيع يمكنني مساعدتك فيها:',
    suggestions: QUICK_SUGGESTIONS.ar.slice(0, 3),
  },
  has: {
    sourceId: 'خارج الأرشيف',
    text: 'سمحلي، ما نعرف جواب موثوق لهاذ السؤال خاطر خارج الأرشيف المحلي ديال المتحف (2006–2046). وما نألف كلام من عندي ولا نجمع بياناتك الشخصية. هاذي 3 مواضيع نقدر نجاوبك عليها:',
    suggestions: QUICK_SUGGESTIONS.has.slice(0, 3),
  },
}

export function queryFrugalGuide(question, lang = 'fr') {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const safeLang = lang === 'en' || lang === 'ar' || lang === 'has' ? lang : 'fr'
  const queryTokens = tokenize(question)
  const normalizedQuery = normalizeText(question)

  if (queryTokens.length === 0) {
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
    const fallback = OUT_OF_SCOPE_RESPONSES[safeLang]
    return {
      text: fallback.text,
      sourceId: fallback.sourceId,
      sources: [],
      confidencePct: 0,
      suggestedTopics: fallback.suggestions,
      score: 0,
      isOutOfScope: true,
      latencyMs: Math.max(0.05, elapsed),
    }
  }

  const N = INDEXED_DOCS.length
  const k1 = 1.4
  const b = 0.75
  const scored = []

  for (const doc of INDEXED_DOCS) {
    let score = 0
    let matchedTerms = 0
    for (const term of queryTokens) {
      const freq = doc.tf.get(term) || 0
      if (freq === 0) continue
      matchedTerms += 1
      const df = DOC_FREQ.get(term) || 1
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
      const denom = freq + k1 * (1 - b + b * (doc.length / AVG_DOC_LEN))
      score += idf * ((freq * (k1 + 1)) / denom)
    }

    if (normalizedQuery.includes(normalizeText(doc.id))) {
      score += 5.0
      matchedTerms += 2
    } else if (doc.year && normalizedQuery.includes(doc.year)) {
      score += 2.4
      matchedTerms += 1
    }

    if (score > 0) {
      scored.push({ doc, score, matchedTerms })
    }
  }

  scored.sort((a, bItem) => bItem.score - a.score)
  const best = scored[0] || null
  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0

  // Score de confiance interprétable (0 % – 99 %) basé sur BM25 + couverture lexicale
  const rawScore = best ? best.score : 0
  const coverage = best ? Math.min(1, best.matchedTerms / Math.max(1, queryTokens.length)) : 0
  const confidencePct = best
    ? Math.min(99, Math.round((1 - Math.exp(-rawScore * 0.42)) * 78 + coverage * 21))
    : 0

  // Garde-fou anti-hallucination strict : si confiance < 30 % ou score trop faible -> refus honnête + 3 suggestions
  if (!best || confidencePct < 30 || rawScore < 1.15) {
    const fallback = OUT_OF_SCOPE_RESPONSES[safeLang]
    return {
      text: fallback.text,
      sourceId: fallback.sourceId,
      sources: [],
      confidencePct: Math.min(29, confidencePct),
      suggestedTopics: fallback.suggestions,
      score: Number(rawScore.toFixed(2)),
      isOutOfScope: true,
      latencyMs: Math.max(0.05, elapsed),
    }
  }

  // Sources vérifiables & cliquables (source principale + éventuellement une 2e archive proche)
  const sources = scored
    .slice(0, 2)
    .filter((entry, idx) => idx === 0 || entry.score >= best.score * 0.62)
    .map((entry) => ({
      id: entry.doc.id,
      label: entry.doc.sourceLabel,
      exhibit: entry.doc.exhibitId ? ALL_EXHIBITS_BY_ID.get(entry.doc.exhibitId) || null : null,
    }))

  return {
    text: best.doc.answers[safeLang] || best.doc.answers.fr,
    sourceId: best.doc.id,
    sources,
    confidencePct,
    suggestedTopics: [],
    score: Number(rawScore.toFixed(2)),
    isOutOfScope: false,
    latencyMs: Math.max(0.05, elapsed),
  }
}
