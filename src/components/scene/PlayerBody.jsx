import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useArchiveStore } from '../../store/useArchiveStore'

// Avatar humanoïde complet + Mains/Avant-bras FPS dans UN SEUL InstancedMesh (1 draw call)
// Synchronisé explicitement APRÈS PlayerController (sur la matrice monde finale de camera -> zéro saccade)
const PART_COUNT = 26

const COLOR_SUIT_DARK = new THREE.Color('#1f2a3c')
const COLOR_SUIT_MID = new THREE.Color('#2d3b52')
const COLOR_SLEEVE_LIGHT = new THREE.Color('#d2dbe7')
const COLOR_GLOVE = new THREE.Color('#1c2536')
const COLOR_BRASS_TRIM = new THREE.Color('#cfa866')
const COLOR_BOOT = new THREE.Color('#151c29')
const COLOR_CYAN_TRIM = new THREE.Color(0.24, 1.72, 2.1)
const COLOR_BRACELET = new THREE.Color(0.26, 1.98, 1.8)

// Matrices et vecteurs pré-alloués hors boucle (zéro allocation mémoire par frame)
const _rootMat = new THREE.Matrix4()
const _camMat = new THREE.Matrix4()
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
const _scannerColor = new THREE.Color()
const _handNodeColor = new THREE.Color()

const SHARED_BODY_GEO = new THREE.BoxGeometry(1, 1, 1)

function writePart(mesh, parentMat, index, lx, ly, lz, rx, ry, rz, sx, sy, sz) {
  _pos.set(lx, ly, lz)
  _euler.set(rx, ry, rz, 'YXZ')
  _quat.setFromEuler(_euler)
  _scale.set(sx, sy, sz)
  _localMat.compose(_pos, _quat, _scale)
  _finalMat.multiplyMatrices(parentMat, _localMat)
  mesh.setMatrixAt(index, _finalMat)
}

function smoothstep(e0, e1, x) {
  const u = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1)
  return u * u * (3 - 2 * u)
}

export function PlayerBody({ motionRef, syncRef }) {
  const meshRef = useRef(null)
  const walkPhaseRef = useRef(0)
  const walkBlendRef = useRef(0)
  const swayYawRef = useRef(0)
  const swayPitchRef = useRef(0)
  const swayRollRef = useRef(0)
  const prevYawRef = useRef(0)
  const prevPitchRef = useRef(0)

  const bodyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.4,
        metalness: 0.42,
        toneMapped: false,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      bodyMaterial.dispose()
    }
  }, [bodyMaterial])

  // Couleurs des 26 segments (15 corps + 11 mains/avant-bras FPS) initialisées une seule fois
  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const palette = [
      COLOR_SUIT_DARK, // 0: Bassin
      COLOR_SUIT_MID, // 1: Torse
      COLOR_CYAN_TRIM, // 2: Liseré pectoral cyan
      COLOR_SUIT_DARK, // 3: Tête / casque (cinématique)
      COLOR_CYAN_TRIM, // 4: Visière cyan (cinématique)
      COLOR_SUIT_DARK, // 5: Bras gauche corps
      COLOR_SLEEVE_LIGHT, // 6: Avant-bras gauche corps
      COLOR_BRACELET, // 7: Bracelet lumineux corps
      COLOR_SUIT_DARK, // 8: Bras droit corps
      COLOR_SLEEVE_LIGHT, // 9: Avant-bras droit corps
      COLOR_SUIT_DARK, // 10: Cuisse gauche
      COLOR_BOOT, // 11: Tibia / botte gauche
      COLOR_SUIT_DARK, // 12: Cuisse droite
      COLOR_BOOT, // 13: Tibia / botte droite
      COLOR_BRASS_TRIM, // 14: Conduit dorsal laiton
      // 15..25 : Mains & avant-bras FPS fins et élégants attachés à camera.matrixWorld
      COLOR_SLEEVE_LIGHT, // 15: Avant-bras FPS gauche
      COLOR_GLOVE, // 16: Boîtier Chrono-Scanner discret (poignet gauche)
      COLOR_BRACELET, // 17: Écran Chrono-Scanner pulsant
      COLOR_GLOVE, // 18: Paume gant gauche FPS
      COLOR_SUIT_MID, // 19: Doigts gant gauche FPS
      COLOR_SLEEVE_LIGHT, // 20: Avant-bras FPS droit
      COLOR_BRASS_TRIM, // 21: Liseré laiton poignet droit FPS
      COLOR_GLOVE, // 22: Paume gant droit FPS
      COLOR_SUIT_MID, // 23: Doigts gant droit FPS
      COLOR_GLOVE, // 24: Pouce gant droit FPS
      COLOR_CYAN_TRIM, // 25: Fin repère optique dorsal main droite
    ]

    palette.forEach((col, i) => mesh.setColorAt(i, col))
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
    }
  }, [])

  // Enregistre la fonction de mise à jour synchrone appelée par PlayerController APRÈS camera.updateMatrixWorld()
  useEffect(() => {
    if (!syncRef) return undefined

    syncRef.current = (threeState, dt = 0.016) => {
      const mesh = meshRef.current
      const motion = motionRef.current
      if (!mesh || !motion || !threeState?.clock) return

      const t = threeState.clock.elapsedTime
      const { hasEntered, isCinematicPlaying, bedroomIntroActive, teleportState, collapsePhase } =
        useArchiveStore.getState()

      if (bedroomIntroActive) {
        mesh.visible = false
        return
      }
      mesh.visible = true

      const wakeUpProgress = motion.wakeUpProgress ?? 0
      const isWakeUpView = isCinematicPlaying && wakeUpProgress > 0
      const isFpsView = (hasEntered && !isCinematicPlaying) || isWakeUpView
      const backOffset = isFpsView ? 0.18 : 0
      const rootX = motion.x + Math.sin(motion.yaw) * backOffset
      const rootZ = motion.z + Math.cos(motion.yaw) * backOffset

      let scaleY = 1
      let scaleXZ = 1
      if (!hasEntered || (isCinematicPlaying && !isWakeUpView)) {
        scaleY = 0.001
        scaleXZ = 0.001
      }

      // Amortissement organique de la marche (démarrage & arrêt ultra-doux, zéro à-coup)
      const targetWalk = isFpsView ? THREE.MathUtils.clamp(motion.speed / 4.2, 0, 1) : 0
      walkBlendRef.current = THREE.MathUtils.damp(walkBlendRef.current, targetWalk, 8, dt)
      const walkBlend = walkBlendRef.current

      if (walkBlend > 0.005) {
        walkPhaseRef.current += dt * (4.8 + motion.speed * 1.4) * (0.25 + 0.75 * walkBlend)
      }

      const phase = walkPhaseRef.current
      const breathe = Math.sin(t * 1.95) * 0.012
      const strideBob = Math.abs(Math.sin(phase)) * 0.028 * walkBlend

      _rootPos.set(rootX, motion.floorY, rootZ)
      _rootEuler.set(0, motion.yaw, 0, 'YXZ')
      _rootQuat.setFromEuler(_rootEuler)
      _rootScale.set(scaleXZ, scaleY, scaleXZ)
      _rootMat.compose(_rootPos, _rootQuat, _rootScale)

      const idleArm = Math.sin(t * 1.4) * 0.04
      const leftLegAngle = Math.sin(phase) * 0.52 * walkBlend
      const rightLegAngle = -leftLegAngle
      const leftKneeBend = Math.max(0, -Math.cos(phase)) * 0.4 * walkBlend
      const rightKneeBend = Math.max(0, Math.cos(phase)) * 0.4 * walkBlend

      const leftArmAngle = -Math.sin(phase) * 0.42 * walkBlend + idleArm
      const rightArmAngle = Math.sin(phase) * 0.42 * walkBlend - idleArm

      const pelvisY = 0.88 + strideBob
      const torsoY = 1.18 + strideBob + breathe
      const headVisible = !isFpsView ? 1 : 0

      // --- 0..14 : Corps complet 3D ---
      writePart(mesh, _rootMat, 0, 0, pelvisY, 0, 0, 0, 0, 0.34, 0.16, 0.2)
      writePart(mesh, _rootMat, 1, 0, torsoY, 0, 0, 0, 0, 0.4, 0.44, 0.22)
      writePart(mesh, _rootMat, 2, 0, torsoY + 0.02, -0.115, 0, 0, 0, 0.06, 0.32, 0.025)

      const headPitch = isCinematicPlaying ? Math.sin(t * 0.9) * 0.06 : 0
      writePart(mesh, _rootMat, 3, 0, 1.56 + strideBob + breathe, 0, headPitch, 0, 0, 0.22 * headVisible, 0.24 * headVisible, 0.23 * headVisible)
      writePart(mesh, _rootMat, 4, 0, 1.57 + strideBob + breathe, -0.115, headPitch, 0, 0, 0.19 * headVisible, 0.065 * headVisible, 0.03 * headVisible)

      const bodyArmVis = isFpsView ? 0.001 : 1
      const shoulderY = 1.33 + strideBob + breathe
      const lElbowY = shoulderY - Math.cos(leftArmAngle) * 0.26
      const lElbowZ = -Math.sin(leftArmAngle) * 0.26
      const lForearmAngle = leftArmAngle + 0.18 + 0.14 * walkBlend
      const lWristY = lElbowY - Math.cos(lForearmAngle) * 0.24
      const lWristZ = lElbowZ - Math.sin(lForearmAngle) * 0.24

      writePart(mesh, _rootMat, 5, -0.26, shoulderY - Math.cos(leftArmAngle) * 0.13, -Math.sin(leftArmAngle) * 0.13, leftArmAngle, 0, 0, 0.105 * bodyArmVis, 0.28 * bodyArmVis, 0.105 * bodyArmVis)
      writePart(mesh, _rootMat, 6, -0.27, (lElbowY + lWristY) * 0.5, (lElbowZ + lWristZ) * 0.5, lForearmAngle, 0, 0, 0.09 * bodyArmVis, 0.26 * bodyArmVis, 0.09 * bodyArmVis)
      writePart(mesh, _rootMat, 7, -0.27, lWristY + 0.03, lWristZ - 0.01, lForearmAngle, 0, 0, 0.112 * bodyArmVis, 0.048 * bodyArmVis, 0.112 * bodyArmVis)

      const rElbowY = shoulderY - Math.cos(rightArmAngle) * 0.26
      const rElbowZ = -Math.sin(rightArmAngle) * 0.26
      const rForearmAngle = rightArmAngle + 0.14 + 0.12 * walkBlend
      const rWristY = rElbowY - Math.cos(rForearmAngle) * 0.24
      const rWristZ = rElbowZ - Math.sin(rForearmAngle) * 0.24

      writePart(mesh, _rootMat, 8, 0.26, shoulderY - Math.cos(rightArmAngle) * 0.13, -Math.sin(rightArmAngle) * 0.13, rightArmAngle, 0, 0, 0.105 * bodyArmVis, 0.28 * bodyArmVis, 0.105 * bodyArmVis)
      writePart(mesh, _rootMat, 9, 0.27, (rElbowY + rWristY) * 0.5, (rElbowZ + rWristZ) * 0.5, rForearmAngle, 0, 0, 0.09 * bodyArmVis, 0.26 * bodyArmVis, 0.09 * bodyArmVis)

      const hipY = 0.8 + strideBob
      const lKneeY = hipY - Math.cos(leftLegAngle) * 0.38
      const lKneeZ = -Math.sin(leftLegAngle) * 0.38
      const lShinAngle = leftLegAngle - leftKneeBend
      writePart(mesh, _rootMat, 10, -0.11, hipY - Math.cos(leftLegAngle) * 0.19, -Math.sin(leftLegAngle) * 0.19, leftLegAngle, 0, 0, 0.135, 0.4, 0.135)
      writePart(mesh, _rootMat, 11, -0.11, lKneeY - Math.cos(lShinAngle) * 0.2, lKneeZ - Math.sin(lShinAngle) * 0.2, lShinAngle, 0, 0, 0.11, 0.42, 0.125)

      const rKneeY = hipY - Math.cos(rightLegAngle) * 0.38
      const rKneeZ = -Math.sin(rightLegAngle) * 0.38
      const rShinAngle = rightLegAngle - rightKneeBend
      writePart(mesh, _rootMat, 12, 0.11, hipY - Math.cos(rightLegAngle) * 0.19, -Math.sin(rightLegAngle) * 0.19, rightLegAngle, 0, 0, 0.135, 0.4, 0.135)
      writePart(mesh, _rootMat, 13, 0.11, rKneeY - Math.cos(rShinAngle) * 0.2, rKneeZ - Math.sin(rShinAngle) * 0.2, rShinAngle, 0, 0, 0.11, 0.42, 0.125)

      writePart(mesh, _rootMat, 14, 0, torsoY + 0.01, 0.12, 0, 0, 0, 0.075, 0.32, 0.04)

      // --- 15..25 : Mains & avant-bras FPS synchronisés sur camera.matrixWorld (zéro saccade) ---
      const pitchNow = motion.pitch ?? 0
      const dYaw = THREE.MathUtils.clamp(motion.yaw - prevYawRef.current, -0.18, 0.18)
      const dPitch = THREE.MathUtils.clamp(pitchNow - prevPitchRef.current, -0.18, 0.18)
      prevYawRef.current = motion.yaw
      prevPitchRef.current = pitchNow

      // Retard inertiel doux lors des rotations souris (hand sway amorti)
      const targetSwayX = THREE.MathUtils.clamp(-dYaw * 0.42, -0.028, 0.028)
      const targetSwayY = THREE.MathUtils.clamp(-dPitch * 0.32, -0.022, 0.022)
      const targetSwayRoll = THREE.MathUtils.clamp(dYaw * 0.55, -0.06, 0.06)
      swayYawRef.current = THREE.MathUtils.damp(swayYawRef.current, targetSwayX, 9, dt)
      swayPitchRef.current = THREE.MathUtils.damp(swayPitchRef.current, targetSwayY, 9, dt)
      swayRollRef.current = THREE.MathUtils.damp(swayRollRef.current, targetSwayRoll, 9, dt)

      const lookDownFade = smoothstep(-1.12, -0.76, pitchNow)
      const wakeHandsFade = isWakeUpView ? smoothstep(0.04, 0.24, wakeUpProgress) : 1
      const hideDuringVortex = collapsePhase === 'vortex' ? 0 : 1
      const fpsHandsVis = isFpsView && !teleportState ? lookDownFade * wakeHandsFade * hideDuringVortex : 0

      // Geste doux main droite vers l'avant lors de l'interaction [E] / clic
      const interactAge = motion.interactAt > 0 ? (performance.now() - motion.interactAt) / 1000 : 99
      const interactPulse = interactAge < 0.46 ? Math.sin((interactAge / 0.46) * Math.PI) : 0

      // Geste tactique du poignet Chrono-Scanner gauche lors d'un CHRONO-SHIFT [X], du réveil ou du Respawn 2026
      const shiftAge =
        motion.chronoShiftAt > 0 ? (performance.now() - motion.chronoShiftAt) / 1000 : 99
      const shiftPulse = shiftAge >= 0 && shiftAge < 0.56 ? Math.sin((shiftAge / 0.56) * Math.PI) : 0
      const wakeScanPulse = isWakeUpView
        ? smoothstep(0.16, 0.42, wakeUpProgress) * (1 - smoothstep(0.72, 0.96, wakeUpProgress)) * 1.15
        : 0
      const respawnPulse = (motion.respawnPulse ?? 0) * 1.15
      const scannerLift = Math.max(shiftPulse, wakeScanPulse, respawnPulse)
      const is2026 = motion.eraMode === '2026'

      // Utilise directement la matrice monde finale déjà mise à jour de la caméra
      _camMat.copy(threeState.camera.matrixWorld)

      // Mouvement naturel en "8" (Lissajous figure-8 sway) + respiration subtile
      const idleBreathY = Math.sin(t * 1.85) * 0.0045
      const idleBreathX = Math.cos(t * 0.92) * 0.002
      const fig8X = Math.sin(phase) * 0.014 * walkBlend
      const fig8Y = Math.sin(phase * 2) * 0.0085 * walkBlend
      const walkStrideL = Math.sin(phase) * 0.024 * walkBlend
      const walkStrideR = -walkStrideL

      // MAIN GAUCHE : plus basse, fine et élégante + Chrono-Scanner qui se lève sur CHRONO-SHIFT [X] ou au réveil
      const lx = -0.305 + swayYawRef.current + fig8X + idleBreathX + scannerLift * 0.095
      const ly = -0.252 + swayPitchRef.current + fig8Y + idleBreathY + scannerLift * 0.088
      const lz = -0.455 + walkStrideL - scannerLift * 0.06
      const lPitch = 0.22 + Math.sin(phase) * 0.055 * walkBlend + scannerLift * 0.34
      const lYaw = -0.28 - scannerLift * 0.32
      const lRoll = -0.16 + swayRollRef.current - scannerLift * 0.42

      writePart(mesh, _camMat, 15, lx - 0.045, ly - 0.042, lz + 0.115, lPitch + 0.18, lYaw, lRoll, 0.052 * fpsHandsVis, 0.046 * fpsHandsVis, 0.24 * fpsHandsVis)
      writePart(mesh, _camMat, 16, lx - 0.006, ly - 0.003, lz + 0.015, lPitch + 0.12, lYaw + 0.06, lRoll + 0.12, 0.058 * fpsHandsVis, 0.018 * fpsHandsVis, 0.072 * fpsHandsVis)
      writePart(mesh, _camMat, 17, lx - 0.003, ly + 0.008, lz + 0.012, lPitch + 0.12, lYaw + 0.06, lRoll + 0.12, 0.044 * fpsHandsVis, 0.005 * fpsHandsVis, 0.054 * fpsHandsVis)
      writePart(mesh, _camMat, 18, lx + 0.032, ly + 0.004, lz - 0.064, lPitch, lYaw + 0.1, lRoll + 0.06, 0.056 * fpsHandsVis, 0.024 * fpsHandsVis, 0.076 * fpsHandsVis)
      writePart(mesh, _camMat, 19, lx + 0.05, ly + 0.005, lz - 0.106, lPitch - 0.05, lYaw + 0.14, lRoll, 0.044 * fpsHandsVis, 0.018 * fpsHandsVis, 0.056 * fpsHandsVis)

      // MAIN DROITE : épurée, fine et réactive (balancement figure-8 + avancée fluide sur [E])
      const rx = 0.312 + swayYawRef.current + fig8X - idleBreathX - interactPulse * 0.05
      const ry = -0.252 + swayPitchRef.current - fig8Y * 0.8 + idleBreathY + interactPulse * 0.055
      const rz = -0.455 + walkStrideR - interactPulse * 0.115
      const rPitch = 0.18 + Math.sin(phase + Math.PI) * 0.06 * walkBlend + interactPulse * 0.24
      const rYaw = 0.26 - interactPulse * 0.1
      const rRoll = 0.14 + swayRollRef.current

      writePart(mesh, _camMat, 20, rx + 0.045, ry - 0.042, rz + 0.115, rPitch + 0.18, rYaw, rRoll, 0.052 * fpsHandsVis, 0.046 * fpsHandsVis, 0.24 * fpsHandsVis)
      writePart(mesh, _camMat, 21, rx + 0.01, ry - 0.01, rz + 0.012, rPitch + 0.15, rYaw, rRoll, 0.056 * fpsHandsVis, 0.05 * fpsHandsVis, 0.016 * fpsHandsVis)
      writePart(mesh, _camMat, 22, rx - 0.028, ry + 0.004, rz - 0.062, rPitch, rYaw - 0.08, rRoll - 0.06, 0.056 * fpsHandsVis, 0.024 * fpsHandsVis, 0.076 * fpsHandsVis)
      writePart(mesh, _camMat, 23, rx - 0.044, ry + 0.005, rz - 0.114, rPitch - 0.06, rYaw - 0.08, rRoll - 0.04, 0.046 * fpsHandsVis, 0.018 * fpsHandsVis, 0.06 * fpsHandsVis)
      writePart(mesh, _camMat, 24, rx - 0.062, ry + 0.006, rz - 0.072, rPitch, rYaw + 0.22, rRoll - 0.18, 0.018 * fpsHandsVis, 0.018 * fpsHandsVis, 0.044 * fpsHandsVis)
      writePart(mesh, _camMat, 25, rx - 0.028, ry + 0.018, rz - 0.062, rPitch, rYaw - 0.08, rRoll - 0.06, 0.016 * fpsHandsVis, 0.005 * fpsHandsVis, 0.032 * fpsHandsVis)

      if (fpsHandsVis > 0.01 && mesh.instanceColor) {
        const scanPulse = 0.8 + 0.3 * Math.sin(t * 3.0) + interactPulse * 0.55 + scannerLift * 1.15
        if (is2026) {
          _scannerColor.setRGB(1.85 * scanPulse, 1.15 * scanPulse, 0.24 * scanPulse)
        } else {
          _scannerColor.setRGB(0.2 * scanPulse, 1.78 * scanPulse, 1.68 * scanPulse)
        }
        mesh.setColorAt(17, _scannerColor)

        const nodeGlow = 0.95 + interactPulse * 1.15 + scannerLift * 0.65
        if (is2026) {
          _handNodeColor.setRGB(1.75 * nodeGlow, 1.05 * nodeGlow, 0.25 * nodeGlow)
        } else {
          _handNodeColor.setRGB(0.28 * nodeGlow, 1.55 * nodeGlow, 1.98 * nodeGlow)
        }
        mesh.setColorAt(25, _handNodeColor)
        mesh.instanceColor.needsUpdate = true
      }

      mesh.instanceMatrix.needsUpdate = true
    }

    return () => {
      syncRef.current = null
    }
  }, [motionRef, syncRef])

  return (
    <instancedMesh
      ref={meshRef}
      args={[SHARED_BODY_GEO, bodyMaterial, PART_COUNT]}
      frustumCulled={false}
      name="archivist-player-body"
    />
  )
}
