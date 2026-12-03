import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial, Sparkles, Stars } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import '../../shaders/HologramMaterial'

// Géométries partagées des 5 socles et anneaux (instanciés = -28 draw calls GPU)
const PLINTH_PROFILE = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(1.56, 0.0),
  new THREE.Vector2(1.42, 0.22),
  new THREE.Vector2(1.12, 0.25),
  new THREE.Vector2(0.94, 1.1),
  new THREE.Vector2(0.42, 1.1),
  new THREE.Vector2(0.0, 1.1),
]
const SHARED_PLINTH_GEO = new THREE.LatheGeometry(PLINTH_PROFILE, 32)
const SHARED_TOP_RING_GEO = new THREE.TorusGeometry(0.91, 0.032, 12, 44)
const SHARED_BOTTOM_RING_GEO = new THREE.TorusGeometry(1.38, 0.02, 10, 44)
const _tmpRingColor = new THREE.Color()

const ROOM_SIZE = 20
const ROOM_HEIGHT = 6
const HALF_SIZE = ROOM_SIZE / 2
const WALL_THICKNESS = 0.5
const SKYLIGHT_SIZE = 10
const CEILING_MARGIN = (ROOM_SIZE - SKYLIGHT_SIZE) / 2

// Dimensions du portail Nord et du Sanctuaire de Synthèse (~6m x 6m)
const PORTAL_WIDTH = 3.6
const PORTAL_HEIGHT = 4.0
const PORTAL_HALF_W = PORTAL_WIDTH / 2
const NORTH_SIDE_WIDTH = (ROOM_SIZE - PORTAL_WIDTH) / 2 // 8.2m
const SANCTUARY_SIZE = 6
const SANCTUARY_HEIGHT = 5
const SANCTUARY_CENTER_Z = -HALF_SIZE - SANCTUARY_SIZE / 2 // -13
const CONDUIT_W = 0.065
const CONDUIT_H = 0.012
const CONDUIT_Y = 0.012
const CONDUIT_IDLE_COLOR = new THREE.Color('#162436')
const CONDUIT_ACTIVE_COLOR = new THREE.Color(0.55, 2.15, 1.75) // HDR vert-menthe/cyan -> Bloom

// Helper géométrique pour construire un segment horizontal au sol entre (x1, z1) et (x2, z2)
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

function createLockedDoorLabelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = 'rgba(8, 12, 20, 0.88)'
  ctx.fillRect(0, 0, 512, 128)

  ctx.strokeStyle = 'rgba(230, 162, 69, 0.72)'
  ctx.lineWidth = 2
  ctx.strokeRect(4, 4, 504, 120)

  ctx.fillStyle = '#e6a245'
  ctx.fillRect(4, 4, 504, 5)

  ctx.font = '500 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = '#e6a245'
  ctx.textAlign = 'center'
  ctx.fillText('SANCTUAIRE DE SYNTHÈSE', 256, 48)

  ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = '#ede7dc'
  ctx.fillText('ACCÈS VERROUILLÉ — 5 ARCHIVES REQUISES', 256, 86)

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
  const topRingsRef = useRef(null)
  const bottomRingsRef = useRef(null)

  // Refs d'animation fluide du portail énergétique et du monolithe (zéro setState dans useFrame)
  const portalGroupRef = useRef(null)
  const leftDoorRef = useRef(null)
  const rightDoorRef = useRef(null)
  const doorLabelMatRef = useRef(null)
  const leftDoorMatRef = useRef(null)
  const rightDoorMatRef = useRef(null)
  const monolithCoreMatRef = useRef(null)
  const openProgressRef = useRef(0)

  const isComplete = useArchiveStore((state) => state.isComplete)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const openEpilogue = useArchiveStore((state) => state.openEpilogue)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)

  // 5 conduits lumineux orthogonaux au sol reliant chaque socle au Portail Nord (1 seul InstancedMesh)
  const conduitSegments = useMemo(
    () => [
      // Archive 1 (Centrale [0, 0]) -> Portail Nord (x = 0)
      makeConduitSegment('ARC-2012-001', 0, -1.56, 0, -9.95),
      // Archive 2 (Nord-Ouest [-5.5, -5.5]) -> Portail Nord (x = -0.75)
      makeConduitSegment('ARC-2020-002', -3.94, -5.5, -0.75, -5.5),
      makeConduitSegment('ARC-2020-002', -0.75, -5.5, -0.75, -9.95),
      // Archive 3 (Nord-Est [5.5, -5.5]) -> Portail Nord (x = +0.75)
      makeConduitSegment('ARC-2026-003', 3.94, -5.5, 0.75, -5.5),
      makeConduitSegment('ARC-2026-003', 0.75, -5.5, 0.75, -9.95),
      // Archive 4 (Sud-Ouest [-5.5, 5.5]) -> contourne le socle central vers Portail Nord (x = -1.4)
      makeConduitSegment('ARC-2035-004', -3.94, 5.5, -2.3, 5.5),
      makeConduitSegment('ARC-2035-004', -2.3, 5.5, -2.3, -8.4),
      makeConduitSegment('ARC-2035-004', -2.3, -8.4, -1.4, -8.4),
      makeConduitSegment('ARC-2035-004', -1.4, -8.4, -1.4, -9.95),
      // Archive 5 (Sud-Est [5.5, 5.5]) -> contourne le socle central vers Portail Nord (x = +1.4)
      makeConduitSegment('ARC-2044-005', 3.94, 5.5, 2.3, 5.5),
      makeConduitSegment('ARC-2044-005', 2.3, 5.5, 2.3, -8.4),
      makeConduitSegment('ARC-2044-005', 2.3, -8.4, 1.4, -8.4),
      makeConduitSegment('ARC-2044-005', 1.4, -8.4, 1.4, -9.95),
    ],
    [],
  )

  const monolithHoverData = useMemo(
    () => ({
      id: 'SYNTHÈSE',
      title: 'Monolithe du Sanctuaire — Épilogue',
      isMonolith: true,
    }),
    [],
  )
  const monolithUserData = useMemo(
    () => ({ isMonolith: true, monolithData: monolithHoverData }),
    [monolithHoverData],
  )

  // Tous les murs de la galerie + alcôve du Sanctuaire en 1 seul InstancedMesh
  const wallTransforms = useMemo(
    () => [
      // Murs Sud, Ouest, Est de la galerie principale
      { pos: [0, ROOM_HEIGHT / 2, HALF_SIZE], rotY: Math.PI, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      { pos: [-HALF_SIZE, ROOM_HEIGHT / 2, 0], rotY: Math.PI / 2, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      { pos: [HALF_SIZE, ROOM_HEIGHT / 2, 0], rotY: -Math.PI / 2, scale: [ROOM_SIZE, ROOM_HEIGHT, 1] },
      // Mur Nord découpé autour du portail central (3.6m x 4.0m)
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
      // Murs de l'alcôve finale ("Le Sanctuaire de Synthèse", 6m x 6m x 5m)
      {
        pos: [0, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_SIZE],
        rotY: 0,
        scale: [SANCTUARY_SIZE, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [-SANCTUARY_SIZE / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z],
        rotY: Math.PI / 2,
        scale: [SANCTUARY_SIZE, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [SANCTUARY_SIZE / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z],
        rotY: -Math.PI / 2,
        scale: [SANCTUARY_SIZE, SANCTUARY_HEIGHT, 1],
      },
      // Retours intérieurs du mur Sud du Sanctuaire (côté intérieur du portail)
      {
        pos: [-2.4, SANCTUARY_HEIGHT / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [1.2, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [2.4, SANCTUARY_HEIGHT / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [1.2, SANCTUARY_HEIGHT, 1],
      },
      {
        pos: [0, PORTAL_HEIGHT + (SANCTUARY_HEIGHT - PORTAL_HEIGHT) / 2, -HALF_SIZE - 0.04],
        rotY: Math.PI,
        scale: [PORTAL_WIDTH, SANCTUARY_HEIGHT - PORTAL_HEIGHT, 1],
      },
    ],
    [],
  )

  // Plafonds périphériques + plafond du Sanctuaire en 1 seul InstancedMesh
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
      // Plafond du Sanctuaire de Synthèse
      {
        pos: [0, SANCTUARY_HEIGHT, SANCTUARY_CENTER_Z],
        scale: [SANCTUARY_SIZE, SANCTUARY_SIZE, 1],
      },
    ],
    [],
  )

  // Pilastres de la galerie + encadrement architectural du portail Nord en 1 seul InstancedMesh
  const pillarTransforms = useMemo(() => {
    const offsets = [-6, 0, 6]
    const list = []
    offsets.forEach((o) => {
      // Laisse le centre du mur Nord (o === 0) dégagé pour le portail
      if (o !== 0) {
        list.push({ pos: [o, ROOM_HEIGHT / 2, -HALF_SIZE + 0.18], rotY: 0, scale: [0.45, ROOM_HEIGHT, 0.36] })
      }
      list.push({ pos: [o, ROOM_HEIGHT / 2, HALF_SIZE - 0.18], rotY: 0, scale: [0.45, ROOM_HEIGHT, 0.36] })
      list.push({ pos: [-HALF_SIZE + 0.18, ROOM_HEIGHT / 2, o], rotY: Math.PI / 2, scale: [0.45, ROOM_HEIGHT, 0.36] })
      list.push({ pos: [HALF_SIZE - 0.18, ROOM_HEIGHT / 2, o], rotY: Math.PI / 2, scale: [0.45, ROOM_HEIGHT, 0.36] })
    })

    // Encadrement massif du portail Nord (montants gauche/droite + linteau supérieur)
    list.push({ pos: [-PORTAL_HALF_W - 0.18, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.08], rotY: 0, scale: [0.36, PORTAL_HEIGHT, 0.56] })
    list.push({ pos: [PORTAL_HALF_W + 0.18, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.08], rotY: 0, scale: [0.36, PORTAL_HEIGHT, 0.56] })
    list.push({ pos: [0, PORTAL_HEIGHT + 0.18, -HALF_SIZE + 0.08], rotY: 0, scale: [PORTAL_WIDTH + 0.72, 0.36, 0.56] })

    // Deux colonnes architecturales au fond du Sanctuaire encadrant le monolithe
    list.push({ pos: [-2.65, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_SIZE + 0.25], rotY: 0, scale: [0.34, SANCTUARY_HEIGHT, 0.34] })
    list.push({ pos: [2.65, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_SIZE + 0.25], rotY: 0, scale: [0.34, SANCTUARY_HEIGHT, 0.34] })

    return list
  }, [])

  const ceilingStripPositions = useMemo(
    () => [
      [-7.2, ROOM_HEIGHT - 0.04, 0],
      [7.2, ROOM_HEIGHT - 0.04, 0],
    ],
    [],
  )

  // Cadre périphérique et meneaux croisés de la verrière centrale (InstancedMesh, 1 draw call)
  const skylightBeamTransforms = useMemo(() => {
    const halfSky = SKYLIGHT_SIZE / 2
    const y = ROOM_HEIGHT - 0.06
    return [
      { pos: [0, y, -halfSky], scale: [SKYLIGHT_SIZE + 0.24, 0.2, 0.24] },
      { pos: [0, y, halfSky], scale: [SKYLIGHT_SIZE + 0.24, 0.2, 0.24] },
      { pos: [-halfSky, y, 0], scale: [0.24, 0.2, SKYLIGHT_SIZE] },
      { pos: [halfSky, y, 0], scale: [0.24, 0.2, SKYLIGHT_SIZE] },
      { pos: [0, y + 0.02, -1.66], scale: [SKYLIGHT_SIZE, 0.1, 0.1] },
      { pos: [0, y + 0.02, 1.66], scale: [SKYLIGHT_SIZE, 0.1, 0.1] },
      { pos: [-1.66, y + 0.02, 0], scale: [0.1, 0.1, SKYLIGHT_SIZE] },
      { pos: [1.66, y + 0.02, 0], scale: [0.1, 0.1, SKYLIGHT_SIZE] },
      // Boîtier physique du capteur IoT CHRONO-PULSE 2046 fixé sous la verrière (0 draw call en plus)
      { pos: [0, y - 0.08, 0], scale: [0.42, 0.14, 0.42] },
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

    // Matrices des 5 socles et de leurs 2 anneaux lumineux (3 InstancedMesh au lieu de 15 meshes)
    if (plinthsRef.current && topRingsRef.current && bottomRingsRef.current) {
      EXHIBITS.forEach((ex, index) => {
        const [exX, exY, exZ] = ex.position
        dummy.position.set(exX, exY, exZ)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        plinthsRef.current.setMatrixAt(index, dummy.matrix)

        dummy.position.set(exX, exY + 1.11, exZ)
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        topRingsRef.current.setMatrixAt(index, dummy.matrix)

        dummy.position.set(exX, exY + 0.24, exZ)
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        bottomRingsRef.current.setMatrixAt(index, dummy.matrix)
      })
      plinthsRef.current.instanceMatrix.needsUpdate = true
      topRingsRef.current.instanceMatrix.needsUpdate = true
      bottomRingsRef.current.instanceMatrix.needsUpdate = true
    }
  }, [
    pillarTransforms,
    ceilingStripPositions,
    skylightBeamTransforms,
    wallTransforms,
    ceilingSlabTransforms,
    conduitSegments,
  ])

  // Illumine les conduits au sol et met à jour la teinte des anneaux de socles découverts
  useEffect(() => {
    if (conduitsRef.current) {
      conduitSegments.forEach((seg, index) => {
        const restored = discoveredIds.includes(seg.exhibitId)
        conduitsRef.current.setColorAt(index, restored ? CONDUIT_ACTIVE_COLOR : CONDUIT_IDLE_COLOR)
      })
      if (conduitsRef.current.instanceColor) {
        conduitsRef.current.instanceColor.needsUpdate = true
      }
    }

    if (topRingsRef.current && bottomRingsRef.current) {
      EXHIBITS.forEach((ex, index) => {
        const discovered = discoveredIds.includes(ex.id)
        const baseHex = discovered ? '#7ce8b8' : ex.accentColor
        _tmpRingColor.set(baseHex).multiplyScalar(discovered ? 1.55 : 2.0)
        topRingsRef.current.setColorAt(index, _tmpRingColor)
        _tmpRingColor.set(baseHex).multiplyScalar(discovered ? 1.35 : 1.25)
        bottomRingsRef.current.setColorAt(index, _tmpRingColor)
      })
      if (topRingsRef.current.instanceColor) topRingsRef.current.instanceColor.needsUpdate = true
      if (bottomRingsRef.current.instanceColor) {
        bottomRingsRef.current.instanceColor.needsUpdate = true
      }
    }
  }, [discoveredIds, conduitSegments])

  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e121b',
        roughness: 0.88,
        metalness: 0.22,
      }),
    [],
  )

  const ceilingMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#090c14',
        roughness: 0.92,
        metalness: 0.16,
      }),
    [],
  )

  const pillarMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#171d29',
        roughness: 0.58,
        metalness: 0.52,
      }),
    [],
  )

  const stripMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#b6eeff',
        emissive: '#1cc8ff',
        emissiveIntensity: 1.35,
        toneMapped: false,
      }),
    [],
  )

  const skylightGlassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b3554',
        roughness: 0.1,
        metalness: 0.4,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )

  const sanctuaryFloorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0c111a',
        roughness: 0.42,
        metalness: 0.62,
      }),
    [],
  )

  const monolithBodyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e131d',
        roughness: 0.25,
        metalness: 0.85,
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
        color: '#151b26',
        roughness: 0.48,
        metalness: 0.72,
      }),
    [],
  )

  const doorColor = useMemo(() => new THREE.Color('#e6a245'), [])
  const doorRimColor = useMemo(() => new THREE.Color('#ffd48a'), [])
  const monolithColor = useMemo(() => new THREE.Color('#7ce8b8'), [])
  const monolithRimColor = useMemo(() => new THREE.Color('#d4ffeb'), [])
  const lockedLabelTexture = useMemo(() => createLockedDoorLabelTexture(), [])

  useEffect(() => {
    return () => {
      wallMaterial.dispose()
      ceilingMaterial.dispose()
      pillarMaterial.dispose()
      stripMaterial.dispose()
      skylightGlassMaterial.dispose()
      sanctuaryFloorMaterial.dispose()
      monolithBodyMaterial.dispose()
      conduitMaterial.dispose()
      plinthMaterial.dispose()
      lockedLabelTexture?.dispose()
    }
  }, [
    wallMaterial,
    ceilingMaterial,
    pillarMaterial,
    stripMaterial,
    skylightGlassMaterial,
    sanctuaryFloorMaterial,
    monolithBodyMaterial,
    conduitMaterial,
    plinthMaterial,
    lockedLabelTexture,
  ])

  // Animation fluide d'ouverture de la porte énergétique + shader du monolithe (0 setState)
  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime
    const targetOpen = useArchiveStore.getState().isComplete ? 1 : 0

    openProgressRef.current = THREE.MathUtils.damp(openProgressRef.current, targetOpen, 3.2, delta)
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
      leftDoorMatRef.current.uOpacity = 0.48 * (1 - p)
    }
    if (rightDoorMatRef.current) {
      rightDoorMatRef.current.uTime = elapsed
      rightDoorMatRef.current.uOpacity = 0.48 * (1 - p)
    }
    if (doorLabelMatRef.current) {
      doorLabelMatRef.current.opacity = Math.max(0, 0.92 * (1 - p * 2.2))
    }
    if (monolithCoreMatRef.current) {
      monolithCoreMatRef.current.uTime = elapsed * 0.8
    }
  })

  const portalAccentColor = isComplete ? '#7ce8b8' : '#e6a245'

  return (
    <>
      {/* Atmosphère spatiale sombre + brouillard de profondeur */}
      <color attach="background" args={['#05070e']} />
      <fog attach="fog" args={['#05070e', 8, 28]} />

      {/* Voûte étoilée visible au-dessus de la verrière centrale */}
      <Stars radius={65} depth={45} count={3500} factor={3.6} saturation={0.15} fade speed={0.45} />

      <group name="museum-room">
        {/* Collisions physiques fixes : galerie principale + alcôve du Sanctuaire */}
        <RigidBody type="fixed" colliders={false} name="room-colliders">
          {/* Sol & plafond galerie */}
          <CuboidCollider
            args={[HALF_SIZE, WALL_THICKNESS / 2, HALF_SIZE]}
            position={[0, -WALL_THICKNESS / 2, 0]}
          />
          <CuboidCollider
            args={[HALF_SIZE, WALL_THICKNESS / 2, HALF_SIZE]}
            position={[0, ROOM_HEIGHT + WALL_THICKNESS / 2, 0]}
          />
          {/* Mur Nord gauche et droite (ouverture centrale de 3.6m vers le Sanctuaire) */}
          <CuboidCollider
            args={[NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[-(PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2), ROOM_HEIGHT / 2, -HALF_SIZE - WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2, ROOM_HEIGHT / 2, -HALF_SIZE - WALL_THICKNESS / 2]}
          />
          {/* Mur Sud, Ouest, Est galerie */}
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

          {/* Colliders de l'alcôve finale ("Le Sanctuaire de Synthèse") */}
          <CuboidCollider
            args={[SANCTUARY_SIZE / 2, WALL_THICKNESS / 2, SANCTUARY_SIZE / 2]}
            position={[0, -WALL_THICKNESS / 2, SANCTUARY_CENTER_Z]}
          />
          <CuboidCollider
            args={[SANCTUARY_SIZE / 2, SANCTUARY_HEIGHT / 2, WALL_THICKNESS / 2]}
            position={[0, SANCTUARY_HEIGHT / 2, -HALF_SIZE - SANCTUARY_SIZE - WALL_THICKNESS / 2]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_SIZE / 2]}
            position={[-SANCTUARY_SIZE / 2 - WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z]}
          />
          <CuboidCollider
            args={[WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_SIZE / 2]}
            position={[SANCTUARY_SIZE / 2 + WALL_THICKNESS / 2, SANCTUARY_HEIGHT / 2, SANCTUARY_CENTER_Z]}
          />

          {/* Collider du monolithe central du Sanctuaire */}
          <CuboidCollider args={[0.55, 1.9, 0.35]} position={[0, 1.9, -13.3]} />
        </RigidBody>

        {/* Collider actif de la porte énergétique tant que les 5 archives ne sont pas découvertes */}
        {!isComplete && (
          <RigidBody type="fixed" colliders={false} name="portal-door-collider">
            <CuboidCollider args={[PORTAL_HALF_W, PORTAL_HEIGHT / 2, 0.14]} position={[0, PORTAL_HEIGHT / 2, -HALF_SIZE]} />
          </RigidBody>
        )}

        {/* Sol légèrement réfléchissant de la galerie (20m x 20m) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
          <MeshReflectorMaterial
            blur={[320, 120]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={14}
            roughness={0.82}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0d111a"
            metalness={0.58}
            mirror={0.32}
          />
        </mesh>

        {/* Sol de l'alcôve du Sanctuaire de Synthèse (6m x 6m) */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.002, SANCTUARY_CENTER_Z]}
          material={sanctuaryFloorMaterial}
          receiveShadow
        >
          <planeGeometry args={[SANCTUARY_SIZE, SANCTUARY_SIZE]} />
        </mesh>

        {/* 5 conduits lumineux au sol reliant chaque socle au Portail Nord (1 seul InstancedMesh) */}
        <instancedMesh
          ref={conduitsRef}
          args={[null, null, conduitSegments.length]}
          material={conduitMaterial}
          name="floor-energy-conduits"
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* 5 socles sculptés + 10 anneaux lumineux en 3 InstancedMesh (-28 draw calls) */}
        <instancedMesh
          ref={plinthsRef}
          args={[SHARED_PLINTH_GEO, plinthMaterial, EXHIBITS.length]}
          castShadow
          receiveShadow
          name="instanced-plinths"
        />
        <instancedMesh
          ref={topRingsRef}
          args={[SHARED_TOP_RING_GEO, conduitMaterial, EXHIBITS.length]}
          name="instanced-plinth-top-rings"
        />
        <instancedMesh
          ref={bottomRingsRef}
          args={[SHARED_BOTTOM_RING_GEO, conduitMaterial, EXHIBITS.length]}
          name="instanced-plinth-bottom-rings"
        />

        {/* Plafonds périphériques + plafond Sanctuaire en InstancedMesh (1 draw call) */}
        <instancedMesh
          ref={ceilingSlabsRef}
          args={[null, null, ceilingSlabTransforms.length]}
          material={ceilingMaterial}
        >
          <planeGeometry args={[1, 1]} />
        </instancedMesh>

        {/* Verrière centrale vitrée donnant sur l'espace */}
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, ROOM_HEIGHT, 0]}
          material={skylightGlassMaterial}
          name="ceiling-skylight-glass"
        >
          <planeGeometry args={[SKYLIGHT_SIZE, SKYLIGHT_SIZE]} />
        </mesh>

        {/* Structure métallique et meneaux de la verrière (InstancedMesh, 1 draw call) */}
        <instancedMesh
          ref={skylightFrameRef}
          args={[null, null, skylightBeamTransforms.length]}
          material={pillarMaterial}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* Tous les murs de la galerie et du Sanctuaire en InstancedMesh (1 draw call) */}
        <instancedMesh
          ref={wallsRef}
          args={[null, null, wallTransforms.length]}
          material={wallMaterial}
          receiveShadow
        >
          <planeGeometry args={[1, 1]} />
        </instancedMesh>

        {/* Pilastres, encadrement du portail Nord et colonnes du Sanctuaire (1 draw call) */}
        <instancedMesh
          ref={pillarsRef}
          args={[null, null, pillarTransforms.length]}
          material={pillarMaterial}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>

        {/* Bandeaux lumineux encastrés au plafond (InstancedMesh, 1 draw call) */}
        <instancedMesh
          ref={stripsRef}
          args={[null, null, ceilingStripPositions.length]}
          material={stripMaterial}
        >
          <boxGeometry args={[0.14, 0.05, 14]} />
        </instancedMesh>

        {/* Linteau lumineux de statut du portail Nord (ambre verrouillé -> vert-menthe ouvert) */}
        <mesh position={[0, PORTAL_HEIGHT + 0.02, -HALF_SIZE + 0.37]}>
          <boxGeometry args={[PORTAL_WIDTH + 0.1, 0.06, 0.06]} />
          <meshStandardMaterial
            color={portalAccentColor}
            emissive={portalAccentColor}
            emissiveIntensity={1.85}
            toneMapped={false}
          />
        </mesh>

        {/* Porte énergétique translucide (s'ouvre fluidement dans useFrame dès isComplete === true) */}
        <group ref={portalGroupRef} name="portal-energy-door">
          {/* Vantail énergétique gauche (pivoté depuis le montant gauche) */}
          <group ref={leftDoorRef} position={[-PORTAL_HALF_W, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.04]}>
            <mesh position={[PORTAL_HALF_W / 2, 0, 0]}>
              <planeGeometry args={[PORTAL_HALF_W, PORTAL_HEIGHT]} />
              <hologramMaterial
                ref={leftDoorMatRef}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
                uColor={doorColor}
                uRimColor={doorRimColor}
                uBloomStrength={1.6}
                uScanlineDensity={18.0}
                uGlitchStrength={0.012}
                uOpacity={0.48}
              />
            </mesh>
          </group>

          {/* Vantail énergétique droit (pivoté depuis le montant droit) */}
          <group ref={rightDoorRef} position={[PORTAL_HALF_W, PORTAL_HEIGHT / 2, -HALF_SIZE + 0.04]}>
            <mesh position={[-PORTAL_HALF_W / 2, 0, 0]}>
              <planeGeometry args={[PORTAL_HALF_W, PORTAL_HEIGHT]} />
              <hologramMaterial
                ref={rightDoorMatRef}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
                uColor={doorColor}
                uRimColor={doorRimColor}
                uBloomStrength={1.6}
                uScanlineDensity={18.0}
                uGlitchStrength={0.012}
                uOpacity={0.48}
              />
            </mesh>
          </group>

          {/* Label discret de verrouillage devant la barrière énergétique */}
          {lockedLabelTexture && (
            <mesh position={[0, 1.85, -HALF_SIZE + 0.1]}>
              <planeGeometry args={[2.1, 0.52]} />
              <meshBasicMaterial
                ref={doorLabelMatRef}
                map={lockedLabelTexture}
                transparent
                opacity={0.92}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>

        {/* Monolithe lumineux central interactif dans le Sanctuaire de Synthèse */}
        <group
          position={[0, 0, -13.3]}
          name="synthesis-monolith"
          onClick={(event) => {
            if (!useArchiveStore.getState().isComplete) return
            event.stopPropagation()
            event.nativeEvent?.stopPropagation?.()
            openEpilogue()
          }}
          onPointerOver={(event) => {
            if (!useArchiveStore.getState().isComplete) return
            event.stopPropagation()
            document.body.style.cursor = 'pointer'
            setHoveredExhibit(monolithHoverData)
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
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.92, 3.7, 0.34]} />
          </mesh>
          <mesh position={[0, 1.9, 0.19]} userData={monolithUserData}>
            <planeGeometry args={[0.28, 3.25]} />
            <hologramMaterial
              ref={monolithCoreMatRef}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
              uColor={monolithColor}
              uRimColor={monolithRimColor}
              uBloomStrength={2.5}
              uScanlineDensity={22.0}
              uGlitchStrength={0.015}
              uOpacity={0.92}
            />
          </mesh>
          <pointLight position={[0, 2.2, 1.1]} intensity={8.5} distance={9} color="#7ce8b8" />
        </group>

        {/* Particules flottantes subtiles autour du socle central */}
        <Sparkles
          count={56}
          scale={[4.6, 3.4, 4.6]}
          position={[0, 2.05, 0]}
          size={2.1}
          speed={0.28}
          opacity={0.55}
          color="#5eeeff"
          noise={0.6}
        />

        {/* Éclairage architectural muséal */}
        <ambientLight intensity={0.24} color="#7e9bc4" />
        <hemisphereLight args={['#1d314d', '#06080f', 0.5]} />

        {/* Projecteur principal sur le socle central */}
        <spotLight
          position={[0, ROOM_HEIGHT - 0.25, 0.4]}
          angle={0.56}
          penumbra={0.72}
          intensity={44}
          distance={16}
          decay={1.8}
          color="#cfeaff"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />

        {/* Contre-jour doux d'ambiance */}
        <pointLight position={[-6.5, 4.4, -6.5]} intensity={6.5} distance={15} color="#3b78b8" />
        <pointLight position={[6.5, 4.4, 6.5]} intensity={5.5} distance={15} color="#7aa2d4" />
      </group>
    </>
  )
}
