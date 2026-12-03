import { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Float, useGLTF } from '@react-three/drei'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useArchiveStore } from '../../store/useArchiveStore'
import '../../shaders/HologramMaterial'

const noopRaycast = () => null
const DISCOVERED_RING_COLOR = '#34d399'
const _standPos = new THREE.Vector3()

// Géométries partagées (cartel holographique 3D agrandi + cône de projection lumineux)
const SHARED_CARTEL_GEO = new THREE.PlaneGeometry(1.34, 0.74)
const SHARED_CONE_GEO = new THREE.CylinderGeometry(1.06, 0.46, 1.72, 32, 1, true)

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

  return <primitive object={clonedScene} scale={0.9} />
}

// Cartel holographique 3D haute lisibilité (année en grand, titre, catégorie, badge RESTAURÉ ✓ / À RESTAURER)
function createCartelTexture(exhibit, isDiscovered) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 424
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const accent = isDiscovered ? '#5af0b4' : exhibit.accentColor

  // Fond verre obsidienne dépoli ultra-contrasté sur marbre clair
  ctx.fillStyle = 'rgba(11, 17, 29, 0.92)'
  ctx.fillRect(0, 0, 768, 424)

  // Filet architectural + liseré supérieur accentué
  ctx.strokeStyle = isDiscovered ? 'rgba(90, 240, 180, 0.62)' : 'rgba(237, 231, 220, 0.32)'
  ctx.lineWidth = 3
  ctx.strokeRect(10, 10, 748, 404)

  ctx.fillStyle = accent
  ctx.fillRect(10, 10, 748, 8)

  // Repères de coin holographiques
  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(24, 52)
  ctx.lineTo(24, 28)
  ctx.lineTo(48, 28)
  ctx.moveTo(720, 28)
  ctx.lineTo(744, 28)
  ctx.lineTo(744, 52)
  ctx.moveTo(24, 372)
  ctx.lineTo(24, 396)
  ctx.lineTo(48, 396)
  ctx.moveTo(720, 396)
  ctx.lineTo(744, 396)
  ctx.lineTo(744, 372)
  ctx.stroke()

  // Grande année éditoriale (ex: 2012, 2020, 2026, 2035, 2044)
  ctx.font = '700 92px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = accent
  ctx.textAlign = 'left'
  ctx.fillText(String(exhibit.year), 36, 126)

  // Badge de statut en haut à droite : RESTAURÉ ✓ ou À RESTAURER
  const badgeText = isDiscovered ? 'RESTAURÉ ✓' : 'À RESTAURER'
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace'
  const badgeMetrics = ctx.measureText(badgeText)
  const badgeW = Math.ceil(badgeMetrics.width) + 36
  const badgeH = 46
  const badgeX = 732 - badgeW
  const badgeY = 52

  ctx.fillStyle = isDiscovered ? 'rgba(52, 211, 153, 0.18)' : 'rgba(230, 162, 69, 0.2)'
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH)
  ctx.strokeStyle = isDiscovered ? '#5af0b4' : '#f0b85a'
  ctx.lineWidth = 2
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH)

  ctx.fillStyle = isDiscovered ? '#88ffd0' : '#ffd58a'
  ctx.textAlign = 'center'
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + 31)

  // Code archive sous le badge
  ctx.font = '500 18px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = 'rgba(182, 194, 212, 0.85)'
  ctx.textAlign = 'right'
  ctx.fillText(exhibit.id, 732, 126)

  // Filet séparateur horizontal
  ctx.strokeStyle = 'rgba(237, 231, 220, 0.18)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(36, 154)
  ctx.lineTo(732, 154)
  ctx.stroke()

  // Titre principal lisible (retour à la ligne propre sur 2 lignes max)
  ctx.textAlign = 'left'
  ctx.font = '600 42px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = '#f6f2ea'
  const words = exhibit.title.split(' ')
  const lines = []
  let currentLine = ''
  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    if (ctx.measureText(candidate).width > 690 && currentLine) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = candidate
    }
  }
  if (currentLine) lines.push(currentLine)

  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 36, 216 + idx * 50)
  })

  // Sous-titre succinct
  ctx.font = '400 22px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = '#b4bfd0'
  ctx.fillText(exhibit.subtitle, 36, lines.length > 1 ? 314 : 274, 692)

  // Bandeau pied : catégorie à gauche + invite d'interaction à droite
  ctx.strokeStyle = 'rgba(237, 231, 220, 0.16)'
  ctx.beginPath()
  ctx.moveTo(36, 342)
  ctx.lineTo(732, 342)
  ctx.stroke()

  ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace'
  ctx.fillStyle = accent
  ctx.fillText(exhibit.category, 36, 382)

  ctx.fillStyle = '#ede7dc'
  ctx.textAlign = 'right'
  ctx.fillText('CLIC / [E] · CONSULTER', 732, 382)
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
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    uColor: colorObj,
    uRimColor: rimColorObj,
    uBloomStrength: 1.95,
    uScanlineDensity: 24.0,
    uGlitchStrength: 0.032,
    uOpacity: 0.92,
  }

  switch (shape) {
    case 'torusKnot':
      return (
        <mesh userData={userData}>
          <torusKnotGeometry args={[0.42, 0.115, 96, 20]} />
          <hologramMaterial ref={primaryMatRef} {...matProps} />
        </mesh>
      )

    case 'icosahedron':
      return (
        <group>
          <mesh userData={userData}>
            <icosahedronGeometry args={[0.54, 1]} />
            <hologramMaterial ref={primaryMatRef} {...matProps} />
          </mesh>
          <mesh userData={userData}>
            <icosahedronGeometry args={[0.72, 0]} />
            <hologramMaterial
              ref={secondaryMatRef}
              {...matProps}
              wireframe
              uBloomStrength={1.65}
              uOpacity={0.72}
            />
          </mesh>
        </group>
      )

    case 'orbitalRings':
      return (
        <group>
          <mesh rotation={[Math.PI / 3, 0.2, 0]} userData={userData}>
            <torusGeometry args={[0.66, 0.03, 14, 56]} />
            <hologramMaterial ref={primaryMatRef} {...matProps} uBloomStrength={2.1} />
          </mesh>
          <mesh rotation={[-Math.PI / 3, Math.PI / 4, 0]} userData={userData}>
            <torusGeometry args={[0.5, 0.026, 14, 48]} />
            <hologramMaterial ref={secondaryMatRef} {...matProps} uBloomStrength={1.9} />
          </mesh>
          <mesh userData={userData}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial
              color={rimColorObj}
              emissive={colorObj}
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>
        </group>
      )

    case 'wireframeSphere':
      return (
        <group>
          <mesh userData={userData}>
            <sphereGeometry args={[0.58, 22, 16]} />
            <hologramMaterial
              ref={primaryMatRef}
              {...matProps}
              wireframe
              uBloomStrength={1.85}
              uOpacity={0.85}
            />
          </mesh>
          <mesh userData={userData}>
            <sphereGeometry args={[0.33, 20, 16]} />
            <hologramMaterial
              ref={secondaryMatRef}
              {...matProps}
              uBloomStrength={2.1}
              uScanlineDensity={30.0}
            />
          </mesh>
        </group>
      )

    case 'octahedron':
    default:
      return (
        <mesh userData={userData}>
          <octahedronGeometry args={[0.64, 0]} />
          <hologramMaterial ref={primaryMatRef} {...matProps} />
        </mesh>
      )
  }
}

export function ExhibitStand({ exhibit }) {
  const artifactGroupRef = useRef(null)
  const cartelMeshRef = useRef(null)
  const primaryMatRef = useRef(null)
  const secondaryMatRef = useRef(null)
  const beamMatRef = useRef(null)
  const plaqueMatRef = useRef(null)

  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)
  const isDiscovered = useArchiveStore((state) => state.discoveredIds.includes(exhibit.id))

  const userData = useMemo(() => ({ exhibitData: exhibit }), [exhibit])
  const colorObj = useMemo(
    () => new THREE.Color(isDiscovered ? DISCOVERED_RING_COLOR : exhibit.accentColor),
    [exhibit.accentColor, isDiscovered],
  )
  const rimColorObj = useMemo(
    () => new THREE.Color(isDiscovered ? '#b4ffe0' : exhibit.rimColor || exhibit.accentColor),
    [exhibit.rimColor, exhibit.accentColor, isDiscovered],
  )

  const cartelTexture = useMemo(
    () => createCartelTexture(exhibit, isDiscovered),
    [exhibit, isDiscovered],
  )

  useEffect(() => {
    return () => {
      cartelTexture?.dispose()
    }
  }, [cartelTexture])

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime
    const storeState = useArchiveStore.getState()
    const discoveredCount = storeState.discoveredIds.length
    const is2026 = storeState.eraMode === '2026'
    const stability = Math.min(1, 0.2 + discoveredCount * 0.16)
    const instability = (1 - stability) + (is2026 ? 0.65 : 0)

    if (primaryMatRef.current) {
      primaryMatRef.current.uTime = elapsed * (is2026 ? 1.55 : 1.0)
      primaryMatRef.current.uGlitchStrength = 0.008 + instability * 0.068
    }
    if (secondaryMatRef.current) {
      secondaryMatRef.current.uTime = elapsed * (is2026 ? 1.85 : 1.15)
      secondaryMatRef.current.uGlitchStrength = 0.006 + instability * 0.052
    }
    if (beamMatRef.current) {
      beamMatRef.current.uTime = elapsed * (is2026 ? 1.6 : 1.0)
    }

    if (artifactGroupRef.current) {
      artifactGroupRef.current.rotation.y += delta * 0.48
      artifactGroupRef.current.rotation.x = Math.sin(elapsed * 0.75) * 0.14
      const breathe = 1 + Math.sin(elapsed * 1.9 + exhibit.position[0]) * 0.035
      artifactGroupRef.current.scale.setScalar(breathe)
    }

    // Lévitation douce et lisibilité optimale du cartel holographique 3D flottant
    if (cartelMeshRef.current) {
      cartelMeshRef.current.position.y =
        1.04 + Math.sin(elapsed * 1.55 + exhibit.position[0] * 0.5) * 0.022
    }

    if (plaqueMatRef.current) {
      _standPos.set(exhibit.position[0], 1.2, exhibit.position[2])
      const dist = state.camera.position.distanceTo(_standPos)
      const visibility = THREE.MathUtils.clamp(1.45 - (dist - 5.5) / 16.0, 0.84, 0.99)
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
      {/* Collision physique fixe du socle (socles & anneaux orbitaux instanciés dans MuseumRoom) */}
      <RigidBody type="fixed" colliders={false} name={`plinth-collider-${exhibit.id}`}>
        <CylinderCollider args={[0.65, 1.38]} position={[0, 0.65, 0]} />
      </RigidBody>

      {/* Cartel holographique 3D flottant haute lisibilité devant le socle */}
      {cartelTexture && (
        <group rotation={[0, exhibit.plaqueRotationY ?? 0, 0]}>
          <mesh
            ref={cartelMeshRef}
            geometry={SHARED_CARTEL_GEO}
            position={[0, 1.08, 1.38]}
            rotation={[-0.22, 0, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            userData={userData}
          >
            <meshBasicMaterial
              ref={plaqueMatRef}
              map={cartelTexture}
              transparent
              opacity={0.94}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* Cône de projection lumineux teinté (géométrie partagée, NormalBlending lisible sur marbre clair) */}
      <mesh
        geometry={SHARED_CONE_GEO}
        position={[0, 1.98, 0]}
        raycast={noopRaycast}
        name={`projection-cone-${exhibit.id}`}
      >
        <projectionBeamMaterial
          ref={beamMatRef}
          transparent
          blending={THREE.NormalBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          uColor={colorObj}
          uOpacity={0.2}
        />
      </mesh>

      {/* Halo local coloré sur le socle en marbre clair */}
      <pointLight position={[0, 1.55, 0]} intensity={3.2} distance={6.0} color={exhibit.accentColor} />

      {/* Artefact holographique agrandi en lévitation (aligné sur le regard 1,65–2,02 m) */}
      <Float
        speed={2.1}
        rotationIntensity={0.42}
        floatIntensity={0.48}
        floatingRange={[-0.06, 0.1]}
      >
        <group
          position={[0, 1.98, 0]}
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
