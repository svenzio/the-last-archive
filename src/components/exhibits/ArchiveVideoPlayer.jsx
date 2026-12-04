import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { narratorEngine } from '../../ai/narratorEngine'
import { useArchiveStore } from '../../store/useArchiveStore'

const LOOP_DURATION = 18
const TWO_PI = Math.PI * 2

// --- Buffers statiques pré-alloués hors boucle RAF (0 allocation par frame) ---

// 1. CRISPR-Cas9 : 22 paires de bases pré-allouées
const DNA_RUNG_COUNT = 22
const DNA_RUNGS = Array.from({ length: DNA_RUNG_COUNT }, (_, i) => ({
  idx: i,
  isTarget: i >= 9 && i <= 12,
  x: 0,
  y1: 0,
  y2: 0,
  z1: 0,
}))

// 2. ARNm : 10 protéines boucliers hexagonales pré-allouées
const SHIELD_COUNT = 10
const SHIELD_POOL = Array.from({ length: SHIELD_COUNT }, (_, i) => ({
  phaseOffset: i / SHIELD_COUNT,
  laneOffset: ((i % 5) - 2) * 0.145,
  rotDir: i % 2 === 0 ? 1 : -1,
  radiusScale: 0.86 + (i % 3) * 0.12,
}))

// 3. IA Frugale : topologie neuronale 4-6-5-3 pré-allouée (élaguée & quantifiée)
const NN_LAYER_SIZES = [4, 6, 5, 3]
const NN_NODES = []
const NN_LAYER_STARTS = []
{
  let cursor = 0
  for (let l = 0; l < NN_LAYER_SIZES.length; l += 1) {
    NN_LAYER_STARTS.push(cursor)
    const count = NN_LAYER_SIZES[l]
    const nx = 0.095 + (l / (NN_LAYER_SIZES.length - 1)) * 0.47
    for (let j = 0; j < count; j += 1) {
      const ny = 0.22 + ((j + 0.5) / count) * 0.6
      NN_NODES.push({ layer: l, nx, ny, energy: 0 })
      cursor += 1
    }
  }
}

const NN_EDGES = []
for (let l = 0; l < NN_LAYER_SIZES.length - 1; l += 1) {
  const fromStart = NN_LAYER_STARTS[l]
  const fromCount = NN_LAYER_SIZES[l]
  const toStart = NN_LAYER_STARTS[l + 1]
  const toCount = NN_LAYER_SIZES[l + 1]
  for (let a = 0; a < fromCount; a += 1) {
    for (let b = 0; b < toCount; b += 1) {
      // Élagage déterministe (~45 % d'arêtes actives basse conso, le reste en veille)
      const active = (a * 3 + b * 5 + l * 2) % 5 < 2 || a === b
      NN_EDGES.push({ from: fromStart + a, to: toStart + b, active })
    }
  }
}

const NN_ACTIVE_EDGE_INDICES = []
for (let i = 0; i < NN_EDGES.length; i += 1) {
  if (NN_EDGES[i].active) NN_ACTIVE_EDGE_INDICES.push(i)
}

const NN_PULSE_COUNT = 22
const NN_PULSES = Array.from({ length: NN_PULSE_COUNT }, (_, i) => ({
  edgeIdx: NN_ACTIVE_EDGE_INDICES[i % NN_ACTIVE_EDGE_INDICES.length],
  offset: (i * 0.37) % 1,
  speed: 0.42 + (i % 4) * 0.11,
}))

// 4. Fusion Compacte (Tokamak) : 92 particules de plasma hélicoïdales pré-allouées
const PLASMA_COUNT = 92
const PLASMA_POOL = Array.from({ length: PLASMA_COUNT }, (_, i) => ({
  u0: (i / PLASMA_COUNT) * TWO_PI,
  v0: ((i * 2.399963) % TWO_PI),
  speedU: 1.55 + (i % 5) * 0.22,
  speedV: 3.1 + (i % 7) * 0.35,
  rFrac: 0.32 + ((i * 17) % 100) / 155,
  isHot: i % 3 === 0,
}))

const COIL_COUNT = 12
const COIL_SEGMENTS = 24
const _projOut = { x: 0, y: 0, z: 0 }

// 5. Bio-Matériaux Auto-Cicatrisants : fissure principale + branches + 42 spores
const CRACK_POINTS = [
  { nx: 0.14, ny: 0.67 },
  { nx: 0.22, ny: 0.62 },
  { nx: 0.29, ny: 0.58 },
  { nx: 0.35, ny: 0.51 },
  { nx: 0.43, ny: 0.54 },
  { nx: 0.49, ny: 0.46 },
  { nx: 0.57, ny: 0.49 },
  { nx: 0.64, ny: 0.42 },
  { nx: 0.71, ny: 0.39 },
  { nx: 0.79, ny: 0.33 },
  { nx: 0.87, ny: 0.36 },
]

const CRACK_BRANCHES = [
  { fromIdx: 2, nx: 0.26, ny: 0.45 },
  { fromIdx: 4, nx: 0.46, ny: 0.67 },
  { fromIdx: 6, nx: 0.61, ny: 0.61 },
  { fromIdx: 8, nx: 0.74, ny: 0.26 },
]

const SPORE_COUNT = 40
const SPORE_POOL = Array.from({ length: SPORE_COUNT }, (_, i) => {
  const seg = Math.min(CRACK_POINTS.length - 2, Math.floor((i / SPORE_COUNT) * (CRACK_POINTS.length - 1)))
  const frac = ((i * 0.6180339) % 1)
  const p0 = CRACK_POINTS[seg]
  const p1 = CRACK_POINTS[seg + 1]
  const side = i % 2 === 0 ? 1 : -1
  const spread = 0.012 + ((i * 13) % 10) * 0.0042
  return {
    nx: p0.nx + (p1.nx - p0.nx) * frac + side * spread * 0.5,
    ny: p0.ny + (p1.ny - p0.ny) * frac + side * spread,
    segFrac: (seg + frac) / (CRACK_POINTS.length - 1),
    size: 1.5 + (i % 3) * 0.65,
  }
})

// Pré-calcul des 6 sommets unitaires d'un hexagone
const HEX_COS = new Float64Array(6)
const HEX_SIN = new Float64Array(6)
for (let k = 0; k < 6; k += 1) {
  const a = (k * Math.PI) / 3 - Math.PI / 6
  HEX_COS[k] = Math.cos(a)
  HEX_SIN[k] = Math.sin(a)
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function smoothstep(edge0, edge1, x) {
  const u = clamp01((x - edge0) / (edge1 - edge0))
  return u * u * (3 - 2 * u)
}

function formatSeconds(sec) {
  const s = Math.max(0, Math.min(LOOP_DURATION, Math.floor(sec)))
  return s < 10 ? `00:0${s}` : `00:${s}`
}

function buildScanlinePattern(ctx) {
  const tile = document.createElement('canvas')
  tile.width = 4
  tile.height = 4
  const tctx = tile.getContext('2d')
  if (!tctx) return null
  tctx.clearRect(0, 0, 4, 4)
  tctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
  tctx.fillRect(0, 0, 4, 1)
  tctx.fillStyle = 'rgba(237, 231, 220, 0.028)'
  tctx.fillRect(1, 2, 1, 1)
  tctx.fillRect(3, 3, 1, 1)
  return ctx.createPattern(tile, 'repeat')
}

function drawProjectorBackdrop(ctx, w, h, accentHex, codeLabel, phaseLabel) {
  ctx.fillStyle = '#060910'
  ctx.fillRect(0, 0, w, h)

  // Grille d'étalonnage muséale très discrète
  ctx.strokeStyle = 'rgba(237, 231, 220, 0.045)'
  ctx.lineWidth = 1
  ctx.beginPath()
  const stepX = w / 8
  const stepY = h / 5
  for (let i = 1; i < 8; i += 1) {
    const gx = Math.round(i * stepX) + 0.5
    ctx.moveTo(gx, 14)
    ctx.lineTo(gx, h - 14)
  }
  for (let j = 1; j < 5; j += 1) {
    const gy = Math.round(j * stepY) + 0.5
    ctx.moveTo(14, gy)
    ctx.lineTo(w - 14, gy)
  }
  ctx.stroke()

  // Repères de cadrage d'archive (4 coins)
  ctx.strokeStyle = accentHex
  ctx.globalAlpha = 0.55
  ctx.lineWidth = 1.25
  const m = 12
  const b = 12
  ctx.beginPath()
  ctx.moveTo(m, m + b)
  ctx.lineTo(m, m)
  ctx.lineTo(m + b, m)

  ctx.moveTo(w - m - b, m)
  ctx.lineTo(w - m, m)
  ctx.lineTo(w - m, m + b)

  ctx.moveTo(m, h - m - b)
  ctx.lineTo(m, h - m)
  ctx.lineTo(m + b, h - m)

  ctx.moveTo(w - m - b, h - m)
  ctx.lineTo(w - m, h - m)
  ctx.lineTo(w - m, h - m - b)
  ctx.stroke()
  ctx.globalAlpha = 1

  // Bandeau technique discret en haut du projecteur
  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.textBaseline = 'top'
  ctx.fillStyle = 'rgba(237, 231, 220, 0.65)'
  ctx.textAlign = 'left'
  ctx.fillText(codeLabel, 22, 18)

  ctx.fillStyle = accentHex
  ctx.textAlign = 'right'
  ctx.fillText(phaseLabel, w - 22, 18)
  ctx.textAlign = 'left'
}

// ============================================================================
// 1. CRISPR-Cas9 (2012) : Double hélice ADN 3D + Ciseaux moléculaires Cas9
// ============================================================================
function drawCrisprScene(ctx, w, h, t) {
  const cy = h * 0.53
  const amp = h * 0.215
  const startX = w * 0.11
  const spanX = w * 0.78

  const approach = smoothstep(0.6, 5.2, t)
  const cutPulse = Math.exp(-Math.pow((t - 9.0) / 0.65, 2))
  const repairProgress = smoothstep(9.2, 14.2, t)
  const depart = smoothstep(13.6, 16.8, t)

  let phaseLabel = 'CIBLAGE ARN GUIDE'
  if (t >= 7.6 && t < 10.2) phaseLabel = 'COUPURE ENDONUCLÉASE CAS9'
  else if (t >= 10.2 && t < 14.6) phaseLabel = 'RÉPARATION GÉNOMIQUE'
  else if (t >= 14.6) phaseLabel = 'SÉQUENCE STABILISÉE'

  drawProjectorBackdrop(ctx, w, h, '#14c8ff', 'PROJ. HOLO // ARC-2012-001', phaseLabel)

  // Calcule la projection 3D des 22 paires de bases sans allocation
  for (let i = 0; i < DNA_RUNG_COUNT; i += 1) {
    const r = DNA_RUNGS[i]
    const frac = i / (DNA_RUNG_COUNT - 1)
    const theta = t * 1.38 + i * 0.44
    r.x = startX + frac * spanX
    r.y1 = cy + Math.sin(theta) * amp
    r.y2 = cy - Math.sin(theta) * amp
    r.z1 = Math.cos(theta)
  }

  // Barreaux (paires de bases) : rouge défectueux -> vert-menthe réparé
  for (let i = 0; i < DNA_RUNG_COUNT; i += 1) {
    const r = DNA_RUNGS[i]
    const depthAlpha = 0.28 + 0.52 * (0.5 + 0.5 * Math.abs(r.z1))
    if (r.isTarget) {
      const localRepair = clamp01((repairProgress - (i - 9) * 0.16) / 0.48)
      const cr = Math.round(240 + (78 - 240) * localRepair)
      const cg = Math.round(92 + (242 - 92) * localRepair)
      const cb = Math.round(92 + (168 - 92) * localRepair)
      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.72 + cutPulse * 0.28).toFixed(2)})`
      ctx.lineWidth = 2.6 + cutPulse * 1.4
    } else {
      ctx.strokeStyle = `rgba(102, 242, 255, ${(depthAlpha * 0.55).toFixed(2)})`
      ctx.lineWidth = 1.4
    }
    ctx.beginPath()
    ctx.moveTo(r.x, r.y1)
    ctx.lineTo(r.x, r.y2)
    ctx.stroke()
  }

  // Brins squelette A et B
  ctx.lineWidth = 2.4
  ctx.strokeStyle = 'rgba(20, 200, 255, 0.92)'
  ctx.beginPath()
  for (let i = 0; i < DNA_RUNG_COUNT; i += 1) {
    const r = DNA_RUNGS[i]
    if (i === 0) ctx.moveTo(r.x, r.y1)
    else ctx.lineTo(r.x, r.y1)
  }
  ctx.stroke()

  ctx.strokeStyle = 'rgba(237, 231, 220, 0.72)'
  ctx.beginPath()
  for (let i = 0; i < DNA_RUNG_COUNT; i += 1) {
    const r = DNA_RUNGS[i]
    if (i === 0) ctx.moveTo(r.x, r.y2)
    else ctx.lineTo(r.x, r.y2)
  }
  ctx.stroke()

  // Nucléotides aux sommets
  for (let i = 0; i < DNA_RUNG_COUNT; i += 1) {
    const r = DNA_RUNGS[i]
    const radA = 2.4 + (r.z1 > 0 ? 1.4 : 0)
    const radB = 2.4 + (r.z1 <= 0 ? 1.4 : 0)
    if (r.isTarget) {
      const localRepair = clamp01((repairProgress - (i - 9) * 0.16) / 0.48)
      ctx.fillStyle = localRepair > 0.55 ? '#5af5b4' : '#f26464'
    } else {
      ctx.fillStyle = '#66f2ff'
    }
    ctx.beginPath()
    ctx.arc(r.x, r.y1, radA, 0, TWO_PI)
    ctx.fill()

    ctx.fillStyle = r.isTarget ? (repairProgress > 0.5 ? '#5af5b4' : '#f26464') : '#ede7dc'
    ctx.beginPath()
    ctx.arc(r.x, r.y2, radB, 0, TWO_PI)
    ctx.fill()
  }

  // Ciseaux moléculaires lumineux Cas9 + anneau ARN guide
  const targetX = (DNA_RUNGS[10].x + DNA_RUNGS[11].x) * 0.5
  const scissorX = startX + (targetX - startX) * approach + (w * 0.34) * depart
  const scissorY = cy - h * 0.16 * (1 - approach) + h * 0.12 * depart
  const bladeOpen = 0.42 * (1 - smoothstep(8.2, 9.0, t)) + 0.34 * smoothstep(9.2, 10.6, t)

  // Halo ARN guide
  ctx.strokeStyle = 'rgba(20, 200, 255, 0.45)'
  ctx.lineWidth = 1.4
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(scissorX, scissorY, 28 + cutPulse * 14, 0, TWO_PI)
  ctx.stroke()
  ctx.setLineDash([])

  // Lames des ciseaux moléculaires
  const bladeLen = 30
  ctx.strokeStyle = cutPulse > 0.25 ? '#e8ffff' : '#66f2ff'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(scissorX - Math.cos(bladeOpen) * bladeLen, scissorY - Math.sin(bladeOpen) * bladeLen)
  ctx.lineTo(scissorX + Math.cos(bladeOpen) * 14, scissorY + Math.sin(bladeOpen) * 14)
  ctx.moveTo(scissorX - Math.cos(bladeOpen) * bladeLen, scissorY + Math.sin(bladeOpen) * bladeLen)
  ctx.lineTo(scissorX + Math.cos(bladeOpen) * 14, scissorY - Math.sin(bladeOpen) * 14)
  ctx.stroke()

  ctx.fillStyle = '#14c8ff'
  ctx.beginPath()
  ctx.arc(scissorX, scissorY, 3.6, 0, TWO_PI)
  ctx.fill()

  // Onde de coupure / réparation au pic
  if (cutPulse > 0.05) {
    ctx.strokeStyle = `rgba(90, 245, 180, ${(cutPulse * 0.85).toFixed(2)})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(targetX, cy, 12 + (1 - cutPulse) * 48, 0, TWO_PI)
    ctx.stroke()
  }

  // Légende de statut en bas du projecteur
  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = repairProgress > 0.65 ? '#5af5b4' : 'rgba(237, 231, 220, 0.72)'
  ctx.fillText(
    repairProgress > 0.65
      ? 'SÉQUENCE CIBLE : CORRIGÉE (+99.4 % PRÉCISION)'
      : 'SÉQUENCE CIBLE : ANOMALIE DÉTECTÉE [LOCUS 9–12]',
    22,
    h - 28,
  )
}

// ============================================================================
// 2. Vaccins à ARNm (2020) : Brin ARNm + Ribosome + Protéines boucliers
// ============================================================================
function drawMrnaScene(ctx, w, h, t) {
  const strandY = h * 0.58
  const riboX = w * 0.41
  const riboY = strandY - 4

  let phaseLabel = 'LECTURE CODONS ARNm'
  if (t >= 6 && t < 12) phaseLabel = 'TRADUCTION RIBOSOMALE'
  else if (t >= 12) phaseLabel = 'BOUCLIERS IMMUNITAIRES ACTIFS'

  drawProjectorBackdrop(ctx, w, h, '#e6a245', 'PROJ. HOLO // ARC-2020-002', phaseLabel)

  // Brin d'ARNm ondulant (gauche -> droite)
  const samples = 56
  ctx.strokeStyle = '#e6a245'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  for (let i = 0; i <= samples; i += 1) {
    const u = i / samples
    const x = w * 0.06 + u * w * 0.88
    const wave = Math.sin(u * 14 - t * 2.5) * 11 + Math.cos(u * 6 - t * 1.2) * 4
    const y = strandY + wave
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  // Barres de codons (nucléotides qui défilent à travers le ribosome)
  const codonCount = 26
  const flowShift = (t * 0.14) % (1 / codonCount)
  for (let i = 0; i < codonCount; i += 1) {
    const u = i / codonCount + flowShift
    if (u > 1) continue
    const x = w * 0.06 + u * w * 0.88
    const wave = Math.sin(u * 14 - t * 2.5) * 11 + Math.cos(u * 6 - t * 1.2) * 4
    const y = strandY + wave
    const nearRibo = Math.abs(x - riboX) < 34
    ctx.strokeStyle = nearRibo
      ? '#fff0c8'
      : i % 3 === 0
        ? 'rgba(255, 212, 138, 0.78)'
        : 'rgba(102, 242, 255, 0.45)'
    ctx.lineWidth = nearRibo ? 2.2 : 1.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y - (i % 2 === 0 ? 11 : 8))
    ctx.stroke()
  }

  // Ribosome bicomposant (grande & petite sous-unités)
  const pulse = 1 + Math.sin(t * 4.2) * 0.035
  const rw = 46 * pulse
  const rh = 34 * pulse

  // Halo d'activation interne
  ctx.fillStyle = 'rgba(230, 162, 69, 0.14)'
  ctx.beginPath()
  ctx.ellipse(riboX, riboY - 6, rw * 1.25, rh * 1.15, 0, 0, TWO_PI)
  ctx.fill()

  // Grande sous-unité supérieure
  ctx.fillStyle = 'rgba(18, 24, 34, 0.92)'
  ctx.strokeStyle = '#ffd48a'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.ellipse(riboX, riboY - 17, rw, rh * 0.72, 0, Math.PI, TWO_PI)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Petite sous-unité inférieure
  ctx.strokeStyle = 'rgba(230, 162, 69, 0.75)'
  ctx.beginPath()
  ctx.ellipse(riboX, riboY + 13, rw * 0.8, rh * 0.46, 0, 0, Math.PI)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Protéines boucliers hexagonales synthétisées émergeant du ribosome
  for (let i = 0; i < SHIELD_COUNT; i += 1) {
    const s = SHIELD_POOL[i]
    const prog = (t / 7.5 + s.phaseOffset) % 1
    const easeOut = 1 - Math.pow(1 - prog, 2)
    const sx = riboX + 26 + easeOut * (w * 0.46)
    const sy =
      riboY -
      22 -
      Math.sin(prog * Math.PI * 0.85) * (h * 0.24) +
      s.laneOffset * h * easeOut
    const rad = (7 + smoothstep(0, 0.35, prog) * 12) * s.radiusScale
    const alpha = smoothstep(0, 0.12, prog) * (1 - smoothstep(0.84, 1, prog))
    const rot = t * 0.5 * s.rotDir + i

    // Dessin de l'hexagone bouclier
    ctx.strokeStyle = `rgba(102, 242, 255, ${(alpha * 0.88).toFixed(2)})`
    ctx.fillStyle = `rgba(230, 162, 69, ${(alpha * 0.18).toFixed(2)})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let k = 0; k < 6; k += 1) {
      const ca = HEX_COS[k] * Math.cos(rot) - HEX_SIN[k] * Math.sin(rot)
      const sa = HEX_COS[k] * Math.sin(rot) + HEX_SIN[k] * Math.cos(rot)
      const vx = sx + ca * rad
      const vy = sy + sa * rad
      if (k === 0) ctx.moveTo(vx, vy)
      else ctx.lineTo(vx, vy)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Cœur hexagonal interne
    ctx.strokeStyle = `rgba(255, 212, 138, ${(alpha * 0.65).toFixed(2)})`
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let k = 0; k < 6; k += 1) {
      const ca = HEX_COS[k] * Math.cos(rot) - HEX_SIN[k] * Math.sin(rot)
      const sa = HEX_COS[k] * Math.sin(rot) + HEX_SIN[k] * Math.cos(rot)
      const vx = sx + ca * rad * 0.48
      const vy = sy + sa * rad * 0.48
      if (k === 0) ctx.moveTo(vx, vy)
      else ctx.lineTo(vx, vy)
    }
    ctx.closePath()
    ctx.stroke()
  }

  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = 'rgba(237, 231, 220, 0.74)'
  ctx.fillText('RIBOSOME CELLULAIRE -> SYNTHÈSE DE BOUCLIERS ANTIGÉNIQUES', 22, h - 28)
}

// ============================================================================
// 3. IA Frugale & Open-Source (2026) : Réseau élagué + "< 15 Ko · 0 W Cloud"
// ============================================================================
function drawFrugalAiScene(ctx, w, h, t) {
  drawProjectorBackdrop(
    ctx,
    w,
    h,
    '#2cd997',
    'PROJ. HOLO // ARC-2026-003',
    'INFÉRENCE LOCALE · INT4',
  )

  // Réinitialise l'énergie des neurones (zéro allocation)
  for (let i = 0; i < NN_NODES.length; i += 1) {
    NN_NODES[i].energy = 0.15
  }

  // Arêtes (élaguées en gris très discret, actives en vert-menthe)
  for (let i = 0; i < NN_EDGES.length; i += 1) {
    const e = NN_EDGES[i]
    const n0 = NN_NODES[e.from]
    const n1 = NN_NODES[e.to]
    ctx.strokeStyle = e.active ? 'rgba(44, 217, 151, 0.28)' : 'rgba(237, 231, 220, 0.05)'
    ctx.lineWidth = e.active ? 1.2 : 0.8
    ctx.beginPath()
    ctx.moveTo(n0.nx * w, n0.ny * h)
    ctx.lineTo(n1.nx * w, n1.ny * h)
    ctx.stroke()
  }

  // Impulsions vertes basse consommation (déterministes en fonction de t)
  for (let i = 0; i < NN_PULSE_COUNT; i += 1) {
    const p = NN_PULSES[i]
    const prog = (t * p.speed + p.offset) % 1
    const e = NN_EDGES[p.edgeIdx]
    const n0 = NN_NODES[e.from]
    const n1 = NN_NODES[e.to]

    const px = (n0.nx + (n1.nx - n0.nx) * prog) * w
    const py = (n0.ny + (n1.ny - n0.ny) * prog) * h

    if (prog > 0.78) {
      const boost = (prog - 0.78) / 0.22
      if (n1.energy < 0.15 + boost * 0.85) n1.energy = 0.15 + boost * 0.85
    }
    if (prog < 0.22) {
      const boost = 1 - prog / 0.22
      if (n0.energy < 0.15 + boost * 0.75) n0.energy = 0.15 + boost * 0.75
    }

    // Traînée courte d'impulsion
    const tailProg = Math.max(0, prog - 0.14)
    const tx = (n0.nx + (n1.nx - n0.nx) * tailProg) * w
    const ty = (n0.ny + (n1.ny - n0.ny) * tailProg) * h

    ctx.strokeStyle = 'rgba(138, 255, 209, 0.75)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.lineTo(px, py)
    ctx.stroke()

    ctx.fillStyle = '#c8ffea'
    ctx.beginPath()
    ctx.arc(px, py, 2.7, 0, TWO_PI)
    ctx.fill()
  }

  // Neurones
  for (let i = 0; i < NN_NODES.length; i += 1) {
    const n = NN_NODES[i]
    const x = n.nx * w
    const y = n.ny * h
    const r = 4.6 + n.energy * 2.4

    ctx.fillStyle = `rgba(44, 217, 151, ${(0.12 + n.energy * 0.34).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(x, y, r + 4.5, 0, TWO_PI)
    ctx.fill()

    ctx.fillStyle = '#0a1218'
    ctx.strokeStyle = n.energy > 0.5 ? '#8affd1' : '#2cd997'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TWO_PI)
    ctx.fill()
    ctx.stroke()
  }

  // Panneau de compteur d'efficacité en surimpression (< 15 Ko · 0 W Cloud)
  const boxW = Math.min(200, w * 0.34)
  const boxH = 88
  const bx = w - boxW - 22
  const by = h * 0.5 - boxH * 0.5
  ctx.fillStyle = 'rgba(9, 13, 19, 0.88)'
  ctx.strokeStyle = 'rgba(44, 217, 151, 0.55)'
  ctx.lineWidth = 1
  ctx.fillRect(bx, by, boxW, boxH)
  ctx.strokeRect(bx, by, boxW, boxH)

  ctx.font = '500 9px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = 'rgba(157, 164, 176, 0.9)'
  ctx.fillText('TÉLÉMÉTRIE FRUGALE', bx + 12, by + 12)

  ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = '#8affd1'
  ctx.fillText('< 15 Ko · 0 W Cloud', bx + 12, by + 30)

  // Mini courbe d'efficience énergétique stable
  ctx.strokeStyle = '#2cd997'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  for (let s = 0; s <= 24; s += 1) {
    const gx = bx + 12 + (s / 24) * (boxW - 24)
    const gy = by + 63 + Math.sin(s * 0.55 - t * 3.8) * 3.2
    if (s === 0) ctx.moveTo(gx, gy)
    else ctx.lineTo(gx, gy)
  }
  ctx.stroke()

  ctx.font = '500 9px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = 'rgba(237, 231, 220, 0.65)'
  ctx.fillText('POIDS OUVERTS · 100 % OFFLINE', bx + 12, by + 72)

  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = 'rgba(138, 255, 209, 0.78)'
  ctx.fillText('ÉLAGAGE 55 % · LATENCE < 1 MS · ZÉRO DATACENTER', 22, h - 28)
}

// ============================================================================
// 4. Fusion Compacte (2035) : Tore magnétique (Tokamak) + Plasma haute vitesse
// ============================================================================
function projectTorusPoint(u, v, majorR, minorR, cx, cy, cosTilt, sinTilt) {
  const ringR = majorR + minorR * Math.cos(v)
  const x3 = ringR * Math.cos(u)
  const y3 = minorR * Math.sin(v)
  const z3 = ringR * Math.sin(u)

  const ry = y3 * cosTilt - z3 * sinTilt
  const rz = y3 * sinTilt + z3 * cosTilt
  const persp = 520 / (520 + rz)

  _projOut.x = cx + x3 * persp
  _projOut.y = cy - ry * persp
  _projOut.z = rz
}

function drawFusionScene(ctx, w, h, t) {
  const cx = w * 0.5
  const cy = h * 0.53
  const majorR = Math.min(w * 0.23, h * 0.34)
  const minorR = majorR * 0.36
  const tilt = 0.48
  const cosTilt = Math.cos(tilt)
  const sinTilt = Math.sin(tilt)
  const rotU = t * 0.32

  drawProjectorBackdrop(
    ctx,
    w,
    h,
    '#4e94ff',
    'PROJ. HOLO // ARC-2035-004',
    'TOKAMAK REBCO · Q > 10',
  )

  // Anneaux de confinement arrière
  for (let c = 0; c < COIL_COUNT; c += 1) {
    const u = (c / COIL_COUNT) * TWO_PI + rotU
    if (Math.sin(u) >= 0) continue
    ctx.strokeStyle = 'rgba(78, 148, 255, 0.28)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let s = 0; s <= COIL_SEGMENTS; s += 1) {
      const v = (s / COIL_SEGMENTS) * TWO_PI
      projectTorusPoint(u, v, majorR, minorR * 1.18, cx, cy, cosTilt, sinTilt)
      if (s === 0) ctx.moveTo(_projOut.x, _projOut.y)
      else ctx.lineTo(_projOut.x, _projOut.y)
    }
    ctx.stroke()
  }

  // Flux magnétique toroïdal (halo central du plasma)
  ctx.strokeStyle = 'rgba(78, 148, 255, 0.24)'
  ctx.lineWidth = 10
  ctx.beginPath()
  for (let s = 0; s <= 48; s += 1) {
    const u = (s / 48) * TWO_PI
    projectTorusPoint(u, 0, majorR, 0, cx, cy, cosTilt, sinTilt)
    if (s === 0) ctx.moveTo(_projOut.x, _projOut.y)
    else ctx.lineTo(_projOut.x, _projOut.y)
  }
  ctx.stroke()

  // Solénoïde central supraconducteur
  const solW = majorR * 0.24
  const solH = minorR * 1.65
  ctx.fillStyle = 'rgba(13, 21, 35, 0.94)'
  ctx.strokeStyle = 'rgba(158, 197, 255, 0.65)'
  ctx.lineWidth = 1.4
  ctx.fillRect(cx - solW * 0.5, cy - solH * 0.5, solW, solH)
  ctx.strokeRect(cx - solW * 0.5, cy - solH * 0.5, solW, solH)

  // Particules de plasma en orbite hélicoïdale haute vitesse
  for (let i = 0; i < PLASMA_COUNT; i += 1) {
    const p = PLASMA_POOL[i]
    const uNow = p.u0 + t * p.speedU
    const vNow = p.v0 + t * p.speedV
    const r = minorR * p.rFrac

    projectTorusPoint(uNow - 0.14, vNow - 0.28, majorR, r, cx, cy, cosTilt, sinTilt)
    const tx = _projOut.x
    const ty = _projOut.y

    projectTorusPoint(uNow, vNow, majorR, r, cx, cy, cosTilt, sinTilt)
    const px = _projOut.x
    const py = _projOut.y
    const depth = clamp01(0.5 + _projOut.z / (majorR * 2.4))
    const alpha = 0.24 + depth * 0.72

    ctx.strokeStyle = p.isHot
      ? `rgba(218, 246, 255, ${alpha.toFixed(2)})`
      : `rgba(78, 148, 255, ${alpha.toFixed(2)})`
    ctx.lineWidth = p.isHot ? 1.8 : 1.3
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.lineTo(px, py)
    ctx.stroke()

    ctx.fillStyle = p.isHot ? '#e8fbff' : '#9ec5ff'
    ctx.beginPath()
    ctx.arc(px, py, 1.3 + depth * 1.3, 0, TWO_PI)
    ctx.fill()
  }

  // Anneaux de confinement avant (supraconducteurs REBCO)
  for (let c = 0; c < COIL_COUNT; c += 1) {
    const u = (c / COIL_COUNT) * TWO_PI + rotU
    if (Math.sin(u) < 0) continue
    ctx.strokeStyle = 'rgba(158, 197, 255, 0.72)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let s = 0; s <= COIL_SEGMENTS; s += 1) {
      const v = (s / COIL_SEGMENTS) * TWO_PI
      projectTorusPoint(u, v, majorR, minorR * 1.18, cx, cy, cosTilt, sinTilt)
      if (s === 0) ctx.moveTo(_projOut.x, _projOut.y)
      else ctx.lineTo(_projOut.x, _projOut.y)
    }
    ctx.stroke()
  }

  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = 'rgba(158, 197, 255, 0.85)'
  ctx.fillText('CONFINEMENT MAGNÉTIQUE 150 MK · STOCKAGE SOLIDE SODIUM', 22, h - 28)
}

// ============================================================================
// 5. Bio-Matériaux Auto-Cicatrisants (2044) : Grille organique + Cicatrisation
// ============================================================================
function drawBioMaterialsScene(ctx, w, h, t) {
  const crackOpen = smoothstep(0.4, 4.8, t)
  const healProgress = smoothstep(5.6, 14.8, t)
  const residualCrack = crackOpen * (1 - healProgress)

  let phaseLabel = 'PROPAGATION MICRO-FISSURE'
  if (t >= 5.2 && t < 14.8) phaseLabel = 'MINÉRALISATION BIO-SPORES'
  else if (t >= 14.8) phaseLabel = 'STRUCTURE RÉGÉNÉRÉE · CO₂ CAPTÉ'

  drawProjectorBackdrop(ctx, w, h, '#f07b5c', 'PROJ. HOLO // ARC-2044-005', phaseLabel)

  // Grille architecturale organique (alvéoles hexagonales de bio-béton)
  const hexR = Math.max(18, Math.min(28, w * 0.045))
  const dx = hexR * 1.732
  const dy = hexR * 1.5
  const cols = Math.ceil(w / dx) + 1
  const rows = Math.ceil(h / dy) + 1

  ctx.strokeStyle = 'rgba(237, 231, 220, 0.12)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let row = 1; row < rows - 1; row += 1) {
    const cy = row * dy
    const xOffset = row % 2 === 0 ? 0 : dx * 0.5
    for (let col = 1; col < cols - 1; col += 1) {
      const cx = col * dx + xOffset
      if (cx < 20 || cx > w - 20 || cy < 32 || cy > h - 32) continue
      for (let k = 0; k < 6; k += 1) {
        const vx = cx + HEX_COS[k] * (hexR * 0.92)
        const vy = cy + HEX_SIN[k] * (hexR * 0.92)
        if (k === 0) ctx.moveTo(vx, vy)
        else ctx.lineTo(vx, vy)
      }
      ctx.closePath()
    }
  }
  ctx.stroke()

  // Fissure ambre principale + régénération progressive segment par segment
  const segCount = CRACK_POINTS.length - 1
  const activeSegments = crackOpen * segCount

  for (let i = 0; i < segCount; i += 1) {
    const segAppear = clamp01(activeSegments - i)
    if (segAppear <= 0) continue

    const p0 = CRACK_POINTS[i]
    const p1 = CRACK_POINTS[i + 1]
    const x0 = p0.nx * w
    const y0 = p0.ny * h
    const x1 = x0 + (p1.nx * w - x0) * segAppear
    const y1 = y0 + (p1.ny * h - y0) * segAppear

    // Cicatrisation progressive des extrémités vers le centre
    const distFromCenter = Math.abs((i + 0.5) / segCount - 0.5) * 2
    const localHeal = clamp01((healProgress * 1.35 - (1 - distFromCenter) * 0.35) / 0.85)
    const openFactor = 1 - localHeal

    if (openFactor > 0.04) {
      // Halo ambre de contrainte
      ctx.strokeStyle = `rgba(240, 123, 92, ${(openFactor * 0.36).toFixed(2)})`
      ctx.lineWidth = 4 + openFactor * 6
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()

      // Fissure centrale ambre vif
      ctx.strokeStyle = `rgba(255, 181, 120, ${(0.45 + openFactor * 0.55).toFixed(2)})`
      ctx.lineWidth = 1.2 + openFactor * 2.6
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }

    // Suture minérale vert-menthe / pierre régénérée
    if (localHeal > 0.05) {
      const sutureAlpha = localHeal * (0.85 - smoothstep(14.8, 17.6, t) * 0.45)
      ctx.strokeStyle = `rgba(124, 232, 184, ${sutureAlpha.toFixed(2)})`
      ctx.lineWidth = 1.4 + (1 - localHeal) * 1.6
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }
  }

  // Micro-fissures secondaires
  for (let b = 0; b < CRACK_BRANCHES.length; b += 1) {
    const br = CRACK_BRANCHES[b]
    const anchor = CRACK_POINTS[br.fromIdx]
    const appear = clamp01(activeSegments - br.fromIdx)
    if (appear <= 0) continue
    const x0 = anchor.nx * w
    const y0 = anchor.ny * h
    const x1 = x0 + (br.nx * w - x0) * appear
    const y1 = y0 + (br.ny * h - y0) * appear

    ctx.strokeStyle =
      healProgress > 0.5
        ? `rgba(124, 232, 184, ${(0.55 - smoothstep(15, 18, t) * 0.35).toFixed(2)})`
        : `rgba(240, 146, 92, ${(0.75 * (1 - healProgress * 0.6)).toFixed(2)})`
    ctx.lineWidth = 1.2 + residualCrack * 1.4
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }

  // Bio-spores bactériennes minéralisatrices activées pendant la cicatrisation
  if (healProgress > 0.02 && healProgress < 0.98) {
    const sporeVisibility = smoothstep(0.02, 0.2, healProgress) * (1 - smoothstep(0.8, 0.98, healProgress))
    for (let i = 0; i < SPORE_COUNT; i += 1) {
      const sp = SPORE_POOL[i]
      const pulse = 0.5 + 0.5 * Math.sin(t * 5.2 + i * 0.9)
      const alpha = sporeVisibility * (0.35 + pulse * 0.65)
      ctx.fillStyle = `rgba(124, 232, 184, ${alpha.toFixed(2)})`
      ctx.beginPath()
      ctx.arc(sp.nx * w, sp.ny * h, sp.size * (0.85 + pulse * 0.4), 0, TWO_PI)
      ctx.fill()
    }
  }

  const integrityPct = Math.round(100 - residualCrack * 34)
  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'
  ctx.fillStyle = healProgress > 0.7 ? '#7ce8b8' : '#ffb59e'
  ctx.fillText(`INTÉGRITÉ STRUCTURELLE : ${integrityPct} % · CALCITE BIO-ACTIVE`, 22, h - 28)
}

function renderExhibitFrame(ctx, w, h, exhibitId, t, scanlinePattern) {
  switch (exhibitId) {
    case 'ARC-2028-001':
    case 'ARC-2042-006':
      drawFrugalAiScene(ctx, w, h, t)
      break
    case 'ARC-2035-002':
    case 'ARC-2046-008':
      drawFusionScene(ctx, w, h, t)
      break
    case 'ARC-2041-005':
      drawMrnaScene(ctx, w, h, t)
      break
    case 'ARC-2038-003':
    case 'ARC-2039-004':
    case 'ARC-2044-007':
      drawBioMaterialsScene(ctx, w, h, t)
      break
    default:
      drawCrisprScene(ctx, w, h, t)
      break
  }

  // Grain & scanlines d'archive discrets (motif pré-calculé, 0 allocation)
  if (scanlinePattern) {
    ctx.fillStyle = scanlinePattern
    ctx.fillRect(0, 0, w, h)
  }
}

export function ArchiveVideoPlayer({ exhibit }) {
  const scrubberId = useId()
  const canvasRef = useRef(null)
  const scrubberRef = useRef(null)
  const fillRef = useRef(null)
  const timecodeRef = useRef(null)
  const patternRef = useRef(null)
  const timeRef = useRef(0)
  const lastSecRef = useRef(-1)
  const isPlayingRef = useRef(true)
  const mountedRef = useRef(true)

  const [isPlaying, setIsPlaying] = useState(true)
  const [isVoiceActive, setIsVoiceActive] = useState(false)
  const isMuted = useArchiveStore((state) => state.isMuted)

  const exhibitId = exhibit?.id ?? 'ARC-2028-001'
  const accentColor = exhibit?.accentColor ?? '#14c8ff'

  const syncTimeDom = useCallback((t) => {
    const clamped = Math.max(0, Math.min(LOOP_DURATION, t))
    if (scrubberRef.current) {
      scrubberRef.current.value = clamped.toFixed(2)
    }
    if (fillRef.current) {
      fillRef.current.style.transform = `scaleX(${(clamped / LOOP_DURATION).toFixed(4)})`
    }
    const wholeSec = Math.floor(clamped)
    if (wholeSec !== lastSecRef.current) {
      lastSecRef.current = wholeSec
      if (timecodeRef.current) {
        timecodeRef.current.textContent = `${formatSeconds(wholeSec)} / 00:${LOOP_DURATION}`
      }
      if (scrubberRef.current) {
        scrubberRef.current.setAttribute(
          'aria-valuetext',
          `${wholeSec} secondes sur ${LOOP_DURATION}`,
        )
      }
    }
  }, [])

  // Synchronise le ref de lecture avec l'état bouton Play/Pause
  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Arrêt propre de la voix-off si le son global [M] est muté
  useEffect(() => {
    if (isMuted) {
      narratorEngine.stop()
    }
  }, [isMuted])

  // Boucle 60 FPS pure Canvas 2D + nettoyage strict au démontage / changement d'archive
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    timeRef.current = 0
    lastSecRef.current = -1
    if (!patternRef.current) {
      patternRef.current = buildScanlinePattern(ctx)
    }

    let cssW = 560
    let cssH = 315

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = Math.max(320, Math.round(rect.width || 560))
      cssH = Math.max(180, Math.round(rect.height || 315))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(cssW * dpr)
      canvas.height = Math.floor(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderExhibitFrame(ctx, cssW, cssH, exhibitId, timeRef.current, patternRef.current)
    }

    syncCanvasSize()
    syncTimeDom(0)

    let resizeObserver = null
    if (typeof window.ResizeObserver === 'function') {
      resizeObserver = new window.ResizeObserver(syncCanvasSize)
      resizeObserver.observe(canvas)
    } else {
      window.addEventListener('resize', syncCanvasSize)
    }

    let rafId = 0
    let lastNow = performance.now()

    const tick = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      if (isPlayingRef.current) {
        timeRef.current = (timeRef.current + dt) % LOOP_DURATION
        syncTimeDom(timeRef.current)
        renderExhibitFrame(ctx, cssW, cssH, exhibitId, timeRef.current, patternRef.current)
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      narratorEngine.stop()
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', syncCanvasSize)
      }
    }
  }, [exhibitId, syncTimeDom])

  const handleTogglePlay = () => {
    setIsPlaying((prev) => !prev)
  }

  const handleScrub = (event) => {
    const nextTime = Number(event.target.value)
    if (!Number.isFinite(nextTime)) return
    timeRef.current = nextTime
    syncTimeDom(nextTime)

    // Redessine immédiatement même si le lecteur est en pause
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const cssW = Math.max(320, Math.round(rect.width || 560))
    const cssH = Math.max(180, Math.round(rect.height || 315))
    renderExhibitFrame(ctx, cssW, cssH, exhibitId, nextTime, patternRef.current)
  }

  const handleToggleVoice = () => {
    if (isMuted) return
    if (isVoiceActive) {
      narratorEngine.stop()
      setIsVoiceActive(false)
      return
    }

    const narration = [
      `${exhibit.title}, ${exhibit.year}.`,
      exhibit.description || exhibit.summary || '',
      exhibit.humanImpact ? `Impact sur l'humanité : ${exhibit.humanImpact}` : '',
    ]
      .filter(Boolean)
      .join(' ')

    setIsVoiceActive(true)
    const started = narratorEngine.speak(narration, {
      onEnd: () => {
        if (mountedRef.current) {
          setIsVoiceActive(false)
        }
      },
    })
    if (!started) {
      setIsVoiceActive(false)
    }
  }

  return (
    <figure
      className="holo-player"
      style={{ '--holo-accent': accentColor }}
      aria-label={`Projection holographique scientifique : ${exhibit.title}`}
    >
      <div className="holo-player__viewport">
        <canvas
          ref={canvasRef}
          className="holo-player__canvas"
          role="img"
          aria-label={`Simulation visuelle 60 images par seconde de ${exhibit.title}`}
        />
        <div className="holo-player__vignette" aria-hidden="true" />
      </div>

      <figcaption className="holo-player__controls">
        <button
          type="button"
          className="holo-player__btn"
          data-playing={isPlaying ? 'true' : 'false'}
          onClick={handleTogglePlay}
        >
          {isPlaying ? (
            <svg className="holo-player__icon" viewBox="0 0 12 12" aria-hidden="true">
              <rect x="2" y="1.5" width="3" height="9" fill="currentColor" />
              <rect x="7" y="1.5" width="3" height="9" fill="currentColor" />
            </svg>
          ) : (
            <svg className="holo-player__icon" viewBox="0 0 12 12" aria-hidden="true">
              <polygon points="2.5,1.5 10.5,6 2.5,10.5" fill="currentColor" />
            </svg>
          )}
          <span>{isPlaying ? 'PAUSE' : 'LIRE'}</span>
        </button>

        <div className="holo-player__timeline">
          <label htmlFor={scrubberId} className="visually-hidden">
            Position dans la séquence holographique
          </label>
          <div className="holo-player__track" aria-hidden="true">
            <div ref={fillRef} className="holo-player__track-fill" />
          </div>
          <input
            id={scrubberId}
            ref={scrubberRef}
            type="range"
            className="holo-player__scrubber"
            min={0}
            max={LOOP_DURATION}
            step={0.1}
            defaultValue={0}
            onChange={handleScrub}
          />
        </div>

        <span ref={timecodeRef} className="holo-player__timecode" aria-live="off">
          00:00 / 00:18
        </span>

        <button
          type="button"
          className={`holo-player__btn holo-player__btn--voice ${
            isVoiceActive ? 'holo-player__btn--active' : ''
          }`}
          aria-pressed={isVoiceActive}
          aria-disabled={isMuted || undefined}
          onClick={handleToggleVoice}
        >
          <svg className="holo-player__icon" viewBox="0 0 14 14" aria-hidden="true">
            <polygon points="2,5 5,5 8.5,2.2 8.5,11.8 5,9 2,9" fill="currentColor" />
            <path
              d="M10.5 4.4 C12 5.4 12 8.6 10.5 9.6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
          <span>{isMuted ? 'VOIX OS · MUET' : isVoiceActive ? 'VOIX OS · ON' : 'VOIX OS'}</span>
        </button>
      </figcaption>
    </figure>
  )
}
