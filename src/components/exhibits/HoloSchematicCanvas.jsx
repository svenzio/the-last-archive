import { useEffect, useRef } from 'react'

// Pré-calcule des sommets et arêtes 3D par innovation (0 allocation mémoire dans la boucle RAF)
function buildSchematicModel(holoType) {
  const verts = []
  const edges = []
  const nodes = []

  const addVert = (x, y, z) => {
    const idx = verts.length / 3
    verts.push(x, y, z)
    return idx
  }

  if (holoType === 'fusionTorus') {
    // Tokamak toroïdal + bobines supraconductrices REBCO
    const rings = 14
    const segs = 8
    const R = 1.05
    const r = 0.36
    for (let i = 0; i < rings; i += 1) {
      const u = (i / rings) * Math.PI * 2
      const cu = Math.cos(u)
      const su = Math.sin(u)
      for (let j = 0; j < segs; j += 1) {
        const v = (j / segs) * Math.PI * 2
        const rad = R + r * Math.cos(v)
        addVert(rad * cu, r * Math.sin(v), rad * su)
      }
    }
    for (let i = 0; i < rings; i += 1) {
      const ni = (i + 1) % rings
      for (let j = 0; j < segs; j += 1) {
        const nj = (j + 1) % segs
        const a = i * segs + j
        edges.push(a, i * segs + nj, a, ni * segs + j)
      }
    }
    // Plasma central en hélice
    for (let i = 0; i < rings; i += 1) {
      const u = (i / rings) * Math.PI * 2
      nodes.push(addVert(R * Math.cos(u), Math.sin(u * 3) * 0.12, R * Math.sin(u)))
    }
  } else if (holoType === 'neuralNet') {
    // Réseau neuronal distillé 4-bit en 3 couches 3D
    const layers = [
      { x: -1.05, pts: [[-0.6, -0.5], [0, -0.7], [0.6, -0.5], [-0.4, 0.5], [0.4, 0.5]] },
      { x: 0.0, pts: [[-0.75, 0], [0, -0.75], [0.75, 0], [0, 0.75], [0, 0]] },
      { x: 1.05, pts: [[-0.45, -0.35], [0.45, -0.35], [0, 0.55]] },
    ]
    const layerIds = layers.map((layer) =>
      layer.pts.map(([py, pz]) => {
        const id = addVert(layer.x, py, pz)
        nodes.push(id)
        return id
      }),
    )
    for (let l = 0; l < layerIds.length - 1; l += 1) {
      for (const a of layerIds[l]) {
        for (const b of layerIds[l + 1]) {
          edges.push(a, b)
        }
      }
    }
  } else if (holoType === 'solarCity') {
    // Tour bioclimatique solaire à terrasses hexagonales + voile photovoltaïque
    const levels = [-1.0, -0.45, 0.1, 0.65, 1.1]
    const radii = [0.95, 0.85, 0.72, 0.56, 0.32]
    const ringIds = levels.map((y, li) => {
      const rad = radii[li]
      const ids = []
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2 + li * 0.16
        const id = addVert(Math.cos(a) * rad, y, Math.sin(a) * rad)
        ids.push(id)
        if (li === 1 || li === 3) nodes.push(id)
      }
      return ids
    })
    for (let li = 0; li < ringIds.length; li += 1) {
      for (let k = 0; k < 6; k += 1) {
        edges.push(ringIds[li][k], ringIds[li][(k + 1) % 6])
        if (li < ringIds.length - 1) {
          edges.push(ringIds[li][k], ringIds[li + 1][k])
        }
      }
    }
  } else if (holoType === 'dnaHelix') {
    // Double hélice ARNm / édition cellulaire programmable
    const steps = 16
    const strandA = []
    const strandB = []
    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1)
      const y = (t - 0.5) * 2.15
      const a = t * Math.PI * 3.2
      const idA = addVert(Math.cos(a) * 0.66, y, Math.sin(a) * 0.66)
      const idB = addVert(Math.cos(a + Math.PI) * 0.66, y, Math.sin(a + Math.PI) * 0.66)
      strandA.push(idA)
      strandB.push(idB)
      if (i % 2 === 0) {
        nodes.push(idA, idB)
        edges.push(idA, idB)
      }
      if (i > 0) {
        edges.push(strandA[i - 1], idA, strandB[i - 1], idB)
      }
    }
  } else if (holoType === 'quantumBloch') {
    // Sphère de Bloch photonique + anneaux de phase + vecteur d'état qubit
    const segs = 18
    for (let axis = 0; axis < 3; axis += 1) {
      const base = verts.length / 3
      for (let i = 0; i < segs; i += 1) {
        const a = (i / segs) * Math.PI * 2
        if (axis === 0) addVert(Math.cos(a), Math.sin(a), 0)
        else if (axis === 1) addVert(Math.cos(a), 0, Math.sin(a))
        else addVert(0, Math.cos(a), Math.sin(a))
      }
      for (let i = 0; i < segs; i += 1) {
        edges.push(base + i, base + ((i + 1) % segs))
      }
    }
    const origin = addVert(0, 0, 0)
    const stateVec = addVert(0.62, 0.74, 0.32)
    const poleN = addVert(0, 1.15, 0)
    const poleS = addVert(0, -1.15, 0)
    edges.push(origin, stateVec, poleS, poleN)
    nodes.push(origin, stateVec, poleN, poleS)
  } else if (holoType === 'orbitalRing') {
    // Sphère terrestre fil-de-fer + anneau géostationnaire de collecteurs solaires
    const segs = 16
    for (let ring = 0; ring < 3; ring += 1) {
      const base = verts.length / 3
      const lat = (ring - 1) * 0.45
      const r = Math.cos(lat) * 0.58
      const y = Math.sin(lat) * 0.58
      for (let i = 0; i < segs; i += 1) {
        const a = (i / segs) * Math.PI * 2
        addVert(Math.cos(a) * r, y, Math.sin(a) * r)
      }
      for (let i = 0; i < segs; i += 1) {
        edges.push(base + i, base + ((i + 1) % segs))
      }
    }
    // Anneau orbital solaire + 4 panneaux collecteurs
    const orbBase = verts.length / 3
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2
      const id = addVert(Math.cos(a) * 1.24, Math.sin(a * 2) * 0.08, Math.sin(a) * 1.24)
      if (i % 5 === 0) nodes.push(id)
    }
    for (let i = 0; i < 20; i += 1) {
      edges.push(orbBase + i, orbBase + ((i + 1) % 20))
    }
  } else {
    // carbonLattice / bioCrystal : réseau cristallin géodésique auto-réparant
    const phi = (1 + Math.sqrt(5)) / 2
    const raw = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ]
    const norm = 0.62
    for (const [x, y, z] of raw) {
      nodes.push(addVert(x * norm, y * norm, z * norm))
    }
    for (let i = 0; i < raw.length; i += 1) {
      for (let j = i + 1; j < raw.length; j += 1) {
        const d = Math.hypot(
          raw[i][0] - raw[j][0],
          raw[i][1] - raw[j][1],
          raw[i][2] - raw[j][2],
        )
        if (d < 2.15) edges.push(i, j)
      }
    }
    // Noyau interne
    const core = addVert(0, 0, 0)
    nodes.push(core)
    for (let i = 0; i < 6; i += 1) {
      edges.push(core, i * 2)
    }
  }

  return {
    verts: new Float32Array(verts),
    edges: new Uint16Array(edges),
    nodes: new Uint16Array(nodes),
    projX: new Float32Array(verts.length / 3),
    projY: new Float32Array(verts.length / 3),
    projZ: new Float32Array(verts.length / 3),
  }
}

export function HoloSchematicCanvas({ holoType = 'neuralNet', accentColor = '#38bdf8', code = 'ARC-2046' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const model = buildSchematicModel(holoType)
    const { verts, edges, nodes, projX, projY, projZ } = model
    const vCount = verts.length / 3
    const w = canvas.width
    const h = canvas.height
    const cx = w * 0.5
    const cy = h * 0.48
    const scale = Math.min(w, h) * 0.34

    let rafId = 0
    const startTime = performance.now()

    const render = (now) => {
      const t = (now - startTime) * 0.001
      const rotY = t * 0.62
      const rotX = 0.34 + Math.sin(t * 0.45) * 0.16
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)

      ctx.clearRect(0, 0, w, h)

      // Halo optique radial
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.52)
      bg.addColorStop(0, 'rgba(20, 110, 168, 0.28)')
      bg.addColorStop(0.65, 'rgba(6, 18, 32, 0.78)')
      bg.addColorStop(1, 'rgba(4, 10, 20, 0.94)')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Grille perspective de projection au sol
      ctx.strokeStyle = 'rgba(110, 224, 255, 0.16)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(cx, h - 24, w * 0.34, 12, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(cx, h - 24, w * 0.2, 6.5, 0, 0, Math.PI * 2)
      ctx.stroke()

      // Projection 3D -> 2D dans tableaux pré-alloués (0 allocation GC)
      for (let i = 0; i < vCount; i += 1) {
        const vx = verts[i * 3]
        const vy = verts[i * 3 + 1]
        const vz = verts[i * 3 + 2]

        const x1 = vx * cosY - vz * sinY
        const z1 = vx * sinY + vz * cosY
        const y2 = vy * cosX - z1 * sinX
        const z2 = vy * sinX + z1 * cosX

        const persp = 3.2 / (3.2 - z2)
        projX[i] = cx + x1 * scale * persp
        projY[i] = cy - y2 * scale * persp
        projZ[i] = z2
      }

      // Arêtes vectorielles 3D
      ctx.strokeStyle = accentColor
      ctx.lineWidth = 1.15
      for (let e = 0; e < edges.length; e += 2) {
        const a = edges[e]
        const b = edges[e + 1]
        const depth = (projZ[a] + projZ[b]) * 0.5
        ctx.globalAlpha = Math.max(0.18, Math.min(0.95, 0.56 + depth * 0.32))
        ctx.beginPath()
        ctx.moveTo(projX[a], projY[a])
        ctx.lineTo(projX[b], projY[b])
        ctx.stroke()
      }

      // Nœuds lumineux actifs
      ctx.globalAlpha = 1
      for (let n = 0; n < nodes.length; n += 1) {
        const idx = nodes[n]
        const pulse = 2.1 + Math.sin(t * 3.2 + n * 0.9) * 0.8
        ctx.fillStyle = '#f8e0a2'
        ctx.beginPath()
        ctx.arc(projX[idx], projY[idx], pulse, 0, Math.PI * 2)
        ctx.fill()
      }

      // Ligne de scan optique descendante
      const scanY = ((t * 58) % (h - 16)) + 8
      const scanGrad = ctx.createLinearGradient(0, scanY - 10, 0, scanY + 10)
      scanGrad.addColorStop(0, 'rgba(110, 232, 255, 0)')
      scanGrad.addColorStop(0.5, 'rgba(110, 232, 255, 0.24)')
      scanGrad.addColorStop(1, 'rgba(110, 232, 255, 0)')
      ctx.fillStyle = scanGrad
      ctx.fillRect(0, scanY - 10, w, 20)

      // Télémétrie discrète de projection
      ctx.fillStyle = 'rgba(205, 240, 255, 0.78)'
      ctx.font = '600 9.5px "IBM Plex Mono", Consolas, monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`SCHÉMA 3D // ${code}`, 10, 18)
      ctx.textAlign = 'right'
      const deg = Math.round(((rotY * 180) / Math.PI) % 360)
      ctx.fillText(`AZ ${String(deg).padStart(3, '0')}°`, w - 10, 18)

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [holoType, accentColor, code])

  return (
    <div className="holo-schematic-stage" data-testid="holo-schematic-canvas">
      <canvas
        ref={canvasRef}
        width={284}
        height={216}
        className="holo-schematic-stage__canvas"
        aria-label={`Hologramme vectoriel 3D animé de ${code}`}
      />
      <span className="holo-schematic-stage__label">PROJECTION VECTORIELLE TEMPS RÉEL</span>
    </div>
  )
}
