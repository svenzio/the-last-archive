import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'
import { renderHoloBustOnContext } from '../ui/pioneerPortraitDraw'

// Géométrie panoramique incurvée (concave vers le visiteur en +Z, UV gauche -> droite sans miroir)
function createCurvedHoloArcGeometry(width = 3.45, height = 1.35, radius = 3.6, segX = 28) {
  const halfAngle = (width / radius) * 0.5
  const vertCount = (segX + 1) * 2
  const positions = new Float32Array(vertCount * 3)
  const uvs = new Float32Array(vertCount * 2)
  const indices = []

  let pPtr = 0
  let uPtr = 0
  for (let row = 0; row < 2; row += 1) {
    const y = row === 0 ? height * 0.5 : -height * 0.5
    const v = row === 0 ? 1 : 0
    for (let col = 0; col <= segX; col += 1) {
      const u = col / segX
      const angle = (u - 0.5) * 2 * halfAngle
      // x < 0 à gauche (u = 0), x > 0 à droite (u = 1), ailes recourbées vers +Z (visiteur)
      positions[pPtr] = Math.sin(angle) * radius
      positions[pPtr + 1] = y
      positions[pPtr + 2] = (1 - Math.cos(angle)) * radius
      pPtr += 3

      uvs[uPtr] = u
      uvs[uPtr + 1] = v
      uPtr += 2
    }
  }

  const stride = segX + 1
  for (let col = 0; col < segX; col += 1) {
    const a = col
    const b = stride + col
    const c = stride + col + 1
    const d = col + 1
    indices.push(a, b, d)
    indices.push(d, b, c)
  }

  const geo = new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines = 5) {
  if (!text) return 0
  const words = text.split(' ')
  const lines = []
  let cur = ''
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]
    const candidate = cur ? `${cur} ${word}` : word
    if (ctx.measureText(candidate).width > maxW && cur) {
      lines.push(cur)
      cur = word
    } else {
      cur = candidate
    }
  }
  if (cur) lines.push(cur)
  const count = Math.min(lines.length, maxLines)
  for (let i = 0; i < count; i += 1) {
    let line = lines[i]
    if (i === maxLines - 1 && lines.length > maxLines) {
      line = `${line.slice(0, Math.max(0, line.length - 1))}…`
    }
    ctx.fillText(line, x, y + i * lineH)
  }
  return count
}

function drawHoloPanelFrame(ctx, x, y, w, h, accent) {
  // Fond verre optique sombre translucide pour une lisibilité parfaite sur fond clair du musée 2046
  const grad = ctx.createLinearGradient(x, y, x, y + h)
  grad.addColorStop(0, 'rgba(6, 20, 36, 0.9)')
  grad.addColorStop(1, 'rgba(4, 13, 25, 0.94)')
  ctx.fillStyle = grad
  ctx.fillRect(x, y, w, h)

  // Fines scanlines optiques
  ctx.fillStyle = 'rgba(120, 224, 255, 0.035)'
  for (let sy = y; sy < y + h; sy += 6) {
    ctx.fillRect(x, sy, w, 2)
  }

  // Bordure fine cyan lumineuse
  ctx.strokeStyle = 'rgba(92, 212, 255, 0.5)'
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)

  // Réticules d'angles accentués
  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  const c = 22
  ctx.beginPath()
  ctx.moveTo(x + 2, y + c)
  ctx.lineTo(x + 2, y + 2)
  ctx.lineTo(x + c, y + 2)

  ctx.moveTo(x + w - c, y + 2)
  ctx.lineTo(x + w - 2, y + 2)
  ctx.lineTo(x + w - 2, y + c)

  ctx.moveTo(x + 2, y + h - c)
  ctx.lineTo(x + 2, y + h - 2)
  ctx.lineTo(x + c, y + h - 2)

  ctx.moveTo(x + w - c, y + h - 2)
  ctx.lineTo(x + w - 2, y + h - 2)
  ctx.lineTo(x + w - 2, y + h - c)
  ctx.stroke()
}

// Génère les 3 panneaux holographiques flottants (séparés par du vide transparent) dans 1 CanvasTexture 2048×800
function createExhibitHolo3DTexture(exhibit) {
  if (typeof document === 'undefined' || !exhibit) return null
  const W = 2048
  const H = 800
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, W, H)
  const accent = exhibit.accentColor || '#38bdf8'

  // ==================== AILE GAUCHE : MÉTRIQUES D'IMPACT & SPÉCS ====================
  const lx = 18
  const ly = 54
  const lw = 516
  const lh = 708
  drawHoloPanelFrame(ctx, lx, ly, lw, lh, accent)

  ctx.fillStyle = '#f5c26b'
  ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace'
  ctx.textAlign = 'left'
  ctx.fillText("MÉTRIQUES D'IMPACT 2046", lx + 26, ly + 44)

  ctx.strokeStyle = 'rgba(245, 194, 107, 0.35)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(lx + 26, ly + 58)
  ctx.lineTo(lx + lw - 26, ly + 58)
  ctx.stroke()

  const metrics = exhibit.impactMetrics || []
  let my = ly + 98
  for (let i = 0; i < metrics.length; i += 1) {
    const m = metrics[i]
    ctx.fillStyle = '#d6ecfb'
    ctx.font = '500 20px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(m.label, lx + 26, my)

    ctx.fillStyle = accent
    ctx.font = '700 21px "IBM Plex Mono", Consolas, monospace'
    ctx.textAlign = 'right'
    ctx.fillText(m.valueText, lx + lw - 26, my)

    // Barre de progression optique
    const barW = lw - 52
    ctx.fillStyle = 'rgba(130, 214, 255, 0.16)'
    ctx.fillRect(lx + 26, my + 12, barW, 12)

    const fillGrad = ctx.createLinearGradient(lx + 26, 0, lx + 26 + barW, 0)
    fillGrad.addColorStop(0, accent)
    fillGrad.addColorStop(1, '#f5c26b')
    ctx.fillStyle = fillGrad
    ctx.fillRect(lx + 26, my + 12, Math.max(12, (barW * m.percent) / 100), 12)

    my += 68
  }

  // Spécifications techniques
  const specTop = my + 18
  ctx.textAlign = 'left'
  ctx.fillStyle = accent
  ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('SPÉCIFICATIONS TECHNIQUES', lx + 26, specTop)

  ctx.strokeStyle = 'rgba(92, 212, 255, 0.25)'
  ctx.beginPath()
  ctx.moveTo(lx + 26, specTop + 12)
  ctx.lineTo(lx + lw - 26, specTop + 12)
  ctx.stroke()

  let sy = specTop + 44
  const notes = exhibit.technicalNotes || []
  ctx.fillStyle = '#dceefa'
  ctx.font = '400 18.5px "Space Grotesk", system-ui, sans-serif'
  for (let i = 0; i < notes.length; i += 1) {
    ctx.fillStyle = '#f5c26b'
    ctx.fillRect(lx + 26, sy - 11, 7, 7)
    ctx.fillStyle = '#dceefa'
    const lines = drawWrappedText(ctx, notes[i], lx + 44, sy, lw - 70, 25, 3)
    sy += Math.max(1, lines) * 25 + 14
  }

  // Bas d'aile gauche : origine & intégrité
  ctx.fillStyle = 'rgba(10, 32, 54, 0.8)'
  ctx.fillRect(lx + 22, ly + lh - 92, lw - 44, 70)
  ctx.strokeStyle = 'rgba(92, 212, 255, 0.28)'
  ctx.strokeRect(lx + 22, ly + lh - 92, lw - 44, 70)
  ctx.fillStyle = '#8cc2e0'
  ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('ORIGINE DU CONSORTIUM', lx + 34, ly + lh - 65)
  ctx.fillStyle = '#f0f9ff'
  ctx.font = '500 17px "Space Grotesk", system-ui, sans-serif'
  drawWrappedText(ctx, exhibit.origin, lx + 34, ly + lh - 38, lw - 165, 22, 1)
  ctx.fillStyle = '#6cf0b8'
  ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace'
  ctx.textAlign = 'right'
  ctx.fillText(exhibit.integrity || '99 %', lx + lw - 34, ly + lh - 40)

  // ==================== PANNEAU CENTRAL : FICHE SPATIALE PRINCIPALE ====================
  const cx = 562
  const cy = 18
  const cw = 924
  const ch = 764
  drawHoloPanelFrame(ctx, cx, cy, cw, ch, accent)

  // Barre supérieure lumineuse
  ctx.fillStyle = accent
  ctx.fillRect(cx + 2, cy + 2, cw - 4, 8)

  // Eyebrow + Année Horizon
  ctx.textAlign = 'left'
  ctx.fillStyle = accent
  ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText(`${exhibit.id}  //  ${exhibit.category}  //  HOLOGRAMME 2046`, cx + 32, cy + 48)

  // Badge Horizon année
  ctx.fillStyle = 'rgba(245, 194, 107, 0.14)'
  ctx.fillRect(cx + cw - 168, cy + 24, 138, 78)
  ctx.strokeStyle = '#f5c26b'
  ctx.lineWidth = 2
  ctx.strokeRect(cx + cw - 168, cy + 24, 138, 78)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f5c26b'
  ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('HORIZON', cx + cw - 99, cy + 48)
  ctx.fillStyle = '#fff8e6'
  ctx.font = '700 38px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(String(exhibit.year), cx + cw - 99, cy + 89)

  // Titre & sous-titre
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f6fbff'
  ctx.font = '700 42px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(exhibit.title, cx + 32, cy + 100, cw - 220)

  ctx.fillStyle = '#a8d1ea'
  ctx.font = '400 22px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(exhibit.subtitle, cx + 32, cy + 134, cw - 220)

  ctx.strokeStyle = 'rgba(92, 212, 255, 0.3)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx + 32, cy + 154)
  ctx.lineTo(cx + cw - 32, cy + 154)
  ctx.stroke()

  // 01 // L'INNOVATION
  ctx.fillStyle = accent
  ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText("01 // ARCHITECTURE DE L'INNOVATION", cx + 32, cy + 188)

  ctx.fillStyle = '#eaf6ff'
  ctx.font = '400 22px "Space Grotesk", system-ui, sans-serif'
  const dLines = drawWrappedText(ctx, exhibit.description, cx + 32, cy + 220, cw - 64, 30, 4)

  // 02 // IMPACT HUMAIN 2046
  const impTop = cy + 224 + dLines * 30 + 22
  ctx.fillStyle = accent
  ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('02 // IMPACT HUMAIN & CLIMATIQUE (2046)', cx + 32, impTop)

  ctx.fillStyle = '#cde6f7'
  ctx.font = '400 21px "Space Grotesk", system-ui, sans-serif'
  const iLines = drawWrappedText(ctx, exhibit.humanImpact, cx + 32, impTop + 31, cw - 64, 29, 3)

  // 03 // 3 JALONS CLÉS en ligne
  const milTop = impTop + 34 + iLines * 29 + 20
  ctx.fillStyle = accent
  ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('03 // TRAJECTOIRE 2026 → 2046', cx + 32, milTop)

  const milestones = (exhibit.milestones || []).slice(0, 3)
  const colW = (cw - 64 - 24) / 3
  for (let i = 0; i < milestones.length; i += 1) {
    const mx = cx + 32 + i * (colW + 12)
    const myCard = milTop + 14
    ctx.fillStyle = 'rgba(11, 32, 54, 0.78)'
    ctx.fillRect(mx, myCard, colW, 108)
    ctx.strokeStyle = 'rgba(92, 212, 255, 0.28)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(mx, myCard, colW, 108)

    ctx.fillStyle = '#f5c26b'
    ctx.font = '700 21px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(String(milestones[i].year), mx + 14, myCard + 30)

    ctx.fillStyle = '#dceefa'
    ctx.font = '400 16.5px "Space Grotesk", system-ui, sans-serif'
    drawWrappedText(ctx, milestones[i].label, mx + 14, myCard + 56, colW - 28, 22, 2)
  }

  // Encadré doré REPÈRE MÉMORIEL CLÉ (QCM 2046)
  if (exhibit.quizFact) {
    const qy = cy + ch - 122
    ctx.fillStyle = 'rgba(245, 194, 107, 0.13)'
    ctx.fillRect(cx + 32, qy, cw - 64, 94)
    ctx.strokeStyle = 'rgba(245, 194, 107, 0.65)'
    ctx.lineWidth = 2
    ctx.strokeRect(cx + 32, qy, cw - 64, 94)
    ctx.fillStyle = '#f5c26b'
    ctx.fillRect(cx + 32, qy, 7, 94)

    ctx.font = '700 16px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText('REPÈRE MÉMORIEL CLÉ · QCM 2046', cx + 52, qy + 26)

    ctx.fillStyle = '#fff6e4'
    ctx.font = '500 19px "Space Grotesk", system-ui, sans-serif'
    drawWrappedText(ctx, exhibit.quizFact, cx + 52, qy + 54, cw - 96, 26, 2)
  }

  // ==================== AILE DROITE : PORTRAIT HOLOGRAPHIQUE DU PIONNIER 2046 ====================
  const rx = 1514
  const ry = 54
  const rw = 516
  const rh = 708
  drawHoloPanelFrame(ctx, rx, ry, rw, rh, '#f5c26b')

  ctx.textAlign = 'left'
  ctx.fillStyle = '#f5c26b'
  ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText("FIGURE CLÉ DE L'ARCHIVE 2046", rx + 26, ry + 44)

  const pioneer = exhibit.pioneer
  if (pioneer) {
    // Buste holographique bleu/or dessiné directement en haute définition dans l'aile droite
    renderHoloBustOnContext(ctx, rx + 114, ry + 64, 288, 326, pioneer, accent)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#f5fbff'
    ctx.font = '700 30px "Space Grotesk", system-ui, sans-serif'
    ctx.fillText(pioneer.name, rx + rw * 0.5, ry + 432, rw - 44)

    ctx.fillStyle = '#8fd5f8'
    ctx.font = '500 19px "Space Grotesk", system-ui, sans-serif'
    const roleLines = drawWrappedText(
      ctx,
      pioneer.role,
      rx + rw * 0.5,
      ry + 464,
      rw - 52,
      25,
      2,
    )

    const instY = ry + 468 + Math.max(1, roleLines) * 25
    ctx.fillStyle = '#73a6c5'
    ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(pioneer.institution || '', rx + rw * 0.5, instY, rw - 44)

    // Citation encadrée
    const quoteTop = instY + 22
    ctx.fillStyle = 'rgba(245, 194, 107, 0.1)'
    ctx.fillRect(rx + 26, quoteTop, rw - 52, 126)
    ctx.fillStyle = '#f5c26b'
    ctx.fillRect(rx + 26, quoteTop, 5, 126)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#edf7ff'
    ctx.font = 'italic 19.5px Georgia, serif'
    drawWrappedText(ctx, `« ${pioneer.quote} »`, rx + 44, quoteTop + 34, rw - 82, 27, 4)
  }

  // Pied optique discret
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(155, 224, 255, 0.78)'
  ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace'
  ctx.fillText('PROJECTION SPATIALE 3D  ·  [ÉCHAP] FERMER', rx + rw * 0.5, ry + rh - 22)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const PANEL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PANEL_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uDeploy;
  uniform vec3 uAccent;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.02) discard;

    // Ligne de balayage optique discrète parcourant les 3 panneaux en temps réel
    float scanY = fract(-uTime * 0.22);
    float scanBand = smoothstep(0.055, 0.0, abs(vUv.y - scanY)) * 0.16;

    // Flash doux à l'allumage holographique (300 ms)
    float ignition = (1.0 - uDeploy) * 0.42;

    vec3 col = tex.rgb + uAccent * (scanBand + ignition);
    float alpha = tex.a * smoothstep(0.0, 0.25, uDeploy);
    gl_FragColor = vec4(col, alpha);
  }
`

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BEAM_FRAG = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uDeploy;
  varying vec2 vUv;

  void main() {
    // Cône lumineux doux montant du modèle 3D jusqu'au panneau holographique
    float fadeV = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float rays = 0.72 + 0.28 * sin(vUv.x * 37.699 + uTime * 1.8);
    float alpha = fadeV * rays * 0.22 * uDeploy;
    gl_FragColor = vec4(uAccent, alpha);
  }
`

// Projection holographique 3D diegétique flottant DIRECTEMENT AU-DESSUS du modèle 2046 sélectionné (+2 meshes max)
export function ExhibitHolo3D() {
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const beamRef = useRef(null)
  const deployRef = useRef(0)
  const currentYawRef = useRef(0)
  const lastExhibitIdRef = useRef(null)

  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)

  const activeHoloExhibit =
    selectedExhibit &&
    selectedExhibit.era !== '2006' &&
    eraMode !== '2006' &&
    !bedroomIntroActive &&
    collapsePhase === 'idle'
      ? selectedExhibit
      : null

  const geometries = useMemo(() => {
    const arcGeo = createCurvedHoloArcGeometry(3.45, 1.35, 3.6, 28)
    // Cône inversé : étroit au sommet du modèle (r = 0.28), large sous l'écran holographique (r = 1.25)
    const beamGeo = new THREE.CylinderGeometry(1.28, 0.26, 0.62, 24, 1, true)
    return { arcGeo, beamGeo }
  }, [])

  const panelTexture = useMemo(
    () => (activeHoloExhibit ? createExhibitHolo3DTexture(activeHoloExhibit) : null),
    [activeHoloExhibit],
  )

  const materials = useMemo(() => {
    const accentColor = new THREE.Color(activeHoloExhibit?.accentColor || '#38bdf8')
    const panelMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: panelTexture },
        uTime: { value: 0 },
        uDeploy: { value: 0 },
        uAccent: { value: accentColor },
      },
      vertexShader: PANEL_VERT,
      fragmentShader: PANEL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })

    const beamMat = new THREE.ShaderMaterial({
      uniforms: {
        uAccent: { value: accentColor },
        uTime: { value: 0 },
        uDeploy: { value: 0 },
      },
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    })

    return { panelMat, beamMat }
  }, [activeHoloExhibit, panelTexture])

  useEffect(() => {
    return () => {
      geometries.arcGeo.dispose()
      geometries.beamGeo.dispose()
    }
  }, [geometries])

  useEffect(() => {
    return () => {
      panelTexture?.dispose()
      materials.panelMat.dispose()
      materials.beamMat.dispose()
    }
  }, [panelTexture, materials])

  useFrame((state, delta) => {
    const root = rootRef.current
    const panel = panelRef.current
    if (!root || !panel || !activeHoloExhibit) return

    const dt = Math.min(delta, 0.05)
    const elapsed = state.clock.elapsedTime
    const [exX, , exZ] = activeHoloExhibit.position

    // Réinitialise l'animation de déploiement vertical (300 ms) à chaque nouvelle œuvre
    if (lastExhibitIdRef.current !== activeHoloExhibit.id) {
      lastExhibitIdRef.current = activeHoloExhibit.id
      deployRef.current = 0
      // Orientation initiale vers l'allée centrale (+X si stand à gauche, -X si stand à droite)
      currentYawRef.current = exX < 0 ? Math.PI * 0.5 : -Math.PI * 0.5
    }

    deployRef.current = Math.min(1, deployRef.current + dt / 0.3)
    const ease = 1 - Math.pow(1 - deployRef.current, 3)

    // Oriente doucement la projection vers le visiteur (bornée pour ne jamais rentrer dans le mur)
    const camX = state.camera.position.x
    const camZ = state.camera.position.z
    const baseYaw = exX < 0 ? Math.PI * 0.5 : -Math.PI * 0.5
    const desiredYaw = Math.atan2(camX - exX, camZ - exZ)
    let diffFromBase = desiredYaw - baseYaw
    while (diffFromBase > Math.PI) diffFromBase -= Math.PI * 2
    while (diffFromBase < -Math.PI) diffFromBase += Math.PI * 2
    const clampedTargetYaw = baseYaw + THREE.MathUtils.clamp(diffFromBase, -0.62, 0.62)

    let stepYaw = clampedTargetYaw - currentYawRef.current
    while (stepYaw > Math.PI) stepYaw -= Math.PI * 2
    while (stepYaw < -Math.PI) stepYaw += Math.PI * 2
    currentYawRef.current += stepYaw * Math.min(1, dt * 6)

    // Positionnée directement AU-DESSUS du modèle 3D (modèle à y = 1.92 -> hologramme à y = 3.16, incliné doucement vers les yeux)
    const bob = Math.sin(elapsed * 1.45) * 0.022
    const aisleShift = exX < 0 ? 0.24 : -0.24
    root.position.set(exX + aisleShift, 0, exZ)
    root.rotation.y = currentYawRef.current

    panel.position.y = 3.16 + bob - (1 - ease) * 0.42
    panel.rotation.x = 0.06
    panel.scale.set(0.92 + 0.08 * ease, Math.max(0.04, ease), 1)

    const pMat = panel.material
    if (pMat?.uniforms) {
      pMat.uniforms.uTime.value = elapsed
      pMat.uniforms.uDeploy.value = ease
    }
    const bMat = beamRef.current?.material
    if (bMat?.uniforms) {
      bMat.uniforms.uTime.value = elapsed
      bMat.uniforms.uDeploy.value = ease
    }
  })

  if (!activeHoloExhibit || !panelTexture) {
    return null
  }

  return (
    <group
      ref={rootRef}
      name="exhibit-holo-3d-display"
      userData={{ holoExhibitId: activeHoloExhibit.id }}
    >
      {/* Faisceau volumétrique montant directement du modèle 3D vers les panneaux */}
      <mesh
        ref={beamRef}
        geometry={geometries.beamGeo}
        material={materials.beamMat}
        position={[0, 2.34, 0.08]}
        frustumCulled={false}
        name="holo-3d-beam"
      />

      {/* Panneaux holographiques panoramiques incurvés flottant au-dessus du modèle */}
      <mesh
        ref={panelRef}
        geometry={geometries.arcGeo}
        material={materials.panelMat}
        position={[0, 3.16, 0]}
        frustumCulled={false}
        name="holo-3d-panels"
      />
    </group>
  )
}
