import {
  CIRRUS_WISPS,
  GLASS_SHARDS_64,
  GLITCH_STRIPS,
  LAB_MOTES,
  MEGA_TOWERS,
  PIXEL_CORRUPT_BLOCKS,
  SHARD_SPARKLES,
  SKY_DRONES,
  WATER_RIPPLES,
  clamp,
  drawAnamorphicFlare,
  drawCinemaVignette,
  lerp,
  smoothstep,
} from './cinemaPools'
import { WAKEUP_START_SEC } from '../../../data/cinematicActs'

// ---------------- MÉGALOPOLE SOLAIRE & VÉGÉTALE DE 2046 (CONCEPT-ART MULTI-COUCHES) ----------------

function drawSculptedBioTower(ctx, tw, bx, by, bw, bh, horizonY, layer, freezeTint) {
  const isNear = layer === 2
  const isMid = layer === 1

  const shadeColor =
    freezeTint > 0.1
      ? isNear
        ? 'rgba(42, 16, 28, 0.92)'
        : 'rgba(68, 28, 40, 0.72)'
      : isNear
        ? 'rgba(24, 48, 72, 0.92)'
        : isMid
          ? 'rgba(48, 82, 110, 0.76)'
          : 'rgba(104, 146, 174, 0.46)'

  const sunlitColor =
    freezeTint > 0.1
      ? isNear
        ? 'rgba(220, 146, 112, 0.9)'
        : 'rgba(182, 114, 96, 0.65)'
      : isNear
        ? 'rgba(248, 249, 250, 0.96)'
        : isMid
          ? 'rgba(232, 240, 244, 0.84)'
          : 'rgba(210, 226, 236, 0.54)'

  const goldRim = isNear ? 'rgba(232, 182, 86, 0.92)' : 'rgba(244, 204, 122, 0.64)'

  // Silhouette architecturale sculptée à gradins / courbes organiques
  ctx.beginPath()
  if (tw.style === 1) {
    // Voile solaire effilée double-courbe
    ctx.moveTo(bx, horizonY)
    ctx.bezierCurveTo(bx - bw * 0.08, by + bh * 0.55, bx + bw * 0.12, by + bh * 0.18, bx + bw * 0.36, by)
    ctx.lineTo(bx + bw * 0.68, by + bh * 0.04)
    ctx.bezierCurveTo(bx + bw * 0.96, by + bh * 0.3, bx + bw * 1.06, by + bh * 0.68, bx + bw, horizonY)
  } else if (tw.style === 3) {
    // Tour bioclimatique à couronne cintrée
    ctx.moveTo(bx, horizonY)
    ctx.lineTo(bx + bw * 0.06, by + bh * 0.24)
    ctx.quadraticCurveTo(bx + bw * 0.5, by - bh * 0.06, bx + bw * 0.94, by + bh * 0.24)
    ctx.lineTo(bx + bw, horizonY)
  } else {
    // Gratte-ciel blanc & or à gradins (setbacks)
    ctx.moveTo(bx, horizonY)
    ctx.lineTo(bx, by + bh * 0.46)
    ctx.lineTo(bx + bw * 0.12, by + bh * 0.42)
    ctx.lineTo(bx + bw * 0.16, by + bh * 0.16)
    ctx.lineTo(bx + bw * 0.34, by)
    ctx.lineTo(bx + bw * 0.74, by + bh * 0.04)
    ctx.lineTo(bx + bw * 0.88, by + bh * 0.22)
    ctx.lineTo(bx + bw, by + bh * 0.42)
    ctx.lineTo(bx + bw, horizonY)
  }
  ctx.closePath()
  ctx.fillStyle = shadeColor
  ctx.fill()

  // Facette ensoleillée blanche/ivoire captant le soleil d'or
  ctx.beginPath()
  ctx.moveTo(bx + bw * 0.48, horizonY)
  ctx.lineTo(bx + bw * 0.5, by + bh * 0.02)
  ctx.lineTo(bx + bw * 0.78, by + bh * 0.06)
  ctx.lineTo(bx + bw * 0.94, by + bh * 0.28)
  ctx.lineTo(bx + bw, horizonY)
  ctx.closePath()
  ctx.fillStyle = sunlitColor
  ctx.fill()

  // Mur-rideau de verre (fines lignes verticales + bandeaux vitrés lumineux) sur les plans intermédiaire et proche
  if (layer > 0) {
    ctx.strokeStyle = isNear ? 'rgba(125, 211, 252, 0.24)' : 'rgba(186, 230, 253, 0.16)'
    ctx.lineWidth = 0.75
    for (let c = 1; c < tw.windowCols; c += 1) {
      const fx = bx + (c / tw.windowCols) * bw
      ctx.beginPath()
      ctx.moveTo(fx, by + bh * 0.2)
      ctx.lineTo(fx, horizonY - 2)
      ctx.stroke()
    }

    // Fine trame horizontale d'étages vitrés chauds
    ctx.fillStyle = isNear ? 'rgba(255, 240, 198, 0.26)' : 'rgba(255, 244, 214, 0.16)'
    const floors = isNear ? 7 : 5
    for (let f = 1; f < floors; f += 1) {
      const fy = by + bh * (0.18 + (f / floors) * 0.76)
      ctx.fillRect(bx + bw * 0.54, fy, bw * 0.34, 1.4)
    }
  }

  // Terrasses jardins suspendus avec vraies canopées organiques arrondies (jamais de simples rectangles !)
  if (tw.gardens && layer > 0) {
    const greenMain = isNear ? 'rgba(34, 168, 118, 0.92)' : 'rgba(72, 196, 148, 0.65)'
    const greenLight = isNear ? 'rgba(134, 239, 172, 0.85)' : 'rgba(167, 243, 208, 0.55)'
    for (let g = 0; g < 3; g += 1) {
      const gy = by + bh * (0.28 + g * 0.24)
      const gw = bw * (0.64 + g * 0.1)
      const gx = bx + (bw - gw) * 0.5
      // Balcon doré supportant le jardin
      ctx.fillStyle = goldRim
      ctx.fillRect(gx, gy + 1.5, gw, 1.8)
      // Touffes végétales organiques arrondies
      ctx.fillStyle = greenMain
      for (let b = 0; b < 4; b += 1) {
        const cxLeaf = gx + (b + 0.5) * (gw / 4)
        const rLeaf = 2.6 + ((b + g) % 2) * 1.4
        ctx.beginPath()
        ctx.arc(cxLeaf, gy - 0.5, rLeaf, Math.PI, 0)
        ctx.fill()
      }
      ctx.fillStyle = greenLight
      ctx.beginPath()
      ctx.arc(gx + gw * 0.72, gy - 1.2, 2.2, Math.PI, 0)
      ctx.fill()
    }
  }

  // Arête dorée captant le contre-jour + couronne solaire
  if (tw.goldCrown) {
    ctx.strokeStyle = goldRim
    ctx.lineWidth = isNear ? 1.5 : 0.95
    ctx.beginPath()
    ctx.moveTo(bx + bw * 0.74, by + bh * 0.04)
    ctx.lineTo(bx + bw, horizonY)
    ctx.stroke()
  }

  if (tw.spire) {
    ctx.strokeStyle = 'rgba(255, 246, 214, 0.8)'
    ctx.lineWidth = 1.0
    ctx.beginPath()
    ctx.moveTo(bx + bw * 0.52, by)
    ctx.lineTo(bx + bw * 0.52, by - bh * 0.19)
    ctx.stroke()
    if (isNear) {
      ctx.fillStyle = '#fff9e6'
      ctx.beginPath()
      ctx.arc(bx + bw * 0.52, by - bh * 0.19, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawGoldenAge2046Scene(ctx, w, h, lt, freezeTint = 0, absT = 27 + lt) {
  const horizonY = h * 0.68
  const localT = clamp(lt / 11.0, 0, 1)
  // Panoramique latéral cinématique sur 3 plans différentiels (0.22 / 0.55 / 1.0)
  const pan = (localT - 0.5) * 48
  const panBg = pan * 0.22
  const panMid = pan * 0.55
  const panFg = pan * 1.0
  const breathY = Math.sin(lt * 0.45) * 4

  // 1. ARRIÈRE-PLAN ATMOSPHÉRIQUE : Ciel solaire azur-or + cirrus + anneaux orbitaux + montagnes lointaines
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY)
  if (freezeTint > 0.05) {
    skyGrad.addColorStop(0, '#1c0914')
    skyGrad.addColorStop(0.38, '#4a1826')
    skyGrad.addColorStop(0.75, '#b45309')
    skyGrad.addColorStop(1, '#fcd34d')
  } else {
    skyGrad.addColorStop(0, '#09223c')
    skyGrad.addColorStop(0.3, '#1d5d86')
    skyGrad.addColorStop(0.64, '#d79e5e')
    skyGrad.addColorStop(0.9, '#fae4af')
    skyGrad.addColorStop(1, '#fff9e4')
  }
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, w, horizonY + 2)

  // Cirrus fins en haute altitude
  ctx.save()
  for (let i = 0; i < CIRRUS_WISPS.length; i += 1) {
    const c = CIRRUS_WISPS[i]
    const cx = ((c.x0 + lt * c.speed) % 1.3 - 0.15) * w
    const cy = c.y * h + breathY * 0.25
    const cw = c.w * w
    const ch = c.h * h
    const g = ctx.createLinearGradient(cx - cw * 0.5, cy, cx + cw * 0.5, cy)
    g.addColorStop(0, 'rgba(255, 246, 224, 0)')
    g.addColorStop(0.5, 'rgba(255, 246, 222, 0.15)')
    g.addColorStop(1, 'rgba(255, 246, 224, 0)')
    ctx.fillStyle = g
    ctx.fillRect(cx - cw * 0.5, cy, cw, ch)
  }
  ctx.restore()

  const sunX = w * 0.58 - panBg
  const sunY = horizonY - h * 0.23 + breathY * 0.4

  // Anneaux orbitaux monumentaux dans la haute atmosphère (collecteurs d'énergie solaire)
  ctx.save()
  ctx.translate(sunX, sunY + h * 0.04)
  ctx.rotate(-0.14)
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.36)'
  ctx.lineWidth = 1.9
  ctx.beginPath()
  ctx.ellipse(0, 0, w * 0.46, h * 0.11, 0, Math.PI * 1.04, Math.PI * 2.02)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(125, 232, 248, 0.3)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.ellipse(0, 0, w * 0.37, h * 0.086, 0, Math.PI * 1.04, Math.PI * 2.04)
  ctx.stroke()

  for (let n = 0; n < 6; n += 1) {
    const a = Math.PI * (1.14 + n * 0.15) + lt * 0.014
    ctx.fillStyle = 'rgba(255, 252, 236, 0.9)'
    ctx.beginPath()
    ctx.arc(Math.cos(a) * w * 0.46, Math.sin(a) * h * 0.11, 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // 8 Rayons de soleil volumétriques (god-rays) traversant la brume dorée
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let r = 0; r < 8; r += 1) {
    const angle = -0.92 + r * 0.25 + Math.sin(lt * 0.32 + r) * 0.025
    const rayLen = h * 0.95
    const spread = 0.04 + (r % 2) * 0.02
    const alpha = (0.06 + 0.024 * Math.sin(lt * 0.7 + r * 1.2)) * (1 - freezeTint * 0.6)
    const rGrad = ctx.createLinearGradient(
      sunX,
      sunY,
      sunX + Math.cos(angle) * rayLen,
      sunY + Math.sin(angle) * rayLen,
    )
    rGrad.addColorStop(0, `rgba(255, 248, 218, ${(alpha * 1.9).toFixed(3)})`)
    rGrad.addColorStop(0.55, `rgba(252, 214, 134, ${alpha.toFixed(3)})`)
    rGrad.addColorStop(1, 'rgba(255, 246, 212, 0)')
    ctx.fillStyle = rGrad
    ctx.beginPath()
    ctx.moveTo(sunX, sunY)
    ctx.lineTo(sunX + Math.cos(angle - spread) * rayLen, sunY + Math.sin(angle - spread) * rayLen)
    ctx.lineTo(sunX + Math.cos(angle + spread) * rayLen, sunY + Math.sin(angle + spread) * rayLen)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Crêtes montagneuses lointaines baignées de brume dorée (parallaxe arrière-plan pan * 0.22)
  ctx.fillStyle = freezeTint > 0.1 ? 'rgba(92, 34, 44, 0.38)' : 'rgba(130, 166, 192, 0.34)'
  ctx.beginPath()
  ctx.moveTo(-40, horizonY)
  ctx.lineTo(w * 0.14 - panBg, horizonY - h * 0.11)
  ctx.lineTo(w * 0.32 - panBg, horizonY - h * 0.05)
  ctx.lineTo(w * 0.52 - panBg, horizonY - h * 0.13)
  ctx.lineTo(w * 0.74 - panBg, horizonY - h * 0.06)
  ctx.lineTo(w * 0.91 - panBg, horizonY - h * 0.12)
  ctx.lineTo(w + 40, horizonY - h * 0.04)
  ctx.lineTo(w + 40, horizonY)
  ctx.closePath()
  ctx.fill()

  // Flare solaire soyeux (sans barre dure)
  drawAnamorphicFlare(
    ctx,
    sunX,
    sunY,
    Math.min(w, h) * 0.34,
    0.84,
    freezeTint > 0.15 ? 'crimson' : 'gold',
  )

  // Baie aquatique miroir au premier plan
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h)
  if (freezeTint > 0.05) {
    waterGrad.addColorStop(0, '#a14a22')
    waterGrad.addColorStop(0.45, '#2b131e')
    waterGrad.addColorStop(1, '#08050b')
  } else {
    waterGrad.addColorStop(0, '#f0d7a2')
    waterGrad.addColorStop(0.18, '#6a96ac')
    waterGrad.addColorStop(0.62, '#1a3f58')
    waterGrad.addColorStop(1, '#081826')
  }
  ctx.fillStyle = waterGrad
  ctx.fillRect(0, horizonY, w, h - horizonY)

  // 2. PLAN INTERMÉDIAIRE : 48 tours bio-architecturales sculptées (parallaxe pan * 0.55) + dôme central
  for (let layer = 0; layer < 3; layer += 1) {
    const layerOffset = layer === 0 ? panMid * 0.76 : layer === 1 ? panMid : panMid * 1.24
    for (let i = 0; i < MEGA_TOWERS.length; i += 1) {
      const tw = MEGA_TOWERS[i]
      if (tw.layer !== layer) continue
      const bx = tw.xBase * w - layerOffset
      const bw = tw.w * w
      const bh = tw.h * h
      const by = horizonY - bh + breathY * (0.2 + layer * 0.22)
      drawSculptedBioTower(ctx, tw, bx, by, bw, bh, horizonY, layer, freezeTint)
    }

    // Brume atmosphérique entre chaque plan architectural (profondeur aérienne cinéma !)
    if (layer < 2) {
      const haze = ctx.createLinearGradient(0, horizonY - h * 0.22, 0, horizonY + 4)
      haze.addColorStop(0, 'rgba(255, 240, 206, 0)')
      haze.addColorStop(1, layer === 0 ? 'rgba(250, 224, 172, 0.34)' : 'rgba(248, 232, 194, 0.22)')
      ctx.fillStyle = haze
      ctx.fillRect(0, horizonY - h * 0.22, w, h * 0.22 + 4)
    }
  }

  // Sanctuaire Géodésique central (dôme de verre blanc & or rayonnant sur la baie, plan intermédiaire pan * 0.55)
  const domeX = w * 0.49 - panMid
  const domeR = Math.min(w, h) * 0.135
  ctx.save()
  const domeFill = ctx.createRadialGradient(domeX, horizonY - domeR * 0.3, 6, domeX, horizonY, domeR)
  domeFill.addColorStop(0, 'rgba(255, 250, 232, 0.88)')
  domeFill.addColorStop(0.55, 'rgba(186, 236, 248, 0.45)')
  domeFill.addColorStop(1, 'rgba(24, 68, 92, 0.52)')
  ctx.fillStyle = domeFill
  ctx.beginPath()
  ctx.arc(domeX, horizonY, domeR, Math.PI, 0)
  ctx.closePath()
  ctx.fill()

  // Nervures géodésiques en laiton doré
  ctx.strokeStyle = 'rgba(248, 212, 128, 0.88)'
  ctx.lineWidth = 2.0
  ctx.beginPath()
  ctx.arc(domeX, horizonY, domeR, Math.PI, 0)
  ctx.stroke()
  ctx.lineWidth = 1.0
  for (let rib = -2; rib <= 2; rib += 1) {
    ctx.beginPath()
    ctx.ellipse(domeX, horizonY, Math.abs(rib) * domeR * 0.34 + domeR * 0.14, domeR, 0, Math.PI, 0)
    ctx.stroke()
  }
  ctx.restore()

  // Passerelles solaires courbes reliant les tours + faisceaux maglev dorés
  ctx.strokeStyle = 'rgba(255, 236, 178, 0.62)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, horizonY - h * 0.085)
  ctx.quadraticCurveTo(w * 0.48, horizonY - h * 0.15, w, horizonY - h * 0.065)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(125, 232, 248, 0.42)'
  ctx.lineWidth = 1.1
  ctx.beginPath()
  ctx.moveTo(0, horizonY - h * 0.05)
  ctx.quadraticCurveTo(w * 0.52, horizonY - h * 0.095, w, horizonY - h * 0.035)
  ctx.stroke()

  // Reflets aquatiques fragmentés et soyeux (plus de rectangles rigides !)
  ctx.save()
  // Halo réfléchi du soleil et du dôme sur la baie
  const sunWater = ctx.createRadialGradient(sunX, horizonY + 12, 12, sunX, horizonY + h * 0.16, w * 0.24)
  sunWater.addColorStop(0, 'rgba(255, 246, 206, 0.62)')
  sunWater.addColorStop(0.5, 'rgba(246, 198, 114, 0.24)')
  sunWater.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = sunWater
  ctx.fillRect(0, horizonY, w, h - horizonY)

  // 48 ondulations dorées scintillantes (premier plan pan * 1.0 + scintillement Math.sin(t * 3.2 + i))
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < WATER_RIPPLES.length; i += 1) {
    const rp = WATER_RIPPLES[i]
    const ry = horizonY + 4 + rp.yFrac * (h - horizonY - 12)
    const shimmer = 0.5 + 0.5 * Math.sin(absT * 3.2 + i)
    const rx =
      sunX -
      panFg * (0.45 + rp.yFrac * 0.55) +
      rp.xOff * w * (0.25 + rp.yFrac * 1.45) +
      Math.sin(lt * rp.speed + rp.phase) * 16
    const rw = rp.width * w * (0.24 + rp.yFrac * 1.15) * (0.85 + shimmer * 0.32)
    const alpha = (0.4 - rp.yFrac * 0.22) * (0.48 + 0.52 * shimmer)
    ctx.fillStyle =
      i % 4 === 0
        ? `rgba(186, 242, 255, ${(alpha * 0.72).toFixed(3)})`
        : `rgba(255, 240, 188, ${alpha.toFixed(3)})`
    ctx.fillRect(rx - rw * 0.5, ry, rw, 1.3 + rp.yFrac * 1.6)
  }
  ctx.restore()

  // Ligne d'esplanade côtière lumineuse à la jonction ville / mer
  ctx.fillStyle = 'rgba(255, 246, 218, 0.78)'
  ctx.fillRect(0, horizonY - 1.5, w, 3)

  // 3. PREMIER PLAN VIVANT (parallaxe pan * 1.0) : 28 oiseaux / drones lumineux + pollen solaire doré
  ctx.save()
  for (let i = 0; i < SKY_DRONES.length; i += 1) {
    const d = SKY_DRONES[i]
    const dx = ((d.x0 + lt * d.speed) % 1.2 - 0.1) * w - panFg
    const dy = (d.y0 + Math.sin(lt * 1.6 + d.phase) * d.ampY) * h + breathY * 0.8
    if (d.isBird) {
      const flap = Math.sin(lt * 6.5 + d.phase) * d.size * 0.55
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.92)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(dx - d.size * 1.7, dy - flap)
      ctx.quadraticCurveTo(dx - d.size * 0.6, dy - d.size * 0.45, dx, dy)
      ctx.quadraticCurveTo(dx + d.size * 0.6, dy - d.size * 0.45, dx + d.size * 1.7, dy - flap)
      ctx.stroke()
    } else {
      ctx.strokeStyle = 'rgba(125, 232, 248, 0.42)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(dx - d.size * 7, dy)
      ctx.lineTo(dx, dy)
      ctx.stroke()
      ctx.fillStyle = '#fffaf0'
      ctx.beginPath()
      ctx.arc(dx, dy, d.size * 0.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (let i = 0; i < LAB_MOTES.length; i += 1) {
    const m = LAB_MOTES[i]
    const mx = ((m.x + lt * (m.vx + 0.008) + 1) % 1) * w
    const my = ((m.y + lt * m.vy + 1) % 1) * h
    const alpha = 0.24 + 0.2 * Math.sin(lt * 2.2 + m.phase)
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(124, 232, 184, ${alpha.toFixed(3)})`
        : `rgba(255, 244, 204, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(mx, my, m.r * 1.05, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// ---------------- ACTE IV : L'ÂGE D'OR DE 2046 (27 -> 38 s) ----------------

export function renderAct4(ctx, w, h, t) {
  const lt = t - 27.0 // 0 -> 11.0 s

  drawGoldenAge2046Scene(ctx, w, h, lt, 0, t)

  // Titre monumental avec halo atmosphérique discret pour lisibilité grand écran
  const titleAlpha = smoothstep(0.65, 1.85, lt)
  if (titleAlpha > 0.01) {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const mainSize = Math.max(22, Math.min(46, Math.floor(w * 0.035)))
    const titleY = h * 0.27
    const halo = ctx.createRadialGradient(w * 0.5, titleY + 12, 14, w * 0.5, titleY + 12, w * 0.44)
    halo.addColorStop(0, `rgba(6, 16, 30, ${(titleAlpha * 0.52).toFixed(3)})`)
    halo.addColorStop(1, 'rgba(6, 16, 30, 0)')
    ctx.fillStyle = halo
    ctx.fillRect(0, titleY - 72, w, 175)

    ctx.font = `600 ${mainSize}px "Space Grotesk", system-ui, sans-serif`
    ctx.fillStyle = `rgba(6, 14, 26, ${(titleAlpha * 0.58).toFixed(3)})`
    ctx.fillText("2046 — L'HUMANITÉ A TROUVÉ LA VOIE", w * 0.5 + 2, titleY + 2)
    ctx.fillStyle = `rgba(255, 252, 240, ${titleAlpha.toFixed(3)})`
    ctx.fillText("2046 — L'HUMANITÉ A TROUVÉ LA VOIE", w * 0.5, titleY)

    const subSize = Math.max(10.5, Math.min(13.5, Math.floor(w * 0.0115)))
    ctx.font = `500 ${subSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(6, 14, 26, ${(titleAlpha * 0.72).toFixed(3)})`
    ctx.fillText(
      'SOLAIRE ORBITAL · MÉDECINE DE PRÉCISION · BIO-CITÉS RÉGÉNÉRATIVES',
      w * 0.5 + 1.5,
      titleY + mainSize * 0.96 + 1.5,
    )
    ctx.fillStyle = `rgba(255, 240, 198, ${(titleAlpha * 0.96).toFixed(3)})`
    ctx.fillText(
      'SOLAIRE ORBITAL · MÉDECINE DE PRÉCISION · BIO-CITÉS RÉGÉNÉRATIVES',
      w * 0.5,
      titleY + mainSize * 0.96,
    )
    ctx.restore()
  }

  if (lt < 1.0) {
    const fIn = 1 - smoothstep(0, 1.0, lt)
    ctx.fillStyle = `rgba(255, 248, 224, ${(fIn * 0.96).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }

  drawCinemaVignette(ctx, w, h, 0.34)
}

// Intégrale analytique bullet-time Acte V (0 allocation) :
// vitesse = 0.18 entre t = 38.4 s et t = 40.0 s (suspension dramatique), puis rampe progressive -> 2.2
function computeBulletTimeClock(absT, shatterAbsT) {
  if (absT <= shatterAbsT) return 0
  let acc = 0
  // Segment 1 : [shatterAbsT, 38.4] à vitesse 1.0
  const s1End = Math.min(absT, 38.4)
  if (s1End > shatterAbsT) {
    acc += s1End - shatterAbsT
  }
  // Segment 2 : [38.4, 40.0] en bullet-time cinéma (vitesse = 0.18)
  const s2Start = Math.max(shatterAbsT, 38.4)
  const s2End = Math.min(absT, 40.0)
  if (s2End > s2Start) {
    acc += (s2End - s2Start) * 0.18
  }
  // Segment 3 : [40.0, 47.0] ré-accélération progressive de 0.18 jusqu'à 2.2
  if (absT > 40.0) {
    const dt3 = absT - 40.0
    const rampDur = 5.5
    const rampDt = Math.min(dt3, rampDur)
    // Intégrale de (0.18 + (2.02 / rampDur) * u) du
    acc += 0.18 * rampDt + (0.5 * (2.02 / rampDur)) * rampDt * rampDt
    if (dt3 > rampDur) {
      acc += (dt3 - rampDur) * 2.2
    }
  }
  return acc
}

// ---------------- ACTE V : LA RUPTURE MÉMORIELLE (38 -> 47 s) ----------------

export function renderAct5(ctx, w, h, t) {
  const lt = t - 38.0 // 0 -> 9.0 s
  const shatterAt = 0.42 // Brisure à t = 38.42 s -> entre immédiatement dans le bullet-time (38.4 -> 40.0 s)
  const cx = w * 0.5
  const cy = h * 0.5

  // Phase A (0 -> 0.42 s) : Alerte rouge/ambre, gel du ciel de 2046 + pixelisation corrompue
  if (lt < shatterAt) {
    const corr = smoothstep(0, shatterAt, lt)
    const jx = Math.sin(t * 74) * corr * 10
    const jy = Math.cos(t * 62) * corr * 6

    ctx.save()
    ctx.translate(jx, jy)
    drawGoldenAge2046Scene(ctx, w, h, 11.0, corr, t)
    ctx.restore()

    ctx.fillStyle = `rgba(220, 38, 38, ${(0.12 + corr * 0.24).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)

    for (let i = 0; i < PIXEL_CORRUPT_BLOCKS.length; i += 1) {
      const b = PIXEL_CORRUPT_BLOCKS[i]
      if (i / PIXEL_CORRUPT_BLOCKS.length > corr * 1.15) continue
      const bx = (b.x + b.shiftX * corr * 2.2) * w
      const by = b.y * h
      ctx.fillStyle =
        b.tone === 'crimson'
          ? 'rgba(244, 63, 94, 0.58)'
          : b.tone === 'amber'
            ? 'rgba(245, 158, 11, 0.55)'
            : 'rgba(34, 211, 238, 0.45)'
      ctx.fillRect(bx, by, b.w * w, b.h * h)
      ctx.strokeStyle = 'rgba(255, 245, 235, 0.5)'
      ctx.lineWidth = 1
      ctx.strokeRect(bx, by, b.w * w, b.h * h)
    }

    ctx.save()
    ctx.font = `600 ${Math.max(16, Math.floor(w * 0.02))}px "IBM Plex Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(255, 235, 220, 0.96)'
    ctx.fillText('ALERTE CRITIQUE // RUPTURE DE COHÉRENCE TEMPORELLE', cx, cy)
    ctx.restore()
    return
  }

  // Phase B & C (0.42 -> 9.0 s) : 64 éclats en bullet-time (38.4 -> 40.0 s : 0.18x, puis -> 2.2x) + retour 2046 -> 2026
  const st = lt - shatterAt // 0 -> 8.58 s
  const sp = clamp(st / 8.58, 0, 1)
  const reversePull = smoothstep(5.4, 8.25, st)
  const bulletTimeClock = computeBulletTimeClock(t, 38.0 + shatterAt)

  // 1. ARRIÈRE-PLAN : Vide abyssal traversé par l'écho mourant carmin/ambre de 2046
  ctx.fillStyle = '#03040a'
  ctx.fillRect(0, 0, w, h)

  const voidGlow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.hypot(cx, cy) * 0.78)
  voidGlow.addColorStop(0, `rgba(225, 29, 72, ${(0.28 * (1 - sp * 0.48)).toFixed(3)})`)
  voidGlow.addColorStop(0.38, `rgba(217, 119, 6, ${(0.18 * (1 - sp * 0.4)).toFixed(3)})`)
  voidGlow.addColorStop(0.7, `rgba(14, 74, 110, ${(0.12 * (1 - sp * 0.5)).toFixed(3)})`)
  voidGlow.addColorStop(1, 'rgba(3, 4, 10, 0)')
  ctx.fillStyle = voidGlow
  ctx.fillRect(0, 0, w, h)

  // Anneau d'anomalie fracturé et gradué en arrière-plan autour du compteur inversé
  const ringFade = (1 - smoothstep(5.8, 7.1, st)) * 0.52
  if (ringFade > 0.01) {
    const rMain = Math.min(w, h) * (0.3 + Math.sin(st * 1.4) * 0.012) * (1 - reversePull * 0.65)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-st * 0.16)
    ctx.strokeStyle = `rgba(244, 63, 94, ${ringFade.toFixed(3)})`
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(0, 0, rMain, 0.2, Math.PI * 0.85)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, rMain, Math.PI * 1.18, Math.PI * 1.85)
    ctx.stroke()

    ctx.strokeStyle = `rgba(251, 191, 36, ${(ringFade * 0.85).toFixed(3)})`
    ctx.lineWidth = 1.0
    ctx.beginPath()
    ctx.arc(0, 0, rMain * 1.14, -0.4, Math.PI * 0.42)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, rMain * 1.14, Math.PI * 0.68, Math.PI * 1.45)
    ctx.stroke()
    ctx.restore()
  }

  // Bandes statiques parasites subtiles
  ctx.save()
  for (let i = 0; i < GLITCH_STRIPS.length; i += 1) {
    const b = GLITCH_STRIPS[i]
    const y = ((b.yFrac + st * 0.16 * b.dir + 1) % 1) * h
    const bh = Math.max(1, b.hFrac * h * 0.55)
    const alpha = (1 - sp * 0.55) * (0.05 + Math.abs(Math.sin(t * b.speed + i)) * 0.1)
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(244, 63, 94, ${alpha.toFixed(3)})`
        : `rgba(251, 191, 36, ${(alpha * 0.85).toFixed(3)})`
    ctx.fillRect(0, y, w, bh)
  }
  ctx.restore()

  // 2. PLAN INTERMÉDIAIRE & PREMIER PLAN : 110 micro-paillettes + 64 éclats de verre en bullet-time !
  const zeroGTime = 1 - Math.exp(-bulletTimeClock * 0.72)
  const shardFade = 1 - smoothstep(7.3, 8.38, st)

  if (shardFade > 0.01) {
    // 110 paillettes de poussière de verre scintillant en apesanteur
    for (let i = 0; i < SHARD_SPARKLES.length; i += 1) {
      const spk = SHARD_SPARKLES[i]
      const sx = lerp(spk.x0 + spk.vx * zeroGTime, 0.5, reversePull * reversePull) * w
      const sy = lerp(spk.y0 + spk.vy * zeroGTime + Math.sin(bulletTimeClock * 1.15 + spk.phase) * 0.008, 0.5, reversePull * reversePull) * h
      const glint = (0.35 + 0.65 * Math.abs(Math.sin(t * 4.2 + spk.phase))) * shardFade
      ctx.fillStyle =
        spk.tone === 'gold'
          ? `rgba(255, 232, 168, ${glint.toFixed(3)})`
          : spk.tone === 'crimson'
            ? `rgba(253, 164, 175, ${glint.toFixed(3)})`
            : `rgba(165, 243, 252, ${glint.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(sx, sy, spk.size, 0, Math.PI * 2)
      ctx.fill()
    }

    // 64 éclats de verre biseautés reflétant des fragments de 2046 (bullet-time 0.18x -> 2.2x)
    const minDim = Math.min(w, h)
    for (let i = 0; i < GLASS_SHARDS_64.length; i += 1) {
      const sh = GLASS_SHARDS_64[i]
      const driftX = clamp(sh.cx + sh.vx * (0.28 + zeroGTime * 0.92), 0.04, 0.96)
      const driftY = clamp(
        sh.cy + sh.vy * (0.28 + zeroGTime * 0.92) + Math.sin(bulletTimeClock * 0.9 + i) * 0.012,
        0.14,
        0.86,
      )
      const x = lerp(driftX, 0.5, reversePull * reversePull) * w
      const y = lerp(driftY, 0.5, reversePull * reversePull) * h
      const r = sh.size * minDim * sh.zDepth * (1 - reversePull * 0.72)
      const rot = sh.rot0 + sh.vRot * bulletTimeClock * 0.36 - reversePull * 3.0

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.moveTo(sh.p1x * r, sh.p1y * r)
      ctx.lineTo(sh.p2x * r, sh.p2y * r)
      ctx.lineTo(sh.p3x * r, sh.p3y * r)
      ctx.lineTo(sh.p4x * r, sh.p4y * r)
      ctx.lineTo(sh.p5x * r, sh.p5y * r)
      ctx.closePath()

      // Reflet interne lumineux capturé dans chaque éclat de verre
      const shGrad = ctx.createLinearGradient(-r, -r, r, r)
      if (sh.tone === 'gold') {
        shGrad.addColorStop(0, `rgba(255, 240, 186, ${(shardFade * 0.62).toFixed(3)})`)
        shGrad.addColorStop(0.55, `rgba(217, 146, 54, ${(shardFade * 0.42).toFixed(3)})`)
        shGrad.addColorStop(1, `rgba(24, 48, 72, ${(shardFade * 0.5).toFixed(3)})`)
        ctx.strokeStyle = `rgba(255, 246, 208, ${(shardFade * 0.92).toFixed(3)})`
      } else if (sh.tone === 'crimson') {
        shGrad.addColorStop(0, `rgba(253, 164, 175, ${(shardFade * 0.55).toFixed(3)})`)
        shGrad.addColorStop(0.5, `rgba(190, 34, 68, ${(shardFade * 0.44).toFixed(3)})`)
        shGrad.addColorStop(1, `rgba(28, 12, 22, ${(shardFade * 0.5).toFixed(3)})`)
        ctx.strokeStyle = `rgba(254, 205, 211, ${(shardFade * 0.88).toFixed(3)})`
      } else if (sh.tone === 'cyan') {
        shGrad.addColorStop(0, `rgba(186, 246, 255, ${(shardFade * 0.56).toFixed(3)})`)
        shGrad.addColorStop(0.55, `rgba(28, 134, 172, ${(shardFade * 0.42).toFixed(3)})`)
        shGrad.addColorStop(1, `rgba(10, 26, 46, ${(shardFade * 0.52).toFixed(3)})`)
        ctx.strokeStyle = `rgba(165, 243, 252, ${(shardFade * 0.88).toFixed(3)})`
      } else {
        shGrad.addColorStop(0, `rgba(248, 250, 252, ${(shardFade * 0.5).toFixed(3)})`)
        shGrad.addColorStop(0.5, `rgba(148, 186, 212, ${(shardFade * 0.36).toFixed(3)})`)
        shGrad.addColorStop(1, `rgba(22, 42, 64, ${(shardFade * 0.48).toFixed(3)})`)
        ctx.strokeStyle = `rgba(255, 255, 255, ${(shardFade * 0.84).toFixed(3)})`
      }
      ctx.fillStyle = shGrad
      ctx.lineWidth = 1.25
      ctx.fill()
      ctx.stroke()

      // Arête de réfraction cristalline interne
      ctx.strokeStyle = `rgba(255, 255, 255, ${(shardFade * 0.52).toFixed(3)})`
      ctx.lineWidth = 0.75
      ctx.beginPath()
      ctx.moveTo(sh.p1x * r, sh.p1y * r)
      ctx.lineTo(sh.p3x * r * 0.72, sh.p3y * r * 0.72)
      ctx.stroke()
      ctx.restore()
    }
  }

  // 3. COMPTEUR INVERSÉ RAPIDE 2046 -> 2026 + TEXTE CHOC D'EFFACEMENT (avec halo sombre lisible)
  const revFrac = smoothstep(1.55, 7.2, st)
  const revYear = Math.max(2026, Math.round(2046 - revFrac * 20))
  const textAlpha = smoothstep(0.35, 1.0, st) * (1 - smoothstep(7.4, 8.2, st))

  if (textAlpha > 0.01) {
    ctx.save()
    // Halo d'isolement doux pour que les éclats en arrière-plan subliment le texte sans le brouiller
    const centerShade = ctx.createRadialGradient(cx, cy + 8, 24, cx, cy + 8, w * 0.34)
    centerShade.addColorStop(0, `rgba(3, 4, 10, ${(textAlpha * 0.82).toFixed(3)})`)
    centerShade.addColorStop(1, 'rgba(3, 4, 10, 0)')
    ctx.fillStyle = centerShade
    ctx.fillRect(cx - w * 0.35, cy - 130, w * 0.7, 270)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const jx = st < 1.2 || reversePull > 0.2 ? Math.sin(t * 78) * 3.5 : 0
    const yearSize = Math.max(48, Math.min(112, Math.floor(w * 0.086)))
    ctx.font = `600 ${yearSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(244, 63, 94, ${(textAlpha * 0.52).toFixed(3)})`
    ctx.fillText(String(revYear), cx - 3.2 + jx, cy - 34)
    ctx.fillStyle = `rgba(251, 191, 36, ${(textAlpha * 0.46).toFixed(3)})`
    ctx.fillText(String(revYear), cx + 3.2 + jx, cy - 34)
    ctx.fillStyle = `rgba(255, 246, 238, ${textAlpha.toFixed(3)})`
    ctx.fillText(String(revYear), cx + jx, cy - 34)

    const headSize = Math.max(16, Math.min(30, Math.floor(w * 0.024)))
    ctx.font = `600 ${headSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(251, 191, 36, ${textAlpha.toFixed(3)})`
    ctx.fillText('ANOMALIE INSTABLE — RETOUR EN 2026', cx, cy + 44)

    const subSize = Math.max(11.5, Math.min(16, Math.floor(w * 0.0135)))
    ctx.font = `500 ${subSize}px "IBM Plex Mono", monospace`
    ctx.fillStyle = `rgba(254, 205, 211, ${(textAlpha * 0.96).toFixed(3)})`
    ctx.fillText("VOS SOUVENIRS S'EFFACENT — STABILITÉ : 20 %", cx, cy + 78)
    ctx.restore()
  }

  if (st < 0.28) {
    const jolt = 1 - st / 0.28
    ctx.fillStyle = `rgba(255, 240, 230, ${(jolt * 0.85).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }

  if (reversePull > 0.1) {
    drawAnamorphicFlare(
      ctx,
      cx,
      cy,
      Math.min(w, h) * 0.34,
      reversePull * 0.62 * (1 - smoothstep(6.6, 7.4, st)),
      'crimson',
    )
  }
  if (st > 7.6) {
    const blackOut = smoothstep(7.6, 8.5, st)
    ctx.fillStyle = `rgba(2, 4, 8, ${blackOut.toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
  }
  drawCinemaVignette(ctx, w, h, 0.56)
}

// ---------------- ACTE VI : LE RÉVEIL DANS THE LAST ARCHIVE (47 -> 55 s) ----------------

function computeDoubleBlinkOpen(lt) {
  if (lt < 0.65) return 0
  if (lt < 2.2) return smoothstep(0.65, 2.2, lt) * 0.44
  if (lt < 2.65) return 0.44 - smoothstep(2.2, 2.65, lt) * 0.38 // Clignement 1
  if (lt < 3.55) return 0.06 + smoothstep(2.65, 3.55, lt) * 0.64
  if (lt < 3.95) return 0.7 - smoothstep(3.55, 3.95, lt) * 0.56 // Clignement 2
  if (lt < 5.75) return 0.14 + smoothstep(3.95, 5.75, lt) * 0.86
  return 1
}

export function renderAct6Wakeup(ctx, w, h, t) {
  const lt = t - WAKEUP_START_SEC // 0 -> 8.0 s
  ctx.clearRect(0, 0, w, h)

  const open = computeDoubleBlinkOpen(lt)

  if (lt > 0.7 && lt < 4.8) {
    const glare = Math.sin(clamp((lt - 0.7) / 4.1, 0, 1) * Math.PI) * 0.12 * open
    if (glare > 0.005) {
      ctx.fillStyle = `rgba(244, 250, 255, ${glare.toFixed(3)})`
      ctx.fillRect(0, 0, w, h)
    }
  }

  if (open >= 0.998) return

  const cy = h * 0.5
  const gapHalf = open * h * 0.64
  const curveDepth = (1 - open * 0.74) * h * 0.145
  const feather = Math.max(8, (1 - open) * 52)

  // Paupières anatomiques avec flou optique continu (shadowBlur = zéro banding !)
  ctx.save()
  ctx.fillStyle = '#020408'
  ctx.shadowColor = '#020408'
  ctx.shadowBlur = feather
  ctx.shadowOffsetX = 0

  // Paupière supérieure
  ctx.shadowOffsetY = 12 * (1 - open)
  ctx.beginPath()
  ctx.moveTo(-40, -40)
  ctx.lineTo(w + 40, -40)
  ctx.lineTo(w + 40, cy - gapHalf + curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy - gapHalf - curveDepth, -40, cy - gapHalf + curveDepth)
  ctx.closePath()
  ctx.fill()

  // Paupière inférieure
  ctx.shadowOffsetY = -12 * (1 - open)
  ctx.beginPath()
  ctx.moveTo(-40, h + 40)
  ctx.lineTo(w + 40, h + 40)
  ctx.lineTo(w + 40, cy + gapHalf - curveDepth)
  ctx.quadraticCurveTo(w * 0.5, cy + gapHalf + curveDepth, -40, cy + gapHalf - curveDepth)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  if (lt < 1.35) {
    const seep = Math.sin(clamp(lt / 1.35, 0, 1) * Math.PI) * 0.18
    ctx.fillStyle = `rgba(224, 246, 255, ${seep.toFixed(3)})`
    ctx.fillRect(0, cy - 2, w, 4)
  }
}
