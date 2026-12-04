import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'

// Musée Ancien (Époque 2006) : 6 pièces authentiques en vitrines verre + socles bois/bronze
// 100 % réaliste, ZÉRO hologramme/néon/sci-fi, 4 InstancedMesh au total (+4 draw calls max !)
const _tmpColor = new THREE.Color()

// Construit les pièces physiques 3D de chaque objet 2006 (coordonnées locales par rapport au centre du socle)
function buildRetroParts() {
  const boxes = []
  const cylinders = []

  const addBox = (ex, lx, ly, lz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => {
    const [exX, exY, exZ] = ex.position
    const yaw = ex.plaqueRotationY ?? 0
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    const wx = exX + lx * c + lz * s
    const wz = exZ - lx * s + lz * c
    boxes.push({ pos: [wx, exY + ly, wz], rot: [rx, yaw + ry, rz], scale: [sx, sy, sz], col })
  }

  const addCyl = (ex, lx, ly, lz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => {
    const [exX, exY, exZ] = ex.position
    const yaw = ex.plaqueRotationY ?? 0
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    const wx = exX + lx * c + lz * s
    const wz = exZ - lx * s + lz * c
    cylinders.push({ pos: [wx, exY + ly, wz], rot: [rx, yaw + ry, rz], scale: [sx, sy, sz], col })
  }

  RETRO_EXHIBITS.forEach((ex) => {
    const topY = 1.04
    switch (ex.retroShape) {
      case 'crtPc': {
        // 1. Écran Cathodique CRT & PC Beige (2001–2006)
        // Tour ATX beige à droite
        addBox(ex, 0.38, topY + 0.28, -0.06, 0.24, 0.54, 0.46, '#d9d1be')
        addBox(ex, 0.38, topY + 0.44, 0.175, 0.19, 0.055, 0.02, '#a7a08f') // lecteur CD-ROM
        addBox(ex, 0.38, topY + 0.36, 0.175, 0.14, 0.028, 0.02, '#7d776a') // lecteur disquette 3.5"
        // Moniteur CRT beige profond + écran bombé sombre 4:3
        addBox(ex, -0.14, topY + 0.05, -0.02, 0.34, 0.07, 0.3, '#cfc6b1') // pied moniteur
        addBox(ex, -0.14, topY + 0.32, 0.04, 0.52, 0.44, 0.24, '#ddd5c2') // façade CRT
        addBox(ex, -0.14, topY + 0.31, -0.16, 0.36, 0.32, 0.26, '#ccc4b0') // carter arrière tube
        addBox(ex, -0.14, topY + 0.33, 0.165, 0.41, 0.32, 0.02, '#2b4752') // verre écran 4:3
        // Clavier beige + souris à boule devant
        addBox(ex, -0.08, topY + 0.025, 0.36, 0.52, 0.035, 0.17, '#dcd4c2', 0.08, 0, 0)
        addBox(ex, 0.28, topY + 0.025, 0.36, 0.085, 0.036, 0.12, '#d5cdb9')
        break
      }
      case 'flipPhone': {
        // 2. Premiers Téléphones à Clapet & SMS (2004)
        // Présentoir bois incliné
        addBox(ex, 0, topY + 0.09, 0, 0.46, 0.14, 0.34, '#4d3a28', 0.24, 0, 0)
        // Base clavier argent/anthracite
        addBox(ex, 0, topY + 0.18, 0.1, 0.2, 0.045, 0.32, '#9fa6b0', 0.24, 0, 0)
        addBox(ex, 0, topY + 0.205, 0.11, 0.15, 0.014, 0.22, '#2d333d', 0.24, 0, 0) // pavé 12 touches T9
        // Clapet supérieur relevé + petit écran LCD rétroéclairé + antenne
        addBox(ex, 0, topY + 0.38, -0.1, 0.2, 0.32, 0.04, '#aeb6c2', -0.45, 0, 0)
        addBox(ex, 0, topY + 0.39, -0.075, 0.14, 0.2, 0.015, '#5b8299', -0.45, 0, 0)
        addCyl(ex, 0, topY + 0.24, -0.04, 0.026, 0.22, 0.026, '#505763', 0, 0, Math.PI / 2) // charnière
        addCyl(ex, 0.075, topY + 0.55, -0.17, 0.016, 0.11, 0.016, '#2e333c', -0.45, 0, 0) // antenne
        break
      }
      case 'mp3Cd': {
        // 3. Baladeur MP3 & CD-ROM Gravés (2005)
        // Baladeur MP3 blanc perle incliné + écran + molette circulaire
        addBox(ex, -0.2, topY + 0.24, 0.05, 0.24, 0.42, 0.055, '#eceae4', -0.22, 0.18, 0)
        addBox(ex, -0.2, topY + 0.33, 0.08, 0.18, 0.14, 0.016, '#627c8f', -0.22, 0.18, 0)
        addCyl(ex, -0.2, topY + 0.16, 0.085, 0.072, 0.016, 0.072, '#cfd3da', Math.PI / 2 - 0.22, 0.18, 0)
        // Boîtiers CD-R gravés + 2 disques CD argentés
        addBox(ex, 0.24, topY + 0.035, -0.06, 0.34, 0.04, 0.32, '#2d3748', 0, -0.18, 0)
        addBox(ex, 0.24, topY + 0.075, -0.04, 0.34, 0.036, 0.32, '#d8d2c5', 0, 0.12, 0)
        addCyl(ex, 0.2, topY + 0.105, 0.14, 0.16, 0.012, 0.16, '#c8d4de')
        addCyl(ex, 0.2, topY + 0.114, 0.14, 0.038, 0.014, 0.038, '#4a5568')
        break
      }
      case 'webTerminal': {
        // 4. Web 2.0, Forums & Premiers Blogs (2006)
        // Moniteur plat LCD 4:3 gris argent 2006
        addBox(ex, 0, topY + 0.025, -0.04, 0.3, 0.035, 0.24, '#474e59')
        addBox(ex, 0, topY + 0.16, -0.06, 0.08, 0.24, 0.05, '#525a66')
        addBox(ex, 0, topY + 0.36, -0.02, 0.62, 0.46, 0.065, '#b6bcc4')
        addBox(ex, 0, topY + 0.36, 0.016, 0.54, 0.38, 0.015, '#e8eef5') // page forum Web 2.0 claire
        addBox(ex, 0, topY + 0.51, 0.025, 0.54, 0.065, 0.01, '#3b6ca8') // barre titre navigateur 2006
        addBox(ex, -0.18, topY + 0.32, 0.025, 0.14, 0.26, 0.01, '#cbd5e1') // colonne latérale blog
        // Clavier gris-noir & souris filaire
        addBox(ex, -0.06, topY + 0.022, 0.3, 0.48, 0.03, 0.16, '#3c434d', 0.06, 0, 0)
        addBox(ex, 0.28, topY + 0.022, 0.3, 0.08, 0.032, 0.11, '#58606d')
        break
      }
      case 'linuxServer': {
        // 5. Serveurs Linux & Logiciel Libre (2006)
        // Double châssis rack 2U acier brossé empilé
        addBox(ex, 0, topY + 0.14, 0, 0.68, 0.22, 0.54, '#363d46')
        addBox(ex, 0, topY + 0.38, 0, 0.68, 0.22, 0.54, '#2a3038')
        // Façades ventilation & baies disques
        addBox(ex, -0.12, topY + 0.14, 0.275, 0.34, 0.14, 0.02, '#1f242b')
        addBox(ex, -0.12, topY + 0.38, 0.275, 0.34, 0.14, 0.02, '#1a1f26')
        // Voyants discrets vert/ambre sobres
        addBox(ex, 0.2, topY + 0.41, 0.278, 0.03, 0.022, 0.015, '#4da86b')
        addBox(ex, 0.25, topY + 0.41, 0.278, 0.03, 0.022, 0.015, '#c88c3a')
        addBox(ex, 0.2, topY + 0.17, 0.278, 0.03, 0.022, 0.015, '#4da86b')
        // Poignées rack acier latérales
        addBox(ex, -0.35, topY + 0.26, 0.26, 0.028, 0.42, 0.04, '#8e97a3')
        addBox(ex, 0.35, topY + 0.26, 0.26, 0.028, 0.42, 0.04, '#8e97a3')
        break
      }
      case 'usbFloppy':
      default: {
        // 6. Clé USB 256 Mo & Disquettes de Secours (2006)
        // Disquette 3,5" bleue dressée sur chevalet + volet métal + étiquette papier
        addBox(ex, -0.18, topY + 0.24, -0.02, 0.34, 0.36, 0.028, '#2d5285', -0.18, 0.2, 0)
        addBox(ex, -0.18, topY + 0.34, 0.0, 0.14, 0.11, 0.034, '#c2c8d1', -0.18, 0.2, 0) // volet métallique
        addBox(ex, -0.18, topY + 0.16, 0.0, 0.24, 0.16, 0.032, '#f0eadb', -0.18, 0.2, 0) // étiquette papier
        // Seconde disquette noire posée à plat
        addBox(ex, -0.14, topY + 0.016, 0.26, 0.32, 0.024, 0.33, '#252a32', 0, -0.25, 0)
        addBox(ex, -0.14, topY + 0.028, 0.17, 0.13, 0.014, 0.11, '#b8bec7', 0, -0.25, 0)
        // Clé USB 256 Mo corps gris argent + connecteur métal + capuchon posé à côté
        addBox(ex, 0.24, topY + 0.06, 0.06, 0.26, 0.065, 0.11, '#8c96a4', 0, -0.32, 0)
        addBox(ex, 0.39, topY + 0.06, 0.11, 0.09, 0.036, 0.072, '#cfd6df', 0, -0.32, 0)
        addBox(ex, 0.22, topY + 0.055, 0.28, 0.11, 0.064, 0.11, '#3b4a5e', 0, 0.4, 0)
        break
      }
    }
  })

  return { boxes, cylinders }
}

const RETRO_PARTS = buildRetroParts()
const noopRaycast = () => null

export function RetroExhibitsLayer({ eraOverride = null, zOffset = 0, interactive = true } = {}) {
  const vitrinesRef = useRef(null)
  const boxesRef = useRef(null)
  const cylindersRef = useRef(null)

  const eraMode = useArchiveStore((state) => state.eraMode)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)

  const effectiveEra = eraOverride ?? eraMode
  const isVisible = effectiveEra === '2006' && !bedroomIntroActive

  const assets = useMemo(() => {
    const unitBox = new THREE.BoxGeometry(1, 1, 1)
    const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 18)
    const vitrineGeo = new THREE.BoxGeometry(1.42, 1.06, 1.18)

    const propMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.5,
      metalness: 0.2,
    })
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#eef4f7',
      transparent: true,
      opacity: 0.16,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
    })
    return { unitBox, unitCyl, vitrineGeo, propMat, glassMat }
  }, [])

  useEffect(() => {
    return () => {
      assets.unitBox.dispose()
      assets.unitCyl.dispose()
      assets.vitrineGeo.dispose()
      assets.propMat.dispose()
      assets.glassMat.dispose()
    }
  }, [assets])

  useEffect(() => {
    if (!isVisible) return
    const dummy = new THREE.Object3D()

    // Fusionne socles bois noyer + plateaux bronze + toutes les pièces rectangulaires dans 1 seul InstancedMesh (3 draw calls au total !)
    if (boxesRef.current) {
      const woodColor = new THREE.Color('#4a3828')
      const bronzeColor = new THREE.Color('#967346')
      let cursor = 0
      RETRO_EXHIBITS.forEach((ex) => {
        const [exX, exY, exZ] = ex.position
        const rotY = ex.plaqueRotationY ?? 0
        dummy.position.set(exX, exY + 0.5, exZ)
        dummy.rotation.set(0, rotY, 0)
        dummy.scale.set(1.48, 1.0, 1.24)
        dummy.updateMatrix()
        boxesRef.current.setMatrixAt(cursor, dummy.matrix)
        boxesRef.current.setColorAt(cursor, woodColor)
        cursor += 1

        dummy.position.set(exX, exY + 1.02, exZ)
        dummy.rotation.set(0, rotY, 0)
        dummy.scale.set(1.54, 0.045, 1.3)
        dummy.updateMatrix()
        boxesRef.current.setMatrixAt(cursor, dummy.matrix)
        boxesRef.current.setColorAt(cursor, bronzeColor)
        cursor += 1
      })

      RETRO_PARTS.boxes.forEach((p) => {
        dummy.position.set(...p.pos)
        dummy.rotation.set(...p.rot)
        dummy.scale.set(...p.scale)
        dummy.updateMatrix()
        boxesRef.current.setMatrixAt(cursor, dummy.matrix)
        _tmpColor.set(p.col)
        boxesRef.current.setColorAt(cursor, _tmpColor)
        cursor += 1
      })
      boxesRef.current.instanceMatrix.needsUpdate = true
      if (boxesRef.current.instanceColor) boxesRef.current.instanceColor.needsUpdate = true
    }

    // 6 vitrines en verre muséal sobre (cliquables & raycastées uniquement si interactive === true)
    if (vitrinesRef.current) {
      RETRO_EXHIBITS.forEach((ex, idx) => {
        const [exX, exY, exZ] = ex.position
        dummy.position.set(exX, exY + 1.57, exZ)
        dummy.rotation.set(0, ex.plaqueRotationY ?? 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        vitrinesRef.current.setMatrixAt(idx, dummy.matrix)
      })
      vitrinesRef.current.instanceMatrix.needsUpdate = true
      vitrinesRef.current.userData = interactive ? { atlasExhibits: RETRO_EXHIBITS } : {}
    }

    if (cylindersRef.current) {
      RETRO_PARTS.cylinders.forEach((p, idx) => {
        dummy.position.set(...p.pos)
        dummy.rotation.set(...p.rot)
        dummy.scale.set(...p.scale)
        dummy.updateMatrix()
        cylindersRef.current.setMatrixAt(idx, dummy.matrix)
        _tmpColor.set(p.col)
        cylindersRef.current.setColorAt(idx, _tmpColor)
      })
      cylindersRef.current.instanceMatrix.needsUpdate = true
      if (cylindersRef.current.instanceColor) cylindersRef.current.instanceColor.needsUpdate = true
    }
  }, [isVisible, interactive])

  if (!isVisible) return null

  return (
    <group position={[0, 0, zOffset]} name={interactive ? 'retro-exhibits-2006' : 'adjacent-retro-exhibits-2006'}>
      {interactive &&
        RETRO_EXHIBITS.map((ex) => (
          <RigidBody key={ex.id} type="fixed" colliders={false} position={ex.position}>
            <CylinderCollider args={[0.65, 1.15]} position={[0, 0.65, 0]} />
          </RigidBody>
        ))}

      <instancedMesh
        ref={boxesRef}
        args={[assets.unitBox, assets.propMat, RETRO_EXHIBITS.length * 2 + RETRO_PARTS.boxes.length]}
        frustumCulled={false}
        raycast={interactive ? undefined : noopRaycast}
        name="retro-props-boxes-2006"
      />

      <instancedMesh
        ref={cylindersRef}
        args={[assets.unitCyl, assets.propMat, RETRO_PARTS.cylinders.length]}
        frustumCulled={false}
        raycast={interactive ? undefined : noopRaycast}
        name="retro-props-cylinders-2006"
      />

      <instancedMesh
        ref={vitrinesRef}
        args={[assets.vitrineGeo, assets.glassMat, RETRO_EXHIBITS.length]}
        frustumCulled={false}
        raycast={interactive ? undefined : noopRaycast}
        name="retro-vitrines-2006"
        onClick={
          interactive
            ? (event) => {
                if (typeof event.instanceId !== 'number') return
                const target = RETRO_EXHIBITS[event.instanceId]
                if (!target) return
                event.stopPropagation()
                event.nativeEvent?.stopPropagation?.()
                selectExhibit(target)
              }
            : undefined
        }
        onPointerOver={
          interactive
            ? (event) => {
                if (typeof event.instanceId !== 'number') return
                const target = RETRO_EXHIBITS[event.instanceId]
                if (!target) return
                event.stopPropagation()
                document.body.style.cursor = 'pointer'
                setHoveredExhibit(target)
              }
            : undefined
        }
        onPointerOut={
          interactive
            ? (event) => {
                event.stopPropagation()
                document.body.style.cursor = 'auto'
                setHoveredExhibit(null)
              }
            : undefined
        }
      />
    </group>
  )
}
