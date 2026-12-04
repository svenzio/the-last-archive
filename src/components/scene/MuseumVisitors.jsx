import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'

// 10 visiteurs 3D vivants dans les galeries : EXACTEMENT 3 InstancedMesh (+3 draw calls max)
// 0 allocation mémoire dans useFrame, 0 setState dans useFrame, frustumCulled={false}
const VISITOR_COUNT = 10

// 5 visiteurs observateurs devant les socles + 5 promeneurs sur couloirs prédéfinis (sans jamais traverser socles ni joueur)
const VISITOR_SPECS = [
  // Statiques / observateurs devant les œuvres (x = ±2.85, allée dégagée entre les 2 rangées à x = ±5.2)
  {
    mode: 'admire',
    x: -2.85,
    z: 4.5,
    yaw: Math.PI * 0.5 - 0.14,
    heightScale: 1.02,
    phase: 0.4,
    skin: '#d9b498',
    coat2046: '#dce6f2',
    legs2046: '#323c4a',
    coat2006: '#394b61',
    legs2006: '#28384d',
  },
  {
    mode: 'admire',
    x: 2.9,
    z: 1.85,
    yaw: -Math.PI * 0.5 + 0.18,
    heightScale: 0.96,
    phase: 1.5,
    skin: '#c49678',
    coat2046: '#c4d9e8',
    legs2046: '#2d3744',
    coat2006: '#7c5c43',
    legs2006: '#252a34',
  },
  {
    mode: 'admire',
    x: -2.9,
    z: -1.65,
    yaw: Math.PI * 0.5 + 0.12,
    heightScale: 1.0,
    phase: 2.7,
    skin: '#e0be9f',
    coat2046: '#e8edf2',
    legs2046: '#3f4957',
    coat2006: '#4d5d4e',
    legs2006: '#2d3b4e',
  },
  {
    mode: 'admire',
    x: 2.85,
    z: -4.85,
    yaw: -Math.PI * 0.5 - 0.1,
    heightScale: 1.04,
    phase: 3.9,
    skin: '#9d7258',
    coat2046: '#b5cce0',
    legs2046: '#2c3440',
    coat2006: '#6b3b3d',
    legs2006: '#22262e',
  },
  {
    mode: 'admire',
    x: -1.9,
    z: -7.5,
    yaw: 0.28,
    heightScale: 0.94,
    phase: 5.1,
    skin: '#d6ae8e',
    coat2046: '#d4e4e2',
    legs2046: '#37414f',
    coat2006: '#9e8a72',
    legs2006: '#2f3e52',
  },
  // Promeneurs lents le long de boucles prédéfinies dans l'allée centrale (zéro traversée de socle)
  {
    mode: 'walk',
    speed: 0.72,
    startOffset: 0.1,
    waypoints: [
      [-1.55, 5.8],
      [-1.55, -7.2],
      [1.55, -7.2],
      [1.55, 5.8],
    ],
    heightScale: 1.01,
    phase: 0.9,
    skin: '#d4ac8c',
    coat2046: '#cddbea',
    legs2046: '#2b3442',
    coat2006: '#2d3748',
    legs2006: '#30435b',
  },
  {
    mode: 'walk',
    speed: 0.68,
    startOffset: 0.52,
    waypoints: [
      [1.65, -6.8],
      [1.65, 5.4],
      [-1.65, 5.4],
      [-1.65, -6.8],
    ],
    heightScale: 0.97,
    phase: 2.2,
    skin: '#b88868',
    coat2046: '#e4ecf4',
    legs2046: '#384352',
    coat2006: '#5c4b3c',
    legs2006: '#262b33',
  },
  {
    mode: 'walk',
    speed: 0.62,
    startOffset: 0.25,
    waypoints: [
      [0.85, 3.6],
      [0.85, -5.6],
      [-0.85, -5.6],
      [-0.85, 3.6],
    ],
    heightScale: 1.03,
    phase: 3.4,
    skin: '#e2c1a4',
    coat2046: '#bed4e6',
    legs2046: '#303946',
    coat2006: '#3d4f44',
    legs2006: '#293545',
  },
  {
    mode: 'walk',
    speed: 0.58,
    startOffset: 0.7,
    waypoints: [
      [-2.35, 6.4],
      [2.35, 6.4],
      [2.35, 0.2],
      [-2.35, 0.2],
    ],
    heightScale: 0.95,
    phase: 4.6,
    skin: '#c89b7e',
    coat2046: '#d7e2ec',
    legs2046: '#343e4c',
    coat2006: '#7c6f60',
    legs2006: '#2b394c',
  },
  {
    mode: 'walk',
    speed: 0.64,
    startOffset: 0.4,
    waypoints: [
      [-2.25, -2.8],
      [-2.25, -7.6],
      [2.25, -7.6],
      [2.25, -2.8],
    ],
    heightScale: 0.99,
    phase: 5.7,
    skin: '#8e644c',
    coat2046: '#cad9e4',
    legs2046: '#2a323e',
    coat2006: '#353a44',
    legs2006: '#364961',
  },
]

// Pré-calcul des segments de chaque boucle de marche (zéro calcul d'allocation dans useFrame)
const WALK_LOOPS = VISITOR_SPECS.map((spec) => {
  if (spec.mode !== 'walk') return null
  const pts = spec.waypoints
  const segLengths = []
  let totalLength = 0
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    segLengths.push(len)
    totalLength += len
  }
  return { pts, segLengths, totalLength }
})

// Objets réutilisés hors boucle useFrame (0 allocation mémoire par frame)
const _dummy = new THREE.Object3D()
const _tmpColor = new THREE.Color()

export function MuseumVisitors() {
  const groupRef = useRef(null)
  const bodiesRef = useRef(null)
  const headsRef = useRef(null)
  const legsRef = useRef(null)

  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)

  // État mutable de marche par visiteur (hors React, 0 setState)
  const runtimeRef = useRef(
    VISITOR_SPECS.map((spec, idx) => ({
      dist: WALK_LOOPS[idx] ? spec.startOffset * WALK_LOOPS[idx].totalLength : 0,
      yaw: spec.yaw ?? 0,
      walkCycle: spec.phase,
      walkBlend: spec.mode === 'walk' ? 1 : 0,
    })),
  )

  const assets = useMemo(() => {
    const bodyGeo = new THREE.CapsuleGeometry(0.175, 0.56, 6, 12)
    const headGeo = new THREE.SphereGeometry(0.118, 12, 10)
    const legGeo = new THREE.CapsuleGeometry(0.06, 0.52, 5, 10)
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.68,
      metalness: 0.08,
    })
    return { bodyGeo, headGeo, legGeo, mat }
  }, [])

  useEffect(() => {
    return () => {
      assets.bodyGeo.dispose()
      assets.headGeo.dispose()
      assets.legGeo.dispose()
      assets.mat.dispose()
    }
  }, [assets])

  // Adapte les tenues à l'époque : 2046 (épuré clair/titane/glacier) vs 2006 (jeans/vestes/pulls réalistes)
  useEffect(() => {
    const bodies = bodiesRef.current
    const heads = headsRef.current
    const legs = legsRef.current
    if (!bodies || !heads || !legs) return

    const isRetro2006 = eraMode === '2006'
    for (let i = 0; i < VISITOR_COUNT; i += 1) {
      const spec = VISITOR_SPECS[i]
      _tmpColor.set(isRetro2006 ? spec.coat2006 : spec.coat2046)
      bodies.setColorAt(i, _tmpColor)

      _tmpColor.set(spec.skin)
      heads.setColorAt(i, _tmpColor)

      _tmpColor.set(isRetro2006 ? spec.legs2006 : spec.legs2046)
      legs.setColorAt(i * 2, _tmpColor)
      legs.setColorAt(i * 2 + 1, _tmpColor)
    }

    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true
    if (legs.instanceColor) legs.instanceColor.needsUpdate = true
  }, [eraMode])

  useFrame((state, delta) => {
    const root = groupRef.current
    const bodies = bodiesRef.current
    const heads = headsRef.current
    const legs = legsRef.current
    if (!root || !bodies || !heads || !legs) return

    const store = useArchiveStore.getState()
    const visible = !store.bedroomIntroActive && store.collapsePhase === 'idle'
    root.visible = visible
    if (!visible) return

    const dt = Math.min(delta, 0.05)
    const elapsed = state.clock.elapsedTime
    const camX = state.camera.position.x
    const camZ = state.camera.position.z
    const runtime = runtimeRef.current

    for (let i = 0; i < VISITOR_COUNT; i += 1) {
      const spec = VISITOR_SPECS[i]
      const rt = runtime[i]
      const hs = spec.heightScale

      let x = spec.x ?? 0
      let z = spec.z ?? 0
      let yaw = rt.yaw
      let headYawOffset = 0
      let stride = 0
      let bobY = 0

      if (spec.mode === 'walk') {
        const loop = WALK_LOOPS[i]
        // Échantillonne la position courante pour vérifier la proximité avec le joueur
        let dCur = ((rt.dist % loop.totalLength) + loop.totalLength) % loop.totalLength
        let segIdx = 0
        while (segIdx < loop.segLengths.length - 1 && dCur > loop.segLengths[segIdx]) {
          dCur -= loop.segLengths[segIdx]
          segIdx += 1
        }
        const a = loop.pts[segIdx]
        const b = loop.pts[(segIdx + 1) % loop.pts.length]
        const segLen = loop.segLengths[segIdx] || 1
        const frac = dCur / segLen
        x = a[0] + (b[0] - a[0]) * frac
        z = a[1] + (b[1] - a[1]) * frac

        const distToPlayer = Math.hypot(x - camX, z - camZ)
        const targetBlend = distToPlayer < 1.65 ? 0 : 1
        rt.walkBlend = THREE.MathUtils.damp(rt.walkBlend, targetBlend, 6, dt)

        rt.dist = (rt.dist + spec.speed * dt * rt.walkBlend) % loop.totalLength
        rt.walkCycle += dt * (4.2 * spec.speed) * rt.walkBlend

        // Recalcule après avancée
        let dNext = ((rt.dist % loop.totalLength) + loop.totalLength) % loop.totalLength
        let nextIdx = 0
        while (nextIdx < loop.segLengths.length - 1 && dNext > loop.segLengths[nextIdx]) {
          dNext -= loop.segLengths[nextIdx]
          nextIdx += 1
        }
        const pa = loop.pts[nextIdx]
        const pb = loop.pts[(nextIdx + 1) % loop.pts.length]
        const nextLen = loop.segLengths[nextIdx] || 1
        const nextFrac = dNext / nextLen
        x = pa[0] + (pb[0] - pa[0]) * nextFrac
        z = pa[1] + (pb[1] - pa[1]) * nextFrac

        const targetYaw = Math.atan2(pb[0] - pa[0], pb[1] - pa[1])
        let deltaYaw = targetYaw - rt.yaw
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2
        rt.yaw += deltaYaw * Math.min(1, dt * 6)
        yaw = rt.yaw

        stride = Math.sin(rt.walkCycle) * 0.34 * rt.walkBlend
        bobY = Math.abs(Math.sin(rt.walkCycle)) * 0.024 * rt.walkBlend
        headYawOffset = Math.sin(elapsed * 0.55 + spec.phase) * 0.14
      } else {
        // Visiteur observant une œuvre : respiration calme + léger balayage du regard
        yaw = spec.yaw + Math.sin(elapsed * 0.35 + spec.phase) * 0.06
        headYawOffset = Math.sin(elapsed * 0.72 + spec.phase) * 0.24
        bobY = Math.sin(elapsed * 1.55 + spec.phase) * 0.008
      }

      const cosY = Math.cos(yaw)
      const sinY = Math.sin(yaw)

      // 1. Torse / Manteau (jonction naturelle avec les jambes, épaules légèrement profilées)
      _dummy.position.set(x, (1.02 + bobY) * hs, z)
      _dummy.rotation.set(stride * 0.08, yaw, Math.sin(rt.walkCycle) * 0.025 * rt.walkBlend)
      _dummy.scale.set(1.12 * hs, 1.02 * hs, 0.78 * hs)
      _dummy.updateMatrix()
      bodies.setMatrixAt(i, _dummy.matrix)

      // 2. Tête (proportions naturelles légèrement ovales)
      _dummy.position.set(x, (1.57 + bobY * 1.1) * hs, z)
      _dummy.rotation.set(Math.sin(elapsed * 0.6 + spec.phase) * 0.04, yaw + headYawOffset, 0)
      _dummy.scale.set(0.92 * hs, 1.04 * hs, 0.96 * hs)
      _dummy.updateMatrix()
      heads.setMatrixAt(i, _dummy.matrix)

      // 3. Jambe gauche & jambe droite solidaires du bassin avec balancement alterné
      const hipOffset = 0.092 * hs
      const legY = 0.41 * hs
      const lx = x - cosY * hipOffset
      const lz = z + sinY * hipOffset
      _dummy.position.set(lx, legY, lz)
      _dummy.rotation.set(stride, yaw, 0)
      _dummy.scale.set(hs, 1.12 * hs, hs)
      _dummy.updateMatrix()
      legs.setMatrixAt(i * 2, _dummy.matrix)

      const rx = x + cosY * hipOffset
      const rz = z - sinY * hipOffset
      _dummy.position.set(rx, legY, rz)
      _dummy.rotation.set(-stride, yaw, 0)
      _dummy.scale.set(hs, 1.12 * hs, hs)
      _dummy.updateMatrix()
      legs.setMatrixAt(i * 2 + 1, _dummy.matrix)
    }

    bodies.instanceMatrix.needsUpdate = true
    heads.instanceMatrix.needsUpdate = true
    legs.instanceMatrix.needsUpdate = true
  })

  if (bedroomIntroActive && collapsePhase === 'idle') {
    return null
  }

  return (
    <group ref={groupRef} name="museum-visitors-3d">
      <instancedMesh
        ref={bodiesRef}
        args={[assets.bodyGeo, assets.mat, VISITOR_COUNT]}
        frustumCulled={false}
        name="visitors-bodies"
      />
      <instancedMesh
        ref={headsRef}
        args={[assets.headGeo, assets.mat, VISITOR_COUNT]}
        frustumCulled={false}
        name="visitors-heads"
      />
      <instancedMesh
        ref={legsRef}
        args={[assets.legGeo, assets.mat, VISITOR_COUNT * 2]}
        frustumCulled={false}
        name="visitors-legs"
      />
    </group>
  )
}
