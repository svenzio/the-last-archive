import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { CINEMATIC_TOTAL_DURATION, PROLOGUE_DURATION } from '../../data/cinematicActs'
import { PlayerBody } from './PlayerBody'

const MOVE_SPEED = 4.6
const EYE_OFFSET_Y = 0.75
const DEFAULT_FOV = 60
const TELEPORT_PEAK_FOV = 92
const TELEPORT_PEAK_SEC = 0.55
const TELEPORT_DURATION_SEC = 1.15
const CHRONO_SHIFT_FOV_SEC = 0.45
const CHRONO_SHIFT_PEAK_FOV = 74
const PORTAL_COOLDOWN_MS = 3000
const MOUSE_SENSITIVITY = 0.0022
const MAX_PITCH = 1.35 // ~±77° : empêche tout retournement / gimbal lock
const MAX_POINTER_DELTA = 120 // Ignore les pics aberrants du Pointer Lock Chromium
const INTERACT_DISTANCE = 10

// Trajectoire courbe 4 actes (35 s) pré-allouée hors boucle (zéro allocation par frame)
// Acte I (0-8s) : sous la verrière étoilée
const ACT1_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 5.25, -4.4),
  new THREE.Vector3(4.6, 4.75, -1.6),
  new THREE.Vector3(5.6, 4.1, 2.2),
])
const ACT1_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.4, 0.5),
  new THREE.Vector3(0, 1.6, 0),
])

// Acte II (8-18s) : travelling rasant au-dessus des 5 socles 2006-2046
const ACT2_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(5.6, 4.1, 2.2),
  new THREE.Vector3(3.6, 2.45, -3.4),
  new THREE.Vector3(-3.6, 2.45, -3.4),
  new THREE.Vector3(-4.2, 2.45, 3.0),
])
const ACT2_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.85, 0),
  new THREE.Vector3(-3.0, 1.75, -3.0),
  new THREE.Vector3(0, 1.75, -1.5),
])

// Acte III (18-27s) : zoom lent vers le Portail Nord et les conduits au sol
const ACT3_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-4.2, 2.45, 3.0),
  new THREE.Vector3(-1.3, 2.05, -2.5),
  new THREE.Vector3(0, 1.9, -5.6),
  new THREE.Vector3(0, 2.15, -2.6),
])
const ACT3_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.6, -6.0),
  new THREE.Vector3(0, 1.95, -10.2),
  new THREE.Vector3(0, 1.85, -10.2),
])

// Acte IV (27-35s) : orbite autour du corps 3D de l'Archiviste puis plongée dans ses yeux (1,65 m)
const ACT4_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 2.15, -2.6),
  new THREE.Vector3(2.3, 1.85, 6.1),
  new THREE.Vector3(1.5, 1.72, 9.1),
  new THREE.Vector3(0, 1.65, 8.2),
])
const ACT4_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.35, 8.2),
  new THREE.Vector3(0, 1.5, 8.2),
  new THREE.Vector3(0, 1.62, 3.5),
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
const _smoothedLook = new THREE.Vector3(0, 1.4, 0.5)

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function PlayerController() {
  const bodyRef = useRef(null)
  const bodySyncRef = useRef(null)
  const yawRef = useRef(0)
  const pitchRef = useRef(0)
  const cinematicTimeRef = useRef(0)
  const bobPhaseRef = useRef(0)
  const bobAmountRef = useRef(0)
  const appliedTeleportIdRef = useRef(null)
  const pendingTeleportRef = useRef(null)
  const portalCooldownUntilRef = useRef(0)
  const wasInSanctuaryRef = useRef(false)

  // Ref partagée avec PlayerBody (60 FPS, zéro setState)
  const playerMotionRef = useRef({
    x: 0,
    floorY: 0,
    z: 8.2,
    yaw: 0,
    pitch: 0,
    speed: 0,
    cinematicSec: 0,
    interactAt: 0,
    chronoShiftAt: 0,
    eraMode: '2046',
  })

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  })

  const clearKeys = () => {
    keysRef.current.forward = false
    keysRef.current.backward = false
    keysRef.current.left = false
    keysRef.current.right = false
  }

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
  const isForgeOpen = useArchiveStore((state) => state.isForgeOpen)
  const is404Open = useArchiveStore((state) => state.is404Open)
  const teleportState = useArchiveStore((state) => state.teleportState)
  const recenterNonce = useArchiveStore((state) => state.recenterNonce)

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
      camera.fov = 78
      camera.updateProjectionMatrix()
      ACT1_POS.getPoint(0, _cinPos)
      ACT1_LOOK.getPoint(0, _cinLook)
      _smoothedLook.copy(_cinLook)
      camera.position.copy(_cinPos)
      camera.lookAt(_cinLook)
    }
  }, [hasEntered, getThree])

  // Réinitialise la cinématique au départ et aligne proprement yaw/pitch/FOV à l'arrivée
  useEffect(() => {
    const { camera } = getThree()
    if (isCinematicPlaying) {
      cinematicTimeRef.current = 0
      ACT1_POS.getPoint(0, _cinPos)
      ACT1_LOOK.getPoint(0, _cinLook)
      _smoothedLook.copy(_cinLook)
      camera.position.copy(_cinPos)
      camera.lookAt(_cinLook)
      camera.fov = 78
      camera.updateProjectionMatrix()
      playerMotionRef.current.x = 0
      playerMotionRef.current.z = 8.2
      playerMotionRef.current.yaw = 0
      playerMotionRef.current.speed = 0
      playerMotionRef.current.cinematicSec = 0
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

  // Libère le pointeur à l'ouverture d'une modale et réinitialise toujours les touches à l'ouverture comme à la fermeture
  useEffect(() => {
    clearKeys()
    if (
      (selectedExhibit ||
        isIndexOpen ||
        isEpilogueOpen ||
        isGuideOpen ||
        isIotOpen ||
        isCasinoOpen ||
        isLasergameOpen ||
        isForgeOpen ||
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
    isForgeOpen,
    is404Open,
  ])

  // Gère le démarrage (reset touches) et la fin d'un Hyper-Saut (reset touches + fallback position + FOV 60°)
  useEffect(() => {
    clearKeys()
    if (teleportState) {
      pendingTeleportRef.current = teleportState
      return
    }

    const pending = pendingTeleportRef.current
    if (pending && appliedTeleportIdRef.current !== pending.id) {
      appliedTeleportIdRef.current = pending.id
      const body = bodyRef.current
      const [tx, ty, tz] = pending.targetPos
      if (body) {
        body.setTranslation({ x: tx, y: ty, z: tz }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
      yawRef.current = pending.targetYaw
      pitchRef.current = 0
      wasInSanctuaryRef.current = tz < -10.0
      const { camera } = getThree()
      camera.rotation.order = 'YXZ'
      camera.rotation.set(0, pending.targetYaw, 0)
      camera.position.set(tx, ty + EYE_OFFSET_Y, tz)
      camera.updateMatrixWorld()
    }
    pendingTeleportRef.current = null

    if (hasEntered && !isCinematicPlaying) {
      const { camera } = getThree()
      if (Math.abs(camera.fov - DEFAULT_FOV) > 0.01) {
        camera.fov = DEFAULT_FOV
        camera.updateProjectionMatrix()
      }
    }
  }, [teleportState, hasEntered, isCinematicPlaying, getThree])

  // Recentrage rapide demandé depuis l'index jury ou "Recommencer la visite"
  useEffect(() => {
    if (recenterNonce === 0) return
    clearKeys()
    const { camera } = getThree()
    const body = bodyRef.current
    if (body) {
      body.setTranslation({ x: 0, y: 1.15, z: 8.2 }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    yawRef.current = 0
    pitchRef.current = 0
    playerMotionRef.current.yaw = 0
    playerMotionRef.current.pitch = 0
    wasInSanctuaryRef.current = false
    if (!useArchiveStore.getState().isCinematicPlaying) {
      camera.rotation.order = 'YXZ'
      camera.rotation.set(0, 0, 0)
      camera.fov = DEFAULT_FOV
      camera.updateProjectionMatrix()
      camera.position.set(0, 1.65, 8.2)
      camera.updateMatrixWorld()
    }
  }, [recenterNonce, getThree])

  // Gestion Pointer Lock + fallback clic-gauche glissé (yawRef/pitchRef clampés + filtre pics > 120px)
  useEffect(() => {
    const container = document.getElementById('museum-canvas-container')

    const applyLookDelta = (movementX, movementY) => {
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
      !state.introDone ||
      state.isCinematicPlaying ||
      Boolean(state.teleportState) ||
      state.selectedExhibit ||
      state.isIndexOpen ||
      state.isEpilogueOpen ||
      state.isGuideOpen ||
      state.isIotOpen ||
      state.isCasinoOpen ||
      state.isLasergameOpen ||
      state.isForgeOpen ||
      state.is404Open

    let isDragging = false
    let dragMoved = false
    let lastClientX = 0
    let lastClientY = 0

    const onContainerPointerDown = (event) => {
      if (event.button !== 0) return
      if (document.pointerLockElement) return
      if (isOverlayBlocking(useArchiveStore.getState())) return
      isDragging = true
      dragMoved = false
      lastClientX = event.clientX
      lastClientY = event.clientY
    }

    const onContainerClick = () => {
      if (dragMoved) {
        dragMoved = false
        return
      }
      if (isOverlayBlocking(useArchiveStore.getState())) return
      if (!document.pointerLockElement && container?.requestPointerLock) {
        try {
          const maybePromise = container.requestPointerLock()
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {})
          }
        } catch {
          // Dégradation gracieuse : clic-glissé + ZQSD restent pleinement actifs
        }
      }
    }

    const onMouseMove = (event) => {
      if (isOverlayBlocking(useArchiveStore.getState())) {
        isDragging = false
        return
      }
      if (document.pointerLockElement) {
        applyLookDelta(event.movementX || 0, event.movementY || 0)
        return
      }
      if (isDragging) {
        const dx = event.clientX - lastClientX
        const dy = event.clientY - lastClientY
        lastClientX = event.clientX
        lastClientY = event.clientY
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          dragMoved = true
          applyLookDelta(dx * 1.15, dy * 1.15)
        }
      }
    }

    const onWindowMouseUp = () => {
      isDragging = false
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

    if (import.meta.env.DEV && typeof window !== 'undefined') {
      window.__CAMERA_DEBUG__ = {
        getState: () => {
          const { camera } = getThree()
          return {
            yaw: yawRef.current,
            pitch: pitchRef.current,
            order: camera.rotation.order,
            fov: camera.fov,
            pos: [camera.position.x, camera.position.y, camera.position.z],
          }
        },
        applyLookDelta,
      }
    }

    container?.addEventListener('mousedown', onContainerPointerDown)
    container?.addEventListener('click', onContainerClick)
    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onWindowMouseUp)
    document.addEventListener('pointerlockchange', onPointerLockChange)

    return () => {
      container?.removeEventListener('mousedown', onContainerPointerDown)
      container?.removeEventListener('click', onContainerClick)
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onWindowMouseUp)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        delete window.__CAMERA_DEBUG__
      }
    }
  }, [getThree])

  // Gestion clavier ZQSD / WASD / Flèches + E (interaction) + Skip infaillible capture:true (Espace / Échap)
  useEffect(() => {
    const mapEventToMoveKey = (event) => {
      switch (event.code) {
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
          break
      }
      const k = typeof event.key === 'string' ? event.key.toLowerCase() : ''
      if (k === 'z' || k === 'w') return 'forward'
      if (k === 's') return 'backward'
      if (k === 'q' || k === 'a') return 'left'
      if (k === 'd') return 'right'
      return null
    }

    const triggerCenterInteract = () => {
      const state = useArchiveStore.getState()
      if (
        !state.introDone ||
        state.isCinematicPlaying ||
        Boolean(state.teleportState) ||
        state.selectedExhibit ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.isLasergameOpen ||
        state.isForgeOpen ||
        state.is404Open
      ) {
        return
      }

      const { camera, scene } = getThree()
      camera.updateMatrixWorld()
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

      // Skip infaillible en capture:true pendant le Prologue et les 4 actes (Espace ou Échap)
      if (state.isCinematicPlaying) {
        if (
          event.code === 'Space' ||
          event.key === ' ' ||
          event.code === 'Escape' ||
          event.key === 'Escape'
        ) {
          event.preventDefault()
          event.stopPropagation()
          clearKeys()
          state.finishCinematic()
        }
        return
      }

      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }

      if (
        !state.introDone ||
        Boolean(state.teleportState) ||
        state.selectedExhibit ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.isLasergameOpen ||
        state.isForgeOpen ||
        state.is404Open
      ) {
        return
      }

      // Déplacement ZQSD / WASD / Flèches actif dès introDone === true (même sans Pointer Lock)
      const key = mapEventToMoveKey(event)
      if (key) {
        if (event.code.startsWith('Arrow')) {
          event.preventDefault()
        }
        keysRef.current[key] = true
      }
      if (event.code === 'KeyE' || event.key === 'e' || event.key === 'E') {
        playerMotionRef.current.interactAt = performance.now()
        triggerCenterInteract()
      }
    }

    const onKeyUp = (event) => {
      const key = mapEventToMoveKey(event)
      if (key) {
        keysRef.current[key] = false
      }
    }

    const onMouseDown = (event) => {
      if (event.button === 0 && document.pointerLockElement) {
        playerMotionRef.current.interactAt = performance.now()
        triggerCenterInteract()
      }
    }

    const onWindowBlur = () => {
      clearKeys()
    }

    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('visibilitychange', onWindowBlur)

    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('visibilitychange', onWindowBlur)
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
      isForgeOpen: forgeOpen,
      is404Open: error404Open,
      teleportState: activeTeleport,
      isComplete: complete,
      isPointerLocked,
      hoveredExhibit,
      setHoveredExhibit,
    } = state

    const dt = Math.min(delta, 0.05)

    const flushBodySync = () => {
      camera.updateMatrixWorld()
      bodySyncRef.current?.(threeState, dt)
    }

    // Phase 1 : Écran d'intro
    if (!entered) {
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }
      flushBodySync()
      return
    }

    // Phase 2 : Prologue 6 s + Cinématique multi-actes 35 s (zéro setState par frame)
    if (cinematic) {
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }

      cinematicTimeRef.current = Math.min(cinematicTimeRef.current + dt, CINEMATIC_TOTAL_DURATION)
      const sec = cinematicTimeRef.current
      const flySec = Math.max(0, sec - PROLOGUE_DURATION)
      playerMotionRef.current.cinematicSec = flySec
      playerMotionRef.current.x = 0
      playerMotionRef.current.z = 8.2
      playerMotionRef.current.floorY = 0
      playerMotionRef.current.yaw = 0
      playerMotionRef.current.pitch = 0
      playerMotionRef.current.speed = 0

      let targetFov = DEFAULT_FOV
      if (flySec < 8) {
        const u = easeInOut(flySec / 8)
        ACT1_POS.getPoint(u, _cinPos)
        ACT1_LOOK.getPoint(u, _cinLook)
        targetFov = THREE.MathUtils.lerp(78, 68, u)
      } else if (flySec < 18) {
        const u = easeInOut((flySec - 8) / 10)
        ACT2_POS.getPoint(u, _cinPos)
        ACT2_LOOK.getPoint(u, _cinLook)
        targetFov = THREE.MathUtils.lerp(68, 56, u)
      } else if (flySec < 27) {
        const u = easeInOut((flySec - 18) / 9)
        ACT3_POS.getPoint(u, _cinPos)
        ACT3_LOOK.getPoint(u, _cinLook)
        targetFov = THREE.MathUtils.lerp(56, 52, u)
      } else {
        const u = easeInOut((flySec - 27) / 8)
        ACT4_POS.getPoint(u, _cinPos)
        ACT4_LOOK.getPoint(u, _cinLook)
        targetFov = THREE.MathUtils.lerp(52, DEFAULT_FOV, u)
      }

      const smoothAlpha = 1 - Math.exp(-5.5 * dt)
      camera.position.lerp(_cinPos, smoothAlpha)
      _smoothedLook.lerp(_cinLook, smoothAlpha)
      camera.lookAt(_smoothedLook)

      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, smoothAlpha)
        camera.updateProjectionMatrix()
      }

      flushBodySync()

      if (sec >= CINEMATIC_TOTAL_DURATION) {
        state.finishCinematic()
      }
      return
    }

    if (!body) {
      flushBodySync()
      return
    }

    // Phase 2b : Hyper-Saut Temporel (FOV 60° -> 92° -> 60°, téléportation exacte au pic 0,55 s)
    if (activeTeleport) {
      const vel = body.linvel()
      body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      bobAmountRef.current = 0

      const elapsed = Math.max(0, (performance.now() - activeTeleport.startedAt) / 1000)

      // Courbe FOV dynamique fluide (60° -> 92° au pic -> retour 60°)
      let targetFov = DEFAULT_FOV
      if (elapsed <= TELEPORT_PEAK_SEC) {
        const u = Math.min(1, elapsed / TELEPORT_PEAK_SEC)
        targetFov = THREE.MathUtils.lerp(DEFAULT_FOV, TELEPORT_PEAK_FOV, u * u)
      } else {
        const u = Math.min(
          1,
          (elapsed - TELEPORT_PEAK_SEC) / (TELEPORT_DURATION_SEC - TELEPORT_PEAK_SEC),
        )
        targetFov = THREE.MathUtils.lerp(TELEPORT_PEAK_FOV, DEFAULT_FOV, 1 - Math.pow(1 - u, 2))
      }
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = targetFov
        camera.updateProjectionMatrix()
      }

      // Téléportation physique du joueur et de PlayerBody au pic lumineux (0,55 s)
      if (elapsed >= TELEPORT_PEAK_SEC && appliedTeleportIdRef.current !== activeTeleport.id) {
        appliedTeleportIdRef.current = activeTeleport.id
        const [tx, ty, tz] = activeTeleport.targetPos
        body.setTranslation({ x: tx, y: ty, z: tz }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        yawRef.current = activeTeleport.targetYaw
        pitchRef.current = 0
        wasInSanctuaryRef.current = tz < -10.0
      }

      const tr = body.translation()
      camera.rotation.order = 'YXZ'
      camera.rotation.y = yawRef.current
      camera.rotation.x = pitchRef.current
      camera.rotation.z = 0
      camera.position.set(tr.x, tr.y + EYE_OFFSET_Y, tr.z)

      playerMotionRef.current.x = tr.x
      playerMotionRef.current.z = tr.z
      playerMotionRef.current.floorY = Math.max(0, tr.y - 0.9)
      playerMotionRef.current.yaw = yawRef.current
      playerMotionRef.current.pitch = pitchRef.current
      playerMotionRef.current.speed = 0
      flushBodySync()
      return
    }

    // Phase 3 : Exploration libre Full-Body FPS (YXZ clampé + head-bobbing subtil)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = yawRef.current
    camera.rotation.x = pitchRef.current
    camera.rotation.z = 0

    const translation = body.translation()
    const isBlocked =
      modalOpen ||
      indexOpen ||
      epilogueOpen ||
      guideOpen ||
      iotOpen ||
      casinoOpen ||
      lasergameOpen ||
      forgeOpen ||
      error404Open

    if (isBlocked) {
      const vel = body.linvel()
      body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      bobAmountRef.current = THREE.MathUtils.damp(bobAmountRef.current, 0, 8, dt)
      camera.position.set(translation.x, translation.y + EYE_OFFSET_Y, translation.z)
      playerMotionRef.current.x = translation.x
      playerMotionRef.current.z = translation.z
      playerMotionRef.current.floorY = Math.max(0, translation.y - 0.9)
      playerMotionRef.current.yaw = yawRef.current
      playerMotionRef.current.pitch = pitchRef.current
      playerMotionRef.current.speed = 0
      flushBodySync()
      return
    }

    // Calcule le déplacement horizontal aligné sur yawRef
    _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current))
    _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current))

    _moveDir.set(0, 0, 0)
    if (keysRef.current.forward) _moveDir.add(_forward)
    if (keysRef.current.backward) _moveDir.sub(_forward)
    if (keysRef.current.right) _moveDir.add(_right)
    if (keysRef.current.left) _moveDir.sub(_right)

    let horizSpeed = 0
    if (_moveDir.lengthSq() > 0) {
      _moveDir.normalize().multiplyScalar(MOVE_SPEED)
      horizSpeed = MOVE_SPEED
      bobPhaseRef.current += dt * 9.5
      bobAmountRef.current = THREE.MathUtils.damp(bobAmountRef.current, 1, 7, dt)
      body.wakeUp?.()
    } else {
      bobAmountRef.current = THREE.MathUtils.damp(bobAmountRef.current, 0, 8, dt)
    }

    const currentVel = body.linvel()
    body.setLinvel({ x: _moveDir.x, y: currentVel.y, z: _moveDir.z }, true)

    // Impulsion FOV rapide (0,45 s) lors d'un CHRONO-SHIFT 2026 <-> 2046
    const shiftAge = state.chronoShiftAt > 0 ? (performance.now() - state.chronoShiftAt) / 1000 : 99
    let desiredFov = DEFAULT_FOV
    if (shiftAge >= 0 && shiftAge < CHRONO_SHIFT_FOV_SEC) {
      const pulse = Math.sin((shiftAge / CHRONO_SHIFT_FOV_SEC) * Math.PI)
      desiredFov = DEFAULT_FOV + (CHRONO_SHIFT_PEAK_FOV - DEFAULT_FOV) * pulse
    }
    if (Math.abs(camera.fov - desiredFov) > 0.02) {
      camera.fov = desiredFov
      camera.updateProjectionMatrix()
    }

    const headBobY = Math.sin(bobPhaseRef.current) * 0.024 * bobAmountRef.current
    camera.position.set(translation.x, translation.y + EYE_OFFSET_Y + headBobY, translation.z)

    // Alimente PlayerBody puis synchronise ses matrices SUR la matrice monde finale de camera (zéro saccade)
    playerMotionRef.current.x = translation.x
    playerMotionRef.current.z = translation.z
    playerMotionRef.current.floorY = Math.max(0, translation.y - 0.9)
    playerMotionRef.current.yaw = yawRef.current
    playerMotionRef.current.pitch = pitchRef.current
    playerMotionRef.current.speed = horizSpeed
    playerMotionRef.current.chronoShiftAt = state.chronoShiftAt
    playerMotionRef.current.eraMode = state.eraMode
    flushBodySync()

    // Déclencheur bidirectionnel du Portail Nord (5/5) vers/depuis le Sanctuaire (cooldown 3 s)
    if (complete && Math.abs(translation.x) < 1.75) {
      const nowMs = performance.now()
      if (nowMs >= portalCooldownUntilRef.current) {
        if (!wasInSanctuaryRef.current && translation.z < -9.55) {
          portalCooldownUntilRef.current = nowMs + PORTAL_COOLDOWN_MS
          wasInSanctuaryRef.current = true
          state.startTeleport({
            destinationLabel: 'SANCTUAIRE DE SYNTHÈSE 2046',
            targetPos: [0, 1.15, -11.3],
            targetYaw: 0,
          })
          return
        }
        if (wasInSanctuaryRef.current && translation.z > -10.35) {
          portalCooldownUntilRef.current = nowMs + PORTAL_COOLDOWN_MS
          wasInSanctuaryRef.current = false
          state.startTeleport({
            destinationLabel: 'GALERIE PRINCIPALE · 2006–2046',
            targetPos: [0, 1.15, -7.8],
            targetYaw: Math.PI,
          })
          return
        }
      }
    }

    // Détection légère de visée centrale en mode PointerLock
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
    <>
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
        <CapsuleCollider args={[0.55, 0.35]} friction={0} />
      </RigidBody>

      <PlayerBody motionRef={playerMotionRef} syncRef={bodySyncRef} />
    </>
  )
}
