import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'

const MOVE_SPEED = 4.6
const EYE_OFFSET_Y = 0.75
const INTERACT_DISTANCE = 10
const CINEMATIC_DURATION = 5.0
const CINEMATIC_START_FOV = 78
const DEFAULT_FOV = 60
const MOUSE_SENSITIVITY = 0.0022
const MAX_PITCH = 1.35 // ~±77° : empêche tout retournement / gimbal lock
const MAX_POINTER_DELTA = 120 // Ignore les pics aberrants du Pointer Lock Chromium

// Courbes 3D pré-allouées pour la cinématique d'introduction (zéro allocation par frame)
const CINEMATIC_POS_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 5.25, -3.6),
  new THREE.Vector3(4.6, 4.2, 1.8),
  new THREE.Vector3(2.0, 2.55, 6.0),
  new THREE.Vector3(0, 1.65, 8.2),
])

const CINEMATIC_LOOK_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.3, 0.35),
  new THREE.Vector3(0, 1.5, 0.1),
  new THREE.Vector3(0, 1.65, 0),
])

// Vecteurs réutilisés hors boucle (zéro allocation par frame)
const _forward = new THREE.Vector3()
const _right = new THREE.Vector3()
const _moveDir = new THREE.Vector3()
const _raycaster = new THREE.Raycaster()
const _centerNdc = new THREE.Vector2(0, 0)
const _cinPos = new THREE.Vector3()
const _cinLook = new THREE.Vector3()

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function PlayerController() {
  const bodyRef = useRef(null)
  const yawRef = useRef(0)
  const pitchRef = useRef(0)
  const cinematicTimeRef = useRef(0)
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  })

  const getThree = useThree((state) => state.get)
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const is404Open = useArchiveStore((state) => state.is404Open)
  const recenterNonce = useArchiveStore((state) => state.recenterNonce)
  const focusTarget = useArchiveStore((state) => state.focusTarget)

  // Force l'ordre de rotation Euler YXZ pour une caméra FPS sans gimbal lock
  useEffect(() => {
    const { camera } = getThree()
    camera.rotation.order = 'YXZ'
  }, [getThree])

  // Positionne la caméra haut sous la verrière étoilée (FOV 78°) avant la cinématique
  useEffect(() => {
    if (!hasEntered) {
      const { camera } = getThree()
      camera.rotation.order = 'YXZ'
      camera.fov = CINEMATIC_START_FOV
      camera.updateProjectionMatrix()
      CINEMATIC_POS_CURVE.getPoint(0, _cinPos)
      CINEMATIC_LOOK_CURVE.getPoint(0, _cinLook)
      camera.position.copy(_cinPos)
      camera.lookAt(_cinLook)
    }
  }, [hasEntered, getThree])

  // Réinitialise la cinématique au départ et aligne proprement yaw/pitch/FOV à l'arrivée
  useEffect(() => {
    const { camera } = getThree()
    if (isCinematicPlaying) {
      cinematicTimeRef.current = 0
      camera.fov = CINEMATIC_START_FOV
      camera.updateProjectionMatrix()
    } else if (hasEntered) {
      yawRef.current = 0
      pitchRef.current = 0
      camera.rotation.order = 'YXZ'
      camera.rotation.set(0, 0, 0)
      camera.fov = DEFAULT_FOV
      camera.updateProjectionMatrix()

      const body = bodyRef.current
      if (body) {
        const tr = body.translation()
        camera.position.set(tr.x, tr.y + EYE_OFFSET_Y, tr.z)
      } else {
        camera.position.set(0, 1.65, 8.2)
      }
    }
  }, [isCinematicPlaying, hasEntered, getThree])

  // Libère le pointeur dès qu'une modale s'ouvre
  useEffect(() => {
    if (
      (selectedExhibit ||
        isIndexOpen ||
        isEpilogueOpen ||
        isGuideOpen ||
        isIotOpen ||
        isCasinoOpen ||
        isLasergameOpen ||
        is404Open) &&
      document.pointerLockElement
    ) {
      document.exitPointerLock()
    }
  }, [
    selectedExhibit,
    isIndexOpen,
    isEpilogueOpen,
    isGuideOpen,
    isIotOpen,
    isCasinoOpen,
    isLasergameOpen,
    is404Open,
  ])

  // Guidage direct vers une archive tirée par la Roue du Destin
  useEffect(() => {
    if (!focusTarget?.exhibit) return
    const [ex, , ez] = focusTarget.exhibit.position
    // Se place à ~3.4 m devant le socle (côté centre de la salle) et oriente le regard vers l'œuvre
    let px = 0
    let pz = 3.6
    if (Math.abs(ex) > 0.5 || Math.abs(ez) > 0.5) {
      const len = Math.hypot(ex, ez) || 1
      px = ex - (ex / len) * 3.4
      pz = ez - (ez / len) * 3.4
    }
    const targetYaw = Math.atan2(-(ex - px), -(ez - pz))
    const { camera } = getThree()
    const body = bodyRef.current
    if (body) {
      body.setTranslation({ x: px, y: 1.15, z: pz }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    yawRef.current = targetYaw
    pitchRef.current = 0
    camera.rotation.order = 'YXZ'
    camera.rotation.set(0, targetYaw, 0)
    camera.position.set(px, 1.65, pz)
  }, [focusTarget, getThree])

  // Recentrage rapide demandé depuis l'index jury ou "Recommencer la visite"
  useEffect(() => {
    if (recenterNonce === 0) return
    const { camera } = getThree()
    const body = bodyRef.current
    if (body) {
      body.setTranslation({ x: 0, y: 1.15, z: 8.2 }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    yawRef.current = 0
    pitchRef.current = 0
    camera.rotation.order = 'YXZ'
    camera.rotation.set(0, 0, 0)
    camera.fov = DEFAULT_FOV
    camera.updateProjectionMatrix()
    camera.position.set(0, 1.65, 8.2)
  }, [recenterNonce, getThree])

  // Gestion Pointer Lock manuelle robuste (yawRef/pitchRef clampés + filtre de pics > 120px)
  useEffect(() => {
    const container = document.getElementById('museum-canvas-container')

    const applyLookDelta = (movementX, movementY) => {
      // Filtre les pics aberrants de Chromium lors du verrouillage Pointer Lock
      if (Math.abs(movementX) > MAX_POINTER_DELTA || Math.abs(movementY) > MAX_POINTER_DELTA) {
        return
      }
      yawRef.current -= movementX * MOUSE_SENSITIVITY
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - movementY * MOUSE_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      )
    }

    const isOverlayBlocking = (state) =>
      !state.hasEntered ||
      state.isCinematicPlaying ||
      state.selectedExhibit ||
      state.isIndexOpen ||
      state.isEpilogueOpen ||
      state.isGuideOpen ||
      state.isIotOpen ||
      state.isCasinoOpen ||
      state.isLasergameOpen ||
      state.is404Open

    const onContainerClick = () => {
      if (isOverlayBlocking(useArchiveStore.getState())) return
      if (!document.pointerLockElement && container?.requestPointerLock) {
        container.requestPointerLock()
      }
    }

    const onMouseMove = (event) => {
      if (!document.pointerLockElement) return
      if (isOverlayBlocking(useArchiveStore.getState())) return
      applyLookDelta(event.movementX || 0, event.movementY || 0)
    }

    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement)
      const state = useArchiveStore.getState()
      if (locked && isOverlayBlocking(state)) {
        document.exitPointerLock?.()
        return
      }
      state.setPointerLocked(locked)
      if (!locked) {
        state.setHoveredExhibit(null)
      }
    }

    // Hook de diagnostic uniquement en développement pour valider le clamp pitch & filtre pics en E2E
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      window.__CAMERA_DEBUG__ = {
        getState: () => {
          const { camera } = getThree()
          return {
            yaw: yawRef.current,
            pitch: pitchRef.current,
            order: camera.rotation.order,
            fov: camera.fov,
          }
        },
        applyLookDelta,
      }
    }

    container?.addEventListener('click', onContainerClick)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onPointerLockChange)

    return () => {
      container?.removeEventListener('click', onContainerClick)
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        delete window.__CAMERA_DEBUG__
      }
    }
  }, [getThree])

  // Gestion clavier ZQSD / WASD / Flèches + E (interaction) + Espace (passer cinématique)
  useEffect(() => {
    const mapCodeToKey = (code) => {
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          return 'forward'
        case 'KeyS':
        case 'ArrowDown':
          return 'backward'
        case 'KeyA':
        case 'ArrowLeft':
          return 'left'
        case 'KeyD':
        case 'ArrowRight':
          return 'right'
        default:
          return null
      }
    }

    const triggerCenterInteract = () => {
      const state = useArchiveStore.getState()
      if (
        !state.hasEntered ||
        state.isCinematicPlaying ||
        state.selectedExhibit ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.is404Open
      ) {
        return
      }

      const { camera, scene } = getThree()
      _raycaster.setFromCamera(_centerNdc, camera)
      _raycaster.far = INTERACT_DISTANCE
      const hits = _raycaster.intersectObjects(scene.children, true)
      const hitTarget = hits.find(
        (hit) =>
          hit.object?.userData?.exhibitData ||
          (state.isComplete && hit.object?.userData?.isMonolith),
      )

      if (hitTarget?.object?.userData?.exhibitData) {
        state.selectExhibit(hitTarget.object.userData.exhibitData)
      } else if (hitTarget?.object?.userData?.isMonolith && state.isComplete) {
        state.openEpilogue()
      }
    }

    const onKeyDown = (event) => {
      const state = useArchiveStore.getState()

      // Espace permet de passer instantanément la cinématique d'introduction
      if (state.isCinematicPlaying) {
        if (event.code === 'Space' || event.key === ' ') {
          event.preventDefault()
          state.finishCinematic()
        }
        return
      }

      if (
        !state.hasEntered ||
        state.selectedExhibit ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.is404Open
      ) {
        return
      }

      const key = mapCodeToKey(event.code)
      if (key) {
        keysRef.current[key] = true
      }
      if (event.code === 'KeyE') {
        triggerCenterInteract()
      }
    }

    const onKeyUp = (event) => {
      const key = mapCodeToKey(event.code)
      if (key) {
        keysRef.current[key] = false
      }
    }

    const onMouseDown = (event) => {
      if (event.button === 0 && document.pointerLockElement) {
        triggerCenterInteract()
      }
    }

    const onWindowBlur = () => {
      keysRef.current.forward = false
      keysRef.current.backward = false
      keysRef.current.left = false
      keysRef.current.right = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('blur', onWindowBlur)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [getThree])

  useFrame((threeState, delta) => {
    const { camera, scene } = threeState
    const body = bodyRef.current
    const state = useArchiveStore.getState()
    const {
      hasEntered: entered,
      isCinematicPlaying: cinematic,
      selectedExhibit: modalOpen,
      isIndexOpen: indexOpen,
      isEpilogueOpen: epilogueOpen,
      isGuideOpen: guideOpen,
      isIotOpen: iotOpen,
      isCasinoOpen: casinoOpen,
      isLasergameOpen: lasergameOpen,
      is404Open: error404Open,
      isComplete: complete,
      isPointerLocked,
      hoveredExhibit,
      setHoveredExhibit,
    } = state

    const dt = Math.min(delta, 0.05)

    // Phase 1 : Écran d'intro (caméra stationnaire sous la verrière étoilée)
    if (!entered) {
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }
      return
    }

    // Phase 2 : Cinématique Saut Temporel 2046 -> 2026 (5 s, FOV 78° -> 60°, zéro setState par frame)
    if (cinematic) {
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }

      cinematicTimeRef.current = Math.min(cinematicTimeRef.current + dt, CINEMATIC_DURATION)
      const rawT = cinematicTimeRef.current / CINEMATIC_DURATION
      const easedT = easeInOutCubic(rawT)

      CINEMATIC_POS_CURVE.getPoint(easedT, _cinPos)
      CINEMATIC_LOOK_CURVE.getPoint(easedT, _cinLook)

      camera.position.lerp(_cinPos, 1 - Math.exp(-10 * dt))
      camera.lookAt(_cinLook)

      // Transition douce du FOV de 78° à 60°
      const targetFov = THREE.MathUtils.lerp(CINEMATIC_START_FOV, DEFAULT_FOV, easedT)
      if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov = targetFov
        camera.updateProjectionMatrix()
      }

      if (rawT >= 1) {
        state.finishCinematic()
      }
      return
    }

    if (!body) return

    // Phase 3 : Exploration libre FPS avec rotation explicite YXZ (yawRef / pitchRef clampés)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = yawRef.current
    camera.rotation.x = pitchRef.current
    camera.rotation.z = 0

    const translation = body.translation()
    camera.position.set(translation.x, translation.y + EYE_OFFSET_Y, translation.z)

    if (
      modalOpen ||
      indexOpen ||
      epilogueOpen ||
      guideOpen ||
      iotOpen ||
      casinoOpen ||
      lasergameOpen ||
      error404Open
    ) {
      const vel = body.linvel()
      body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      return
    }

    // Calcule le déplacement horizontal aligné uniquement sur yawRef (jamais affecté par pitch)
    _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current))
    _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current))

    _moveDir.set(0, 0, 0)
    if (keysRef.current.forward) _moveDir.add(_forward)
    if (keysRef.current.backward) _moveDir.sub(_forward)
    if (keysRef.current.right) _moveDir.add(_right)
    if (keysRef.current.left) _moveDir.sub(_right)

    if (_moveDir.lengthSq() > 0) {
      _moveDir.normalize().multiplyScalar(MOVE_SPEED)
    }

    const currentVel = body.linvel()
    body.setLinvel({ x: _moveDir.x, y: currentVel.y, z: _moveDir.z }, true)

    // Détection légère de visée centrale en mode PointerLock (œuvres + monolithe final)
    if (isPointerLocked) {
      _raycaster.setFromCamera(_centerNdc, camera)
      _raycaster.far = INTERACT_DISTANCE
      const hits = _raycaster.intersectObjects(scene.children, true)
      const hitObj = hits.find(
        (hit) =>
          hit.object?.userData?.exhibitData ||
          (complete && hit.object?.userData?.isMonolith),
      )?.object
      const hitTarget = hitObj?.userData?.exhibitData ?? hitObj?.userData?.monolithData ?? null

      if ((hitTarget?.id ?? null) !== (hoveredExhibit?.id ?? null)) {
        setHoveredExhibit(hitTarget)
      }
    }
  })

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      colliders={false}
      mass={1}
      position={[0, 1.15, 8.2]}
      enabledRotations={[false, false, false]}
      linearDamping={4}
      name="player-capsule"
    >
      <CapsuleCollider args={[0.55, 0.35]} />
    </RigidBody>
  )
}
