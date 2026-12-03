import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'

const MOVE_SPEED = 4.6
const EYE_OFFSET_Y = 0.75
const INTERACT_DISTANCE = 10

// Vecteurs réutilisés hors boucle (zéro allocation par frame)
const _forward = new THREE.Vector3()
const _right = new THREE.Vector3()
const _moveDir = new THREE.Vector3()
const _raycaster = new THREE.Raycaster()
const _centerNdc = new THREE.Vector2(0, 0)

export function PlayerController() {
  const bodyRef = useRef(null)
  const controlsRef = useRef(null)
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  })

  const { camera, scene } = useThree()
  const hasEntered = useArchiveStore((state) => state.hasEntered)
  const selectedExhibit = useArchiveStore((state) => state.selectedExhibit)
  const isIndexOpen = useArchiveStore((state) => state.isIndexOpen)
  const isEpilogueOpen = useArchiveStore((state) => state.isEpilogueOpen)
  const recenterNonce = useArchiveStore((state) => state.recenterNonce)

  // Regard horizontal à hauteur d'yeux au chargement (évite le lookAt par défaut vers y = 0)
  useEffect(() => {
    camera.rotation.set(0, 0, 0)
  }, [camera])

  // Libère le pointeur dès qu'une modale (archive, index, épilogue) s'ouvre
  useEffect(() => {
    if ((selectedExhibit || isIndexOpen || isEpilogueOpen) && document.pointerLockElement) {
      document.exitPointerLock()
    }
  }, [selectedExhibit, isIndexOpen, isEpilogueOpen])

  // Recentrage rapide demandé depuis l'index jury
  useEffect(() => {
    if (recenterNonce === 0) return
    const body = bodyRef.current
    if (body) {
      body.setTranslation({ x: 0, y: 1.15, z: 8.2 }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    camera.position.set(0, 1.65, 8.2)
    camera.rotation.set(0, 0, 0)
  }, [recenterNonce, camera])

  // Gestion clavier ZQSD / WASD / Flèches + touche E d'interaction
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
      if (!state.hasEntered || state.selectedExhibit || state.isIndexOpen || state.isEpilogueOpen) {
        return
      }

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
      if (!state.hasEntered || state.selectedExhibit || state.isIndexOpen || state.isEpilogueOpen) {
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
      // En mode PointerLock, un clic gauche sur le réticule central consulte l'œuvre visée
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
  }, [camera, scene])

  useFrame(() => {
    const body = bodyRef.current
    if (!body) return

    const {
      hasEntered: entered,
      selectedExhibit: modalOpen,
      isIndexOpen: indexOpen,
      isEpilogueOpen: epilogueOpen,
      isComplete: complete,
      isPointerLocked,
      hoveredExhibit,
      setHoveredExhibit,
    } = useArchiveStore.getState()

    // Synchronise la caméra avec la capsule physique
    const translation = body.translation()
    camera.position.set(translation.x, translation.y + EYE_OFFSET_Y, translation.z)

    // Arrête le mouvement sur l'écran d'intro ou quand une modale est ouverte
    if (!entered || modalOpen || indexOpen || epilogueOpen) {
      const vel = body.linvel()
      body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)
      return
    }

    // Calcule le déplacement horizontal aligné avec le regard
    camera.getWorldDirection(_forward)
    _forward.y = 0
    if (_forward.lengthSq() > 0) {
      _forward.normalize()
    }
    _right.crossVectors(_forward, camera.up).normalize()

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
        <CapsuleCollider args={[0.55, 0.35]} />
      </RigidBody>

      {hasEntered && !selectedExhibit && !isIndexOpen && !isEpilogueOpen && (
        <PointerLockControls
          ref={controlsRef}
          selector="#museum-canvas-container"
          onLock={() => {
            const state = useArchiveStore.getState()
            if (
              !state.hasEntered ||
              state.selectedExhibit ||
              state.isIndexOpen ||
              state.isEpilogueOpen
            ) {
              document.exitPointerLock?.()
              return
            }
            state.setPointerLocked(true)
          }}
          onUnlock={() => {
            const store = useArchiveStore.getState()
            store.setPointerLocked(false)
            store.setHoveredExhibit(null)
          }}
        />
      )}
    </>
  )
}
