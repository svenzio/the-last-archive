import * as THREE from 'three'
import {
  ARCH_FLANK_MONUMENT_POSITIONS,
  CENTER_MONUMENT_POS,
  EAST_ALCOVE_MONUMENT_POS,
  GALLERY_HEIGHT,
  GALLERY_LENGTH,
  GALLERY_WIDTH,
  HALF_LENGTH,
  HALF_WIDTH,
  SKYLIGHT_LENGTH,
  SKYLIGHT_WIDTH,
  WEST_ALCOVE_MONUMENT_POS,
} from '../../constants/museumLayout'

const _mMat = new THREE.Matrix4()
const _mEuler = new THREE.Euler()
const _mPos = new THREE.Vector3()
const _mQuat = new THREE.Quaternion()
const _mScale = new THREE.Vector3()
const _mNorm = new THREE.Matrix3()
const _mVec = new THREE.Vector3()
const _mCol = new THREE.Color()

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

    _mPos.set(part.tx ?? 0, part.ty ?? 0, part.tz ?? 0)
    _mEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ')
    _mQuat.setFromEuler(_mEuler)
    _mScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
    _mMat.compose(_mPos, _mQuat, _mScale)
    _mNorm.getNormalMatrix(_mMat)

    prepared.push({
      nonIdx,
      pos,
      norm,
      uv,
      count: pos.count,
      matrix: _mMat.clone(),
      normalMatrix: _mNorm.clone(),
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

// ============================================================================
// 1. ARCHITECTURE DOUBLE NIVEAU DE LA GRANDE NEF (26 m × 34 m × 11 m — 1 MESH !)
// ============================================================================

export function createGrandNave2006ArchGeometry() {
  const parts = []
  const stoneLight = '#e5d9c4'
  const stoneWarm = '#d6c6ac'
  const stoneTrim = '#c2ae8e'
  const walnutDark = '#5d432b'
  const ironDark = '#2d3239'
  const vaultIron = '#6d7a77' // Fer peint vert-gris doux style Grand Palais
  const brass = '#c49b56'

  // 1. Colonnades monumentales en pierre calcaire soutenant la mezzanine (x = ±10.2)
  const colZs = [-13.5, -9.0, -4.5, 0, 4.5, 9.0, 13.5]
  for (const side of [-1, 1]) {
    const cx = side * 10.2
    colZs.forEach((cz) => {
      parts.push(
        { geo: new THREE.BoxGeometry(0.92, 0.45, 0.92), tx: cx, ty: 0.225, tz: cz, color: stoneTrim },
        { geo: new THREE.CylinderGeometry(0.32, 0.37, 4.65, 12), tx: cx, ty: 2.75, tz: cz, color: stoneLight },
        { geo: new THREE.BoxGeometry(0.86, 0.28, 0.86), tx: cx, ty: 5.18, tz: cz, color: stoneWarm },
        // Pilastre d'étage supérieur (mezzanine -> voûte)
        { geo: new THREE.CylinderGeometry(0.24, 0.28, 4.4, 10), tx: side * 12.45, ty: 7.75, tz: cz, color: stoneWarm },
      )
    })

    // 2. Mezzanine / galerie supérieure sur toute la longueur Ouest & Est (y = 5.45)
    const mx = side * 11.45
    const innerEdge = side * 9.95
    parts.push(
      { geo: new THREE.BoxGeometry(3.1, 0.36, GALLERY_LENGTH - 0.6), tx: mx, ty: 5.42, tz: 0, color: stoneWarm },
      { geo: new THREE.BoxGeometry(0.34, 0.56, GALLERY_LENGTH - 0.6), tx: innerEdge, ty: 5.34, tz: 0, color: stoneTrim },
      // Balustrade pierre + fer forgé donnant sur la nef
      { geo: new THREE.BoxGeometry(0.18, 0.24, GALLERY_LENGTH - 1.0), tx: innerEdge, ty: 5.72, tz: 0, color: stoneLight },
      { geo: new THREE.BoxGeometry(0.14, 0.1, GALLERY_LENGTH - 1.0), tx: innerEdge, ty: 6.56, tz: 0, color: ironDark },
      { geo: new THREE.BoxGeometry(0.08, 0.06, GALLERY_LENGTH - 1.0), tx: innerEdge, ty: 6.18, tz: 0, color: ironDark },
      // Plinthe bois noyer au sol
      { geo: new THREE.BoxGeometry(0.1, 0.28, GALLERY_LENGTH), tx: side * (HALF_WIDTH - 0.05), ty: 0.14, tz: 0, color: walnutDark },
    )
    // Balustres verticaux en fer forgé + piédestaux de balustrade
    for (let bz = -15; bz <= 15; bz += 2.5) {
      parts.push({
        geo: new THREE.CylinderGeometry(0.032, 0.032, 0.78, 6),
        tx: innerEdge,
        ty: 6.18,
        tz: bz,
        color: ironDark,
      })
    }
  }

  // Retours Nord & Sud de la corniche de mezzanine (au-dessus des arches Nord et Sud)
  for (const endSign of [-1, 1]) {
    const ez = endSign * (HALF_LENGTH - 1.05)
    parts.push(
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.6, 0.36, 2.1), tx: 0, ty: 5.88, tz: ez, color: stoneWarm },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 1.2, 0.12, 0.14), tx: 0, ty: 6.9, tz: endSign * (HALF_LENGTH - 2.05), color: ironDark },
    )
  }

  // 3. Grande Verrière Voûtée style Grand Palais (7 arcs métalliques + pannes longitudinales + lustres laiton)
  const archSpan = SKYLIGHT_WIDTH * 0.52 // ~7.5 m
  for (const az of [-10.5, -7.0, -3.5, 0, 3.5, 7.0, 10.5]) {
    parts.push({
      geo: new THREE.TorusGeometry(archSpan, 0.16, 8, 28, Math.PI),
      tx: 0,
      ty: 9.0,
      tz: az,
      sy: 0.34,
      color: vaultIron,
    })
  }
  // Faîtière & pannes de la verrière Grand Palais
  parts.push(
    { geo: new THREE.BoxGeometry(0.24, 0.22, SKYLIGHT_LENGTH + 0.6), tx: 0, ty: 11.48, tz: 0, color: vaultIron },
    { geo: new THREE.BoxGeometry(0.18, 0.18, SKYLIGHT_LENGTH + 0.6), tx: -4.2, ty: 10.95, tz: 0, color: vaultIron },
    { geo: new THREE.BoxGeometry(0.18, 0.18, SKYLIGHT_LENGTH + 0.6), tx: 4.2, ty: 10.95, tz: 0, color: vaultIron },
  )

  // 4 lustres classiques en laiton & globes halogènes chauds suspendus sous la voûte
  for (const cz of [-9.0, -3.2, 3.2, 9.0]) {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), tx: 0, ty: 10.0, tz: cz, color: brass },
      { geo: new THREE.TorusGeometry(0.95, 0.045, 8, 20), tx: 0, ty: 8.68, tz: cz, rx: Math.PI * 0.5, color: brass },
      { geo: new THREE.SphereGeometry(0.16, 8, 6), tx: -0.95, ty: 8.76, tz: cz, color: '#ffe5a8' },
      { geo: new THREE.SphereGeometry(0.16, 8, 6), tx: 0.95, ty: 8.76, tz: cz, color: '#ffe5a8' },
      { geo: new THREE.SphereGeometry(0.16, 8, 6), tx: 0, ty: 8.76, tz: cz - 0.95, color: '#ffe5a8' },
      { geo: new THREE.SphereGeometry(0.16, 8, 6), tx: 0, ty: 8.76, tz: cz + 0.95, color: '#ffe5a8' },
    )
  }

  return mergeColored(parts)
}

export function createGrandNave2046ArchGeometry() {
  const parts = []
  const whiteTi = '#eef4fa'
  const slateTi = '#d4e0ec'
  const glassBlue = '#9cd8f0'
  const gold = '#d8b46a'
  const cyanLine = '#68e8ff'

  // 1. Grandes nervures architecturales blanches/titane style Louvre Abu Dhabi / Méga-Atrium (y = 0..11 m)
  const ribZs = [-13.2, -8.8, -4.4, 0, 4.4, 8.8, 13.2]
  ribZs.forEach((rz) => {
    for (const side of [-1, 1]) {
      parts.push(
        { geo: new THREE.BoxGeometry(0.55, GALLERY_HEIGHT - 0.4, 0.62), tx: side * (HALF_WIDTH - 0.35), ty: GALLERY_HEIGHT * 0.5, tz: rz, color: whiteTi },
        { geo: new THREE.BoxGeometry(0.1, GALLERY_HEIGHT - 1.2, 0.14), tx: side * (HALF_WIDTH - 0.68), ty: GALLERY_HEIGHT * 0.5, tz: rz, color: gold },
      )
    }
    // Arc structural élancé traversant la nef à 10,8 m
    parts.push({
      geo: new THREE.TorusGeometry(HALF_WIDTH - 0.4, 0.2, 8, 32, Math.PI),
      tx: 0,
      ty: 8.6,
      tz: rz,
      sy: 0.24,
      color: whiteTi,
    })
  })

  // 2. Deux Passerelles Suspendues en Verre & Titane traversant la grande nef à y = 6.5 m (z = ±7.0)
  for (const bz of [-7.0, 7.0]) {
    parts.push(
      // Tablier vitré translucide bleuté + poutres latérales titane
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.6, 0.16, 2.2), tx: 0, ty: 6.5, tz: bz, color: glassBlue },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.6, 0.34, 0.24), tx: 0, ty: 6.46, tz: bz - 1.12, color: whiteTi },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.6, 0.34, 0.24), tx: 0, ty: 6.46, tz: bz + 1.12, color: whiteTi },
      // Garde-corps verre & mains courantes laiton doré
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.8, 0.92, 0.08), tx: 0, ty: 7.08, tz: bz - 1.1, color: '#bce6f8' },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.8, 0.92, 0.08), tx: 0, ty: 7.08, tz: bz + 1.1, color: '#bce6f8' },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.8, 0.07, 0.14), tx: 0, ty: 7.56, tz: bz - 1.1, color: gold },
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 0.8, 0.07, 0.14), tx: 0, ty: 7.56, tz: bz + 1.1, color: gold },
      // Fin filet lumineux cyan sous la passerelle
      { geo: new THREE.BoxGeometry(GALLERY_WIDTH - 1.4, 0.06, 0.08), tx: 0, ty: 6.28, tz: bz, color: cyanLine },
    )
    // Suspentes tendues vers la verrière géodésique
    for (const sx of [-8.2, -3.6, 3.6, 8.2]) {
      parts.push(
        { geo: new THREE.CylinderGeometry(0.025, 0.025, 4.1, 6), tx: sx, ty: 8.65, tz: bz - 1.1, color: slateTi },
        { geo: new THREE.CylinderGeometry(0.025, 0.025, 4.1, 6), tx: sx, ty: 8.65, tz: bz + 1.1, color: slateTi },
      )
    }
  }

  // Galeries suspendues latérales fines reliant les passerelles (x = ±11.6, y = 6.5)
  for (const side of [-1, 1]) {
    parts.push(
      { geo: new THREE.BoxGeometry(2.6, 0.24, GALLERY_LENGTH - 1.0), tx: side * 11.6, ty: 6.5, tz: 0, color: slateTi },
      { geo: new THREE.BoxGeometry(0.08, 0.92, GALLERY_LENGTH - 1.2), tx: side * 10.32, ty: 7.08, tz: 0, color: '#bce6f8' },
      { geo: new THREE.BoxGeometry(0.14, 0.07, GALLERY_LENGTH - 1.2), tx: side * 10.32, ty: 7.56, tz: 0, color: gold },
    )
  }

  // 3. Coupole / Verrière Géodésique Lumineuse monumentale au sommet (y = 10.8..11.6)
  parts.push(
    { geo: new THREE.TorusGeometry(6.8, 0.14, 8, 36), tx: 0, ty: 10.95, tz: 0, rx: Math.PI * 0.5, color: gold },
    { geo: new THREE.TorusGeometry(4.4, 0.11, 8, 32), tx: 0, ty: 11.2, tz: 0, rx: Math.PI * 0.5, color: whiteTi },
    { geo: new THREE.TorusGeometry(2.1, 0.09, 8, 24), tx: 0, ty: 11.38, tz: 0, rx: Math.PI * 0.5, color: cyanLine },
  )
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2
    parts.push({
      geo: new THREE.BoxGeometry(0.12, 0.12, 13.4),
      tx: 0,
      ty: 11.08,
      tz: 0,
      ry: a,
      color: slateTi,
    })
  }

  return mergeColored(parts)
}

// ============================================================================
// 2. MONUMENTS HISTORIQUES 2006 (ZÉRO SCI-FI — 1 MESH STATIQUE + 1 MESH ATLAS !)
// ============================================================================

export function createMonuments2006StaticGeometry() {
  const parts = []
  const [cx, , cz] = CENTER_MONUMENT_POS
  const [wx, , wz] = WEST_ALCOVE_MONUMENT_POS
  const [ex, , ez] = EAST_ALCOVE_MONUMENT_POS

  // --------------------------------------------------------------------------
  // A. MAQUETTE MONUMENTALE DU BEFFROI DE LILLE (h = 4,65 m) AU CŒUR DE LA NEF
  // --------------------------------------------------------------------------
  parts.push(
    // Grand socle octogonal en pierre calcaire + moulure bronze
    { geo: new THREE.CylinderGeometry(2.35, 2.55, 0.34, 8), tx: cx, ty: 0.17, tz: cz, color: '#cfc2ab' },
    { geo: new THREE.CylinderGeometry(1.95, 2.1, 0.42, 8), tx: cx, ty: 0.54, tz: cz, color: '#dfd3be' },
    { geo: new THREE.CylinderGeometry(1.75, 1.75, 0.08, 8), tx: cx, ty: 0.78, tz: cz, color: '#9c7846' },
    // Base pierre de taille du Beffroi (0.82 -> 1.55)
    { geo: new THREE.BoxGeometry(1.38, 0.78, 1.38), tx: cx, ty: 1.18, tz: cz, color: '#d8cbb4' },
    // Fût principal brique rouge du Nord + contreforts d'angle pierre blonde (1.55 -> 3.05)
    { geo: new THREE.BoxGeometry(1.16, 1.55, 1.16), tx: cx, ty: 2.32, tz: cz, color: '#b56d50' },
    { geo: new THREE.BoxGeometry(0.18, 1.62, 0.18), tx: cx - 0.56, ty: 2.32, tz: cz - 0.56, color: '#e2d6c0' },
    { geo: new THREE.BoxGeometry(0.18, 1.62, 0.18), tx: cx + 0.56, ty: 2.32, tz: cz - 0.56, color: '#e2d6c0' },
    { geo: new THREE.BoxGeometry(0.18, 1.62, 0.18), tx: cx - 0.56, ty: 2.32, tz: cz + 0.56, color: '#e2d6c0' },
    { geo: new THREE.BoxGeometry(0.18, 1.62, 0.18), tx: cx + 0.56, ty: 2.32, tz: cz + 0.56, color: '#e2d6c0' },
    // Galerie intermédiaire pierre sculptée (y = 3.12)
    { geo: new THREE.BoxGeometry(1.36, 0.22, 1.36), tx: cx, ty: 3.14, tz: cz, color: '#e3d7c2' },
    // Étage horloge & chambre des cloches (3.25 -> 3.92)
    { geo: new THREE.BoxGeometry(0.94, 0.68, 0.94), tx: cx, ty: 3.58, tz: cz, color: '#c47d5e' },
    { geo: new THREE.BoxGeometry(1.06, 0.14, 1.06), tx: cx, ty: 3.95, tz: cz, color: '#e3d7c2' },
    // Campanile ardoise octogonal + flèche dorée culminant à 4,7 m !
    { geo: new THREE.ConeGeometry(0.62, 0.85, 8), tx: cx, ty: 4.42, tz: cz, color: '#39404b' },
    { geo: new THREE.CylinderGeometry(0.02, 0.045, 0.36, 6), tx: cx, ty: 4.98, tz: cz, color: '#c8a054' },
    // Lutrin de plaque commémorative face Sud (face au visiteur entrant)
    { geo: new THREE.BoxGeometry(0.22, 0.72, 0.18), tx: cx, ty: 0.36, tz: cz + 2.25, color: '#4d3826' },
    { geo: new THREE.BoxGeometry(1.36, 0.52, 0.05), tx: cx, ty: 0.84, tz: cz + 2.28, rx: -0.45, color: '#6b4d2e' },
  )
  // 8 potelets laiton de mise à distance autour du socle central
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    parts.push({
      geo: new THREE.CylinderGeometry(0.035, 0.055, 0.76, 8),
      tx: cx + Math.cos(a) * 2.55,
      ty: 0.38,
      tz: cz + Math.sin(a) * 2.55,
      color: '#b8904c',
    })
  }

  // --------------------------------------------------------------------------
  // B. MODÈLE ARCHITECTURAL TOUR EIFFEL & GÉNIE INDUSTRIEL (h = 4,2 m, Alcôve Ouest)
  // --------------------------------------------------------------------------
  const iron = '#2c3138'
  const ironLight = '#454c56'
  parts.push(
    { geo: new THREE.BoxGeometry(2.6, 0.52, 2.6), tx: wx, ty: 0.26, tz: wz, color: '#d4c7b0' },
    { geo: new THREE.BoxGeometry(2.74, 0.08, 2.74), tx: wx, ty: 0.54, tz: wz, color: '#9c7846' },
  )
  // 4 piliers inclinés en fer forgé (base -> 1er étage) + arches décoratives
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(
        {
          geo: new THREE.BoxGeometry(0.24, 1.32, 0.24),
          tx: wx + sx * 0.74,
          ty: 1.14,
          tz: wz + sz * 0.74,
          rz: sx * 0.28,
          rx: -sz * 0.28,
          color: iron,
        },
        // 2e tronçon incliné (1er -> 2e étage)
        {
          geo: new THREE.BoxGeometry(0.17, 1.15, 0.17),
          tx: wx + sx * 0.38,
          ty: 2.25,
          tz: wz + sz * 0.38,
          rz: sx * 0.2,
          rx: -sz * 0.2,
          color: iron,
        },
        // 3e tronçon élancé vers le sommet
        {
          geo: new THREE.BoxGeometry(0.1, 1.32, 0.1),
          tx: wx + sx * 0.14,
          ty: 3.36,
          tz: wz + sz * 0.14,
          rz: sx * 0.09,
          rx: -sz * 0.09,
          color: ironLight,
        },
      )
    }
  }
  // Plateformes 1er étage, 2e étage, lanterneau & antenne culminant à 4,4 m + arches basses
  parts.push(
    { geo: new THREE.TorusGeometry(0.62, 0.055, 8, 18, Math.PI), tx: wx, ty: 0.85, tz: wz + 0.78, color: ironLight },
    { geo: new THREE.TorusGeometry(0.62, 0.055, 8, 18, Math.PI), tx: wx, ty: 0.85, tz: wz - 0.78, color: ironLight },
    { geo: new THREE.TorusGeometry(0.62, 0.055, 8, 18, Math.PI), tx: wx + 0.78, ty: 0.85, tz: wz, ry: Math.PI * 0.5, color: ironLight },
    { geo: new THREE.TorusGeometry(0.62, 0.055, 8, 18, Math.PI), tx: wx - 0.78, ty: 0.85, tz: wz, ry: Math.PI * 0.5, color: ironLight },
    { geo: new THREE.BoxGeometry(1.32, 0.18, 1.32), tx: wx, ty: 1.72, tz: wz, color: ironLight },
    { geo: new THREE.BoxGeometry(0.76, 0.15, 0.76), tx: wx, ty: 2.78, tz: wz, color: ironLight },
    { geo: new THREE.BoxGeometry(0.32, 0.22, 0.32), tx: wx, ty: 4.02, tz: wz, color: iron },
    { geo: new THREE.CylinderGeometry(0.015, 0.04, 0.42, 6), tx: wx, ty: 4.32, tz: wz, color: '#b89452' },
    // Lutrin plaque explicative face +X (vers le centre de la nef)
    { geo: new THREE.BoxGeometry(0.05, 0.48, 1.24), tx: wx + 1.48, ty: 0.82, tz: wz, rz: 0.42, color: '#6b4d2e' },
  )

  // --------------------------------------------------------------------------
  // C. MONUMENT DES PIONNIERS — BAIE ENIAC / TURING & PRESSE DE GUTENBERG (Alcôve Est)
  // --------------------------------------------------------------------------
  parts.push(
    // Podium bois noble noyer & laiton
    { geo: new THREE.BoxGeometry(2.2, 0.56, 3.4), tx: ex, ty: 0.28, tz: ez, color: '#4d3724' },
    { geo: new THREE.BoxGeometry(2.3, 0.08, 3.5), tx: ex, ty: 0.58, tz: ez, color: '#a8824c' },
    // 1. Baie ENIAC / Machine de Turing (côté Nord du podium, ez - 0.85)
    { geo: new THREE.BoxGeometry(0.92, 2.05, 1.32), tx: ex + 0.12, ty: 1.64, tz: ez - 0.82, color: '#2b323b' },
    { geo: new THREE.BoxGeometry(0.06, 1.82, 1.18), tx: ex - 0.36, ty: 1.66, tz: ez - 0.82, color: '#1b2027' },
    // Lampes à vide ambre & tambours rotatifs de Turing sur la face Ouest
    { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), tx: ex - 0.4, ty: 2.15, tz: ez - 1.12, rz: Math.PI * 0.5, color: '#c49b56' },
    { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), tx: ex - 0.4, ty: 2.15, tz: ez - 0.82, rz: Math.PI * 0.5, color: '#c49b56' },
    { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), tx: ex - 0.4, ty: 2.15, tz: ez - 0.52, rz: Math.PI * 0.5, color: '#c49b56' },
    { geo: new THREE.BoxGeometry(0.05, 0.12, 0.92), tx: ex - 0.39, ty: 1.62, tz: ez - 0.82, color: '#f2b862' },
    { geo: new THREE.BoxGeometry(0.05, 0.12, 0.92), tx: ex - 0.39, ty: 1.28, tz: ez - 0.82, color: '#d99848' },
    // 2. Presse de Gutenberg en chêne massif (côté Sud du podium, ez + 0.88)
    { geo: new THREE.BoxGeometry(0.22, 1.88, 0.22), tx: ex, ty: 1.54, tz: ez + 0.44, color: '#6b4a2d' },
    { geo: new THREE.BoxGeometry(0.22, 1.88, 0.22), tx: ex, ty: 1.54, tz: ez + 1.32, color: '#6b4a2d' },
    { geo: new THREE.BoxGeometry(0.32, 0.24, 1.18), tx: ex, ty: 2.42, tz: ez + 0.88, color: '#5c3f26' },
    { geo: new THREE.CylinderGeometry(0.08, 0.08, 0.95, 10), tx: ex, ty: 1.92, tz: ez + 0.88, color: '#8a643c' },
    { geo: new THREE.BoxGeometry(0.88, 0.09, 0.68), tx: ex - 0.15, ty: 1.35, tz: ez + 0.88, color: '#393e46' },
    { geo: new THREE.BoxGeometry(0.95, 0.14, 0.78), tx: ex - 0.22, ty: 1.05, tz: ez + 0.88, color: '#7a5736' },
    { geo: new THREE.BoxGeometry(0.55, 0.06, 0.44), tx: ex - 0.26, ty: 1.16, tz: ez + 0.88, color: '#f2e8d2' },
    { geo: new THREE.CylinderGeometry(0.035, 0.035, 0.92, 8), tx: ex - 0.44, ty: 1.82, tz: ez + 0.88, rz: 1.25, color: '#5c3f26' },
    // Lutrin plaque explicative face -X (vers le centre de la nef)
    { geo: new THREE.BoxGeometry(0.05, 0.48, 1.24), tx: ex - 1.26, ty: 0.82, tz: ez, rz: -0.42, color: '#6b4d2e' },
  )

  // --------------------------------------------------------------------------
  // D. 4 STATUES / BUSTES CLASSIQUES SUR PIÉDESTAUX DE MARBRE ENCADRANT LES ARCHES
  // --------------------------------------------------------------------------
  ARCH_FLANK_MONUMENT_POSITIONS.forEach(([bx, , bz]) => {
    parts.push(
      { geo: new THREE.BoxGeometry(0.92, 0.24, 0.92), tx: bx, ty: 0.12, tz: bz, color: '#cfc4b2' },
      { geo: new THREE.CylinderGeometry(0.32, 0.36, 1.28, 12), tx: bx, ty: 0.88, tz: bz, color: '#e6ded0' },
      { geo: new THREE.BoxGeometry(0.82, 0.14, 0.82), tx: bx, ty: 1.58, tz: bz, color: '#d8cebc' },
      // Buste classique en marbre blanc sculpté (épaules drapées + cou + tête)
      { geo: new THREE.CylinderGeometry(0.28, 0.18, 0.44, 12), tx: bx, ty: 1.88, tz: bz, color: '#f3efe6' },
      { geo: new THREE.CylinderGeometry(0.085, 0.1, 0.16, 10), tx: bx, ty: 2.15, tz: bz, color: '#f3efe6' },
      { geo: new THREE.SphereGeometry(0.165, 12, 10), tx: bx, ty: 2.34, tz: bz, sy: 1.15, color: '#f6f2ea' },
    )
  })

  // --------------------------------------------------------------------------
  // E. 6 GRANDS CADRES DORÉS MOULURÉS SUR LES HAUTS MURS (les toiles sont dans createMonuments2006CanvasGeometry)
  // --------------------------------------------------------------------------
  const goldFrame = '#b88e42'
  // 2 cadres majeurs flanquant l'Arche Nord
  for (const fx of [-7.6, 7.6]) {
    parts.push({ geo: new THREE.BoxGeometry(3.4, 2.25, 0.12), tx: fx, ty: 3.1, tz: -HALF_LENGTH + 0.08, color: goldFrame })
  }
  // 4 grands tableaux historiques en hauteur sur les murs Ouest & Est (centrés entre les pilastres ±4.5 / ±9.0)
  for (const fz of [-6.75, 6.75]) {
    parts.push(
      { geo: new THREE.BoxGeometry(0.12, 2.55, 3.62), tx: -HALF_WIDTH + 0.08, ty: 8.15, tz: fz, color: goldFrame },
      { geo: new THREE.BoxGeometry(0.12, 2.55, 3.62), tx: HALF_WIDTH - 0.08, ty: 8.15, tz: fz, color: goldFrame },
    )
  }

  return mergeColored(parts)
}

function pushTexturedQuad(positions, uvs, indices, cx, cy, cz, w, h, rx, ry, rz, u0, v0, u1, v1) {
  const baseIdx = positions.length / 3
  _mPos.set(cx, cy, cz)
  _mEuler.set(rx, ry, rz, 'YXZ')
  _mQuat.setFromEuler(_mEuler)
  _mScale.set(1, 1, 1)
  _mMat.compose(_mPos, _mQuat, _mScale)

  const hw = w * 0.5
  const hh = h * 0.5
  const corners = [
    [-hw, hh, 0],
    [-hw, -hh, 0],
    [hw, -hh, 0],
    [hw, hh, 0],
  ]
  for (let i = 0; i < 4; i += 1) {
    _mVec.set(corners[i][0], corners[i][1], corners[i][2]).applyMatrix4(_mMat)
    positions.push(_mVec.x, _mVec.y, _mVec.z)
  }
  uvs.push(u0, v1, u0, v0, u1, v0, u1, v1)
  indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3)
}

// 1 seul mesh pour tous les tableaux historiques 2006 + cadrans d'horloge du Beffroi + plaques gravées !
export function createMonuments2006CanvasGeometry() {
  const pos = []
  const uvs = []
  const idx = []
  const [cx, , cz] = CENTER_MONUMENT_POS
  const [wx, , wz] = WEST_ALCOVE_MONUMENT_POS
  const [ex, , ez] = EAST_ALCOVE_MONUMENT_POS

  // Atlas 1024×1024 divisé en grille 4×4 (cellules 0.25×0.25) :
  // Row 3 (v: 0.75..1.0): 2 tableaux Nord (u: 0..0.5 & 0.5..1.0)
  // Row 2 (v: 0.50..0.75): 2 tableaux Ouest hauts (u: 0..0.5 & 0.5..1.0)
  // Row 1 (v: 0.25..0.50): 2 tableaux Est hauts (u: 0..0.5 & 0.5..1.0)
  // Row 0 (v: 0.00..0.25): [0..0.25] Cadran Beffroi | [0.25..0.5] Plaque Beffroi | [0.5..0.75] Plaque Eiffel | [0.75..1.0] Plaque ENIAC/Gutenberg

  // 2 grands tableaux mur Nord
  pushTexturedQuad(pos, uvs, idx, -7.6, 3.1, -HALF_LENGTH + 0.16, 3.08, 1.94, 0, 0, 0, 0.0, 0.75, 0.5, 1.0)
  pushTexturedQuad(pos, uvs, idx, 7.6, 3.1, -HALF_LENGTH + 0.16, 3.08, 1.94, 0, 0, 0, 0.5, 0.75, 1.0, 1.0)

  // 2 grands tableaux hauts mur Ouest (face +X, centrés dans les travées ±6.75)
  pushTexturedQuad(pos, uvs, idx, -HALF_WIDTH + 0.16, 8.15, -6.75, 3.3, 2.24, 0, Math.PI * 0.5, 0, 0.0, 0.5, 0.5, 0.75)
  pushTexturedQuad(pos, uvs, idx, -HALF_WIDTH + 0.16, 8.15, 6.75, 3.3, 2.24, 0, Math.PI * 0.5, 0, 0.5, 0.5, 1.0, 0.75)

  // 2 grands tableaux hauts mur Est (face -X, centrés dans les travées ±6.75)
  pushTexturedQuad(pos, uvs, idx, HALF_WIDTH - 0.16, 8.15, -6.75, 3.3, 2.24, 0, -Math.PI * 0.5, 0, 0.0, 0.25, 0.5, 0.5)
  pushTexturedQuad(pos, uvs, idx, HALF_WIDTH - 0.16, 8.15, 6.75, 3.3, 2.24, 0, -Math.PI * 0.5, 0, 0.5, 0.25, 1.0, 0.5)

  // 4 cadrans d'horloge du Beffroi central (y = 3.58)
  pushTexturedQuad(pos, uvs, idx, cx, 3.58, cz + 0.49, 0.56, 0.56, 0, 0, 0, 0.0, 0.0, 0.25, 0.25)
  pushTexturedQuad(pos, uvs, idx, cx, 3.58, cz - 0.49, 0.56, 0.56, 0, Math.PI, 0, 0.0, 0.0, 0.25, 0.25)
  pushTexturedQuad(pos, uvs, idx, cx + 0.49, 3.58, cz, 0.56, 0.56, 0, Math.PI * 0.5, 0, 0.0, 0.0, 0.25, 0.25)
  pushTexturedQuad(pos, uvs, idx, cx - 0.49, 3.58, cz, 0.56, 0.56, 0, -Math.PI * 0.5, 0, 0.0, 0.0, 0.25, 0.25)

  // 3 plaques commémoratives lisibles (Beffroi, Eiffel, ENIAC/Gutenberg)
  pushTexturedQuad(pos, uvs, idx, cx, 0.87, cz + 2.31, 1.24, 0.44, -0.45, 0, 0, 0.25, 0.0, 0.5, 0.25)
  pushTexturedQuad(pos, uvs, idx, wx + 1.52, 0.84, wz, 1.14, 0.42, -0.42, Math.PI * 0.5, 0, 0.5, 0.0, 0.75, 0.25)
  pushTexturedQuad(pos, uvs, idx, ex - 1.3, 0.84, ez, 1.14, 0.42, -0.42, -Math.PI * 0.5, 0, 0.75, 0.0, 1.0, 0.25)

  const geo = new THREE.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

export function createMonuments2006AtlasTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const drawPaintingBg = (ox, oy, topCol, botCol, title, sub) => {
    ctx.save()
    ctx.translate(ox, oy)
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, topCol)
    g.addColorStop(1, botCol)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = '#9c7840'
    ctx.lineWidth = 8
    ctx.strokeRect(6, 6, 500, 244)
    ctx.fillStyle = 'rgba(248, 240, 224, 0.92)'
    ctx.fillRect(16, 198, 480, 40)
    ctx.fillStyle = '#2a2016'
    ctx.font = '700 18px Georgia, serif'
    ctx.fillText(title, 28, 224)
    ctx.fillStyle = '#6b533b'
    ctx.font = '600 13px "IBM Plex Mono", monospace'
    ctx.textAlign = 'right'
    ctx.fillText(sub, 484, 224)
    ctx.restore()
  }

  // Row 3 (y: 0..256) — 2 tableaux Nord : Lille Historique & Chronologie Matérielle
  drawPaintingBg(0, 0, '#2a3e60', '#dfbe92', 'GRAND-PLACE DE LILLE & BEFFROI', 'PATRIMOINE 2006')
  ctx.fillStyle = '#3f281f'
  ctx.fillRect(42, 118, 66, 80)
  ctx.fillRect(114, 98, 72, 100)
  ctx.fillRect(210, 42, 42, 156)
  ctx.beginPath()
  ctx.moveTo(210, 42)
  ctx.lineTo(231, 16)
  ctx.lineTo(252, 42)
  ctx.fill()
  ctx.fillRect(268, 108, 76, 90)
  ctx.fillStyle = '#f8d386'
  for (let x = 54; x < 330; x += 24) {
    ctx.fillRect(x, 134, 10, 16)
    ctx.fillRect(x, 160, 10, 16)
  }

  drawPaintingBg(512, 0, '#f0e5ce', '#dfcfa8', 'HISTOIRE DE L’INFORMATIQUE 1945–2006', 'ARCHIVES')
  for (let i = 0; i < 4; i += 1) {
    const cx = 538 + i * 116
    ctx.fillStyle = '#c8b28c'
    ctx.fillRect(cx, 38, 100, 134)
    ctx.fillStyle = ['#354f72', '#704932', '#3c6252', '#524468'][i]
    ctx.fillRect(cx + 12, 50, 76, 68)
    ctx.fillStyle = '#f8f0dc'
    ctx.fillRect(cx + 22, 62, 56, 44)
    ctx.fillStyle = '#261e16'
    ctx.font = '700 16px Georgia, serif'
    ctx.fillText(['1945', '1981', '1995', '2006'][i], cx + 24, 150)
  }

  // Row 2 (y: 256..512) — 2 grands tableaux Ouest : Carte Ancienne du Monde & Codex Léonard de Vinci
  drawPaintingBg(0, 256, '#e6d5b2', '#cbb384', 'PLANISPHÈRE ANCIEN — GRANDES DÉCOUVERTES', 'CARTOGRAPHIE XVIe')
  ctx.strokeStyle = 'rgba(110, 78, 42, 0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(256, 355, 190, 82, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#9c7848'
  ctx.fillRect(115, 315, 72, 46)
  ctx.fillRect(150, 362, 44, 48)
  ctx.fillRect(230, 305, 135, 58)
  ctx.fillRect(265, 364, 52, 42)
  ctx.fillRect(365, 376, 42, 26)

  drawPaintingBg(512, 256, '#efe2c2', '#d7c296', 'CODEX LÉONARD DE VINCI — GÉNIE & MÉCANIQUE', 'RENAISSANCE')
  ctx.strokeStyle = '#6b4928'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(650, 356, 68, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeRect(592, 298, 116, 116)
  // Aile mécanique de Léonard dessinée à la plume sépia
  ctx.beginPath()
  ctx.moveTo(750, 375)
  ctx.quadraticCurveTo(855, 285, 965, 345)
  ctx.lineTo(845, 410)
  ctx.closePath()
  ctx.stroke()

  // Row 1 (y: 512..768) — 2 grands tableaux Est : Exposition Universelle 1889 & Imprimerie Gutenberg
  drawPaintingBg(0, 512, '#3a4b68', '#d6a470', 'EXPOSITION UNIVERSELLE 1889 — TOUR EIFFEL', 'GÉNIE INDUSTRIEL')
  ctx.fillStyle = '#242932'
  ctx.beginPath()
  ctx.moveTo(212, 706)
  ctx.lineTo(248, 540)
  ctx.lineTo(264, 540)
  ctx.lineTo(300, 706)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#f2c87d'
  ctx.fillRect(228, 636, 56, 8)
  ctx.fillRect(240, 594, 32, 7)

  drawPaintingBg(512, 512, '#5a3d28', '#c69e6a', 'ATELIER DE GUTENBERG — NAISSANCE DU LIVRE', 'MAYENCE 1450')
  ctx.fillStyle = '#efe4c8'
  ctx.fillRect(554, 548, 168, 140)
  ctx.fillRect(744, 548, 224, 140)
  ctx.fillStyle = '#3b2b1d'
  for (let l = 0; l < 7; l += 1) {
    ctx.fillRect(574, 570 + l * 15, 128, 4)
    ctx.fillRect(764, 570 + l * 15, 180, 4)
  }

  // Row 0 (y: 768..1024) — Cadran d'horloge Beffroi (0..256) + 3 Plaques Commémoratives (256..1024)
  // 1. Cadran Beffroi (0..256, 768..1024)
  ctx.save()
  ctx.translate(0, 768)
  ctx.fillStyle = '#c49b52'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#f8f0d8'
  ctx.beginPath()
  ctx.arc(128, 128, 110, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#3a2b1c'
  ctx.lineWidth = 6
  ctx.stroke()
  for (let h = 0; h < 12; h += 1) {
    const a = (h / 12) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84)
    ctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102)
    ctx.stroke()
  }
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(128, 128)
  ctx.lineTo(74, 92)
  ctx.moveTo(128, 128)
  ctx.lineTo(192, 86)
  ctx.stroke()
  ctx.restore()

  // 2..4. Plaques commémoratives gravées (laiton & crème lisibles)
  const plaques = [
    { x: 256, t1: 'BEFFROI DE LILLE', t2: 'PATRIMOINE UNESCO · 104 m', t3: 'HÔTEL DE VILLE · 1932' },
    { x: 512, t1: 'TOUR EIFFEL 1889', t2: 'GÉNIE INDUSTRIEL FRANÇAIS', t3: 'STRUCTURE FER PUDDLÉ' },
    { x: 768, t1: 'ENIAC & GUTENBERG', t2: 'PIONNIERS DU SAVOIR', t3: 'IMPRIMERIE 1450 · CALCUL 1945' },
  ]
  plaques.forEach((p) => {
    ctx.save()
    ctx.translate(p.x, 768)
    ctx.fillStyle = '#2c2116'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = '#d4a656'
    ctx.lineWidth = 8
    ctx.strokeRect(10, 10, 236, 236)
    ctx.fillStyle = '#f5dfb2'
    ctx.textAlign = 'center'
    ctx.font = '700 22px Georgia, serif'
    ctx.fillText(p.t1, 128, 92)
    ctx.fillStyle = '#d8b068'
    ctx.font = '600 14px "IBM Plex Mono", monospace'
    ctx.fillText(p.t2, 128, 140)
    ctx.fillStyle = '#cbb999'
    ctx.font = '500 13px "IBM Plex Mono", monospace'
    ctx.fillText(p.t3, 128, 182)
    ctx.restore()
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// ============================================================================
// 3. MONUMENTS DU PATRIMOINE & DU FUTUR 2046 (SOLARPUNK / LOUVRE ABU DHABI)
// ============================================================================

export function createMonuments2046StaticGeometry() {
  const parts = []
  const [cx, , cz] = CENTER_MONUMENT_POS
  const [wx, , wz] = WEST_ALCOVE_MONUMENT_POS
  const [ex, , ez] = EAST_ALCOVE_MONUMENT_POS

  // --------------------------------------------------------------------------
  // A. BASSIN DE MARBRE & PROJECTEUR DU GLOBE TERRESTRE HOLOGRAPHIQUE (x = 0, z = 0)
  // --------------------------------------------------------------------------
  parts.push(
    { geo: new THREE.CylinderGeometry(2.55, 2.75, 0.36, 32), tx: cx, ty: 0.18, tz: cz, color: '#eef4fa' },
    { geo: new THREE.CylinderGeometry(2.26, 2.26, 0.39, 32), tx: cx, ty: 0.18, tz: cz, color: '#45bdd6' },
    { geo: new THREE.TorusGeometry(2.42, 0.05, 8, 36), tx: cx, ty: 0.37, tz: cz, rx: Math.PI * 0.5, color: '#d8b46a' },
    // Émetteur central titane & cyan projetant le Globe 3,2 m (centré à y = 3.15)
    { geo: new THREE.CylinderGeometry(0.68, 0.92, 0.52, 20), tx: cx, ty: 0.52, tz: cz, color: '#dde7f2' },
    { geo: new THREE.TorusGeometry(0.74, 0.045, 8, 24), tx: cx, ty: 0.82, tz: cz, rx: Math.PI * 0.5, color: '#58e8ff' },
    { geo: new THREE.BoxGeometry(1.36, 0.48, 0.05), tx: cx, ty: 0.82, tz: cz + 2.55, rx: -0.42, color: '#101c2d' },
  )

  // --------------------------------------------------------------------------
  // B. ÉCHO HOLOGRAPHIQUE / CRISTALLIN DU BEFFROI DE LILLE 2046 (Alcôve Ouest)
  // --------------------------------------------------------------------------
  parts.push(
    { geo: new THREE.CylinderGeometry(1.55, 1.78, 0.52, 16), tx: wx, ty: 0.26, tz: wz, color: '#e8eff7' },
    { geo: new THREE.TorusGeometry(1.52, 0.045, 8, 28), tx: wx, ty: 0.54, tz: wz, rx: Math.PI * 0.5, color: '#52e4ff' },
    // Silhouette cristalline azur & titane du Beffroi de Lille (écho direct à 2006 !)
    { geo: new THREE.BoxGeometry(1.25, 0.72, 1.25), tx: wx, ty: 0.9, tz: wz, color: '#d4e9f8' },
    { geo: new THREE.BoxGeometry(1.02, 1.55, 1.02), tx: wx, ty: 2.02, tz: wz, color: '#6fd8f5' },
    { geo: new THREE.BoxGeometry(1.18, 0.18, 1.18), tx: wx, ty: 2.86, tz: wz, color: '#e6c274' },
    { geo: new THREE.BoxGeometry(0.84, 0.66, 0.84), tx: wx, ty: 3.28, tz: wz, color: '#8be8ff' },
    { geo: new THREE.ConeGeometry(0.56, 0.86, 8), tx: wx, ty: 4.02, tz: wz, color: '#e8c474' },
    { geo: new THREE.TorusGeometry(1.05, 0.032, 8, 24), tx: wx, ty: 2.4, tz: wz, rx: 0.35, ry: 0.5, color: '#5ce8ff' },
  )

  // --------------------------------------------------------------------------
  // C. STÈLE MONUMENTALE DE L'HISTOIRE HUMAINE (2006 – 2046, Alcôve Est)
  // --------------------------------------------------------------------------
  parts.push(
    { geo: new THREE.BoxGeometry(2.4, 0.48, 2.4), tx: ex, ty: 0.24, tz: ez, color: '#e8eff7' },
    { geo: new THREE.BoxGeometry(2.48, 0.07, 2.48), tx: ex, ty: 0.5, tz: ez, color: '#d8b46a' },
    // Obélisque obsidienne & titane brossé (h = 4,4 m) + ailettes lumineuses cyan
    { geo: new THREE.BoxGeometry(0.55, 3.65, 1.48), tx: ex, ty: 2.34, tz: ez, color: '#142033' },
    { geo: new THREE.BoxGeometry(0.62, 0.14, 1.56), tx: ex, ty: 4.18, tz: ez, color: '#d8b46a' },
    { geo: new THREE.ConeGeometry(0.45, 0.56, 4), tx: ex, ty: 4.52, tz: ez, ry: Math.PI * 0.25, color: '#62e8ff' },
    { geo: new THREE.BoxGeometry(0.08, 3.5, 0.08), tx: ex - 0.3, ty: 2.32, tz: ez - 0.72, color: '#5ce8ff' },
    { geo: new THREE.BoxGeometry(0.08, 3.5, 0.08), tx: ex - 0.3, ty: 2.32, tz: ez + 0.72, color: '#5ce8ff' },
  )

  // --------------------------------------------------------------------------
  // D. 4 SCULPTURES ANNEAU ORBITAL & BALISES SOLAIRES ENCADRANT LES ARCHES
  // --------------------------------------------------------------------------
  ARCH_FLANK_MONUMENT_POSITIONS.forEach(([bx, , bz]) => {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.56, 0.72, 1.25, 14), tx: bx, ty: 0.625, tz: bz, color: '#e6eef7' },
      { geo: new THREE.TorusGeometry(0.52, 0.032, 8, 22), tx: bx, ty: 1.28, tz: bz, rx: Math.PI * 0.5, color: '#d8b46a' },
      { geo: new THREE.TorusGeometry(0.52, 0.042, 8, 24), tx: bx, ty: 2.02, tz: bz, rx: 0.45, ry: 0.5, color: '#5ce8ff' },
      { geo: new THREE.TorusGeometry(0.36, 0.032, 8, 20), tx: bx, ty: 2.02, tz: bz, rx: -0.5, ry: -0.35, color: '#e8c474' },
    )
  })

  // --------------------------------------------------------------------------
  // E. 6 CADRES ARCHITECTURAUX TITANE & OR SUR LES MURS HAUTS & MUR NORD
  // --------------------------------------------------------------------------
  for (const fx of [-7.6, 7.6]) {
    parts.push({ geo: new THREE.BoxGeometry(3.4, 2.25, 0.1), tx: fx, ty: 3.1, tz: -HALF_LENGTH + 0.07, color: '#c8a668' })
  }
  for (const fz of [-6.6, 6.6]) {
    parts.push(
      { geo: new THREE.BoxGeometry(0.1, 2.55, 3.56), tx: -HALF_WIDTH + 0.07, ty: 8.65, tz: fz, color: '#c8a668' },
      { geo: new THREE.BoxGeometry(0.1, 2.55, 3.56), tx: HALF_WIDTH - 0.07, ty: 8.65, tz: fz, color: '#c8a668' },
    )
  }

  return mergeColored(parts)
}

export function createMonuments2046CanvasGeometry() {
  const pos = []
  const uvs = []
  const idx = []
  const [cx, , cz] = CENTER_MONUMENT_POS
  const [ex, , ez] = EAST_ALCOVE_MONUMENT_POS

  // 2 panneaux Nord (row 3) + 4 panneaux hauts Ouest/Est (rows 1 & 2) + Face gravée Stèle 2006-2046 + Plaque Globe (row 0)
  pushTexturedQuad(pos, uvs, idx, -7.6, 3.1, -HALF_LENGTH + 0.14, 3.12, 1.98, 0, 0, 0, 0.0, 0.75, 0.5, 1.0)
  pushTexturedQuad(pos, uvs, idx, 7.6, 3.1, -HALF_LENGTH + 0.14, 3.12, 1.98, 0, 0, 0, 0.5, 0.75, 1.0, 1.0)
  pushTexturedQuad(pos, uvs, idx, -HALF_WIDTH + 0.14, 8.65, -6.6, 3.28, 2.24, 0, Math.PI * 0.5, 0, 0.0, 0.5, 0.5, 0.75)
  pushTexturedQuad(pos, uvs, idx, -HALF_WIDTH + 0.14, 8.65, 6.6, 3.28, 2.24, 0, Math.PI * 0.5, 0, 0.5, 0.5, 1.0, 0.75)
  pushTexturedQuad(pos, uvs, idx, HALF_WIDTH - 0.14, 8.65, -6.6, 3.28, 2.24, 0, -Math.PI * 0.5, 0, 0.0, 0.25, 0.5, 0.5)
  pushTexturedQuad(pos, uvs, idx, HALF_WIDTH - 0.14, 8.65, 6.6, 3.28, 2.24, 0, -Math.PI * 0.5, 0, 0.5, 0.25, 1.0, 0.5)

  // Face lumineuse gravée de la Stèle 2006-2046 (tournée vers -X centre de la nef)
  pushTexturedQuad(pos, uvs, idx, ex - 0.29, 2.36, ez, 1.24, 3.15, 0, -Math.PI * 0.5, 0, 0.0, 0.0, 0.5, 0.25)
  // Plaque du Globe Terrestre Holographique
  pushTexturedQuad(pos, uvs, idx, cx, 0.85, cz + 2.58, 1.24, 0.42, -0.42, 0, 0, 0.5, 0.0, 1.0, 0.25)

  const geo = new THREE.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

export function createMonuments2046AtlasTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const murals = [
    { x: 0, y: 0, t: 'ATRIUM SOLAIRE 2046', s: 'MÉMOIRE PLANÉTAIRE', c: '#5ce8ff' },
    { x: 512, y: 0, t: 'CONTINUITÉ 2006 → 2046', s: 'DU WEB 2.0 AUX COMMUNS', c: '#e8c474' },
    { x: 0, y: 256, t: 'FUSION COMPACTE CIVILE', s: 'ÉNERGIE PROPRE DÉCARBONÉE', c: '#52e0b4' },
    { x: 512, y: 256, t: 'VILLES BIOCLIMATIQUES', s: 'BIO-ARCHITECTURE EUROPÉENNE', c: '#66d8ff' },
    { x: 0, y: 512, t: 'ANNEAU ORBITAL SOLAIRE', s: 'COLLECTE ZÉRO CARBONE', c: '#f2ca78' },
    { x: 512, y: 512, t: 'IA FRUGALE OUVERTE', s: 'SOBRIÉTÉ & SOUVERAINETÉ', c: '#5ef0c2' },
  ]
  murals.forEach((m) => {
    ctx.save()
    ctx.translate(m.x, m.y)
    const g = ctx.createLinearGradient(0, 0, 512, 256)
    g.addColorStop(0, '#0d1b2d')
    g.addColorStop(1, '#19324d')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = m.c
    ctx.lineWidth = 5
    ctx.strokeRect(12, 12, 488, 232)
    ctx.strokeStyle = 'rgba(120, 228, 255, 0.28)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(118, 128, 68, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(118, 128, 42, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#eff8ff'
    ctx.font = '700 24px "Space Grotesk", sans-serif'
    ctx.fillText(m.t, 208, 112)
    ctx.fillStyle = m.c
    ctx.font = '600 15px "IBM Plex Mono", monospace'
    ctx.fillText(m.s, 208, 148)
    ctx.fillStyle = 'rgba(220, 238, 255, 0.55)'
    ctx.fillRect(208, 174, 240, 4)
    ctx.restore()
  })

  // Stèle 2006 – 2046 (0..512, 768..1024)
  ctx.save()
  ctx.translate(0, 768)
  ctx.fillStyle = '#0c1726'
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#62e8ff'
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, 492, 236)
  ctx.fillStyle = '#f2ca78'
  ctx.font = '700 26px "Space Grotesk", sans-serif'
  ctx.fillText('STÈLE DE L’HISTOIRE HUMAINE · 2006–2046', 24, 52)
  const milestones = [
    '2006 · WEB 2.0, LOGICIEL LIBRE & MÉMOIRE NUMERIQUE',
    '2026 · CHARTE MONDIALE DE SOBRIÉTÉ & IA FRUGALE',
    '2035 · FUSION COMPACTE CIVILE & VILLES SOLAIRES',
    '2046 · ARCHIVE OUVERTE & ÉQUILIBRE PLANÉTAIRE',
  ]
  ctx.font = '600 16px "IBM Plex Mono", monospace'
  milestones.forEach((line, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#7aeaff' : '#e6f2fc'
    ctx.fillText(line, 26, 98 + i * 38)
  })
  ctx.restore()

  // Plaque Globe Terrestre Holographique (512..1024, 768..1024)
  ctx.save()
  ctx.translate(512, 768)
  ctx.fillStyle = '#0d1a2b'
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#5ee8ff'
  ctx.lineWidth = 8
  ctx.strokeRect(12, 12, 488, 232)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f2f9ff'
  ctx.font = '700 30px "Space Grotesk", sans-serif'
  ctx.fillText('GLOBE TERRESTRE HOLOGRAPHIQUE', 256, 92)
  ctx.fillStyle = '#62e8ff'
  ctx.font = '600 20px "IBM Plex Mono", monospace'
  ctx.fillText('2006 → 2026 → 2046 · RÉSEAU PLANÉTAIRE', 256, 148)
  ctx.fillStyle = '#e8c474'
  ctx.font = '600 18px "IBM Plex Mono", monospace'
  ctx.fillText('CLIMAT STABILISÉ · COMMUNS NUMÉRIQUES', 256, 196)
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// Texture procédurale du Globe Terrestre Holographique 3,2 m (océans azur + continents émeraude/or + grille orbitale)
export function createEarthGlobeTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const ocean = ctx.createLinearGradient(0, 0, 0, 512)
  ocean.addColorStop(0, '#10416e')
  ocean.addColorStop(0.5, '#0b2c52')
  ocean.addColorStop(1, '#10416e')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, 1024, 512)

  // Méridiens & parallèles holographiques fins
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.24)'
  ctx.lineWidth = 1.5
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 512)
    ctx.stroke()
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1024, y)
    ctx.stroke()
  }

  // Continents lumineux stylisés (Amériques, Europe/Afrique, Asie, Océanie)
  const continents = [
    // Amérique du Nord & Sud
    [[140, 110], [270, 95], [305, 165], [245, 225], [205, 250], [160, 185]],
    [[238, 260], [312, 285], [326, 365], [274, 442], [244, 370]],
    // Europe & Afrique
    [[465, 118], [580, 96], [610, 168], [512, 184], [462, 160]],
    [[476, 200], [588, 208], [625, 295], [568, 412], [518, 355], [465, 268]],
    // Asie
    [[592, 100], [835, 108], [875, 195], [785, 268], [660, 248], [608, 178]],
    // Océanie
    [[792, 326], [892, 328], [902, 396], [812, 402]],
  ]
  ctx.fillStyle = '#3ef0b4'
  ctx.strokeStyle = '#92ffe0'
  ctx.lineWidth = 3
  continents.forEach((poly) => {
    ctx.beginPath()
    poly.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  })

  // Points lumineux dorés des éco-métropoles (dont Lille, Paris, Tokyo, New York...)
  ctx.fillStyle = '#ffe588'
  for (const [cx, cy] of [
    [515, 148], [525, 152], [250, 168], [820, 184], [555, 295], [855, 365], [290, 340], [720, 215],
  ]) {
    ctx.beginPath()
    ctx.arc(cx, cy, 5, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
