export const CINEMATIC_TOTAL_DURATION = 24.0
export const WAKEUP_START_SEC = 20.0

export const CINEMATIC_ACTS = [
  {
    index: 0,
    roman: 'I',
    code: 'TEMPS I / V',
    title: 'LILLE, 3 DÉCEMBRE 2026 — 02H14',
    start: 0.0,
    end: 3.5,
    subtitle: 'Lille, 3 décembre 2026. Vous fermez les yeux quelques minutes...',
  },
  {
    index: 1,
    roman: 'II',
    code: 'TEMPS II / V',
    title: 'RÉVEIL MATINAL — 03 DÉC. 2046',
    start: 3.5,
    end: 9.5,
    subtitle: '« Mmh... attends... il est quelle heure là ? »',
  },
  {
    index: 2,
    roman: 'III',
    code: 'TEMPS III / V',
    title: 'LE CHOC — 03 DÉC. 2046 (+20 ANS)',
    start: 9.5,
    end: 15.5,
    subtitle: '2046... Vingt ans ont disparu en une nuit.',
  },
  {
    index: 3,
    roman: 'IV',
    code: 'TEMPS IV / V',
    title: 'PERTE DE CONNAISSANCE',
    start: 15.5,
    end: WAKEUP_START_SEC,
    subtitle: 'Le vertige vous submerge. La pièce bascule et vos forces vous abandonnent...',
  },
  {
    index: 4,
    roman: 'V',
    code: 'TEMPS V / V',
    title: 'LE RÉVEIL DANS THE LAST ARCHIVE',
    start: WAKEUP_START_SEC,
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
