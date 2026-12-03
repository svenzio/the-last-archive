import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'

// Avatar humanoïde complet de l'Archiviste 2046 dans UN SEUL InstancedMesh (1 draw call)
const PART_COUNT = 15

// Couleurs de la combinaison d'Archiviste (anthracite sobre + liserés cyan HDR)
const COLOR_SUIT_DARK = new THREE.Color('#19202e')
const COLOR_SUIT_MID = new THREE.Color('#232d40')
const COLOR_BOOT = new THREE.Color('#121722')
const COLOR_CYAN_TRIM = new THREE.Color(0.22, 1.95, 2.35)
const COLOR_BRACELET = new THREE.Color(0.32, 2.25, 1.95)

// Matrices et vecteurs pré-alloués hors useFrame (zéro allocation par frame)
const _rootMat = new THREE.Matrix4()
const _localMat = new THREE.Matrix4()
const _finalMat = new THREE.Matrix4()
const _pos = new THREE.Vector3()
const _scale = new THREE.Vector3()
const _euler = new THREE.Euler(0, 0, 0, 'YXZ')
const _quat = new THREE.Quaternion()
const _rootPos = new THREE.Vector3()
const _rootScale = new THREE.Vector3(1, 1, 1)
const _rootQuat = new THREE.Quaternion()
const _rootEuler = new THREE.Euler(0, 0, 0, 'YXZ')

const SHARED_BODY_GEO = new THREE.BoxGeometry(1, 1, 1)

function writePart(mesh, index, lx, ly, lz, rx, ry, rz, sx, sy, sz) {
  _pos.set(lx, ly, lz)
  _euler.set(rx, ry, rz, 'YXZ')
  _quat.setFromEuler(_euler)
  _scale.set(sx, sy, sz)
  _localMat.compose(_pos, _quat, _scale)
  _finalMat.multiplyMatrices(_rootMat, _localMat)
  mesh.setMatrixAt(index, _finalMat)
}

export function PlayerBody({ motionRef }) {
  const meshRef = useRef(null)
  const walkPhaseRef = useRef(0)

  const bodyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.45,
        metalness: 0.52,
        toneMapped: false,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      bodyMaterial.dispose()
    }
  }, [bodyMaterial])

  // Couleurs par segment initialisées une seule fois
  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const palette = [
      COLOR_SUIT_DARK, // 0: Bassin
      COLOR_SUIT_MID, // 1: Torse
      COLOR_CYAN_TRIM, // 2: Liseré pectoral cyan
      COLOR_SUIT_DARK, // 3: Tête / casque (masqué en vue FPS)
      COLOR_CYAN_TRIM, // 4: Visière cyan (masquée en vue FPS)
      COLOR_SUIT_DARK, // 5: Bras gauche
      COLOR_SUIT_MID, // 6: Avant-bras gauche
      COLOR_BRACELET, // 7: Bracelet archival lumineux (poignet gauche)
      COLOR_SUIT_DARK, // 8: Bras droit
      COLOR_SUIT_MID, // 9: Avant-bras droit
      COLOR_SUIT_DARK, // 10: Cuisse gauche
      COLOR_BOOT, // 11: Tibia / botte gauche
      COLOR_SUIT_DARK, // 12: Cuisse droite
      COLOR_BOOT, // 13: Tibia / botte droite
      COLOR_CYAN_TRIM, // 14: Conduit dorsal cyan
    ]

    palette.forEach((col, i) => mesh.setColorAt(i, col))
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
    }
  }, [])

  useFrame((state, delta) => {
    const mesh = meshRef.current
    const motion = motionRef.current
    if (!mesh || !motion) return

    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const { hasEntered, isCinematicPlaying } = useArchiveStore.getState()

    // En mode FPS, recul léger (0,18 m) pour voir son torse, son bracelet et ses jambes en baissant les yeux
    const isFpsView = hasEntered && !isCinematicPlaying
    const backOffset = isFpsView ? 0.18 : 0
    const rootX = motion.x + Math.sin(motion.yaw) * backOffset
    const rootZ = motion.z + Math.cos(motion.yaw) * backOffset

    // Pendant la cinématique (Acte IV : 27s -> 35s), matérialisation verticale progressive de l'Archiviste
    let scaleY = 1
    let scaleXZ = 1
    if (!hasEntered) {
      scaleY = 0.001
      scaleXZ = 0.001
    } else if (isCinematicPlaying) {
      const matProgress = THREE.MathUtils.clamp((motion.cinematicSec - 26.5) / 3.2, 0.001, 1)
      scaleY = matProgress
      scaleXZ = 0.4 + 0.6 * matProgress
    }

    // Avance de la phase de marche synchronisée avec la vitesse réelle
    const speed = isFpsView ? motion.speed : 0
    const walkFactor = THREE.MathUtils.clamp(speed / 4.2, 0, 1)
    if (walkFactor > 0.02) {
      walkPhaseRef.current += dt * (4.2 + speed * 1.55)
    }

    const phase = walkPhaseRef.current
    const breathe = Math.sin(t * 2.1) * 0.014
    const strideBob = Math.abs(Math.sin(phase)) * 0.032 * walkFactor

    _rootPos.set(rootX, motion.floorY, rootZ)
    _rootEuler.set(0, motion.yaw, 0, 'YXZ')
    _rootQuat.setFromEuler(_rootEuler)
    _rootScale.set(scaleXZ, scaleY, scaleXZ)
    _rootMat.compose(_rootPos, _rootQuat, _rootScale)

    // Angles articulaires procéduraux (repos + marche)
    const idleArm = Math.sin(t * 1.45) * 0.045
    const leftLegAngle = Math.sin(phase) * 0.54 * walkFactor
    const rightLegAngle = -leftLegAngle
    const leftKneeBend = Math.max(0, -Math.cos(phase)) * 0.42 * walkFactor
    const rightKneeBend = Math.max(0, Math.cos(phase)) * 0.42 * walkFactor

    const leftArmAngle = -Math.sin(phase) * 0.44 * walkFactor + idleArm
    const rightArmAngle = Math.sin(phase) * 0.44 * walkFactor - idleArm

    const pelvisY = 0.88 + strideBob
    const torsoY = 1.18 + strideBob + breathe
    const headVisible = !isFpsView ? 1 : 0

    // 0: Bassin
    writePart(mesh, 0, 0, pelvisY, 0, 0, 0, 0, 0.34, 0.16, 0.2)
    // 1: Torse
    writePart(mesh, 1, 0, torsoY, 0, 0, 0, 0, 0.4, 0.44, 0.22)
    // 2: Liseré pectoral cyan
    writePart(mesh, 2, 0, torsoY + 0.02, -0.115, 0, 0, 0, 0.06, 0.32, 0.025)

    // 3 & 4: Tête & visière cyan (visibles pendant la cinématique, masqués en mode FPS)
    const headPitch = isCinematicPlaying ? Math.sin(t * 0.9) * 0.06 : 0
    writePart(mesh, 3, 0, 1.56 + strideBob + breathe, 0, headPitch, 0, 0, 0.22 * headVisible, 0.24 * headVisible, 0.23 * headVisible)
    writePart(mesh, 4, 0, 1.57 + strideBob + breathe, -0.115, headPitch, 0, 0, 0.19 * headVisible, 0.065 * headVisible, 0.03 * headVisible)

    // 5, 6, 7: Bras gauche, avant-bras gauche & bracelet lumineux au poignet gauche
    const shoulderY = 1.33 + strideBob + breathe
    const lElbowY = shoulderY - Math.cos(leftArmAngle) * 0.26
    const lElbowZ = -Math.sin(leftArmAngle) * 0.26
    const lForearmAngle = leftArmAngle + 0.18 + 0.15 * walkFactor
    const lWristY = lElbowY - Math.cos(lForearmAngle) * 0.24
    const lWristZ = lElbowZ - Math.sin(lForearmAngle) * 0.24

    writePart(mesh, 5, -0.26, shoulderY - Math.cos(leftArmAngle) * 0.13, -Math.sin(leftArmAngle) * 0.13, leftArmAngle, 0, 0, 0.105, 0.28, 0.105)
    writePart(mesh, 6, -0.27, (lElbowY + lWristY) * 0.5, (lElbowZ + lWristZ) * 0.5, lForearmAngle, 0, 0, 0.09, 0.26, 0.09)
    writePart(mesh, 7, -0.27, lWristY + 0.03, lWristZ - 0.01, lForearmAngle, 0, 0, 0.112, 0.048, 0.112)

    // 8, 9: Bras droit & avant-bras droit
    const rElbowY = shoulderY - Math.cos(rightArmAngle) * 0.26
    const rElbowZ = -Math.sin(rightArmAngle) * 0.26
    const rForearmAngle = rightArmAngle + 0.14 + 0.12 * walkFactor
    const rWristY = rElbowY - Math.cos(rForearmAngle) * 0.24
    const rWristZ = rElbowZ - Math.sin(rForearmAngle) * 0.24

    writePart(mesh, 8, 0.26, shoulderY - Math.cos(rightArmAngle) * 0.13, -Math.sin(rightArmAngle) * 0.13, rightArmAngle, 0, 0, 0.105, 0.28, 0.105)
    writePart(mesh, 9, 0.27, (rElbowY + rWristY) * 0.5, (rElbowZ + rWristZ) * 0.5, rForearmAngle, 0, 0, 0.09, 0.26, 0.09)

    // 10, 11: Jambe gauche (cuisse + tibia/botte)
    const hipY = 0.8 + strideBob
    const lKneeY = hipY - Math.cos(leftLegAngle) * 0.38
    const lKneeZ = -Math.sin(leftLegAngle) * 0.38
    const lShinAngle = leftLegAngle - leftKneeBend
    writePart(mesh, 10, -0.11, hipY - Math.cos(leftLegAngle) * 0.19, -Math.sin(leftLegAngle) * 0.19, leftLegAngle, 0, 0, 0.135, 0.4, 0.135)
    writePart(mesh, 11, -0.11, lKneeY - Math.cos(lShinAngle) * 0.2, lKneeZ - Math.sin(lShinAngle) * 0.2, lShinAngle, 0, 0, 0.11, 0.42, 0.125)

    // 12, 13: Jambe droite (cuisse + tibia/botte)
    const rKneeY = hipY - Math.cos(rightLegAngle) * 0.38
    const rKneeZ = -Math.sin(rightLegAngle) * 0.38
    const rShinAngle = rightLegAngle - rightKneeBend
    writePart(mesh, 12, 0.11, hipY - Math.cos(rightLegAngle) * 0.19, -Math.sin(rightLegAngle) * 0.19, rightLegAngle, 0, 0, 0.135, 0.4, 0.135)
    writePart(mesh, 13, 0.11, rKneeY - Math.cos(rShinAngle) * 0.2, rKneeZ - Math.sin(rShinAngle) * 0.2, rShinAngle, 0, 0, 0.11, 0.42, 0.125)

    // 14: Conduit dorsal cyan
    writePart(mesh, 14, 0, torsoY + 0.01, 0.12, 0, 0, 0, 0.075, 0.32, 0.04)

    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[SHARED_BODY_GEO, bodyMaterial, PART_COUNT]}
      frustumCulled={false}
      name="archivist-player-body"
    />
  )
}
