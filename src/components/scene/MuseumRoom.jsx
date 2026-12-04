import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { WAKEUP_START_SEC } from '../../data/cinematicActs'
import '../../shaders/HologramMaterial'
import '../../shaders/BlackHoleMaterial'

// Géométries partagées (socles, anneaux unifiés & poussières lumineuses instanciés)
const PLINTH_PROFILE = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(1.58, 0.0),
  new THREE.Vector2(1.44, 0.22),
  new THREE.Vector2(1.14, 0.25),
  new THREE.Vector2(0.96, 1.12),
  new THREE.Vector2(0.42, 1.12),
  new THREE.Vector2(0.0, 1.12),
]
const SHARED_PLINTH_GEO = new THREE.LatheGeometry(PLINTH_PROFILE, 32)
const SHARED_CONE_GEO = new THREE.CylinderGeometry(1.06, 0.46, 1.72, 24, 1, true)
const noopRaycast = () => null
// Un seul TorusGeometry unitaire pour : 5 anneaux supérieurs + 5 anneaux inférieurs +
// 5 anneaux orbitaux d'hologrammes + 5 halos de socle + 3 grands anneaux suspendus sous verrière
const SHARED_UNIT_RING_GEO = new THREE.TorusGeometry(1, 0.024, 12, 56)
const TOTAL_RINGS = EXHIBITS.length * 4 + 3 // 23 anneaux dans 1 seul InstancedMesh

// Poussières lumineuses flottantes (or & cyan) sous la verrière dans 1 seul InstancedMesh
const DUST_COUNT = 88
const SHARED_DUST_GEO = new THREE.OctahedronGeometry(0.032, 0)
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const angle = (i / DUST_COUNT) * Math.PI * 2 * 3.7
  const radius = 0.8 + ((i * 37) % 100) * 0.082
  return {
    baseX: Math.cos(angle) * radius,
    baseZ: Math.sin(angle) * radius,
    baseY: 0.45 + ((i * 53) % 100) * 0.052,
    speedY: 0.14 + (i % 5) * 0.038,
    swayAmp: 0.14 + (i % 4) * 0.05,
    swayFreq: 0.45 + (i % 6) * 0.12,
    phase: i * 0.71,
    scale: 0.7 + (i % 4) * 0.32,
    isGold: i % 2 === 0,
  }
})

// 56 débris architecturaux (marbre, laiton & éclats d'énergie) pour l'effondrement de la Salle 2 (1 InstancedMesh)
const DEBRIS_COUNT = 56
const SHARED_DEBRIS_GEO = new THREE.DodecahedronGeometry(0.24, 0)
const BLACK_HOLE_POS = new THREE.Vector3(0, 2.4, -21)
const ALARM_RED = new THREE.Color('#ff293b')
const ALARM_AMBER = new THREE.Color('#f59e0b')
const SINGULARITY_VIOLET = new THREE.Color('#b64dff')
const SINGULARITY_ORANGE = new THREE.Color('#ff7b24')
const SANCTUARY_CALM_LIGHT = new THREE.Color('#7ce8b8')
const ECLIPSE_BG = new THREE.Color('#080614')
const ECLIPSE_WALL = new THREE.Color('#252b3d')
const ECLIPSE_FLOOR = new THREE.Color('#1a2030')

const DEBRIS_SEEDS = Array.from({ length: DEBRIS_COUNT }, (_, i) => {
  const s1 = Math.sin(i * 19.3 + 1.7) * 43758.5453
  const r1 = s1 - Math.floor(s1)
  const s2 = Math.sin(i * 41.7 + 3.1) * 43758.5453
  const r2 = s2 - Math.floor(s2)
  const s3 = Math.sin(i * 73.1 + 5.9) * 43758.5453
  const r3 = s3 - Math.floor(s3)
  const angle = r1 * Math.PI * 2
  const radius = 2.6 + r2 * 5.6
  return {
    startX: Math.cos(angle) * radius,
    startY: 0.7 + r3 * 4.7,
    startZ: -21 + Math.sin(angle) * (radius * 0.9),
    angle,
    radius,
    spinSpeed: (r1 - 0.5) * 6.5,
    scaleX: 0.55 + r2 * 1.25,
    scaleY: 0.35 + r3 * 0.95,
    scaleZ: 0.45 + r1 * 1.05,
    tone: i % 5 === 0 ? 'violet' : i % 3 === 0 ? 'gold' : 'marble',
  }
})

// Objets réutilisés hors boucle useFrame (zéro allocation mémoire par frame)
const _animDummy = new THREE.Object3D()
const _tmpColor = new THREE.Color()

const ROOM_SIZE = 20
const ROOM_HEIGHT = 6.2
const HALF_SIZE = ROOM_SIZE / 2
const WALL_THICKNESS = 0.5
const SKYLIGHT_SIZE = 10.6
const CEILING_MARGIN = (ROOM_SIZE - SKYLIGHT_SIZE) / 2

// Dimensions du portail Nord et de la Salle 2 / Sanctuaire (14m x 16m : z = -10..-26, Trou Noir à z = -21)
const PORTAL_WIDTH = 3.6
const PORTAL_HEIGHT = 4.0
const PORTAL_HALF_W = PORTAL_WIDTH / 2
const NORTH_SIDE_WIDTH = (ROOM_SIZE - PORTAL_WIDTH) / 2
const SANCTUARY_WIDTH = 14
const SANCTUARY_DEPTH = 16
const SANCTUARY_HEIGHT = 5.8
const SANCTUARY_CENTER_Z = -HALF_SIZE - SANCTUARY_DEPTH / 2 // -18
const SANCTUARY_SOUTH_SIDE_W = (SANCTUARY_WIDTH - PORTAL_WIDTH) / 2 // 5.2
const MONOLITH_Z = -24.2
const CONDUIT_W = 0.072
const CONDUIT_H = 0.012
const CONDUIT_Y = 0.012
const CONDUIT_IDLE_COLOR = new THREE.Color('#a48d67') // 2046 : laiton brossé au repos
const CONDUIT_ACTIVE_COLOR = new THREE.Color(0.22, 1.68, 1.48) // Cyan-menthe HDR -> Bloom

// Palettes MUSÉE DU FUTUR 2046 (Atrium Solaire) <-> MUSÉE ANCIEN 2006 (Classique Chaleureux, Zéro Sci-Fi) pré-allouées (0 alloc/frame)
const ERA_2046 = {
  bg: new THREE.Color('#b8cde3'),
  fog: new THREE.Color('#d6e1ec'),
  wall: new THREE.Color('#e5e9ef'),
  ceiling: new THREE.Color('#d8e0ea'),
  pillar: new THREE.Color('#d0d8e3'),
  brass: new THREE.Color('#c9a96e'),
  plinth: new THREE.Color('#dfe5ec'),
  floor: new THREE.Color('#cfd8e3'),
  sanctuaryFloor: new THREE.Color('#c6d1de'),
  stripEmissive: new THREE.Color('#dff4ff'),
  ambient: new THREE.Color('#f2f6fc'),
  hemiSky: new THREE.Color('#eef6ff'),
  hemiGround: new THREE.Color('#dfd2be'),
  dirLight: new THREE.Color('#fff8ee'),
  fill1: new THREE.Color('#ffe7c2'),
  fill2: new THREE.Color('#cceeff'),
  dustA: new THREE.Color(1.55, 1.26, 0.68),
  dustB: new THREE.Color(0.35, 1.55, 1.85),
  ringA: new THREE.Color(1.42, 1.18, 0.72),
  ringB: new THREE.Color(0.32, 1.48, 1.75),
}

const ERA_2006 = {
  bg: new THREE.Color('#cfc0aa'),
  fog: new THREE.Color('#dfd2be'),
  wall: new THREE.Color('#ece3d3'),
  ceiling: new THREE.Color('#dfd5c4'),
  pillar: new THREE.Color('#6b5540'),
  brass: new THREE.Color('#9c794a'),
  plinth: new THREE.Color('#5a4634'),
  floor: new THREE.Color('#b69268'),
  sanctuaryFloor: new THREE.Color('#c9baa3'),
  stripEmissive: new THREE.Color('#ffe0b5'),
  ambient: new THREE.Color('#f7ecd9'),
  hemiSky: new THREE.Color('#fff1da'),
  hemiGround: new THREE.Color('#8e7052'),
  dirLight: new THREE.Color('#ffdfba'),
  fill1: new THREE.Color('#ffd6a5'),
  fill2: new THREE.Color('#ffe6c4'),
  dustA: new THREE.Color(1.0, 0.9, 0.7),
  dustB: new THREE.Color(1.0, 0.9, 0.7),
  ringA: new THREE.Color(1.0, 0.85, 0.6),
  ringB: new THREE.Color(1.0, 0.85, 0.6),
}

function createRetroOakFloorTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#a8845c'
  ctx.fillRect(0, 0, 512, 512)

  const rows = 8
  const plankH = 512 / rows
  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * 128
    for (let c = -1; c < 3; c += 1) {
      const px = c * 256 + offset
      const py = r * plankH
      const shade = ((r * 7 + c * 13) % 5 - 2) * 7
      ctx.fillStyle = `rgb(${168 + shade}, ${132 + Math.round(shade * 0.8)}, ${92 + Math.round(shade * 0.6)})`
      ctx.fillRect(px + 1, py + 1, 254, plankH - 2)

      ctx.strokeStyle = 'rgba(72, 48, 28, 0.14)'
      ctx.lineWidth = 1
      for (let g = 1; g < 5; g += 1) {
        const gy = py + g * (plankH / 5)
        ctx.beginPath()
        ctx.moveTo(px + 2, gy)
        ctx.lineTo(px + 252, gy + (g % 2 === 0 ? 1.5 : -1.5))
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(58, 38, 20, 0.32)'
      ctx.strokeRect(px + 0.5, py + 0.5, 255, plankH - 1)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(7, 7)
  tex.anisotropy = 4
  return tex
}

const CEILING_RING_CONFIGS = [
  { y: 5.56, r: 4.15, speedY: 0.14, tiltX: 0.055, tiltZ: 0.035, isPrimary: true },
  { y: 5.24, r: 3.12, speedY: -0.21, tiltX: -0.075, tiltZ: 0.045, isPrimary: false },
  { y: 4.94, r: 2.15, speedY: 0.28, tiltX: 0.09, tiltZ: -0.055, isPrimary: true },
]

function makeConduitSegment(exhibitId, x1, z1, x2, z2) {
  const dx = x2 - x1
  const dz = z2 - z1
  const horizontal = Math.abs(dx) >= Math.abs(dz)
  return {
    exhibitId,
    pos: [(x1 + x2) / 2, CONDUIT_Y, (z1 + z2) / 2],
    scale: horizontal
      ? [Math.abs(dx) + CONDUIT_W, CONDUIT_H, CONDUIT_W]
      : [CONDUIT_W, CONDUIT_H, Math.abs(dz) + CONDUIT_W],
  }
}

function createLockedDoorLabelTexture(isRetro2006 = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  if (isRetro2006) {
    ctx.fillStyle = '#f3ebdc'
    ctx.fillRect(0, 0, 512, 128)
    ctx.strokeStyle = '#8b6840'
    ctx.lineWidth = 4
    ctx.strokeRect(5, 5, 502, 118)
    ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace'
    ctx.fillStyle = '#5c4126'
    ctx.textAlign = 'center'
    ctx.fillText('MUSÉE ANCIEN 2006 · SORTIE VERS 2026', 256, 48)
    ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace'
    ctx.fillStyle = '#251e18'
    ctx.fillText('VALIDER LE QCM 2 [Q] OU [E] (80 % MIN.)', 256, 86)
  } else {
    ctx.fillStyle = 'rgba(13, 20, 32, 0.92)'
    ctx.fillRect(0, 0, 512, 128)

    ctx.strokeStyle = 'rgba(218, 168, 86, 0.85)'
    ctx.lineWidth = 2
    ctx.strokeRect(4, 4, 504, 120)

    ctx.fillStyle = '#daa856'
    ctx.fillRect(4, 4, 504, 5)

    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace'
    ctx.fillStyle = '#f0c574'
    ctx.textAlign = 'center'
    ctx.fillText('PORTAIL NORD · ACCÈS SALLE 2', 256, 48)

    ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace'
    ctx.fillStyle = '#f5f1e8'
    ctx.fillText('VERROUILLÉ — QCM 1 [Q] OU [E] (80 % REQUIS)', 256, 86)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export function MuseumRoom() {
  const pillarsRef = useRef(null)
  const stripsRef = useRef(null)
  const skylightFrameRef = useRef(null)
  const wallsRef = useRef(null)
  const ceilingSlabsRef = useRef(null)
  const conduitsRef = useRef(null)
  const plinthsRef = useRef(null)
  const conesRef = useRef(null)
  const ringsRef = useRef(null)
  const dustRef = useRef(null)
  const debrisRef = useRef(null)
  const blackHoleMeshRef = useRef(null)
  const blackHoleMatRef = useRef(null)
  const room2LightRef = useRef(null)
  const floorMatRef = useRef(null)
  const ambientLightRef = useRef(null)
  const hemiLightRef = useRef(null)
  const dirLightRef = useRef(null)
  const fillLight1Ref = useRef(null)
  const fillLight2Ref = useRef(null)
  const eraBlendRef = useRef(0)

  const museumRootRef = useRef(null)
  const portalGroupRef = useRef(null)
  const leftDoorRef = useRef(null)
  const rightDoorRef = useRef(null)
  const doorLabelMatRef = useRef(null)
  const leftDoorMatRef = useRef(null)
  const rightDoorMatRef = useRef(null)
  const monolithCoreMatRef = useRef(null)
  const openProgressRef = useRef(0)

  const portalUnlocked = useArchiveStore((state) => state.portalUnlocked)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const openEpilogue = useArchiveStore((state) => state.openEpilogue)
  const triggerEnding2006 = useArchiveStore((state) => state.triggerEnding2006)
  const openPortalQuiz = useArchiveStore((state) => state.openPortalQuiz)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)

  const isRetro2006 = eraMode === '2006'

  const lockedPortalHoverData = useMemo(
    () =>
      isRetro2006
        ? {
            id: 'SORTIE 2006',
            title: 'QCM 2 — Archives 2006 (80 % min.)',
            isLockedPortal: true,
          }
        : {
            id: 'PORTAIL NORD',
            title: "QCM 1 d'accès Salle 2 (80 % min.)",
            isLockedPortal: true,
          },
    [isRetro2006],
  )
  const lockedPortalUserData = useMemo(
    () => ({ isLockedPortal: true, portalData: lockedPortalHoverData }),
    [lockedPortalHoverData],
  )

  const conduitSegments = useMemo(() => {
    const segs = []
    EXHIBITS.forEach((ex) => {
      const [exX, , exZ] = ex.position
      const busX = exX < 0 ? -1.45 : 1.45
      const edgeX = exX < 0 ? exX + 1.1 : exX - 1.1
      segs.push(makeConduitSegment(ex.id, edgeX, exZ, busX, exZ))
    })
    // Deux collecteurs longitudinaux propres vers le Portail Nord
    segs.push(makeConduitSegment(EXHIBITS[0].id, -1.45, 4.8, -1.45, -9.95))
    segs.push(makeConduitSegment(EXHIBITS[1].id, 1.45, 4.8, 1.45, -9.95))
    // Linteau lumineux du portail Nord intégré dans le même InstancedMesh
    segs.push({
      exhibitId: '__PORTAL_LINTEL__',
      pos: [0, PORTAL_HEIGHT + 0.02, -HALF_SIZE + 0.39],
      scale: [PORTAL_WIDTH + 0.14, 0.07, 0.07],
    })
    return segs
  }, [])

  const monolithHoverData = useMemo(
    () => ({
      id: 'SYNTHÈSE',
      title: 'Monolithe du Sanctuaire — Épilogue',
      isMonolith: true,
    }),
    [],
  )
  const sleepCapsuleHoverData = useMemo(
    () => ({
      id: 'CAPSULE 2006',
      title: "S'ENDORMIR — REMONTER EN 2006",
      isMonolith: true,
      isSleepCapsule: true,
    }),
    [],
  )
  const monolithUserData = useMemo(
    () => ({ isMonolith: true, monolithData: monolithHoverData, sleepData: sleepCapsuleHoverData }),
    [monolithHoverData, sleepCapsuleHoverData],
  )

  const wallTransforms = useMemo(
    () => [
      { pos: [0, ROOM_HEIGHT / 2, HALF_SIZE], rotY: Math.PI, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      { pos: [-HALF_SIZE, ROOM_HEIGHT / 2, 0], rotY: Math.PI / 2, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      { pos: [HALF_SIZE, ROOM_HEIGHT / 2, 0], rotY: -Math.PI / 2, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      {
        pos: [-(PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2), ROOM_HEIGHT / 2, -HALF_SIZE],
        rotY: 0,
        scale: [NORTH_SIDE_WIDTH, ROOM_HEIGHT, 1],
      },
      {
        pos: [PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, -HALF_SIZE],
        rotY: 0,
        scale: [NORTH_SIDE_WIDTH, ROOM_HEIGHT, 1],
      },
      {
        pos: [0, PORTAL_HEIGHT + (ROOM_HEIGHT - PORTAL_HEIGHT) / 2, -HALF_SIZE],
        rotY: 0,
        scale: [PORTAL_WIDTH, ROOM_HEIGHT - PORTAL_HEIGHT, 1],
      },
      {
        pos: [0, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_DEPTH],
        rotY: 0,
        scale: [SANCTUARY_WIDTH, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [-SANCTUARY_WIDTH / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z],
        rotY: Math.PI / 2,
        scale: [SANCTUARY_DEPTH, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [SANCTUARY_WIDTH / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z],
        rotY: -Math.PI / 2,
        scale: [SANCTUARY_DEPTH, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [-(PORTAL_HALF_W + SANCTUARY_SOUTH_SIDE_W / 2), SANCTUARY_HEIGHT / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [SANCTUARY_SOUTH_SIDE_W, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [PORTAL_HALF_W + SANCTUARY_SOUTH_SIDE_W / 2, SANCTUARY_HEIGHT / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [SANCTUARY_SOUTH_SIDE_W, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [0, PORTAL_HEIGHT + (SANCTUARY_HEIGHT - PORTAL_HEIGHT) / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [PORTAL_WIDTH, SANCTUARY_HEIGHT - PORTAL_HEIGHT, 1],
      },
    ],
    [],
  )

  const ceilingSlabTransforms = useMemo(
    () => [
      {
        pos: [0, ROOM_HEIGHT, -(SKYLIGHT_SIZE / 2 + CEILING_MARGIN / 2)],
        scale: [ROOM_SIZE, CEILING_MARGIN, 1],
      },
      {
        pos: [0, ROOM_HEIGHT, SKYLIGHT_SIZE / 2 + CEILING_MARGIN / 2],
        scale: [ROOM_SIZE, CEILING_MARGIN, 1],
      },
      {
        pos: [-(SKYLIGHT_SIZE / 2 + CEILING_MARGIN / 2), ROOM_HEIGHT, 0],
        scale: [CEILING_MARGIN, SKYLIGHT_SIZE, 1],
      },
      {
        pos: [SKYLIGHT_SIZE / 2 + CEILING_MARGIN / 2, ROOM_HEIGHT, 0],
        scale: [CEILING_MARGIN, SKYLIGHT_SIZE, 1],
      },
      {
        pos: [0, SANCTUARY_HEIGHT, SANCTUARY_CENTER_Z],
        scale: [SANCTUARY_WIDTH, SANCTUARY_DEPTH, 1],
      },
    ],
    [],
  )

  const pillarTransforms = useMemo(() => {
    const offsets = [-6, 0, 6]
    const list = []
    offsets.forEach((o) => {
      if (o !== 0) {
        list.push({ pos: [o, ROOM_HEIGHT / 2, -HALF_SIZE + 0.18], rotY: 0, scale: [0.48, ROOM_HEIGHT, 0.36] })
      }
      list.push({ pos: [o, ROOM_HEIGHT / 2, HALF_SIZE - 0.18], rotY: 0, scale: [0.48, ROOM_HEIGHT, 0.36] })
      list.push({ pos: [-HALF_SIZE + 0.18, ROOM_HEIGHT / 2, o], rotY: Math.PI / 2, scale: [0.48, ROOM_HEIGHT, 0.36] })
      list.push({ pos: [HALF_SIZE - 0.18, ROOM_HEIGHT / 2, o], rotY: Math.PI / 2, scale: [0.48, ROOM_HEIGHT, 0.36] })
    })

    // Encadrement architectural monumental du portail Nord
    list.push({ pos: [-PORTAL_HALF_W - 0.2, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.1], rotY: 0, scale: [0.4, PORTAL_HEIGHT, 0.56] })
    list.push({ pos: [PORTAL_HALF_W + 0.2, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.1], rotY: 0, scale: [0.4, PORTAL_HEIGHT, 0.56] })
    list.push({ pos: [0, PORTAL_HEIGHT + 0.2, -HALF_SIZE + 0.1], rotY: 0, scale: [PORTAL_WIDTH + 0.8, 0.4, 0.56] })

    // Colonnes monumentales de la Salle 2 (0 draw call supplémentaire, même InstancedMesh)
    list.push({ pos: [-6.65, SANCTUARY_HEIGHT / 2, -14.5], rotY: 0, scale: [0.46, SANCTUARY_HEIGHT, 0.46] })
    list.push({ pos: [6.65, SANCTUARY_HEIGHT / 2, -14.5], rotY: 0, scale: [0.46, SANCTUARY_HEIGHT, 0.46] })
    list.push({ pos: [-6.65, SANCTUARY_HEIGHT / 2, -21.0], rotY: 0, scale: [0.46, SANCTUARY_HEIGHT, 0.46] })
    list.push({ pos: [6.65, SANCTUARY_HEIGHT / 2, -21.0], rotY: 0, scale: [0.46, SANCTUARY_HEIGHT, 0.46] })
    list.push({ pos: [-3.1, SANCTUARY_HEIGHT / 2, -25.65], rotY: 0, scale: [0.42, SANCTUARY_HEIGHT, 0.42] })
    list.push({ pos: [3.1, SANCTUARY_HEIGHT / 2, -25.65], rotY: 0, scale: [0.42, SANCTUARY_HEIGHT, 0.42] })

    return list
  }, [])

  const ceilingStripPositions = useMemo(
    () => [
      [-7.4, ROOM_HEIGHT - 0.04, 0],
      [7.4, ROOM_HEIGHT - 0.04, 0],
    ],
    [],
  )

  // Cadre laiton brossé et meneaux croisés de la verrière centrale (InstancedMesh, 1 draw call)
  const skylightBeamTransforms = useMemo(() => {
    const halfSky = SKYLIGHT_SIZE / 2
    const y = ROOM_HEIGHT - 0.06
    return [
      { pos: [0, y, -halfSky], scale: [SKYLIGHT_SIZE + 0.28, 0.22, 0.26] },
      { pos: [0, y, halfSky], scale: [SKYLIGHT_SIZE + 0.28, 0.22, 0.26] },
      { pos: [-halfSky, y, 0], scale: [0.26, 0.22, SKYLIGHT_SIZE] },
      { pos: [halfSky, y, 0], scale: [0.26, 0.22, SKYLIGHT_SIZE] },
      { pos: [0, y + 0.02, -1.78], scale: [SKYLIGHT_SIZE, 0.11, 0.11] },
      { pos: [0, y + 0.02, 1.78], scale: [SKYLIGHT_SIZE, 0.11, 0.11] },
      { pos: [-1.78, y + 0.02, 0], scale: [0.11, 0.11, SKYLIGHT_SIZE] },
      { pos: [1.78, y + 0.02, 0], scale: [0.11, 0.11, SKYLIGHT_SIZE] },
      // Boîtier physique du capteur IoT CHRONO-PULSE 2046 suspendu sous la verrière
      { pos: [0, y - 0.08, 0], scale: [0.44, 0.14, 0.44] },
    ]
  }, [])

  useEffect(() => {
    const dummy = new THREE.Object3D()

    if (pillarsRef.current) {
      pillarTransforms.forEach((item, index) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(0, item.rotY, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        pillarsRef.current.setMatrixAt(index, dummy.matrix)
      })
      pillarsRef.current.instanceMatrix.needsUpdate = true
    }

    if (stripsRef.current) {
      ceilingStripPositions.forEach((pos, index) => {
        dummy.position.set(...pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        stripsRef.current.setMatrixAt(index, dummy.matrix)
      })
      stripsRef.current.instanceMatrix.needsUpdate = true
    }

    if (skylightFrameRef.current) {
      skylightBeamTransforms.forEach((item, index) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        skylightFrameRef.current.setMatrixAt(index, dummy.matrix)
      })
      skylightFrameRef.current.instanceMatrix.needsUpdate = true
    }

    if (wallsRef.current) {
      wallTransforms.forEach((item, index) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(0, item.rotY, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        wallsRef.current.setMatrixAt(index, dummy.matrix)
      })
      wallsRef.current.instanceMatrix.needsUpdate = true
    }

    if (ceilingSlabsRef.current) {
      ceilingSlabTransforms.forEach((item, index) => {
        dummy.position.set(...item.pos)
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(...item.scale)
        dummy.updateMatrix()
        ceilingSlabsRef.current.setMatrixAt(index, dummy.matrix)
      })
      ceilingSlabsRef.current.instanceMatrix.needsUpdate = true
    }

    if (conduitsRef.current) {
      conduitSegments.forEach((seg, index) => {
        dummy.position.set(...seg.pos)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(...seg.scale)
        dummy.updateMatrix()
        conduitsRef.current.setMatrixAt(index, dummy.matrix)
      })
      conduitsRef.current.instanceMatrix.needsUpdate = true
    }

    // Matrices des 8 socles en marbre clair 2046, 8 cônes de projection et 16 anneaux fixes de socles
    if (plinthsRef.current && ringsRef.current) {
      EXHIBITS.forEach((ex, index) => {
        const [exX, exY, exZ] = ex.position
        dummy.position.set(exX, exY, exZ)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(0.84, 0.94, 0.84)
        dummy.updateMatrix()
        plinthsRef.current.setMatrixAt(index, dummy.matrix)

        if (conesRef.current) {
          dummy.position.set(exX, exY + 1.9, exZ)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(0.84, 0.94, 0.84)
          dummy.updateMatrix()
          conesRef.current.setMatrixAt(index, dummy.matrix)
        }

        // 0..7 : Anneau lumineux supérieur du socle (r = 0.78)
        dummy.position.set(exX, exY + 1.07, exZ)
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(0.78, 0.78, 1.1)
        dummy.updateMatrix()
        ringsRef.current.setMatrixAt(index, dummy.matrix)

        // 8..15 : Anneau laiton/accent de base du socle (r = 1.18)
        dummy.position.set(exX, exY + 0.22, exZ)
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(1.18, 1.18, 0.85)
        dummy.updateMatrix()
        ringsRef.current.setMatrixAt(EXHIBITS.length + index, dummy.matrix)
      })
      plinthsRef.current.instanceMatrix.needsUpdate = true
      ringsRef.current.instanceMatrix.needsUpdate = true
      if (conesRef.current) {
        conesRef.current.instanceMatrix.needsUpdate = true
      }
    }

    // Couleurs dorées / cyan des poussières lumineuses flottantes
    if (dustRef.current) {
      const goldDust = new THREE.Color(1.55, 1.26, 0.68)
      const cyanDust = new THREE.Color(0.35, 1.55, 1.85)
      DUST_SEEDS.forEach((seed, index) => {
        dustRef.current.setColorAt(index, seed.isGold ? goldDust : cyanDust)
      })
      if (dustRef.current.instanceColor) {
        dustRef.current.instanceColor.needsUpdate = true
      }
    }

    // Couleurs initiales des 56 débris architecturaux Salle 2 (marbre clair, laiton, éclats violets)
    if (debrisRef.current) {
      const colMarble = new THREE.Color('#cfd8e3')
      const colGold = new THREE.Color('#d8a657')
      const colViolet = new THREE.Color('#a855f7')
      DEBRIS_SEEDS.forEach((seed, index) => {
        dummy.position.set(seed.startX, seed.startY, seed.startZ)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(seed.scaleX, seed.scaleY, seed.scaleZ)
        dummy.updateMatrix()
        debrisRef.current.setMatrixAt(index, dummy.matrix)
        debrisRef.current.setColorAt(
          index,
          seed.tone === 'violet' ? colViolet : seed.tone === 'gold' ? colGold : colMarble,
        )
      })
      debrisRef.current.instanceMatrix.needsUpdate = true
      if (debrisRef.current.instanceColor) {
        debrisRef.current.instanceColor.needsUpdate = true
      }
    }
  }, [
    pillarTransforms,
    ceilingStripPositions,
    skylightBeamTransforms,
    wallTransforms,
    ceilingSlabTransforms,
    conduitSegments,
  ])

  // Met à jour la couleur HDR des conduits et de l'ensemble des anneaux (socles + orbites + verrière)
  useEffect(() => {
    if (conduitsRef.current) {
      conduitSegments.forEach((seg, index) => {
        if (seg.exhibitId === '__PORTAL_LINTEL__') {
          _tmpColor.set(portalUnlocked ? '#34d399' : '#d99a38').multiplyScalar(1.55)
          conduitsRef.current.setColorAt(index, _tmpColor)
        } else {
          const restored = discoveredIds.includes(seg.exhibitId)
          conduitsRef.current.setColorAt(index, restored ? CONDUIT_ACTIVE_COLOR : CONDUIT_IDLE_COLOR)
        }
      })
      if (conduitsRef.current.instanceColor) {
        conduitsRef.current.instanceColor.needsUpdate = true
      }
    }

    if (ringsRef.current) {
      EXHIBITS.forEach((ex, index) => {
        const discovered = discoveredIds.includes(ex.id)
        const baseHex = discovered ? '#34d399' : ex.accentColor

        // 0..4 : anneau supérieur socle
        _tmpColor.set(baseHex).multiplyScalar(discovered ? 1.5 : 1.75)
        ringsRef.current.setColorAt(index, _tmpColor)

        // 5..9 : anneau de base laiton doux / menthe si restauré
        _tmpColor.set(discovered ? '#4ade80' : '#cfa866').multiplyScalar(1.15)
        ringsRef.current.setColorAt(EXHIBITS.length + index, _tmpColor)

        // 10..14 : anneau orbital incliné autour de l'hologramme
        _tmpColor.set(ex.rimColor || baseHex).multiplyScalar(1.65)
        ringsRef.current.setColorAt(EXHIBITS.length * 2 + index, _tmpColor)

        // 15..19 : halo lumineux flottant au-dessus du socle
        _tmpColor.set(baseHex).multiplyScalar(1.45)
        ringsRef.current.setColorAt(EXHIBITS.length * 3 + index, _tmpColor)

        if (conesRef.current) {
          _tmpColor.set(baseHex)
          conesRef.current.setColorAt(index, _tmpColor)
        }
      })

      if (conesRef.current?.instanceColor) {
        conesRef.current.instanceColor.needsUpdate = true
      }

      // 20..22 : 3 grands anneaux architecturaux suspendus sous la verrière
      CEILING_RING_CONFIGS.forEach((cfg, idx) => {
        ringsRef.current.setColorAt(
          EXHIBITS.length * 4 + idx,
          cfg.isPrimary ? ERA_2046.ringA : ERA_2046.ringB,
        )
      })

      if (ringsRef.current.instanceColor) {
        ringsRef.current.instanceColor.needsUpdate = true
      }
    }
  }, [discoveredIds, portalUnlocked, conduitSegments])

  // Palette lumineuse & architecturale : marbre clair, travertin, verre, laiton satiné
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e5e9ef',
        roughness: 0.72,
        metalness: 0.06,
      }),
    [],
  )

  const ceilingMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d8e0ea',
        roughness: 0.78,
        metalness: 0.05,
      }),
    [],
  )

  const pillarMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d0d8e3',
        roughness: 0.44,
        metalness: 0.16,
      }),
    [],
  )

  const brassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c9a96e',
        roughness: 0.28,
        metalness: 0.82,
      }),
    [],
  )

  const stripMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fffbf2',
        emissive: '#dff4ff',
        emissiveIntensity: 1.4,
        toneMapped: false,
      }),
    [],
  )

  const sanctuaryFloorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c6d1de',
        roughness: 0.34,
        metalness: 0.26,
      }),
    [],
  )

  const monolithBodyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b2638',
        roughness: 0.22,
        metalness: 0.84,
      }),
    [],
  )

  const conduitMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false,
      }),
    [],
  )

  const plinthMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dfe5ec',
        roughness: 0.32,
        metalness: 0.14,
      }),
    [],
  )

  const coneMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  )

  const debrisMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.44,
        metalness: 0.28,
      }),
    [],
  )

  const doorColor = useMemo(() => new THREE.Color('#d9932e'), [])
  const doorRimColor = useMemo(() => new THREE.Color('#ffe09c'), [])
  const monolithColor = useMemo(() => new THREE.Color('#14b898'), [])
  const monolithRimColor = useMemo(() => new THREE.Color('#a8ffe8'), [])
  const lockedLabelTexture = useMemo(() => createLockedDoorLabelTexture(isRetro2006), [isRetro2006])
  const retroOakTex = useMemo(() => createRetroOakFloorTexture(), [])
  const retroFloorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: retroOakTex,
        color: '#d8c4a8',
        roughness: 0.64,
        metalness: 0.04,
      }),
    [retroOakTex],
  )
  const retroDoorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#5a4431',
        roughness: 0.62,
        metalness: 0.14,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      wallMaterial.dispose()
      ceilingMaterial.dispose()
      pillarMaterial.dispose()
      brassMaterial.dispose()
      stripMaterial.dispose()
      sanctuaryFloorMaterial.dispose()
      monolithBodyMaterial.dispose()
      conduitMaterial.dispose()
      plinthMaterial.dispose()
      coneMaterial.dispose()
      debrisMaterial.dispose()
      retroOakTex?.dispose()
      retroFloorMaterial.dispose()
      retroDoorMaterial.dispose()
    }
  }, [
    wallMaterial,
    ceilingMaterial,
    pillarMaterial,
    brassMaterial,
    stripMaterial,
    sanctuaryFloorMaterial,
    monolithBodyMaterial,
    conduitMaterial,
    plinthMaterial,
    coneMaterial,
    debrisMaterial,
    retroOakTex,
    retroFloorMaterial,
    retroDoorMaterial,
  ])

  useEffect(() => {
    return () => {
      lockedLabelTexture?.dispose()
    }
  }, [lockedLabelTexture])

  // Animation 60 FPS : CHRONO-SHIFT 2046<->2026 temps réel, porte, anneaux, poussières (0 setState, 0 alloc)
  useFrame((state, delta) => {
    const storeState = useArchiveStore.getState()
    // Masque le musée pendant l'intro 3D dans la chambre (Temps 1->4) pour isoler l'éclairage et économiser les draw calls
    const inBedroomIntro =
      storeState.bedroomIntroActive ||
      (storeState.hasEntered &&
        storeState.isCinematicPlaying &&
        (performance.now() - storeState.cinematicStartedAt) / 1000 < WAKEUP_START_SEC)
    if (museumRootRef.current) {
      museumRootRef.current.visible = !inBedroomIntro
    }
    if (inBedroomIntro) {
      return
    }

    const elapsed = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const targetOpen = storeState.portalUnlocked ? 1 : 0
    const isRetroNow = storeState.eraMode === '2006'
    const targetEra = isRetroNow ? 1 : 0
    const cPhase = storeState.collapsePhase
    const isCollapsing = cPhase !== 'idle'
    const cSec =
      isCollapsing && storeState.collapseStartedAt > 0
        ? Math.max(0, (performance.now() - storeState.collapseStartedAt) / 1000)
        : 0

    // Transition fluide 2046 (0 = Futur Lumineux) <-> 2006 (1 = Musée Classique Chaleureux)
    if (cPhase === 'respawn') {
      eraBlendRef.current = 1
    } else {
      eraBlendRef.current = THREE.MathUtils.damp(eraBlendRef.current, targetEra, 6.2, dt)
    }
    const era = eraBlendRef.current

    if (state.scene.background && state.scene.background.isColor) {
      state.scene.background.lerpColors(ERA_2046.bg, ERA_2006.bg, era)
    }
    if (state.scene.fog) {
      state.scene.fog.color.lerpColors(ERA_2046.fog, ERA_2006.fog, era)
      state.scene.fog.near = THREE.MathUtils.lerp(18, 16, era)
      state.scene.fog.far = THREE.MathUtils.lerp(52, 46, era)
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.76, 0.82, era)
      ambientLightRef.current.color.lerpColors(ERA_2046.ambient, ERA_2006.ambient, era)
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(1.28, 1.15, era)
      hemiLightRef.current.color.lerpColors(ERA_2046.hemiSky, ERA_2006.hemiSky, era)
      hemiLightRef.current.groundColor.lerpColors(ERA_2046.hemiGround, ERA_2006.hemiGround, era)
    }
    if (dirLightRef.current) {
      dirLightRef.current.intensity = THREE.MathUtils.lerp(1.95, 1.65, era)
      dirLightRef.current.color.lerpColors(ERA_2046.dirLight, ERA_2006.dirLight, era)
    }
    if (fillLight1Ref.current) {
      fillLight1Ref.current.intensity = THREE.MathUtils.lerp(10, 14, era)
      fillLight1Ref.current.color.lerpColors(ERA_2046.fill1, ERA_2006.fill1, era)
    }
    if (fillLight2Ref.current) {
      fillLight2Ref.current.intensity = THREE.MathUtils.lerp(10, 14, era)
      fillLight2Ref.current.color.lerpColors(ERA_2046.fill2, ERA_2006.fill2, era)
    }

    wallMaterial.color.lerpColors(ERA_2046.wall, ERA_2006.wall, era)
    ceilingMaterial.color.lerpColors(ERA_2046.ceiling, ERA_2006.ceiling, era)
    pillarMaterial.color.lerpColors(ERA_2046.pillar, ERA_2006.pillar, era)
    brassMaterial.color.lerpColors(ERA_2046.brass, ERA_2006.brass, era)
    plinthMaterial.color.lerpColors(ERA_2046.plinth, ERA_2006.plinth, era)
    sanctuaryFloorMaterial.color.lerpColors(ERA_2046.sanctuaryFloor, ERA_2006.sanctuaryFloor, era)
    stripMaterial.emissive.lerpColors(ERA_2046.stripEmissive, ERA_2006.stripEmissive, era)

    if (floorMatRef.current) {
      floorMatRef.current.color.copy(ERA_2046.floor)
      floorMatRef.current.metalness = 0.14
      floorMatRef.current.roughness = 0.3
    }

    // En mode 2006, désactive totalement tout élément sci-fi (conduits, socles futuristes, cônes, anneaux, poussières, LED)
    const showSciFi = !isRetroNow
    if (conduitsRef.current) conduitsRef.current.visible = showSciFi
    if (plinthsRef.current) plinthsRef.current.visible = showSciFi
    if (conesRef.current) conesRef.current.visible = showSciFi
    if (ringsRef.current) ringsRef.current.visible = showSciFi
    if (dustRef.current) dustRef.current.visible = showSciFi
    if (stripsRef.current) stripsRef.current.visible = showSciFi

    openProgressRef.current = THREE.MathUtils.damp(openProgressRef.current, targetOpen, 3.2, dt)
    const p = openProgressRef.current

    if (portalGroupRef.current) {
      portalGroupRef.current.visible = p < 0.992
    }

    if (leftDoorRef.current && rightDoorRef.current) {
      const panelScale = Math.max(0.001, 1 - p)
      leftDoorRef.current.scale.x = panelScale
      rightDoorRef.current.scale.x = panelScale
    }

    if (leftDoorMatRef.current) {
      leftDoorMatRef.current.uTime = elapsed
      leftDoorMatRef.current.uOpacity = 0.56 * (1 - p)
    }
    if (rightDoorMatRef.current) {
      rightDoorMatRef.current.uTime = elapsed
      rightDoorMatRef.current.uOpacity = 0.56 * (1 - p)
    }
    if (doorLabelMatRef.current) {
      doorLabelMatRef.current.opacity = Math.max(0, 0.96 * (1 - p * 2.2))
    }
    if (monolithCoreMatRef.current) {
      monolithCoreMatRef.current.uTime = elapsed * 0.8
    }

    // Anime les anneaux orbitaux d'hologrammes, halos de socle & anneaux suspendus (uniquement en 2046 !)
    const rings = ringsRef.current
    const collapseChaos = cPhase === 'alert' ? 1 : cPhase === 'blackhole' ? 2.4 : 0
    if (rings && showSciFi) {
      const spinBoost = 1 + collapseChaos * 1.85
      for (let i = 0; i < EXHIBITS.length; i += 1) {
        const [exX, exY, exZ] = EXHIBITS[i].position
        const phase = elapsed * 0.72 * spinBoost + i * 1.25

        _animDummy.position.set(exX, exY + 1.94 + Math.sin(phase) * 0.06, exZ)
        _animDummy.rotation.set(
          Math.PI / 2.6 + Math.sin(phase * 0.65) * (0.2 + collapseChaos * 0.35),
          elapsed * (i % 2 === 0 ? 0.52 : -0.46) * spinBoost + i,
          (0.3 + collapseChaos * 0.25) * Math.cos(phase * 0.5),
        )
        _animDummy.scale.set(0.76, 0.76, 0.72)
        _animDummy.updateMatrix()
        rings.setMatrixAt(EXHIBITS.length * 2 + i, _animDummy.matrix)

        const haloPulse = 0.5 + Math.sin(elapsed * 2.1 + i * 0.9) * 0.035
        _animDummy.position.set(exX, exY + 1.18 + Math.sin(elapsed * 1.8 + i) * 0.018, exZ)
        _animDummy.rotation.set(Math.PI / 2, 0, elapsed * 0.35 * spinBoost)
        _animDummy.scale.set(haloPulse, haloPulse, 0.6)
        _animDummy.updateMatrix()
        rings.setMatrixAt(EXHIBITS.length * 3 + i, _animDummy.matrix)
      }

      for (let c = 0; c < CEILING_RING_CONFIGS.length; c += 1) {
        const cfg = CEILING_RING_CONFIGS[c]
        const tiltBoost = 1 + collapseChaos * 3.8
        _animDummy.position.set(0, cfg.y + Math.sin(elapsed * 0.6 + c * 1.4) * (0.035 + collapseChaos * 0.08), 0)
        _animDummy.rotation.set(
          Math.PI / 2 + Math.sin(elapsed * (0.35 + collapseChaos * 1.4) + c) * cfg.tiltX * tiltBoost,
          Math.cos(elapsed * (0.28 + collapseChaos * 1.2) + c) * cfg.tiltZ * tiltBoost,
          elapsed * cfg.speedY * spinBoost,
        )
        _animDummy.scale.set(cfg.r, cfg.r, 1.35)
        _animDummy.updateMatrix()
        rings.setMatrixAt(EXHIBITS.length * 4 + c, _animDummy.matrix)
      }

      rings.instanceMatrix.needsUpdate = true
    }

    // Éclairage d'alarme / grésillement + éclipse gravitationnelle + débris + Trou Noir Gargantua (0 alloc/frame)
    if (room2LightRef.current) {
      if (cPhase === 'alert') {
        const strobe = 0.5 + 0.5 * Math.sin(elapsed * 14.5)
        const flicker = Math.sin(elapsed * 53.0) > -0.35 ? 1 : 0.3
        room2LightRef.current.color.lerpColors(ALARM_AMBER, ALARM_RED, strobe)
        room2LightRef.current.intensity = (10 + strobe * 14) * flicker
        if (dirLightRef.current) {
          dirLightRef.current.intensity *= 0.45 + 0.55 * flicker
        }
      } else if (cPhase === 'blackhole' || cPhase === 'vortex') {
        const bhFade = THREE.MathUtils.clamp((cSec - 3.0) / 1.1, 0.35, 1)
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.0)
        room2LightRef.current.color.lerpColors(SINGULARITY_VIOLET, SINGULARITY_ORANGE, pulse)
        room2LightRef.current.intensity = 14 + pulse * 8

        // Assombrit la Salle 2 en éclipse dramatique pour détacher l'anneau de photons & les colonnes
        if (state.scene.background && state.scene.background.isColor) {
          state.scene.background.lerp(ECLIPSE_BG, bhFade * 0.92)
        }
        if (state.scene.fog) {
          state.scene.fog.color.lerp(ECLIPSE_BG, bhFade * 0.92)
          state.scene.fog.near = 10
          state.scene.fog.far = 36
        }
        wallMaterial.color.lerp(ECLIPSE_WALL, bhFade * 0.84)
        ceilingMaterial.color.lerp(ECLIPSE_WALL, bhFade * 0.86)
        pillarMaterial.color.lerp(ECLIPSE_WALL, bhFade * 0.78)
        sanctuaryFloorMaterial.color.lerp(ECLIPSE_FLOOR, bhFade * 0.85)

        if (ambientLightRef.current) {
          ambientLightRef.current.intensity = 0.22
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = 0.34
        }
        if (dirLightRef.current) {
          dirLightRef.current.intensity = 0.28
        }
        if (fillLight1Ref.current) {
          fillLight1Ref.current.intensity = 3.5
        }
        if (fillLight2Ref.current) {
          fillLight2Ref.current.intensity = 3.5
        }
      } else {
        if (isRetroNow) {
          room2LightRef.current.color.set('#ffe2bc')
          room2LightRef.current.intensity = 6
        } else {
          room2LightRef.current.color.copy(SANCTUARY_CALM_LIGHT)
          room2LightRef.current.intensity = 10
        }
      }
    }

    // 56 débris architecturaux en apesanteur -> spirale orbitale autour du Trou Noir [0, 2.4, -21]
    const debris = debrisRef.current
    if (debris) {
      const showDebris = cPhase === 'alert' || cPhase === 'blackhole' || cPhase === 'vortex'
      debris.visible = showDebris
      if (showDebris) {
        const bhProg =
          cPhase === 'blackhole' || cPhase === 'vortex'
            ? THREE.MathUtils.clamp((cSec - 3.0) / 3.4, 0, 1)
            : 0
        const alertProg = THREE.MathUtils.clamp(cSec / 3.0, 0, 1)

        for (let i = 0; i < DEBRIS_COUNT; i += 1) {
          const s = DEBRIS_SEEDS[i]
          if (bhProg <= 0) {
            // Phase alerte : blocs qui se détachent, tremblent et lévitent autour du joueur
            const drop = Math.sin(alertProg * Math.PI * 0.5) * 0.85
            const tremor = Math.sin(elapsed * 22 + i * 1.9) * 0.08 * alertProg
            _animDummy.position.set(
              s.startX + tremor,
              Math.max(0.35, s.startY - drop + Math.sin(elapsed * 2.4 + i) * 0.25),
              s.startZ + Math.cos(elapsed * 19 + i) * 0.06 * alertProg,
            )
            _animDummy.rotation.set(
              elapsed * s.spinSpeed * 0.35 + i,
              elapsed * s.spinSpeed * 0.45,
              i * 0.5,
            )
            _animDummy.scale.set(s.scaleX, s.scaleY, s.scaleZ)
          } else {
            // Phase trou noir : anneau de blocs facettés en spirale accélérée autour de l'horizon (jamais empilés au centre)
            const pull = bhProg * bhProg
            const spiralAngle = s.angle + pull * 5.2 + elapsed * 1.5
            const curR = 2.05 + s.radius * (1 - pull * 0.62)
            const curY =
              THREE.MathUtils.lerp(s.startY, BLACK_HOLE_POS.y + Math.sin(s.angle * 2) * 1.15, pull) +
              Math.sin(spiralAngle) * 0.28 * (1 - pull * 0.4)
            _animDummy.position.set(
              BLACK_HOLE_POS.x + Math.cos(spiralAngle) * curR,
              THREE.MathUtils.clamp(curY, 0.45, 5.2),
              BLACK_HOLE_POS.z + Math.sin(spiralAngle) * curR * 0.72,
            )
            _animDummy.rotation.set(
              elapsed * s.spinSpeed * 1.4 + i,
              elapsed * s.spinSpeed * 1.8,
              pull * 3.8,
            )
            const shrink = Math.max(0.42, 1 - pull * 0.46)
            _animDummy.scale.set(
              s.scaleX * shrink,
              s.scaleY * shrink,
              s.scaleZ * shrink * (1 + pull * 0.32),
            )
          }
          _animDummy.updateMatrix()
          debris.setMatrixAt(i, _animDummy.matrix)
        }
        debris.instanceMatrix.needsUpdate = true
      }
    }

    // Sphère / Disque d'accrétion du Trou Noir Gargantua (1 seul mesh, billboardé face caméra)
    const bhMesh = blackHoleMeshRef.current
    if (bhMesh) {
      const showHole = cPhase === 'blackhole' || cPhase === 'vortex'
      bhMesh.visible = showHole
      if (showHole) {
        const bhProg = THREE.MathUtils.clamp((cSec - 3.0) / 3.4, 0, 1)
        const easeGrow = 1 - Math.pow(1 - bhProg, 2.2)
        const scale = 0.24 + easeGrow * 0.76
        bhMesh.scale.setScalar(scale)
        bhMesh.lookAt(state.camera.position)
        if (blackHoleMatRef.current) {
          blackHoleMatRef.current.uTime = elapsed
          blackHoleMatRef.current.uIntensity = THREE.MathUtils.clamp(bhProg * 2.8, 0.45, 1.0)
        }
      }
    }

    // Poussières lumineuses (actives uniquement en 2046 — 0 particule sci-fi en 2006)
    const dust = dustRef.current
    if (dust && showSciFi) {
      for (let i = 0; i < DUST_COUNT; i += 1) {
        const s = DUST_SEEDS[i]
        const y = 0.35 + ((s.baseY + elapsed * s.speedY) % 5.45)
        const x = s.baseX + Math.sin(elapsed * s.swayFreq + s.phase) * s.swayAmp
        const z = s.baseZ + Math.cos(elapsed * s.swayFreq * 0.85 + s.phase) * s.swayAmp
        const shimmer = s.scale * (0.72 + 0.28 * Math.sin(elapsed * 2.4 + s.phase))
        _animDummy.position.set(x, y, z)
        _animDummy.rotation.set(elapsed * 0.6 + s.phase, elapsed * 0.8, 0)
        _animDummy.scale.set(shimmer, shimmer, shimmer)
        _animDummy.updateMatrix()
        dust.setMatrixAt(i, _animDummy.matrix)
      }
      dust.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      {/* Atmosphère lumineuse d'atrium futuriste + brume légère lointaine */}
      <color attach="background" args={['#b8cde3']} />
      <fog attach="fog" args={['#d6e1ec', 18, 52]} />

      <group ref={museumRootRef} visible={!bedroomIntroActive} name="museum-room">
        {/* Collisions physiques fixes : galerie principale + alcôve du Sanctuaire */}
        <RigidBody type="fixed" colliders={false} name="room-colliders">
          <CuboidCollider
            args={[HALF_SIZE, WALL_THICKNESS / 2, HALF_SIZE]}
            position={[0, -WALL_THICKNESS / 2, 0]}
          />
          <CuboidCollider
            args={[HALF_SIZE, WALL_THICKNESS / 2, HALF_SIZE]}
            position={[0, ROOM_HEIGHT + WALL_THICKNESS / 2, 0]}
          />
          <CuboidCollider
            args={[NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[-(PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2), ROOM_HEIGHT / 2, -HALF_SIZE - WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, -HALF_SIZE - WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[HALF_SIZE, ROOM_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[0, ROOM_HEIGHT / 2, HALF_SIZE + WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, ROOM_HEIGHT / 2, HALF_SIZE]}
            position={[-HALF_SIZE - WALL_THICKNESS / 2, ROOM_HEIGHT / 2, 0]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, ROOM_HEIGHT / 2, HALF_SIZE]}
            position={[HALF_SIZE + WALL_THICKNESS / 2, ROOM_HEIGHT / 2, 0]}
          />

          <CuboidCollider
            args={[SANCTUARY_WIDTH / 2, WALL_THICKNESS / 2, SANCTUARY_DEPTH / 2]}
            position={[0, -WALL_THICKNESS / 2, SANCTUARY_CENTER_Z]}
          />
          <CuboidCollider
            args={[SANCTUARY_WIDTH / 2, SANCTUARY_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[0, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_DEPTH - WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_DEPTH / 2]}
            position={[-SANCTUARY_WIDTH / 2 - WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_DEPTH / 2]}
            position={[SANCTUARY_WIDTH / 2 + WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z]}
          />

          <CuboidCollider args={[0.55, 1.9, 0.35]} position={[0, 1.9, MONOLITH_Z]} />
        </RigidBody>

        {!portalUnlocked && (
          <RigidBody type="fixed" colliders={false} name="portal-door-collider">
            <CuboidCollider args={[PORTAL_HALF_W, PORTAL_HEIGHT / 2, 0.14]} position={[0, PORTAL_HEIGHT / 2, -HALF_SIZE]} />
          </RigidBody>
        )}

        {/* Sol architectural : marbre réfléchissant en 2046 (blur=[0,0] économe GPU) / parquet chêne mat en 2006 (zéro miroir sci-fi) */}
        {!bedroomIntroActive && !isRetro2006 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} frustumCulled={false} receiveShadow>
            <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
            <MeshReflectorMaterial
              ref={floorMatRef}
              blur={[0, 0]}
              resolution={256}
              mixBlur={0.45}
              mixStrength={1.08}
              roughness={0.3}
              depthScale={0.4}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
              color="#cfd8e3"
              metalness={0.14}
              mirror={0.32}
            />
          </mesh>
        )}
        {!bedroomIntroActive && isRetro2006 && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0, 0]}
            material={retroFloorMaterial}
            frustumCulled={false}
            receiveShadow
            name="retro-oak-floor-2006"
          >
            <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
          </mesh>
        )}

        {/* Sol clair de la Salle 2 / Sanctuaire de Synthèse (14m x 16m, z = -10..-26) */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.002, SANCTUARY_CENTER_Z]}
          material={sanctuaryFloorMaterial}
          frustumCulled={false}
          receiveShadow
        >
          <planeGeometry args={[SANCTUARY_WIDTH, SANCTUARY_DEPTH]} />
        </mesh>

        {/* 5 conduits au sol laiton -> cyan-menthe (1 seul InstancedMesh) */}
        <instancedMesh
          ref={conduitsRef}
          args={[null, null, conduitSegments.length]}
          material={conduitMaterial}
          frustumCulled={false}
          name="floor-energy-conduits"
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* 5 socles sculptés en marbre clair (1 InstancedMesh) */}
        <instancedMesh
          ref={plinthsRef}
          args={[SHARED_PLINTH_GEO, plinthMaterial, EXHIBITS.length]}
          frustumCulled={false}
          castShadow
          receiveShadow
          name="instanced-plinths"
        />

        {/* 5 cônes de projection lumineux unifiés dans 1 seul InstancedMesh (-8 draw calls main+miroir) */}
        <instancedMesh
          ref={conesRef}
          args={[SHARED_CONE_GEO, coneMaterial, EXHIBITS.length]}
          frustumCulled={false}
          raycast={noopRaycast}
          name="instanced-projection-cones"
        />

        {/* Tous les anneaux lumineux unifiés : socles + orbites hologrammes + 3 anneaux verrière (1 seul InstancedMesh) */}
        <instancedMesh
          ref={ringsRef}
          args={[SHARED_UNIT_RING_GEO, conduitMaterial, TOTAL_RINGS]}
          frustumCulled={false}
          name="instanced-architectural-rings"
        />

        {/* Poussières lumineuses flottantes dorées & cyan sous la verrière (1 seul InstancedMesh) */}
        <instancedMesh
          ref={dustRef}
          args={[SHARED_DUST_GEO, conduitMaterial, DUST_COUNT]}
          frustumCulled={false}
          name="instanced-luminous-dust"
        />

        {/* Plafonds périphériques + plafond Sanctuaire en InstancedMesh (1 draw call) */}
        <instancedMesh
          ref={ceilingSlabsRef}
          args={[null, null, ceilingSlabTransforms.length]}
          material={ceilingMaterial}
          frustumCulled={false}
        >
          <planeGeometry args={[1, 1]} />
        </instancedMesh>

        {/* Structure en laiton satiné et meneaux de la verrière (InstancedMesh, 1 draw call) */}
        <instancedMesh
          ref={skylightFrameRef}
          args={[null, null, skylightBeamTransforms.length]}
          material={brassMaterial}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* Murs clairs en marbre mat de la galerie et du Sanctuaire (1 draw call) */}
        <instancedMesh
          ref={wallsRef}
          args={[null, null, wallTransforms.length]}
          material={wallMaterial}
          frustumCulled={false}
          receiveShadow
        >
          <planeGeometry args={[1, 1]} />
        </instancedMesh>

        {/* Pilastres, encadrement du portail Nord et colonnes du Sanctuaire (1 draw call) */}
        <instancedMesh
          ref={pillarsRef}
          args={[null, null, pillarTransforms.length]}
          material={pillarMaterial}
          frustumCulled={false}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* Bandeaux lumineux architecturaux encastrés au plafond (1 draw call) */}
        <instancedMesh
          ref={stripsRef}
          args={[null, null, ceilingStripPositions.length]}
          material={stripMaterial}
          frustumCulled={false}
        >
          <boxGeometry args={[0.18, 0.05, 14]} />
        </instancedMesh>

        {/* Porte énergétique translucide (cliquer ou [E] en Mode Histoire ouvre le QCM d'accès 80 %) */}
        <group
          ref={portalGroupRef}
          name="portal-energy-door"
          onClick={(event) => {
            const st = useArchiveStore.getState()
            if (st.portalUnlocked) return
            event.stopPropagation()
            event.nativeEvent?.stopPropagation?.()
            openPortalQuiz()
          }}
          onPointerOver={(event) => {
            const st = useArchiveStore.getState()
            if (st.portalUnlocked) return
            event.stopPropagation()
            document.body.style.cursor = 'pointer'
            setHoveredExhibit(lockedPortalHoverData)
          }}
          onPointerOut={(event) => {
            event.stopPropagation()
            document.body.style.cursor = 'auto'
            setHoveredExhibit(null)
          }}
        >
          <group ref={leftDoorRef} position={[-PORTAL_HALF_W, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.04]}>
            <mesh position={[PORTAL_HALF_W / 2, 0, 0]} frustumCulled={false} userData={lockedPortalUserData}>
              <planeGeometry args={[PORTAL_HALF_W, PORTAL_HEIGHT]} />
              {isRetro2006 ? (
                <primitive object={retroDoorMaterial} attach="material" />
              ) : (
                <hologramMaterial
                  ref={leftDoorMatRef}
                  transparent
                  blending={THREE.NormalBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                  uColor={doorColor}
                  uRimColor={doorRimColor}
                  uBloomStrength={1.45}
                  uScanlineDensity={18.0}
                  uGlitchStrength={0.012}
                  uOpacity={0.56}
                />
              )}
            </mesh>
          </group>

          <group ref={rightDoorRef} position={[PORTAL_HALF_W, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.04]}>
            <mesh position={[-PORTAL_HALF_W / 2, 0, 0]} frustumCulled={false} userData={lockedPortalUserData}>
              <planeGeometry args={[PORTAL_HALF_W, PORTAL_HEIGHT]} />
              {isRetro2006 ? (
                <primitive object={retroDoorMaterial} attach="material" />
              ) : (
                <hologramMaterial
                  ref={rightDoorMatRef}
                  transparent
                  blending={THREE.NormalBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                  uColor={doorColor}
                  uRimColor={doorRimColor}
                  uBloomStrength={1.45}
                  uScanlineDensity={18.0}
                  uGlitchStrength={0.012}
                  uOpacity={0.56}
                />
              )}
            </mesh>
          </group>

          {lockedLabelTexture && (
            <mesh position={[0, 1.85, -HALF_SIZE + 0.12]} frustumCulled={false} userData={lockedPortalUserData}>
              <planeGeometry args={[2.35, 0.58]} />
              <meshBasicMaterial
                ref={doorLabelMatRef}
                map={lockedLabelTexture}
                transparent
                opacity={0.96}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>

        {/* 56 débris architecturaux Salle 2 (1 seul InstancedMesh, visible uniquement durant l'effondrement) */}
        <instancedMesh
          ref={debrisRef}
          args={[SHARED_DEBRIS_GEO, debrisMaterial, DEBRIS_COUNT]}
          visible={false}
          frustumCulled={false}
          raycast={noopRaycast}
          name="room2-collapse-debris"
        />

        {/* Trou Noir monumental Salle 2 [0, 2.4, -21] (1 seul mesh shader GLSL Gargantua, 0 draw call au repos) */}
        <mesh
          ref={blackHoleMeshRef}
          position={[BLACK_HOLE_POS.x, BLACK_HOLE_POS.y, BLACK_HOLE_POS.z]}
          visible={false}
          frustumCulled={false}
          renderOrder={5}
          raycast={noopRaycast}
          name="room2-blackhole-singularity"
        >
          <planeGeometry args={[6.4, 6.4]} />
          <blackHoleMaterial
            ref={blackHoleMatRef}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>

        {/* Monolithe / Capsule de Sommeil Temporelle dans la Salle 2 (masqué en 2006 pour zéro sci-fi) */}
        <group
          position={[0, 0, MONOLITH_Z]}
          visible={!isRetro2006}
          name="synthesis-monolith"
          onClick={(event) => {
            const st = useArchiveStore.getState()
            if (!st.portalUnlocked && !st.isComplete) return
            event.stopPropagation()
            event.nativeEvent?.stopPropagation?.()
            if (st.storyCompleted || st.gameMode === 'free') {
              triggerEnding2006()
            } else {
              openEpilogue()
            }
          }}
          onPointerOver={(event) => {
            const st = useArchiveStore.getState()
            if (!st.portalUnlocked && !st.isComplete) return
            event.stopPropagation()
            document.body.style.cursor = 'pointer'
            setHoveredExhibit(
              st.storyCompleted || st.gameMode === 'free' ? sleepCapsuleHoverData : monolithHoverData,
            )
          }}
          onPointerOut={(event) => {
            event.stopPropagation()
            document.body.style.cursor = 'auto'
            setHoveredExhibit(null)
          }}
        >
          <mesh
            position={[0, 1.85, 0]}
            material={monolithBodyMaterial}
            userData={monolithUserData}
            frustumCulled={false}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.96, 3.7, 0.36]} />
          </mesh>
          {!isRetro2006 && (
            <mesh position={[0, 1.9, 0.2]} frustumCulled={false} userData={monolithUserData}>
              <planeGeometry args={[0.3, 3.28]} />
              <hologramMaterial
                ref={monolithCoreMatRef}
                transparent
                blending={THREE.NormalBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
                uColor={monolithColor}
                uRimColor={monolithRimColor}
                uBloomStrength={1.85}
                uScanlineDensity={22.0}
                uGlitchStrength={0.014}
                uOpacity={0.92}
              />
            </mesh>
          )}
          <pointLight ref={room2LightRef} position={[0, 3.2, 3.2]} intensity={10} distance={22} color="#7ce8b8" />
        </group>

        {/* Éclairage dynamique 2046 (atrium solaire) <-> 2026 (nuit cyber-archive) */}
        <ambientLight ref={ambientLightRef} intensity={0.76} color="#f2f6fc" />
        <hemisphereLight ref={hemiLightRef} args={['#eef6ff', '#dfd2be', 1.28]} />

        <directionalLight
          ref={dirLightRef}
          position={[4.5, 14.5, 5.5]}
          intensity={1.95}
          color="#fff8ee"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-camera-near={1}
          shadow-camera-far={34}
          shadow-bias={-0.0004}
        />

        <pointLight ref={fillLight1Ref} position={[-6.5, 4.6, -6.5]} intensity={10} distance={18} color="#ffe7c2" />
        <pointLight ref={fillLight2Ref} position={[6.5, 4.6, 6.5]} intensity={10} distance={18} color="#cceeff" />
      </group>
    </>
  )
}
