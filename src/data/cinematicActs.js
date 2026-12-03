export const PROLOGUE_DURATION = 6.0
export const CINEMATIC_TOTAL_DURATION = 41.0

export const PROLOGUE_PROMPT_TEXT = '> PROMPT_2026: "Montre-moi l\'avenir de l\'Humanité..."'
export const PROLOGUE_ANALYSIS_TEXT = '> INDEXATION TEMPORELLE [2006 — 2046] · 5 PERCÉES CLÉS IDENTIFIÉES'
export const PROLOGUE_ANOMALY_TITLE = 'ANOMALIE DÉTECTÉE — PROJECTION +20 ANS : 2046'
export const PROLOGUE_ANOMALY_SUB =
  "OUVERTURE DE L'ARCHIVE LUMINEUSE · VOS SOUVENIRS DU FUTUR S'EFFACENT (STABILITÉ : 20 %)"

export const CINEMATIC_ACTS = [
  {
    index: 0,
    code: 'ACTE I / IV',
    title: 'LA FAILLE 2026 → 2046',
    start: PROLOGUE_DURATION,
    end: PROLOGUE_DURATION + 8,
    subtitle:
      "PROJECTION +20 ANS : 2026 → 2046 — Un prompt inconnu vous a transporté sous la verrière du Musée des Réussites de l'Humanité. Vos souvenirs commencent déjà à s'effacer.",
    voiceover:
      "Projection temporelle, deux mille vingt-six vers deux mille quarante-six. Un prompt inconnu vous a conduit sous la verrière du Musée des Réussites de l'Humanité. Vos souvenirs du futur commencent déjà à s'effacer.",
  },
  {
    index: 1,
    code: 'ACTE II / IV',
    title: 'LES RÉUSSITES 2006–2046',
    start: PROLOGUE_DURATION + 8,
    end: PROLOGUE_DURATION + 18,
    subtitle:
      "De CRISPR-Cas9 aux vaccins à ARNm, de l'IA frugale à la fusion compacte et aux bio-matériaux vivants : cinq avancées majeures attendent votre restauration.",
    voiceover:
      "De CRISPR-Cas9 aux vaccins à ARN messager, de l'intelligence artificielle frugale à la fusion compacte et aux bio-matériaux auto-cicatrisants. Cinq réussites décisives de deux mille six à deux mille quarante-six attendent votre restauration.",
  },
  {
    index: 2,
    code: 'ACTE III / IV',
    title: "L'EFFACEMENT",
    start: PROLOGUE_DURATION + 18,
    end: PROLOGUE_DURATION + 27,
    subtitle:
      'Stabilité mémorielle initiale : 20 %. Le Portail Nord reste scellé : chaque archive restaurée rallumera son conduit énergétique jusqu’au Sanctuaire de Synthèse.',
    voiceover:
      "Votre stabilité mémorielle chute à vingt pour cent. Tant que le Portail Nord demeure scellé, le Sanctuaire reste inaccessible. Chaque archive restaurée rallumera son conduit lumineux vers la synthèse finale.",
  },
  {
    index: 3,
    code: 'ACTE IV / IV',
    title: 'LE RÉVEIL',
    start: PROLOGUE_DURATION + 27,
    end: CINEMATIC_TOTAL_DURATION,
    subtitle:
      "Synchronisation de l'Archiviste terminée — explorez la galerie, utilisez votre Chrono-Scanner et restaurez les 5 innovations clés.",
    voiceover:
      "Synchronisation de l'Archiviste terminée. Explorez la galerie lumineuse et restaurez les cinq innovations clés de l'Humanité.",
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
