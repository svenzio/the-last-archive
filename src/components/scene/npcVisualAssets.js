import * as THREE from 'three'

// ============================================================================
// UTILITAIRE DE FUSION DE GÉOMÉTRIES COLORÉES (0 dépendance, dispose auto)
// ============================================================================
const _mergeMat = new THREE.Matrix4()
const _mergeEuler = new THREE.Euler()
const _mergePos = new THREE.Vector3()
const _mergeQuat = new THREE.Quaternion()
const _mergeScale = new THREE.Vector3()
const _mergeNormalMat = new THREE.Matrix3()
const _tmpVec = new THREE.Vector3()
const _tmpCol = new THREE.Color()

function mergeColoredParts(parts) {
  const prepared = []
  let totalVertices = 0

  for (let p = 0; p < parts.length; p += 1) {
    const part = parts[p]
    const nonIndexed = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone()
    if (!nonIndexed.getAttribute('normal')) {
      nonIndexed.computeVertexNormals()
    }
    const posAttr = nonIndexed.getAttribute('position')
    const normAttr = nonIndexed.getAttribute('normal')
    const uvAttr = nonIndexed.getAttribute('uv')
    const count = posAttr.count
    totalVertices += count

    _mergePos.set(part.tx ?? 0, part.ty ?? 0, part.tz ?? 0)
    _mergeEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ')
    _mergeQuat.setFromEuler(_mergeEuler)
    _mergeScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
    _mergeMat.compose(_mergePos, _mergeQuat, _mergeScale)
    _mergeNormalMat.getNormalMatrix(_mergeMat)

    prepared.push({
      nonIndexed,
      posAttr,
      normAttr,
      uvAttr,
      count,
      matrix: _mergeMat.clone(),
      normalMatrix: _mergeNormalMat.clone(),
      color: part.color ?? '#ffffff',
      colorFn: part.colorFn ?? null,
    })

    // Libère immédiatement la sous-géométrie temporaire fournie par l'appelant
    part.geo.dispose()
  }

  const positions = new Float32Array(totalVertices * 3)
  const normals = new Float32Array(totalVertices * 3)
  const uvs = new Float32Array(totalVertices * 2)
  const colors = new Float32Array(totalVertices * 3)

  let offset = 0
  for (let p = 0; p < prepared.length; p += 1) {
    const item = prepared[p]
    const { posAttr, normAttr, uvAttr, count, matrix, normalMatrix, color, colorFn } = item
    _tmpCol.set(color)

    for (let i = 0; i < count; i += 1) {
      const lx = posAttr.getX(i)
      const ly = posAttr.getY(i)
      const lz = posAttr.getZ(i)

      _tmpVec.set(lx, ly, lz).applyMatrix4(matrix)
      const v3 = (offset + i) * 3
      positions[v3] = _tmpVec.x
      positions[v3 + 1] = _tmpVec.y
      positions[v3 + 2] = _tmpVec.z

      if (colorFn) {
        colorFn(lx, ly, lz, _tmpVec.x, _tmpVec.y, _tmpVec.z, _tmpCol)
      }
      colors[v3] = _tmpCol.r
      colors[v3 + 1] = _tmpCol.g
      colors[v3 + 2] = _tmpCol.b

      _tmpVec.set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i))
      _tmpVec.applyMatrix3(normalMatrix).normalize()
      normals[v3] = _tmpVec.x
      normals[v3 + 1] = _tmpVec.y
      normals[v3 + 2] = _tmpVec.z

      const v2 = (offset + i) * 2
      uvs[v2] = uvAttr ? uvAttr.getX(i) : 0.5
      uvs[v2 + 1] = uvAttr ? uvAttr.getY(i) : 0.5
    }

    offset += count
    item.nonIndexed.dispose()
  }

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  merged.computeBoundingSphere()
  return merged
}

// ============================================================================
// 1. ASSETS PROCÉDURAUX ROBOTS / ANDROÏDES 2046 (Detroit / Boston Dynamics)
// ============================================================================

export function createRobotChassisGeometry() {
  // Coque pectorale sculptée (épaules biseautées larges, taille affinée, plastron avancé +Z)
  const chest = new THREE.CylinderGeometry(0.185, 0.125, 0.34, 12, 4, false)
  const cPos = chest.getAttribute('position')
  for (let i = 0; i < cPos.count; i += 1) {
    let x = cPos.getX(i)
    let y = cPos.getY(i)
    let z = cPos.getZ(i)
    const yn = (y + 0.17) / 0.34 // 0 bas -> 1 épaules
    // Profil plus plat en profondeur, épaules légèrement athlétiques
    z *= 0.68 + 0.08 * Math.sin(yn * Math.PI)
    if (z > 0) {
      // Plastron thoracique biseauté vers l'avant
      z += 0.028 * Math.sin(yn * Math.PI) * Math.max(0, 1 - Math.abs(x) * 4.5)
    } else {
      // Crête dorsale légère
      z -= 0.014 * Math.max(0, 1 - Math.abs(x) * 6.0)
    }
    // Biseautage des trapèzes sur la rangée supérieure
    if (yn > 0.85) {
      y -= Math.abs(x) * 0.14
    }
    cPos.setXYZ(i, x, y, z)
  }
  chest.computeVertexNormals()

  // Taille articulée fibre de carbone (squelette interne mécanique)
  const waist = new THREE.CylinderGeometry(0.106, 0.114, 0.17, 10, 2)
  const wPos = waist.getAttribute('position')
  for (let i = 0; i < wPos.count; i += 1) {
    wPos.setZ(i, wPos.getZ(i) * 0.78)
  }
  waist.computeVertexNormals()

  // Bassin céramique profilé
  const pelvis = new THREE.CylinderGeometry(0.132, 0.108, 0.145, 10, 1)
  const pPos = pelvis.getAttribute('position')
  for (let i = 0; i < pPos.count; i += 1) {
    pPos.setZ(i, pPos.getZ(i) * 0.72)
  }
  pelvis.computeVertexNormals()

  // Épaulières biseautées (style châssis céramique haut de gamme)
  const pauldronL = new THREE.SphereGeometry(0.088, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const pauldronR = new THREE.SphereGeometry(0.088, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62)

  // Collerette cervicale carbone + plastron pectoral biseauté net (zéro interpolation vertex floue)
  const collarBase = new THREE.CylinderGeometry(0.068, 0.092, 0.048, 12)
  const sternumPlate = new THREE.BoxGeometry(0.068, 0.14, 0.022)
  const spineRib = new THREE.BoxGeometry(0.052, 0.24, 0.04)

  return mergeColoredParts([
    {
      geo: chest,
      ty: 0.085,
      colorFn: (_lx, ly, _lz, _wx, _wy, _wz, out) => {
        out.set(ly < -0.125 ? '#d0dbe6' : '#ffffff')
      },
    },
    { geo: sternumPlate, ty: 0.105, tz: 0.128, rx: -0.06, color: '#394758' },
    { geo: waist, ty: -0.155, color: '#242c37' },
    {
      geo: pelvis,
      ty: -0.275,
      colorFn: (_lx, ly, _lz, _wx, _wy, _wz, out) => {
        out.set(ly < -0.03 ? '#262f3b' : '#e6eef6')
      },
    },
    { geo: pauldronL, tx: -0.188, ty: 0.168, rz: 0.36, sx: 1.02, sy: 0.72, sz: 0.94, color: '#f3f7fb' },
    { geo: pauldronR, tx: 0.188, ty: 0.168, rz: -0.36, sx: 1.02, sy: 0.72, sz: 0.94, color: '#f3f7fb' },
    { geo: collarBase, ty: 0.242, color: '#28323f' },
    { geo: spineRib, ty: -0.04, tz: -0.092, color: '#222a35' },
  ])
}

export function createRobotHeadGeometry() {
  // Casque / tête androïde ovoïde facettée profilée (+Z = face avant)
  const skull = new THREE.SphereGeometry(1, 14, 10)
  const pos = skull.getAttribute('position')
  for (let i = 0; i < pos.count; i += 1) {
    const ux = pos.getX(i)
    const uy = pos.getY(i)
    const uz = pos.getZ(i)

    let x = ux * 0.098
    let y = uy * 0.124
    let z = uz * 0.118

    // Affinage élégant de la mâchoire vers le menton
    if (uy < 0) {
      const jawT = Math.min(1, -uy)
      x *= 1 - 0.34 * jawT
      if (uz > 0) {
        z += 0.012 * Math.sin(jawT * Math.PI)
      } else {
        // Rentrée aérodynamique de la nuque
        z *= 1 - 0.22 * jawT
      }
    } else {
      // Crâne légèrement profilé vers l'arrière (ligne Detroit / Boston Dynamics)
      if (uz < 0) {
        z -= 0.014 * Math.sin(uy * Math.PI)
      }
    }

    // Légère facette de réception de la visière sur le front / bandeau optique (+Z)
    if (uz > 0.45 && uy > -0.22 && uy < 0.42) {
      z -= 0.009 * (uz - 0.45)
    }

    pos.setXYZ(i, x, y, z)
  }
  skull.computeVertexNormals()

  // Capteurs audio / tempes carbone
  const earL = new THREE.CylinderGeometry(0.028, 0.032, 0.022, 10)
  const earR = new THREE.CylinderGeometry(0.028, 0.032, 0.022, 10)

  // Cou articulé carbone reliant solidement le crâne à la collerette du torse
  const neck = new THREE.CylinderGeometry(0.044, 0.056, 0.125, 10)
  const neckRing = new THREE.CylinderGeometry(0.053, 0.055, 0.024, 10)

  return mergeColoredParts([
    {
      geo: skull,
      colorFn: (_lx, ly, lz, _wx, _wy, _wz, out) => {
        // Mentonnière légèrement plus sombre pour accentuer le profil mécanique
        if (ly < -0.055 && lz > 0.02) {
          out.set('#d5e0ec')
        } else {
          out.set('#ffffff')
        }
      },
    },
    { geo: earL, tx: -0.095, ty: 0.004, tz: -0.008, rz: Math.PI * 0.5, color: '#27313f' },
    { geo: earR, tx: 0.095, ty: 0.004, tz: -0.008, rz: Math.PI * 0.5, color: '#27313f' },
    { geo: neck, ty: -0.145, tz: -0.01, color: '#222a35' },
    { geo: neckRing, ty: -0.118, tz: -0.008, color: '#8b99aa' },
  ])
}

export function createRobotVisorGeometry() {
  // Bandeau optique incurvé épousant parfaitement la face avant (+Z) du casque robot
  const segU = 14
  const segV = 4
  const halfAngle = 1.18 // ~±67° autour de +Z
  const yTop = 0.054
  const yBot = -0.034

  const vertCount = (segU + 1) * (segV + 1)
  const positions = new Float32Array(vertCount * 3)
  const uvs = new Float32Array(vertCount * 2)

  let ptr = 0
  let uvPtr = 0
  for (let row = 0; row <= segV; row += 1) {
    const vNorm = row / segV // 0 haut -> 1 bas
    const y = THREE.MathUtils.lerp(yTop, yBot, vNorm)
    const yNorm = y / 0.124
    const latScale = Math.sqrt(Math.max(0.25, 1 - yNorm * yNorm))
    const jawNarrow = y < 0 ? 1 - 0.28 * Math.min(1, -y / 0.12) : 1

    for (let col = 0; col <= segU; col += 1) {
      const u = col / segU
      const alpha = (u - 0.5) * 2 * halfAngle
      // Léger effilement vertical vers les tempes pour une visière aérodynamique
      const templePinch = 1 - 0.26 * Math.pow(Math.abs(u - 0.5) * 2, 2)
      const py = y * templePinch + 0.008

      const rX = (0.1045 * latScale * jawNarrow)
      const rZ = (0.1215 * latScale)
      const px = -Math.sin(alpha) * rX
      const pz = Math.cos(alpha) * rZ

      positions[ptr] = px
      positions[ptr + 1] = py
      positions[ptr + 2] = pz
      ptr += 3

      uvs[uvPtr] = u
      uvs[uvPtr + 1] = 1 - vNorm
      uvPtr += 2
    }
  }

  const indices = []
  const stride = segU + 1
  for (let row = 0; row < segV; row += 1) {
    for (let col = 0; col < segU; col += 1) {
      const a = row * stride + col
      const b = (row + 1) * stride + col
      const c = (row + 1) * stride + (col + 1)
      const d = row * stride + (col + 1)
      // Normales orientées vers l'extérieur (+Z)
      indices.push(a, d, b)
      indices.push(d, c, b)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

export function createRobotArmGeometry() {
  // Pivot exact à l'épaule (y = 0), bras articulé fibre de carbone + coques céramiques nettes jusqu'à y = -0.60
  const shoulderBall = new THREE.SphereGeometry(0.045, 8, 6)
  const upperCore = new THREE.CylinderGeometry(0.034, 0.031, 0.25, 8)
  const upperShell = new THREE.CylinderGeometry(0.044, 0.038, 0.17, 8)
  const elbowDrum = new THREE.CylinderGeometry(0.034, 0.034, 0.054, 8)
  const forearmCore = new THREE.CylinderGeometry(0.03, 0.025, 0.25, 8)
  const forearmShell = new THREE.CylinderGeometry(0.039, 0.031, 0.175, 8)
  const wristJoint = new THREE.SphereGeometry(0.025, 7, 6)
  const hand = new THREE.BoxGeometry(0.042, 0.092, 0.064)

  return mergeColoredParts([
    { geo: shoulderBall, color: '#222a35' },
    { geo: upperCore, ty: -0.145, color: '#242d39' },
    { geo: upperShell, ty: -0.145, color: '#eef4fa' },
    { geo: elbowDrum, ty: -0.285, tz: -0.004, rz: Math.PI * 0.5, color: '#1f2630' },
    { geo: forearmCore, ty: -0.415, tz: 0.022, rx: -0.17, color: '#242d39' },
    { geo: forearmShell, ty: -0.412, tz: 0.022, rx: -0.17, color: '#f2f7fc' },
    { geo: wristJoint, ty: -0.535, tz: 0.044, color: '#1e252f' },
    { geo: hand, ty: -0.585, tz: 0.052, rx: -0.12, color: '#2e3846' },
  ])
}

export function createRobotLegGeometry() {
  // Pivot exact à la hanche (y = 0), semelle au sol à y = -0.84 (coques titane nettes + articulations carbone)
  const hipBall = new THREE.SphereGeometry(0.052, 8, 6)
  const thighCore = new THREE.CylinderGeometry(0.052, 0.044, 0.37, 8)
  const thighArmor = new THREE.CylinderGeometry(0.066, 0.053, 0.26, 10)
  const kneeDrum = new THREE.CylinderGeometry(0.046, 0.046, 0.072, 8)
  const kneeCap = new THREE.BoxGeometry(0.064, 0.074, 0.042)
  const shinCore = new THREE.CylinderGeometry(0.038, 0.032, 0.36, 8)
  const shinArmor = new THREE.CylinderGeometry(0.051, 0.039, 0.25, 10)
  const ankle = new THREE.SphereGeometry(0.033, 7, 6)
  const foot = new THREE.BoxGeometry(0.09, 0.05, 0.21)

  return mergeColoredParts([
    { geo: hipBall, color: '#212832' },
    { geo: thighCore, ty: -0.21, color: '#242c38' },
    { geo: thighArmor, ty: -0.205, tz: 0.008, color: '#f0f5fb' },
    { geo: kneeDrum, ty: -0.415, rz: Math.PI * 0.5, color: '#1f2630' },
    { geo: kneeCap, ty: -0.415, tz: 0.036, color: '#d7e2ee' },
    { geo: shinCore, ty: -0.605, tz: -0.008, rx: 0.04, color: '#222a35' },
    { geo: shinArmor, ty: -0.602, tz: 0.002, rx: 0.04, color: '#eaf2fa' },
    { geo: ankle, ty: -0.785, color: '#1d242e' },
    {
      geo: foot,
      ty: -0.815,
      tz: 0.045,
      colorFn: (_lx, ly, lz, _wx, _wy, _wz, out) => {
        out.set(ly > 0.004 && lz > 0.02 ? '#d3dfec' : '#232a35')
      },
    },
  ])
}

export function createRobotCeramicTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#f5f8fc'
  ctx.fillRect(0, 0, 256, 256)

  // Micro-brossage titane très discret
  for (let y = 0; y < 256; y += 2) {
    const shade = 240 + ((y * 7) % 12)
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${Math.min(255, shade + 6)})`
    ctx.fillRect(0, y, 256, 1)
  }

  // Lignes de jointure de panneaux céramiques ultra-fines
  ctx.strokeStyle = 'rgba(42, 56, 74, 0.18)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(128, 0)
  ctx.lineTo(128, 256)
  ctx.moveTo(0, 92)
  ctx.lineTo(256, 92)
  ctx.moveTo(0, 184)
  ctx.lineTo(256, 184)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

export function createRobotVisorEmissiveTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Fond noir absolu (emissive = 0 sur la vitre obsidienne)
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, 256, 128)

  // Fin halo horizontal doux du bandeau LED optique
  const halo = ctx.createLinearGradient(0, 48, 0, 76)
  halo.addColorStop(0, 'rgba(255, 255, 255, 0)')
  halo.addColorStop(0.38, 'rgba(255, 255, 255, 0.25)')
  halo.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)')
  halo.addColorStop(0.62, 'rgba(255, 255, 255, 0.25)')
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(18, 48, 220, 28)

  // Liseré central razor-sharp qui s'effile aux tempes
  const lineGrad = ctx.createLinearGradient(14, 0, 242, 0)
  lineGrad.addColorStop(0, 'rgba(255, 255, 255, 0)')
  lineGrad.addColorStop(0.14, 'rgba(255, 255, 255, 0.92)')
  lineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)')
  lineGrad.addColorStop(0.86, 'rgba(255, 255, 255, 0.92)')
  lineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = lineGrad
  ctx.fillRect(14, 59, 228, 6)

  // Deux micro-capteurs optiques subtils évoquant un regard focalisé
  for (const cx of [96, 160]) {
    const pip = ctx.createRadialGradient(cx, 62, 1, cx, 62, 10)
    pip.addColorStop(0, 'rgba(255, 255, 255, 1)')
    pip.addColorStop(0.45, 'rgba(255, 255, 255, 0.55)')
    pip.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = pip
    ctx.beginPath()
    ctx.arc(cx, 62, 10, 0, Math.PI * 2)
    ctx.fill()
  }

  // Atténue les coins extrêmes
  const edgeMask = ctx.createLinearGradient(0, 0, 256, 0)
  edgeMask.addColorStop(0, 'rgba(0,0,0,1)')
  edgeMask.addColorStop(0.08, 'rgba(0,0,0,0)')
  edgeMask.addColorStop(0.92, 'rgba(0,0,0,0)')
  edgeMask.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.fillStyle = edgeMask
  ctx.fillRect(0, 0, 256, 128)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

// ============================================================================
// 2. ASSETS PROCÉDURAUX HUMAINS STYLE PS3 (2006) — TÊTE SCULPTÉE + ATLAS VISAGES
// ============================================================================

export function createPs3HeadGeometry() {
  // Sphère semi-polygonale dédiée (12×10) : couture à l'arrière (-Z), visage centré à u = 0.5 (+Z)
  // v ∈ [0.12, 1.0] pour le crâne/visage ; cou intégré mappé sur la bande v ∈ [0.01, 0.11]
  const wSeg = 12
  const hSeg = 10
  const neckSeg = 10

  const headVertCount = (wSeg + 1) * (hSeg + 1)
  const neckVertCount = (neckSeg + 1) * 2
  const totalVerts = headVertCount + neckVertCount

  const positions = new Float32Array(totalVerts * 3)
  const uvs = new Float32Array(totalVerts * 2)
  const indices = []

  const rxBase = 0.106
  const ryBase = 0.134
  const rzBase = 0.118

  let pPtr = 0
  let uPtr = 0

  for (let row = 0; row <= hSeg; row += 1) {
    const t = row / hSeg // 0 sommet crâne -> 1 dessous menton
    const theta = t * Math.PI
    const sinT = Math.sin(theta)
    const cosT = Math.cos(theta)
    const vUv = 0.12 + (1 - t) * 0.88

    for (let col = 0; col <= wSeg; col += 1) {
      const u = col / wSeg
      // alpha = 0 à u = 0.5 (+Z face avant), ±PI à u = 0 / 1 (-Z nuque cachée dans les cheveux)
      const alpha = (u - 0.5) * Math.PI * 2
      const absA = Math.abs(alpha)
      const sinA = Math.sin(alpha)
      const cosA = Math.cos(alpha)

      let x = -sinA * sinT * rxBase
      let y = cosT * ryBase
      let z = cosA * sinT * rzBase

      // 1. Volume occipital arrière + tempes légèrement planes
      if (cosA < 0 && t > 0.15 && t < 0.62) {
        z -= 0.013 * Math.sin(((t - 0.15) / 0.47) * Math.PI) * (-cosA)
      }
      if (t > 0.3 && t < 0.55 && absA > 0.78 && absA < 1.38) {
        x *= 0.94
      }

      // 2. Mâchoire et menton marqués (affinage net du bas du visage style PS3)
      if (t > 0.56) {
        const jawT = THREE.MathUtils.clamp((t - 0.56) / 0.34, 0, 1)
        const jawFront = THREE.MathUtils.clamp((cosA + 0.3) / 1.3, 0, 1)
        x *= 1 - (0.28 + 0.1 * jawFront) * jawT
        // Menton légèrement avancé et dessiné
        const chinBell = Math.exp(-Math.pow((t - 0.81) / 0.085, 2)) * Math.exp(-Math.pow(absA / 0.42, 2))
        z += 0.016 * chinBell
        y -= 0.009 * chinBell
        // Sous-menton rentré vers le cou
        if (t > 0.84 && cosA > 0) {
          const underT = (t - 0.84) / 0.16
          z -= 0.018 * underT * cosA
          y += 0.012 * underT
        }
      }

      // 3. Arcade sourcilière subtilement avancée + orbites légèrement creusées
      const browBell = Math.exp(-Math.pow((t - 0.39) / 0.055, 2)) * Math.exp(-Math.pow(absA / 0.68, 2))
      z += 0.013 * browBell

      const eyeSocketL = Math.exp(-Math.pow((t - 0.475) / 0.045, 2)) * Math.exp(-Math.pow((alpha - 0.38) / 0.19, 2))
      const eyeSocketR = Math.exp(-Math.pow((t - 0.475) / 0.045, 2)) * Math.exp(-Math.pow((alpha + 0.38) / 0.19, 2))
      z -= 0.008 * (eyeSocketL + eyeSocketR)

      // 4. Pommettes marquées (signature visuelle semi-polygonale PS3)
      const cheekBell =
        Math.exp(-Math.pow((t - 0.565) / 0.07, 2)) *
        (Math.exp(-Math.pow((alpha - 0.66) / 0.28, 2)) + Math.exp(-Math.pow((alpha + 0.66) / 0.28, 2)))
      x += Math.sign(x) * 0.011 * cheekBell
      z += 0.009 * cheekBell

      // 5. Arête et pointe du nez extrudées vers l'avant (+Z)
      const noseBridge = Math.exp(-Math.pow((t - 0.515) / 0.075, 2)) * Math.exp(-Math.pow(absA / 0.16, 2))
      const noseTip = Math.exp(-Math.pow((t - 0.585) / 0.048, 2)) * Math.exp(-Math.pow(absA / 0.17, 2))
      z += 0.014 * noseBridge + 0.022 * noseTip

      // 6. Léger relief des lèvres / bouche
      const mouthMuzzle = Math.exp(-Math.pow((t - 0.685) / 0.052, 2)) * Math.exp(-Math.pow(absA / 0.32, 2))
      z += 0.008 * mouthMuzzle

      // 7. Contours discrets d'oreilles à ±90°
      const earBell =
        Math.exp(-Math.pow((t - 0.54) / 0.075, 2)) *
        Math.exp(-Math.pow((absA - Math.PI * 0.5) / 0.18, 2))
      x += Math.sign(x) * 0.011 * earBell

      positions[pPtr] = x
      positions[pPtr + 1] = y
      positions[pPtr + 2] = z
      pPtr += 3

      uvs[uPtr] = u
      uvs[uPtr + 1] = vUv
      uPtr += 2
    }
  }

  const headStride = wSeg + 1
  for (let row = 0; row < hSeg; row += 1) {
    for (let col = 0; col < wSeg; col += 1) {
      const a = row * headStride + col
      const b = (row + 1) * headStride + col
      const c = (row + 1) * headStride + (col + 1)
      const d = row * headStride + (col + 1)
      indices.push(a, d, b)
      indices.push(d, c, b)
    }
  }

  // Cou discret intégré (y = -0.095 -> -0.225), relié solidement dans le col du torse (zéro tête flottante)
  const neckBaseOffset = headVertCount
  for (let row = 0; row < 2; row += 1) {
    const isBottom = row === 1
    const ny = isBottom ? -0.225 : -0.092
    const nrX = isBottom ? 0.064 : 0.056
    const nrZ = isBottom ? 0.066 : 0.058
    const nzOff = isBottom ? -0.012 : -0.016
    const nv = isBottom ? 0.015 : 0.105

    for (let col = 0; col <= neckSeg; col += 1) {
      const u = col / neckSeg
      const alpha = (u - 0.5) * Math.PI * 2
      positions[pPtr] = -Math.sin(alpha) * nrX
      positions[pPtr + 1] = ny
      positions[pPtr + 2] = Math.cos(alpha) * nrZ + nzOff
      pPtr += 3

      uvs[uPtr] = u
      uvs[uPtr + 1] = nv
      uPtr += 2
    }
  }

  const neckStride = neckSeg + 1
  for (let col = 0; col < neckSeg; col += 1) {
    const a = neckBaseOffset + col
    const b = neckBaseOffset + neckStride + col
    const c = neckBaseOffset + neckStride + (col + 1)
    const d = neckBaseOffset + (col + 1)
    indices.push(a, d, b)
    indices.push(d, c, b)
  }

  const geo = new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

// 6 archétypes de visages humains style texture PS3 (2006–2008)
export const PS3_FACE_COUNT = 6
export const PS3_ATLAS_COLS = 3
export const PS3_ATLAS_ROWS = 2

const PS3_FACE_PRESETS = [
  {
    // 0 : Homme ~30 ans, peau claire-olive, coupe courte rasée + barbe courte fournie, yeux noisette
    skinBase: '#d8ab8a',
    skinShadow: '#a77656',
    skinHighlight: '#ecc6a8',
    lipColor: '#ad6d61',
    irisColor: '#5c462e',
    hairColor: '#241b16',
    hairHighlight: '#413229',
    hairStyle: 'buzz',
    facialHair: 'shortBeard',
    makeup: false,
  },
  {
    // 1 : Femme ~28 ans, peau chaude claire, cheveux châtains mi-longs encadrant le visage
    skinBase: '#e3bca0',
    skinShadow: '#b88b6e',
    skinHighlight: '#f5d6be',
    lipColor: '#b96968',
    irisColor: '#4e6759',
    hairColor: '#4c3021',
    hairHighlight: '#734d36',
    hairStyle: 'midLength',
    facialHair: 'none',
    makeup: true,
  },
  {
    // 2 : Homme ~36 ans, peau mate chaude, coupe courte coiffée 2006 + barbe de 3 jours
    skinBase: '#c79470',
    skinShadow: '#936243',
    skinHighlight: '#deb08e',
    lipColor: '#9c6256',
    irisColor: '#3c2b20',
    hairColor: '#1e1917',
    hairHighlight: '#3a322d',
    hairStyle: 'shortLayered',
    facialHair: 'stubble',
    makeup: false,
  },
  {
    // 3 : Homme ~26 ans, peau brune foncée, visage rasé net, coupe courte dégradée
    skinBase: '#8c5d43',
    skinShadow: '#5d3a27',
    skinHighlight: '#a9775a',
    lipColor: '#75463b',
    irisColor: '#281c16',
    hairColor: '#161312',
    hairHighlight: '#2c2624',
    hairStyle: 'buzz',
    facialHair: 'none',
    makeup: false,
  },
  {
    // 4 : Femme ~34 ans, peau dorée, carré brun foncé raie sur le côté, regard expressif
    skinBase: '#cfa07d',
    skinShadow: '#9e7050',
    skinHighlight: '#e4ba99',
    lipColor: '#a85a5a',
    irisColor: '#3a2b22',
    hairColor: '#231917',
    hairHighlight: '#46332f',
    hairStyle: 'bob',
    facialHair: 'none',
    makeup: true,
  },
  {
    // 5 : Homme ~45 ans, peau claire légèrement marquée, tempes grisonnantes + bouc / barbe courte
    skinBase: '#d6ae92',
    skinShadow: '#a67b60',
    skinHighlight: '#e9c8b0',
    lipColor: '#a66b63',
    irisColor: '#485d70',
    hairColor: '#4d4844',
    hairHighlight: '#8b8782',
    hairStyle: 'shortLayered',
    facialHair: 'goatee',
    makeup: false,
  },
]

function drawPs3FaceCell(ctx, cellW, cellH, preset, seed) {
  // Correspondance exacte avec createPs3HeadGeometry() :
  // headH = 88 % supérieur (t = 0..1), neckH = 12 % inférieur (cou)
  const headH = cellH * 0.88
  const cx = cellW * 0.5
  const uToX = (u) => u * cellW
  const tToY = (t) => t * headH

  // 1. Fond peau complet + dégradé crânien réaliste (style diffuse PS3)
  const baseGrad = ctx.createRadialGradient(cx, tToY(0.5), cellW * 0.04, cx, tToY(0.55), cellW * 0.55)
  baseGrad.addColorStop(0, preset.skinHighlight)
  baseGrad.addColorStop(0.45, preset.skinBase)
  baseGrad.addColorStop(1, preset.skinShadow)
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, cellW, cellH)

  // Bande de cou dédiée dans le bas de la cellule (12 % inférieurs) avec ombre douce sous le menton
  const neckGrad = ctx.createLinearGradient(0, headH, 0, cellH)
  neckGrad.addColorStop(0, preset.skinShadow)
  neckGrad.addColorStop(0.35, preset.skinBase)
  neckGrad.addColorStop(1, preset.skinShadow)
  ctx.fillStyle = neckGrad
  ctx.fillRect(0, headH - 2, cellW, cellH - headH + 2)

  // 2. Modelé anatomique peint (ombres sous pommettes, orbites, arête du nez, menton)
  // Orbites & creux des yeux
  for (const dir of [-1, 1]) {
    const ex = uToX(0.5 + dir * 0.062)
    const ey = tToY(0.475)
    const orbit = ctx.createRadialGradient(ex, ey, 2, ex, ey, cellW * 0.06)
    orbit.addColorStop(0, 'rgba(65, 34, 22, 0.34)')
    orbit.addColorStop(0.65, 'rgba(72, 38, 24, 0.14)')
    orbit.addColorStop(1, 'rgba(72, 38, 24, 0)')
    ctx.fillStyle = orbit
    ctx.beginPath()
    ctx.ellipse(ex, ey, cellW * 0.058, headH * 0.055, 0, 0, Math.PI * 2)
    ctx.fill()

    // Creux sous-pommette + léger éclat haut de pommette
    const chX = uToX(0.5 + dir * 0.115)
    const chY = tToY(0.61)
    const chShadow = ctx.createRadialGradient(chX, chY, 2, chX, chY, cellW * 0.075)
    chShadow.addColorStop(0, 'rgba(62, 32, 20, 0.24)')
    chShadow.addColorStop(1, 'rgba(62, 32, 20, 0)')
    ctx.fillStyle = chShadow
    ctx.beginPath()
    ctx.ellipse(chX, chY, cellW * 0.07, headH * 0.065, dir * 0.35, 0, Math.PI * 2)
    ctx.fill()

    const hlX = uToX(0.5 + dir * 0.095)
    const hlY = tToY(0.535)
    const hl = ctx.createRadialGradient(hlX, hlY, 1, hlX, hlY, cellW * 0.048)
    hl.addColorStop(0, 'rgba(255, 242, 230, 0.24)')
    hl.addColorStop(1, 'rgba(255, 242, 230, 0)')
    ctx.fillStyle = hl
    ctx.beginPath()
    ctx.ellipse(hlX, hlY, cellW * 0.046, headH * 0.036, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Ombre sous le nez, ailes du nez, arête lumineuse & narines douces (occlusion naturelle PS3)
  const noseTopY = tToY(0.455)
  const noseTipY = tToY(0.585)
  ctx.fillStyle = 'rgba(64, 34, 22, 0.13)'
  ctx.beginPath()
  ctx.ellipse(uToX(0.483), tToY(0.53), cellW * 0.014, headH * 0.056, 0.1, 0, Math.PI * 2)
  ctx.ellipse(uToX(0.517), tToY(0.53), cellW * 0.014, headH * 0.056, -0.1, 0, Math.PI * 2)
  ctx.fill()
  const noseGlow = ctx.createLinearGradient(cx, noseTopY, cx, noseTipY)
  noseGlow.addColorStop(0, 'rgba(255, 244, 232, 0.08)')
  noseGlow.addColorStop(0.75, 'rgba(255, 244, 232, 0.28)')
  noseGlow.addColorStop(1, 'rgba(255, 244, 232, 0.12)')
  ctx.fillStyle = noseGlow
  ctx.beginPath()
  ctx.ellipse(cx, tToY(0.53), cellW * 0.012, headH * 0.064, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(54, 26, 18, 0.28)'
  ctx.beginPath()
  ctx.ellipse(cx, tToY(0.606), cellW * 0.029, headH * 0.014, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(38, 18, 13, 0.56)'
  ctx.beginPath()
  ctx.ellipse(uToX(0.485), tToY(0.602), cellW * 0.008, headH * 0.007, 0.22, 0, Math.PI * 2)
  ctx.ellipse(uToX(0.515), tToY(0.602), cellW * 0.008, headH * 0.007, -0.22, 0, Math.PI * 2)
  ctx.fill()

  // Sillons nasogéniens discrets (signature réalisme PS3)
  ctx.strokeStyle = 'rgba(72, 38, 26, 0.15)'
  ctx.lineWidth = 1.6
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(uToX(0.5 + dir * 0.036), tToY(0.595))
    ctx.quadraticCurveTo(uToX(0.5 + dir * 0.062), tToY(0.645), uToX(0.5 + dir * 0.068), tToY(0.705))
    ctx.stroke()
  }

  // Oreilles peintes à u = 0.25 et u = 0.75
  for (const eu of [0.25, 0.75]) {
    ctx.fillStyle = preset.skinShadow
    ctx.beginPath()
    ctx.ellipse(uToX(eu), tToY(0.545), cellW * 0.022, headH * 0.068, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(58, 30, 18, 0.36)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.ellipse(uToX(eu), tToY(0.545), cellW * 0.012, headH * 0.04, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 3. Yeux réalistes PS3 (amande naturelle posée, paupière supérieure ombrée, iris détaillé + reflet)
  for (const dir of [-1, 1]) {
    const ex = uToX(0.5 + dir * 0.061)
    const ey = tToY(0.478)
    const ew = cellW * 0.031
    const eh = headH * 0.019

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(ex - ew, ey + 0.5)
    ctx.quadraticCurveTo(ex, ey - eh * 1.15, ex + ew, ey + 0.5)
    ctx.quadraticCurveTo(ex, ey + eh * 0.95, ex - ew, ey + 0.5)
    ctx.closePath()
    ctx.fillStyle = '#e5dfd8'
    ctx.fill()
    ctx.clip()

    // Ombre réaliste de la paupière supérieure sur le haut de la sclère
    ctx.fillStyle = 'rgba(42, 24, 18, 0.34)'
    ctx.fillRect(ex - ew, ey - eh * 1.25, ew * 2, eh * 0.78)

    // Iris + anneau limbique + pupille
    const irisR = eh * 1.02
    ctx.fillStyle = '#1b1411'
    ctx.beginPath()
    ctx.arc(ex, ey + 0.6, irisR, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = preset.irisColor
    ctx.beginPath()
    ctx.arc(ex, ey + 0.6, irisR * 0.82, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#090808'
    ctx.beginPath()
    ctx.arc(ex, ey + 0.6, irisR * 0.44, 0, Math.PI * 2)
    ctx.fill()

    // Micro-reflet spéculaire
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
    ctx.beginPath()
    ctx.arc(ex - irisR * 0.28, ey - irisR * 0.24, Math.max(1.1, irisR * 0.22), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Cils + pli palpébral naturel
    ctx.strokeStyle = preset.makeup ? '#161111' : '#32221b'
    ctx.lineWidth = preset.makeup ? 2.5 : 1.9
    ctx.beginPath()
    ctx.moveTo(ex - ew * 1.02, ey + 0.6)
    ctx.quadraticCurveTo(ex, ey - eh * 1.22, ex + ew * 1.02, ey + 0.6)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(64, 36, 24, 0.32)'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(ex - ew * 0.88, ey - eh * 0.85)
    ctx.quadraticCurveTo(ex, ey - eh * 1.75, ex + ew * 0.88, ey - eh * 0.85)
    ctx.stroke()

    // Sourcils réalistes posés près de l'arcade (moins arqués, plus naturels et expressifs)
    const browY = tToY(0.428)
    ctx.strokeStyle = preset.hairColor
    ctx.globalAlpha = 0.84
    ctx.lineWidth = preset.makeup ? 2.8 : 4.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(ex - dir * ew * 0.96, browY + 1.2)
    ctx.quadraticCurveTo(ex + dir * ew * 0.14, browY - 2.2, ex + dir * ew * 1.18, browY + 1.8)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  // 4. Barbe / Barbe de 3 jours / Bouc avec transition douce dans la peau
  if (preset.facialHair !== 'none') {
    const isFull = preset.facialHair === 'shortBeard'
    const isGoatee = preset.facialHair === 'goatee'
    const alpha = isFull ? 0.44 : isGoatee ? 0.38 : 0.24

    ctx.save()
    ctx.fillStyle = preset.hairColor
    ctx.globalAlpha = alpha
    ctx.beginPath()
    if (isGoatee) {
      ctx.ellipse(cx, tToY(0.755), cellW * 0.068, headH * 0.092, 0, 0, Math.PI * 2)
    } else {
      ctx.moveTo(uToX(0.31), tToY(0.59))
      ctx.quadraticCurveTo(uToX(0.35), tToY(0.84), cx, tToY(0.87))
      ctx.quadraticCurveTo(uToX(0.65), tToY(0.84), uToX(0.69), tToY(0.59))
      ctx.quadraticCurveTo(uToX(0.63), tToY(0.665), uToX(0.56), tToY(0.652))
      ctx.quadraticCurveTo(cx, tToY(0.632), uToX(0.44), tToY(0.652))
      ctx.quadraticCurveTo(uToX(0.37), tToY(0.665), uToX(0.31), tToY(0.59))
    }
    ctx.fill()

    // Grain de poils fins plus dense pour un fondu naturel sur les joues
    ctx.globalAlpha = isFull ? 0.48 : 0.3
    ctx.fillStyle = preset.hairColor
    for (let k = 0; k < 280; k += 1) {
      const h1 = Math.sin((k + seed * 31) * 12.9898) * 43758.5453
      const h2 = Math.sin((k + seed * 17) * 78.233) * 24634.6345
      const rx = h1 - Math.floor(h1)
      const ry = h2 - Math.floor(h2)
      const span = isGoatee ? 0.13 : 0.36
      const gx = uToX(0.5 + (rx - 0.5) * span)
      const gy = tToY(0.625 + ry * 0.23)
      ctx.fillRect(gx, gy, 1.4, 2.4)
    }
    ctx.restore()
  }

  // 5. Bouche & lèvres naturelles (arc de Cupidon, commissures ombrées, éclat lèvre inférieure)
  const mouthY = tToY(0.688)
  const mw = cellW * 0.056
  // Lèvre supérieure
  ctx.fillStyle = preset.lipColor
  ctx.beginPath()
  ctx.moveTo(cx - mw, mouthY)
  ctx.quadraticCurveTo(cx - mw * 0.35, mouthY - 6, cx, mouthY - 3)
  ctx.quadraticCurveTo(cx + mw * 0.35, mouthY - 6, cx + mw, mouthY)
  ctx.quadraticCurveTo(cx, mouthY + 2, cx - mw, mouthY)
  ctx.fill()
  // Lèvre inférieure (un peu plus lumineuse)
  ctx.fillStyle = preset.lipColor
  ctx.beginPath()
  ctx.moveTo(cx - mw * 0.9, mouthY + 0.5)
  ctx.quadraticCurveTo(cx, mouthY + 10.5, cx + mw * 0.9, mouthY + 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 228, 220, 0.25)'
  ctx.beginPath()
  ctx.ellipse(cx, mouthY + 4, mw * 0.48, 2.2, 0, 0, Math.PI * 2)
  ctx.fill()
  // Ligne de séparation des lèvres + ombre sous-labiale
  ctx.strokeStyle = 'rgba(52, 22, 18, 0.65)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(cx - mw * 0.98, mouthY + 0.4)
  ctx.quadraticCurveTo(cx, mouthY + 2.2, cx + mw * 0.98, mouthY + 0.4)
  ctx.stroke()
  ctx.fillStyle = 'rgba(58, 30, 20, 0.22)'
  ctx.beginPath()
  ctx.ellipse(cx, mouthY + 12, mw * 0.55, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  // 6. Coiffure réaliste couvrant sommet, tempes, nuque et arrière du crâne (u < 0.28 et u > 0.72)
  ctx.save()
  ctx.fillStyle = preset.hairColor
  // Calotte supérieure du crâne (0..0.32)
  ctx.fillRect(0, 0, cellW, tToY(0.295))

  // Arrière du crâne + côtés (zéro crâne chauve vu de dos ou de profil !)
  const isLong = preset.hairStyle === 'midLength' || preset.hairStyle === 'bob'
  const backBottom = isLong ? tToY(0.86) : tToY(0.74)
  const sideInner = isLong ? 0.345 : 0.315

  // Côté gauche de l'atlas (arrière droit -> tempe droite)
  ctx.beginPath()
  ctx.moveTo(0, tToY(0.28))
  ctx.lineTo(uToX(sideInner), tToY(0.28))
  if (isLong) {
    // Mèches mi-longues encadrant la joue
    ctx.quadraticCurveTo(uToX(sideInner + 0.03), tToY(0.56), uToX(sideInner - 0.01), backBottom)
  } else {
    // Pattes courtes + dégagement oreille
    ctx.lineTo(uToX(sideInner), tToY(0.52))
    ctx.lineTo(uToX(0.28), tToY(0.54))
    ctx.lineTo(uToX(0.26), backBottom)
  }
  ctx.lineTo(0, backBottom)
  ctx.closePath()
  ctx.fill()

  // Côté droit de l'atlas (tempe gauche -> arrière gauche)
  ctx.beginPath()
  ctx.moveTo(cellW, tToY(0.28))
  ctx.lineTo(uToX(1 - sideInner), tToY(0.28))
  if (isLong) {
    ctx.quadraticCurveTo(uToX(1 - sideInner - 0.03), tToY(0.56), uToX(1 - sideInner + 0.01), backBottom)
  } else {
    ctx.lineTo(uToX(1 - sideInner), tToY(0.52))
    ctx.lineTo(uToX(0.72), tToY(0.54))
    ctx.lineTo(uToX(0.74), backBottom)
  }
  ctx.lineTo(cellW, backBottom)
  ctx.closePath()
  ctx.fill()

  // Ligne frontale organique (frange / raie / coupe courte) avec adoucissement des tempes
  ctx.beginPath()
  ctx.moveTo(uToX(0.28), tToY(0.28))
  if (preset.hairStyle === 'bob') {
    ctx.quadraticCurveTo(uToX(0.42), tToY(0.38), uToX(0.55), tToY(0.335))
    ctx.quadraticCurveTo(uToX(0.65), tToY(0.365), uToX(0.72), tToY(0.28))
  } else if (preset.hairStyle === 'midLength') {
    ctx.quadraticCurveTo(uToX(0.4), tToY(0.365), cx, tToY(0.3))
    ctx.quadraticCurveTo(uToX(0.6), tToY(0.365), uToX(0.72), tToY(0.28))
  } else if (preset.hairStyle === 'shortLayered') {
    ctx.quadraticCurveTo(uToX(0.38), tToY(0.35), cx, tToY(0.355))
    ctx.quadraticCurveTo(uToX(0.62), tToY(0.35), uToX(0.72), tToY(0.28))
  } else {
    // Coupe courte rasée réaliste (légers golfes temporaux)
    ctx.quadraticCurveTo(uToX(0.38), tToY(0.33), cx, tToY(0.342))
    ctx.quadraticCurveTo(uToX(0.62), tToY(0.33), uToX(0.72), tToY(0.28))
  }
  ctx.lineTo(uToX(0.72), tToY(0.24))
  ctx.lineTo(uToX(0.28), tToY(0.24))
  ctx.closePath()
  ctx.fill()

  // Fines mèches adoucissant la bordure frontale (évite une ligne droite dure)
  ctx.strokeStyle = preset.hairColor
  ctx.lineWidth = 1.6
  ctx.globalAlpha = 0.5
  for (let f = 0; f < 26; f += 1) {
    const fu = 0.34 + (f / 25) * 0.32
    const fx = uToX(fu)
    const fy = tToY(0.315 + Math.sin(f * 1.7 + seed) * 0.012)
    ctx.beginPath()
    ctx.moveTo(fx, fy - 4)
    ctx.lineTo(fx + Math.sin(f + seed) * 1.5, fy + 6)
    ctx.stroke()
  }

  // Fines mèches directionnelles & reflets capillaires (texture PS3 authentique)
  ctx.strokeStyle = preset.hairHighlight
  ctx.lineWidth = 1.6
  ctx.globalAlpha = 0.42
  for (let s = 0; s < 70; s += 1) {
    const sx = (s / 70) * cellW
    const isFront = sx > uToX(0.33) && sx < uToX(0.67)
    const yEnd = isFront ? tToY(0.31) : backBottom - 4
    ctx.beginPath()
    ctx.moveTo(sx, 2)
    ctx.lineTo(sx + Math.sin(s * 0.9 + seed) * 4, yEnd)
    ctx.stroke()
  }
  ctx.restore()
}

export function createPs3FaceAtlasTexture() {
  if (typeof document === 'undefined') return null
  const width = 1024
  const height = 512
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const cellW = width / PS3_ATLAS_COLS
  const cellH = height / PS3_ATLAS_ROWS

  for (let i = 0; i < PS3_FACE_PRESETS.length; i += 1) {
    const col = i % PS3_ATLAS_COLS
    const row = Math.floor(i / PS3_ATLAS_COLS)
    const ox = Math.floor(col * cellW)
    const oy = Math.floor(row * cellH)
    const cw = Math.ceil(cellW)
    const ch = Math.ceil(cellH)

    ctx.save()
    ctx.beginPath()
    ctx.rect(ox, oy, cw, ch)
    ctx.clip()
    ctx.translate(ox, oy)
    drawPs3FaceCell(ctx, cw, ch, PS3_FACE_PRESETS[i], i + 1)
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function getPs3FaceSkinColor(faceIndex) {
  const preset = PS3_FACE_PRESETS[faceIndex % PS3_FACE_PRESETS.length]
  return preset.skinBase
}

export function createHumanTorsoGeometry() {
  // Torse habillé 2006 (épaules tombantes naturelles reliées aux manches, col sobre, ceinture)
  const torso = new THREE.CylinderGeometry(0.194, 0.156, 0.56, 12, 4)
  const tPos = torso.getAttribute('position')
  for (let i = 0; i < tPos.count; i += 1) {
    let x = tPos.getX(i)
    let y = tPos.getY(i)
    let z = tPos.getZ(i)
    const yn = (y + 0.28) / 0.56 // 0 bas -> 1 épaules
    z *= 0.66 + 0.08 * Math.sin(yn * Math.PI)
    const waistCurve = 1 - 0.07 * Math.sin(yn * Math.PI)
    x *= waistCurve
    if (yn > 0.78) {
      // Pente naturelle des épaules vers l'articulation des bras
      const shT = (yn - 0.78) / 0.22
      y -= Math.abs(x) * 0.26 * shT
    }
    tPos.setXYZ(i, x, y, z)
  }
  torso.computeVertexNormals()

  // Encolure discrète de pull / veste (plus basse et naturelle que le col haut)
  const collar = new THREE.CylinderGeometry(0.082, 0.104, 0.036, 12)
  // Bas de veste / ceinture sobre
  const belt = new THREE.CylinderGeometry(0.158, 0.154, 0.052, 12)
  const bPos = belt.getAttribute('position')
  for (let i = 0; i < bPos.count; i += 1) {
    bPos.setZ(i, bPos.getZ(i) * 0.68)
  }
  belt.computeVertexNormals()

  return mergeColoredParts([
    {
      geo: torso,
      colorFn: (_lx, ly, _lz, _wx, _wy, _wz, out) => {
        // Légère nuance naturelle en bas de veste (zéro traînée sombre verticale sur la poitrine)
        out.set(ly < -0.22 ? '#dadada' : '#ffffff')
      },
    },
    { geo: collar, ty: 0.258, tz: -0.008, rx: 0.12, color: '#bfc3ca' },
    { geo: belt, ty: -0.288, color: '#47433f' },
  ])
}

export function createHumanArmGeometry() {
  // Pivot exact à l'épaule (y = 0), épaule lissée sans effet « épaulette », manche naturelle jusqu'à y = -0.49
  const shoulderCap = new THREE.SphereGeometry(0.052, 8, 6)
  const upperSleeve = new THREE.CylinderGeometry(0.051, 0.044, 0.24, 8)
  const elbow = new THREE.SphereGeometry(0.043, 7, 6)
  const lowerSleeve = new THREE.CylinderGeometry(0.044, 0.036, 0.23, 8)

  return mergeColoredParts([
    { geo: shoulderCap, sy: 0.9, color: '#ffffff' },
    { geo: upperSleeve, ty: -0.13, color: '#f8f8f8' },
    { geo: elbow, ty: -0.25, color: '#ececec' },
    { geo: lowerSleeve, ty: -0.365, tz: 0.02, rx: -0.16, color: '#e6e6e6' },
  ])
}

export function createHumanHandGeometry() {
  // Main humaine fine et sobre (teintée par instance avec la carnation du PNJ)
  const palm = new THREE.BoxGeometry(0.036, 0.074, 0.054)
  return mergeColoredParts([{ geo: palm, color: '#ffffff' }])
}

export function createHumanLegGeometry() {
  // Pivot exact à la hanche (y = 0), pantalon jean/chino jusqu'à y = -0.75 + basket 2006 (semelle à y = -0.84)
  const thigh = new THREE.CylinderGeometry(0.078, 0.064, 0.39, 9)
  const calf = new THREE.CylinderGeometry(0.063, 0.052, 0.37, 9)
  const shoeUpper = new THREE.BoxGeometry(0.092, 0.062, 0.215)
  const shoeSole = new THREE.BoxGeometry(0.096, 0.024, 0.222)

  return mergeColoredParts([
    { geo: thigh, ty: -0.195, color: '#ffffff' },
    { geo: calf, ty: -0.565, color: '#f0f0f0' },
    { geo: shoeUpper, ty: -0.79, tz: 0.044, color: '#40454d' },
    { geo: shoeSole, ty: -0.828, tz: 0.044, color: '#d8d4cc' },
  ])
}

export function createFabricTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#ecebe8'
  ctx.fillRect(0, 0, 128, 128)
  // Grain textile / sergé discret (évoque coton / denim / laine 2006 sans reflets plastique)
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = 226 + (((x * 13 + y * 29) & 15) - 7)
      ctx.fillStyle = `rgb(${v}, ${v}, ${v})`
      ctx.fillRect(x, y, 2, 2)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  tex.needsUpdate = true
  return tex
}
