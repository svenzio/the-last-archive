export const CINEMATIC_TOTAL_DURATION = 55.0
export const WAKEUP_START_SEC = 47.0

export const CINEMATIC_ACTS = [
  {
    index: 0,
    roman: 'I',
    code: 'ACTE I / VI',
    title: 'LILLE, 3 DÉCEMBRE 2026, 16H39',
    start: 0.0,
    end: 9.0,
    subtitle:
      "Lille, 3 décembre 2026, 16h39. La pluie bat les vitres du laboratoire de la Nuit de l'Info. Un ultime prompt est envoyé au terminal…",
  },
  {
    index: 1,
    roman: 'II',
    code: 'ACTE II / VI',
    title: 'LA SINGULARITÉ DU PROMPT',
    start: 9.0,
    end: 17.0,
    subtitle:
      "Le terminal s'emballe. Le code s'arrache de l'écran en trois dimensions, la foudre fissure le verre et un trou de ver aspire la caméra.",
  },
  {
    index: 2,
    roman: 'III',
    code: 'ACTE III / VI',
    title: 'LE CORRIDOR TEMPOREL 2026 → 2046',
    start: 17.0,
    end: 27.0,
    subtitle:
      "Vingt années défilent dans le vortex : ADN, ARNm, IA frugale, fusion compacte et bio-architecture surgissent dans un torrent de lumière.",
  },
  {
    index: 3,
    roman: 'IV',
    code: 'ACTE IV / VI',
    title: "L'ÂGE D'OR DE 2046",
    start: 27.0,
    end: 38.0,
    subtitle:
      "2046 — L'Humanité a trouvé la voie. Une mégalopole solaire et végétale rayonne sous ses anneaux orbitaux, réconciliant science et vivant.",
  },
  {
    index: 4,
    roman: 'V',
    code: 'ACTE V / VI',
    title: 'LA RUPTURE MÉMORIELLE',
    start: 38.0,
    end: 47.0,
    subtitle:
      'Anomalie instable : le ciel de 2046 se fige et se pulvérise en soixante éclats de verre. Le retour forcé vers 2026 efface vos souvenirs.',
  },
  {
    index: 5,
    roman: 'VI',
    code: 'ACTE VI / VI',
    title: 'LE RÉVEIL DANS THE LAST ARCHIVE',
    start: 47.0,
    end: CINEMATIC_TOTAL_DURATION,
    subtitle:
      '2046 — Vous vous réveillez dans la Salle 1 de The Last Archive. Explorez les archives, réussissez le QCM (80 %) et franchissez la Porte Nord...',
  },
]

export function getActForElapsed(elapsedSec) {
  for (let i = CINEMATIC_ACTS.length - 1; i >= 0; i -= 1) {
    if (elapsedSec >= CINEMATIC_ACTS[i].start) {
      return CINEMATIC_ACTS[i]
    }
  }
  return CINEMATIC_ACTS[0]
}
