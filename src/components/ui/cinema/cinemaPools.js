// Pools géométriques et particules 100 % pré-alloués hors boucle RAF (0 allocation par frame)

export function seeded(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v
}

export function smoothstep(e0, e1, x) {
  const u = clamp((x - e0) / (e1 - e0), 0, 1)
  return u * u * (3 - 2 * u)
}

export function lerp(a, b, t) {
  return a + (b - a) * t
}

// ---------------- ACTE I : LILLE 2026 (PLUIE, BOKEH NÉON, LABO, TERMINAL) ----------------

export const ACT1_PROMPT =
  '> prompt_2026 --target=2046 "Montre-moi ce que l\'Humanité a réussi."'

export const ACT1_IDE_LINES = [
  '01  import { openChronoBridge, lockEra } from "@archive/chronos-2046"',
  '02  import { collectBreakthroughs } from "./humanity-milestones"',
  '03',
  '04  const CONTEXT = { city: "LILLE", date: "2026-12-03T16:39Z", team: "RIP_TIAGO" }',
  '05  const HORIZON = lockEra(2046, { coherenceThreshold: 0.94 })',
  '06  const records = await collectBreakthroughs([2012, 2020, 2026, 2031, 2038])',
]

// 34 lumières bokeh néon floues derrière la baie vitrée (Lille sous la pluie)
export const CITY_BOKEH = Array.from({ length: 34 }, (_, i) => ({
  x: seeded(i * 11 + 2),
  y: 0.12 + seeded(i * 17 + 5) * 0.56,
  r: 0.015 + seeded(i * 23 + 9) * 0.046,
  pulseSpeed: 0.55 + seeded(i * 29 + 3) * 1.4,
  phase: seeded(i * 31 + 7) * Math.PI * 2,
  tone: i % 5 === 0 ? 'crimson' : i % 2 === 0 ? 'amber' : 'cyan',
}))

// 22 silhouettes urbaines de Lille (incluant le Beffroi et fenêtres éclairées)
export const LILLE_SKYLINE = Array.from({ length: 22 }, (_, i) => ({
  x: (i / 21) * 1.12 - 0.06,
  w: 0.042 + seeded(i * 19 + 4) * 0.044,
  h: i === 3 ? 0.38 : i === 17 ? 0.27 : 0.11 + seeded(i * 23 + 8) * 0.16,
  isBelfry: i === 3,
  litRows: 2 + Math.floor(seeded(i * 31 + 5) * 4),
}))

// 110 filets de pluie nocturne obliques (double plan profondeur)
export const RAIN_STREAKS = Array.from({ length: 110 }, (_, i) => ({
  x: seeded(i * 13 + 1),
  y: seeded(i * 19 + 3),
  speed: 0.52 + seeded(i * 29 + 5) * 0.95,
  len: 0.025 + seeded(i * 37 + 7) * 0.06,
  depth: 0.35 + seeded(i * 41 + 9) * 0.65,
  alpha: 0.14 + seeded(i * 43 + 2) * 0.3,
}))

// 58 gouttes d'eau collées à la vitre en premier plan (avec coulures et spéculaires)
export const WINDOW_DROPS = Array.from({ length: 58 }, (_, i) => ({
  x: seeded(i * 17 + 11),
  y: seeded(i * 23 + 13),
  r: 2.0 + seeded(i * 31 + 3) * 4.8,
  slideSpeed: i % 3 === 0 ? 0.014 + seeded(i * 37 + 6) * 0.03 : 0.0025,
  trail: i % 3 === 0 ? 22 + seeded(i * 41 + 2) * 56 : 0,
  tint: i % 3 === 0 ? 'amber' : 'cyan',
}))

// 42 poussières lumineuses en parallaxe
export const LAB_MOTES = Array.from({ length: 42 }, (_, i) => ({
  x: seeded(i * 11 + 4),
  y: seeded(i * 17 + 9),
  vx: (seeded(i * 23 + 2) - 0.5) * 0.018,
  vy: -0.006 - seeded(i * 29 + 7) * 0.014,
  r: 0.9 + seeded(i * 31 + 1) * 2.2,
  phase: seeded(i * 37 + 8) * Math.PI * 2,
}))

// ---------------- ACTE II : SINGULARITÉ DU PROMPT (CODE 3D, FOUDRE, FISSURES) ----------------

const CODE_SNIPPETS = [
  'CHRONOS::OPEN(2046)',
  'CRISPR_CAS9_SYNC()',
  'mRNA_PROTEIN_FOLD',
  'FRUGAL_AI::0.04W',
  'TOKAMAK_Q > 12.4',
  'BIO_CEMENT::HEAL',
  '0x2046_FUTURE_OK',
  'SOLAR_ORBITAL_RING',
  'MEM_STABILITY=0.20',
  'TIMELINE_LOCK::+20Y',
  'QUANTUM_RIFT::14GW',
  'ARCHIVE_SEED_05',
]

export const CODE_3D_TOKENS = Array.from({ length: 56 }, (_, i) => {
  const angle = seeded(i * 17 + 1) * Math.PI * 2
  const rad = 0.1 + seeded(i * 23 + 5) * 0.56
  return {
    text: CODE_SNIPPETS[i % CODE_SNIPPETS.length],
    x0: Math.cos(angle) * rad,
    y0: Math.sin(angle) * rad * 0.62,
    zStart: 0.8 + seeded(i * 29 + 3) * 1.45,
    speed: 0.24 + seeded(i * 31 + 7) * 0.34,
    spin: (seeded(i * 37 + 9) - 0.5) * 0.75,
    accent: i % 4 === 0 ? 'amber' : i % 3 === 0 ? 'mint' : 'cyan',
  }
})

// 18 rayons principaux de fissures d'écran en toile d'araignée + branches
export const SPIDER_CRACKS = Array.from({ length: 18 }, (_, i) => {
  const baseAngle = (i / 18) * Math.PI * 2 + (seeded(i * 11 + 3) - 0.5) * 0.22
  const maxR = 0.34 + seeded(i * 19 + 7) * 0.48
  const segs = Array.from({ length: 6 }, (_, s) => ({
    r: ((s + 1) / 6) * maxR,
    a: baseAngle + (seeded(i * 31 + s * 17) - 0.5) * 0.18,
  }))
  return {
    baseAngle,
    segs,
    hasBranch: i % 2 === 0,
    branchAngle: baseAngle + (i % 4 === 0 ? 0.5 : -0.46),
    branchLen: maxR * 0.34,
  }
})

// 14 éclairs organiques ramifiés (tige principale + fourche secondaire)
export const LIGHTNING_BOLTS = Array.from({ length: 14 }, (_, i) => ({
  angle: (i / 14) * Math.PI * 2 + seeded(i * 13 + 2) * 0.28,
  reach: 0.24 + seeded(i * 23 + 5) * 0.38,
  forkDir: i % 2 === 0 ? 0.36 : -0.36,
  amber: i % 3 === 0,
  freq: 20 + seeded(i * 29 + 8) * 24,
}))

// 14 bandes de glitch chromatique
export const GLITCH_STRIPS = Array.from({ length: 14 }, (_, i) => ({
  yFrac: 0.1 + seeded(i * 17 + 4) * 0.8,
  hFrac: 0.005 + seeded(i * 29 + 3) * 0.02,
  dir: i % 2 === 0 ? 1 : -1,
  speed: 14 + seeded(i * 37 + 7) * 32,
}))

// ---------------- ACTE III : CORRIDOR TEMPOREL (220 ÉTOILES + 5 HOLOGRAMMES) ----------------

export const CORRIDOR_STARS = Array.from({ length: 220 }, (_, i) => ({
  angle: seeded(i * 13 + 1) * Math.PI * 2,
  phase: seeded(i * 29 + 7),
  speed: 0.45 + seeded(i * 37 + 11) * 1.45,
  tier: i < 80 ? 0 : i < 165 ? 1 : 2,
  width: i < 80 ? 0.9 : i < 165 ? 1.5 : 2.3,
  tone: i % 6 === 0 ? 'gold' : i % 4 === 0 ? 'mint' : i % 3 === 0 ? 'white' : 'cyan',
}))

export const NEURAL_NODES = Array.from({ length: 16 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 16)
  const theta = Math.PI * (1 + Math.sqrt(5)) * i
  return {
    x: Math.sin(phi) * Math.cos(theta),
    y: Math.cos(phi),
    z: Math.sin(phi) * Math.sin(theta),
  }
})

// ---------------- ACTE IV : L'ÂGE D'OR DE 2046 (MÉGALOPOLE SOLAIRE & VÉGÉTALE) ----------------

// 48 structures bio-architecturales sculptées en 3 plans parallaxe (avec étages, fenêtres, canopées végétales)
export const MEGA_TOWERS = Array.from({ length: 48 }, (_, i) => {
  const layer = i < 18 ? 0 : i < 34 ? 1 : 2
  const countInLayer = layer === 0 ? 18 : layer === 1 ? 16 : 14
  const idx = layer === 0 ? i : layer === 1 ? i - 18 : i - 34
  const xBase = (idx / (countInLayer - 1)) * 1.38 - 0.19 + (seeded(i * 17 + 3) - 0.5) * 0.042
  // Dégage légèrement le couloir central pour le Sanctuaire Géodésique et le soleil
  const distCenter = Math.abs(xBase - 0.5)
  const heightBias = distCenter < 0.14 && layer === 2 ? 0.62 : 1.0
  const h =
    (layer === 0
      ? 0.13 + seeded(i * 31 + 1) * 0.21
      : layer === 1
        ? 0.16 + seeded(i * 41 + 5) * 0.26
        : 0.14 + seeded(i * 53 + 9) * 0.27) * heightBias
  const w =
    layer === 0
      ? 0.028 + seeded(i * 19 + 4) * 0.032
      : layer === 1
        ? 0.028 + seeded(i * 23 + 7) * 0.035
        : 0.026 + seeded(i * 29 + 2) * 0.036
  const style = i % 4 // 0: tour à gradins, 1: voile courbe, 2: tour organique végétalisée, 3: pavillon dôme
  return {
    layer,
    xBase,
    h,
    w,
    style,
    spire: seeded(i * 61 + 2) > 0.38,
    gardens: seeded(i * 71 + 4) > 0.2,
    goldCrown: seeded(i * 79 + 6) > 0.3,
    windowCols: 3 + (i % 3),
    seed: seeded(i * 83 + 5),
  }
})

export const SKY_DRONES = Array.from({ length: 28 }, (_, i) => ({
  x0: seeded(i * 13 + 7),
  y0: 0.19 + seeded(i * 19 + 3) * 0.38,
  speed: 0.014 + seeded(i * 29 + 11) * 0.028,
  ampY: 0.006 + seeded(i * 31 + 5) * 0.016,
  phase: seeded(i * 37 + 9) * Math.PI * 2,
  size: 2.2 + seeded(i * 43 + 2) * 3.8,
  isBird: i % 2 === 0,
}))

export const CIRRUS_WISPS = Array.from({ length: 20 }, (_, i) => ({
  x0: seeded(i * 17 + 1),
  y: 0.09 + seeded(i * 23 + 4) * 0.28,
  w: 0.14 + seeded(i * 31 + 7) * 0.24,
  h: 0.007 + seeded(i * 37 + 2) * 0.014,
  speed: 0.004 + seeded(i * 41 + 9) * 0.008,
}))

export const WATER_RIPPLES = Array.from({ length: 48 }, (_, i) => ({
  yFrac: Math.pow((i + 0.5) / 48, 1.4),
  xOff: (seeded(i * 19 + 3) - 0.5) * 0.34,
  width: 0.04 + seeded(i * 29 + 7) * 0.18,
  speed: 1.0 + seeded(i * 37 + 5) * 2.2,
  phase: seeded(i * 43 + 1) * Math.PI * 2,
}))

// ---------------- ACTE V : LA RUPTURE MÉMORIELLE (64 ÉCLATS EN APESANTEUR + 110 PAILLETTES) ----------------

// Les 64 éclats explosent puis restent TOUS en suspension équilibrée DANS le cadre (couronne autour du texte + premier plan)
export const GLASS_SHARDS_64 = Array.from({ length: 64 }, (_, i) => {
  const ring = i < 20 ? 0 : i < 46 ? 1 : 2
  const angle = (i / 64) * Math.PI * 2 * 3 + seeded(i * 17 + 3) * 0.45
  const startR = ring === 0 ? 0.08 + seeded(i * 11 + 1) * 0.12 : ring === 1 ? 0.16 + seeded(i * 13 + 2) * 0.14 : 0.24 + seeded(i * 19 + 5) * 0.15
  const cx = 0.5 + Math.cos(angle) * startR * 1.15
  const cy = 0.5 + Math.sin(angle) * startR * 0.72
  // Vecteur d'expansion maîtrisé pour garantir 64 éclats bien visibles en apesanteur dans le 2.39:1
  const burstR = ring === 0 ? 0.15 + seeded(i * 23 + 4) * 0.12 : ring === 1 ? 0.18 + seeded(i * 29 + 6) * 0.14 : 0.16 + seeded(i * 31 + 7) * 0.12
  return {
    cx,
    cy,
    vx: Math.cos(angle) * burstR * 1.15,
    vy: Math.sin(angle) * burstR * 0.65,
    zDepth: ring === 0 ? 0.65 + seeded(i * 37 + 2) * 0.35 : ring === 1 ? 0.85 + seeded(i * 41 + 3) * 0.4 : 1.1 + seeded(i * 43 + 5) * 0.55,
    size: 0.022 + seeded(i * 47 + 6) * 0.044,
    rot0: seeded(i * 53 + 9) * Math.PI * 2,
    vRot: (seeded(i * 59 + 2) - 0.5) * 3.2,
    p1x: -0.95 + seeded(i * 61 + 1) * 0.32,
    p1y: -0.78 + seeded(i * 67 + 2) * 0.35,
    p2x: 0.15 + seeded(i * 71 + 3) * 0.48,
    p2y: -0.92 + seeded(i * 73 + 4) * 0.34,
    p3x: 0.75 + seeded(i * 79 + 5) * 0.3,
    p3y: -0.08 + seeded(i * 83 + 6) * 0.46,
    p4x: 0.32 + seeded(i * 89 + 7) * 0.45,
    p4y: 0.68 + seeded(i * 97 + 8) * 0.32,
    p5x: -0.78 + seeded(i * 101 + 9) * 0.35,
    p5y: 0.44 + seeded(i * 103 + 1) * 0.4,
    tone: i % 4 === 0 ? 'gold' : i % 4 === 1 ? 'crimson' : i % 4 === 2 ? 'cyan' : 'sky',
  }
})

// 110 micro-éclats scintillants de poussière de verre en apesanteur
export const SHARD_SPARKLES = Array.from({ length: 110 }, (_, i) => {
  const angle = seeded(i * 19 + 4) * Math.PI * 2
  const r = 0.06 + seeded(i * 23 + 9) * 0.44
  return {
    x0: 0.5 + Math.cos(angle) * r * 1.15,
    y0: 0.5 + Math.sin(angle) * r * 0.75,
    vx: Math.cos(angle) * (0.08 + seeded(i * 29 + 2) * 0.18),
    vy: Math.sin(angle) * (0.06 + seeded(i * 31 + 5) * 0.14),
    size: 1.0 + seeded(i * 37 + 7) * 2.6,
    phase: seeded(i * 41 + 1) * Math.PI * 2,
    tone: i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'crimson' : 'cyan',
  }
})

export const PIXEL_CORRUPT_BLOCKS = Array.from({ length: 48 }, (_, i) => ({
  x: seeded(i * 13 + 3),
  y: seeded(i * 19 + 7),
  w: 0.025 + seeded(i * 23 + 2) * 0.095,
  h: 0.015 + seeded(i * 29 + 5) * 0.055,
  shiftX: (seeded(i * 31 + 1) - 0.5) * 0.06,
  tone: i % 3 === 0 ? 'crimson' : i % 3 === 1 ? 'amber' : 'cyan',
}))

// ---------------- UTILITAIRES OPTIQUES CINÉMA (FLARES SOYEUX SANS BORDS DURS) ----------------

export function buildFilmGrainPattern(ctx) {
  const tile = document.createElement('canvas')
  tile.width = 128
  tile.height = 128
  const tctx = tile.getContext('2d')
  if (!tctx) return null
  const img = tctx.createImageData(128, 128)
  const data = img.data
  for (let i = 0; i < data.length; i += 4) {
    const n = seeded(i * 0.13 + 7) > 0.5 ? 255 : 0
    data[i] = n
    data[i + 1] = n
    data[i + 2] = n
    data[i + 3] = 14
  }
  tctx.putImageData(img, 0, 0)
  return ctx.createPattern(tile, 'repeat')
}

export function drawAnamorphicFlare(ctx, x, y, radius, alpha, mode = 'cyan') {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  // 1. Halo radial sphérique soyeux
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius)
  if (mode === 'gold') {
    grad.addColorStop(0, `rgba(255, 250, 232, ${(alpha * 0.9).toFixed(3)})`)
    grad.addColorStop(0.24, `rgba(252, 206, 114, ${(alpha * 0.48).toFixed(3)})`)
    grad.addColorStop(0.62, `rgba(56, 189, 248, ${(alpha * 0.12).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  } else if (mode === 'crimson') {
    grad.addColorStop(0, `rgba(255, 236, 224, ${(alpha * 0.85).toFixed(3)})`)
    grad.addColorStop(0.28, `rgba(244, 63, 94, ${(alpha * 0.48).toFixed(3)})`)
    grad.addColorStop(0.66, `rgba(245, 158, 11, ${(alpha * 0.18).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  } else {
    grad.addColorStop(0, `rgba(238, 253, 255, ${(alpha * 0.88).toFixed(3)})`)
    grad.addColorStop(0.26, `rgba(34, 211, 238, ${(alpha * 0.48).toFixed(3)})`)
    grad.addColorStop(0.68, `rgba(245, 158, 11, ${(alpha * 0.12).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  }
  ctx.fillStyle = grad
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)

  // 2. Strie anamorphique elliptique effilée (aucun bord rectangulaire dur !)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(3.4, 0.085)
  const streakGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
  const midColor =
    mode === 'gold'
      ? `rgba(255, 226, 152, ${(alpha * 0.56).toFixed(3)})`
      : mode === 'crimson'
        ? `rgba(251, 113, 133, ${(alpha * 0.56).toFixed(3)})`
        : `rgba(103, 232, 249, ${(alpha * 0.62).toFixed(3)})`
  streakGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.82).toFixed(3)})`)
  streakGrad.addColorStop(0.28, midColor)
  streakGrad.addColorStop(0.7, `rgba(56, 189, 248, ${(alpha * 0.12).toFixed(3)})`)
  streakGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = streakGrad
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 3. Fantômes optiques de lentille discrets
  ctx.fillStyle =
    mode === 'gold'
      ? `rgba(255, 232, 178, ${(alpha * 0.11).toFixed(3)})`
      : `rgba(125, 211, 252, ${(alpha * 0.11).toFixed(3)})`
  ctx.beginPath()
  ctx.arc(x - radius * 0.9, y + radius * 0.12, radius * 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x + radius * 1.15, y - radius * 0.15, radius * 0.07, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export function drawCinemaVignette(ctx, w, h, strength = 0.52) {
  const cx = w * 0.5
  const cy = h * 0.5
  const outer = Math.hypot(cx, cy)
  const v = ctx.createRadialGradient(cx, cy, outer * 0.44, cx, cy, outer)
  v.addColorStop(0, 'rgba(0, 0, 0, 0)')
  v.addColorStop(1, `rgba(2, 4, 10, ${strength.toFixed(3)})`)
  ctx.fillStyle = v
  ctx.fillRect(0, 0, w, h)
}
