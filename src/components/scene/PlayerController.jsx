import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import { CINEMATIC_TOTAL_DURATION, WAKEUP_START_SEC } from '../../data/cinematicActs'
import { soundEngine } from '../../audio/soundEngine'
import { narratorEngine } from '../../ai/narratorEngine'
import {
  BLACK_HOLE_Z,
  COLLAPSE_TRIGGER_Z,
  GALLERY_LENGTH,
  HALF_LENGTH,
  PLAYER_SPAWN_EYE_Y,
  PLAYER_SPAWN_Y,
  PLAYER_SPAWN_Z,
  PORTAL_CROSS_Z,
  PORTAL_HALF_W,
  SANCTUARY_ENTER_POS,
  SANCTUARY_EXIT_POS,
  WORLD_MAX_ABS_X,
  WORLD_MAX_Z,
  WORLD_MIN_Z,
} from '../../constants/museumLayout'
import { PlayerBody } from './PlayerBody'
import { playerPose, renderMetrics } from './playerPoseBridge'

const MOVE_SPEED = 4.6
const EYE_OFFSET_Y = 0.75
const DEFAULT_FOV = 60
const TELEPORT_PEAK_FOV = 92
const TELEPORT_PEAK_SEC = 0.55
const TELEPORT_DURATION_SEC = 1.15
const CHRONO_SHIFT_FOV_SEC = 0.45
const CHRONO_SHIFT_PEAK_FOV = 74
const COLLAPSE_ALERT_END = 3.0
const COLLAPSE_BLACKHOLE_END = 6.5
const COLLAPSE_VORTEX_END = 9.5
const COLLAPSE_TOTAL_SEC = 11.5
const COLLAPSE_PEAK_FOV = 105
const PORTAL_COOLDOWN_MS = 3000
const MOUSE_SENSITIVITY = 0.0022
const DRAG_LOOK_SENSITIVITY = 1.2
const DRAG_THRESHOLD_PX = 5
const FOOTSTEP_INTERVAL_SEC = 0.46
const MAX_PITCH = 1.35 // ~±77° : empêche tout retournement / gimbal lock
const MAX_POINTER_DELTA = 120 // Ignore les pics aberrants du Pointer Lock Chromium
const INTERACT_DISTANCE = 10

// Point de vue architectural d'arrière-plan sur l'écran d'accueil avant d'entrer
const INTRO_BACKDROP_POS = new THREE.Vector3(0, 5.8, -5.0)
const INTRO_BACKDROP_LOOK = new THREE.Vector3(0, 2.2, 2.0)
const BLACK_HOLE_CENTER = new THREE.Vector3(0, 2.4, BLACK_HOLE_Z)

// Vecteurs réutilisés hors boucle (zéro allocation par frame)
const _forward = new THREE.Vector3()
const _right = new THREE.Vector3()
const _moveDir = new THREE.Vector3()
const _raycaster = new THREE.Raycaster()
const _centerNdc = new THREE.Vector2(0, 0)
const _bhStartPos = new THREE.Vector3(0, 1.9, COLLAPSE_TRIGGER_Z)

function smoothstep(e0, e1, x) {
  const u = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1)
  return u * u * (3 - 2 * u)
}

export function PlayerController() {
  const bodyRef = useRef(null)
  const bodySyncRef = useRef(null)
  const yawRef = useRef(0)
  const pitchRef = useRef(0)
  const bobPhaseRef = useRef(0)
  const bobAmountRef = useRef(0)
  const footstepTimerRef = useRef(0.34)
  const appliedTeleportIdRef = useRef(null)
  const pendingTeleportRef = useRef(null)
  const portalCooldownUntilRef = useRef(0)
  const wasInSanctuaryRef = useRef(false)
  const collapseInitRef = useRef(0)
  const appliedForcePlacementIdRef = useRef(null)
  const bhStartCapturedRef = useRef(false)
  const vortexRespawnedRef = useRef(false)

  // Ref partagée avec PlayerBody (60 FPS, zéro setState)
  const playerMotionRef = useRef({
    x: 0,
    floorY: 0,
    z: PLAYER_SPAWN_Z,
    yaw: 0,
    pitch: 0,
    speed: 0,
    wakeUpProgress: 0,
    respawnPulse: 0,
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
  const introDone = useArchiveStore((state) => state.introDone)
  const isCinematicPlaying = useArchiveStore((state) => state.isCinematicPlaying)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const collapseForcePlacement = useArchiveStore((state) => state.collapseForcePlacement)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const isCasinoOpen = useArchiveStore((state) => state.isCasinoOpen)
  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const isForgeOpen = useArchiveStore((state) => state.isForgeOpen)
  const greenSkillOpen = useArchiveStore((state) => state.greenSkillOpen)
  const modeMenuOpen = useArchiveStore((state) => state.modeMenuOpen)
  const portalQuizOpen = useArchiveStore((state) => state.portalQuizOpen)
  const tutorialOpen = useArchiveStore((state) => state.tutorialOpen)
  const relief2026Open = useArchiveStore((state) => state.relief2026Open)
  const ending2006Open = useArchiveStore((state) => state.ending2006Open)
  const is404Open = useArchiveStore((state) => state.is404Open)
  const teleportState = useArchiveStore((state) => state.teleportState)
  const recenterNonce = useArchiveStore((state) => state.recenterNonce)

  // Force l'ordre de rotation Euler YXZ + active la couche 1 + expose gl pour le moniteur Éco-Tech [G]
  useEffect(() => {
    const { camera, gl } = getThree()
    camera.rotation.order = 'YXZ'
    camera.layers.enable(1)
    renderMetrics.gl = gl
    return () => {
      if (renderMetrics.gl === gl) renderMetrics.gl = null
    }
  }, [getThree])

  // Positionne la caméra haut sous la verrière étoilée (FOV 74°) avant d'entrer
  useEffect(() => {
    if (!hasEntered) {
      const { camera } = getThree()
      camera.rotation.order = 'YXZ'
      camera.fov = 74
      camera.updateProjectionMatrix()
      camera.position.copy(INTRO_BACKDROP_POS)
      camera.lookAt(INTRO_BACKDROP_LOOK)
    }
  }, [hasEntered, getThree])

  // Prépare la caméra dans les yeux de l'Archiviste pour le réveil (Scène 4) et la sortie sans coupure
  useEffect(() => {
    const { camera } = getThree()
    if (isCinematicPlaying) {
      yawRef.current = 0
      pitchRef.current = 0
      camera.rotation.order = 'YXZ'
      camera.rotation.set(-0.14, 0, 0)
      camera.fov = 66
      camera.updateProjectionMatrix()

      const body = bodyRef.current
      if (body) {
        const tr = body.translation()
        camera.position.set(tr.x, tr.y + EYE_OFFSET_Y, tr.z)
      } else {
        camera.position.set(0, PLAYER_SPAWN_EYE_Y, PLAYER_SPAWN_Z)
      }

      playerMotionRef.current.x = 0
      playerMotionRef.current.z = PLAYER_SPAWN_Z
      playerMotionRef.current.yaw = 0
      playerMotionRef.current.pitch = -0.14
      playerMotionRef.current.speed = 0
      playerMotionRef.current.wakeUpProgress = 0
    } else if (hasEntered) {
      yawRef.current = 0
      pitchRef.current = 0
      camera.up.set(0, 1, 0)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(0, 0, 0)
      camera.fov = DEFAULT_FOV
      camera.updateProjectionMatrix()
      playerMotionRef.current.wakeUpProgress = 0

      const body = bodyRef.current
      if (body) {
        const tr = body.translation()
        camera.position.set(tr.x, tr.y + EYE_OFFSET_Y, tr.z)
      } else {
        camera.position.set(0, PLAYER_SPAWN_EYE_Y, PLAYER_SPAWN_Z)
      }
      camera.updateMatrixWorld()
    }
  }, [isCinematicPlaying, hasEntered, getThree])

  // Libère le pointeur à l'ouverture d'une modale 2D (les hologrammes 3D 2046 laissent la vue 3D libre !)
  const isRetro2DModalOpen = Boolean(selectedExhibit && selectedExhibit.era === '2006')
  useEffect(() => {
    clearKeys()
    if (
      (!introDone ||
        collapsePhase !== 'idle' ||
        ending2006Open ||
        isRetro2DModalOpen ||
        isIndexOpen ||
        isEpilogueOpen ||
        isGuideOpen ||
        isIotOpen ||
        isCasinoOpen ||
        isLasergameOpen ||
        isForgeOpen ||
        greenSkillOpen ||
        modeMenuOpen ||
        portalQuizOpen ||
        tutorialOpen ||
        relief2026Open ||
        is404Open) &&
      document.pointerLockElement
    ) {
      document.exitPointerLock()
    }
  }, [
    introDone,
    isCinematicPlaying,
    collapsePhase,
    ending2006Open,
    relief2026Open,
    isRetro2DModalOpen,
    isIndexOpen,
    isEpilogueOpen,
    isGuideOpen,
    isIotOpen,
    isCasinoOpen,
    isLasergameOpen,
    isForgeOpen,
    greenSkillOpen,
    modeMenuOpen,
    portalQuizOpen,
    tutorialOpen,
    is404Open,
  ])

  // Placement immédiat en Salle 2 sur demande démo Jury (triggerRoom2Collapse(true))
  useEffect(() => {
    if (!collapseForcePlacement || appliedForcePlacementIdRef.current === collapseForcePlacement.id) {
      return
    }
    appliedForcePlacementIdRef.current = collapseForcePlacement.id
    clearKeys()
    if (document.pointerLockElement) {
      document.exitPointerLock?.()
    }

    const [px, py, pz] = collapseForcePlacement.pos
    const [lx, ly, lz] = collapseForcePlacement.lookAt
    const dx = lx - px
    const dy = ly - py
    const dz = lz - pz
    const targetYaw = Math.atan2(-dx, -dz)
    const targetPitch = THREE.MathUtils.clamp(
      Math.atan2(dy, Math.hypot(dx, dz) || 1),
      -MAX_PITCH,
      MAX_PITCH,
    )

    const body = bodyRef.current
    if (body) {
      body.setTranslation({ x: px, y: Math.max(0.95, py - EYE_OFFSET_Y), z: pz }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    yawRef.current = targetYaw
    pitchRef.current = targetPitch
    wasInSanctuaryRef.current = true
    _bhStartPos.set(px, py, pz)
    bhStartCapturedRef.current = true

    const threeState = getThree()
    const { camera } = threeState
    camera.rotation.order = 'YXZ'
    camera.rotation.set(targetPitch, targetYaw, 0)
    camera.position.set(px, py, pz)
    camera.fov = DEFAULT_FOV
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    playerMotionRef.current.x = px
    playerMotionRef.current.z = pz
    playerMotionRef.current.floorY = 0
    playerMotionRef.current.yaw = targetYaw
    playerMotionRef.current.pitch = targetPitch
    playerMotionRef.current.speed = 0
    bodySyncRef.current?.(threeState, 0.016)
  }, [collapseForcePlacement, getThree])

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
      wasInSanctuaryRef.current = tz < -HALF_LENGTH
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
      body.setTranslation({ x: 0, y: PLAYER_SPAWN_Y, z: PLAYER_SPAWN_Z }, true)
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
      camera.position.set(0, PLAYER_SPAWN_EYE_Y, PLAYER_SPAWN_Z)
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
      (state.collapsePhase !== 'idle' && state.collapsePhase !== 'alert') ||
      Boolean(state.selectedExhibit && state.selectedExhibit.era === '2006') ||
      state.isIndexOpen ||
      state.isEpilogueOpen ||
      state.isGuideOpen ||
      state.isIotOpen ||
      state.isCasinoOpen ||
      state.isLasergameOpen ||
      state.isForgeOpen ||
      state.greenSkillOpen ||
      state.modeMenuOpen ||
      state.portalQuizOpen ||
      state.tutorialOpen ||
      state.relief2026Open ||
      state.is404Open

    let isDragging = false
    let dragMoved = false
    let dragDist = 0
    let activePointerId = null
    let lastClientX = 0
    let lastClientY = 0
    let suppressNextClickUntil = 0

    const endDrag = () => {
      if (isDragging && dragMoved) {
        suppressNextClickUntil = performance.now() + 180
      }
      isDragging = false
      activePointerId = null
      container?.classList.remove('is-dragging-view')
    }

    const onContainerPointerDown = (event) => {
      if (event.button !== 0) return
      if (document.pointerLockElement) return
      if (isOverlayBlocking(useArchiveStore.getState())) return
      isDragging = true
      dragMoved = false
      dragDist = 0
      activePointerId = event.pointerId ?? null
      lastClientX = event.clientX
      lastClientY = event.clientY
    }

    // Bloque en capture uniquement le clic synthétique issu d'un vrai glisser (>= 5 px) pour ne jamais ouvrir un stand par accident
    const onContainerClickCapture = (event) => {
      if (dragMoved || performance.now() < suppressNextClickUntil) {
        dragMoved = false
        suppressNextClickUntil = 0
        event.stopPropagation()
        event.preventDefault()
      }
    }

    const onContainerClick = () => {
      if (dragMoved || performance.now() < suppressNextClickUntil) {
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

    const onPointerMove = (event) => {
      if (isOverlayBlocking(useArchiveStore.getState())) {
        endDrag()
        return
      }
      if (document.pointerLockElement) {
        applyLookDelta(event.movementX || 0, event.movementY || 0)
        return
      }
      if (isDragging) {
        if (activePointerId !== null && event.pointerId != null && event.pointerId !== activePointerId) {
          return
        }
        if (typeof event.buttons === 'number' && (event.buttons & 1) === 0) {
          endDrag()
          return
        }
        const dx = event.clientX - lastClientX
        const dy = event.clientY - lastClientY
        lastClientX = event.clientX
        lastClientY = event.clientY
        dragDist += Math.hypot(dx, dy)
        if (dragDist >= DRAG_THRESHOLD_PX) {
          if (!dragMoved) {
            dragMoved = true
            container?.classList.add('is-dragging-view')
          }
          applyLookDelta(dx * DRAG_LOOK_SENSITIVITY, dy * DRAG_LOOK_SENSITIVITY)
        }
      }
    }

    const onWindowPointerUp = () => {
      endDrag()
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
        getRenderStats: () => {
          const { gl } = getThree()
          return {
            calls: gl.info.render.calls,
            geometries: gl.info.memory.geometries,
          }
        },
        getSceneMetrics: () => {
          const { scene } = getThree()
          const visitorsGroup = scene.getObjectByName('museum-visitors-3d')
          const adjVisitorsGroup = scene.getObjectByName('adjacent-museum-visitors-3d')
          const monumentsGroup = scene.getObjectByName('grand-museum-monuments')
          const adjMonumentsGroup = scene.getObjectByName('adjacent-museum-monuments')
          const playerBodyGroup = scene.getObjectByName('archivist-player-body')
          const retroGroup = scene.getObjectByName('retro-exhibits-2006')
          const holo3D = scene.getObjectByName('exhibit-holo-3d-display')
          const northPreview = scene.getObjectByName('north-portal-era-preview')
          const exteriorWorld = scene.getObjectByName('museum-exterior-world')
          const cones = scene.getObjectByName('instanced-projection-cones')
          const rings = scene.getObjectByName('instanced-architectural-rings')
          return {
            hasVisitors: Boolean(visitorsGroup && visitorsGroup.visible),
            visitorMeshCount: visitorsGroup ? visitorsGroup.children.length : 0,
            visitorStyle: visitorsGroup?.userData?.visitorStyle ?? null,
            adjacentVisitorStyle: adjVisitorsGroup?.userData?.visitorStyle ?? null,
            hasAdjacentVisitors: Boolean(adjVisitorsGroup && adjVisitorsGroup.visible && northPreview?.visible),
            hasGrandMonuments: Boolean(monumentsGroup && monumentsGroup.visible),
            monumentEra: monumentsGroup?.userData?.monumentEra ?? null,
            hasAdjacentMonuments: Boolean(adjMonumentsGroup && adjMonumentsGroup.visible && northPreview?.visible),
            playerBodyStyle: playerBodyGroup?.userData?.playerBodyStyle ?? null,
            hasActiveHolo3D: Boolean(holo3D && holo3D.visible),
            holo3DExhibitId: holo3D?.userData?.holoExhibitId ?? null,
            hasNorthPortalPreview: Boolean(northPreview && northPreview.visible),
            hasExteriorWorld: Boolean(exteriorWorld && exteriorWorld.visible),
            exteriorEra: exteriorWorld?.userData?.exteriorEra ?? null,
            hasRetroExhibits: Boolean(retroGroup && retroGroup.visible),
            sciFiConesVisible: Boolean(cones && cones.visible),
            sciFiRingsVisible: Boolean(rings && rings.visible),
          }
        },
        setDebugPose: (px, py, pz, targetYaw, targetPitch = 0) => {
          const { camera } = getThree()
          const body = bodyRef.current
          if (body) {
            body.setTranslation({ x: px, y: Math.max(0.95, py - EYE_OFFSET_Y), z: pz }, true)
            body.setLinvel({ x: 0, y: 0, z: 0 }, true)
          }
          yawRef.current = targetYaw
          pitchRef.current = THREE.MathUtils.clamp(targetPitch, -MAX_PITCH, MAX_PITCH)
          camera.rotation.order = 'YXZ'
          camera.position.set(px, py, pz)
          camera.rotation.set(pitchRef.current, yawRef.current, 0)
          camera.updateMatrixWorld()
          playerPose.x = px
          playerPose.z = pz
          playerPose.yaw = yawRef.current
        },
        applyLookDelta,
      }
    }

    container?.addEventListener('pointerdown', onContainerPointerDown)
    container?.addEventListener('click', onContainerClickCapture, true)
    container?.addEventListener('click', onContainerClick)
    document.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onWindowPointerUp)
    window.addEventListener('pointercancel', onWindowPointerUp)
    window.addEventListener('blur', onWindowPointerUp)
    document.addEventListener('pointerlockchange', onPointerLockChange)

    return () => {
      container?.classList.remove('is-dragging-view')
      container?.removeEventListener('pointerdown', onContainerPointerDown)
      container?.removeEventListener('click', onContainerClickCapture, true)
      container?.removeEventListener('click', onContainerClick)
      document.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onWindowPointerUp)
      window.removeEventListener('pointercancel', onWindowPointerUp)
      window.removeEventListener('blur', onWindowPointerUp)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        delete window.__CAMERA_DEBUG__
      }
    }
  }, [getThree])

  // Gestion clavier ZQSD / WASD / Flèches + E (interaction) + Skip infaillible capture:true (Espace / Échap)
  useEffect(() => {
    const mapEventToMoveKey = (event) => {
      if (event.code === 'KeyQ') return null // Réservé au raccourci QCM Porte Nord [Q]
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
      if (k === 'a') return 'left'
      if (k === 'd') return 'right'
      return null
    }

    const triggerCenterInteract = () => {
      const state = useArchiveStore.getState()
      if (
        !state.introDone ||
        state.isCinematicPlaying ||
        Boolean(state.teleportState) ||
        Boolean(state.selectedExhibit && state.selectedExhibit.era === '2006') ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.isLasergameOpen ||
        state.isForgeOpen ||
        state.modeMenuOpen ||
        state.portalQuizOpen ||
        state.tutorialOpen ||
        state.relief2026Open ||
        state.ending2006Open ||
        state.is404Open
      ) {
        return
      }

      const { camera, scene } = getThree()
      camera.updateMatrixWorld()
      _raycaster.setFromCamera(_centerNdc, camera)
      _raycaster.far = INTERACT_DISTANCE
      const hits = _raycaster.intersectObjects(scene.children, true)
      const resolveHitExhibit = (hit) => {
        if (!hit?.object?.userData) return null
        if (hit.object.userData.exhibitData) return hit.object.userData.exhibitData
        if (
          Array.isArray(hit.object.userData.atlasExhibits) &&
          typeof hit.instanceId === 'number'
        ) {
          return hit.object.userData.atlasExhibits[hit.instanceId] || null
        }
        return null
      }

      const hitTarget = hits.find(
        (hit) =>
          Boolean(resolveHitExhibit(hit)) ||
          (!state.portalUnlocked && hit.object?.userData?.isLockedPortal) ||
          ((state.portalUnlocked || state.isComplete) && hit.object?.userData?.isMonolith),
      )

      const hitExhibit = resolveHitExhibit(hitTarget)
      if (hitExhibit) {
        state.selectExhibit(hitExhibit)
      } else if (hitTarget?.object?.userData?.isLockedPortal && !state.portalUnlocked) {
        state.openPortalQuiz()
      } else if (
        hitTarget?.object?.userData?.isMonolith &&
        (state.portalUnlocked || state.isComplete)
      ) {
        if (state.storyCompleted || state.gameMode === 'free') {
          state.triggerEnding2006()
        } else {
          state.openEpilogue()
        }
      } else if (!state.portalUnlocked && state.gameMode === 'story' && bodyRef.current) {
        // Proximité directe devant la Grande Arche Nord verrouillée en Mode Histoire -> ouvre le QCM
        const tr = bodyRef.current.translation()
        if (tr.z < -HALF_LENGTH + 3.2 && Math.abs(tr.x) < PORTAL_HALF_W + 1.2) {
          state.openPortalQuiz()
        }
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

      // Skip d'urgence de la séquence catastrophe Salle 2 via Échap
      if (state.collapsePhase !== 'idle') {
        if (event.code === 'Escape' || event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          clearKeys()
          state.completeCollapseRespawn()
          return
        }
        if (state.collapsePhase !== 'alert') {
          return
        }
      }

      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }

      // Ferme l'hologramme 3D projeté au-dessus d'un modèle 2046 avec Échap
      if (
        (event.code === 'Escape' || event.key === 'Escape') &&
        state.selectedExhibit &&
        state.selectedExhibit.era !== '2006'
      ) {
        event.preventDefault()
        narratorEngine.stop()
        state.clearSelectedExhibit()
        return
      }

      if (
        !state.introDone ||
        Boolean(state.teleportState) ||
        state.ending2006Open ||
        Boolean(state.selectedExhibit && state.selectedExhibit.era === '2006') ||
        state.isIndexOpen ||
        state.isEpilogueOpen ||
        state.isGuideOpen ||
        state.isIotOpen ||
        state.isCasinoOpen ||
        state.isLasergameOpen ||
        state.isForgeOpen ||
        state.modeMenuOpen ||
        state.portalQuizOpen ||
        state.tutorialOpen ||
        state.relief2026Open ||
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
        if (!state.tutorialHintDismissed) {
          state.dismissTutorialHint()
        }
      }
      if (
        state.collapsePhase === 'idle' &&
        (event.code === 'KeyE' || event.key === 'e' || event.key === 'E')
      ) {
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
    const { camera, scene, gl } = threeState
    const body = bodyRef.current
    const state = useArchiveStore.getState()

    // Télémétrie live pour le badge éco-conception [G] (0 allocation, 0 setState dans useFrame)
    const liveCalls = gl.info.render.calls
    if (liveCalls > 0) {
      renderMetrics.calls = liveCalls
    }
    renderMetrics.frameCount += 1
    const frameNow = performance.now()
    if (renderMetrics.lastSampleAt === 0) {
      renderMetrics.lastSampleAt = frameNow
    } else if (frameNow - renderMetrics.lastSampleAt >= 250) {
      renderMetrics.fps = Math.max(
        1,
        Math.round((renderMetrics.frameCount * 1000) / (frameNow - renderMetrics.lastSampleAt)),
      )
      renderMetrics.frameCount = 0
      renderMetrics.lastSampleAt = frameNow
    }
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
      greenSkillOpen: greenOpen,
      modeMenuOpen: modeOpen,
      portalQuizOpen: quizOpen,
      tutorialOpen: helpOpen,
      relief2026Open: reliefOpen,
      is404Open: error404Open,
      teleportState: activeTeleport,
      collapsePhase,
      collapseStartedAt,
      gameMode,
      storyCompleted,
      isComplete: complete,
      portalUnlocked,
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
      soundEngine.setGalleryAmbience(false, state.eraMode)
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }
      flushBodySync()
      return
    }

    // Phase 2 : Intro 3D temps réel (28 s) — Temps 1-4 gérés par BedroomIntro3D, Temps 5 (24->28 s) réveil dans Salle 1
    if (cinematic) {
      soundEngine.setGalleryAmbience(false, state.eraMode)
      if (body) {
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      }

      const sec = Math.max(0, (performance.now() - state.cinematicStartedAt) / 1000)

      // Temps 1-4 (0 -> 24 s) : laisse BedroomIntro3D piloter la caméra dans la chambre isolée
      if (sec < WAKEUP_START_SEC) {
        playerMotionRef.current.wakeUpProgress = 0
        bodySyncRef.current?.(threeState, dt)
        return
      }

      const wakeUpProgress = THREE.MathUtils.clamp(
        (sec - WAKEUP_START_SEC) / (CINEMATIC_TOTAL_DURATION - WAKEUP_START_SEC),
        0,
        1,
      )

      const tr = body ? body.translation() : null
      const camX = tr ? tr.x : 0
      const camY = tr ? tr.y + EYE_OFFSET_Y : PLAYER_SPAWN_EYE_Y
      const camZ = tr ? tr.z : PLAYER_SPAWN_Z

      // Redressement organique de la tête et mise au point FOV pendant l'ouverture des paupières en Salle 1 (24 -> 28 s)
      const settle = smoothstep(0.06, 0.88, wakeUpProgress)
      const wakePitch =
        wakeUpProgress > 0
          ? -0.14 * (1 - settle) + Math.sin(wakeUpProgress * Math.PI) * 0.032
          : -0.14
      const wakeYaw = wakeUpProgress > 0 ? -0.075 * Math.sin(wakeUpProgress * Math.PI) : 0
      const targetFov = THREE.MathUtils.lerp(66, DEFAULT_FOV, settle)

      camera.up.set(0, 1, 0)
      camera.position.set(camX, camY, camZ)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(wakePitch, wakeYaw, 0)

      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = targetFov
        camera.updateProjectionMatrix()
      }

      playerMotionRef.current.x = camX
      playerMotionRef.current.z = camZ
      playerMotionRef.current.floorY = tr ? Math.max(0, tr.y - 0.9) : 0
      playerMotionRef.current.yaw = wakeYaw
      playerMotionRef.current.pitch = wakePitch
      playerMotionRef.current.speed = 0
      playerMotionRef.current.wakeUpProgress = wakeUpProgress
      playerMotionRef.current.eraMode = state.eraMode

      flushBodySync()

      if (sec >= CINEMATIC_TOTAL_DURATION) {
        yawRef.current = 0
        pitchRef.current = 0
        state.finishCinematic(false)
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
        wasInSanctuaryRef.current = tz < -HALF_LENGTH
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

    // Phase 2c : Séquence Catastrophe Salle 2 (alert -> blackhole -> vortex -> respawn 2026)
    if (collapsePhase !== 'idle') {
      soundEngine.setGalleryAmbience(false, state.eraMode)
      const cSec = Math.max(0, (performance.now() - collapseStartedAt) / 1000)

      // Initialisation unique au démarrage d'une nouvelle catastrophe
      if (collapseInitRef.current !== collapseStartedAt) {
        collapseInitRef.current = collapseStartedAt
        vortexRespawnedRef.current = false
        if (!state.collapseForcePlacement) {
          bhStartCapturedRef.current = false
          const curTr = body.translation()
          // Si déclenché hors Salle 2 (ex. test direct), place proprement le joueur dans l'axe de la Salle 2 face au Trou Noir
          if (curTr.z > -HALF_LENGTH - 1.5) {
            body.setTranslation({ x: 0, y: 1.15, z: -HALF_LENGTH - 4.2 }, true)
            body.setLinvel({ x: 0, y: 0, z: 0 }, true)
            yawRef.current = 0
            pitchRef.current = 0.08
            wasInSanctuaryRef.current = true
          }
        }
      }

      if (collapsePhase === 'alert') {
        if (cSec >= COLLAPSE_ALERT_END) {
          const trNow = body.translation()
          _bhStartPos.set(trNow.x, trNow.y + EYE_OFFSET_Y, trNow.z)
          bhStartCapturedRef.current = true
          clearKeys()
          if (document.pointerLockElement) {
            document.exitPointerLock?.()
          }
          state.setCollapsePhase('blackhole')
        } else {
          // Caméra contrôlable + tremblement physique croissant pendant l'alerte (0 -> 3 s)
          const alertU = THREE.MathUtils.clamp(cSec / COLLAPSE_ALERT_END, 0, 1)
          const shakeAmp = 0.015 + alertU * 0.055
          const shakeX = Math.sin(cSec * 47.0) * shakeAmp
          const shakeY = Math.cos(cSec * 53.0) * shakeAmp * 0.8
          const rollTremor = Math.sin(cSec * 29.0) * 0.03 * alertU

          _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current))
          _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current))
          _moveDir.set(0, 0, 0)
          if (keysRef.current.forward) _moveDir.add(_forward)
          if (keysRef.current.backward) _moveDir.sub(_forward)
          if (keysRef.current.right) _moveDir.add(_right)
          if (keysRef.current.left) _moveDir.sub(_right)
          if (_moveDir.lengthSq() > 0) {
            _moveDir.normalize().multiplyScalar(MOVE_SPEED * 0.72)
          }
          const curVel = body.linvel()
          body.setLinvel({ x: _moveDir.x, y: curVel.y, z: _moveDir.z }, true)

          const tr = body.translation()
          camera.rotation.order = 'YXZ'
          camera.rotation.y = yawRef.current
          camera.rotation.x = pitchRef.current
          camera.rotation.z = rollTremor
          camera.position.set(tr.x + shakeX, tr.y + EYE_OFFSET_Y + shakeY, tr.z)

          playerMotionRef.current.x = tr.x
          playerMotionRef.current.z = tr.z
          playerMotionRef.current.floorY = Math.max(0, tr.y - 0.9)
          playerMotionRef.current.yaw = yawRef.current
          playerMotionRef.current.pitch = pitchRef.current
          playerMotionRef.current.speed = _moveDir.length()
          playerMotionRef.current.respawnPulse = 0
          flushBodySync()
          return
        }
      }

      if (collapsePhase === 'blackhole') {
        if (!bhStartCapturedRef.current) {
          const trNow = body.translation()
          _bhStartPos.set(trNow.x, trNow.y + EYE_OFFSET_Y, trNow.z)
          bhStartCapturedRef.current = true
        }
        if (cSec >= COLLAPSE_BLACKHOLE_END) {
          state.setCollapsePhase('vortex')
        } else {
          // Aspiration physique vers le Trou Noir [0, 2.4, -21] + roulis dramatique + FOV 60° -> 102°
          const u = THREE.MathUtils.clamp((cSec - COLLAPSE_ALERT_END) / (COLLAPSE_BLACKHOLE_END - COLLAPSE_ALERT_END), 0, 1)
          const pull = u * u
          const shake = (0.032 + u * 0.058)
          const targetX = THREE.MathUtils.lerp(_bhStartPos.x, 0, pull)
          const targetY = THREE.MathUtils.lerp(_bhStartPos.y, 2.45, pull)
          const startZ = Math.min(_bhStartPos.z, -HALF_LENGTH - 4.2)
          const endZ = Math.max(BLACK_HOLE_Z + 2.5, Math.min(startZ - 0.9, BLACK_HOLE_Z + 4.1))
          const targetZ = THREE.MathUtils.lerp(startZ, endZ, pull)

          body.setLinvel({ x: 0, y: 0, z: 0 }, true)
          body.setTranslation({ x: targetX, y: Math.max(1.15, targetY - EYE_OFFSET_Y), z: targetZ }, true)

          const dx = BLACK_HOLE_CENTER.x - targetX
          const dy = BLACK_HOLE_CENTER.y - targetY
          const dz = BLACK_HOLE_CENTER.z - targetZ
          const aimYaw = Math.atan2(-dx, -dz)
          const aimPitch = Math.atan2(dy, Math.hypot(dx, dz) || 1)
          const roll = Math.sin(u * Math.PI * 0.85) * 0.38 * u + Math.sin(cSec * 38) * 0.03

          camera.rotation.order = 'YXZ'
          camera.rotation.set(aimPitch, aimYaw, roll)
          camera.position.set(
            targetX + Math.sin(cSec * 57) * shake,
            targetY + Math.cos(cSec * 61) * shake,
            targetZ,
          )

          const desiredFov = THREE.MathUtils.lerp(DEFAULT_FOV, COLLAPSE_PEAK_FOV, Math.pow(u, 1.3))
          if (Math.abs(camera.fov - desiredFov) > 0.05) {
            camera.fov = desiredFov
            camera.updateProjectionMatrix()
          }

          playerMotionRef.current.x = targetX
          playerMotionRef.current.z = targetZ
          playerMotionRef.current.floorY = Math.max(0, targetY - EYE_OFFSET_Y - 0.9)
          playerMotionRef.current.yaw = aimYaw
          playerMotionRef.current.pitch = aimPitch
          playerMotionRef.current.speed = 0
          playerMotionRef.current.respawnPulse = 0
          flushBodySync()
          return
        }
      }

      if (collapsePhase === 'vortex') {
        // Pré-positionne silencieusement le joueur au centre sûr de la Grande Nef pendant l'overlay 2D
        if (!vortexRespawnedRef.current) {
          vortexRespawnedRef.current = true
          body.setTranslation({ x: 0, y: 1.65, z: PLAYER_SPAWN_Z }, true)
          body.setLinvel({ x: 0, y: 0, z: 0 }, true)
          yawRef.current = 0
          pitchRef.current = 0
          wasInSanctuaryRef.current = false
        }
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        camera.rotation.order = 'YXZ'
        camera.rotation.set(-0.1, 0, 0)
        camera.position.set(0, 1.65 + EYE_OFFSET_Y, PLAYER_SPAWN_Z)
        if (Math.abs(camera.fov - 76) > 0.1) {
          camera.fov = 76
          camera.updateProjectionMatrix()
        }
        playerMotionRef.current.respawnPulse = 0
        flushBodySync()

        if (cSec >= COLLAPSE_VORTEX_END) {
          state.setCollapsePhase('respawn')
        }
        return
      }

      if (collapsePhase === 'respawn') {
        const ru = THREE.MathUtils.clamp((cSec - COLLAPSE_VORTEX_END) / (COLLAPSE_TOTAL_SEC - COLLAPSE_VORTEX_END), 0, 1)
        const ease = 1 - Math.pow(1 - ru, 2)
        const vel = body.linvel()
        body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
        const tr = body.translation()

        const respawnPitch = THREE.MathUtils.lerp(-0.12, 0, ease)
        camera.rotation.order = 'YXZ'
        camera.rotation.set(respawnPitch, 0, 0)
        camera.position.set(tr.x, tr.y + EYE_OFFSET_Y, tr.z)

        const desiredFov = THREE.MathUtils.lerp(76, DEFAULT_FOV, ease)
        if (Math.abs(camera.fov - desiredFov) > 0.05) {
          camera.fov = desiredFov
          camera.updateProjectionMatrix()
        }

        playerMotionRef.current.x = tr.x
        playerMotionRef.current.z = tr.z
        playerMotionRef.current.floorY = Math.max(0, tr.y - 0.9)
        playerMotionRef.current.yaw = 0
        playerMotionRef.current.pitch = respawnPitch
        playerMotionRef.current.speed = 0
        playerMotionRef.current.eraMode = '2006'
        playerMotionRef.current.respawnPulse = Math.sin(ru * Math.PI)
        flushBodySync()

        if (cSec >= COLLAPSE_TOTAL_SEC) {
          playerMotionRef.current.respawnPulse = 0
          state.completeCollapseRespawn()
        }
        return
      }
    }

    // Phase 3 : Exploration libre Full-Body FPS (YXZ clampé + head-bobbing subtil)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = yawRef.current
    camera.rotation.x = pitchRef.current
    camera.rotation.z = 0

    const translation = body.translation()

    // Sécurité physique anti-chute / anti-hors-limites (Grande Nef + Salle 2 + Grande Esplanade Sud)
    if (
      translation.y < -1.5 ||
      Math.abs(translation.x) > WORLD_MAX_ABS_X ||
      translation.z > WORLD_MAX_Z ||
      translation.z < WORLD_MIN_Z
    ) {
      body.setTranslation({ x: 0, y: 1.65, z: PLAYER_SPAWN_Z }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      yawRef.current = 0
      pitchRef.current = 0
      camera.position.set(0, 1.65 + EYE_OFFSET_Y, PLAYER_SPAWN_Z)
      camera.rotation.set(0, 0, 0)
      playerMotionRef.current.x = 0
      playerMotionRef.current.z = PLAYER_SPAWN_Z
      playerMotionRef.current.floorY = 0
      playerMotionRef.current.yaw = 0
      playerMotionRef.current.pitch = 0
      playerMotionRef.current.speed = 0
      flushBodySync()
      return
    }

    const isBlocked =
      Boolean(modalOpen && modalOpen.era === '2006') ||
      indexOpen ||
      epilogueOpen ||
      guideOpen ||
      iotOpen ||
      casinoOpen ||
      lasergameOpen ||
      forgeOpen ||
      greenOpen ||
      modeOpen ||
      quizOpen ||
      helpOpen ||
      reliefOpen ||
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

    const currentVel = body.linvel()
    let horizSpeed = 0
    if (_moveDir.lengthSq() > 0) {
      _moveDir.normalize().multiplyScalar(MOVE_SPEED)
      horizSpeed = MOVE_SPEED
      const actualSpeed = Math.hypot(currentVel.x, currentVel.z)
      bobPhaseRef.current += dt * 9.5
      bobAmountRef.current = THREE.MathUtils.damp(bobAmountRef.current, 1, 7, dt)
      if (actualSpeed > 0.4) {
        footstepTimerRef.current += dt
        if (footstepTimerRef.current >= FOOTSTEP_INTERVAL_SEC) {
          footstepTimerRef.current = 0
          const stepSurface =
            translation.z > HALF_LENGTH
              ? 'exterior'
              : state.eraMode === '2006'
                ? 'wood'
                : 'marble'
          soundEngine.playFootstep(stepSurface)
        }
      }
      body.wakeUp?.()
    } else {
      bobAmountRef.current = THREE.MathUtils.damp(bobAmountRef.current, 0, 8, dt)
      footstepTimerRef.current = 0.34
    }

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

    // Alimente PlayerBody + pont boussole temps réel (0 setState, 0 allocation)
    playerPose.x = translation.x
    playerPose.z = translation.z
    playerPose.yaw = yawRef.current
    playerMotionRef.current.x = translation.x
    playerMotionRef.current.z = translation.z
    playerMotionRef.current.floorY = Math.max(0, translation.y - 0.9)
    playerMotionRef.current.yaw = yawRef.current
    playerMotionRef.current.pitch = pitchRef.current
    playerMotionRef.current.speed = horizSpeed
    playerMotionRef.current.chronoShiftAt = state.chronoShiftAt
    playerMotionRef.current.eraMode = state.eraMode
    playerMotionRef.current.respawnPulse = 0
    flushBodySync()

    // Ambiance intérieure de galerie (atrium 2046 / murmure feutré 2006) qui s'estompe dès la sortie à l'extérieur (z > HALF_LENGTH)
    const isInsideGallery = translation.z <= HALF_LENGTH
    soundEngine.setGalleryAmbience(isInsideGallery, state.eraMode)
    soundEngine.setExteriorAmbience(!isInsideGallery, state.eraMode)

    // Déclencheur automatique de la séquence catastrophe en Salle 2 (Mode Histoire en 2046 uniquement)
    if (
      gameMode === 'story' &&
      state.eraMode === '2046' &&
      !storyCompleted &&
      portalUnlocked &&
      collapsePhase === 'idle' &&
      translation.z < COLLAPSE_TRIGGER_Z
    ) {
      state.triggerRoom2Collapse()
      return
    }

    // PORTAIL TEMPOREL DIRECT NON-EUCLIDIEN (Mode Libre ou Histoire terminée) :
    // En franchissant le seuil Nord (z < -17.35), translation exacte ΔZ = +GALLERY_LENGTH (+34.0 m) sans flash, sans coupure !
    const isDirectPortalActive = gameMode === 'free' || storyCompleted
    if (isDirectPortalActive && collapsePhase === 'idle' && Math.abs(translation.x) < PORTAL_HALF_W + 0.3) {
      const nowMs = performance.now()
      if (translation.z < PORTAL_CROSS_Z && nowMs >= portalCooldownUntilRef.current) {
        portalCooldownUntilRef.current = nowMs + 700
        wasInSanctuaryRef.current = false
        const nextEra = state.crossTemporalPortal()
        if (nextEra) {
          const nextX = THREE.MathUtils.clamp(translation.x, -(PORTAL_HALF_W - 0.15), PORTAL_HALF_W - 0.15)
          const nextY = translation.y
          const nextZ = translation.z + GALLERY_LENGTH
          body.setTranslation({ x: nextX, y: nextY, z: nextZ }, true)
          camera.position.set(nextX, nextY + EYE_OFFSET_Y + headBobY, nextZ)
          playerPose.x = nextX
          playerPose.z = nextZ
          playerMotionRef.current.x = nextX
          playerMotionRef.current.z = nextZ
          playerMotionRef.current.eraMode = nextEra
          flushBodySync()
          return
        }
      }
    } else if (portalUnlocked && Math.abs(translation.x) < PORTAL_HALF_W) {
      // Déclencheur Salle 2 en Mode Histoire avant la fin
      const nowMs = performance.now()
      if (nowMs >= portalCooldownUntilRef.current) {
        if (!wasInSanctuaryRef.current && translation.z < -HALF_LENGTH + 0.45) {
          portalCooldownUntilRef.current = nowMs + PORTAL_COOLDOWN_MS
          wasInSanctuaryRef.current = true
          state.startTeleport({
            destinationLabel: 'SALLE 2 · SANCTUAIRE DE SYNTHÈSE 2046',
            targetPos: SANCTUARY_ENTER_POS,
            targetYaw: 0,
          })
          return
        }
        if (wasInSanctuaryRef.current && translation.z > PORTAL_CROSS_Z) {
          portalCooldownUntilRef.current = nowMs + PORTAL_COOLDOWN_MS
          wasInSanctuaryRef.current = false
          state.startTeleport({
            destinationLabel: 'GRANDE NEF · 2006–2046',
            targetPos: SANCTUARY_EXIT_POS,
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
      const hitEntry = hits.find(
        (hit) =>
          hit.object?.userData?.exhibitData ||
          (Array.isArray(hit.object?.userData?.atlasExhibits) && typeof hit.instanceId === 'number') ||
          (!portalUnlocked && hit.object?.userData?.isLockedPortal) ||
          ((portalUnlocked || complete) && hit.object?.userData?.isMonolith),
      )
      const hitObj = hitEntry?.object
      const atlasEx =
        hitObj?.userData?.atlasExhibits && typeof hitEntry?.instanceId === 'number'
          ? hitObj.userData.atlasExhibits[hitEntry.instanceId]
          : null
      const hitTarget =
        hitObj?.userData?.exhibitData ??
        atlasEx ??
        hitObj?.userData?.portalData ??
        (storyCompleted || gameMode === 'free'
          ? hitObj?.userData?.sleepData
          : hitObj?.userData?.monolithData) ??
        null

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
        position={[0, PLAYER_SPAWN_Y, PLAYER_SPAWN_Z]}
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
