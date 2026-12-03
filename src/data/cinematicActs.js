export const CINEMATIC_TOTAL_DURATION = 35.0

export const CINEMATIC_ACTS = [
  {
    index: 0,
    code: 'ACTE I / IV',
    title: 'LA FAILLE',
    start: 0,
    end: 8,
    subtitle:
      "ANOMALIE TEMPORELLE : 2046 → 2026 — Une faille efface les souvenirs de l'Humanité. Vous émergez sous la verrière de la dernière archive orbitale.",
    voiceover:
      "Anomalie temporelle, deux mille quarante-six vers deux mille vingt-six. Une faille efface les souvenirs de l'Humanité. Vous venez d'être projeté dans la dernière archive orbitale.",
  },
  {
    index: 1,
    code: 'ACTE II / IV',
    title: 'LES RÉUSSITES 2006–2046',
    start: 8,
    end: 18,
    subtitle:
      "De CRISPR-Cas9 aux vaccins à ARNm, de l'IA frugale à la fusion compacte et aux bio-matériaux vivants : cinq percées décisives attendent votre restauration.",
    voiceover:
      "De CRISPR-Cas9 aux vaccins à ARN messager, de l'intelligence artificielle frugale à la fusion compacte et aux bio-matériaux auto-cicatrisants, cinq réussites décisives de deux mille six à deux mille quarante-six sont en suspens.",
  },
  {
    index: 2,
    code: 'ACTE III / IV',
    title: "L'EFFACEMENT",
    start: 18,
    end: 27,
    subtitle:
      'Votre stabilité mémorielle chute à 20 %. Le Portail Nord reste scellé : chaque innovation restaurée rallumera son conduit énergétique jusqu’au Sanctuaire.',
    voiceover:
      "Vos souvenirs du futur s'effacent. Tant que votre stabilité reste à vingt pour cent, le Portail Nord demeure scellé. Chaque archive restaurée rallumera son conduit jusqu'au Sanctuaire.",
  },
  {
    index: 3,
    code: 'ACTE IV / IV',
    title: 'LE RÉVEIL',
    start: 27,
    end: 35,
    subtitle:
      "Matérialisation de l'Archiviste. Synchronisation neuronale terminée — explorez la galerie et restaurez les 5 innovations clés.",
    voiceover:
      "Réveil de l'Archiviste. Synchronisation terminée. Avancez dans la galerie et restaurez les cinq innovations clés.",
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
