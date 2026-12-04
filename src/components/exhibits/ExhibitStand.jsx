import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import '../../shaders/HologramMaterial'

const DISCOVERED_RING_COLOR = '#34d399'

// Géométries holographiques partagées (1 seul mesh par stand = 8 draw calls pour 8 œuvres 2046 !)
const SHARED_GEOS = {
  torusKnot: new THREE.TorusKnotGeometry(0.38, 0.105, 80, 16),
  icosahedron: new THREE.IcosahedronGeometry(0.5, 1),
  orbitalRings: new THREE.TorusGeometry(0.56, 0.055, 14, 48),
  wireframeSphere: new THREE.IcosahedronGeometry(0.52, 2),
  octahedron: new THREE.OctahedronGeometry(0.56, 0),
}

const noopRaycast = () => null

export function ExhibitStand({ exhibit, eraOverride = null, zOffset = 0, interactive = true }) {
  const artifactGroupRef = useRef(null)
  const primaryMatRef = useRef(null)

  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)
  const isDiscovered = useArchiveStore((state) => state.discoveredIds.includes(exhibit.id))
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const eraMode = useArchiveStore((state) => state.eraMode)

  const effectiveEra = eraOverride ?? eraMode
  const isFutureVisible = !bedroomIntroActive && effectiveEra !== '2006'

  const userData = useMemo(() => ({ exhibitData: exhibit }), [exhibit])
  const colorObj = useMemo(
    () => new THREE.Color(isDiscovered ? DISCOVERED_RING_COLOR : exhibit.accentColor),
    [exhibit.accentColor, isDiscovered],
  )
  const rimColorObj = useMemo(
    () => new THREE.Color(isDiscovered ? '#b4ffe0' : exhibit.rimColor || exhibit.accentColor),
    [exhibit.rimColor, exhibit.accentColor, isDiscovered],
  )

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  useFrame((state, delta) => {
    const storeState = useArchiveStore.getState()
    const activeEra = eraOverride ?? storeState.eraMode
    if (storeState.bedroomIntroActive || activeEra === '2006') return
    const elapsed = state.clock.elapsedTime
    const discoveredCount = storeState.discoveredIds.length
    const stability = Math.min(1, 0.2 + discoveredCount * 0.1)
    const instability = 1 - stability

    if (primaryMatRef.current) {
      primaryMatRef.current.uTime = elapsed
      primaryMatRef.current.uGlitchStrength = 0.008 + instability * 0.045
    }

    if (artifactGroupRef.current) {
      artifactGroupRef.current.rotation.y += delta * 0.52
      artifactGroupRef.current.rotation.x = Math.sin(elapsed * 0.72 + exhibit.position[2]) * 0.14
      const breathe = 1 + Math.sin(elapsed * 1.85 + exhibit.position[0]) * 0.035
      artifactGroupRef.current.scale.setScalar(breathe)
    }
  })

  if (effectiveEra === '2006') return null

  const geo = SHARED_GEOS[exhibit.shape] || SHARED_GEOS.octahedron
  const isWireframe = exhibit.shape === 'wireframeSphere'

  const handleClick = (event) => {
    event.stopPropagation()
    event.nativeEvent?.stopPropagation?.()
    selectExhibit(exhibit)
  }

  const handlePointerOver = (event) => {
    event.stopPropagation()
    document.body.style.cursor = 'pointer'
    setHoveredExhibit(exhibit)
  }

  const handlePointerOut = (event) => {
    event.stopPropagation()
    document.body.style.cursor = 'auto'
    setHoveredExhibit(null)
  }

  const standPos = [exhibit.position[0], exhibit.position[1], exhibit.position[2] + zOffset]

  return (
    <group position={standPos} name={`${interactive ? 'exhibit-stand' : 'adjacent-exhibit-stand'}-${exhibit.id}`}>
      {/* Collision physique fixe du socle 2046 (uniquement dans la salle active) */}
      {interactive && (
        <RigidBody type="fixed" colliders={false} name={`plinth-collider-${exhibit.id}`}>
          <CylinderCollider args={[0.65, 1.18]} position={[0, 0.65, 0]} />
        </RigidBody>
      )}

      {/* Artefact holographique 2046 (1 seul draw call par stand, cartels unifiés dans CartelAtlasLayer) */}
      <group visible={isFutureVisible}>
        <Float
          speed={2.1}
          rotationIntensity={0.38}
          floatIntensity={0.42}
          floatingRange={[-0.06, 0.09]}
        >
          <group
            position={[0, 1.92, 0]}
            onClick={interactive ? handleClick : undefined}
            onPointerOver={interactive ? handlePointerOver : undefined}
            onPointerOut={interactive ? handlePointerOut : undefined}
          >
            <group ref={artifactGroupRef} name={`artifact-${exhibit.id}`}>
              <mesh
                geometry={geo}
                userData={interactive ? userData : undefined}
                raycast={interactive ? undefined : noopRaycast}
              >
                <hologramMaterial
                  ref={primaryMatRef}
                  transparent
                  blending={THREE.NormalBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                  wireframe={isWireframe}
                  uColor={colorObj}
                  uRimColor={rimColorObj}
                  uBloomStrength={1.88}
                  uScanlineDensity={24.0}
                  uGlitchStrength={0.028}
                  uOpacity={0.92}
                />
              </mesh>
            </group>
          </group>
        </Float>
      </group>
    </group>
  )
}
