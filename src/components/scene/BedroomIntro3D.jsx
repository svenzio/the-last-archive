import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'
import { WAKEUP_START_SEC } from '../../data/cinematicActs'

// Zone isolée 42 m au-dessus du musée — entièrement démontée dès introDone === true (+0 draw call en jeu)
export const BEDROOM_ORIGIN_Y = 42

const BED_SLAT_COUNT = 12
const SKYLINE_TOWER_COUNT = 16
const FLYING_VEHICLE_COUNT = 28
const SUNBEAM_COUNT = 3
const DUST_MOTE_COUNT = 48
const HAND_PART_COUNT = 12
const WALL_PANEL_COUNT = 6

// Objets réutilisés hors boucle useFrame (0 allocation mémoire par frame)
const _dummy = new THREE.Object3D()
const _camPos = new THREE.Vector3()
const _lookTarget = new THREE.Vector3()
const _handRoot = new THREE.Object3D()
const _handLocal = new THREE.Matrix4()
const _handWorld = new THREE.Matrix4()
const _nightBg = new THREE.Color('#0c1424')
const _morningBg = new THREE.Color('#cfe4f6')
const _nightFog = new THREE.Color('#10192b')
const _morningFog = new THREE.Color('#e2edf5')
const _nightWall = new THREE.Color('#667084')
const _morningWall = new THREE.Color('#f4efe6')
const _nightSky = new THREE.Color('#24385c')
const _morningSky = new THREE.Color('#fff9ee')
const _nightGround = new THREE.Color('#1f1c26')
const _morningGround = new THREE.Color('#dbc6aa')
const _lampNightColor = new THREE.Color('#ffbe78')
const _lampDayColor = new THREE.Color('#fff1dc')
const _tmpColor = new THREE.Color()

function smoothstep(e0, e1, x) {
  const u = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1)
  return u * u * (3 - 2 * u)
}

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

// Poussières dorées fines strictement confinées dans la baie vitrée (jamais devant l'objectif ou l'horloge)
const DUST_SEEDS = Array.from({ length: DUST_MOTE_COUNT }, (_, i) => ({
  x: -2.65 + seeded(i * 11 + 1) * 2.75,
  y: 0.45 + seeded(i * 17 + 2) * 2.25,
  z: -3.2 + seeded(i * 23 + 3) * 1.55,
  speed: 0.032 + seeded(i * 29 + 4) * 0.052,
  phase: seeded(i * 37 + 5) * Math.PI * 2,
  size: 0.0036 + seeded(i * 43 + 6) * 0.004,
}))

// 16 tours 3D solaires en parallaxe sur les flancs et l'horizon bas (laissent le ciel et les couloirs aériens dégagés)
const SKYLINE_TOWERS = Array.from({ length: SKYLINE_TOWER_COUNT }, (_, i) => {
  const isLeft = i < 8
  const idx = isLeft ? i : i - 8
  const baseX = isLeft ? -14.5 + idx * 1.55 : 1.6 + idx * 1.65
  const depth = -15.5 - seeded(i * 19 + 2) * 10.5
  const width = 1.1 + seeded(i * 31 + 4) * 1.35
  const height = 3.8 + seeded(i * 47 + 7) * 5.2
  return { x: baseX, z: depth, w: width, h: height, d: 1.1 + seeded(i * 53 + 9) * 1.1 }
})

// 28 véhicules volants / navettes / drones civils sur 3 couloirs aériens (parallaxe réaliste, 1 seul InstancedMesh)
const FLYING_VEHICLES = Array.from({ length: FLYING_VEHICLE_COUNT }, (_, i) => {
  // 0..5 : drones civils / maintenance proches de la baie vitrée (z: -5.2..-7.2)
  // 6..17 : navettes intermédiaires bidirectionnelles (z: -8.6..-13.0)
  // 18..27 : express lointains haute altitude entre les tours (z: -15.0..-21.0)
  const lane = i < 6 ? 0 : i < 18 ? 1 : 2
  const dir = i % 2 === 0 ? 1 : -1
  const span = lane === 0 ? 16 : lane === 1 ? 26 : 34
  // Répartition initiale équilibrée pour garantir des passages visibles en permanence devant la baie vitrée
  const laneIndex = lane === 0 ? i : lane === 1 ? i - 6 : i - 18
  const laneCount = lane === 0 ? 6 : lane === 1 ? 12 : 10
  const startFrac = (laneIndex + 0.35 + seeded(i * 13 + 7) * 0.3) / laneCount

  const z =
    lane === 0
      ? -5.3 - seeded(i * 17 + 1) * 1.9
      : lane === 1
        ? -8.8 - seeded(i * 23 + 3) * 4.2
        : -15.0 - seeded(i * 29 + 5) * 6.0
  const y =
    lane === 0
      ? 1.15 + seeded(i * 31 + 2) * 1.45
      : lane === 1
        ? 0.95 + seeded(i * 37 + 4) * 2.25
        : 1.7 + seeded(i * 41 + 6) * 2.6
  const speed =
    lane === 0
      ? 1.25 + seeded(i * 43 + 8) * 1.15
      : lane === 1
        ? 2.4 + seeded(i * 47 + 2) * 1.9
        : 3.8 + seeded(i * 53 + 9) * 2.8
  const scale =
    lane === 0
      ? 0.24 + seeded(i * 59 + 3) * 0.1
      : lane === 1
        ? 0.42 + seeded(i * 61 + 5) * 0.22
        : 0.56 + seeded(i * 67 + 7) * 0.26

  return {
    lane,
    dir,
    span,
    startX: -span * 0.5 + startFrac * span,
    y,
    z,
    speed,
    scale,
    bobAmp: lane === 0 ? 0.055 : 0.085,
    bobFreq: 1.5 + seeded(i * 71 + 2) * 1.6,
    phase: seeded(i * 73 + 4) * Math.PI * 2,
  }
})

// ---------------- TEXTURES PBR PROCÉDURALES HAUTE DÉFINITION (0 €, 100 % OFFLINE) ----------------

function createOakParquetTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#b99972'
  ctx.fillRect(0, 0, 512, 512)

  const rows = 8
  const plankH = 512 / rows
  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * 128
    for (let c = -1; c < 3; c += 1) {
      const px = c * 256 + offset
      const py = r * plankH
      const tone = (seeded(r * 13 + c * 7) - 0.5) * 20
      const cr = Math.round(184 + tone)
      const cg = Math.round(152 + tone * 0.85)
      const cb = Math.round(114 + tone * 0.65)
      ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`
      ctx.fillRect(px + 1, py + 1, 254, plankH - 2)

      ctx.strokeStyle = `rgba(92, 66, 40, ${(0.08 + seeded(r * 19 + c) * 0.07).toFixed(3)})`
      ctx.lineWidth = 1
      for (let g = 0; g < 6; g += 1) {
        const gy = py + 8 + g * (plankH / 6.5)
        ctx.beginPath()
        ctx.moveTo(px + 2, gy)
        ctx.bezierCurveTo(px + 86, gy + (g % 2 === 0 ? 2 : -2), px + 172, gy - 1.5, px + 252, gy + 1)
        ctx.stroke()
      }

      ctx.strokeStyle = 'rgba(72, 50, 32, 0.25)'
      ctx.strokeRect(px + 0.5, py + 0.5, 255, plankH - 1)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3.2, 3.6)
  tex.anisotropy = 4
  return tex
}

function createPlasterWallTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f3eee6'
  ctx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 520; i += 1) {
    const x = seeded(i * 11 + 3) * 256
    const y = seeded(i * 17 + 7) * 256
    const r = 8 + seeded(i * 29 + 1) * 22
    const bright = seeded(i * 37 + 5) > 0.45
    ctx.fillStyle = bright ? 'rgba(255, 253, 249, 0.05)' : 'rgba(182, 170, 155, 0.035)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 1.5)
  return tex
}

function createLinenFabricTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f0ece4'
  ctx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 256; i += 3) {
    ctx.fillStyle = i % 6 === 0 ? 'rgba(138, 126, 112, 0.07)' : 'rgba(255, 253, 248, 0.08)'
    ctx.fillRect(0, i, 256, 1)
    ctx.fillRect(i, 0, 1, 256)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(5, 5)
  return tex
}

function createSoftSunbeamTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, 256, 256)
  const rad = ctx.createRadialGradient(128, 112, 10, 128, 128, 122)
  rad.addColorStop(0, 'rgba(255, 244, 212, 0.72)')
  rad.addColorStop(0.38, 'rgba(255, 236, 192, 0.36)')
  rad.addColorStop(0.72, 'rgba(255, 228, 178, 0.1)')
  rad.addColorStop(1, 'rgba(255, 224, 170, 0)')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, 256, 256)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createTowerFacadeTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, 256, 512)
  grad.addColorStop(0, '#f4f2ec')
  grad.addColorStop(0.55, '#dce6ef')
  grad.addColorStop(1, '#bccbd8')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 512)

  for (let row = 0; row < 20; row += 1) {
    const y = 14 + row * 24
    if (row % 5 === 3) {
      ctx.fillStyle = '#4e9b78'
      ctx.fillRect(14, y, 228, 10)
      ctx.fillStyle = '#e7c98f'
      ctx.fillRect(12, y + 10, 232, 3)
    } else {
      ctx.fillStyle = row % 2 === 0 ? 'rgba(130, 176, 208, 0.56)' : 'rgba(255, 240, 206, 0.44)'
      for (let col = 0; col < 5; col += 1) {
        ctx.fillRect(18 + col * 46, y, 36, 14)
      }
    }
  }

  ctx.fillStyle = 'rgba(255, 246, 222, 0.72)'
  ctx.fillRect(238, 0, 18, 512)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createSkyline2046Texture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#3e7db6')
  sky.addColorStop(0.32, '#7bb1da')
  sky.addColorStop(0.64, '#f0d8af')
  sky.addColorStop(0.84, '#fff4d6')
  sky.addColorStop(1, '#ede3d1')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)

  const sun = ctx.createRadialGradient(540, 265, 16, 540, 265, 340)
  sun.addColorStop(0, 'rgba(255, 253, 242, 0.98)')
  sun.addColorStop(0.24, 'rgba(255, 236, 188, 0.72)')
  sun.addColorStop(0.58, 'rgba(255, 224, 174, 0.18)')
  sun.addColorStop(1, 'rgba(255, 224, 174, 0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, 1024, 512)

  ctx.strokeStyle = 'rgba(255, 250, 234, 0.54)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.ellipse(512, 245, 450, 92, -0.09, Math.PI * 1.05, Math.PI * 1.97)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(186, 238, 252, 0.42)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.ellipse(512, 248, 370, 74, -0.09, Math.PI * 1.06, Math.PI * 1.96)
  ctx.stroke()

  for (let c = 0; c < 10; c += 1) {
    const cx = 80 + seeded(c * 23 + 4) * 860
    const cy = 54 + seeded(c * 31 + 9) * 135
    const cw = 120 + seeded(c * 17 + 2) * 190
    const g = ctx.createLinearGradient(cx - cw * 0.5, cy, cx + cw * 0.5, cy)
    g.addColorStop(0, 'rgba(255, 250, 240, 0)')
    g.addColorStop(0.5, 'rgba(255, 250, 240, 0.28)')
    g.addColorStop(1, 'rgba(255, 250, 240, 0)')
    ctx.fillStyle = g
    ctx.fillRect(cx - cw * 0.5, cy, cw, 11)
  }

  const horizonY = 398
  for (let i = 0; i < 36; i += 1) {
    const bx = i * 29 - 8 + seeded(i * 13) * 10
    const bw = 18 + seeded(i * 17 + 2) * 28
    const bh = 62 + seeded(i * 29 + 5) * 160
    const by = horizonY - bh
    const near = i % 3 === 0

    ctx.fillStyle = near ? 'rgba(128, 154, 178, 0.78)' : 'rgba(168, 190, 210, 0.58)'
    ctx.fillRect(bx, by, bw, bh + 120)

    ctx.fillStyle = near ? 'rgba(252, 249, 242, 0.94)' : 'rgba(246, 243, 236, 0.68)'
    ctx.fillRect(bx + bw * 0.48, by + 2, bw * 0.5, bh + 118)

    if (near) {
      ctx.fillStyle = 'rgba(66, 158, 122, 0.72)'
      ctx.fillRect(bx + 3, by + bh * 0.34, bw - 6, 4.5)
      ctx.fillRect(bx + 3, by + bh * 0.62, bw - 6, 4.5)
    }
  }

  ctx.fillStyle = 'rgba(255, 250, 236, 0.72)'
  ctx.beginPath()
  ctx.arc(520, horizonY, 56, Math.PI, 0)
  ctx.fill()
  ctx.strokeStyle = 'rgba(232, 192, 118, 0.85)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(520, horizonY, 56, Math.PI, 0)
  ctx.stroke()

  const haze = ctx.createLinearGradient(0, 320, 0, 512)
  haze.addColorStop(0, 'rgba(255, 246, 224, 0)')
  haze.addColorStop(0.58, 'rgba(255, 244, 218, 0.44)')
  haze.addColorStop(1, 'rgba(238, 230, 218, 0.82)')
  ctx.fillStyle = haze
  ctx.fillRect(0, 320, 1024, 192)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Texture Smart Glass gravée dans la baie vitrée panoramique (Detroit / Blade Runner 2049 matin solaire)
function createSmartGlassHudTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 700
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, 1024, 700)

  // Bandeau gravé sobre dans l'angle supérieur gauche de la vitre (zéro cliché criard)
  ctx.fillStyle = 'rgba(12, 22, 34, 0.28)'
  ctx.fillRect(36, 30, 628, 44)
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.48)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(36, 30, 628, 44)

  ctx.font = '600 18px "IBM Plex Mono", monospace'
  ctx.fillStyle = 'rgba(246, 252, 255, 0.92)'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText('LILLE · SECTEUR NORD · 03 DÉC. 2046 · 18°C · AIR PUR 99%', 52, 52)

  // Repère discret d'altitude & trafic aérien dans le coin bas-gauche de la vitre (fond verre fumé lisible sur tours claires)
  ctx.fillStyle = 'rgba(12, 22, 34, 0.34)'
  ctx.fillRect(36, 634, 498, 34)
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.36)'
  ctx.lineWidth = 1.2
  ctx.strokeRect(36, 634, 498, 34)
  ctx.font = '500 13px "IBM Plex Mono", monospace'
  ctx.fillStyle = 'rgba(244, 251, 255, 0.92)'
  ctx.fillText('SMART GLASS v4.6  //  ALT. 184 M  ·  COULOIRS AÉRIENS ACTIFS', 50, 651)

  // Coins optiques minimalistes gravés aux quatre angles du vitrage
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.36)'
  ctx.lineWidth = 2
  const m = 22
  const c = 26
  ctx.beginPath()
  ctx.moveTo(m, m + c)
  ctx.lineTo(m, m)
  ctx.lineTo(m + c, m)
  ctx.moveTo(1024 - m - c, m)
  ctx.lineTo(1024 - m, m)
  ctx.lineTo(1024 - m, m + c)
  ctx.moveTo(m, 700 - m - c)
  ctx.lineTo(m, 700 - m)
  ctx.lineTo(m + c, 700 - m)
  ctx.moveTo(1024 - m - c, 700 - m)
  ctx.lineTo(1024 - m, 700 - m)
  ctx.lineTo(1024 - m, 700 - m - c)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Texture profil latéral aérodynamique (V = hauteur Y ! Coque anthracite/titane, verrière noire fumée, phares cyan/blanc, feux ambre/rouge)
function createFlyingVehicleTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // U = 0 (arrière / tail) -> U = 1 (avant / nose), V = 0 (bas) -> V = 1 (haut — canvas Y inversé : y=0 est le toit !)
  const hull = ctx.createLinearGradient(0, 0, 0, 128)
  hull.addColorStop(0.0, '#465264')
  hull.addColorStop(0.32, '#2d3746')
  hull.addColorStop(0.58, '#1e2632')
  hull.addColorStop(0.84, '#151b24')
  hull.addColorStop(1.0, '#0e131b')
  ctx.fillStyle = hull
  ctx.fillRect(0, 0, 256, 128)

  // Bande supérieure titane brossé clair (contraste architectural sur le ciel matinal)
  ctx.fillStyle = '#8b99ab'
  ctx.fillRect(28, 56, 200, 10)
  ctx.fillStyle = 'rgba(238, 246, 255, 0.68)'
  ctx.fillRect(42, 58, 174, 3)

  // Verrière panoramique fumée profilée (moitié supérieure centrale-avant, très lisible de côté)
  ctx.fillStyle = '#09111c'
  ctx.beginPath()
  ctx.moveTo(64, 52)
  ctx.lineTo(94, 14)
  ctx.lineTo(176, 16)
  ctx.lineTo(212, 52)
  ctx.closePath()
  ctx.fill()

  // Reflet bleu ciel matinal sur la verrière
  const glassRefl = ctx.createLinearGradient(96, 14, 186, 48)
  glassRefl.addColorStop(0, 'rgba(176, 226, 255, 0.58)')
  glassRefl.addColorStop(0.55, 'rgba(122, 198, 238, 0.22)')
  glassRefl.addColorStop(1, 'rgba(14, 24, 38, 0)')
  ctx.fillStyle = glassRefl
  ctx.beginPath()
  ctx.moveTo(98, 20)
  ctx.lineTo(166, 21)
  ctx.lineTo(192, 44)
  ctx.lineTo(80, 44)
  ctx.closePath()
  ctx.fill()

  // Nacelles propulsives inférieures sombres
  ctx.fillStyle = '#0c1118'
  ctx.fillRect(44, 86, 152, 26)
  ctx.fillStyle = 'rgba(94, 224, 255, 0.42)'
  ctx.fillRect(58, 96, 36, 6)
  ctx.fillRect(142, 96, 36, 6)

  // Feux arrière ROUGE / AMBRE intenses (u: 0.0..0.16)
  ctx.fillStyle = '#ff3b1f'
  ctx.fillRect(0, 44, 34, 42)
  ctx.fillStyle = '#ff9842'
  ctx.fillRect(0, 54, 22, 22)
  ctx.fillStyle = '#ffe2a8'
  ctx.fillRect(0, 60, 10, 10)

  // Phares avant BLANC GLACÉ / CYAN intenses (u: 0.85..1.0)
  ctx.fillStyle = '#4ce2ff'
  ctx.fillRect(218, 46, 38, 38)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(230, 54, 26, 22)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Texture lueur directionnelle de navigation (sillage ambre/rouge derrière + faisceau blanc/cyan devant)
function createVehicleLightTrailTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, 256, 64)

  // Sillage arrière ambre-crimson (u: 0.0..0.44)
  const rear = ctx.createLinearGradient(0, 32, 114, 32)
  rear.addColorStop(0.0, 'rgba(255, 76, 36, 0)')
  rear.addColorStop(0.45, 'rgba(255, 92, 42, 0.36)')
  rear.addColorStop(0.88, 'rgba(255, 168, 86, 0.85)')
  rear.addColorStop(1.0, 'rgba(255, 168, 86, 0)')
  ctx.fillStyle = rear
  ctx.fillRect(0, 24, 114, 16)

  // Faisceau phare avant cyan-blanc (u: 0.62..1.0)
  const front = ctx.createLinearGradient(158, 32, 256, 32)
  front.addColorStop(0.0, 'rgba(220, 248, 255, 0)')
  front.addColorStop(0.16, 'rgba(240, 252, 255, 0.9)')
  front.addColorStop(0.58, 'rgba(116, 228, 255, 0.34)')
  front.addColorStop(1.0, 'rgba(116, 228, 255, 0)')
  ctx.fillStyle = front
  ctx.fillRect(158, 22, 98, 20)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Géométrie sculptée anguleuse d'aérocar / navette 2046 (UV U = arrière->nez, UV V = bas->toit pour profil latéral ultra-net !)
function createAerodynamicShuttleGeometry() {
  const geo = new THREE.BoxGeometry(2.05, 0.44, 0.78, 8, 3, 2)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) // -1.025 (arrière) -> +1.025 (nez)
    const y = pos.getY(i) // -0.22 -> +0.22
    const z = pos.getZ(i)
    const u = THREE.MathUtils.clamp((x + 1.025) / 2.05, 0, 1)
    const vRaw = THREE.MathUtils.clamp((y + 0.22) / 0.44, 0, 1)

    // Nez en coin affûté (wedge) + toit cabine anguleux + queue propulsive carénée (zéro silhouette soucoupe !)
    let topProfile = 1.0
    if (u > 0.68) {
      topProfile = 1.0 - ((u - 0.68) / 0.32) * 0.72
    } else if (u < 0.24) {
      topProfile = 0.78 + (u / 0.24) * 0.22
    } else if (u > 0.34 && u < 0.66) {
      topProfile = 1.18
    }

    const bottomProfile = u > 0.78 ? 0.65 : u < 0.14 ? 0.72 : 1.0
    const ny = y >= 0 ? y * topProfile : y * bottomProfile
    // Rétrécissement de la cabine sur le toit + jupes latérales plus larges en bas
    const widthTaper =
      (u > 0.75 ? 1.0 - ((u - 0.75) / 0.25) * 0.48 : u < 0.15 ? 0.86 : 1.0) *
      (y > 0.05 ? 0.74 : 1.05)
    const nz = z * widthTaper

    pos.setXYZ(i, x, ny, nz)
    // Mappe U = longueur (arrière -> avant) et V = hauteur (bas -> toit) afin que les flancs face caméra affichent verrière + phares !
    uv.setXY(i, u, vRaw)
  }
  geo.computeVertexNormals()
  return geo
}

// Écran holographique translucide incliné sur le bureau 2046
function createHoloDeskDisplayTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 288
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, 512, 288)
  grad.addColorStop(0, 'rgba(18, 42, 62, 0.72)')
  grad.addColorStop(1, 'rgba(10, 26, 40, 0.56)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 288)

  ctx.strokeStyle = 'rgba(130, 224, 248, 0.75)'
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, 496, 272)

  ctx.fillStyle = 'rgba(244, 212, 148, 0.94)'
  ctx.font = '600 18px "IBM Plex Mono", monospace'
  ctx.fillText('CHRONOS WORKSPACE // 03 DÉC. 2046', 26, 44)

  ctx.fillStyle = 'rgba(156, 232, 250, 0.76)'
  ctx.font = '500 13px "IBM Plex Mono", monospace'
  ctx.fillText('ÉNERGIE SOLAIRE ORBITALE : 100 % · LILLE NORD', 26, 76)

  // Courbe télémétrique épurée
  ctx.strokeStyle = 'rgba(124, 232, 184, 0.88)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  for (let k = 0; k <= 32; k += 1) {
    const x = 28 + (k / 32) * 456
    const y = 175 + Math.sin(k * 0.42) * 28 + Math.cos(k * 0.85) * 12
    if (k === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  ctx.fillStyle = 'rgba(165, 243, 252, 0.42)'
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(28 + i * 116, 228, 96, 24)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createFramedArtTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 340
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#efe9de'
  ctx.fillRect(0, 0, 256, 340)
  ctx.fillStyle = '#2b3645'
  ctx.beginPath()
  ctx.arc(128, 148, 66, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#cc9f5e'
  ctx.beginPath()
  ctx.arc(154, 184, 48, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1e242d'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(46, 258)
  ctx.lineTo(210, 258)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Horloge murale en verre sobre (CanvasTexture HD mise à jour uniquement aux bascules d'état)
function paintWallClockCanvas(ctx, mode) {
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  ctx.clearRect(0, 0, w, h)

  const is2026 = mode === '2026'
  const isShock = mode === '2046-shock'

  const bg = ctx.createLinearGradient(0, 0, w, h)
  if (is2026) {
    bg.addColorStop(0, '#0a0f18')
    bg.addColorStop(1, '#111827')
  } else {
    bg.addColorStop(0, '#10151e')
    bg.addColorStop(1, '#18212f')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = isShock
    ? 'rgba(235, 114, 88, 0.88)'
    : is2026
      ? 'rgba(120, 148, 184, 0.35)'
      : 'rgba(222, 188, 134, 0.62)'
  ctx.lineWidth = 5
  ctx.strokeRect(14, 14, w - 28, h - 28)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = '500 28px "IBM Plex Mono", monospace'
  ctx.fillStyle = is2026 ? '#7b92b2' : '#c9b492'
  ctx.fillText(is2026 ? 'LILLE · MODE NUIT · 19°C' : 'LILLE · SECTEUR NORD · 18°C', w * 0.5, 68)

  ctx.fillStyle = isShock ? 'rgba(235, 114, 88, 0.5)' : 'rgba(226, 232, 240, 0.16)'
  ctx.fillRect(68, 102, w - 136, 2)

  ctx.font = '600 154px "IBM Plex Mono", monospace'
  ctx.fillStyle = is2026 ? '#9fb5d1' : '#f7f3eb'
  ctx.fillText(is2026 ? '02:14' : '08:12', w * 0.5, 224)

  ctx.font = '700 84px "IBM Plex Mono", monospace'
  ctx.fillStyle = is2026 ? '#c5d4e6' : isShock ? '#ffcf86' : '#f0c678'
  ctx.fillText(is2026 ? '03 DÉC. 2026' : '03 DÉC. 2046', w * 0.5, 366)

  if (isShock) {
    ctx.fillStyle = 'rgba(185, 48, 42, 0.28)'
    ctx.fillRect(108, 424, w - 216, 54)
    ctx.strokeStyle = 'rgba(242, 116, 92, 0.88)'
    ctx.lineWidth = 2.5
    ctx.strokeRect(108, 424, w - 216, 54)
    ctx.font = '600 32px "IBM Plex Mono", monospace'
    ctx.fillStyle = '#ffd9d2'
    ctx.fillText('SYNCHRO HORLOGE · +20 ANS', w * 0.5, 452)
  } else {
    ctx.font = '500 24px "IBM Plex Mono", monospace'
    ctx.fillStyle = is2026 ? 'rgba(148, 163, 184, 0.62)' : 'rgba(226, 218, 204, 0.72)'
    ctx.fillText(
      is2026 ? 'ALARME PROGRAMMÉE · 07:30' : 'AIR PUR 99 % · COULOIRS AÉRIENS ACTIFS',
      w * 0.5,
      452,
    )
  }
}

function createSculptedDuvetGeometry() {
  const geo = new THREE.PlaneGeometry(1.98, 2.04, 24, 24)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const nx = x / 0.99
    const nz = z / 1.02
    const edgeDropX = Math.max(0, Math.abs(nx) - 0.78) / 0.22
    const edgeDropZ = Math.max(0, -nz - 0.8) / 0.2
    const legMound =
      Math.exp(-Math.pow((nx + 0.19) * 2.1, 2)) * Math.exp(-Math.pow((nz + 0.04) * 1.35, 2)) * 0.16 +
      Math.exp(-Math.pow((nx - 0.22) * 2.3, 2)) * Math.exp(-Math.pow((nz + 0.1) * 1.45, 2)) * 0.13
    const folds =
      Math.sin(x * 7.8 + z * 3.4) * 0.022 +
      Math.cos(z * 6.4 - x * 2.7) * 0.017
    const y = legMound + folds - edgeDropX * edgeDropX * 0.28 - edgeDropZ * edgeDropZ * 0.26
    pos.setY(i, y)
  }
  geo.computeVertexNormals()
  return geo
}

function createSculptedPillowGeometry() {
  const geo = new THREE.SphereGeometry(0.36, 18, 12)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    pos.setXYZ(i, x * 1.18, y * 0.36, z * 0.72)
  }
  geo.computeVertexNormals()
  return geo
}

export function BedroomIntro3D() {
  const rootRef = useRef(null)
  const hemiLightRef = useRef(null)
  const sunLightRef = useRef(null)
  const lampLightRef = useRef(null)
  const fillLightRef = useRef(null)
  const slatsRef = useRef(null)
  const wallsRef = useRef(null)
  const curtainsRef = useRef(null)
  const warmLedsRef = useRef(null)
  const pillowsRef = useRef(null)
  const walnutPropsRef = useRef(null)
  const titaniumPropsRef = useRef(null)
  const decorPropsRef = useRef(null)
  const mullionsRef = useRef(null)
  const skylineTowersRef = useRef(null)
  const flyingVehiclesRef = useRef(null)
  const flyingTrailsRef = useRef(null)
  const levitatingOrbRef = useRef(null)
  const sunbeamsRef = useRef(null)
  const dustRef = useRef(null)
  const handsRef = useRef(null)
  const duvetRef = useRef(null)
  const clockModeRef = useRef('')
  const dynRef = useRef(null)

  const getThree = useThree((state) => state.get)

  const assets = useMemo(() => {
    const oakTex = createOakParquetTexture()
    const plasterTex = createPlasterWallTexture()
    const linenTex = createLinenFabricTexture()
    const sunbeamTex = createSoftSunbeamTexture()
    const towerTex = createTowerFacadeTexture()
    const skylineTex = createSkyline2046Texture()
    const smartGlassTex = createSmartGlassHudTexture()
    const vehicleTex = createFlyingVehicleTexture()
    const trailTex = createVehicleLightTrailTexture()
    const holoDeskTex = createHoloDeskDisplayTexture()
    const artTex = createFramedArtTexture()

    const clockCanvas =
      typeof document !== 'undefined' ? document.createElement('canvas') : null
    if (clockCanvas) {
      clockCanvas.width = 1024
      clockCanvas.height = 512
    }
    const clockCtx = clockCanvas ? clockCanvas.getContext('2d') : null
    if (clockCtx) {
      paintWallClockCanvas(clockCtx, '2026')
    }
    const clockTex = clockCanvas ? new THREE.CanvasTexture(clockCanvas) : null
    if (clockTex) {
      clockTex.colorSpace = THREE.SRGBColorSpace
      clockTex.anisotropy = 4
    }

    const duvetGeo = createSculptedDuvetGeometry()
    const pillowGeo = createSculptedPillowGeometry()
    const shuttleGeo = createAerodynamicShuttleGeometry()
    const unitBox = new THREE.BoxGeometry(1, 1, 1)
    const unitPlane = new THREE.PlaneGeometry(1, 1)
    const dustGeo = new THREE.OctahedronGeometry(1, 0)
    const handCapsuleGeo = new THREE.CapsuleGeometry(0.5, 1.0, 6, 12)

    const floorMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      color: '#e6d7c3',
      roughness: 0.48,
      metalness: 0.04,
    })
    const wallMat = new THREE.MeshStandardMaterial({
      map: plasterTex,
      color: '#f4efe6',
      roughness: 0.85,
      metalness: 0.02,
    })
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: '#f7f3ec',
      roughness: 0.9,
      metalness: 0.0,
    })
    const rugMat = new THREE.MeshStandardMaterial({
      map: linenTex,
      color: '#d6cfc4',
      roughness: 0.94,
      metalness: 0.0,
    })
    const duvetMat = new THREE.MeshStandardMaterial({
      map: linenTex,
      color: '#dfd9ce',
      roughness: 0.88,
      metalness: 0.02,
    })
    const sheetMat = new THREE.MeshStandardMaterial({
      color: '#ece7de',
      roughness: 0.82,
      metalness: 0.0,
    })
    const headboardMat = new THREE.MeshStandardMaterial({
      map: linenTex,
      color: '#6b655e',
      roughness: 0.88,
      metalness: 0.04,
    })
    // Bois clair architectural 2046
    const oakLightMat = new THREE.MeshStandardMaterial({
      color: '#9b7b59',
      roughness: 0.46,
      metalness: 0.06,
    })
    // Titane brossé sobre
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#343b46',
      roughness: 0.28,
      metalness: 0.78,
    })
    const decorMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.6,
      metalness: 0.1,
    })
    // Discret liseré LED chaud sous le lit flottant
    const warmLedMat = new THREE.MeshBasicMaterial({
      color: '#ffd79a',
      transparent: true,
      opacity: 0.82,
      toneMapped: false,
    })
    // Sphère en lévitation magnétique (verre dépoli lumineux chaud)
    const levOrbMat = new THREE.MeshStandardMaterial({
      color: '#fff6e6',
      emissive: '#ffcf86',
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.15,
    })
    const curtainMat = new THREE.MeshStandardMaterial({
      color: '#f8f4ec',
      transparent: true,
      opacity: 0.34,
      roughness: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const skylineMat = new THREE.MeshBasicMaterial({
      map: skylineTex,
      color: '#ffffff',
      fog: false,
    })
    const towerMat = new THREE.MeshBasicMaterial({
      map: towerTex,
      color: '#ffffff',
      fog: false,
    })
    const smartGlassMat = new THREE.MeshBasicMaterial({
      map: smartGlassTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      toneMapped: false,
    })
    const flyingVehicleMat = new THREE.MeshBasicMaterial({
      map: vehicleTex,
      color: '#ffffff',
      fog: false,
      toneMapped: false,
    })
    const flyingTrailMat = new THREE.MeshBasicMaterial({
      map: trailTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
    const holoDeskMat = new THREE.MeshBasicMaterial({
      map: holoDeskTex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    })
    const clockMat = new THREE.MeshBasicMaterial({
      map: clockTex,
      toneMapped: false,
    })
    const artMat = new THREE.MeshStandardMaterial({
      map: artTex,
      roughness: 0.72,
      metalness: 0.02,
    })
    const sunbeamMat = new THREE.MeshBasicMaterial({
      map: sunbeamTex,
      color: '#ffe9be',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    const dustMat = new THREE.MeshBasicMaterial({
      color: '#fff3d4',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      toneMapped: false,
    })
    const handMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.64,
      metalness: 0.04,
    })

    return {
      oakTex,
      plasterTex,
      linenTex,
      sunbeamTex,
      towerTex,
      skylineTex,
      smartGlassTex,
      vehicleTex,
      trailTex,
      holoDeskTex,
      artTex,
      clockCtx,
      clockTex,
      duvetGeo,
      pillowGeo,
      shuttleGeo,
      unitBox,
      unitPlane,
      dustGeo,
      handCapsuleGeo,
      floorMat,
      wallMat,
      ceilingMat,
      rugMat,
      duvetMat,
      sheetMat,
      headboardMat,
      oakLightMat,
      titaniumMat,
      decorMat,
      warmLedMat,
      levOrbMat,
      curtainMat,
      skylineMat,
      towerMat,
      smartGlassMat,
      flyingVehicleMat,
      flyingTrailMat,
      holoDeskMat,
      clockMat,
      artMat,
      sunbeamMat,
      dustMat,
      handMat,
    }
  }, [])

  useEffect(() => {
    dynRef.current = {
      clockCtx: assets.clockCtx,
      clockTex: assets.clockTex,
      wallMat: assets.wallMat,
      skylineMat: assets.skylineMat,
      towerMat: assets.towerMat,
      smartGlassMat: assets.smartGlassMat,
      holoDeskMat: assets.holoDeskMat,
      warmLedMat: assets.warmLedMat,
      sunbeamMat: assets.sunbeamMat,
      dustMat: assets.dustMat,
      levOrbMat: assets.levOrbMat,
    }
    return () => {
      dynRef.current = null
      assets.oakTex?.dispose()
      assets.plasterTex?.dispose()
      assets.linenTex?.dispose()
      assets.sunbeamTex?.dispose()
      assets.towerTex?.dispose()
      assets.skylineTex?.dispose()
      assets.smartGlassTex?.dispose()
      assets.vehicleTex?.dispose()
      assets.trailTex?.dispose()
      assets.holoDeskTex?.dispose()
      assets.artTex?.dispose()
      assets.clockTex?.dispose()
      assets.duvetGeo.dispose()
      assets.pillowGeo.dispose()
      assets.shuttleGeo.dispose()
      assets.unitBox.dispose()
      assets.unitPlane.dispose()
      assets.dustGeo.dispose()
      assets.handCapsuleGeo.dispose()
      assets.floorMat.dispose()
      assets.wallMat.dispose()
      assets.ceilingMat.dispose()
      assets.rugMat.dispose()
      assets.duvetMat.dispose()
      assets.sheetMat.dispose()
      assets.headboardMat.dispose()
      assets.oakLightMat.dispose()
      assets.titaniumMat.dispose()
      assets.decorMat.dispose()
      assets.warmLedMat.dispose()
      assets.levOrbMat.dispose()
      assets.curtainMat.dispose()
      assets.skylineMat.dispose()
      assets.towerMat.dispose()
      assets.smartGlassMat.dispose()
      assets.flyingVehicleMat.dispose()
      assets.flyingTrailMat.dispose()
      assets.holoDeskMat.dispose()
      assets.clockMat.dispose()
      assets.artMat.dispose()
      assets.sunbeamMat.dispose()
      assets.dustMat.dispose()
      assets.handMat.dispose()
    }
  }, [assets])

  // Initialisation statique unique des InstancedMesh de la chambre 2046 (~20 draw calls au total !)
  useEffect(() => {
    const dummy = new THREE.Object3D()

    if (wallsRef.current) {
      const wallItems = [
        { pos: [0, 1.6, 3.5], rot: [0, Math.PI, 0], scale: [6.4, 3.2, 1] },
        { pos: [-3.2, 1.6, 0], rot: [0, Math.PI / 2, 0], scale: [7.0, 3.2, 1] },
        { pos: [3.2, 1.6, 0], rot: [0, -Math.PI / 2, 0], scale: [7.0, 3.2, 1] },
        { pos: [2.22, 1.6, -3.48], rot: [0, 0, 0], scale: [2.0, 3.2, 1] },
        { pos: [-3.08, 1.6, -3.48], rot: [0, 0, 0], scale: [0.26, 3.2, 1] },
        { pos: [-0.86, 3.15, -3.48], rot: [0, 0, 0], scale: [4.26, 0.14, 1] },
      ]
      wallItems.forEach((w, idx) => {
        dummy.position.set(...w.pos)
        dummy.rotation.set(...w.rot)
        dummy.scale.set(...w.scale)
        dummy.updateMatrix()
        wallsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      wallsRef.current.instanceMatrix.needsUpdate = true
    }

    if (curtainsRef.current) {
      const curtainItems = [
        { pos: [-2.74, 1.56, -3.32], scale: [0.42, 2.94, 1] },
        { pos: [1.03, 1.56, -3.32], scale: [0.38, 2.94, 1] },
      ]
      curtainItems.forEach((c, idx) => {
        dummy.position.set(...c.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...c.scale)
        dummy.updateMatrix()
        curtainsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      curtainsRef.current.instanceMatrix.needsUpdate = true
    }

    // Liserés LED chauds discrets : sous le lit flottant + sous la console de chevet flottante + halo socle magnétique
    if (warmLedsRef.current) {
      const ledItems = [
        { pos: [-0.55, 0.19, 0.54], scale: [1.98, 0.026, 0.04] },
        { pos: [-2.18, 0.475, -0.35], scale: [0.54, 0.022, 0.44] },
        { pos: [-2.18, 0.684, -0.35], scale: [0.22, 0.012, 0.22] },
      ]
      ledItems.forEach((l, idx) => {
        dummy.position.set(...l.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...l.scale)
        dummy.updateMatrix()
        warmLedsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      warmLedsRef.current.instanceMatrix.needsUpdate = true
    }

    // Tasseaux acoustiques en chêne clair strictement cantonnés à la zone tête de lit (z = 2.95..0.64, zéro chevauchement tableau !)
    if (slatsRef.current) {
      for (let i = 0; i < BED_SLAT_COUNT; i += 1) {
        dummy.position.set(-3.165, 1.6, 2.95 - i * 0.21)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(0.045, 3.05, 0.08)
        dummy.updateMatrix()
        slatsRef.current.setMatrixAt(i, dummy.matrix)
      }
      slatsRef.current.instanceMatrix.needsUpdate = true
    }

    if (pillowsRef.current) {
      const pillowTransforms = [
        { pos: [-1.02, 0.72, 2.48], rot: [0.28, 0.08, 0.02] },
        { pos: [-0.08, 0.72, 2.48], rot: [0.26, -0.07, -0.02] },
      ]
      pillowTransforms.forEach((p, idx) => {
        dummy.position.set(...p.pos)
        dummy.rotation.set(...p.rot)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        pillowsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      pillowsRef.current.instanceMatrix.needsUpdate = true
    }

    // Mobilier bois clair 2046 : cadre de lit flottant, console chevet flottante parfaitement cadrée (-2.18, -0.35), bureau
    if (walnutPropsRef.current) {
      const woodItems = [
        // Cadre de lit flottant (en porte-à-faux au-dessus du socle LED)
        { pos: [-0.55, 0.29, 1.68], scale: [2.1, 0.16, 2.3] },
        // Console de chevet flottante minimaliste au premier plan gauche (100 % visible au réveil)
        { pos: [-2.18, 0.56, -0.35], scale: [0.62, 0.15, 0.5] },
        // Plateau de bureau épuré bois clair (mur droit)
        { pos: [2.42, 0.74, -1.25], scale: [0.92, 0.055, 1.98] },
        // Caisson tiroirs suspendu sous bureau
        { pos: [2.56, 0.44, -2.02], scale: [0.56, 0.54, 0.42] },
        // Étagère murale flottante
        { pos: [3.02, 1.88, 0.55], scale: [0.28, 0.04, 1.45] },
        // Plinthes bois clair
        { pos: [-3.18, 0.055, 0], scale: [0.04, 0.11, 7.0] },
        { pos: [3.18, 0.055, 0], scale: [0.04, 0.11, 7.0] },
        { pos: [2.18, 0.055, -3.45], scale: [2.05, 0.11, 0.04] },
      ]
      woodItems.forEach((item, idx) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        walnutPropsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      walnutPropsRef.current.instanceMatrix.needsUpdate = true
    }

    // Titane brossé (socle lit, console chevet, émetteur magnétique, bureau, horloge, cadre tableau, chaise cantilever ancrée au sol)
    if (titaniumPropsRef.current) {
      const metalItems = [
        // 0 : Socle en retrait du lit flottant
        { pos: [-0.55, 0.11, 1.72], scale: [1.56, 0.2, 1.78] },
        // 1 : Pied fin en retrait de la console de chevet flottante
        { pos: [-2.18, 0.24, -0.35], scale: [0.14, 0.44, 0.14] },
        // 2 : Socle magnétique titane sur la console de chevet (l'orbe lévite ~9 cm au-dessus !)
        { pos: [-2.18, 0.658, -0.35], scale: [0.28, 0.046, 0.28] },
        // 3..4 : Pieds fins du bureau avant posés au sol
        { pos: [2.02, 0.36, -0.34], scale: [0.04, 0.72, 0.04] },
        { pos: [2.82, 0.36, -0.34], scale: [0.04, 0.72, 0.04] },
        // 5 : Socle émetteur fin de l'écran holographique incliné sur le bureau
        { pos: [2.48, 0.79, -1.12], scale: [0.14, 0.045, 0.56] },
        // 6 : Châssis fin de l'horloge murale
        { pos: [2.12, 1.72, -3.41], scale: [1.58, 0.82, 0.055] },
        // 7 : Cadre fin titane autour du tableau Bauhaus (mur gauche, hors tasseaux)
        { pos: [-3.185, 1.72, -1.45], scale: [0.025, 1.02, 0.78] },
        // 8..17 : Chaise de bureau cantilever scandinave-futuriste ancrée sur le parquet
        { pos: [1.68, 0.022, -0.89], scale: [0.48, 0.032, 0.032] },
        { pos: [1.68, 0.022, -1.35], scale: [0.48, 0.032, 0.032] },
        { pos: [1.9, 0.022, -1.12], scale: [0.032, 0.032, 0.49] },
        { pos: [1.9, 0.23, -0.89], scale: [0.034, 0.42, 0.034] },
        { pos: [1.9, 0.23, -1.35], scale: [0.034, 0.42, 0.034] },
        { pos: [1.66, 0.445, -1.12], scale: [0.48, 0.045, 0.48] },
        { pos: [1.43, 0.72, -1.12], scale: [0.04, 0.5, 0.46], rot: [0, 0, 0.14] },
        { pos: [1.66, 0.61, -0.89], scale: [0.44, 0.028, 0.036] },
        { pos: [1.66, 0.61, -1.35], scale: [0.44, 0.028, 0.036] },
        { pos: [1.46, 0.52, -0.89], scale: [0.03, 0.18, 0.03] },
      ]
      metalItems.forEach((item, idx) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(...(item.rot || [0, 0, 0]))
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        titaniumPropsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      titaniumPropsRef.current.instanceMatrix.needsUpdate = true
    }

    if (decorPropsRef.current) {
      const decorItems = [
        // Tablette de lecture fine sur la console de chevet gauche
        { pos: [-2.02, 0.642, -0.18], scale: [0.18, 0.012, 0.14], col: '#2a394c' },
        // Tasse espresso céramique anthracite sobre (zéro cube blanc brut)
        { pos: [2.16, 0.805, -0.64], scale: [0.068, 0.082, 0.068], col: '#2f3844' },
        // Clavier ultra-fin sans fil
        { pos: [2.18, 0.778, -1.15], scale: [0.22, 0.012, 0.36], col: '#242c38' },
        { pos: [2.98, 2.02, 0.24], scale: [0.16, 0.22, 0.05], col: '#8d5b4c' },
        { pos: [2.98, 2.0, 0.31], scale: [0.15, 0.19, 0.045], col: '#4a6b5d' },
        { pos: [2.98, 2.03, 0.37], scale: [0.16, 0.24, 0.05], col: '#c5b8a5' },
        { pos: [2.98, 1.98, 0.82], scale: [0.14, 0.14, 0.14], col: '#7c8f7b' },
      ]
      decorItems.forEach((item, idx) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(0, idx === 2 ? 0.08 : 0, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        decorPropsRef.current.setMatrixAt(idx, dummy.matrix)
        _tmpColor.set(item.col)
        decorPropsRef.current.setColorAt(idx, _tmpColor)
      })
      decorPropsRef.current.instanceMatrix.needsUpdate = true
      if (decorPropsRef.current.instanceColor) {
        decorPropsRef.current.instanceColor.needsUpdate = true
      }
    }

    if (mullionsRef.current) {
      const mullions = [
        { pos: [-2.96, 1.58, -3.45], scale: [0.08, 3.06, 0.12] },
        { pos: [-1.56, 1.58, -3.45], scale: [0.04, 3.04, 0.08] },
        { pos: [-0.16, 1.58, -3.45], scale: [0.04, 3.04, 0.08] },
        { pos: [1.24, 1.58, -3.45], scale: [0.08, 3.06, 0.12] },
        { pos: [-0.86, 0.06, -3.45], scale: [4.28, 0.12, 0.14] },
        { pos: [-0.86, 3.08, -3.45], scale: [4.28, 0.12, 0.14] },
      ]
      mullions.forEach((m, idx) => {
        dummy.position.set(...m.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...m.scale)
        dummy.updateMatrix()
        mullionsRef.current.setMatrixAt(idx, dummy.matrix)
      })
      mullionsRef.current.instanceMatrix.needsUpdate = true
    }

    if (skylineTowersRef.current) {
      SKYLINE_TOWERS.forEach((tw, idx) => {
        dummy.position.set(tw.x, tw.h * 0.5 - 3.9, tw.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(tw.w, tw.h, tw.d)
        dummy.updateMatrix()
        skylineTowersRef.current.setMatrixAt(idx, dummy.matrix)
        const tint = 0.88 + seeded(idx * 17) * 0.12
        _tmpColor.setRGB(tint, tint * 0.99, tint * 0.96)
        skylineTowersRef.current.setColorAt(idx, _tmpColor)
      })
      skylineTowersRef.current.instanceMatrix.needsUpdate = true
      if (skylineTowersRef.current.instanceColor) {
        skylineTowersRef.current.instanceColor.needsUpdate = true
      }
    }

    if (sunbeamsRef.current) {
      for (let i = 0; i < SUNBEAM_COUNT; i += 1) {
        dummy.position.set(-2.05 + i * 1.15, 1.38, -1.95)
        dummy.rotation.set(-0.52, 0.14, 0.04)
        dummy.scale.set(1.55, 3.85, 1)
        dummy.updateMatrix()
        sunbeamsRef.current.setMatrixAt(i, dummy.matrix)
      }
      sunbeamsRef.current.instanceMatrix.needsUpdate = true
    }

    if (handsRef.current) {
      const sleeveCol = new THREE.Color('#2d3442')
      const skinCol = new THREE.Color('#d6ae8e')
      const watchCol = new THREE.Color('#1d222a')
      const palette = [
        sleeveCol, watchCol, skinCol, skinCol, skinCol, skinCol,
        sleeveCol, skinCol, skinCol, skinCol, skinCol, skinCol,
      ]
      palette.forEach((col, idx) => handsRef.current.setColorAt(idx, col))
      if (handsRef.current.instanceColor) {
        handsRef.current.instanceColor.needsUpdate = true
      }
    }
  }, [])

  // Chorégraphie caméra FPS 24 s synchronisée aux 3 voix d'Eliott + trafic aérien 2046 + lévitation (0 alloc, 0 setState)
  useFrame((threeState) => {
    const store = useArchiveStore.getState()
    const root = rootRef.current
    if (!root) return

    if (!store.hasEntered || !store.isCinematicPlaying) {
      root.visible = false
      return
    }

    const sec = Math.max(0, (performance.now() - store.cinematicStartedAt) / 1000)

    // Dès 20.0 s (Temps 5 : Réveil dans le musée 2046), masque totalement la chambre 3D
    if (sec >= WAKEUP_START_SEC) {
      root.visible = false
      return
    }

    root.visible = true
    const tClock = threeState.clock.elapsedTime

    // Bascule lumineuse 2026 (nuit) -> 2046 (matin solaire) à 3.5 s ; choc horloge à 9.5 s
    const morningBlend = smoothstep(3.2, 4.3, sec)
    const dyn = dynRef.current
    const desiredClockMode =
      sec < 3.5 ? '2026' : sec >= 9.5 ? '2046-shock' : '2046'
    if (dyn && clockModeRef.current !== desiredClockMode && dyn.clockCtx && dyn.clockTex) {
      clockModeRef.current = desiredClockMode
      paintWallClockCanvas(dyn.clockCtx, desiredClockMode)
      dyn.clockTex.needsUpdate = true
    }

    if (threeState.scene.background && threeState.scene.background.isColor) {
      threeState.scene.background.lerpColors(_nightBg, _morningBg, morningBlend)
    }
    if (threeState.scene.fog) {
      threeState.scene.fog.color.lerpColors(_nightFog, _morningFog, morningBlend)
      threeState.scene.fog.near = THREE.MathUtils.lerp(6.0, 20, morningBlend)
      threeState.scene.fog.far = THREE.MathUtils.lerp(20, 58, morningBlend)
    }
    if (dyn) {
      dyn.wallMat.color.lerpColors(_nightWall, _morningWall, morningBlend)
      dyn.skylineMat.color.setScalar(THREE.MathUtils.lerp(0.18, 1.0, morningBlend))
      dyn.towerMat.color.setScalar(THREE.MathUtils.lerp(0.14, 0.98, morningBlend))
      dyn.smartGlassMat.opacity = smoothstep(3.6, 4.9, sec) * 0.92
      dyn.holoDeskMat.opacity = THREE.MathUtils.lerp(0.22, 0.9, morningBlend)
      dyn.warmLedMat.opacity = THREE.MathUtils.lerp(0.92, 0.55, morningBlend)
      dyn.sunbeamMat.opacity = morningBlend * 0.22
      dyn.dustMat.opacity = morningBlend * 0.48
      dyn.levOrbMat.emissiveIntensity = THREE.MathUtils.lerp(1.25, 0.65, morningBlend)
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerpColors(_nightSky, _morningSky, morningBlend)
      hemiLightRef.current.groundColor.lerpColors(_nightGround, _morningGround, morningBlend)
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.36, 1.48, morningBlend)
    }
    if (sunLightRef.current) {
      sunLightRef.current.intensity = THREE.MathUtils.lerp(0.1, 2.35, morningBlend)
    }
    if (lampLightRef.current) {
      lampLightRef.current.color.lerpColors(_lampNightColor, _lampDayColor, morningBlend)
      lampLightRef.current.intensity = THREE.MathUtils.lerp(3.2, 1.15, morningBlend)
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.lerp(0.3, 2.15, morningBlend)
    }

    // Animation de la sphère + anneau gyroscopique en lévitation magnétique ~9 cm au-dessus du socle (-2.18, -0.35)
    const orb = levitatingOrbRef.current
    if (orb) {
      orb.position.y = 0.885 + Math.sin(tClock * 2.1) * 0.015
      orb.rotation.y = tClock * 0.65
      orb.rotation.z = Math.sin(tClock * 1.1) * 0.14
    }

    // 28 aérocar / navettes / drones civils 2046 + sillages lumineux directionnels (2 InstancedMesh ultra-légers)
    const fleet = flyingVehiclesRef.current
    const trails = flyingTrailsRef.current
    if (fleet) {
      const showTraffic = morningBlend > 0.04
      fleet.visible = showTraffic
      if (trails) trails.visible = showTraffic
      if (showTraffic) {
        for (let i = 0; i < FLYING_VEHICLE_COUNT; i += 1) {
          const v = FLYING_VEHICLES[i]
          const halfSpan = v.span * 0.5
          const travel = v.startX + sec * v.speed * v.dir
          const x = ((((travel + halfSpan) % v.span) + v.span) % v.span) - halfSpan
          const y = v.y + Math.sin(tClock * v.bobFreq + v.phase) * v.bobAmp
          const pitch = Math.sin(tClock * 1.3 + v.phase) * 0.04
          const yaw = v.dir > 0 ? 0 : Math.PI
          const bank = Math.cos(tClock * v.bobFreq + v.phase) * 0.03

          _dummy.position.set(x, y, v.z)
          _dummy.rotation.set(pitch, yaw, bank)
          _dummy.scale.set(v.scale * 1.42, v.scale * 0.58, v.scale * 0.78)
          _dummy.updateMatrix()
          fleet.setMatrixAt(i, _dummy.matrix)

          if (trails) {
            _dummy.position.set(x - v.dir * v.scale * 0.25, y - v.scale * 0.02, v.z + 0.02)
            _dummy.rotation.set(0, yaw, 0)
            _dummy.scale.set(v.scale * 4.4, v.scale * 0.65, 1)
            _dummy.updateMatrix()
            trails.setMatrixAt(i, _dummy.matrix)
          }
        }
        fleet.instanceMatrix.needsUpdate = true
        if (trails) trails.instanceMatrix.needsUpdate = true
      }
    }

    // Poussières dorées fines confinées dans la baie vitrée
    const dust = dustRef.current
    if (dust) {
      dust.visible = morningBlend > 0.05
      if (dust.visible) {
        for (let i = 0; i < DUST_MOTE_COUNT; i += 1) {
          const s = DUST_SEEDS[i]
          const y = 0.35 + ((s.y + tClock * s.speed) % 2.45)
          const x = s.x + Math.sin(tClock * 0.6 + s.phase) * 0.07
          const z = s.z + Math.cos(tClock * 0.5 + s.phase) * 0.06
          _dummy.position.set(x, y, z)
          _dummy.rotation.set(tClock * 0.4 + s.phase, tClock * 0.5, 0)
          _dummy.scale.setScalar(s.size)
          _dummy.updateMatrix()
          dust.setMatrixAt(i, _dummy.matrix)
        }
        dust.instanceMatrix.needsUpdate = true
      }
    }

    // ---------------- CHORÉGRAPHIE CAMÉRA FPS 24 S (0 -> 20 s EN CHAMBRE 2046) ----------------
    const { camera } = getThree()
    let lx = -0.55
    let ly = 0.92
    let lz = 2.38
    let tx = -0.35
    let ty = 1.65
    let tz = -3.4
    let roll = 0
    let targetFov = 63

    let duvetPush = 0
    let shockHands = 0
    let faintHands = 0

    if (sec < 3.5) {
      // TEMPS 1 (0 -> 3.5 s) : Pénombre 2026, paupières qui se ferment, horloge 03 DÉC. 2026
      const u = smoothstep(0, 3.5, sec)
      const breath = Math.sin(sec * 1.55) * 0.015
      lx = -0.55
      ly = 0.92 + breath
      lz = 2.42
      tx = THREE.MathUtils.lerp(1.55, 0.25, u)
      ty = THREE.MathUtils.lerp(1.75, 2.25, u)
      tz = -3.35
      roll = THREE.MathUtils.lerp(-0.04, 0.02, u)
      targetFov = 62
    } else if (sec < 9.5) {
      // TEMPS 2 (3.5 -> 9.5 s) : Réveil lumineux 2046 + voice-wakeup.mp3 (4.8 s) — couette, lampe en lévitation, Smart Glass + trafic volant !
      const uSit = smoothstep(4.2, 8.8, sec)
      const headLook = Math.sin(smoothstep(3.8, 7.6, sec) * Math.PI) * 0.42
      duvetPush = Math.sin(smoothstep(4.8, 8.2, sec) * Math.PI)

      lx = THREE.MathUtils.lerp(-0.55, -0.38, uSit)
      ly = THREE.MathUtils.lerp(0.92, 1.32, uSit) + Math.sin(sec * 2.2) * 0.01
      lz = THREE.MathUtils.lerp(2.42, 2.02, uSit)

      tx = THREE.MathUtils.lerp(-0.25, 0.14, uSit) - headLook * 0.48
      ty = THREE.MathUtils.lerp(1.52, 1.24, uSit)
      tz = -3.45
      roll = Math.sin(uSit * Math.PI) * 0.036
      targetFov = THREE.MathUtils.lerp(66, 64, smoothstep(3.5, 6.2, sec))

      if (duvetRef.current) {
        duvetRef.current.position.z = 1.46 - uSit * 0.16
      }
    } else if (sec < 15.5) {
      // TEMPS 3 (9.5 -> 15.5 s) : Approche baie vitrée (trafic volant bien visible) -> fixe 03 DÉC. 2046 + voice-shock-2046.mp3 + zoom choc
      if (duvetRef.current) {
        duvetRef.current.position.z = 1.3
      }
      const uApproach = smoothstep(9.5, 11.4, sec)
      const uTurnClock = smoothstep(10.8, 12.6, sec)
      const uZoomShock = smoothstep(12.2, 15.3, sec)

      const stepBob = Math.abs(Math.sin(uApproach * Math.PI * 2.0)) * 0.042 * (1 - smoothstep(11.1, 11.8, sec))
      const stepSway = Math.sin(uApproach * Math.PI * 2.0) * 0.035 * (1 - smoothstep(11.1, 11.8, sec))

      lx = THREE.MathUtils.lerp(-0.38, 0.56, uApproach) + stepSway
      ly = THREE.MathUtils.lerp(1.32, 1.66, smoothstep(9.5, 10.9, sec)) + stepBob
      lz = THREE.MathUtils.lerp(2.02, -0.92, uApproach)

      // Conserve une large vue sur la baie Smart Glass + navettes volantes à gauche pendant le zoom sur 03 DÉC. 2046 !
      tx = THREE.MathUtils.lerp(-0.95, 1.56, uTurnClock)
      ty = THREE.MathUtils.lerp(1.58, 1.68, uTurnClock)
      tz = THREE.MathUtils.lerp(-3.8, -3.38, uTurnClock)

      const panicShake = uZoomShock * 0.009
      lx += Math.sin(sec * 34) * panicShake
      ly += Math.cos(sec * 29) * panicShake * 0.65 + Math.sin(sec * 7.5) * 0.007 * uZoomShock
      roll = Math.sin(sec * 4.5) * 0.022 * uZoomShock
      targetFov = THREE.MathUtils.lerp(63, 47, uZoomShock)
      shockHands = smoothstep(11.8, 14.2, sec)
    } else {
      // TEMPS 4 (15.5 -> 20.0 s) : voice-faint.mp3 -> vertige progressif -> bascule & chute lourde sur le parquet à 18.2 s (faint-thud.mp3)
      if (duvetRef.current) {
        duvetRef.current.position.z = 1.3
      }
      const uVertigo = smoothstep(15.5, 18.0, sec)
      const uFall = smoothstep(17.75, 18.52, sec)
      const fallEase = uFall * uFall
      const bounce =
        sec > 18.52 && sec < 18.95
          ? Math.sin(((sec - 18.52) / 0.43) * Math.PI) * 0.06 * (1 - (sec - 18.52) / 0.43)
          : 0

      lx = THREE.MathUtils.lerp(0.56, 0.14, fallEase) + Math.sin(sec * 4.8) * 0.16 * uVertigo * (1 - fallEase)
      ly = THREE.MathUtils.lerp(1.66, 0.22, fallEase) + bounce
      lz = THREE.MathUtils.lerp(-0.92, -0.45, fallEase)

      tx = THREE.MathUtils.lerp(1.56, 0.95, fallEase)
      ty = THREE.MathUtils.lerp(1.68, 0.36, fallEase)
      tz = -3.2

      roll = THREE.MathUtils.lerp(0.02, -0.94, fallEase) + Math.sin(sec * 3.6) * 0.16 * uVertigo
      targetFov = THREE.MathUtils.lerp(47, 70, smoothstep(15.5, 18.4, sec))
      faintHands = smoothstep(15.5, 17.6, sec) * (1 - smoothstep(18.3, 19.0, sec))
      shockHands = (1 - uVertigo) * 0.72
    }

    _camPos.set(lx, BEDROOM_ORIGIN_Y + ly, lz)
    _lookTarget.set(tx, BEDROOM_ORIGIN_Y + ty, tz)
    camera.position.copy(_camPos)
    camera.up.set(0, 1, 0)
    camera.lookAt(_lookTarget)
    camera.rotateZ(roll)
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()

    // Mains FPS arrondies et subtiles en périphérie basse (1 seul draw call)
    const hands = handsRef.current
    if (hands) {
      const showHands = duvetPush > 0.02 || shockHands > 0.02 || faintHands > 0.02
      hands.visible = showHands
      if (showHands) {
        const handLift = duvetPush * 0.2 + shockHands * 0.26 + faintHands * 0.24
        const tremor = shockHands * 0.006
        const lxOff = -0.3 + shockHands * 0.045 + Math.sin(sec * 31) * tremor
        const rxOff = 0.3 - shockHands * 0.045 + Math.cos(sec * 28) * tremor
        const yBase = -0.49 + handLift * 0.62
        const zBase = -0.54 - duvetPush * 0.1 + shockHands * 0.04
        const pitchHand = -0.22 + duvetPush * 0.48 + shockHands * 0.58 + faintHands * 0.4

        const writePart = (idx, px, py, pz, rx, ry, rz, sx, sy, sz) => {
          _handRoot.position.set(px, py, pz)
          _handRoot.rotation.set(rx, ry, rz)
          _handRoot.scale.set(sx, sy, sz)
          _handRoot.updateMatrix()
          _handLocal.copy(_handRoot.matrix)
          _handWorld.multiplyMatrices(camera.matrixWorld, _handLocal)
          _handWorld.elements[13] -= BEDROOM_ORIGIN_Y
          hands.setMatrixAt(idx, _handWorld)
        }

        writePart(0, lxOff - 0.05, yBase - 0.12, zBase + 0.16, Math.PI * 0.5 + pitchHand - 0.35, 0.26, 0.2, 0.068, 0.17, 0.06)
        writePart(1, lxOff - 0.01, yBase - 0.03, zBase + 0.03, Math.PI * 0.5 + pitchHand, 0.22, 0.14, 0.056, 0.026, 0.046)
        writePart(2, lxOff + 0.01, yBase, zBase - 0.03, Math.PI * 0.5 + pitchHand, 0.2, 0.12, 0.058, 0.055, 0.024)
        writePart(3, lxOff - 0.008, yBase + 0.012, zBase - 0.095, Math.PI * 0.5 + pitchHand + 0.18, 0.2, 0.1, 0.016, 0.044, 0.015)
        writePart(4, lxOff + 0.014, yBase + 0.015, zBase - 0.102, Math.PI * 0.5 + pitchHand + 0.16, 0.2, 0.1, 0.016, 0.048, 0.015)
        writePart(5, lxOff + 0.04, yBase, zBase - 0.05, Math.PI * 0.5 + pitchHand, 0.58, 0.08, 0.016, 0.036, 0.015)

        writePart(6, rxOff + 0.05, yBase - 0.12, zBase + 0.16, Math.PI * 0.5 + pitchHand - 0.35, -0.26, -0.2, 0.068, 0.17, 0.06)
        writePart(7, rxOff + 0.01, yBase - 0.03, zBase + 0.03, Math.PI * 0.5 + pitchHand, -0.22, -0.14, 0.052, 0.026, 0.044)
        writePart(8, rxOff - 0.01, yBase, zBase - 0.03, Math.PI * 0.5 + pitchHand, -0.2, -0.12, 0.058, 0.055, 0.024)
        writePart(9, rxOff + 0.008, yBase + 0.012, zBase - 0.095, Math.PI * 0.5 + pitchHand + 0.18, -0.2, -0.1, 0.016, 0.044, 0.015)
        writePart(10, rxOff - 0.014, yBase + 0.015, zBase - 0.102, Math.PI * 0.5 + pitchHand + 0.16, -0.2, -0.1, 0.016, 0.048, 0.015)
        writePart(11, rxOff - 0.04, yBase, zBase - 0.05, Math.PI * 0.5 + pitchHand, -0.58, -0.08, 0.016, 0.036, 0.015)

        hands.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <group ref={rootRef} position={[0, BEDROOM_ORIGIN_Y, 0]} visible={false} name="bedroom-intro-3d">
      {/* Éclairage matinal naturel 2046 + halo chaud de l'orbe en lévitation magnétique */}
      <hemisphereLight ref={hemiLightRef} args={['#24385c', '#1f1c26', 0.36]} />
      <directionalLight
        ref={sunLightRef}
        position={[-1.4, 4.4, -7.2]}
        intensity={0.1}
        color="#ffebc6"
      />
      <pointLight
        ref={lampLightRef}
        position={[-2.18, 0.96, -0.35]}
        intensity={3.2}
        distance={7.5}
        decay={2}
        color="#ffbe78"
      />
      <pointLight
        ref={fillLightRef}
        position={[-0.3, 2.4, -1.2]}
        intensity={0.3}
        distance={11}
        decay={2}
        color="#fff3df"
      />

      {/* Enveloppe architecturale : parquet chêne clair, tapis laine, 6 murs chaux unifiés (1 draw call), plafond */}
      <mesh
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={assets.floorMat}
        frustumCulled={false}
      >
        <planeGeometry args={[6.4, 7.0]} />
      </mesh>

      <mesh
        position={[-0.45, 0.008, 1.45]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={assets.rugMat}
        frustumCulled={false}
      >
        <planeGeometry args={[2.95, 3.25]} />
      </mesh>

      <mesh
        position={[0, 3.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={assets.ceilingMat}
        frustumCulled={false}
      >
        <planeGeometry args={[6.4, 7.0]} />
      </mesh>

      <instancedMesh
        ref={wallsRef}
        args={[assets.unitPlane, assets.wallMat, WALL_PANEL_COUNT]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={slatsRef}
        args={[assets.unitBox, assets.oakLightMat, BED_SLAT_COUNT]}
        frustumCulled={false}
      />
      <mesh position={[-3.168, 1.72, -1.45]} rotation={[0, Math.PI / 2, 0]} material={assets.artMat} frustumCulled={false}>
        <planeGeometry args={[0.72, 0.96]} />
      </mesh>

      {/* Horloge murale sobre 2026 -> 2046 (+20 ANS) */}
      <mesh position={[2.12, 1.72, -3.37]} material={assets.clockMat} frustumCulled={false} name="bedroom-wall-clock">
        <planeGeometry args={[1.48, 0.74]} />
      </mesh>

      {/* Écran holographique translucide incliné sur le bureau 2046 */}
      <mesh
        position={[2.46, 1.07, -1.12]}
        rotation={[0, -Math.PI / 2, 0.14]}
        material={assets.holoDeskMat}
        frustumCulled={false}
      >
        <planeGeometry args={[0.88, 0.5]} />
      </mesh>

      {/* Lit flottant 2046 + console chevet : liserés LED chauds unifiés + tête de lit + matelas + couette lin blanc + 2 oreillers */}
      <instancedMesh ref={warmLedsRef} args={[assets.unitBox, assets.warmLedMat, 3]} frustumCulled={false} />
      <mesh position={[-0.55, 0.86, 2.86]} material={assets.headboardMat} frustumCulled={false}>
        <boxGeometry args={[2.16, 1.18, 0.14]} />
      </mesh>
      <mesh position={[-0.55, 0.48, 1.68]} material={assets.sheetMat} frustumCulled={false}>
        <boxGeometry args={[1.94, 0.24, 2.14]} />
      </mesh>
      <mesh
        ref={duvetRef}
        position={[-0.55, 0.66, 1.46]}
        geometry={assets.duvetGeo}
        material={assets.duvetMat}
        frustumCulled={false}
      />
      <instancedMesh
        ref={pillowsRef}
        args={[assets.pillowGeo, assets.sheetMat, 2]}
        frustumCulled={false}
      />

      {/* Objet en lévitation magnétique (sphère verre dépoli + anneau gyroscopique titane 9 cm au-dessus du socle !) */}
      <group ref={levitatingOrbRef} position={[-2.18, 0.885, -0.35]} name="levitating-bedside-orb">
        <mesh material={assets.levOrbMat} frustumCulled={false}>
          <sphereGeometry args={[0.115, 22, 16]} />
        </mesh>
        <mesh rotation={[Math.PI / 2.6, 0.35, 0]} material={assets.titaniumMat} frustumCulled={false}>
          <torusGeometry args={[0.168, 0.009, 10, 36]} />
        </mesh>
      </group>

      {/* Mobilier bois clair, titane brossé (dont chaise cantilever & émetteur magnétique) et objets sobres */}
      <instancedMesh ref={walnutPropsRef} args={[assets.unitBox, assets.oakLightMat, 8]} frustumCulled={false} />
      <instancedMesh ref={titaniumPropsRef} args={[assets.unitBox, assets.titaniumMat, 18]} frustumCulled={false} />
      <instancedMesh ref={decorPropsRef} args={[assets.unitBox, assets.decorMat, 7]} frustumCulled={false} />

      {/* Baie vitrée panoramique « Smart Glass » + affichage discret gravé dans le verre + voilages unifiés */}
      <instancedMesh ref={mullionsRef} args={[assets.unitBox, assets.titaniumMat, 6]} frustumCulled={false} />
      <mesh
        position={[-0.86, 1.58, -3.38]}
        material={assets.smartGlassMat}
        frustumCulled={false}
        name="smart-glass-hud"
      >
        <planeGeometry args={[4.08, 2.86]} />
      </mesh>
      <instancedMesh ref={curtainsRef} args={[assets.unitPlane, assets.curtainMat, 2]} frustumCulled={false} />

      {/* Skyline extérieure 2046 + 16 tours solaires + 28 aérocar/navettes + sillages lumineux (2 InstancedMesh) */}
      <mesh position={[-0.6, 2.8, -28]} material={assets.skylineMat} frustumCulled={false}>
        <planeGeometry args={[48, 24]} />
      </mesh>
      <instancedMesh
        ref={skylineTowersRef}
        args={[assets.unitBox, assets.towerMat, SKYLINE_TOWER_COUNT]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={flyingVehiclesRef}
        args={[assets.shuttleGeo, assets.flyingVehicleMat, FLYING_VEHICLE_COUNT]}
        visible={false}
        frustumCulled={false}
        name="flying-traffic-2046"
      />
      <instancedMesh
        ref={flyingTrailsRef}
        args={[assets.unitPlane, assets.flyingTrailMat, FLYING_VEHICLE_COUNT]}
        visible={false}
        frustumCulled={false}
        name="flying-traffic-trails-2046"
      />

      {/* Rayons volumétriques matinaux doux & poussières dorées confinées dans la baie */}
      <instancedMesh ref={sunbeamsRef} args={[assets.unitPlane, assets.sunbeamMat, SUNBEAM_COUNT]} frustumCulled={false} />
      <instancedMesh ref={dustRef} args={[assets.dustGeo, assets.dustMat, DUST_MOTE_COUNT]} frustumCulled={false} />

      {/* Mains FPS arrondies en capsules effilées (1 seul draw call) */}
      <instancedMesh
        ref={handsRef}
        args={[assets.handCapsuleGeo, assets.handMat, HAND_PART_COUNT]}
        visible={false}
        frustumCulled={false}
      />
    </group>
  )
}
