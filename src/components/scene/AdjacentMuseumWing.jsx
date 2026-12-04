import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import {
  ADJACENT_Z_OFFSET,
  EXTERIOR_CULL_Z,
  GALLERY_LENGTH,
  GALLERY_WIDTH,
} from '../../constants/museumLayout'
import { MuseumVisitors } from './MuseumVisitors'
import { MuseumMonuments } from './MuseumMonuments'
import { RetroExhibitsLayer } from '../exhibits/RetroExhibitsLayer'
import { CartelAtlasLayer } from '../exhibits/CartelAtlasLayer'
import { ExhibitStand } from '../exhibits/ExhibitStand'
import {
  createAdjacent2006ShellGeometry,
  createAdjacent2046ShellGeometry,
  createFarDoorwayBackdropGeometry,
  createFarDoorwayBackdropTexture,
  createOakParquetTexture,
} from './adjacentWingAssets'

const _ringGeo = new THREE.TorusGeometry(1, 0.024, 10, 48)
const _ringDummy = new THREE.Object3D()
const _ringCol = new THREE.Color()
const _camDir = new THREE.Vector3()
const noopRaycast = () => null

// Aile adjacente monumentale 100 % VIVANTE (26 m × 34 m × 11 m) derrière la grande arche Nord (z = -17..-51, ΔZ = -34) :
// Monte les VRAIS MuseumVisitors, MuseumMonuments (mezzanine/passerelles + Beffroi/Globe), RetroExhibitsLayer / ExhibitStand & CartelAtlasLayer !
export function AdjacentMuseumWing() {
  const rootRef = useRef(null)
  const mainOnlyGroupRef = useRef(null)
  const rings2046Ref = useRef(null)

  const gameMode = useArchiveStore((state) => state.gameMode)
  const storyCompleted = useArchiveStore((state) => state.storyCompleted)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)

  const isEnabled =
    (gameMode === 'free' || storyCompleted) && !bedroomIntroActive && collapsePhase === 'idle'

  const nextEra = eraMode === '2006' ? '2046' : '2006'
  const adjacentIs2006 = nextEra === '2006'

  const assets = useMemo(() => {
    const shell2006Geo = createAdjacent2006ShellGeometry()
    const shell2046Geo = createAdjacent2046ShellGeometry()
    const floorGeo = new THREE.PlaneGeometry(GALLERY_WIDTH, GALLERY_LENGTH)
    const backdropGeo = createFarDoorwayBackdropGeometry()

    const oakTex = createOakParquetTexture()
    const backdrop2006Tex = createFarDoorwayBackdropTexture(true)
    const backdrop2046Tex = createFarDoorwayBackdropTexture(false)

    const oakFloorMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      color: '#d8c4a8',
      roughness: 0.64,
      metalness: 0.04,
    })
    const marbleFloorMat = new THREE.MeshStandardMaterial({
      color: '#cfd8e3',
      roughness: 0.28,
      metalness: 0.16,
    })
    const shellMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.1,
    })
    const backdrop2006Mat = new THREE.MeshBasicMaterial({
      map: backdrop2006Tex,
      toneMapped: false,
    })
    const backdrop2046Mat = new THREE.MeshBasicMaterial({
      map: backdrop2046Tex,
      toneMapped: false,
    })
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    })

    return {
      shell2006Geo,
      shell2046Geo,
      floorGeo,
      backdropGeo,
      oakTex,
      backdrop2006Tex,
      backdrop2046Tex,
      oakFloorMat,
      marbleFloorMat,
      shellMat,
      backdrop2006Mat,
      backdrop2046Mat,
      ringMat,
    }
  }, [])

  useEffect(() => {
    return () => {
      assets.shell2006Geo.dispose()
      assets.shell2046Geo.dispose()
      assets.floorGeo.dispose()
      assets.backdropGeo.dispose()
      assets.oakTex?.dispose()
      assets.backdrop2006Tex?.dispose()
      assets.backdrop2046Tex?.dispose()
      assets.oakFloorMat.dispose()
      assets.marbleFloorMat.dispose()
      assets.shellMat.dispose()
      assets.backdrop2006Mat.dispose()
      assets.backdrop2046Mat.dispose()
      assets.ringMat.dispose()
    }
  }, [assets])

  // Couche 1 : rendu complet sur la caméra principale sans doubler les draw calls dans le miroir de sol 2046 !
  useEffect(() => {
    const grp = mainOnlyGroupRef.current
    if (!grp || !isEnabled) return
    grp.traverse((obj) => {
      if (obj.isMesh) {
        obj.layers.set(1)
      }
    })
  }, [isEnabled, nextEra])

  // Couleurs HDR des 8 anneaux orbitaux d'œuvres lorsque l'aile adjacente est en 2046
  useEffect(() => {
    const rings = rings2046Ref.current
    if (!rings || adjacentIs2006 || !isEnabled) return
    EXHIBITS.forEach((ex, i) => {
      _ringCol.set(ex.rimColor || ex.accentColor).multiplyScalar(1.6)
      rings.setColorAt(i, _ringCol)
    })
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true
  }, [adjacentIs2006, isEnabled])

  // Culling directionnel strict mutuellement exclusif avec MuseumExterior + animation fluide des anneaux 2046
  useFrame((state) => {
    const root = rootRef.current
    if (!root) return

    state.camera.getWorldDirection(_camDir)
    const camZ = state.camera.position.z
    const showAdjacent = camZ < EXTERIOR_CULL_Z && _camDir.z <= 0.08
    root.visible = showAdjacent
    if (!showAdjacent) return

    const rings = rings2046Ref.current
    if (rings && !adjacentIs2006) {
      const elapsed = state.clock.elapsedTime
      for (let i = 0; i < EXHIBITS.length; i += 1) {
        const [exX, exY, exZ] = EXHIBITS[i].position
        const phase = elapsed * 0.72 + i * 1.25
        _ringDummy.position.set(exX, exY + 1.94 + Math.sin(phase) * 0.06, exZ + ADJACENT_Z_OFFSET)
        _ringDummy.rotation.set(
          Math.PI / 2.6 + Math.sin(phase * 0.65) * 0.2,
          elapsed * (i % 2 === 0 ? 0.52 : -0.46) + i,
          0.3 * Math.cos(phase * 0.5),
        )
        _ringDummy.scale.set(0.76, 0.76, 0.72)
        _ringDummy.updateMatrix()
        rings.setMatrixAt(i, _ringDummy.matrix)
      }
      rings.instanceMatrix.needsUpdate = true
    }
  })

  if (!isEnabled) return null

  return (
    <group ref={rootRef} name="north-portal-era-preview" userData={{ adjacentEra: nextEra }}>
      {/* Enveloppe architecturale 26×34×11 m + éclairage zénithal dédié de l'autre grande nef */}
      <group position={[0, 0, ADJACENT_Z_OFFSET]}>
        <mesh
          geometry={adjacentIs2006 ? assets.shell2006Geo : assets.shell2046Geo}
          material={assets.shellMat}
          frustumCulled={false}
          raycast={noopRaycast}
          name="adjacent-museum-shell"
        />
        <pointLight
          position={[0, 7.8, 3.0]}
          intensity={adjacentIs2006 ? 38 : 34}
          distance={46}
          color={adjacentIs2006 ? '#ffdfa8' : '#e2f4ff'}
        />
      </group>

      {/* Tout le contenu vivant de l'autre musée (couche 1 : 0 surcoût miroir de sol) */}
      <group ref={mainOnlyGroupRef}>
        <group position={[0, 0, ADJACENT_Z_OFFSET]}>
          <mesh
            geometry={assets.floorGeo}
            material={adjacentIs2006 ? assets.oakFloorMat : assets.marbleFloorMat}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.002, 0]}
            frustumCulled={false}
            raycast={noopRaycast}
            name="adjacent-museum-floor"
          />
          <mesh
            geometry={assets.backdropGeo}
            material={adjacentIs2006 ? assets.backdrop2006Mat : assets.backdrop2046Mat}
            frustumCulled={false}
            raycast={noopRaycast}
            name="adjacent-far-doorway-backdrop"
          />
        </group>

        {/* Architecture double niveau (mezzanine/passerelles) & Monuments historiques/futuristes 1:1 ! */}
        <MuseumMonuments
          eraOverride={nextEra}
          zOffset={ADJACENT_Z_OFFSET}
          includeColliders={false}
          skipMirror
        />

        {/* 10 VRAIS visiteurs vivants et animés */}
        <MuseumVisitors
          eraOverride={nextEra}
          zOffset={ADJACENT_Z_OFFSET}
          name="adjacent-museum-visitors-3d"
        />

        {/* VRAIS cartels lisibles et texturés */}
        <CartelAtlasLayer eraOverride={nextEra} zOffset={ADJACENT_Z_OFFSET} interactive={false} />

        {/* VRAIES œuvres d'époque */}
        {adjacentIs2006 ? (
          <RetroExhibitsLayer eraOverride="2006" zOffset={ADJACENT_Z_OFFSET} interactive={false} />
        ) : (
          <>
            <instancedMesh
              ref={rings2046Ref}
              args={[_ringGeo, assets.ringMat, EXHIBITS.length]}
              frustumCulled={false}
              raycast={noopRaycast}
              name="adjacent-2046-rings"
            />
            {EXHIBITS.map((exhibit) => (
              <ExhibitStand
                key={`adj-${exhibit.id}`}
                exhibit={exhibit}
                eraOverride="2046"
                zOffset={ADJACENT_Z_OFFSET}
                interactive={false}
              />
            ))}
          </>
        )}
      </group>
    </group>
  )
}
