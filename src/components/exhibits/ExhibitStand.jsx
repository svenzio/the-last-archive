import { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Float, useGLTF } from '@react-three/drei'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import '../../shaders/HologramMaterial'

const noopRaycast = () => null
const DISCOVERED_RING_COLOR = '#7ce8b8'
const _standPos = new THREE.Vector3()

// Géométrie de socle sculpté partagée (LatheGeometry = 1 seul mesh au lieu de 3 par socle)
const PLINTH_PROFILE = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(1.56, 0.0),
  new THREE.Vector2(1.42, 0.22),
  new THREE.Vector2(1.12, 0.25),
  new THREE.Vector2(0.94, 1.1),
  new THREE.Vector2(0.42, 1.1),
  new THREE.Vector2(0.0, 1.1),
]
const SHARED_PLINTH_GEO = new THREE.LatheGeometry(PLINTH_PROFILE, 32)
const SHARED_TOP_RING_GEO = new THREE.TorusGeometry(0.91, 0.032, 12, 44)
const SHARED_BOTTOM_RING_GEO = new THREE.TorusGeometry(1.38, 0.02, 10, 44)
const SHARED_PLAQUE_GEO = new THREE.PlaneGeometry(0.84, 0.42)
const SHARED_CONE_GEO = new THREE.CylinderGeometry(0.92, 0.4, 1.54, 32, 1, true)
const SHARED_PLINTH_MAT = new THREE.MeshStandardMaterial({
  color: '#151b26',
  roughness: 0.48,
  metalness: 0.72,
})

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function GltfArtifact({ url, userData }) {
  const { scene } = useGLTF(url)
  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((child) => {
      if (child.isMesh) {
        child.userData = userData
      }
    })
    return clone
  }, [scene, userData])

  return <primitive object={clonedScene} scale={0.75} />
}

function createPlaqueTexture(exhibit, isDiscovered) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const accent = isDiscovered ? DISCOVERED_RING_COLOR : exhibit.accentColor

  ctx.fillStyle = '#0c1018'
  ctx.fillRect(0, 0, 512, 256)

  ctx.strokeStyle = 'rgba(237, 231, 220, 0.24)'
  ctx.lineWidth = 2
  ctx.strokeRect(8, 8, 496, 240)

  ctx.fillStyle = accent
  ctx.fillRect(8, 8, 496, 6)

  ctx.font = '500 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = accent
  ctx.fillText(`${exhibit.id}  //  ${exhibit.year}`, 28, 48)

  ctx.font = '600 28px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = '#ede7dc'
  const words = exhibit.title.split(' ')
  const lines = []
  let currentLine = ''
  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    if (ctx.measureText(candidate).width > 452 && currentLine) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = candidate
    }
  }
  if (currentLine) lines.push(currentLine)

  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 28, 98 + idx * 36)
  })

  ctx.strokeStyle = 'rgba(237, 231, 220, 0.14)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(28, 178)
  ctx.lineTo(484, 178)
  ctx.stroke()

  ctx.font = '500 16px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = '#9da4b0'
  ctx.fillText(exhibit.category, 28, 214)

  const statusText = isDiscovered ? 'ARCHIVE CONSULTÉE' : 'CLIC / E · CONSULTER'
  ctx.fillStyle = isDiscovered ? DISCOVERED_RING_COLOR : '#ede7dc'
  ctx.textAlign = 'right'
  ctx.fillText(statusText, 484, 214)
  ctx.textAlign = 'left'

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function ProceduralHologram({ shape, primaryMatRef, secondaryMatRef, colorObj, rimColorObj, userData }) {
  const matProps = {
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    uColor: colorObj,
    uRimColor: rimColorObj,
    uBloomStrength: 2.3,
    uScanlineDensity: 24.0,
    uGlitchStrength: 0.04,
    uOpacity: 0.86,
  }

  switch (shape) {
    case 'torusKnot':
      return (
        <mesh userData={userData}>
          <torusKnotGeometry args={[0.32, 0.09, 96, 20]} />
          <hologramMaterial ref={primaryMatRef} {...matProps} />
        </mesh>
      )

    case 'icosahedron':
      return (
        <group>
          <mesh userData={userData}>
            <icosahedronGeometry args={[0.42, 1]} />
            <hologramMaterial ref={primaryMatRef} {...matProps} />
          </mesh>
          <mesh userData={userData}>
            <icosahedronGeometry args={[0.56, 0]} />
            <hologramMaterial
              ref={secondaryMatRef}
              {...matProps}
              wireframe
              uBloomStrength={1.9}
              uOpacity={0.55}
            />
          </mesh>
        </group>
      )

    case 'orbitalRings':
      return (
        <group>
          <mesh rotation={[Math.PI / 3, 0.2, 0]} userData={userData}>
            <torusGeometry args={[0.52, 0.022, 14, 56]} />
            <hologramMaterial ref={primaryMatRef} {...matProps} uBloomStrength={2.5} />
          </mesh>
          <mesh rotation={[-Math.PI / 3, Math.PI / 4, 0]} userData={userData}>
            <torusGeometry args={[0.4, 0.02, 14, 48]} />
            <hologramMaterial ref={secondaryMatRef} {...matProps} uBloomStrength={2.2} />
          </mesh>
          <mesh userData={userData}>
            <octahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial
              color={rimColorObj}
              emissive={colorObj}
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        </group>
      )

    case 'wireframeSphere':
      return (
        <group>
          <mesh userData={userData}>
            <sphereGeometry args={[0.45, 22, 16]} />
            <hologramMaterial
              ref={primaryMatRef}
              {...matProps}
              wireframe
              uBloomStrength={2.2}
              uOpacity={0.78}
            />
          </mesh>
          <mesh userData={userData}>
            <sphereGeometry args={[0.25, 20, 16]} />
            <hologramMaterial
              ref={secondaryMatRef}
              {...matProps}
              uBloomStrength={2.6}
              uScanlineDensity={32.0}
            />
          </mesh>
        </group>
      )

    case 'octahedron':
    default:
      return (
        <group>
          <mesh userData={userData}>
            <octahedronGeometry args={[0.46, 0]} />
            <hologramMaterial ref={primaryMatRef} {...matProps} />
          </mesh>
          <mesh rotation={[Math.PI / 2.4, 0.3, 0]} userData={userData}>
            <torusGeometry args={[0.66, 0.015, 14, 56]} />
            <meshStandardMaterial
              color={rimColorObj}
              emissive={colorObj}
              emissiveIntensity={2.05}
              toneMapped={false}
            />
          </mesh>
        </group>
      )
  }
}

export function ExhibitStand({ exhibit }) {
  const artifactGroupRef = useRef(null)
  const primaryMatRef = useRef(null)
  const secondaryMatRef = useRef(null)
  const beamMatRef = useRef(null)
  const plaqueMatRef = useRef(null)

  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)
  const isDiscovered = useArchiveStore((state) => state.discoveredIds.includes(exhibit.id))

  const userData = useMemo(() => ({ exhibitData: exhibit }), [exhibit])
  const colorObj = useMemo(() => new THREE.Color(exhibit.accentColor), [exhibit.accentColor])
  const rimColorObj = useMemo(
    () => new THREE.Color(exhibit.rimColor || exhibit.accentColor),
    [exhibit.rimColor, exhibit.accentColor],
  )

  const ringColor = isDiscovered ? DISCOVERED_RING_COLOR : exhibit.accentColor
  const ringEmissiveIntensity = isDiscovered ? 1.55 : 2.05

  const plaqueTexture = useMemo(
    () => createPlaqueTexture(exhibit, isDiscovered),
    [exhibit, isDiscovered],
  )

  useEffect(() => {
    return () => {
      plaqueTexture?.dispose()
    }
  }, [plaqueTexture])

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime
    const discoveredCount = useArchiveStore.getState().discoveredIds.length
    const stability = Math.min(1, 0.2 + discoveredCount * 0.16)
    const instability = 1 - stability

    if (primaryMatRef.current) {
      primaryMatRef.current.uTime = elapsed
      primaryMatRef.current.uGlitchStrength = 0.014 + instability * 0.088
    }
    if (secondaryMatRef.current) {
      secondaryMatRef.current.uTime = elapsed * 1.2
      secondaryMatRef.current.uGlitchStrength = 0.01 + instability * 0.068
    }
    if (beamMatRef.current) {
      beamMatRef.current.uTime = elapsed
    }

    if (artifactGroupRef.current) {
      artifactGroupRef.current.rotation.y += delta * 0.4
      artifactGroupRef.current.rotation.x = Math.sin(elapsed * 0.65) * 0.12
    }

    // Lisibilité progressive de la plaque diégétique à l'approche du visiteur
    if (plaqueMatRef.current) {
      _standPos.set(exhibit.position[0], 1.2, exhibit.position[2])
      const dist = state.camera.position.distanceTo(_standPos)
      const visibility = THREE.MathUtils.clamp(1.25 - (dist - 3.5) / 8.5, 0.35, 0.98)
      plaqueMatRef.current.opacity = visibility
    }
  })

  const handleClick = (event) => {
    event.stopPropagation()
    event.nativeEvent?.stopPropagation?.()
    selectExhibit(exhibit)
  }

  const handlePointerOver = (event) => {
    event.stopPropagation()
    document.body.style.cursor = 'pointer'
    setHoveredExhibit(exhibit)
  }

  const handlePointerOut = (event) => {
    event.stopPropagation()
    document.body.style.cursor = 'auto'
    setHoveredExhibit(null)
  }

  const fallbackArtifact = (
    <ProceduralHologram
      shape={exhibit.shape}
      primaryMatRef={primaryMatRef}
      secondaryMatRef={secondaryMatRef}
      colorObj={colorObj}
      rimColorObj={rimColorObj}
      userData={userData}
    />
  )

  return (
    <group position={exhibit.position} name={`exhibit-stand-${exhibit.id}`}>
      {/* Collision physique fixe du socle */}
      <RigidBody type="fixed" colliders={false} name={`plinth-collider-${exhibit.id}`}>
        <CylinderCollider args={[0.65, 1.35]} position={[0, 0.65, 0]} />
      </RigidBody>

      {/* Socle sculpté monobloc (LatheGeometry partagée) */}
      <mesh geometry={SHARED_PLINTH_GEO} material={SHARED_PLINTH_MAT} castShadow receiveShadow />

      {/* Anneau lumineux supérieur (géométrie partagée, -4 buffers VRAM) */}
      <mesh geometry={SHARED_TOP_RING_GEO} position={[0, 1.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={ringEmissiveIntensity}
          toneMapped={false}
        />
      </mesh>

      {/* Anneau de statut inférieur (géométrie partagée, -4 buffers VRAM) */}
      <mesh geometry={SHARED_BOTTOM_RING_GEO} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={isDiscovered ? 1.4 : 1.25}
          toneMapped={false}
        />
      </mesh>

      {/* Plaque diégétique inclinée orientée vers le visiteur */}
      {plaqueTexture && (
        <group rotation={[0, exhibit.plaqueRotationY ?? 0, 0]}>
          <mesh
            geometry={SHARED_PLAQUE_GEO}
            position={[0, 0.72, 1.15]}
            rotation={[-0.36, 0, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            userData={userData}
          >
            <meshBasicMaterial
              ref={plaqueMatRef}
              map={plaqueTexture}
              transparent
              opacity={0.78}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* Cône de projection lumineux teinté (géométrie partagée, -4 buffers VRAM) */}
      <mesh
        geometry={SHARED_CONE_GEO}
        position={[0, 1.88, 0]}
        raycast={noopRaycast}
        name={`projection-cone-${exhibit.id}`}
      >
        <projectionBeamMaterial
          ref={beamMatRef}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          uColor={colorObj}
          uOpacity={0.17}
        />
      </mesh>

      {/* Éclairage local subtil du projecteur */}
      <pointLight position={[0, 1.45, 0]} intensity={3.8} distance={6.5} color={exhibit.accentColor} />

      {/* Artefact en lévitation (<Float> de Drei) */}
      <Float
        speed={2.0}
        rotationIntensity={0.45}
        floatIntensity={0.55}
        floatingRange={[-0.08, 0.14]}
      >
        <group
          position={[0, 2.08, 0]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <group ref={artifactGroupRef} name={`artifact-${exhibit.id}`}>
            {exhibit.modelUrl ? (
              <ModelErrorBoundary fallback={fallbackArtifact}>
                <Suspense fallback={fallbackArtifact}>
                  <GltfArtifact url={exhibit.modelUrl} userData={userData} />
                </Suspense>
              </ModelErrorBoundary>
            ) : (
              fallbackArtifact
            )}
          </group>
        </group>
      </Float>
    </group>
  )
}
