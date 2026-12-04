import {
  ACT1_IDE_LINES,
  ACT1_PROMPT,
  CITY_BOKEH,
  CODE_3D_TOKENS,
  CORRIDOR_STARS,
  GLITCH_STRIPS,
  LAB_MOTES,
  LIGHTNING_BOLTS,
  LILLE_SKYLINE,
  NEURAL_NODES,
  RAIN_STREAKS,
  SPIDER_CRACKS,
  WINDOW_DROPS,
  clamp,
  drawAnamorphicFlare,
  drawCinemaVignette,
  lerp,
  smoothstep,
} from './cinemaPools'

// ---------------- ACTE I : LILLE, 3 DÉCEMBRE 2026, 16H39 (0 -> 9 s) ----------------

export function renderAct1(ctx, w, h, t) {
  const cx = w * 0.5
  const cy = h * 0.5

  // Travelling avant continu vers le terminal (zoom = 1.0 -> 1.08 autour du centre)
  const zoom = 1.0 + 0.08 * Math.min(1, t / 9)
  const zoomIn = smoothstep(1.2, 8.8, t)
  const camBreathX = Math.sin(t * 0.62) * 6 + Math.cos(t * 1.12) * 2.5
  const camBreathY = Math.cos(t * 0.52) * 4.5
  const dollyScale = lerp(1.0, 1.1, zoomIn)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(zoom, zoom)
  ctx.translate(-cx, -cy)

  // 1. ARRIÈRE-PLAN ATMOSPHÉRIQUE : Crépuscule pluvieux sur Lille vu par la grande baie vitrée du labo
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h)
  skyGrad.addColorStop(0, '#040814')
  skyGrad.addColorStop(0.36, '#0d1c33')
  skyGrad.addColorStop(0.66, '#1a2a42')
  skyGrad.addColorStop(1, '#060a12')
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.translate(cx + camBreathX * 0.35, cy + camBreathY * 0.35)
  ctx.scale(lerp(1.0, 1.08, zoomIn), lerp(1.0, 1.08, zoomIn))
  ctx.translate(-cx, -cy)

  // Lueur urbaine sodium & cyan à travers la brume de pluie lilloise
  const cityGlowL = ctx.createRadialGradient(w * 0.18, h * 0.58, 12, w * 0.18, h * 0.58, w * 0.42)
  cityGlowL.addColorStop(0, 'rgba(245, 158, 11, 0.24)')
  cityGlowL.addColorStop(0.5, 'rgba(14, 116, 144, 0.14)')
  cityGlowL.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = cityGlowL
  ctx.fillRect(0, 0, w, h)

  const cityGlowR = ctx.createRadialGradient(w * 0.84, h * 0.52, 12, w * 0.84, h * 0.52, w * 0.36)
  cityGlowR.addColorStop(0, 'rgba(34, 211, 238, 0.2)')
  cityGlowR.addColorStop(0.55, 'rgba(225, 29, 72, 0.08)')
  cityGlowR.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = cityGlowR
  ctx.fillRect(0, 0, w, h)

  // Silhouettes architecturales de Lille + Beffroi éclairé + fenêtres chaudes lointaines
  const cityFloorY = h * 0.72
  for (let i = 0; i < LILLE_SKYLINE.length; i += 1) {
    const b = LILLE_SKYLINE[i]
    const bx = b.x * w
    const bw = b.w * w
    const bh = b.h * h
    const by = cityFloorY - bh
    ctx.fillStyle = 'rgba(7, 13, 24, 0.92)'
    ctx.fillRect(bx, by, bw, bh)

    // Petites fenêtres urbaines chaudes dans les immeubles lointains
    ctx.fillStyle = i % 3 === 0 ? 'rgba(125, 211, 252, 0.22)' : 'rgba(251, 191, 36, 0.24)'
    for (let r = 0; r < b.litRows; r += 1) {
      const wy = by + 12 + r * 14
      if (wy < cityFloorY - 12) {
        ctx.fillRect(bx + bw * 0.22, wy, bw * 0.18, 4)
        ctx.fillRect(bx + bw * 0.58, wy, bw * 0.2, 4)
      }
    }

    if (b.isBelfry) {
      // Silhouette reconnaissable du Beffroi de Lille + balise lumineuse au sommet
      ctx.fillStyle = 'rgba(7, 13, 24, 0.94)'
      ctx.beginPath()
      ctx.moveTo(bx + bw * 0.14, by)
      ctx.lineTo(bx + bw * 0.5, by - h * 0.085)
      ctx.lineTo(bx + bw * 0.86, by)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = 'rgba(251, 191, 36, 0.72)'
      ctx.beginPath()
      ctx.arc(bx + bw * 0.5, by - h * 0.055, 3.2, 0, Math.PI * 2)
      ctx.fill()
      drawAnamorphicFlare(ctx, bx + bw * 0.5, by - h * 0.055, 26, 0.35, 'gold')
    }
  }

  // 34 disques bokeh néon flous derrière la baie vitrée (profondeur de champ optique)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < CITY_BOKEH.length; i += 1) {
    const bk = CITY_BOKEH[i]
    const bx = bk.x * w
    const by = bk.y * h
    const br = bk.r * Math.min(w, h) * (0.9 + 0.14 * Math.sin(t * bk.pulseSpeed + bk.phase))
    const grad = ctx.createRadialGradient(bx, by, br * 0.12, bx, by, br)
    if (bk.tone === 'amber') {
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.24)')
      grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.13)')
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)')
    } else if (bk.tone === 'crimson') {
      grad.addColorStop(0, 'rgba(251, 113, 133, 0.18)')
      grad.addColorStop(0.75, 'rgba(225, 29, 72, 0.1)')
      grad.addColorStop(1, 'rgba(225, 29, 72, 0)')
    } else {
      grad.addColorStop(0, 'rgba(56, 224, 255, 0.22)')
      grad.addColorStop(0.7, 'rgba(14, 165, 233, 0.12)')
      grad.addColorStop(1, 'rgba(14, 165, 233, 0)')
    }
    ctx.fillStyle = grad
    ctx.fillRect(bx - br, by - br, br * 2, br * 2)
  }
  ctx.restore()

  // 110 filets de pluie nocturne obliques en double parallaxe
  ctx.lineCap = 'round'
  for (let i = 0; i < RAIN_STREAKS.length; i += 1) {
    const r = RAIN_STREAKS[i]
    const rx = ((r.x + t * 0.095 * r.depth) % 1.15 - 0.075) * w
    const ry = ((r.y + t * r.speed * (0.68 + r.depth * 0.6)) % 1.12 - 0.06) * h
    const dy = r.len * h
    const dx = -dy * 0.22
    ctx.strokeStyle =
      i % 4 === 0
        ? `rgba(125, 211, 252, ${(r.alpha * 0.95).toFixed(3)})`
        : i % 5 === 0
          ? `rgba(251, 191, 36, ${(r.alpha * 0.72).toFixed(3)})`
          : `rgba(203, 213, 225, ${(r.alpha * 0.76).toFixed(3)})`
    ctx.lineWidth = 0.75 + r.depth * 0.85
    ctx.beginPath()
    ctx.moveTo(rx, ry)
    ctx.lineTo(rx + dx, ry + dy)
    ctx.stroke()
  }

  // Montants de la grande baie vitrée du labo + rayons lumineux volumétriques
  ctx.fillStyle = 'rgba(4, 7, 14, 0.78)'
  ctx.fillRect(w * 0.16, 0, 14, h)
  ctx.fillRect(w * 0.83, 0, 14, h)
  ctx.fillRect(0, h * 0.68, w, 8)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const beamGrad = ctx.createLinearGradient(w * 0.06, 0, w * 0.62, h * 0.82)
  beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.11)')
  beamGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.055)')
  beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = beamGrad
  ctx.beginPath()
  ctx.moveTo(w * 0.02, 0)
  ctx.lineTo(w * 0.42, 0)
  ctx.lineTo(w * 0.86, h)
  ctx.lineTo(w * 0.2, h)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.restore()

  // 2. PLAN INTERMÉDIAIRE : Bureau sombre humide de reflets + Clavier rétroéclairé + Moniteur Nuit de l'Info
  ctx.save()
  ctx.translate(cx + camBreathX, cy + camBreathY)
  ctx.scale(dollyScale, dollyScale)

  // Proportions équilibrées (56% largeur) pour laisser respirer Lille, la pluie et les reflets autour !
  const monW = Math.min(w * 0.56, 690)
  const monH = Math.min(h * 0.4, 310)
  const left = -monW * 0.5
  const top = -monH * 0.5 + 4

  // Plateau du bureau + reflets lumineux du terminal et de la ville pluvieuse
  const deskY = top + monH + 26
  const deskGrad = ctx.createLinearGradient(0, deskY, 0, h * 0.65)
  deskGrad.addColorStop(0, 'rgba(10, 16, 28, 0.94)')
  deskGrad.addColorStop(1, 'rgba(3, 5, 10, 0.99)')
  ctx.fillStyle = deskGrad
  ctx.fillRect(-w, deskY, w * 2, h)
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.18)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-w, deskY)
  ctx.lineTo(w, deskY)
  ctx.stroke()

  // Reflet réaliste cyan & ambre sur le plateau sombre du labo
  const deskRefl = ctx.createRadialGradient(0, deskY + 24, 16, 0, deskY + 34, monW * 0.68)
  deskRefl.addColorStop(0, 'rgba(34, 211, 238, 0.3)')
  deskRefl.addColorStop(0.45, 'rgba(245, 158, 11, 0.11)')
  deskRefl.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = deskRefl
  ctx.fillRect(-monW * 0.75, deskY, monW * 1.5, 160)

  // Pied aluminium brossé + clavier mécanique rétroéclairé en perspective sur le bureau
  ctx.fillStyle = '#0d1422'
  ctx.fillRect(-24, top + monH + 4, 48, 24)
  ctx.fillStyle = '#182336'
  ctx.fillRect(-88, deskY - 2, 176, 5)

  // Silhouette trapézoïdale subtile du clavier rétroéclairé
  ctx.fillStyle = 'rgba(10, 15, 25, 0.96)'
  ctx.beginPath()
  ctx.moveTo(-monW * 0.28, deskY + 18)
  ctx.lineTo(monW * 0.28, deskY + 18)
  ctx.lineTo(monW * 0.34, deskY + 46)
  ctx.lineTo(-monW * 0.34, deskY + 46)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(56, 224, 255, 0.32)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Halo rétro-éclairé derrière l'écran
  const tension = smoothstep(6.2, 9.0, t)
  const backGlow = ctx.createRadialGradient(0, 4, 24, 0, 4, monW * 0.78)
  backGlow.addColorStop(0, `rgba(34, 211, 238, ${(0.26 + tension * 0.24).toFixed(3)})`)
  backGlow.addColorStop(0.52, `rgba(245, 158, 11, ${(0.06 + tension * 0.14).toFixed(3)})`)
  backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = backGlow
  ctx.fillRect(-monW, -monH, monW * 2, monH * 2)

  // Châssis extérieur du moniteur
  ctx.fillStyle = '#070c16'
  ctx.fillRect(left - 9, top - 9, monW + 18, monH + 20)
  ctx.strokeStyle =
    tension > 0.3
      ? `rgba(251, 191, 36, ${(0.5 + tension * 0.45).toFixed(3)})`
      : 'rgba(103, 232, 249, 0.42)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(left - 9, top - 9, monW + 18, monH + 20)

  // Dalle OLED sombre + panneau latéral de télémétrie quantique
  ctx.fillStyle = 'rgba(7, 12, 21, 0.96)'
  ctx.fillRect(left, top, monW, monH)

  const barH = 30
  ctx.fillStyle = 'rgba(14, 22, 37, 0.98)'
  ctx.fillRect(left, top, monW, barH)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'
  ctx.beginPath()
  ctx.moveTo(left, top + barH)
  ctx.lineTo(left + monW, top + barH)
  ctx.stroke()

  const monoSize = Math.max(9.5, Math.min(12, Math.floor(monW * 0.017)))
  ctx.font = `500 ${monoSize}px "IBM Plex Mono", monospace`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#67e8f9'
  ctx.fillText('LABO-LILLE // NUIT-INFO-2026 · chronos-cli.ts', left + 14, top + barH * 0.5)

  ctx.textAlign = 'right'
  ctx.fillStyle = tension > 0.35 ? '#fbbf24' : '#94a3b8'
  ctx.fillText('03/12/2026 · 16:39:12', left + monW - 14, top + barH * 0.5)

  // Lignes de code source dans l'éditeur
  ctx.textAlign = 'left'
  const lineH = Math.max(18, monH * 0.072)
  let curY = top + barH + 20
  ctx.font = `400 ${Math.max(9, monoSize - 1)}px "IBM Plex Mono", monospace`
  for (let i = 0; i < ACT1_IDE_LINES.length; i += 1) {
    ctx.fillStyle = i === 4 ? 'rgba(103, 232, 249, 0.62)' : 'rgba(148, 163, 184, 0.44)'
    ctx.fillText(ACT1_IDE_LINES[i], left + 14, curY)
    curY += lineH
  }

  // Mini oscilloscope de cohérence temporelle dans l'angle haut-droit de l'IDE
  const oscX = left + monW - 108
  const oscY = top + barH + 26
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)'
  ctx.strokeRect(oscX, oscY - 12, 92, 28)
  ctx.strokeStyle = tension > 0.35 ? '#fbbf24' : '#38e8ff'
  ctx.lineWidth = 1.25
  ctx.beginPath()
  for (let k = 0; k <= 24; k += 1) {
    const kx = oscX + 4 + (k / 24) * 84
    const ky = oscY + 2 + Math.sin(k * 0.7 + t * (6 + tension * 14)) * (4 + tension * 5)
    if (k === 0) ctx.moveTo(kx, ky)
    else ctx.lineTo(kx, ky)
  }
  ctx.stroke()

  // Séparateur console + frappe en direct du prompt
  curY += 5
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)'
  ctx.beginPath()
  ctx.moveTo(left + 14, curY)
  ctx.lineTo(left + monW - 14, curY)
  ctx.stroke()
  curY += 24

  const typeFrac = clamp((t - 0.9) / 4.8, 0, 1)
  const chars = Math.max(1, Math.floor(typeFrac * ACT1_PROMPT.length))
  const typed = ACT1_PROMPT.slice(0, chars)
  const promptSize = Math.max(11, Math.min(14.5, Math.floor(monW * 0.02)))
  ctx.font = `600 ${promptSize}px "IBM Plex Mono", monospace`
  ctx.fillStyle = '#f0fdff'
  ctx.fillText(typed, left + 14, curY)

  // Pulsation organique douce du curseur terminal (0.5 + 0.5 * Math.sin(t * 7))
  const cursorPulse = 0.5 + 0.5 * Math.sin(t * 7)
  const tw = ctx.measureText(typed).width
  const cursorAlpha = (typeFrac < 1 ? 0.52 + cursorPulse * 0.48 : 0.18 + cursorPulse * 0.82).toFixed(3)
  ctx.fillStyle =
    tension > 0.35
      ? `rgba(251, 191, 36, ${cursorAlpha})`
      : `rgba(34, 211, 238, ${cursorAlpha})`
  ctx.fillRect(left + 18 + tw, curY - promptSize * 0.5, 8, promptSize)

  if (t >= 5.7) {
    curY += lineH * 1.2
    ctx.font = `500 ${monoSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle = '#7ce8b8'
    ctx.fillText('> [CHRONOS] INDEXATION +20 ANS : 5 PERCÉES VERROUILLÉES', left + 14, curY)
  }
  if (t >= 6.8) {
    curY += lineH * 1.05
    ctx.fillStyle = '#fbbf24'
    ctx.fillText(
      `> [ALERTE] RÉSONANCE QUANTIQUE ${(2.4 + tension * 9.8).toFixed(1)} GW — INSTABILITÉ DU PONT`,
      left + 14,
      curY,
    )
  }

  // Reflet vitré diagonal sur la dalle OLED
  const glassSheen = ctx.createLinearGradient(left, top, left + monW * 0.65, top + monH)
  glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.06)')
  glassSheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.015)')
  glassSheen.addColorStop(0.46, 'rgba(255, 255, 255, 0)')
  glassSheen.addColorStop(1, 'rgba(34, 211, 238, 0.03)')
  ctx.fillStyle = glassSheen
  ctx.fillRect(left, top, monW, monH)

  ctx.restore()

  // Reflet fantôme subtil des lignes de code cyan projeté sur la vitre pluvieuse (opacité 0.08–0.14)
  ctx.save()
  const glassReflAlpha = 0.08 + 0.06 * (0.5 + 0.5 * Math.sin(t * 2.2))
  ctx.font = '500 10px "IBM Plex Mono", monospace'
  ctx.fillStyle = `rgba(56, 224, 255, ${glassReflAlpha.toFixed(3)})`
  ctx.textAlign = 'left'
  for (let i = 0; i < ACT1_IDE_LINES.length; i += 1) {
    const ry = h * 0.24 + i * 20 + camBreathY * 1.15
    ctx.fillText(ACT1_IDE_LINES[i], w * 0.032 + camBreathX * 1.1, ry)
    ctx.fillRect(w * 0.855 + camBreathX * 1.1, ry - 4, w * (0.065 + (i % 3) * 0.022), 2.5)
  }
  ctx.restore()

  // 3. PREMIER PLAN DYNAMIQUE : Gouttes et coulures d'eau réalistes sur la vitre + poussières lumineuses
  ctx.save()
  for (let i = 0; i < WINDOW_DROPS.length; i += 1) {
    const d = WINDOW_DROPS[i]
    // Garde le cœur de l'écran lisible tout en habillant généreusement tout le pourtour
    if (d.x > 0.25 && d.x < 0.75 && d.y > 0.28 && d.y < 0.72) continue
    const dx = d.x * w + camBreathX * 1.75
    const dy = ((d.y + t * d.slideSpeed) % 1.04) * h + camBreathY * 1.75
    const dr = d.r * lerp(1.0, 1.32, zoomIn)

    if (d.trail > 0) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)'
      ctx.lineWidth = Math.max(1, dr * 0.38)
      ctx.beginPath()
      ctx.moveTo(dx, dy - d.trail)
      ctx.lineTo(dx, dy)
      ctx.stroke()
    }

    ctx.fillStyle = d.tint === 'cyan' ? 'rgba(103, 232, 249, 0.24)' : 'rgba(251, 191, 36, 0.22)'
    ctx.beginPath()
    ctx.arc(dx, dy, dr, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(244, 253, 255, 0.65)'
    ctx.beginPath()
    ctx.arc(dx - dr * 0.28, dy - dr * 0.28, dr * 0.3, 0, Math.PI * 2)
    ctx.fill()
  }

  for (let i = 0; i < LAB_MOTES.length; i += 1) {
    const m = LAB_MOTES[i]
    const mx = ((m.x + t * m.vx + 1) % 1) * w + camBreathX * 1.9
    const my = ((m.y + t * m.vy + 1) % 1) * h + camBreathY * 1.9
    const alpha = 0.16 + 0.18 * Math.sin(t * 2.1 + m.phase)
    ctx.fillStyle = `rgba(165, 243, 252, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(mx, my, m.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Estampille géographique cinéma discrète
  const stampAlpha = smoothstep(0.4, 1.3, t) * (1 - smoothstep(7.2, 8.6, t))
  if (stampAlpha > 0.01) {
    ctx.save()
    ctx.font = '500 11px "IBM Plex Mono", monospace'
    ctx.fillStyle = `rgba(186, 230, 253, ${(stampAlpha * 0.78).toFixed(3)})`
    ctx.textAlign = 'left'
    ctx.fillText("LILLE, FRANCE · 50°37'N 03°03'E · NUIT DE L'INFO 2026", 34, h * 0.815)
    ctx.restore()
  }

  if (tension > 0.45) {
    drawAnamorphicFlare(ctx, cx, cy, Math.min(w, h) * 0.26, (tension - 0.45) * 0.55, 'cyan')
  }
  ctx.restore()
  drawCinemaVignette(ctx, w, h, 0.54)
}

// ---------------- ACTE II : LA SINGULARITÉ DU PROMPT (9 -> 17 s) ----------------

export function renderAct2(ctx, w, h, t) {
  const lt = t - 9.0 // 0 -> 8.0 s
  const localT = clamp(lt / 8.0, 0, 1)
  const cx = w * 0.5
  const cy = h * 0.5
  const maxR = Math.hypot(cx, cy)

  const surge = smoothstep(0.0, 4.8, lt)
  const crackProg = smoothstep(1.6, 5.0, lt)
  const wormholeProg = smoothstep(4.4, 8.0, lt)

  // Camera shake progressif (amp = localT^2 * 7) synchronisé à cinema-braam.mp3
  const shakeAmp = 0.8 + localT * localT * 7 + wormholeProg * 3.5
  const shakeX = Math.sin(t * 63.0) * shakeAmp + Math.cos(t * 107.0) * shakeAmp * 0.42
  const shakeY = Math.cos(t * 71.0) * shakeAmp + Math.sin(t * 91.0) * shakeAmp * 0.4

  // 1. ARRIÈRE-PLAN ATMOSPHÉRIQUE : Tempête électromagnétique quantique
  ctx.fillStyle = '#02050c'
  ctx.fillRect(0, 0, w, h)

  const stormGrad = ctx.createRadialGradient(
    cx + shakeX * 0.4,
    cy + shakeY * 0.4,
    12,
    cx,
    cy,
    maxR * (0.65 + wormholeProg * 0.45),
  )
  stormGrad.addColorStop(0, `rgba(56, 224, 255, ${(0.24 + surge * 0.26 + wormholeProg * 0.36).toFixed(3)})`)
  stormGrad.addColorStop(0.32, `rgba(14, 74, 128, ${(0.28 + surge * 0.16).toFixed(3)})`)
  stormGrad.addColorStop(0.68, `rgba(217, 119, 6, ${(0.1 + wormholeProg * 0.16).toFixed(3)})`)
  stormGrad.addColorStop(1, 'rgba(2, 5, 12, 0)')
  ctx.fillStyle = stormGrad
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.translate(cx + shakeX, cy + shakeY)

  // 2. PLAN INTERMÉDIAIRE : Filaments spiraux d'accrétion gravitationnelle + 56 jetons de code en 3D projetée
  if (wormholeProg > 0.02) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let arm = 0; arm < 10; arm += 1) {
      const a0 = (arm / 10) * Math.PI * 2 + lt * 1.4
      ctx.beginPath()
      for (let s = 0; s <= 18; s += 1) {
        const u = s / 18
        const r = lerp(Math.min(w, h) * 0.08, maxR * 0.72, u)
        const ang = a0 + (1 - u) * 2.6 * wormholeProg
        const px = Math.cos(ang) * r
        const py = Math.sin(ang) * r * 0.78
        if (s === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.strokeStyle =
        arm % 3 === 0
          ? `rgba(251, 191, 36, ${(wormholeProg * 0.24).toFixed(3)})`
          : `rgba(56, 224, 255, ${(wormholeProg * 0.28).toFixed(3)})`
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    ctx.restore()
  }

  // Cadre terminal qui se désintègre en profondeur
  const termFade = 1 - smoothstep(4.2, 6.2, lt)
  if (termFade > 0.02) {
    ctx.save()
    const termScale = 1.16 + surge * 0.16 + wormholeProg * 0.72
    ctx.scale(termScale, termScale)
    ctx.globalAlpha = termFade
    const tw = Math.min(w * 0.58, 690)
    const th = Math.min(h * 0.4, 310)
    ctx.fillStyle = 'rgba(7, 12, 22, 0.86)'
    ctx.fillRect(-tw * 0.5, -th * 0.5, tw, th)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(-tw * 0.5, -th * 0.5, tw, th)

    ctx.font = `600 ${Math.max(12, Math.floor(tw * 0.022))}px "IBM Plex Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(34, 211, 238, 0.72)'
    ctx.fillText('> SINGULARITÉ DU PROMPT // 2026 -> 2046', -3, -20)
    ctx.fillStyle = 'rgba(244, 63, 94, 0.68)'
    ctx.fillText('> SINGULARITÉ DU PROMPT // 2026 -> 2046', 3, -20)
    ctx.fillStyle = '#f8fafc'
    ctx.fillText('> SINGULARITÉ DU PROMPT // 2026 -> 2046', 0, -20)
    ctx.restore()
  }

  // 56 jetons de code lumineux en 3D projetée aspirés en spirale courbée vers le vortex central
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const suctionCurve = localT * localT
  for (let i = 0; i < CODE_3D_TOKENS.length; i += 1) {
    const tk = CODE_3D_TOKENS[i]
    const zRaw = tk.zStart - lt * tk.speed * (1.0 + wormholeProg * 1.4)
    const z = ((zRaw % 1.8) + 1.8) % 1.8 + 0.14
    const invZ = 0.72 / z
    const baseX = tk.x0 * w * invZ
    const baseY = tk.y0 * h * invZ
    const swirlAng = suctionCurve * (1.15 + Math.abs(tk.spin) * 0.75) * (tk.spin >= 0 ? 1 : -1)
    const cosS = Math.cos(swirlAng)
    const sinS = Math.sin(swirlAng)
    const pullRadial = 1 - suctionCurve * 0.46
    const px = (baseX * cosS - baseY * sinS) * pullRadial
    const py = (baseX * sinS + baseY * cosS) * pullRadial
    if (Math.abs(px) > w * 0.62 || Math.abs(py) > h * 0.62) continue

    const alpha = clamp((1.65 - z) * 0.78 * smoothstep(0.14, 0.36, z), 0, 0.94)
    const fontSize = clamp(Math.floor(11 * invZ), 9, 26)

    // Traînée radiale incurvée vers le vortex central (courbure gravitationnelle accrue au fil de localT)
    ctx.strokeStyle =
      tk.accent === 'amber'
        ? `rgba(251, 191, 36, ${(alpha * (0.34 + suctionCurve * 0.32)).toFixed(3)})`
        : tk.accent === 'mint'
          ? `rgba(124, 232, 184, ${(alpha * (0.34 + suctionCurve * 0.32)).toFixed(3)})`
          : `rgba(56, 224, 255, ${(alpha * (0.38 + suctionCurve * 0.34)).toFixed(3)})`
    ctx.lineWidth = 1.1 + suctionCurve * 0.85
    const tailFactor = 0.16 + suctionCurve * 0.42
    const endX = px * (1 - tailFactor)
    const endY = py * (1 - tailFactor)
    const bend = (0.14 + suctionCurve * 0.28) * (tk.spin >= 0 ? 1 : -1)
    const ctrlX = (px + endX) * 0.5 - (py - endY) * bend
    const ctrlY = (py + endY) * 0.5 + (px - endX) * bend
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY)
    ctx.stroke()

    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(tk.spin * (1.2 - z) * 0.24 + swirlAng * 0.35)
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle =
      tk.accent === 'amber'
        ? `rgba(254, 215, 118, ${alpha.toFixed(3)})`
        : tk.accent === 'mint'
          ? `rgba(167, 243, 208, ${alpha.toFixed(3)})`
          : `rgba(165, 243, 252, ${alpha.toFixed(3)})`
    ctx.fillText(tk.text, 0, 0)
    ctx.restore()
  }
  ctx.restore()

  // 14 arcs électriques organiques haute tension avec fourches secondaires effilées
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (let b = 0; b < LIGHTNING_BOLTS.length; b += 1) {
    const bolt = LIGHTNING_BOLTS[b]
    const gate = Math.sin(t * bolt.freq + b * 1.9)
    if (gate < -0.15 && surge < 0.7) continue
    const len = maxR * bolt.reach * (0.42 + 0.7 * surge)
    let forkX = 0
    let forkY = 0
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let s = 1; s <= 9; s += 1) {
      const f = s / 9
      const a = bolt.angle + Math.sin(t * 48 + b * 9 + s * 3.7) * (0.14 + f * 0.14)
      const bx = Math.cos(a) * len * f
      const by = Math.sin(a) * len * f
      ctx.lineTo(bx, by)
      if (s === 5) {
        forkX = bx
        forkY = by
      }
    }
    // Fourche électrique secondaire
    ctx.moveTo(forkX, forkY)
    for (let fs = 1; fs <= 3; fs += 1) {
      const fa = bolt.angle + bolt.forkDir + Math.sin(t * 54 + b + fs * 2.1) * 0.2
      ctx.lineTo(forkX + Math.cos(fa) * len * 0.1 * fs, forkY + Math.sin(fa) * len * 0.1 * fs)
    }

    ctx.strokeStyle = bolt.amber
      ? `rgba(251, 191, 36, ${(0.34 + surge * 0.48).toFixed(3)})`
      : `rgba(56, 224, 255, ${(0.38 + surge * 0.48).toFixed(3)})`
    ctx.lineWidth = 3.2
    ctx.stroke()
    ctx.strokeStyle = 'rgba(245, 253, 255, 0.92)'
    ctx.lineWidth = 1.0
    ctx.stroke()
  }
  ctx.restore()

  // 3. PREMIER PLAN : Toile d'araignée de fissures d'écran + Trou de ver gravitationnel
  if (crackProg > 0.01) {
    const crackR = maxR * 0.88
    ctx.save()
    ctx.lineCap = 'round'
    for (let i = 0; i < SPIDER_CRACKS.length; i += 1) {
      const ray = SPIDER_CRACKS[i]
      const visSegs = ray.segs.length * crackProg
      ctx.beginPath()
      ctx.moveTo(0, 0)
      let lx = 0
      let ly = 0
      for (let s = 0; s < ray.segs.length; s += 1) {
        if (s >= visSegs) break
        const seg = ray.segs[s]
        const sf = clamp(visSegs - s, 0, 1)
        const nx = Math.cos(seg.a) * seg.r * crackR
        const ny = Math.sin(seg.a) * seg.r * crackR
        const px = lx + (nx - lx) * sf
        const py = ly + (ny - ly) * sf
        ctx.lineTo(px, py)
        if (s === 2 && ray.hasBranch && crackProg > 0.5) {
          const bf = smoothstep(0.5, 0.88, crackProg)
          ctx.moveTo(px, py)
          ctx.lineTo(
            px + Math.cos(ray.branchAngle) * ray.branchLen * crackR * bf,
            py + Math.sin(ray.branchAngle) * ray.branchLen * crackR * bf,
          )
          ctx.moveTo(px, py)
        }
        lx = px
        ly = py
      }
      ctx.strokeStyle = `rgba(34, 211, 238, ${(0.4 + crackProg * 0.42).toFixed(3)})`
      ctx.lineWidth = 3.0
      ctx.stroke()
      ctx.strokeStyle = `rgba(245, 253, 255, ${(0.72 + crackProg * 0.28).toFixed(3)})`
      ctx.lineWidth = 1.05
      ctx.stroke()
    }
    ctx.restore()
  }

  // Trou de ver gravitationnel façon Gargantua / Interstellar (cinema-braam.mp3)
  if (wormholeProg > 0.01) {
    const coreR = Math.min(w, h) * (0.04 + wormholeProg * wormholeProg * 0.44)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let k = 0; k < 7; k += 1) {
      const kr = coreR * (1.12 + k * 0.22)
      const alpha = (1 - k * 0.12) * wormholeProg * 0.7
      ctx.strokeStyle =
        k % 2 === 0
          ? `rgba(103, 232, 249, ${alpha.toFixed(3)})`
          : `rgba(251, 191, 36, ${(alpha * 0.82).toFixed(3)})`
      ctx.lineWidth = 2.4 - k * 0.26
      ctx.beginPath()
      ctx.ellipse(0, 0, kr * 1.18, kr * 0.86, lt * (k % 2 === 0 ? 0.85 : -0.65) + k, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()

    // Horizon des événements sombre + couronne photonique incandescente
    const holeGrad = ctx.createRadialGradient(0, 0, coreR * 0.22, 0, 0, coreR * 1.28)
    holeGrad.addColorStop(0, '#010206')
    holeGrad.addColorStop(0.58, '#041224')
    holeGrad.addColorStop(0.76, 'rgba(56, 224, 255, 0.92)')
    holeGrad.addColorStop(0.86, 'rgba(255, 250, 235, 0.96)')
    holeGrad.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.fillStyle = holeGrad
    ctx.beginPath()
    ctx.arc(0, 0, coreR * 1.28, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()

  if (wormholeProg < 0.65) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < GLITCH_STRIPS.length; i += 1) {
      const b = GLITCH_STRIPS[i]
      const g = Math.sin(t * b.speed + i * 2.3)
      if (g < 0.42) continue
      const y = b.yFrac * h
      const bh = Math.max(1.5, b.hFrac * h)
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(34, 211, 238, ${(0.1 + surge * 0.14).toFixed(3)})`
          : `rgba(251, 191, 36, ${(0.08 + surge * 0.12).toFixed(3)})`
      ctx.fillRect(b.dir * g * 26, y, w, bh)
    }
    ctx.restore()
  }

  if (wormholeProg > 0.05) {
    drawAnamorphicFlare(
      ctx,
      cx,
      cy,
      Math.max(w, h) * (0.16 + wormholeProg * 0.42),
      clamp(0.35 + wormholeProg * 0.62, 0, 0.95),
      'cyan',
    )
  }

  if (lt > 7.2) {
    const flash = smoothstep(7.2, 8.0, lt)
    ctx.fillStyle = `rgba(232, 252, 255, ${(flash * 0.96).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }
  drawCinemaVignette(ctx, w, h, 0.48)
}

// ---------------- 5 HOLOGRAMMES GÉANTS VOLUMÉTRIQUES (ACTE III) ----------------

function drawHoloFrame(ctx, label, year, accentColor, glowRgba) {
  // Halo volumétrique doux derrière l'hologramme
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 86)
  halo.addColorStop(0, glowRgba)
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(-90, -76, 180, 152)

  // Repères d'angle optiques fins (HUD holographique 2046)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 1.2
  const bx = 86
  const by = 52
  const c = 11
  ctx.beginPath()
  ctx.moveTo(-bx, -by + c)
  ctx.lineTo(-bx, -by)
  ctx.lineTo(-bx + c, -by)
  ctx.moveTo(bx - c, -by)
  ctx.lineTo(bx, -by)
  ctx.lineTo(bx, -by + c)
  ctx.moveTo(-bx, by - c)
  ctx.lineTo(-bx, by)
  ctx.lineTo(-bx + c, by)
  ctx.moveTo(bx - c, by)
  ctx.lineTo(bx, by)
  ctx.lineTo(bx, by - c)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(-78, 62)
  ctx.lineTo(78, 62)
  ctx.stroke()
  ctx.font = '600 12px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#f0fdff'
  ctx.textAlign = 'center'
  ctx.fillText(`${year} · ${label}`, 0, 77)
}

function drawHoloDna(ctx, x, y, sc, alpha, t) {
  if (alpha <= 0.02) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sc, sc)
  ctx.globalAlpha = alpha
  drawHoloFrame(ctx, 'CRISPR-CAS9', '2012', 'rgba(56, 232, 255, 0.72)', 'rgba(34, 211, 238, 0.24)')

  ctx.rotate(-0.24)
  const pairs = 13
  for (let i = 0; i < pairs; i += 1) {
    const u = (i / (pairs - 1)) * 2 - 1
    const px = u * 78
    const ang = u * 3.4 + t * 4.8
    const py1 = Math.sin(ang) * 28
    const py2 = -py1
    const depth = Math.cos(ang)

    ctx.strokeStyle = i === 6 ? 'rgba(251, 191, 36, 0.95)' : 'rgba(124, 232, 184, 0.8)'
    ctx.lineWidth = i === 6 ? 3.2 : 1.8
    ctx.beginPath()
    ctx.moveTo(px, py1)
    ctx.lineTo(px, py2)
    ctx.stroke()

    ctx.fillStyle = '#38e8ff'
    ctx.beginPath()
    ctx.arc(px, py1, 3.6 + depth * 1.1, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#7ce8b8'
    ctx.beginPath()
    ctx.arc(px, py2, 3.6 - depth * 1.1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawHoloMrna(ctx, x, y, sc, alpha, t) {
  if (alpha <= 0.02) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sc, sc)
  ctx.globalAlpha = alpha
  drawHoloFrame(ctx, 'VACCINS À ARNm', '2020', 'rgba(251, 191, 36, 0.75)', 'rgba(245, 158, 11, 0.22)')

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  for (let i = 0; i <= 26; i += 1) {
    const u = i / 26
    const px = (u - 0.5) * 156
    const py = Math.sin(u * 10 + t * 5.2) * 15
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.stroke()

  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2 + t * 0.6
    const rx = Math.cos(a) * 36
    const ry = Math.sin(a) * 34
    if (k === 0) ctx.moveTo(rx, ry)
    else ctx.lineTo(rx, ry)
  }
  ctx.closePath()
  ctx.stroke()

  ctx.strokeStyle = '#7ce8b8'
  ctx.lineWidth = 1.6
  for (let b = 0; b < 3; b += 1) {
    const a = -0.9 + b * 0.9
    const dist = 48 + Math.sin(t * 4 + b) * 5
    ctx.beginPath()
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist - 10, 8, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawHoloNeural(ctx, x, y, sc, alpha, t) {
  if (alpha <= 0.02) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sc, sc)
  ctx.globalAlpha = alpha
  drawHoloFrame(ctx, 'IA FRUGALE VERTE', '2026', 'rgba(124, 232, 184, 0.78)', 'rgba(52, 211, 153, 0.22)')

  const rotY = t * 1.15
  const cosR = Math.cos(rotY)
  const sinR = Math.sin(rotY)

  ctx.strokeStyle = 'rgba(110, 231, 183, 0.48)'
  ctx.lineWidth = 1.25
  for (let i = 0; i < NEURAL_NODES.length; i += 1) {
    const a = NEURAL_NODES[i]
    const ax = (a.x * cosR - a.z * sinR) * 42
    const ay = a.y * 38
    for (let j = i + 1; j < NEURAL_NODES.length; j += 1) {
      const b = NEURAL_NODES[j]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const dz = a.z - b.z
      if (dx * dx + dy * dy + dz * dz < 1.15) {
        const bx = (b.x * cosR - b.z * sinR) * 42
        const by = b.y * 38
        ctx.beginPath()
        ctx.moveTo(ax, ay)
        ctx.lineTo(bx, by)
        ctx.stroke()
      }
    }
  }

  for (let i = 0; i < NEURAL_NODES.length; i += 1) {
    const n = NEURAL_NODES[i]
    const nx = (n.x * cosR - n.z * sinR) * 42
    const ny = n.y * 38
    const pulse = 0.65 + 0.35 * Math.sin(t * 5 + i * 1.1)
    ctx.fillStyle = i % 3 === 0 ? '#38e8ff' : '#7ce8b8'
    ctx.beginPath()
    ctx.arc(nx, ny, 2.6 + pulse * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawHoloTokamak(ctx, x, y, sc, alpha, t) {
  if (alpha <= 0.02) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sc, sc)
  ctx.globalAlpha = alpha
  drawHoloFrame(ctx, 'FUSION COMPACTE', '2031', 'rgba(251, 191, 36, 0.8)', 'rgba(245, 158, 11, 0.24)')

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.94)'
  ctx.lineWidth = 4.0
  ctx.beginPath()
  ctx.ellipse(0, 0, 68, 27, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.92)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.ellipse(0, 0, 62, 22, 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 1.5
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + t * 1.8
    const rx = Math.cos(a) * 44
    const ry = Math.sin(a) * 17
    ctx.beginPath()
    ctx.ellipse(rx, ry, 16, 25, a * 0.35, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawHoloBioArch(ctx, x, y, sc, alpha, t) {
  if (alpha <= 0.02) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sc, sc)
  ctx.globalAlpha = alpha
  drawHoloFrame(ctx, 'BIO-ARCHITECTURE', '2038', 'rgba(124, 232, 184, 0.8)', 'rgba(52, 211, 153, 0.24)')

  ctx.strokeStyle = '#7ce8b8'
  ctx.lineWidth = 2.0
  ctx.beginPath()
  ctx.moveTo(-38, 38)
  ctx.quadraticCurveTo(-22, -4, -12, -42)
  ctx.lineTo(12, -42)
  ctx.quadraticCurveTo(22, -4, 38, 38)
  ctx.closePath()
  ctx.stroke()

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.3
  for (let lv = 0; lv < 5; lv += 1) {
    const yy = -30 + lv * 15
    const hw = 14 + lv * 4.8
    ctx.beginPath()
    ctx.moveTo(-hw, yy)
    ctx.quadraticCurveTo(0, yy - 5 + Math.sin(t * 3 + lv) * 2, hw, yy)
    ctx.stroke()
  }

  ctx.strokeStyle = '#67e8f9'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, 38, 58, Math.PI * 1.08, -Math.PI * 0.08)
  ctx.stroke()
  ctx.restore()
}

// ---------------- ACTE III : LE CORRIDOR TEMPOREL 2026 -> 2046 (17 -> 27 s) ----------------

export function renderAct3(ctx, w, h, t) {
  const lt = t - 17.0 // 0 -> 10.0 s
  const u = clamp(lt / 10.0, 0, 1)
  const cx = w * 0.5
  const cy = h * 0.5
  const maxR = Math.hypot(cx, cy)

  // 1. ARRIÈRE-PLAN COSMIQUE MULTIDIMENSIONNEL
  ctx.fillStyle = '#02040b'
  ctx.fillRect(0, 0, w, h)

  const nebGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR * 0.82)
  nebGrad.addColorStop(0, 'rgba(220, 250, 255, 0.48)')
  nebGrad.addColorStop(0.18, 'rgba(34, 211, 238, 0.26)')
  nebGrad.addColorStop(0.45, 'rgba(124, 232, 184, 0.1)')
  nebGrad.addColorStop(0.72, 'rgba(245, 158, 11, 0.08)')
  nebGrad.addColorStop(1, 'rgba(2, 4, 11, 0)')
  ctx.fillStyle = nebGrad
  ctx.fillRect(0, 0, w, h)

  const speedMult = 0.85 + 2.5 * smoothstep(0.04, 0.86, u)
  const bankRoll = Math.sin(t * 1.35) * 0.032

  ctx.save()
  ctx.translate(cx + Math.sin(lt * 1.4) * 8, cy + Math.cos(lt * 1.1) * 5)
  ctx.rotate(bankRoll)

  // 18 anneaux de distorsion chromatique
  for (let i = 0; i < 18; i += 1) {
    const z = 1 - ((lt * 0.78 * (0.75 + u * 0.55) + i / 18) % 1)
    const invZ = 1 / (z * 3.6 + 0.13)
    const rx = invZ * maxR * 0.165
    const ry = rx * 0.78
    const alpha = clamp((1 - z) * 0.5 * smoothstep(0.02, 0.14, z), 0, 0.5)
    const ang = i * 0.19 + lt * 0.28

    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`
    ctx.lineWidth = 1.2 + (1 - z) * 1.8
    ctx.beginPath()
    ctx.ellipse(-2.2, 0, rx, ry, ang, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = `rgba(251, 191, 36, ${(alpha * 0.65).toFixed(3)})`
    ctx.lineWidth = 0.9 + (1 - z) * 1.2
    ctx.beginPath()
    ctx.ellipse(2.2, 0, rx * 1.01, ry * 1.01, ang, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 220 étoiles/traînées hyper-vitesse en 3 couches de parallaxe (allongement proportionnel à la distance au centre)
  ctx.lineCap = 'round'
  for (let i = 0; i < CORRIDOR_STARS.length; i += 1) {
    const s = CORRIDOR_STARS[i]
    const tierSpeed = s.tier === 0 ? 0.45 : s.tier === 1 ? 0.85 : 1.35
    const depth = (s.phase + lt * s.speed * 0.5 * tierSpeed * speedMult) % 1
    const rOuter = (0.035 + depth * depth * 1.15) * maxR
    const radialRatio = clamp(rOuter / maxR, 0, 1.2)
    const streak = (0.018 + (0.085 + radialRatio * radialRatio * 0.25) * depth * tierSpeed * speedMult) * maxR
    const rInner = Math.max(4, rOuter - streak)
    const cosA = Math.cos(s.angle)
    const sinA = Math.sin(s.angle)
    const alpha = clamp(depth * (s.tier === 0 ? 0.52 : 0.94), 0.08, 0.94)

    ctx.strokeStyle =
      s.tone === 'gold'
        ? `rgba(251, 191, 36, ${alpha.toFixed(3)})`
        : s.tone === 'mint'
          ? `rgba(124, 232, 184, ${alpha.toFixed(3)})`
          : s.tone === 'white'
            ? `rgba(241, 251, 255, ${alpha.toFixed(3)})`
            : `rgba(56, 224, 255, ${alpha.toFixed(3)})`
    ctx.lineWidth = s.width * (0.55 + depth * 0.95)
    ctx.beginPath()
    ctx.moveTo(cosA * rInner, sinA * rInner)
    ctx.lineTo(cosA * rOuter, sinA * rOuter)
    ctx.stroke()
  }

  ctx.restore()

  // 2. PLAN INTERMÉDIAIRE : Les 5 hologrammes géants avec chevauchement de profondeur (toujours 1-2 visibles !)
  if (lt >= 0.2 && lt <= 3.1) {
    const p = (lt - 0.2) / 2.9
    const sc = 0.28 + p * p * 1.65
    const a = smoothstep(0, 0.18, p) * (1 - smoothstep(0.78, 1, p))
    drawHoloDna(ctx, cx - w * (0.14 + p * 0.26), cy - h * (0.02 + p * 0.07), sc, a, t)
  }
  if (lt >= 1.8 && lt <= 4.8) {
    const p = (lt - 1.8) / 3.0
    const sc = 0.28 + p * p * 1.65
    const a = smoothstep(0, 0.18, p) * (1 - smoothstep(0.78, 1, p))
    drawHoloMrna(ctx, cx + w * (0.14 + p * 0.26), cy + h * (0.02 - p * 0.07), sc, a, t)
  }
  if (lt >= 3.5 && lt <= 6.5) {
    const p = (lt - 3.5) / 3.0
    const sc = 0.28 + p * p * 1.65
    const a = smoothstep(0, 0.18, p) * (1 - smoothstep(0.78, 1, p))
    drawHoloNeural(ctx, cx - w * (0.14 + p * 0.25), cy + h * (0.04 + p * 0.05), sc, a, t)
  }
  if (lt >= 5.1 && lt <= 8.2) {
    const p = (lt - 5.1) / 3.1
    const sc = 0.28 + p * p * 1.65
    const a = smoothstep(0, 0.18, p) * (1 - smoothstep(0.78, 1, p))
    drawHoloTokamak(ctx, cx + w * (0.14 + p * 0.26), cy - h * (0.02 + p * 0.05), sc, a, t)
  }
  if (lt >= 6.4 && lt <= 9.6) {
    const p = (lt - 6.4) / 3.2
    const sc = 0.28 + p * p * 1.65
    const a = smoothstep(0, 0.18, p) * (1 - smoothstep(0.78, 1, p))
    drawHoloBioArch(ctx, cx - w * (0.14 + p * 0.25), cy - h * (0.02 - p * 0.06), sc, a, t)
  }

  // 3. PREMIER PLAN : Compteur temporel monumental + pillule chronologique lisible
  const yearFrac = Math.pow(clamp(u / 0.9, 0, 1), 1.24)
  const displayYear = Math.min(2046, Math.round(2026 + yearFrac * 20))
  const fontSize = Math.max(58, Math.min(140, Math.floor(w * 0.108)))

  drawAnamorphicFlare(
    ctx,
    cx,
    cy,
    Math.min(w, h) * (0.24 + u * 0.16),
    0.45 + u * 0.22,
    displayYear >= 2042 ? 'gold' : 'cyan',
  )

  ctx.save()
  ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const chroma = 2.4 + (1 - smoothstep(0.86, 0.98, u)) * 4.0
  ctx.fillStyle = 'rgba(34, 211, 238, 0.42)'
  ctx.fillText(String(displayYear), cx - chroma, cy)
  ctx.fillStyle = 'rgba(251, 191, 36, 0.38)'
  ctx.fillText(String(displayYear), cx + chroma, cy)
  ctx.fillStyle = displayYear === 2046 ? '#fff8df' : '#f0fdff'
  ctx.fillText(String(displayYear), cx, cy)

  // Bandeau sombre discret sous la règle chronologique pour un contraste projecteur irréprochable
  const scaleY = cy + fontSize * 0.62
  ctx.fillStyle = 'rgba(4, 8, 18, 0.68)'
  ctx.fillRect(cx - 196, scaleY - 12, 392, 24)
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - 196, scaleY - 12, 392, 24)
  ctx.font = `500 ${Math.max(11, Math.floor(w * 0.0105))}px "IBM Plex Mono", monospace`
  ctx.fillStyle = 'rgba(224, 246, 255, 0.92)'
  ctx.fillText('2026   //   2030   //   2035   //   2041   //   2046', cx, scaleY)
  ctx.restore()

  if (lt < 0.65) {
    const fIn = 1 - smoothstep(0, 0.65, lt)
    ctx.fillStyle = `rgba(232, 252, 255, ${(fIn * 0.94).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }

  if (lt > 9.1) {
    const outGold = smoothstep(9.1, 10.0, lt)
    ctx.fillStyle = `rgba(255, 248, 224, ${(outGold * 0.98).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }
  drawCinemaVignette(ctx, w, h, 0.48)
}
