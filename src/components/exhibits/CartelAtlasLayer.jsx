import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'

const COLS = 4
const ROWS = 2
const CELL_W = 512
const CELL_H = 284

function drawWrappedTitle(ctx, title, x, y, maxW, lineH) {
  const words = title.split(' ')
  const lines = []
  let cur = ''
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w
    if (ctx.measureText(candidate).width > maxW && cur) {
      lines.push(cur)
      cur = w
    } else {
      cur = candidate
    }
  }
  if (cur) lines.push(cur)
  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineH)
  })
  return Math.min(lines.length, 2)
}

// Dessine l'ensemble des cartels (8 en 2046 futuriste OU 6 en 2006 musée classique papier/laiton) dans 1 seul Atlas (1 draw call !)
function createCartelAtlasTexture(exhibits, discoveredIds, isRetro2006) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = COLS * CELL_W
  canvas.height = ROWS * CELL_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  exhibits.forEach((exhibit, idx) => {
    const col = idx % COLS
    const row = Math.floor(idx / COLS)
    const ox = col * CELL_W
    const oy = row * CELL_H
    const isDiscovered = discoveredIds.includes(exhibit.id)

    ctx.save()
    ctx.translate(ox, oy)

    if (isRetro2006) {
      // Cartel muséal authentique 2006 : papier crème mat, encadrement bronze sobre, zéro néon/glitch
      ctx.fillStyle = '#f3ebdc'
      ctx.fillRect(0, 0, CELL_W, CELL_H)

      ctx.strokeStyle = isDiscovered ? '#4b7a5b' : '#8b6840'
      ctx.lineWidth = 4
      ctx.strokeRect(8, 8, CELL_W - 16, CELL_H - 16)

      ctx.strokeStyle = 'rgba(72, 54, 36, 0.22)'
      ctx.lineWidth = 1.5
      ctx.strokeRect(16, 16, CELL_W - 32, CELL_H - 32)

      // Année éditoriale
      ctx.font = '700 44px "Space Grotesk", Georgia, serif'
      ctx.fillStyle = '#5c4126'
      ctx.textAlign = 'left'
      ctx.fillText(String(exhibit.year), 28, 70)

      // Badge discret
      const badge = isDiscovered ? 'CONSULTÉ ✓' : 'COLLECTION 2006'
      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
      const bw = Math.ceil(ctx.measureText(badge).width) + 22
      ctx.fillStyle = isDiscovered ? 'rgba(75, 122, 91, 0.16)' : 'rgba(139, 104, 64, 0.14)'
      ctx.fillRect(CELL_W - 28 - bw, 36, bw, 30)
      ctx.strokeStyle = isDiscovered ? '#4b7a5b' : '#8b6840'
      ctx.lineWidth = 1.5
      ctx.strokeRect(CELL_W - 28 - bw, 36, bw, 30)
      ctx.fillStyle = isDiscovered ? '#2d573b' : '#5c4126'
      ctx.textAlign = 'center'
      ctx.fillText(badge, CELL_W - 28 - bw * 0.5, 56)

      ctx.textAlign = 'left'
      ctx.font = '700 26px "Space Grotesk", system-ui, sans-serif'
      ctx.fillStyle = '#1e1914'
      const lineCount = drawWrappedTitle(ctx, exhibit.title, 28, 122, CELL_W - 56, 32)

      ctx.font = '400 15px "Space Grotesk", system-ui, sans-serif'
      ctx.fillStyle = '#55493d'
      ctx.fillText(exhibit.subtitle, 28, lineCount > 1 ? 196 : 168, CELL_W - 56)

      ctx.strokeStyle = 'rgba(92, 65, 38, 0.24)'
      ctx.beginPath()
      ctx.moveTo(28, 224)
      ctx.lineTo(CELL_W - 28, 224)
      ctx.stroke()

      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
      ctx.fillStyle = '#75532f'
      ctx.fillText(exhibit.category, 28, 252)

      ctx.fillStyle = '#2d241c'
      ctx.textAlign = 'right'
      ctx.fillText('CLIC / [E] · FICHE', CELL_W - 28, 252)
    } else {
      // Cartel futuriste 2046 : verre obsidienne sobre, accent lumineux
      const accent = isDiscovered ? '#5af0b4' : exhibit.accentColor
      ctx.fillStyle = 'rgba(11, 17, 29, 0.94)'
      ctx.fillRect(0, 0, CELL_W, CELL_H)

      ctx.strokeStyle = isDiscovered ? 'rgba(90, 240, 180, 0.62)' : 'rgba(237, 231, 220, 0.32)'
      ctx.lineWidth = 2.5
      ctx.strokeRect(7, 7, CELL_W - 14, CELL_H - 14)

      ctx.fillStyle = accent
      ctx.fillRect(7, 7, CELL_W - 14, 6)

      ctx.font = '700 54px "Space Grotesk", system-ui, sans-serif'
      ctx.fillStyle = accent
      ctx.textAlign = 'left'
      ctx.fillText(String(exhibit.year), 26, 78)

      const badge = isDiscovered ? 'CONSULTÉ ✓' : 'ARCHIVE 2046'
      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
      const bw = Math.ceil(ctx.measureText(badge).width) + 22
      ctx.fillStyle = isDiscovered ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255, 255, 255, 0.08)'
      ctx.fillRect(CELL_W - 26 - bw, 30, bw, 30)
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.5
      ctx.strokeRect(CELL_W - 26 - bw, 30, bw, 30)
      ctx.fillStyle = isDiscovered ? '#86ffcf' : '#f4eee4'
      ctx.textAlign = 'center'
      ctx.fillText(badge, CELL_W - 26 - bw * 0.5, 50)

      ctx.textAlign = 'left'
      ctx.font = '700 25px "Space Grotesk", system-ui, sans-serif'
      ctx.fillStyle = '#f8f5ef'
      const lineCount = drawWrappedTitle(ctx, exhibit.title, 26, 126, CELL_W - 52, 31)

      ctx.font = '400 15px "Space Grotesk", system-ui, sans-serif'
      ctx.fillStyle = '#b4bfd0'
      ctx.fillText(exhibit.subtitle, 26, lineCount > 1 ? 196 : 168, CELL_W - 52)

      ctx.strokeStyle = 'rgba(237, 231, 220, 0.18)'
      ctx.beginPath()
      ctx.moveTo(26, 224)
      ctx.lineTo(CELL_W - 26, 224)
      ctx.stroke()

      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace'
      ctx.fillStyle = accent
      ctx.fillText(exhibit.category, 26, 252)

      ctx.fillStyle = '#ede7dc'
      ctx.textAlign = 'right'
      ctx.fillText('CLIC / [E] · CONSULTER', CELL_W - 26, 252)
    }

    ctx.restore()
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 aUvRect;
  varying vec2 vUv;
  void main() {
    vUv = aUvRect.xy + uv * aUvRect.zw;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uMap, vUv);
  }
`

const noopRaycast = () => null

// 1 seul InstancedMesh pour TOUS les cartels (8 en 2046 ou 6 en 2006) -> économise 14 draw calls !
export function CartelAtlasLayer({ eraOverride = null, zOffset = 0, interactive = true } = {}) {
  const meshRef = useRef(null)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)
  const setHoveredExhibit = useArchiveStore((state) => state.setHoveredExhibit)

  const effectiveEra = eraOverride ?? eraMode
  const isRetro2006 = effectiveEra === '2006'
  const activeExhibits = isRetro2006 ? RETRO_EXHIBITS : EXHIBITS

  const atlasTexture = useMemo(
    () => createCartelAtlasTexture(activeExhibits, discoveredIds, isRetro2006),
    [activeExhibits, discoveredIds, isRetro2006],
  )

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.18, 0.66)
    const rects = new Float32Array(activeExhibits.length * 4)
    for (let i = 0; i < activeExhibits.length; i += 1) {
      const col = i % COLS
      const row = Math.floor(i / COLS)
      // Three.js flipY = true : row 0 (haut du canvas) est à v = 0.5..1.0, row 1 (bas) est à v = 0.0..0.5
      const u0 = col / COLS
      const v0 = 1 - (row + 1) / ROWS
      rects[i * 4] = u0
      rects[i * 4 + 1] = v0
      rects[i * 4 + 2] = 1 / COLS
      rects[i * 4 + 3] = 1 / ROWS
    }
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(rects, 4))
    return geo
  }, [activeExhibits.length])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: atlasTexture },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [atlasTexture],
  )

  useEffect(() => {
    return () => {
      atlasTexture?.dispose()
      geometry.dispose()
      material.dispose()
    }
  }, [atlasTexture, geometry, material])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const dummy = new THREE.Object3D()
    activeExhibits.forEach((ex, idx) => {
      const [exX, exY, exZ] = ex.position
      const rotY = ex.plaqueRotationY ?? 0
      const dist = isRetro2006 ? 1.08 : 1.18
      const px = exX + Math.sin(rotY) * dist
      const pz = exZ + Math.cos(rotY) * dist
      dummy.position.set(px, exY + (isRetro2006 ? 0.92 : 1.04), pz)
      dummy.rotation.order = 'YXZ'
      dummy.rotation.set(-0.24, rotY, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(idx, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.userData = interactive ? { atlasExhibits: activeExhibits } : {}
  }, [activeExhibits, isRetro2006, interactive])

  if (bedroomIntroActive) return null

  return (
    <instancedMesh
      key={`${isRetro2006 ? 'retro' : 'future'}-${activeExhibits.length}-${zOffset}`}
      ref={meshRef}
      position={[0, 0, zOffset]}
      args={[geometry, material, activeExhibits.length]}
      frustumCulled={false}
      raycast={interactive ? undefined : noopRaycast}
      name={interactive ? 'unified-cartel-atlas' : 'adjacent-cartel-atlas'}
      onClick={
        interactive
          ? (event) => {
              if (typeof event.instanceId !== 'number') return
              const target = activeExhibits[event.instanceId]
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
              const target = activeExhibits[event.instanceId]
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
  )
}
