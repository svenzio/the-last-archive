import * as THREE from 'three'
import { EXHIBITS } from '../../data/exhibitData'
import {
  CEILING_MARGIN_X,
  CEILING_MARGIN_Z,
  GALLERY_HEIGHT,
  GALLERY_LENGTH,
  GALLERY_WIDTH,
  HALF_LENGTH,
  HALF_WIDTH,
  NORTH_SIDE_WIDTH,
  PORTAL_HALF_W,
  PORTAL_HEIGHT,
  PORTAL_WIDTH,
  SKYLIGHT_LENGTH,
  SKYLIGHT_WIDTH,
} from '../../constants/museumLayout'

const _aMat = new THREE.Matrix4()
const _aEuler = new THREE.Euler()
const _aPos = new THREE.Vector3()
const _aQuat = new THREE.Quaternion()
const _aScale = new THREE.Vector3()
const _aNorm = new THREE.Matrix3()
const _aVec = new THREE.Vector3()
const _aCol = new THREE.Color()

function mergeColored(parts) {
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

    _aPos.set(part.tx ?? 0, part.ty ?? 0, part.tz ?? 0)
    _aEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ')
    _aQuat.setFromEuler(_aEuler)
    _aScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
    _aMat.compose(_aPos, _aQuat, _aScale)
    _aNorm.getNormalMatrix(_aMat)

    prepared.push({
      nonIdx,
      pos,
      norm,
      uv,
      count: pos.count,
      matrix: _aMat.clone(),
      normalMatrix: _aNorm.clone(),
      color: part.color ?? '#ffffff',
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
    _aCol.set(item.color)
    for (let i = 0; i < item.count; i += 1) {
      const i3 = (off + i) * 3
      _aVec.set(item.pos.getX(i), item.pos.getY(i), item.pos.getZ(i)).applyMatrix4(item.matrix)
      positions[i3] = _aVec.x
      positions[i3 + 1] = _aVec.y
      positions[i3 + 2] = _aVec.z

      _aVec
        .set(item.norm.getX(i), item.norm.getY(i), item.norm.getZ(i))
        .applyMatrix3(item.normalMatrix)
        .normalize()
      normals[i3] = _aVec.x
      normals[i3 + 1] = _aVec.y
      normals[i3 + 2] = _aVec.z

      colors[i3] = _aCol.r
      colors[i3 + 1] = _aCol.g
      colors[i3 + 2] = _aCol.b

      const i2 = (off + i) * 2
      uvs[i2] = item.uv ? item.uv.getX(i) : 0.5
      uvs[i2 + 1] = item.uv ? item.uv.getY(i) : 0.5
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

function pushArchitecturalShell(parts, wallCol, ceilCol, pillarCol, beamCol, isRetro2006) {
  const H = GALLERY_HEIGHT
  const halfSkyX = SKYLIGHT_WIDTH / 2
  const halfSkyZ = SKYLIGHT_LENGTH / 2

  parts.push(
    // Murs Ouest & Est (26 m × 34 m × 11 m)
    { geo: new THREE.BoxGeometry(0.28, H, GALLERY_LENGTH), tx: -HALF_WIDTH - 0.14, ty: H / 2, tz: 0, color: wallCol },
    { geo: new THREE.BoxGeometry(0.28, H, GALLERY_LENGTH), tx: HALF_WIDTH + 0.14, ty: H / 2, tz: 0, color: wallCol },
    // Mur Nord lointain (percé de la grande arche ouverte 5,0 m × 5,4 m)
    { geo: new THREE.BoxGeometry(NORTH_SIDE_WIDTH, H, 0.28), tx: -(PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2), ty: H / 2, tz: -HALF_LENGTH - 0.14, color: wallCol },
    { geo: new THREE.BoxGeometry(NORTH_SIDE_WIDTH, H, 0.28), tx: PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2, ty: H / 2, tz: -HALF_LENGTH - 0.14, color: wallCol },
    { geo: new THREE.BoxGeometry(PORTAL_WIDTH, H - PORTAL_HEIGHT, 0.28), tx: 0, ty: PORTAL_HEIGHT + (H - PORTAL_HEIGHT) / 2, tz: -HALF_LENGTH - 0.14, color: wallCol },
    // Mur Sud côté intérieur de l'aile adjacente (légèrement en retrait pour zéro z-fighting)
    { geo: new THREE.BoxGeometry(NORTH_SIDE_WIDTH, H, 0.18), tx: -(PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2), ty: H / 2, tz: HALF_LENGTH - 0.22, color: wallCol },
    { geo: new THREE.BoxGeometry(NORTH_SIDE_WIDTH, H, 0.18), tx: PORTAL_HALF_W + NORTH_SIDE_WIDTH / 2, ty: H / 2, tz: HALF_LENGTH - 0.22, color: wallCol },
    { geo: new THREE.BoxGeometry(PORTAL_WIDTH, H - PORTAL_HEIGHT, 0.18), tx: 0, ty: PORTAL_HEIGHT + (H - PORTAL_HEIGHT) / 2, tz: HALF_LENGTH - 0.22, color: wallCol },
    // Plafonds périphériques autour de la grande verrière cathédrale (14,4 m × 22,0 m)
    { geo: new THREE.BoxGeometry(GALLERY_WIDTH, 0.24, CEILING_MARGIN_Z), tx: 0, ty: H, tz: -(halfSkyZ + CEILING_MARGIN_Z / 2), color: ceilCol },
    { geo: new THREE.BoxGeometry(GALLERY_WIDTH, 0.24, CEILING_MARGIN_Z), tx: 0, ty: H, tz: halfSkyZ + CEILING_MARGIN_Z / 2, color: ceilCol },
    { geo: new THREE.BoxGeometry(CEILING_MARGIN_X, 0.24, SKYLIGHT_LENGTH), tx: -(halfSkyX + CEILING_MARGIN_X / 2), ty: H, tz: 0, color: ceilCol },
    { geo: new THREE.BoxGeometry(CEILING_MARGIN_X, 0.24, SKYLIGHT_LENGTH), tx: halfSkyX + CEILING_MARGIN_X / 2, ty: H, tz: 0, color: ceilCol },
    // Cadre monumental de la verrière
    { geo: new THREE.BoxGeometry(SKYLIGHT_WIDTH + 0.4, 0.26, 0.28), tx: 0, ty: H - 0.08, tz: -halfSkyZ, color: beamCol },
    { geo: new THREE.BoxGeometry(SKYLIGHT_WIDTH + 0.4, 0.26, 0.28), tx: 0, ty: H - 0.08, tz: halfSkyZ, color: beamCol },
    { geo: new THREE.BoxGeometry(0.28, 0.26, SKYLIGHT_LENGTH), tx: -halfSkyX, ty: H - 0.08, tz: 0, color: beamCol },
    { geo: new THREE.BoxGeometry(0.28, 0.26, SKYLIGHT_LENGTH), tx: halfSkyX, ty: H - 0.08, tz: 0, color: beamCol },
    // Encadrement architectural de la grande arche Nord lointaine
    { geo: new THREE.BoxGeometry(0.46, PORTAL_HEIGHT, 0.62), tx: -PORTAL_HALF_W - 0.23, ty: PORTAL_HEIGHT / 2, tz: -HALF_LENGTH + 0.12, color: pillarCol },
    { geo: new THREE.BoxGeometry(0.46, PORTAL_HEIGHT, 0.62), tx: PORTAL_HALF_W + 0.23, ty: PORTAL_HEIGHT / 2, tz: -HALF_LENGTH + 0.12, color: pillarCol },
    { geo: new THREE.BoxGeometry(PORTAL_WIDTH + 0.96, 0.46, 0.62), tx: 0, ty: PORTAL_HEIGHT + 0.23, tz: -HALF_LENGTH + 0.12, color: pillarCol },
    // Vestibule lumineux derrière l'arche du fond (zéro vide gris !)
    { geo: new THREE.BoxGeometry(PORTAL_WIDTH + 0.4, 0.12, 3.8), tx: 0, ty: 0.04, tz: -HALF_LENGTH - 1.9, color: isRetro2006 ? '#b8c8db' : '#8d6844' },
    { geo: new THREE.BoxGeometry(0.24, PORTAL_HEIGHT + 0.4, 3.8), tx: -PORTAL_HALF_W - 0.08, ty: PORTAL_HEIGHT / 2, tz: -HALF_LENGTH - 1.9, color: isRetro2006 ? '#dce6f2' : '#e6d8c0' },
    { geo: new THREE.BoxGeometry(0.24, PORTAL_HEIGHT + 0.4, 3.8), tx: PORTAL_HALF_W + 0.08, ty: PORTAL_HEIGHT / 2, tz: -HALF_LENGTH - 1.9, color: isRetro2006 ? '#dce6f2' : '#e6d8c0' },
  )

  if (!isRetro2006) {
    // 2046 : 8 socles sculptés marbre blanc + conduits laiton longeant la grande nef + bandeaux lumineux plafond
    const plinthProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.33, 0.0),
      new THREE.Vector2(1.21, 0.2),
      new THREE.Vector2(0.96, 0.23),
      new THREE.Vector2(0.81, 1.05),
      new THREE.Vector2(0.35, 1.05),
      new THREE.Vector2(0.0, 1.05),
    ]
    EXHIBITS.forEach((ex) => {
      const [exX, exY, exZ] = ex.position
      parts.push(
        { geo: new THREE.LatheGeometry(plinthProfile, 22), tx: exX, ty: exY, tz: exZ, color: '#dfe5ec' },
        { geo: new THREE.TorusGeometry(0.78, 0.032, 8, 28), tx: exX, ty: exY + 1.07, tz: exZ, rx: Math.PI * 0.5, color: ex.accentColor },
        { geo: new THREE.TorusGeometry(1.18, 0.028, 8, 28), tx: exX, ty: exY + 0.22, tz: exZ, rx: Math.PI * 0.5, color: '#cfa866' },
      )
      const busX = exX < 0 ? -3.2 : 3.2
      const edgeX = exX < 0 ? exX + 1.1 : exX - 1.1
      parts.push({
        geo: new THREE.BoxGeometry(Math.abs(busX - edgeX) + 0.08, 0.012, 0.072),
        tx: (edgeX + busX) / 2,
        ty: 0.012,
        tz: exZ,
        color: '#a9916b',
      })
    })
    parts.push(
      { geo: new THREE.BoxGeometry(0.072, 0.012, 27.6), tx: -3.2, ty: 0.012, tz: -3.15, color: '#a9916b' },
      { geo: new THREE.BoxGeometry(0.072, 0.012, 27.6), tx: 3.2, ty: 0.012, tz: -3.15, color: '#a9916b' },
      { geo: new THREE.BoxGeometry(0.22, 0.06, 26), tx: -9.8, ty: H - 0.05, tz: 0, color: '#e6f6ff' },
      { geo: new THREE.BoxGeometry(0.22, 0.06, 26), tx: 9.8, ty: H - 0.05, tz: 0, color: '#e6f6ff' },
    )
  }
}

export function createAdjacent2006ShellGeometry() {
  const parts = []
  pushArchitecturalShell(parts, '#ece3d3', '#dfd5c4', '#6b5540', '#9c794a', true)
  return mergeColored(parts)
}

export function createAdjacent2046ShellGeometry() {
  const parts = []
  pushArchitecturalShell(parts, '#e5e9ef', '#d8e0ea', '#d0d8e3', '#c9a96e', false)
  return mergeColored(parts)
}

export function createOakParquetTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#a8845c'
  ctx.fillRect(0, 0, 512, 512)

  const rows = 8
  const plankH = 512 / rows
  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * 128
    for (let c = -1; c < 3; c += 1) {
      const px = c * 256 + offset
      const py = r * plankH
      const shade = ((r * 7 + c * 13) % 5 - 2) * 7
      ctx.fillStyle = `rgb(${168 + shade}, ${132 + Math.round(shade * 0.8)}, ${92 + Math.round(shade * 0.6)})`
      ctx.fillRect(px + 1, py + 1, 254, plankH - 2)

      ctx.strokeStyle = 'rgba(72, 48, 28, 0.14)'
      ctx.lineWidth = 1
      for (let g = 1; g < 5; g += 1) {
        const gy = py + g * (plankH / 5)
        ctx.beginPath()
        ctx.moveTo(px + 2, gy)
        ctx.lineTo(px + 252, gy + (g % 2 === 0 ? 1.5 : -1.5))
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(58, 38, 20, 0.32)'
      ctx.strokeRect(px + 0.5, py + 0.5, 255, plankH - 1)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(9, 12)
  tex.anisotropy = 4
  return tex
}

// Perspective lumineuse derrière l'arche du fond de l'aile adjacente (z = -54.6 m monde, zéro vide gris !)
export function createFarDoorwayBackdropGeometry() {
  const dW = PORTAL_WIDTH + 0.6
  const dH = PORTAL_HEIGHT + 0.5
  const dY = PORTAL_HEIGHT * 0.5
  const dZ = -HALF_LENGTH - 3.65

  const positions = new Float32Array([
    -dW / 2, dY + dH / 2, dZ,
    -dW / 2, dY - dH / 2, dZ,
     dW / 2, dY - dH / 2, dZ,
     dW / 2, dY + dH / 2, dZ,
  ])
  const uvs = new Float32Array([0, 1, 0, 0, 1, 0, 1, 1])
  const geo = new THREE.BufferGeometry()
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

export function createFarDoorwayBackdropTexture(isRetro2006) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  if (isRetro2006) {
    // Derrière l'aile 2006 -> grande nef solaire 2046 lumineuse en perspective
    const bg = ctx.createLinearGradient(0, 0, 0, 512)
    bg.addColorStop(0, '#6cb4e8')
    bg.addColorStop(0.45, '#daeefb')
    bg.addColorStop(0.62, '#edf4fa')
    bg.addColorStop(1, '#c2d2e2')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#dde7f2'
    ctx.fillRect(0, 0, 88, 512)
    ctx.fillRect(424, 0, 88, 512)
    ctx.fillStyle = '#cbd9e7'
    ctx.beginPath()
    ctx.moveTo(88, 512)
    ctx.lineTo(192, 315)
    ctx.lineTo(320, 315)
    ctx.lineTo(424, 512)
    ctx.fill()
    // Silhouette du Globe Holographique & anneaux solaires au loin
    ctx.strokeStyle = '#5ee4ff'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(256, 238, 48, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#e8c474'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(256, 122, 118, 22, 0, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    // Derrière l'aile 2046 -> grande nef Grand Palais 2006 chaude & Beffroi en perspective
    const bg = ctx.createLinearGradient(0, 0, 0, 512)
    bg.addColorStop(0, '#c8b69b')
    bg.addColorStop(0.48, '#f0e4cd')
    bg.addColorStop(1, '#9c754d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#6c523a'
    ctx.fillRect(0, 0, 86, 512)
    ctx.fillRect(426, 0, 86, 512)
    const glow = ctx.createRadialGradient(256, 180, 14, 256, 180, 210)
    glow.addColorStop(0, 'rgba(255, 236, 188, 0.85)')
    glow.addColorStop(1, 'rgba(255, 220, 160, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(86, 0, 340, 380)
    ctx.fillStyle = '#9e774e'
    ctx.beginPath()
    ctx.moveTo(86, 512)
    ctx.lineTo(192, 315)
    ctx.lineTo(320, 315)
    ctx.lineTo(426, 512)
    ctx.fill()
    // Silhouette du Beffroi au loin
    ctx.fillStyle = '#9c5d43'
    ctx.fillRect(236, 215, 40, 100)
    ctx.fillStyle = '#39404b'
    ctx.beginPath()
    ctx.moveTo(234, 215)
    ctx.lineTo(256, 168)
    ctx.lineTo(278, 215)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
