import * as THREE from 'three'

// ============================================================================
// UTILITAIRE DE FUSION DE GÉOMÉTRIES COLORÉES (0 fuite GPU, dispose immédiat)
// ============================================================================
const _mMat = new THREE.Matrix4()
const _mEuler = new THREE.Euler()
const _mPos = new THREE.Vector3()
const _mQuat = new THREE.Quaternion()
const _mScale = new THREE.Vector3()
const _mNormMat = new THREE.Matrix3()
const _mVec = new THREE.Vector3()
const _mCol = new THREE.Color()

export function mergeParts(parts) {
  const prepared = []
  let totalVerts = 0

  for (let p = 0; p < parts.length; p += 1) {
    const part = parts[p]
    const nonIdx = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone()
    if (!nonIdx.getAttribute('normal')) nonIdx.computeVertexNormals()
    const pos = nonIdx.getAttribute('position')
    const norm = nonIdx.getAttribute('normal')
    const uv = nonIdx.getAttribute('uv')
    totalVerts += pos.count

    _mPos.set(part.tx ?? 0, part.ty ?? 0, part.tz ?? 0)
    _mEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ')
    _mQuat.setFromEuler(_mEuler)
    _mScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
    _mMat.compose(_mPos, _mQuat, _mScale)
    _mNormMat.getNormalMatrix(_mMat)

    prepared.push({
      nonIdx,
      pos,
      norm,
      uv,
      count: pos.count,
      matrix: _mMat.clone(),
      normalMatrix: _mNormMat.clone(),
      color: part.color ?? '#ffffff',
      uvScaleU: part.uvScaleU ?? 1,
      uvScaleV: part.uvScaleV ?? 1,
    })
    part.geo.dispose()
  }

  const positions = new Float32Array(totalVerts * 3)
  const normals = new Float32Array(totalVerts * 3)
  const uvs = new Float32Array(totalVerts * 2)
  const colors = new Float32Array(totalVerts * 3)

  let off = 0
  for (let p = 0; p < prepared.length; p += 1) {
    const item = prepared[p]
    _mCol.set(item.color)
    for (let i = 0; i < item.count; i += 1) {
      const i3 = (off + i) * 3
      _mVec.set(item.pos.getX(i), item.pos.getY(i), item.pos.getZ(i)).applyMatrix4(item.matrix)
      positions[i3] = _mVec.x
      positions[i3 + 1] = _mVec.y
      positions[i3 + 2] = _mVec.z

      _mVec
        .set(item.norm.getX(i), item.norm.getY(i), item.norm.getZ(i))
        .applyMatrix3(item.normalMatrix)
        .normalize()
      normals[i3] = _mVec.x
      normals[i3 + 1] = _mVec.y
      normals[i3 + 2] = _mVec.z

      colors[i3] = _mCol.r
      colors[i3 + 1] = _mCol.g
      colors[i3 + 2] = _mCol.b

      const i2 = (off + i) * 2
      uvs[i2] = (item.uv ? item.uv.getX(i) : 0.5) * item.uvScaleU
      uvs[i2 + 1] = (item.uv ? item.uv.getY(i) : 0.5) * item.uvScaleV
    }
    off += item.count
    item.nonIdx.dispose()
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeBoundingSphere()
  return geo
}

// ============================================================================
// TEXTURES PROCÉDURALES HAUTE DÉFINITION (100 % OFFLINE, 0 €)
// ============================================================================

export function create2046PlazaTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#dde5ef'
  ctx.fillRect(0, 0, 512, 512)

  // Dalles architecturales marbre/titane à joints fins champagne-laiton
  const step = 64
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const tint = 218 + (((x * 3 + y * 7) >> 5) % 14)
      ctx.fillStyle = `rgb(${tint}, ${tint + 5}, ${Math.min(245, tint + 11)})`
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
      ctx.fillRect(x + 3, y + 3, step - 6, 4)
    }
  }
  ctx.strokeStyle = 'rgba(188, 156, 98, 0.42)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function create2046TowerTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Façade mur-rideau solaire bio-architecturale haute définition (2046)
  ctx.fillStyle = '#edf3fa'
  ctx.fillRect(0, 0, 512, 1024)

  const floors = 24
  const floorH = 1024 / floors
  for (let row = 0; row < floors; row += 1) {
    const y = Math.round(row * floorH)
    const isGardenBand = row % 6 === 2
    const glassH = Math.round(floorH * 0.62)

    // Bandeau vitré photovoltaïque ou terrasse végétalisée suspendue
    if (isGardenBand) {
      ctx.fillStyle = '#2d7a59'
      ctx.fillRect(14, y + 6, 484, glassH)
      for (let col = 0; col < 10; col += 1) {
        ctx.fillStyle = col % 2 === 0 ? '#57b887' : '#3d996e'
        ctx.fillRect(22 + col * 47, y + 8, 36, glassH - 4)
      }
    } else {
      const grad = ctx.createLinearGradient(0, y + 4, 0, y + 4 + glassH)
      grad.addColorStop(0, '#4f8db8')
      grad.addColorStop(0.55, '#8ec6e6')
      grad.addColorStop(1, '#c8e9fa')
      ctx.fillStyle = grad
      ctx.fillRect(14, y + 6, 484, glassH)

      // Reflets verticaux & bureaux lumineux chauds discrets
      for (let col = 0; col < 8; col += 1) {
        const litWarm = (row * 5 + col * 3) % 7 === 0
        ctx.fillStyle = litWarm ? 'rgba(255, 240, 200, 0.55)' : 'rgba(225, 246, 255, 0.35)'
        ctx.fillRect(22 + col * 59, y + 8, 46, glassH - 4)
      }
    }

    // Dalle céramique blanche + fin filet laiton solaire
    ctx.fillStyle = '#f5f8fc'
    ctx.fillRect(0, y + glassH + 6, 512, floorH - glassH)
    ctx.fillStyle = 'rgba(210, 178, 114, 0.45)'
    ctx.fillRect(14, y + glassH + 6, 484, 3)
  }

  // Arêtes verticales titane & croisillons architecturaux subtils
  ctx.fillStyle = '#dfe7f1'
  ctx.fillRect(0, 0, 16, 1024)
  ctx.fillRect(496, 0, 16, 1024)
  ctx.fillRect(250, 0, 12, 1024)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function create2006CobbleTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#625e57'
  ctx.fillRect(0, 0, 512, 512)

  // Pavés grès & granit du Nord en quinconce (Grand-Place Lille 2006)
  const rowH = 22
  const colW = 36
  for (let r = 0; r < 512 / rowH + 1; r += 1) {
    const y = r * rowH
    const offset = (r % 2) * (colW * 0.5)
    for (let c = -1; c < 512 / colW + 2; c += 1) {
      const x = c * colW + offset
      const hash = Math.abs(Math.sin(r * 19.7 + c * 43.1) * 43758.5) % 1
      const base = Math.floor(114 + hash * 40)
      const warm = Math.floor(hash * 16)
      ctx.fillStyle = `rgb(${base + warm}, ${base + Math.floor(warm * 0.62)}, ${base - 4})`
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4)
      ctx.fillStyle = 'rgba(255, 246, 232, 0.16)'
      ctx.fillRect(x + 2, y + 2, colW - 4, 3)
      ctx.fillStyle = 'rgba(34, 28, 22, 0.18)'
      ctx.fillRect(x + 2, y + rowH - 4, colW - 4, 2)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function create2006LilleFacadeTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Brique rouge du Nord & pierre blonde sculptée (Vieux-Lille / Grand-Place 2006)
  ctx.fillStyle = '#b47458'
  ctx.fillRect(0, 0, 512, 1024)

  // Appareillage de briques fin
  for (let y = 0; y < 1024; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(78, 38, 22, 0.16)' : 'rgba(238, 218, 190, 0.1)'
    ctx.fillRect(0, y, 512, 2)
  }

  // Chaînages d'angle en pierre blonde calcaire (quoins flamands)
  for (let y = 20; y < 780; y += 44) {
    const wide = (y / 44) % 2 === 0 ? 28 : 18
    ctx.fillStyle = '#e0d3bc'
    ctx.fillRect(0, y, wide, 34)
    ctx.fillRect(512 - wide, y, wide, 34)
    ctx.strokeStyle = 'rgba(110, 88, 66, 0.35)'
    ctx.strokeRect(0, y, wide, 34)
    ctx.strokeRect(512 - wide, y, wide, 34)
  }

  // Rez-de-chaussée pierre de taille + vitrines de brasseries / librairies éclairées
  ctx.fillStyle = '#d6c6ab'
  ctx.fillRect(0, 780, 512, 244)
  ctx.fillStyle = '#b8a586'
  ctx.fillRect(0, 774, 512, 12)
  for (const wx of [34, 274]) {
    const shopGrad = ctx.createLinearGradient(0, 816, 0, 982)
    shopGrad.addColorStop(0, '#ffe0a0')
    shopGrad.addColorStop(1, '#d99848')
    ctx.fillStyle = shopGrad
    ctx.fillRect(wx, 816, 204, 166)
    ctx.strokeStyle = '#3f2e20'
    ctx.lineWidth = 8
    ctx.strokeRect(wx, 816, 204, 166)
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(wx + 102, 816)
    ctx.lineTo(wx + 102, 982)
    ctx.stroke()
  }

  // 4 étages de hautes fenêtres lilloises à linteaux pierre & croisillons
  for (let floor = 0; floor < 4; floor += 1) {
    const fy = 82 + floor * 172
    // Cordon de pierre horizontal
    ctx.fillStyle = '#dfd2bc'
    ctx.fillRect(0, fy + 130, 512, 16)

    for (let col = 0; col < 3; col += 1) {
      const fx = 52 + col * 150
      const lit = (floor * 3 + col) % 3 !== 1
      if (lit) {
        const wg = ctx.createLinearGradient(0, fy, 0, fy + 116)
        wg.addColorStop(0, '#ffe2a6')
        wg.addColorStop(1, '#e5a755')
        ctx.fillStyle = wg
      } else {
        ctx.fillStyle = '#2d394c'
      }
      ctx.fillRect(fx, fy, 108, 116)

      // Encadrement pierre blonde sculpté + clé de voûte
      ctx.strokeStyle = '#e7dac2'
      ctx.lineWidth = 8
      ctx.strokeRect(fx - 4, fy - 4, 116, 124)
      ctx.fillStyle = '#ece0ca'
      ctx.fillRect(fx + 40, fy - 14, 28, 16)

      // Croisillons bois sombre
      ctx.strokeStyle = '#47392e'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(fx + 54, fy)
      ctx.lineTo(fx + 54, fy + 116)
      ctx.moveTo(fx, fy + 46)
      ctx.lineTo(fx + 108, fy + 46)
      ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function createSkyGradientTexture(isRetro2006) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  if (isRetro2006) {
    // Ciel crépusculaire réaliste d'hiver européen (bleu nuit profond -> rose abricot -> ambre doux)
    grad.addColorStop(0.0, '#101b32')
    grad.addColorStop(0.24, '#21355b')
    grad.addColorStop(0.42, '#536280')
    grad.addColorStop(0.51, '#b88362')
    grad.addColorStop(0.59, '#dfa977')
    grad.addColorStop(0.67, '#997c66')
    grad.addColorStop(1.0, '#36302a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1024, 512)

    // Étoiles discrètes en haute altitude dans le bleu crépusculaire
    for (let i = 0; i < 90; i += 1) {
      const sx = ((i * 197 + 43) % 1000) + 12
      const sy = 14 + ((i * 89 + 19) % 145)
      const alpha = 0.25 + (i % 5) * 0.14
      const r = i % 7 === 0 ? 1.5 : 1.0
      ctx.fillStyle = `rgba(255, 248, 232, ${alpha})`
      ctx.beginPath()
      ctx.arc(sx, sy, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Bancs de nuages crépusculaires étirés attrapant la lumière pêche de l'horizon
    for (let i = 0; i < 16; i += 1) {
      const cx = (i * 79 + 60) % 1024
      const cy = 200 + (i % 5) * 18
      const rx = 75 + (i % 4) * 32
      const ry = 10 + (i % 3) * 5
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx)
      cg.addColorStop(0, 'rgba(246, 186, 134, 0.34)')
      cg.addColorStop(0.5, 'rgba(130, 114, 136, 0.22)')
      cg.addColorStop(1, 'rgba(80, 86, 118, 0)')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    // Ciel solaire radieux 2046 (azur pur -> brume dorée) + cirrus fins + soleil + anneau orbital
    grad.addColorStop(0.0, '#2f72be')
    grad.addColorStop(0.22, '#69ace2')
    grad.addColorStop(0.43, '#bce0f7')
    grad.addColorStop(0.54, '#f8f2e4')
    grad.addColorStop(0.66, '#d9e4ef')
    grad.addColorStop(1.0, '#b2c5d8')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1024, 512)

    // Halo solaire lumineux au Sud-Est
    const sunGrad = ctx.createRadialGradient(775, 178, 10, 775, 178, 155)
    sunGrad.addColorStop(0, 'rgba(255, 253, 242, 0.98)')
    sunGrad.addColorStop(0.25, 'rgba(255, 242, 206, 0.54)')
    sunGrad.addColorStop(1, 'rgba(255, 240, 200, 0)')
    ctx.fillStyle = sunGrad
    ctx.fillRect(590, 15, 360, 330)

    // Voiles de cirrus lumineux réalistes traversant le ciel solaire
    for (let i = 0; i < 18; i += 1) {
      const cx = (i * 83 + 45) % 1024
      const cy = 115 + (i % 6) * 26
      const rx = 90 + (i % 4) * 40
      const ry = 9 + (i % 3) * 5
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx)
      cg.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
      cg.addColorStop(0.55, 'rgba(235, 246, 255, 0.18)')
      cg.addColorStop(1, 'rgba(235, 246, 255, 0)')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, -0.05, 0, Math.PI * 2)
      ctx.fill()
    }

    // Grand anneau orbital traversant majestueusement le ciel 2046 (or solaire + fin liseré cyan)
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 236, 184, 0.9)'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(0, 240)
    ctx.bezierCurveTo(260, 114, 760, 114, 1024, 240)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(116, 234, 255, 0.82)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 249)
    ctx.bezierCurveTo(260, 123, 760, 123, 1024, 249)
    ctx.stroke()
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

// ============================================================================
// GÉOMÉTRIES MASTERCLASS — MONDE 2046 (SOLAR MEGALOPOLIS)
// ============================================================================

export function create2046GroundGeometry() {
  return mergeParts([
    // Parvis monumental blanc/titane texturé marbre (x = -26..+26, z = 10..44)
    {
      geo: new THREE.BoxGeometry(54, 0.24, 34.4),
      tx: 0,
      ty: -0.12,
      tz: 27.1,
      color: '#ecf2f8',
      uvScaleU: 9,
      uvScaleV: 6,
    },
    // Marches monumentales de sortie
    { geo: new THREE.BoxGeometry(16, 0.08, 2.8), tx: 0, ty: 0.04, tz: 11.6, color: '#f4f8fc', uvScaleU: 3, uvScaleV: 0.6 },
    { geo: new THREE.BoxGeometry(18.4, 0.04, 2.2), tx: 0, ty: 0.02, tz: 13.6, color: '#e9f0f7', uvScaleU: 3.4, uvScaleV: 0.5 },
    // Allée cérémonielle centrale
    { geo: new THREE.BoxGeometry(6.8, 0.02, 27.4), tx: 0, ty: 0.015, tz: 28, color: '#f6f9fd', uvScaleU: 1.4, uvScaleV: 5.5 },
  ])
}

export function create2046MonumentsGeometry() {
  const parts = [
    // Filets laiton solaire bordant l'allée cérémonielle
    { geo: new THREE.BoxGeometry(0.18, 0.032, 27.4), tx: -3.5, ty: 0.022, tz: 28, color: '#d8b268' },
    { geo: new THREE.BoxGeometry(0.18, 0.032, 27.4), tx: 3.5, ty: 0.022, tz: 28, color: '#d8b268' },

    // 2. MÉDAILLON SOLAIRE & FONTAINE CINÉTIQUE MONUMENTALE AU CENTRE (x = 0, z = 27.5)
    { geo: new THREE.CylinderGeometry(4.4, 4.6, 0.06, 32), tx: 0, ty: 0.03, tz: 27.5, color: '#eef4fa' },
    { geo: new THREE.TorusGeometry(4.25, 0.06, 8, 36), tx: 0, ty: 0.06, tz: 27.5, rx: Math.PI * 0.5, color: '#d9b468' },
    // Bassin circulaire marbre blanc & eau turquoise limpide
    { geo: new THREE.CylinderGeometry(3.6, 3.85, 0.44, 28), tx: 0, ty: 0.22, tz: 27.5, color: '#f0f5fb' },
    { geo: new THREE.CylinderGeometry(3.32, 3.32, 0.48, 28), tx: 0, ty: 0.22, tz: 27.5, color: '#4dc2db' },
    // Vasques lotus titane & laiton + obélisque solaire élancé + anneaux cinétiques
    { geo: new THREE.CylinderGeometry(1.55, 0.95, 0.55, 16), tx: 0, ty: 0.65, tz: 27.5, color: '#e8eff7' },
    { geo: new THREE.CylinderGeometry(1.05, 0.62, 0.42, 16), tx: 0, ty: 1.25, tz: 27.5, color: '#f4f8fc' },
    { geo: new THREE.TorusGeometry(1.52, 0.055, 8, 28), tx: 0, ty: 0.94, tz: 27.5, rx: Math.PI * 0.5, color: '#e2bd70' },
    { geo: new THREE.CylinderGeometry(0.12, 0.42, 4.1, 8), tx: 0, ty: 3.35, tz: 27.5, color: '#f2f6fb' },
    { geo: new THREE.TorusGeometry(1.18, 0.06, 10, 32), tx: 0, ty: 4.35, tz: 27.5, rx: 0.42, ry: 0.35, color: '#e6c06c' },
    { geo: new THREE.TorusGeometry(0.86, 0.048, 10, 28), tx: 0, ty: 4.35, tz: 27.5, rx: -0.58, ry: -0.45, color: '#5ce4ff' },
    { geo: new THREE.OctahedronGeometry(0.32, 0), tx: 0, ty: 4.35, tz: 27.5, color: '#fff4d2' },

    // 3. DEUX GRANDS BASSINS RÉFLÉCHISSANTS + PASSERELLES PIÉTONNES EN MARBRE
    { geo: new THREE.BoxGeometry(10.8, 0.06, 20.5), tx: -11.4, ty: 0.035, tz: 27.5, color: '#56c2db' },
    { geo: new THREE.BoxGeometry(10.8, 0.06, 20.5), tx: 11.4, ty: 0.035, tz: 27.5, color: '#56c2db' },
    // Margelles titane
    { geo: new THREE.BoxGeometry(11.4, 0.16, 0.38), tx: -11.4, ty: 0.08, tz: 17.1, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(11.4, 0.16, 0.38), tx: -11.4, ty: 0.08, tz: 37.9, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(0.38, 0.16, 21.2), tx: -5.85, ty: 0.08, tz: 27.5, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(0.38, 0.16, 21.2), tx: -16.95, ty: 0.08, tz: 27.5, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(11.4, 0.16, 0.38), tx: 11.4, ty: 0.08, tz: 17.1, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(11.4, 0.16, 0.38), tx: 11.4, ty: 0.08, tz: 37.9, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(0.38, 0.16, 21.2), tx: 5.85, ty: 0.08, tz: 27.5, color: '#eef3f9' },
    { geo: new THREE.BoxGeometry(0.38, 0.16, 21.2), tx: 16.95, ty: 0.08, tz: 27.5, color: '#eef3f9' },
    // Passerelles architecturales blanches + bordures laiton traversant les deux bassins (z = 27.5)
    { geo: new THREE.BoxGeometry(11.6, 0.18, 2.5), tx: -11.4, ty: 0.14, tz: 27.5, color: '#f3f7fc' },
    { geo: new THREE.BoxGeometry(11.6, 0.06, 0.12), tx: -11.4, ty: 0.25, tz: 26.28, color: '#d8b46b' },
    { geo: new THREE.BoxGeometry(11.6, 0.06, 0.12), tx: -11.4, ty: 0.25, tz: 28.72, color: '#d8b46b' },
    { geo: new THREE.BoxGeometry(11.6, 0.18, 2.5), tx: 11.4, ty: 0.14, tz: 27.5, color: '#f3f7fc' },
    { geo: new THREE.BoxGeometry(11.6, 0.06, 0.12), tx: 11.4, ty: 0.25, tz: 26.28, color: '#d8b46b' },
    { geo: new THREE.BoxGeometry(11.6, 0.06, 0.12), tx: 11.4, ty: 0.25, tz: 28.72, color: '#d8b46b' },
    // 4 sculptures jets d'eau / balises lumineuses dans les bassins
    { geo: new THREE.CylinderGeometry(0.08, 0.18, 1.35, 10), tx: -11.4, ty: 0.72, tz: 21.6, color: '#bceeff' },
    { geo: new THREE.CylinderGeometry(0.08, 0.18, 1.35, 10), tx: -11.4, ty: 0.72, tz: 33.4, color: '#bceeff' },
    { geo: new THREE.CylinderGeometry(0.08, 0.18, 1.35, 10), tx: 11.4, ty: 0.72, tz: 21.6, color: '#bceeff' },
    { geo: new THREE.CylinderGeometry(0.08, 0.18, 1.35, 10), tx: 11.4, ty: 0.72, tz: 33.4, color: '#bceeff' },

    // 4. FAÇADE EXTÉRIEURE MONUMENTALE DU MUSÉE (26 m × 11 m) & COLONNADE SOLAIRE (porte Sud 6,8 m × 5,6 m ouverte)
    { geo: new THREE.BoxGeometry(10.6, 11.0, 0.8), tx: -8.7, ty: 5.5, tz: 10.45, color: '#edf2f8' },
    { geo: new THREE.BoxGeometry(10.6, 11.0, 0.8), tx: 8.7, ty: 5.5, tz: 10.45, color: '#edf2f8' },
    { geo: new THREE.BoxGeometry(7.0, 5.4, 0.8), tx: 0, ty: 8.3, tz: 10.45, color: '#edf2f8' },
    { geo: new THREE.BoxGeometry(27.8, 0.6, 3.8), tx: 0, ty: 10.7, tz: 12.15, color: '#d8e3ef' },
    { geo: new THREE.BoxGeometry(27.8, 0.16, 0.28), tx: 0, ty: 10.38, tz: 13.95, color: '#dcb66e' },

    // 5. BALUSTRADES PANORAMIQUES VERRE / TITANE & MAIN COURANTE LAITON
    { geo: new THREE.BoxGeometry(51.6, 1.0, 0.14), tx: 0, ty: 0.52, tz: 42.1, color: '#b4d8ec' },
    { geo: new THREE.BoxGeometry(51.8, 0.1, 0.24), tx: 0, ty: 1.05, tz: 42.1, color: '#e4ecf5' },
    { geo: new THREE.BoxGeometry(51.8, 0.05, 0.14), tx: 0, ty: 1.12, tz: 42.1, color: '#d9b56c' },
    { geo: new THREE.BoxGeometry(0.14, 1.0, 32), tx: -25.7, ty: 0.52, tz: 26.2, color: '#b4d8ec' },
    { geo: new THREE.BoxGeometry(0.24, 0.1, 32), tx: -25.7, ty: 1.05, tz: 26.2, color: '#e4ecf5' },
    { geo: new THREE.BoxGeometry(0.14, 1.0, 32), tx: 25.7, ty: 0.52, tz: 26.2, color: '#b4d8ec' },
    { geo: new THREE.BoxGeometry(0.24, 0.1, 32), tx: 25.7, ty: 1.05, tz: 26.2, color: '#e4ecf5' },

    // 6. VIADUC SOLAIRE AÉRIEN DU MONORAIL (z = 54, y = 10.6, enjambe majestueusement l'horizon)
    { geo: new THREE.BoxGeometry(176, 1.15, 3.0), tx: 0, ty: 10.4, tz: 54, color: '#edf3fa' },
    { geo: new THREE.BoxGeometry(176, 0.22, 3.3), tx: 0, ty: 11.02, tz: 54, color: '#d8e4f0' },
    { geo: new THREE.BoxGeometry(176, 0.14, 0.22), tx: 0, ty: 10.62, tz: 52.42, color: '#e0bc70' },

    // 7. GRANDE ARCHE SOLAIRE DOUBLE MONUMENTALE (z = 66)
    { geo: new THREE.TorusGeometry(25, 1.05, 10, 44, Math.PI), tx: 0, ty: 0, tz: 66, color: '#f4f8fc' },
    { geo: new THREE.TorusGeometry(23.85, 0.28, 8, 44, Math.PI), tx: 0, ty: 0, tz: 66, color: '#e8c472' },
    { geo: new THREE.TorusGeometry(26.1, 0.22, 8, 44, Math.PI), tx: 0, ty: 0, tz: 66, color: '#6de2ff' },
  ]

  // 6 colonnes cannelées du portique extérieur monumental du musée (z = 12.3, h = 10.4 m)
  for (const cx of [-11.2, -7.8, -4.4, 4.4, 7.8, 11.2]) {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.4, 0.48, 10.4, 12), tx: cx, ty: 5.2, tz: 12.3, color: '#eef4fa' },
      { geo: new THREE.CylinderGeometry(0.54, 0.54, 0.24, 12), tx: cx, ty: 0.12, tz: 12.3, color: '#d8b46a' },
    )
  }

  // Piliers architecturaux en Y soutenant le viaduc du monorail (z = 54)
  for (const px of [-54, -34, -14, 14, 34, 54]) {
    parts.push(
      { geo: new THREE.BoxGeometry(1.5, 9.8, 1.6), tx: px, ty: 4.9, tz: 54, color: '#e2ebf4' },
      { geo: new THREE.BoxGeometry(2.8, 0.65, 2.2), tx: px, ty: 9.7, tz: 54, color: '#eef4fa' },
    )
  }

  // Montants titane de la balustrade Sud
  for (let bx = -24; bx <= 24; bx += 6) {
    parts.push({ geo: new THREE.BoxGeometry(0.2, 1.15, 0.24), tx: bx, ty: 0.58, tz: 42.1, color: '#dbe5f0' })
  }

  // 8 bancs paramétriques blancs/chêne clair & 10 bornes lumineuses solaires le long de l'allée centrale
  for (const bz of [18.5, 22.8, 32.2, 36.5]) {
    for (const side of [-1, 1]) {
      const bx = side * 4.65
      parts.push(
        { geo: new THREE.BoxGeometry(0.68, 0.46, 2.2), tx: bx, ty: 0.23, tz: bz, color: '#eef3f9' },
        { geo: new THREE.BoxGeometry(0.56, 0.08, 2.08), tx: bx, ty: 0.49, tz: bz, color: '#c9a06c' },
      )
    }
  }
  for (const lz of [15.8, 20.6, 25.0, 30.0, 34.4, 39.2]) {
    for (const side of [-1, 1]) {
      const lx = side * 3.85
      parts.push(
        { geo: new THREE.CylinderGeometry(0.09, 0.13, 1.18, 10), tx: lx, ty: 0.59, tz: lz, color: '#dce6f2' },
        { geo: new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10), tx: lx, ty: 1.24, tz: lz, color: '#7ceeff' },
        { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), tx: lx, ty: 1.38, tz: lz, color: '#e2bd70' },
      )
    }
  }

  // 4 massifs floraux contemporains en gradins (émeraude & lavande douce)
  for (const [fx, fz] of [[-7.2, 14.2], [7.2, 14.2], [-10.5, 40.3], [10.5, 40.3]]) {
    parts.push(
      { geo: new THREE.BoxGeometry(4.2, 0.34, 1.55), tx: fx, ty: 0.17, tz: fz, color: '#eef4fa' },
      { geo: new THREE.BoxGeometry(3.8, 0.26, 1.2), tx: fx, ty: 0.42, tz: fz, color: '#3ea372' },
      { geo: new THREE.DodecahedronGeometry(0.44, 0), tx: fx - 1.1, ty: 0.62, tz: fz, sy: 0.65, color: '#58c08b' },
      { geo: new THREE.DodecahedronGeometry(0.38, 0), tx: fx + 0.1, ty: 0.66, tz: fz + 0.1, sy: 0.62, color: '#9ab4e8' },
      { geo: new THREE.DodecahedronGeometry(0.42, 0), tx: fx + 1.15, ty: 0.6, tz: fz - 0.08, sy: 0.65, color: '#4cb07e' },
    )
  }

  // 16 arbres bioclimatiques multi-branches dans jardinières blanches sculptées
  const treeCoords = [
    [-19.5, 16], [-19.5, 24], [-19.5, 32], [-19.5, 39],
    [19.5, 16], [19.5, 24], [19.5, 32], [19.5, 39],
    [-15.2, 39.8], [-6.6, 39.8], [6.6, 39.8], [15.2, 39.8],
    [-4.8, 15.2], [4.8, 15.2], [-22.8, 28], [22.8, 28],
  ]
  treeCoords.forEach(([tx, tz], i) => {
    const sc = 0.86 + (i % 3) * 0.14
    parts.push(
      { geo: new THREE.CylinderGeometry(0.95 * sc, 0.78 * sc, 0.54, 10), tx, ty: 0.27, tz, color: '#eef4fa' },
      { geo: new THREE.CylinderGeometry(0.11 * sc, 0.2 * sc, 2.4 * sc, 7), tx, ty: 1.55 * sc, tz, color: '#6b5848' },
      { geo: new THREE.CylinderGeometry(0.05 * sc, 0.09 * sc, 1.1 * sc, 6), tx: tx + 0.35 * sc, ty: 2.35 * sc, tz: tz + 0.18 * sc, rz: -0.5, color: '#6b5848' },
      { geo: new THREE.CylinderGeometry(0.05 * sc, 0.09 * sc, 1.0 * sc, 6), tx: tx - 0.32 * sc, ty: 2.42 * sc, tz: tz - 0.16 * sc, rz: 0.48, color: '#6b5848' },
      { geo: new THREE.DodecahedronGeometry(1.18 * sc, 0), tx, ty: 3.2 * sc, tz, sy: 0.72, color: '#3b9c69' },
      { geo: new THREE.DodecahedronGeometry(0.9 * sc, 0), tx: tx + 0.68 * sc, ty: 2.9 * sc, tz: tz + 0.36 * sc, sy: 0.68, color: '#58bc84' },
      { geo: new THREE.DodecahedronGeometry(0.84 * sc, 0), tx: tx - 0.62 * sc, ty: 3.0 * sc, tz: tz - 0.32 * sc, sy: 0.74, color: '#2e8054' },
      { geo: new THREE.DodecahedronGeometry(0.72 * sc, 0), tx: tx + 0.14 * sc, ty: 3.82 * sc, tz: tz - 0.14 * sc, sy: 0.64, color: '#6acc96' },
    )
  })

  return mergeParts(parts)
}

export function create2046SculptedTowerGeometry() {
  // Gratte-ciel bio-architectural sculpté en gradins (y ∈ [0, 1.08], uvScale 0.01 sur les parties unies)
  return mergeParts([
    // Socle / podium architectural
    { geo: new THREE.BoxGeometry(1.06, 0.26, 1.06), ty: 0.13, color: '#eef4fa', uvScaleU: 1, uvScaleV: 0.35 },
    // Corps principal vitré + 4 ailettes verticales titane aux angles
    { geo: new THREE.BoxGeometry(0.94, 0.48, 0.94), ty: 0.5, color: '#ffffff', uvScaleU: 1, uvScaleV: 1.0 },
    { geo: new THREE.BoxGeometry(0.09, 0.74, 0.09), tx: -0.47, ty: 0.37, tz: -0.47, color: '#e5eef7', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.09, 0.74, 0.09), tx: 0.47, ty: 0.37, tz: -0.47, color: '#e5eef7', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.09, 0.74, 0.09), tx: -0.47, ty: 0.37, tz: 0.47, color: '#e5eef7', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.09, 0.74, 0.09), tx: 0.47, ty: 0.37, tz: 0.47, color: '#e5eef7', uvScaleU: 0.01, uvScaleV: 0.01 },
    // Terrasse végétalisée suspendue au retrait (y = 0.74)
    { geo: new THREE.BoxGeometry(0.98, 0.035, 0.98), ty: 0.745, color: '#3fa372', uvScaleU: 0.01, uvScaleV: 0.01 },
    // Étage supérieur en retrait
    { geo: new THREE.BoxGeometry(0.74, 0.2, 0.74), ty: 0.855, color: '#f4f8fc', uvScaleU: 0.8, uvScaleV: 0.45 },
    // Couronne panoramique + fine flèche solaire dorée
    { geo: new THREE.BoxGeometry(0.46, 0.06, 0.46), ty: 0.98, color: '#eef4fa', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.CylinderGeometry(0.015, 0.045, 0.14, 6), ty: 1.07, color: '#e8c474', uvScaleU: 0.01, uvScaleV: 0.01 },
  ])
}

export function createAerocarGeometry() {
  return mergeParts([
    { geo: new THREE.BoxGeometry(1.38, 0.4, 3.3), color: '#eaf2fa' },
    { geo: new THREE.BoxGeometry(1.12, 0.3, 1.72), ty: 0.23, tz: -0.08, color: '#18283b' },
    { geo: new THREE.BoxGeometry(2.02, 0.12, 0.98), ty: -0.06, tz: 0.18, color: '#d0dce8' },
    { geo: new THREE.BoxGeometry(1.08, 0.09, 0.1), ty: 0.02, tz: 1.67, color: '#60ecff' },
    { geo: new THREE.BoxGeometry(1.08, 0.09, 0.1), ty: 0.02, tz: -1.67, color: '#ff9a46' },
  ])
}

export function createMonorailCarGeometry() {
  // Voiture aérodynamique de monorail solaire surélevé (blanc titane + ruban vitré + filet cyan/or)
  return mergeParts([
    { geo: new THREE.BoxGeometry(6.2, 1.65, 2.25), ty: 0.82, color: '#f3f7fc' },
    { geo: new THREE.BoxGeometry(5.6, 0.62, 2.31), ty: 1.02, color: '#17293d' },
    { geo: new THREE.BoxGeometry(6.25, 0.14, 2.3), ty: 0.34, color: '#e2bd70' },
    { geo: new THREE.BoxGeometry(5.9, 0.16, 1.85), ty: 0.08, color: '#66eaff' },
    { geo: new THREE.BoxGeometry(5.8, 0.22, 1.85), ty: 1.72, color: '#dce6f2' },
  ])
}

// ============================================================================
// GÉOMÉTRIES MASTERCLASS — MONDE 2006 (GRAND-PLACE LILLE AU CRÉPUSCULE, ZÉRO SCI-FI)
// ============================================================================

export function create2006GroundGeometry() {
  return mergeParts([
    // Grand parvis pavé européen (x = -26..+26, z = 10..44) + chaussée pavée au-delà pour voitures garées
    {
      geo: new THREE.BoxGeometry(54, 0.24, 34.4),
      tx: 0,
      ty: -0.12,
      tz: 27.1,
      color: '#d4cdc0',
      uvScaleU: 10,
      uvScaleV: 8,
    },
    {
      geo: new THREE.BoxGeometry(74, 0.24, 14.0),
      tx: 0,
      ty: -0.14,
      tz: 49.0,
      color: '#9e9890',
      uvScaleU: 14,
      uvScaleV: 3,
    },
  ])
}

export function create2006MonumentsGeometry() {
  const parts = [
    // Perron & marches en pierre calcaire devant le musée + pavage granit octogonal central
    { geo: new THREE.BoxGeometry(14.2, 0.09, 2.6), tx: 0, ty: 0.045, tz: 11.4, color: '#d5cab6' },
    { geo: new THREE.BoxGeometry(16.4, 0.045, 2.2), tx: 0, ty: 0.022, tz: 13.4, color: '#c6bba7' },
    { geo: new THREE.CylinderGeometry(7.2, 7.3, 0.03, 8), tx: 0, ty: 0.015, tz: 27.5, color: '#b4aa9c' },

    // 2. MONUMENT CENTRAL INSPIRÉ DE LA COLONNE DE LA DÉESSE (LILLE GRAND-PLACE, x = 0, z = 27.5)
    // Bassin octogonal en pierre de taille + eau sombre crépusculaire
    { geo: new THREE.CylinderGeometry(3.6, 3.8, 0.62, 8), tx: 0, ty: 0.31, tz: 27.5, color: '#cec2ac' },
    { geo: new THREE.CylinderGeometry(3.15, 3.15, 0.65, 8), tx: 0, ty: 0.31, tz: 27.5, color: '#395163' },
    // Piédestal sculpté à gradins + colonne cannelée calcaire + chapiteau doré + statue bronze
    { geo: new THREE.BoxGeometry(2.15, 0.85, 2.15), tx: 0, ty: 0.88, tz: 27.5, color: '#d7cab3' },
    { geo: new THREE.BoxGeometry(1.65, 1.35, 1.65), tx: 0, ty: 1.92, tz: 27.5, color: '#cbbca3' },
    { geo: new THREE.BoxGeometry(1.9, 0.22, 1.9), tx: 0, ty: 2.66, tz: 27.5, color: '#dfd2bc' },
    { geo: new THREE.CylinderGeometry(0.46, 0.56, 4.3, 12), tx: 0, ty: 4.88, tz: 27.5, color: '#d9ccb5' },
    { geo: new THREE.CylinderGeometry(0.76, 0.5, 0.45, 12), tx: 0, ty: 7.22, tz: 27.5, color: '#c8b490' },
    // Figure classique en bronze patiné au sommet
    { geo: new THREE.CylinderGeometry(0.22, 0.3, 1.15, 10), tx: 0, ty: 8.0, tz: 27.5, color: '#495a52' },
    { geo: new THREE.SphereGeometry(0.18, 8, 7), tx: 0, ty: 8.75, tz: 27.5, color: '#566960' },

    // 3. KIOSQUE À JOURNAUX VERT FONTE AUTHENTIQUE (x = -16.8, z = 31.2)
    { geo: new THREE.CylinderGeometry(1.65, 1.72, 2.75, 8), tx: -16.8, ty: 1.38, tz: 31.2, color: '#274536' },
    { geo: new THREE.CylinderGeometry(1.68, 1.68, 1.12, 8), tx: -16.8, ty: 1.65, tz: 31.2, color: '#f3cb83' },
    { geo: new THREE.ConeGeometry(2.15, 1.25, 8), tx: -16.8, ty: 3.35, tz: 31.2, color: '#20382c' },
    { geo: new THREE.CylinderGeometry(0.08, 0.14, 0.55, 6), tx: -16.8, ty: 4.18, tz: 31.2, color: '#b89452' },

    // 4. BEFFROI LILLOIS SCULPTÉ AVEC CADRAN D'HORLOGE LUMINEUX (x = 15, z = 64)
    { geo: new THREE.BoxGeometry(6.4, 24.0, 6.4), tx: 15, ty: 12.0, tz: 64, color: '#b66f53' },
    { geo: new THREE.BoxGeometry(6.9, 1.0, 6.9), tx: 15, ty: 15.0, tz: 64, color: '#dcd0ba' },
    { geo: new THREE.BoxGeometry(6.9, 1.1, 6.9), tx: 15, ty: 24.2, tz: 64, color: '#dcd0ba' },
    // Beffroi supérieur + cadran d'horloge lumineux chaud face à la place (z = 60.75)
    { geo: new THREE.BoxGeometry(5.2, 6.2, 5.2), tx: 15, ty: 27.6, tz: 64, color: '#c48063' },
    { geo: new THREE.CylinderGeometry(1.48, 1.48, 0.2, 20), tx: 15, ty: 26.8, tz: 61.34, rx: Math.PI * 0.5, color: '#ffe6aa' },
    { geo: new THREE.TorusGeometry(1.5, 0.12, 8, 24), tx: 15, ty: 26.8, tz: 61.3, color: '#c49b52' },
    { geo: new THREE.BoxGeometry(0.14, 1.05, 0.12), tx: 15, ty: 27.15, tz: 61.22, color: '#22262e' },
    { geo: new THREE.BoxGeometry(0.85, 0.12, 0.12), tx: 15.32, ty: 26.8, tz: 61.22, color: '#22262e' },
    // Flèche ardoise octogonale élancée
    { geo: new THREE.ConeGeometry(3.4, 9.2, 8), tx: 15, ty: 35.3, tz: 64, color: '#343b46' },
    { geo: new THREE.CylinderGeometry(0.08, 0.16, 2.8, 6), tx: 15, ty: 40.9, tz: 64, color: '#c49b52' },

    // 5. FAÇADE EXTÉRIEURE CLASSIQUE PIERRE CALCAIRE DU MUSÉE (26 m × 11 m, porte Sud 6,8 m × 5,6 m ouverte)
    { geo: new THREE.BoxGeometry(10.6, 11.0, 0.8), tx: -8.7, ty: 5.5, tz: 10.45, color: '#dfd2bc' },
    { geo: new THREE.BoxGeometry(10.6, 11.0, 0.8), tx: 8.7, ty: 5.5, tz: 10.45, color: '#dfd2bc' },
    { geo: new THREE.BoxGeometry(7.0, 5.4, 0.8), tx: 0, ty: 8.3, tz: 10.45, color: '#dfd2bc' },
    { geo: new THREE.BoxGeometry(27.6, 0.62, 1.6), tx: 0, ty: 10.9, tz: 10.8, color: '#cbbba0' },
    { geo: new THREE.BoxGeometry(16.2, 0.82, 1.9), tx: 0, ty: 11.58, tz: 10.9, color: '#d7c8ae' },
    { geo: new THREE.CylinderGeometry(0.42, 0.5, 10.4, 12), tx: -4.4, ty: 5.2, tz: 11.4, color: '#d5c7af' },
    { geo: new THREE.CylinderGeometry(0.42, 0.5, 10.4, 12), tx: 4.4, ty: 5.2, tz: 11.4, color: '#d5c7af' },
    { geo: new THREE.CylinderGeometry(0.42, 0.5, 10.4, 12), tx: -9.6, ty: 5.2, tz: 11.4, color: '#d5c7af' },
    { geo: new THREE.CylinderGeometry(0.42, 0.5, 10.4, 12), tx: 9.6, ty: 5.2, tz: 11.4, color: '#d5c7af' },

    // 6. BORDURE PIERRE BASSE & GARDE-CORPS EN FONTE AJOURÉE AU SUD (laisse voir les 8 voitures 2006 garées sur le boulevard !)
    { geo: new THREE.BoxGeometry(51.6, 0.34, 0.38), tx: 0, ty: 0.17, tz: 42.1, color: '#b4a895' },
    { geo: new THREE.BoxGeometry(51.6, 0.07, 0.08), tx: 0, ty: 0.92, tz: 42.1, color: '#242930' },
    { geo: new THREE.BoxGeometry(51.6, 0.05, 0.06), tx: 0, ty: 0.64, tz: 42.1, color: '#2a3038' },
    { geo: new THREE.BoxGeometry(0.36, 0.88, 32), tx: -25.7, ty: 0.44, tz: 26.2, color: '#9c9282' },
    { geo: new THREE.BoxGeometry(0.46, 0.14, 32), tx: -25.7, ty: 0.94, tz: 26.2, color: '#c4b8a4' },
    { geo: new THREE.BoxGeometry(0.36, 0.88, 32), tx: 25.7, ty: 0.44, tz: 26.2, color: '#9c9282' },
    { geo: new THREE.BoxGeometry(0.46, 0.14, 32), tx: 25.7, ty: 0.94, tz: 26.2, color: '#c4b8a4' },
  ]

  // Potelets en fonte noire espacés le long de la bordure Sud ajourée
  for (let px = -24; px <= 24; px += 4) {
    parts.push({ geo: new THREE.CylinderGeometry(0.06, 0.08, 0.68, 8), tx: px, ty: 0.64, tz: 42.1, color: '#22272e' })
  }

  // 2 Colonnes Morris authentiques (vert fonte + affiches culturelles crème + coupole)
  for (const mx of [-14.8, 14.8]) {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.76, 0.86, 0.55, 12), tx: mx, ty: 0.28, tz: 20.0, color: '#223b2f' },
      { geo: new THREE.CylinderGeometry(0.68, 0.68, 2.45, 12), tx: mx, ty: 1.75, tz: 20.0, color: '#efe2c4' },
      { geo: new THREE.CylinderGeometry(0.88, 0.72, 0.34, 12), tx: mx, ty: 3.12, tz: 20.0, color: '#20382c' },
      { geo: new THREE.SphereGeometry(0.74, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), tx: mx, ty: 3.26, tz: 20.0, color: '#274435' },
      { geo: new THREE.CylinderGeometry(0.05, 0.1, 0.48, 6), tx: mx, ty: 4.18, tz: 20.0, color: '#b89452' },
    )
  }

  // 8 bacs de buis taillés en pierre calcaire (devant le perron et aux angles de la place)
  for (const [px, pz] of [
    [-5.8, 13.8], [5.8, 13.8], [-11.5, 13.8], [11.5, 13.8],
    [-16.0, 40.6], [-7.5, 40.6], [7.5, 40.6], [16.0, 40.6],
  ]) {
    parts.push(
      { geo: new THREE.BoxGeometry(1.35, 0.62, 1.35), tx: px, ty: 0.31, tz: pz, color: '#cfc3ae' },
      { geo: new THREE.DodecahedronGeometry(0.64, 0), tx: px, ty: 0.96, tz: pz, color: '#395a35' },
    )
  }

  return mergeParts(parts)
}

export function create2006FlemishHouseGeometry() {
  // Maison flamande / lilloise authentique : façade brique texturée, pignon à gradins, toit ardoise, cheminée & store de café unis
  return mergeParts([
    // Corps principal (mappé par create2006LilleFacadeTexture)
    { geo: new THREE.BoxGeometry(1, 1, 1), ty: 0.5, color: '#ffffff' },
    // Pignon flamand à gradins en façade (+Z local, face à la place)
    { geo: new THREE.BoxGeometry(0.84, 0.08, 0.14), ty: 1.04, tz: 0.46, color: '#e6d9c3', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.64, 0.09, 0.14), ty: 1.12, tz: 0.46, color: '#c48367', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.44, 0.09, 0.14), ty: 1.21, tz: 0.46, color: '#e6d9c3', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.24, 0.09, 0.14), ty: 1.3, tz: 0.46, color: '#c48367', uvScaleU: 0.01, uvScaleV: 0.01 },
    // Toiture ardoise sombre à deux pentes derrière le pignon + cheminée brique
    { geo: new THREE.ConeGeometry(0.72, 0.36, 4), ty: 1.18, ry: Math.PI * 0.25, color: '#39404b', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.14, 0.22, 0.14), tx: 0.28, ty: 1.22, tz: -0.1, color: '#a36148', uvScaleU: 0.01, uvScaleV: 0.01 },
    // Store / auvent de brasserie/commerce projeté au rez-de-chaussée (face +Z)
    { geo: new THREE.BoxGeometry(0.92, 0.035, 0.24), ty: 0.23, tz: 0.58, rx: 0.28, color: '#9c3238', uvScaleU: 0.01, uvScaleV: 0.01 },
    { geo: new THREE.BoxGeometry(0.98, 0.03, 0.08), ty: 0.26, tz: 0.52, color: '#e5d8c2', uvScaleU: 0.01, uvScaleV: 0.01 },
  ])
}

export function create2006CarGeometry() {
  // Citadine / berline européenne 2006 réaliste (type Peugeot 206 / Clio / Golf V)
  return mergeParts([
    // Carrosserie inférieure (teintée par instanceColor)
    { geo: new THREE.BoxGeometry(1.76, 0.64, 4.15), ty: 0.54, color: '#ffffff' },
    // Habitacle & pavillon vitré
    { geo: new THREE.BoxGeometry(1.52, 0.54, 2.08), ty: 1.1, tz: -0.12, color: '#e6ebf0' },
    { geo: new THREE.BoxGeometry(1.55, 0.36, 1.85), ty: 1.08, tz: -0.12, color: '#243242' },
    // Pare-chocs anthracite avant/arrière
    { geo: new THREE.BoxGeometry(1.78, 0.22, 0.18), ty: 0.32, tz: 2.08, color: '#272c33' },
    { geo: new THREE.BoxGeometry(1.78, 0.22, 0.18), ty: 0.32, tz: -2.08, color: '#272c33' },
    // Phares avant & feux rouges arrière
    { geo: new THREE.BoxGeometry(0.36, 0.16, 0.08), tx: -0.62, ty: 0.6, tz: 2.08, color: '#fff2cc' },
    { geo: new THREE.BoxGeometry(0.36, 0.16, 0.08), tx: 0.62, ty: 0.6, tz: 2.08, color: '#fff2cc' },
    { geo: new THREE.BoxGeometry(0.36, 0.16, 0.08), tx: -0.62, ty: 0.62, tz: -2.08, color: '#d43535' },
    { geo: new THREE.BoxGeometry(0.36, 0.16, 0.08), tx: 0.62, ty: 0.62, tz: -2.08, color: '#d43535' },
    // 4 roues pneus noirs + enjoliveurs gris
    { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12), tx: -0.84, ty: 0.31, tz: 1.28, rz: Math.PI * 0.5, color: '#1b1e24' },
    { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12), tx: 0.84, ty: 0.31, tz: 1.28, rz: Math.PI * 0.5, color: '#1b1e24' },
    { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12), tx: -0.84, ty: 0.31, tz: -1.28, rz: Math.PI * 0.5, color: '#1b1e24' },
    { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12), tx: 0.84, ty: 0.31, tz: -1.28, rz: Math.PI * 0.5, color: '#1b1e24' },
  ])
}

export function create2006LampGeometry() {
  return mergeParts([
    { geo: new THREE.CylinderGeometry(0.18, 0.27, 0.76, 8), ty: 0.38, color: '#21262d' },
    { geo: new THREE.CylinderGeometry(0.065, 0.115, 3.62, 8), ty: 2.45, color: '#272d36' },
    { geo: new THREE.CylinderGeometry(0.25, 0.11, 0.12, 8), ty: 4.24, color: '#1f242b' },
    { geo: new THREE.ConeGeometry(0.36, 0.26, 8), ty: 4.83, color: '#1c2128' },
  ])
}

export function create2006BenchGeometry() {
  return mergeParts([
    { geo: new THREE.BoxGeometry(2.15, 0.08, 0.52), ty: 0.48, color: '#7d5333' },
    { geo: new THREE.BoxGeometry(2.15, 0.42, 0.07), ty: 0.78, tz: -0.24, rx: -0.15, color: '#734b2e' },
    { geo: new THREE.BoxGeometry(0.1, 0.48, 0.48), tx: -0.88, ty: 0.24, color: '#242930' },
    { geo: new THREE.BoxGeometry(0.1, 0.48, 0.48), tx: 0.88, ty: 0.24, color: '#242930' },
  ])
}

export function create2006TreeGeometry() {
  return mergeParts([
    { geo: new THREE.CylinderGeometry(0.16, 0.27, 3.05, 8), ty: 1.52, color: '#4b392b' },
    { geo: new THREE.CylinderGeometry(0.07, 0.12, 1.35, 6), tx: 0.45, ty: 2.8, tz: 0.2, rz: -0.52, color: '#4b392b' },
    { geo: new THREE.CylinderGeometry(0.07, 0.12, 1.3, 6), tx: -0.42, ty: 2.86, tz: -0.18, rz: 0.48, color: '#4b392b' },
    { geo: new THREE.DodecahedronGeometry(1.45, 0), ty: 3.95, color: '#436538' },
    { geo: new THREE.DodecahedronGeometry(1.18, 0), tx: 0.98, ty: 3.68, tz: 0.46, color: '#587843' },
    { geo: new THREE.DodecahedronGeometry(1.1, 0), tx: -0.92, ty: 3.78, tz: -0.42, color: '#37522e' },
    { geo: new THREE.DodecahedronGeometry(0.96, 0), tx: 0.16, ty: 4.72, tz: -0.18, color: '#65874d' },
  ])
}
