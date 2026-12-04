import * as THREE from 'three'
import {
  HALF_LENGTH,
  PORTAL_HEIGHT,
  PORTAL_WIDTH,
  SOUTH_EXIT_HEIGHT,
  SOUTH_EXIT_WIDTH,
} from '../../constants/museumLayout'

// Panneau double-face / double-zone : 1 seul Atlas (haut = Portail Nord, bas = Sortie Sud Esplanade) -> 1 draw call !
export function createArchwaySignsGeometry() {
  // Quad 1 : Panneau Portail Nord au-dessus du linteau monumental (z = -HALF_LENGTH + 0.42), UV v ∈ [0.5, 1.0]
  // Quad 2 : Panneau Sortie Sud au-dessus de la colonnade Sud (z = +HALF_LENGTH - 0.44), UV v ∈ [0.0, 0.5]
  const nW = Math.min(4.8, PORTAL_WIDTH - 0.2)
  const nH = 0.64
  const nY = PORTAL_HEIGHT + 0.82
  const nZ = -HALF_LENGTH + 0.42

  const sW = Math.min(6.0, SOUTH_EXIT_WIDTH - 0.4)
  const sH = 0.64
  const sY = SOUTH_EXIT_HEIGHT + 0.82
  const sZ = HALF_LENGTH - 0.44

  const positions = new Float32Array([
    // Quad Nord (face +Z)
    -nW / 2, nY + nH / 2, nZ,
    -nW / 2, nY - nH / 2, nZ,
     nW / 2, nY - nH / 2, nZ,
     nW / 2, nY + nH / 2, nZ,
    // Quad Sud (face -Z : gauche vu depuis l'intérieur est +X, droite est -X)
     sW / 2, sY + sH / 2, sZ,
     sW / 2, sY - sH / 2, sZ,
    -sW / 2, sY - sH / 2, sZ,
    -sW / 2, sY + sH / 2, sZ,
  ])

  const uvs = new Float32Array([
    0, 1.0, 0, 0.5, 1, 0.5, 1, 1.0,
    0, 0.5, 0, 0.0, 1, 0.0, 1, 0.5,
  ])

  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]
  const geo = new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

export function createArchwaySignsTexture(isRetro2006, isDirectPortalActive) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const rowH = 192

  // 1. Moitié haute (v = 0.5..1.0) : Panneau Portail Nord
  ctx.save()
  if (isDirectPortalActive) {
    if (!isRetro2006) {
      // En 2046 -> panneau chaleureux « ← VERS LE MUSÉE 2006 »
      ctx.fillStyle = '#2d2217'
      ctx.fillRect(0, 0, 1024, rowH)
      ctx.strokeStyle = '#d4a359'
      ctx.lineWidth = 6
      ctx.strokeRect(8, 8, 1008, rowH - 16)
      ctx.fillStyle = '#f5dfb8'
      ctx.font = '700 48px "Space Grotesk", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.fillText('VERS LE MUSÉE 2006 ↑', 512, 92)
      ctx.fillStyle = '#d4a359'
      ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace'
      ctx.fillText('AVANCEZ TOUT DROIT POUR TRAVERSER · OU [X]', 512, 144)
    } else {
      // En 2006 -> panneau lumineux « VERS LE MUSÉE 2046 ↑ »
      ctx.fillStyle = '#0c1c2e'
      ctx.fillRect(0, 0, 1024, rowH)
      ctx.strokeStyle = '#4ad8ff'
      ctx.lineWidth = 6
      ctx.strokeRect(8, 8, 1008, rowH - 16)
      ctx.fillStyle = '#eef9ff'
      ctx.font = '700 48px "Space Grotesk", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('VERS LE MUSÉE 2046 ↑', 512, 92)
      ctx.fillStyle = '#6fe2ff'
      ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace'
      ctx.fillText('AVANCEZ TOUT DROIT POUR TRAVERSER · OU [X]', 512, 144)
    }
  } else {
    // Mode Histoire avant fin : bandeau discret Portail Nord / Salle 2
    ctx.fillStyle = isRetro2006 ? '#2d2217' : '#0f1b2b'
    ctx.fillRect(0, 0, 1024, rowH)
    ctx.strokeStyle = isRetro2006 ? '#c79753' : '#d9a05b'
    ctx.lineWidth = 5
    ctx.strokeRect(8, 8, 1008, rowH - 16)
    ctx.fillStyle = '#f6efe2'
    ctx.font = '700 42px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(isRetro2006 ? 'SORTIE 2006 · QCM 2 [Q]' : 'PORTAIL NORD · SALLE 2', 512, 96)
    ctx.fillStyle = '#e0b775'
    ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText(isRetro2006 ? 'VALIDEZ LE QCM 2 POUR REVENIR EN 2026' : 'RÉUSSISSEZ LE QCM 1 (80 %) POUR OUVRIR', 512, 144)
  }
  ctx.restore()

  // 2. Moitié basse (v = 0.0..0.5) : Panneau Sortie Sud -> Grande Esplanade Extérieure
  ctx.save()
  ctx.translate(0, rowH)
  if (isRetro2006) {
    ctx.fillStyle = '#f3ebd8'
    ctx.fillRect(0, 0, 1024, rowH)
    ctx.strokeStyle = '#8b6840'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, 1008, rowH - 16)
    ctx.fillStyle = '#2d2216'
    ctx.font = '700 44px "Space Grotesk", Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('SORTIE DU MUSÉE — ESPLANADE', 512, 92)
    ctx.fillStyle = '#75532f'
    ctx.font = '600 23px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText('PLACE EUROPÉENNE · LILLE 2006 · ACCÈS LIBRE', 512, 144)
  } else {
    ctx.fillStyle = '#0c1828'
    ctx.fillRect(0, 0, 1024, rowH)
    ctx.strokeStyle = '#d9b26a'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, 1008, rowH - 16)
    ctx.fillStyle = '#f4f9ff'
    ctx.font = '700 44px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SORTIE DU MUSÉE — ESPLANADE', 512, 92)
    ctx.fillStyle = '#8be4ff'
    ctx.font = '600 23px "IBM Plex Mono", Consolas, monospace'
    ctx.fillText('MÉGALOPOLE SOLAIRE 2046 · PROMENADE PANORAMIQUE', 512, 144)
  }
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
