import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useArchiveStore } from '../../store/useArchiveStore'
import { createBionicFpsArmGeometry, createHumanFpsArmGeometry } from './playerBodyAssets'

// Corps inférieur 3D (torse, bassin, cuisses, jambes/chaussures : 6 segments dans 1 InstancedMesh)
// + 2 bras/mains FPS sculptés (2006 : mains humaines + pull + montre analogique ↔ 2046 : bras bioniques céramique + Chrono-Scanner)
// Synchronisé explicitement APRÈS PlayerController sur camera.matrixWorld (0 saccade, 0 alloc/frame, 0 setState/frame)
const BODY_PART_COUNT = 6

const BODY_PALETTE_2046 = [
  new THREE.Color('#1f2a3c'), // 0: Bassin exosquelette
  new THREE.Color('#2d3d54'), // 1: Torse exosquelette
  new THREE.Color('#1f2a3c'), // 2: Cuisse gauche
  new THREE.Color('#141c28'), // 3: Botte / tibia gauche
  new THREE.Color('#1f2a3c'), // 4: Cuisse droite
  new THREE.Color('#141c28'), // 5: Botte / tibia droit
]

const BODY_PALETTE_2006 = [
  new THREE.Color('#283a54'), // 0: Ceinture / bassin jean
  new THREE.Color('#314258'), // 1: Pull / veste décontractée marine 2006
  new THREE.Color('#283a54'), // 2: Jean bleu foncé cuisse gauche
  new THREE.Color('#cfc7b8'), // 3: Basket 2006 / bas de jean gauche
  new THREE.Color('#283a54'), // 4: Jean bleu foncé cuisse droite
  new THREE.Color('#cfc7b8'), // 5: Basket 2006 / bas de jean droit
]

// Matrices et vecteurs pré-alloués hors boucle (0 allocation par frame)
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
const _armWorldPos = new THREE.Vector3()
const _armWorldQuat = new THREE.Quaternion()
const _armWorldScale = new THREE.Vector3()

const SHARED_BODY_GEO = new THREE.BoxGeometry(1, 1, 1)
const noopRaycast = () => null

function writePart(mesh, parentMat, index, lx, ly, lz, rx, ry, rz, sx, sy, sz) {
  _pos.set(lx, ly, lz)
  _euler.set(rx, ry, rz, 'YXZ')
  _quat.setFromEuler(_euler)
  _scale.set(sx, sy, sz)
  _localMat.compose(_pos, _quat, _scale)
  _finalMat.multiplyMatrices(parentMat, _localMat)
  mesh.setMatrixAt(index, _finalMat)
}

function positionFpsArm(mesh, camMat, lx, ly, lz, rx, ry, rz, visScale) {
  if (!mesh) return
  if (visScale <= 0.005) {
    mesh.visible = false
    return
  }
  mesh.visible = true
  _pos.set(lx, ly, lz)
  _euler.set(rx, ry, rz, 'YXZ')
  _quat.setFromEuler(_euler)
  _scale.set(visScale, visScale, visScale)
  _localMat.compose(_pos, _quat, _scale)
  _finalMat.multiplyMatrices(camMat, _localMat)
  _finalMat.decompose(_armWorldPos, _armWorldQuat, _armWorldScale)
  mesh.position.copy(_armWorldPos)
  mesh.quaternion.copy(_armWorldQuat)
  mesh.scale.copy(_armWorldScale)
}

function smoothstep(e0, e1, x) {
  const u = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1)
  return u * u * (3 - 2 * u)
}

export function PlayerBody({ motionRef, syncRef }) {
  const groupRef = useRef(null)
  const lowerBodyRef = useRef(null)
  const leftArmRef = useRef(null)
  const rightArmRef = useRef(null)

  const walkPhaseRef = useRef(0)
  const walkBlendRef = useRef(0)
  const swayYawRef = useRef(0)
  const swayPitchRef = useRef(0)
  const swayRollRef = useRef(0)
  const prevYawRef = useRef(0)
  const prevPitchRef = useRef(0)
  const appliedBodyEraRef = useRef(null)

  const eraMode = useArchiveStore((state) => state.eraMode)
  const isRetro2006 = eraMode === '2006'

  const assets = useMemo(() => {
    const humanLeftGeo = createHumanFpsArmGeometry(-1)
    const humanRightGeo = createHumanFpsArmGeometry(1)
    const bionicLeftGeo = createBionicFpsArmGeometry(-1)
    const bionicRightGeo = createBionicFpsArmGeometry(1)

    const humanArmMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.06,
    })
    const bionicArmMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.48,
    })
    const lowerBodyMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.56,
      metalness: 0.18,
    })

    return {
      humanLeftGeo,
      humanRightGeo,
      bionicLeftGeo,
      bionicRightGeo,
      humanArmMat,
      bionicArmMat,
      lowerBodyMat,
    }
  }, [])

  useEffect(() => {
    return () => {
      assets.humanLeftGeo.dispose()
      assets.humanRightGeo.dispose()
      assets.bionicLeftGeo.dispose()
      assets.bionicRightGeo.dispose()
      assets.humanArmMat.dispose()
      assets.bionicArmMat.dispose()
      assets.lowerBodyMat.dispose()
    }
  }, [assets])

  // Place les bras FPS et le corps sur la couche 1 (visibles caméra principale, exclus de la passe miroir de sol)
  useEffect(() => {
    lowerBodyRef.current?.layers.set(1)
    leftArmRef.current?.layers.set(1)
    rightArmRef.current?.layers.set(1)
  }, [isRetro2006])

  // Met à jour instantanément la palette du corps (jean/pull/baskets 2006 <-> exosquelette 2046)
  useEffect(() => {
    const bodyMesh = lowerBodyRef.current
    if (!bodyMesh) return
    const pal = isRetro2006 ? BODY_PALETTE_2006 : BODY_PALETTE_2046
    for (let i = 0; i < BODY_PART_COUNT; i += 1) {
      bodyMesh.setColorAt(i, pal[i])
    }
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true
    appliedBodyEraRef.current = isRetro2006 ? '2006' : '2046'
  }, [isRetro2006])

  // Synchronisation synchrone appelée par PlayerController juste après camera.updateMatrixWorld()
  useEffect(() => {
    if (!syncRef) return undefined

    syncRef.current = (threeState, dt = 0.016) => {
      const root = groupRef.current
      const bodyMesh = lowerBodyRef.current
      const leftArm = leftArmRef.current
      const rightArm = rightArmRef.current
      const motion = motionRef.current
      if (!root || !bodyMesh || !motion || !threeState?.clock) return

      const t = threeState.clock.elapsedTime
      const { hasEntered, isCinematicPlaying, bedroomIntroActive, teleportState, collapsePhase, eraMode: liveEra } =
        useArchiveStore.getState()

      if (bedroomIntroActive) {
        root.visible = false
        return
      }
      root.visible = true

      const retroNow = liveEra === '2006'
      if (appliedBodyEraRef.current !== (retroNow ? '2006' : '2046')) {
        const pal = retroNow ? BODY_PALETTE_2006 : BODY_PALETTE_2046
        for (let i = 0; i < BODY_PART_COUNT; i += 1) {
          bodyMesh.setColorAt(i, pal[i])
        }
        if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true
        appliedBodyEraRef.current = retroNow ? '2006' : '2046'
      }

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

      const targetWalk = isFpsView ? THREE.MathUtils.clamp(motion.speed / 4.2, 0, 1) : 0
      walkBlendRef.current = THREE.MathUtils.damp(walkBlendRef.current, targetWalk, 8, dt)
      const walkBlend = walkBlendRef.current

      if (walkBlend > 0.005) {
        walkPhaseRef.current += dt * (4.8 + motion.speed * 1.4) * (0.25 + 0.75 * walkBlend)
      }

      const phase = walkPhaseRef.current
      const breathe = Math.sin(t * 1.95) * 0.012
      const strideBob = Math.abs(Math.sin(phase)) * 0.026 * walkBlend

      _rootPos.set(rootX, motion.floorY, rootZ)
      _rootEuler.set(0, motion.yaw, 0, 'YXZ')
      _rootQuat.setFromEuler(_rootEuler)
      _rootScale.set(scaleXZ, scaleY, scaleXZ)
      _rootMat.compose(_rootPos, _rootQuat, _rootScale)

      const pitchNow = motion.pitch ?? 0
      bodyMesh.visible = !isFpsView || pitchNow < -0.35
      if (bodyMesh.visible) {
        const leftLegAngle = Math.sin(phase) * 0.5 * walkBlend
        const rightLegAngle = -leftLegAngle
        const leftKneeBend = Math.max(0, -Math.cos(phase)) * 0.38 * walkBlend
        const rightKneeBend = Math.max(0, Math.cos(phase)) * 0.38 * walkBlend

        const pelvisY = 0.88 + strideBob
        const torsoY = 1.18 + strideBob + breathe
        const hipY = 0.8 + strideBob

        writePart(bodyMesh, _rootMat, 0, 0, pelvisY, 0, 0, 0, 0, 0.34, 0.16, 0.2)
        writePart(bodyMesh, _rootMat, 1, 0, torsoY, 0, 0, 0, 0, 0.4, 0.44, 0.22)

        const lKneeY = hipY - Math.cos(leftLegAngle) * 0.38
        const lKneeZ = -Math.sin(leftLegAngle) * 0.38
        const lShinAngle = leftLegAngle - leftKneeBend
        writePart(bodyMesh, _rootMat, 2, -0.11, hipY - Math.cos(leftLegAngle) * 0.19, -Math.sin(leftLegAngle) * 0.19, leftLegAngle, 0, 0, 0.135, 0.4, 0.135)
        writePart(bodyMesh, _rootMat, 3, -0.11, lKneeY - Math.cos(lShinAngle) * 0.2, lKneeZ - Math.sin(lShinAngle) * 0.2, lShinAngle, 0, 0, 0.115, 0.42, 0.13)

        const rKneeY = hipY - Math.cos(rightLegAngle) * 0.38
        const rKneeZ = -Math.sin(rightLegAngle) * 0.38
        const rShinAngle = rightLegAngle - rightKneeBend
        writePart(bodyMesh, _rootMat, 4, 0.11, hipY - Math.cos(rightLegAngle) * 0.19, -Math.sin(rightLegAngle) * 0.19, rightLegAngle, 0, 0, 0.135, 0.4, 0.135)
        writePart(bodyMesh, _rootMat, 5, 0.11, rKneeY - Math.cos(rShinAngle) * 0.2, rKneeZ - Math.sin(rShinAngle) * 0.2, rShinAngle, 0, 0, 0.115, 0.42, 0.13)
        bodyMesh.instanceMatrix.needsUpdate = true
      }

      // --- Mains & avant-bras FPS sculptés attachés à camera.matrixWorld ---
      const dYaw = THREE.MathUtils.clamp(motion.yaw - prevYawRef.current, -0.18, 0.18)
      const dPitch = THREE.MathUtils.clamp(pitchNow - prevPitchRef.current, -0.18, 0.18)
      prevYawRef.current = motion.yaw
      prevPitchRef.current = pitchNow

      const targetSwayX = THREE.MathUtils.clamp(-dYaw * 0.4, -0.026, 0.026)
      const targetSwayY = THREE.MathUtils.clamp(-dPitch * 0.3, -0.02, 0.02)
      const targetSwayRoll = THREE.MathUtils.clamp(dYaw * 0.5, -0.055, 0.055)
      swayYawRef.current = THREE.MathUtils.damp(swayYawRef.current, targetSwayX, 9, dt)
      swayPitchRef.current = THREE.MathUtils.damp(swayPitchRef.current, targetSwayY, 9, dt)
      swayRollRef.current = THREE.MathUtils.damp(swayRollRef.current, targetSwayRoll, 9, dt)

      const lookDownFade = smoothstep(-1.12, -0.76, pitchNow)
      const wakeHandsFade = isWakeUpView ? smoothstep(0.04, 0.24, wakeUpProgress) : 1
      const hideDuringVortex = collapsePhase === 'vortex' ? 0 : 1
      const fpsHandsVis = isFpsView && !teleportState ? lookDownFade * wakeHandsFade * hideDuringVortex : 0

      const interactAge = motion.interactAt > 0 ? (performance.now() - motion.interactAt) / 1000 : 99
      const interactPulse = interactAge < 0.46 ? Math.sin((interactAge / 0.46) * Math.PI) : 0

      const shiftAge =
        motion.chronoShiftAt > 0 ? (performance.now() - motion.chronoShiftAt) / 1000 : 99
      const shiftPulse = shiftAge >= 0 && shiftAge < 0.56 ? Math.sin((shiftAge / 0.56) * Math.PI) : 0
      const wakeScanPulse = isWakeUpView
        ? smoothstep(0.16, 0.42, wakeUpProgress) * (1 - smoothstep(0.72, 0.96, wakeUpProgress)) * 1.15
        : 0
      const respawnPulse = (motion.respawnPulse ?? 0) * 1.15
      const scannerLift = retroNow ? 0 : Math.max(shiftPulse, wakeScanPulse, respawnPulse)

      _camMat.copy(threeState.camera.matrixWorld)

      // Balancement organique figure-8 à la marche + respiration douce au repos
      const idleBreathY = Math.sin(t * 1.85) * 0.0045
      const idleBreathX = Math.cos(t * 0.92) * 0.0022
      const fig8X = Math.sin(phase) * 0.014 * walkBlend
      const fig8Y = Math.sin(phase * 2) * 0.0085 * walkBlend
      const walkStrideL = Math.sin(phase) * 0.025 * walkBlend
      const walkStrideR = -walkStrideL

      // Bras & main gauche (montre classique 2006 / Chrono-Scanner 2046)
      const lx = -0.265 + swayYawRef.current + fig8X + idleBreathX + scannerLift * 0.09
      const ly = -0.22 + swayPitchRef.current + fig8Y + idleBreathY + scannerLift * 0.085
      const lz = -0.45 + walkStrideL - scannerLift * 0.055
      const lPitch = 0.16 + Math.sin(phase) * 0.06 * walkBlend + scannerLift * 0.34
      const lYaw = -0.22 - scannerLift * 0.3
      const lRoll = -0.14 + swayRollRef.current - scannerLift * 0.38
      positionFpsArm(leftArm, _camMat, lx, ly, lz, lPitch, lYaw, lRoll, fpsHandsVis)

      // Bras & main droite (interaction naturelle sur [E] / clic)
      const rx = 0.272 + swayYawRef.current + fig8X - idleBreathX - interactPulse * 0.048
      const ry = -0.22 + swayPitchRef.current - fig8Y * 0.8 + idleBreathY + interactPulse * 0.05
      const rz = -0.45 + walkStrideR - interactPulse * 0.11
      const rPitch = 0.14 + Math.sin(phase + Math.PI) * 0.06 * walkBlend + interactPulse * 0.24
      const rYaw = 0.22 - interactPulse * 0.1
      const rRoll = 0.14 + swayRollRef.current
      positionFpsArm(rightArm, _camMat, rx, ry, rz, rPitch, rYaw, rRoll, fpsHandsVis)
    }

    return () => {
      syncRef.current = null
    }
  }, [motionRef, syncRef])

  return (
    <group
      ref={groupRef}
      name="archivist-player-body"
      userData={{ playerBodyStyle: isRetro2006 ? 'human-2006' : 'bionic-2046' }}
    >
      {/* Corps inférieur & torse (jeans/pull/baskets en 2006 <-> exosquelette en 2046) */}
      <instancedMesh
        ref={lowerBodyRef}
        args={[SHARED_BODY_GEO, assets.lowerBodyMat, BODY_PART_COUNT]}
        frustumCulled={false}
        raycast={noopRaycast}
        name="player-lower-body"
      />
      {/* Main & avant-bras gauche sculptés (humain + montre en 2006 <-> bionique + Chrono-Scanner en 2046) */}
      <mesh
        ref={leftArmRef}
        geometry={isRetro2006 ? assets.humanLeftGeo : assets.bionicLeftGeo}
        material={isRetro2006 ? assets.humanArmMat : assets.bionicArmMat}
        frustumCulled={false}
        raycast={noopRaycast}
        name="player-fps-left-arm"
      />
      {/* Main & avant-bras droit sculptés */}
      <mesh
        ref={rightArmRef}
        geometry={isRetro2006 ? assets.humanRightGeo : assets.bionicRightGeo}
        material={isRetro2006 ? assets.humanArmMat : assets.bionicArmMat}
        frustumCulled={false}
        raycast={noopRaycast}
        name="player-fps-right-arm"
      />
    </group>
  )
}
