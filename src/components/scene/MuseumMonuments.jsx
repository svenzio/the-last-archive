import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  ARCH_FLANK_MONUMENT_POSITIONS,
  CENTER_MONUMENT_POS,
  EAST_ALCOVE_MONUMENT_POS,
  WEST_ALCOVE_MONUMENT_POS,
} from '../../constants/museumLayout'
import {
  createEarthGlobeTexture,
  createGrandNave2006ArchGeometry,
  createGrandNave2046ArchGeometry,
  createMonuments2006AtlasTexture,
  createMonuments2006CanvasGeometry,
  createMonuments2006StaticGeometry,
  createMonuments2046AtlasTexture,
  createMonuments2046CanvasGeometry,
  createMonuments2046StaticGeometry,
} from './monumentAssets'

// 6 anneaux cinétiques animés en 2046 dans 1 seul InstancedMesh (0 alloc dans useFrame) :
// - 0..2 : Orbites satellites verts + anneaux de données 2006->2026->2046 autour du Globe Terrestre (y = 3.15)
// - 3..5 : Sculpture Cinétique de l'Énergie Propre (3 anneaux gyroscopiques géants sous la coupole à y = 8.15)
const KINETIC_RING_COUNT = 6
const SHARED_KINETIC_RING_GEO = new THREE.TorusGeometry(1, 0.026, 10, 56)
const SHARED_GLOBE_GEO = new THREE.SphereGeometry(1.6, 32, 22) // Diamètre exact = 3,2 m !
const _kDummy = new THREE.Object3D()
const _kCol = new THREE.Color()
const noopRaycast = () => null

const KINETIC_RING_SPECS = [
  // Orbites autour du Globe Holographique (y = 3.15)
  { y: 3.15, r: 2.02, tiltX: 0.42, tiltZ: 0.26, speedY: 0.38, color: [0.28, 1.85, 1.38] }, // Satellite vert/menthe
  { y: 3.15, r: 2.28, tiltX: -0.56, tiltZ: -0.22, speedY: -0.28, color: [1.55, 1.28, 0.65] }, // Anneau or 2006->2046
  { y: 3.15, r: 1.84, tiltX: 0.92, tiltZ: 0.38, speedY: 0.52, color: [0.35, 1.65, 2.0] }, // Orbite polaire cyan
  // Sculpture Cinétique de l'Énergie Propre sous la verrière géodésique (y = 8.95, nettement au-dessus du Globe)
  { y: 8.95, r: 3.25, tiltX: 0.2, tiltZ: 0.14, speedY: 0.2, color: [1.45, 1.22, 0.68] },
  { y: 8.95, r: 2.4, tiltX: -0.28, tiltZ: 0.2, speedY: -0.28, color: [0.34, 1.55, 1.85] },
  { y: 8.95, r: 1.6, tiltX: 0.34, tiltZ: -0.24, speedY: 0.38, color: [1.52, 1.26, 0.72] },
]

// Architecture monumentale double niveau (Grand Palais 2006 / Méga-Atrium 2046) + Monuments Historiques & du Futur.
// Réutilisé à l'identique dans la nef active (zOffset = 0) et dans AdjacentMuseumWing (zOffset = -34).
export function MuseumMonuments({
  eraOverride = null,
  zOffset = 0,
  includeColliders = true,
  skipMirror = false,
} = {}) {
  const rootRef = useRef(null)
  const archMeshRef = useRef(null)
  const globeRef = useRef(null)
  const kineticRingsRef = useRef(null)
  const muralsMeshRef = useRef(null)

  const eraMode = useArchiveStore((state) => state.eraMode)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)

  const effectiveEra = eraOverride ?? eraMode
  const isRetro2006 = effectiveEra === '2006'
  const isVisible = !bedroomIntroActive && (eraOverride !== null || collapsePhase === 'idle')

  const assets = useMemo(() => {
    const arch2006Geo = createGrandNave2006ArchGeometry()
    const arch2046Geo = createGrandNave2046ArchGeometry()
    const mon2006Geo = createMonuments2006StaticGeometry()
    const mon2046Geo = createMonuments2046StaticGeometry()
    const canvas2006Geo = createMonuments2006CanvasGeometry()
    const canvas2046Geo = createMonuments2046CanvasGeometry()

    const atlas2006Tex = createMonuments2006AtlasTexture()
    const atlas2046Tex = createMonuments2046AtlasTexture()
    const earthTex = createEarthGlobeTexture()

    const arch2006Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.14,
    })
    const arch2046Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.3,
      metalness: 0.28,
    })
    const mon2006Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.64,
      metalness: 0.22,
    })
    const mon2046Mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.36,
    })
    const canvas2006Mat = new THREE.MeshBasicMaterial({
      map: atlas2006Tex,
      toneMapped: false,
    })
    const canvas2046Mat = new THREE.MeshBasicMaterial({
      map: atlas2046Tex,
      toneMapped: false,
    })
    const globeMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      emissive: '#38d8ff',
      emissiveMap: earthTex,
      emissiveIntensity: 0.85,
      roughness: 0.24,
      metalness: 0.18,
      transparent: true,
      opacity: 0.92,
    })
    const kineticRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    })

    return {
      arch2006Geo,
      arch2046Geo,
      mon2006Geo,
      mon2046Geo,
      canvas2006Geo,
      canvas2046Geo,
      atlas2006Tex,
      atlas2046Tex,
      earthTex,
      arch2006Mat,
      arch2046Mat,
      mon2006Mat,
      mon2046Mat,
      canvas2006Mat,
      canvas2046Mat,
      globeMat,
      kineticRingMat,
    }
  }, [])

  useEffect(() => {
    return () => {
      assets.arch2006Geo.dispose()
      assets.arch2046Geo.dispose()
      assets.mon2006Geo.dispose()
      assets.mon2046Geo.dispose()
      assets.canvas2006Geo.dispose()
      assets.canvas2046Geo.dispose()
      assets.atlas2006Tex?.dispose()
      assets.atlas2046Tex?.dispose()
      assets.earthTex?.dispose()
      assets.arch2006Mat.dispose()
      assets.arch2046Mat.dispose()
      assets.mon2006Mat.dispose()
      assets.mon2046Mat.dispose()
      assets.canvas2006Mat.dispose()
      assets.canvas2046Mat.dispose()
      assets.globeMat.dispose()
      assets.kineticRingMat.dispose()
    }
  }, [assets])

  // Couleurs HDR des 6 anneaux cinétiques 2046 + placement en couche 1 des éléments hauts/hors-miroir
  useEffect(() => {
    const rings = kineticRingsRef.current
    if (rings && !isRetro2006 && isVisible) {
      KINETIC_RING_SPECS.forEach((cfg, i) => {
        _kCol.setRGB(cfg.color[0], cfg.color[1], cfg.color[2])
        rings.setColorAt(i, _kCol)
      })
      if (rings.instanceColor) rings.instanceColor.needsUpdate = true
    }

    if (skipMirror && rootRef.current) {
      rootRef.current.traverse((obj) => {
        if (obj.isMesh) obj.layers.set(1)
      })
    } else {
      // Dans la nef principale 2046 : place la charpente haute, les tableaux hauts & anneaux en couche 1 (-6 draw calls miroir)
      archMeshRef.current?.layers.set(isRetro2006 ? 0 : 1)
      muralsMeshRef.current?.layers.set(1)
      kineticRingsRef.current?.layers.set(1)
    }
  }, [isRetro2006, isVisible, skipMirror])

  // Animation 60 FPS du Globe Terrestre Holographique & de la Sculpture Cinétique 2046 (0 allocation, 0 setState)
  useFrame((state) => {
    if (!isVisible || isRetro2006) return
    const root = rootRef.current
    if (!root) return
    if (eraOverride !== null && root.parent && (!root.parent.visible || (root.parent.parent && !root.parent.parent.visible))) {
      return
    }

    const elapsed = state.clock.elapsedTime
    const globe = globeRef.current
    if (globe) {
      globe.rotation.y = elapsed * 0.22
      globe.rotation.z = 0.2
      globe.position.y = 3.15 + Math.sin(elapsed * 1.1) * 0.1
    }

    const rings = kineticRingsRef.current
    if (rings) {
      _kDummy.rotation.order = 'YXZ'
      for (let i = 0; i < KINETIC_RING_COUNT; i += 1) {
        const cfg = KINETIC_RING_SPECS[i]
        _kDummy.position.set(CENTER_MONUMENT_POS[0], cfg.y, CENTER_MONUMENT_POS[2])
        _kDummy.rotation.set(
          Math.PI * 0.5 + cfg.tiltX + Math.sin(elapsed * 0.45 + i) * 0.08,
          elapsed * cfg.speedY + i * 0.9,
          cfg.tiltZ + Math.cos(elapsed * 0.32 + i) * 0.06,
        )
        _kDummy.scale.set(cfg.r, cfg.r, i >= 3 ? 1.45 : 0.95)
        _kDummy.updateMatrix()
        rings.setMatrixAt(i, _kDummy.matrix)
      }
      rings.instanceMatrix.needsUpdate = true
    }
  })

  if (!isVisible) return null

  return (
    <group
      ref={rootRef}
      position={[0, 0, zOffset]}
      name={includeColliders ? 'grand-museum-monuments' : 'adjacent-museum-monuments'}
      userData={{ monumentEra: effectiveEra }}
    >
      {/* Collisions physiques des grands monuments de la nef (uniquement dans la salle active) */}
      {includeColliders && (
        <RigidBody type="fixed" colliders={false} name="monuments-colliders">
          {/* Monument central : Beffroi 2006 / Bassin Globe 2046 */}
          <CylinderCollider args={[2.0, 2.65]} position={[CENTER_MONUMENT_POS[0], 2.0, CENTER_MONUMENT_POS[2]]} />
          {/* Alcôve Ouest : Tour Eiffel 2006 / Beffroi Cristallin 2046 */}
          <CuboidCollider args={[1.45, 2.2, 1.45]} position={[WEST_ALCOVE_MONUMENT_POS[0], 2.2, WEST_ALCOVE_MONUMENT_POS[2]]} />
          {/* Alcôve Est : ENIAC & Gutenberg 2006 / Stèle 2006-2046 */}
          <CuboidCollider args={[1.35, 2.2, 1.85]} position={[EAST_ALCOVE_MONUMENT_POS[0], 2.2, EAST_ALCOVE_MONUMENT_POS[2]]} />
          {/* 4 Piédestaux de statues / sculptures encadrant les grandes arches */}
          {ARCH_FLANK_MONUMENT_POSITIONS.map(([bx, , bz]) => (
            <CylinderCollider key={`${bx}-${bz}`} args={[1.2, 0.65]} position={[bx, 1.2, bz]} />
          ))}
        </RigidBody>
      )}

      {/* Architecture double niveau de la grande nef (Mezzanine & voûte Grand Palais 2006 / Passerelles verre & dôme 2046) */}
      <mesh
        ref={archMeshRef}
        geometry={isRetro2006 ? assets.arch2006Geo : assets.arch2046Geo}
        material={isRetro2006 ? assets.arch2006Mat : assets.arch2046Mat}
        frustumCulled={false}
        raycast={noopRaycast}
        name="grand-nave-double-level-arch"
      />

      {/* Monuments sculptés statiques unifiés (1 seul draw call) */}
      <mesh
        geometry={isRetro2006 ? assets.mon2006Geo : assets.mon2046Geo}
        material={isRetro2006 ? assets.mon2006Mat : assets.mon2046Mat}
        frustumCulled={false}
        raycast={noopRaycast}
        name={isRetro2006 ? 'monuments-2006-static' : 'monuments-2046-static'}
      />

      {/* Grands tableaux historiques / fresques + cadrans horloge Beffroi + plaques gravées lisibles (1 seul draw call) */}
      <mesh
        ref={muralsMeshRef}
        geometry={isRetro2006 ? assets.canvas2006Geo : assets.canvas2046Geo}
        material={isRetro2006 ? assets.canvas2006Mat : assets.canvas2046Mat}
        frustumCulled={false}
        raycast={noopRaycast}
        name={isRetro2006 ? 'monuments-2006-murals' : 'monuments-2046-murals'}
      />

      {/* Pièces animées 2046 : Globe Terrestre Holographique 3,2 m + 6 anneaux orbitaux/gyroscopiques (2 draw calls) */}
      {!isRetro2006 && (
        <>
          <mesh
            ref={globeRef}
            geometry={SHARED_GLOBE_GEO}
            material={assets.globeMat}
            position={[CENTER_MONUMENT_POS[0], 3.15, CENTER_MONUMENT_POS[2]]}
            frustumCulled={false}
            raycast={noopRaycast}
            name="monuments-2046-earth-globe"
          />
          <instancedMesh
            ref={kineticRingsRef}
            args={[SHARED_KINETIC_RING_GEO, assets.kineticRingMat, KINETIC_RING_COUNT]}
            frustumCulled={false}
            raycast={noopRaycast}
            name="monuments-2046-kinetic-rings"
          />
        </>
      )}
    </group>
  )
}
