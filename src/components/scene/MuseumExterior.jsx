import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXTERIOR_CULL_Z, EXTERIOR_Z_SHIFT } from '../../constants/museumLayout'
import {
  create2006BenchGeometry,
  create2006CarGeometry,
  create2006CobbleTexture,
  create2006FlemishHouseGeometry,
  create2006GroundGeometry,
  create2006LampGeometry,
  create2006LilleFacadeTexture,
  create2006MonumentsGeometry,
  create2006TreeGeometry,
  create2046GroundGeometry,
  create2046MonumentsGeometry,
  create2046PlazaTexture,
  create2046SculptedTowerGeometry,
  create2046TowerTexture,
  createAerocarGeometry,
  createMonorailCarGeometry,
  createSkyGradientTexture,
} from './exteriorAssets'

// ============================================================================
// PLACEMENTS PRÉ-CALCULÉS (0 ALLOCATION DANS useFrame)
// ============================================================================

// 52 gratte-ciels bio-architecturaux sculptés en amphithéâtre autour de la percée solaire 2046
const SKYLINE_2046_SPECS = (() => {
  const palette = ['#f0f5fb', '#dde9f5', '#e4f1ee', '#f5f0e4', '#d1e3f2']
  const clusters = [
    // Aile Sud-Ouest — 1er, 2e & 3e plans denses (z = 46..122)
    [-64, 46, 8.2, 34, 8.2], [-52, 48, 7.2, 29, 7.2], [-42, 54, 7.0, 38, 7.0],
    [-58, 60, 8.8, 48, 8.6], [-46, 68, 8.2, 60, 8.0], [-36, 74, 7.8, 44, 7.6],
    [-28, 82, 7.4, 52, 7.4], [-40, 88, 9.2, 70, 8.8], [-56, 82, 9.5, 58, 9.0],
    [-70, 68, 9.0, 44, 8.8], [-22, 96, 7.5, 42, 7.5], [-34, 102, 8.8, 64, 8.6],
    [-48, 106, 9.6, 76, 9.2], [-66, 96, 10.0, 54, 9.6], [-80, 54, 9.2, 38, 9.0],
    [-16, 114, 7.4, 34, 7.4], [-28, 120, 8.6, 52, 8.4],
    // Aile Sud-Est — 1er, 2e & 3e plans denses (z = 46..122)
    [64, 46, 8.2, 36, 8.2], [52, 48, 7.2, 31, 7.2], [42, 54, 7.0, 40, 7.0],
    [58, 60, 8.8, 50, 8.6], [46, 68, 8.2, 62, 8.0], [36, 74, 7.8, 46, 7.6],
    [28, 82, 7.4, 54, 7.4], [40, 88, 9.2, 72, 8.8], [56, 82, 9.5, 60, 9.0],
    [70, 68, 9.0, 46, 8.8], [22, 96, 7.5, 44, 7.5], [34, 102, 8.8, 66, 8.6],
    [48, 106, 9.6, 78, 9.2], [66, 96, 10.0, 56, 9.6], [80, 54, 9.2, 40, 9.0],
    [16, 114, 7.4, 36, 7.4], [28, 120, 8.6, 54, 8.4],
    // Horizon central lointain (dégage le ciel bleu et l'anneau orbital au sommet de la grande arche solaire !)
    [-15, 118, 7.2, 32, 7.2], [15, 118, 7.2, 30, 7.2],
    [-8, 130, 7.4, 24, 7.4], [8, 130, 7.4, 24, 7.4], [0, 134, 7.2, 18, 7.2],
    // Flancs profonds Ouest & Est encadrant l'esplanade
    [-74, 28, 8.4, 36, 8.4], [-62, 20, 7.6, 28, 7.6], [-56, 34, 7.4, 32, 7.4],
    [-82, 38, 9.0, 42, 9.0], [-48, 14, 7.0, 24, 7.0],
    [74, 28, 8.4, 38, 8.4], [62, 20, 7.6, 30, 7.6], [56, 34, 7.4, 34, 7.4],
    [82, 38, 9.0, 44, 9.0], [48, 14, 7.0, 26, 7.0],
    // Tours lointaines de profondeur extrême
    [-76, 84, 10.0, 50, 9.5], [76, 84, 10.0, 52, 9.5], [-20, 132, 8.4, 46, 8.4], [20, 132, 8.4, 48, 8.4],
  ]
  return clusters.map(([x, z, sx, sy, sz], i) => ({
    x,
    z,
    sx,
    sy,
    sz,
    rotY: (i % 4) * (Math.PI * 0.5),
    color: palette[i % palette.length],
  }))
})()

const AEROCAR_COUNT = 24
const AEROCAR_SEEDS = Array.from({ length: AEROCAR_COUNT }, (_, i) => {
  const lane = i % 3
  const dir = lane % 2 === 0 ? 1 : -1
  return {
    dir,
    speed: 11 + (i % 6) * 2.8,
    z: lane === 0 ? 48 + (i % 4) * 3.8 : lane === 1 ? 62 + (i % 4) * 4.5 : 76 + (i % 4) * 5.2,
    y: lane === 0 ? 13.5 + (i % 4) * 2.2 : lane === 1 ? 19.5 + (i % 4) * 2.8 : 26.5 + (i % 4) * 3.2,
    offset: (i / AEROCAR_COUNT) * 164,
    scale: 1.0 + (i % 3) * 0.24,
  }
})

const MONORAIL_CARS = 6
const MONORAIL_CAR_SPACING = 6.55

// 34 maisons flamandes / lilloises à pignons à gradins ceinturant la Grand-Place 2006 (2 plans de profondeur)
const LILLE_2006_SPECS = (() => {
  const list = []
  const brickPalette = ['#c98769', '#dac5a8', '#b86d52', '#d1b38f', '#c2795e', '#e0d2ba']
  // Front Sud face à la place (z = 52.5)
  for (let i = 0; i < 11; i += 1) {
    const x = -35 + i * 7.0
    const h = 9.4 + ((i * 5) % 4.4)
    list.push({ x, z: 52.5, sx: 6.75, sy: h, sz: 7.4, rotY: Math.PI, color: brickPalette[i % brickPalette.length] })
  }
  // 2e rang de toitures lilloises derrière le front Sud (z = 61)
  for (let i = 0; i < 7; i += 1) {
    const x = -32 + i * 10.5
    if (Math.abs(x - 15) < 6) continue // Laisse place au Beffroi !
    const h = 11.2 + ((i * 3) % 4.0)
    list.push({ x, z: 61.5, sx: 8.6, sy: h, sz: 7.5, rotY: Math.PI, color: brickPalette[(i + 3) % brickPalette.length] })
  }
  // Front Ouest (x = -32)
  for (let i = 0; i < 6; i += 1) {
    const z = 14 + i * 6.8
    const h = 9.5 + ((i * 3 + 2) % 4)
    list.push({ x: -32.0, z, sx: 6.45, sy: h, sz: 7.4, rotY: Math.PI * 0.5, color: brickPalette[(i + 2) % brickPalette.length] })
  }
  // Front Est (x = +32)
  for (let i = 0; i < 6; i += 1) {
    const z = 14 + i * 6.8
    const h = 9.8 + ((i * 4 + 1) % 4)
    list.push({ x: 32.0, z, sx: 6.45, sy: h, sz: 7.4, rotY: -Math.PI * 0.5, color: brickPalette[(i + 4) % brickPalette.length] })
  }
  // Retours d'angle en perspective
  list.push(
    { x: -40, z: 46, sx: 7.2, sy: 10.6, sz: 7.2, rotY: Math.PI * 0.75, color: '#c47d62' },
    { x: 40, z: 46, sx: 7.2, sy: 10.8, sz: 7.2, rotY: -Math.PI * 0.75, color: '#d5bea0' },
    { x: -41, z: 26, sx: 7.4, sy: 11.4, sz: 7.4, rotY: Math.PI * 0.5, color: '#bf765a' },
    { x: 41, z: 26, sx: 7.4, sy: 11.2, sz: 7.4, rotY: -Math.PI * 0.5, color: '#cfb28e' },
  )
  return list
})()

// 8 voitures européennes 2006 réalistes garées le long de la rue pavée au Sud (z = 44.8)
const CARS_2006_SPECS = [
  { x: -23.5, z: 44.8, rotY: Math.PI * 0.5, color: '#b4bcc4' },
  { x: -16.8, z: 44.8, rotY: Math.PI * 0.5, color: '#273d5e' },
  { x: -9.8, z: 44.8, rotY: Math.PI * 0.5, color: '#7d2930' },
  { x: -2.4, z: 44.8, rotY: -Math.PI * 0.5, color: '#39414a' },
  { x: 4.8, z: 44.8, rotY: -Math.PI * 0.5, color: '#c4b89e' },
  { x: 11.6, z: 44.8, rotY: Math.PI * 0.5, color: '#2b4f41' },
  { x: 18.2, z: 44.8, rotY: -Math.PI * 0.5, color: '#475c78' },
  { x: 24.4, z: 44.8, rotY: Math.PI * 0.5, color: '#9ea8b2' },
]

const LAMPS_2006_POS = [
  [-5.2, 16], [5.2, 16],
  [-5.2, 24], [5.2, 24],
  [-5.2, 32], [5.2, 32],
  [-5.2, 39.5], [5.2, 39.5],
  [-17.5, 18], [17.5, 18],
  [-17.5, 30], [17.5, 30],
  [-17.5, 39.5], [17.5, 39.5],
]

const BENCHES_2006_SPECS = [
  { x: -7.8, z: 20, rotY: Math.PI * 0.5 },
  { x: -7.8, z: 28, rotY: Math.PI * 0.5 },
  { x: -7.8, z: 36, rotY: Math.PI * 0.5 },
  { x: 7.8, z: 20, rotY: -Math.PI * 0.5 },
  { x: 7.8, z: 28, rotY: -Math.PI * 0.5 },
  { x: 7.8, z: 36, rotY: -Math.PI * 0.5 },
  { x: -13, z: 39.6, rotY: Math.PI },
  { x: 13, z: 39.6, rotY: Math.PI },
]

const TREES_2006_POS = [
  [-21.2, 16], [-21.2, 24], [-21.2, 32], [-21.2, 39],
  [21.2, 16], [21.2, 24], [21.2, 32], [21.2, 39],
  [-11.2, 16.2], [11.2, 16.2],
  [-11.2, 39.2], [11.2, 39.2],
  [-22.8, 28], [22.8, 28],
]

const _extDummy = new THREE.Object3D()
const _extColor = new THREE.Color()
const _extCamDir = new THREE.Vector3()

export function MuseumExterior() {
  const exteriorRootRef = useRef(null)
  const sky2046Ref = useRef(null)
  const aerocarsRef = useRef(null)
  const monorailRef = useRef(null)

  const lilleRef = useRef(null)
  const cars2006Ref = useRef(null)
  const lampsRef = useRef(null)
  const lampGlobesRef = useRef(null)
  const benchesRef = useRef(null)
  const trees2006Ref = useRef(null)

  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const isRetro2006 = eraMode === '2006'
  const showExterior = !bedroomIntroActive && collapsePhase === 'idle'

  const assets = useMemo(() => {
    const skyDomeGeo = new THREE.SphereGeometry(142, 26, 16)

    // 2046 Solar Megalopolis
    const ground2046Geo = create2046GroundGeometry()
    const monuments2046Geo = create2046MonumentsGeometry()
    const tower2046Geo = create2046SculptedTowerGeometry()
    const aerocarGeo = createAerocarGeometry()
    const monorailCarGeo = createMonorailCarGeometry()

    const plaza2046Tex = create2046PlazaTexture()
    const tower2046Tex = create2046TowerTexture()
    const sky2046Tex = createSkyGradientTexture(false)

    const ground2046Mat = new THREE.MeshStandardMaterial({
      map: plaza2046Tex,
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.14,
    })
    const monuments2046Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.2,
    })
    const tower2046Mat = new THREE.MeshStandardMaterial({
      map: tower2046Tex,
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.32,
    })
    const aerocarMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.26,
      metalness: 0.52,
      emissive: '#38bdf8',
      emissiveIntensity: 0.14,
    })
    const monorailMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.45,
      emissive: '#38bdf8',
      emissiveIntensity: 0.1,
    })
    const sky2046Mat = new THREE.MeshBasicMaterial({
      map: sky2046Tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    })

    // 2006 Lille Grand-Place at Twilight (ZERO sci-fi)
    const ground2006Geo = create2006GroundGeometry()
    const monuments2006Geo = create2006MonumentsGeometry()
    const building2006Geo = create2006FlemishHouseGeometry()
    const car2006Geo = create2006CarGeometry()
    const lamp2006Geo = create2006LampGeometry()
    const lampGlobeGeo = new THREE.SphereGeometry(0.24, 10, 8)
    const bench2006Geo = create2006BenchGeometry()
    const tree2006Geo = create2006TreeGeometry()

    const cobbleTex = create2006CobbleTexture()
    const lilleTex = create2006LilleFacadeTexture()
    const sky2006Tex = createSkyGradientTexture(true)

    const ground2006Mat = new THREE.MeshStandardMaterial({
      map: cobbleTex,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
    })
    const monuments2006Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.12,
    })
    const lilleMat = new THREE.MeshStandardMaterial({
      map: lilleTex,
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.04,
    })
    const car2006Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.48,
    })
    const lampMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.44,
    })
    const lampGlobeMat = new THREE.MeshBasicMaterial({
      color: '#ffdb8a',
      toneMapped: false,
    })
    const benchMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.18,
    })
    const tree2006Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
    })
    const sky2006Mat = new THREE.MeshBasicMaterial({
      map: sky2006Tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    })

    return {
      skyDomeGeo,
      ground2046Geo,
      monuments2046Geo,
      tower2046Geo,
      aerocarGeo,
      monorailCarGeo,
      plaza2046Tex,
      tower2046Tex,
      sky2046Tex,
      ground2046Mat,
      monuments2046Mat,
      tower2046Mat,
      aerocarMat,
      monorailMat,
      sky2046Mat,
      ground2006Geo,
      monuments2006Geo,
      building2006Geo,
      car2006Geo,
      lamp2006Geo,
      lampGlobeGeo,
      bench2006Geo,
      tree2006Geo,
      cobbleTex,
      lilleTex,
      sky2006Tex,
      ground2006Mat,
      monuments2006Mat,
      lilleMat,
      car2006Mat,
      lampMat,
      lampGlobeMat,
      benchMat,
      tree2006Mat,
      sky2006Mat,
    }
  }, [])

  // Libération GPU complète au démontage
  useEffect(() => {
    return () => {
      assets.skyDomeGeo.dispose()
      assets.ground2046Geo.dispose()
      assets.monuments2046Geo.dispose()
      assets.tower2046Geo.dispose()
      assets.aerocarGeo.dispose()
      assets.monorailCarGeo.dispose()
      assets.plaza2046Tex?.dispose()
      assets.tower2046Tex?.dispose()
      assets.sky2046Tex?.dispose()
      assets.ground2046Mat.dispose()
      assets.monuments2046Mat.dispose()
      assets.tower2046Mat.dispose()
      assets.aerocarMat.dispose()
      assets.monorailMat.dispose()
      assets.sky2046Mat.dispose()

      assets.ground2006Geo.dispose()
      assets.monuments2006Geo.dispose()
      assets.building2006Geo.dispose()
      assets.car2006Geo.dispose()
      assets.lamp2006Geo.dispose()
      assets.lampGlobeGeo.dispose()
      assets.bench2006Geo.dispose()
      assets.tree2006Geo.dispose()
      assets.cobbleTex?.dispose()
      assets.lilleTex?.dispose()
      assets.sky2006Tex?.dispose()
      assets.ground2006Mat.dispose()
      assets.monuments2006Mat.dispose()
      assets.lilleMat.dispose()
      assets.car2006Mat.dispose()
      assets.lampMat.dispose()
      assets.lampGlobeMat.dispose()
      assets.benchMat.dispose()
      assets.tree2006Mat.dispose()
      assets.sky2006Mat.dispose()
    }
  }, [assets])

  // Remplit les matrices d'instances statiques à chaque bascule d'époque
  useEffect(() => {
    if (!showExterior) return
    if (!isRetro2006) {
      const skyMesh = sky2046Ref.current
      if (skyMesh) {
        SKYLINE_2046_SPECS.forEach((s, i) => {
          _extDummy.position.set(s.x, -0.2, s.z)
          _extDummy.rotation.set(0, s.rotY, 0)
          _extDummy.scale.set(s.sx, s.sy, s.sz)
          _extDummy.updateMatrix()
          skyMesh.setMatrixAt(i, _extDummy.matrix)
          _extColor.set(s.color)
          skyMesh.setColorAt(i, _extColor)
        })
        skyMesh.instanceMatrix.needsUpdate = true
        if (skyMesh.instanceColor) skyMesh.instanceColor.needsUpdate = true
      }
    } else {
      const lille = lilleRef.current
      if (lille) {
        LILLE_2006_SPECS.forEach((b, i) => {
          _extDummy.position.set(b.x, 0, b.z)
          _extDummy.rotation.set(0, b.rotY, 0)
          _extDummy.scale.set(b.sx, b.sy, b.sz)
          _extDummy.updateMatrix()
          lille.setMatrixAt(i, _extDummy.matrix)
          _extColor.set(b.color)
          lille.setColorAt(i, _extColor)
        })
        lille.instanceMatrix.needsUpdate = true
        if (lille.instanceColor) lille.instanceColor.needsUpdate = true
      }

      const cars2006 = cars2006Ref.current
      if (cars2006) {
        CARS_2006_SPECS.forEach((c, i) => {
          _extDummy.position.set(c.x, 0, c.z)
          _extDummy.rotation.set(0, c.rotY, 0)
          _extDummy.scale.set(1, 1, 1)
          _extDummy.updateMatrix()
          cars2006.setMatrixAt(i, _extDummy.matrix)
          _extColor.set(c.color)
          cars2006.setColorAt(i, _extColor)
        })
        cars2006.instanceMatrix.needsUpdate = true
        if (cars2006.instanceColor) cars2006.instanceColor.needsUpdate = true
      }

      const lamps = lampsRef.current
      if (lamps) {
        LAMPS_2006_POS.forEach(([x, z], i) => {
          _extDummy.position.set(x, 0, z)
          _extDummy.rotation.set(0, 0, 0)
          _extDummy.scale.set(1, 1, 1)
          _extDummy.updateMatrix()
          lamps.setMatrixAt(i, _extDummy.matrix)
        })
        lamps.instanceMatrix.needsUpdate = true
      }

      const globes = lampGlobesRef.current
      if (globes) {
        LAMPS_2006_POS.forEach(([x, z], i) => {
          _extDummy.position.set(x, 4.5, z)
          _extDummy.rotation.set(0, 0, 0)
          _extDummy.scale.set(1, 1, 1)
          _extDummy.updateMatrix()
          globes.setMatrixAt(i, _extDummy.matrix)
        })
        globes.instanceMatrix.needsUpdate = true
      }

      const benches = benchesRef.current
      if (benches) {
        BENCHES_2006_SPECS.forEach((b, i) => {
          _extDummy.position.set(b.x, 0, b.z)
          _extDummy.rotation.set(0, b.rotY, 0)
          _extDummy.scale.set(1, 1, 1)
          _extDummy.updateMatrix()
          benches.setMatrixAt(i, _extDummy.matrix)
        })
        benches.instanceMatrix.needsUpdate = true
      }

      const trees = trees2006Ref.current
      if (trees) {
        TREES_2006_POS.forEach(([x, z], i) => {
          const sc = 0.92 + (i % 3) * 0.16
          _extDummy.position.set(x, 0, z)
          _extDummy.rotation.set(0, i * 1.15, 0)
          _extDummy.scale.setScalar(sc)
          _extDummy.updateMatrix()
          trees.setMatrixAt(i, _extDummy.matrix)
        })
        trees.instanceMatrix.needsUpdate = true
      }
    }
  }, [isRetro2006, showExterior])

  // Culling directionnel mutuellement exclusif avec AdjacentMuseumWing + animation 60 FPS (0 allocation, 0 setState)
  useFrame((state) => {
    const extRoot = exteriorRootRef.current
    if (!extRoot || !showExterior) return

    state.camera.getWorldDirection(_extCamDir)
    const camZ = state.camera.position.z
    // Visible dès que le joueur est à l'extérieur (z >= EXTERIOR_CULL_Z) ou se tourne vers la sortie Sud (_extCamDir.z > 0.08)
    const isExtVisible = camZ >= EXTERIOR_CULL_Z || _extCamDir.z > 0.08
    extRoot.visible = isExtVisible
    if (!isExtVisible) return

    if (useArchiveStore.getState().eraMode === '2006') return
    const elapsed = state.clock.elapsedTime

    const cars = aerocarsRef.current
    if (cars) {
      for (let i = 0; i < AEROCAR_COUNT; i += 1) {
        const s = AEROCAR_SEEDS[i]
        const span = 164
        const raw = (s.offset + elapsed * s.speed) % span
        const x = s.dir > 0 ? -82 + raw : 82 - raw
        const y = s.y + Math.sin(elapsed * 1.2 + i) * 0.42
        _extDummy.position.set(x, y, s.z)
        _extDummy.rotation.set(0, s.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, Math.sin(elapsed + i) * 0.04)
        _extDummy.scale.setScalar(s.scale)
        _extDummy.updateMatrix()
        cars.setMatrixAt(i, _extDummy.matrix)
      }
      cars.instanceMatrix.needsUpdate = true
    }

    const rail = monorailRef.current
    if (rail) {
      // 2 rames articulées de 3 voitures circulant en quinconce sur le viaduc (z = 54) pour une animation quasi-continue au centre !
      const span = 128
      const trainAHead = -64 + ((elapsed * 13.5 + 48) % span)
      const trainBHead = -64 + ((elapsed * 13.5 + 112) % span)
      for (let c = 0; c < MONORAIL_CARS; c += 1) {
        const isTrainB = c >= 3
        const localIdx = isTrainB ? c - 3 : c
        const cx = (isTrainB ? trainBHead : trainAHead) - localIdx * MONORAIL_CAR_SPACING
        _extDummy.position.set(cx, 11.16, 54.0)
        _extDummy.rotation.set(0, 0, 0)
        _extDummy.scale.set(1, 1, 1)
        _extDummy.updateMatrix()
        rail.setMatrixAt(c, _extDummy.matrix)
      }
      rail.instanceMatrix.needsUpdate = true
    }
  })

  if (!showExterior) return null

  return (
    <group
      ref={exteriorRootRef}
      position={[0, 0, EXTERIOR_Z_SHIFT]}
      visible={false}
      name="museum-exterior-world"
      userData={{ exteriorEra: isRetro2006 ? '2006' : '2046' }}
    >
      {/* Collisions physiques de la grande esplanade extérieure + fontaine/monument central */}
      <RigidBody type="fixed" colliders={false} name="exterior-esplanade-colliders">
        <CuboidCollider args={[26.5, 0.25, 17.5]} position={[0, -0.25, 27.2]} />
        <CuboidCollider args={[3.7, 2.2, 3.7]} position={[0, 2.2, 27.5]} />
        <CuboidCollider args={[26.5, 2.5, 0.4]} position={[0, 2.5, 42.1]} />
        <CuboidCollider args={[0.4, 2.5, 16.5]} position={[-25.6, 2.5, 26.2]} />
        <CuboidCollider args={[0.4, 2.5, 16.5]} position={[25.6, 2.5, 26.2]} />
        <CuboidCollider args={[8.0, 2.5, 0.4]} position={[-18.0, 2.5, 10.3]} />
        <CuboidCollider args={[8.0, 2.5, 0.4]} position={[18.0, 2.5, 10.3]} />
      </RigidBody>

      {!isRetro2006 ? (
        /* ==================== EXTÉRIEUR 2046 : MÉGALOPOLE SOLAIRE MASTERCLASS (6 meshes) ==================== */
        <>
          <mesh
            geometry={assets.skyDomeGeo}
            material={assets.sky2046Mat}
            position={[0, 0, 22]}
            frustumCulled={false}
            name="ext-2046-sky"
          />
          <mesh
            geometry={assets.ground2046Geo}
            material={assets.ground2046Mat}
            frustumCulled={false}
            receiveShadow
            name="ext-2046-esplanade"
          />
          <mesh
            geometry={assets.monuments2046Geo}
            material={assets.monuments2046Mat}
            frustumCulled={false}
            receiveShadow
            name="ext-2046-monuments"
          />
          <instancedMesh
            ref={sky2046Ref}
            args={[assets.tower2046Geo, assets.tower2046Mat, SKYLINE_2046_SPECS.length]}
            frustumCulled={false}
            name="ext-2046-skyline"
          />
          <instancedMesh
            ref={aerocarsRef}
            args={[assets.aerocarGeo, assets.aerocarMat, AEROCAR_COUNT]}
            frustumCulled={false}
            name="ext-2046-aerocars"
          />
          <instancedMesh
            ref={monorailRef}
            args={[assets.monorailCarGeo, assets.monorailMat, MONORAIL_CARS]}
            frustumCulled={false}
            name="ext-2046-monorail"
          />
        </>
      ) : (
        /* ==================== EXTÉRIEUR 2006 : GRAND-PLACE LILLE AU CRÉPUSCULE (ZÉRO SCI-FI, 9 meshes) ==================== */
        <>
          <mesh
            geometry={assets.skyDomeGeo}
            material={assets.sky2006Mat}
            position={[0, 0, 22]}
            frustumCulled={false}
            name="ext-2006-dusk-sky"
          />
          <mesh
            geometry={assets.ground2006Geo}
            material={assets.ground2006Mat}
            frustumCulled={false}
            receiveShadow
            name="ext-2006-cobble-plaza"
          />
          <mesh
            geometry={assets.monuments2006Geo}
            material={assets.monuments2006Mat}
            frustumCulled={false}
            receiveShadow
            name="ext-2006-monuments"
          />
          <instancedMesh
            ref={lilleRef}
            args={[assets.building2006Geo, assets.lilleMat, LILLE_2006_SPECS.length]}
            frustumCulled={false}
            name="ext-2006-lille-facades"
          />
          <instancedMesh
            ref={cars2006Ref}
            args={[assets.car2006Geo, assets.car2006Mat, CARS_2006_SPECS.length]}
            frustumCulled={false}
            name="ext-2006-cars"
          />
          <instancedMesh
            ref={lampsRef}
            args={[assets.lamp2006Geo, assets.lampMat, LAMPS_2006_POS.length]}
            frustumCulled={false}
            name="ext-2006-street-lamps"
          />
          <instancedMesh
            ref={lampGlobesRef}
            args={[assets.lampGlobeGeo, assets.lampGlobeMat, LAMPS_2006_POS.length]}
            frustumCulled={false}
            name="ext-2006-lamp-globes"
          />
          <instancedMesh
            ref={benchesRef}
            args={[assets.bench2006Geo, assets.benchMat, BENCHES_2006_SPECS.length]}
            frustumCulled={false}
            name="ext-2006-benches"
          />
          <instancedMesh
            ref={trees2006Ref}
            args={[assets.tree2006Geo, assets.tree2006Mat, TREES_2006_POS.length]}
            frustumCulled={false}
            name="ext-2006-avenue-trees"
          />
        </>
      )}
    </group>
  )
}
