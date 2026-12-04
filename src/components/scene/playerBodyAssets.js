import * as THREE from 'three'

const _pMat = new THREE.Matrix4()
const _pEuler = new THREE.Euler()
const _pPos = new THREE.Vector3()
const _pQuat = new THREE.Quaternion()
const _pScale = new THREE.Vector3()
const _pNorm = new THREE.Matrix3()
const _pVec = new THREE.Vector3()
const _pCol = new THREE.Color()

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

    _pPos.set(part.tx ?? 0, part.ty ?? 0, part.tz ?? 0)
    _pEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ')
    _pQuat.setFromEuler(_pEuler)
    _pScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
    _pMat.compose(_pPos, _pQuat, _pScale)
    _pNorm.getNormalMatrix(_pMat)

    prepared.push({
      nonIdx,
      pos,
      norm,
      uv,
      count: pos.count,
      matrix: _pMat.clone(),
      normalMatrix: _pNorm.clone(),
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
    _pCol.set(item.color)
    for (let i = 0; i < item.count; i += 1) {
      const i3 = (off + i) * 3
      _pVec.set(item.pos.getX(i), item.pos.getY(i), item.pos.getZ(i)).applyMatrix4(item.matrix)
      positions[i3] = _pVec.x
      positions[i3 + 1] = _pVec.y
      positions[i3 + 2] = _pVec.z

      _pVec
        .set(item.norm.getX(i), item.norm.getY(i), item.norm.getZ(i))
        .applyMatrix3(item.normalMatrix)
        .normalize()
      normals[i3] = _pVec.x
      normals[i3 + 1] = _pVec.y
      normals[i3 + 2] = _pVec.z

      colors[i3] = _pCol.r
      colors[i3 + 1] = _pCol.g
      colors[i3 + 2] = _pCol.b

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
// 1. BRAS & MAINS 100 % HUMAINS RÉALISTES (ÉPOQUE 2006 — ZÉRO SCI-FI)
//    Origine (0,0,0) = poignet ; +Z = vers le coude ; -Z = vers les doigts ; side = -1 (gauche) | +1 (droite)
// ============================================================================
export function createHumanFpsArmGeometry(side) {
  const skinMain = '#dfa782'
  const skinShade = '#ce936d'
  const skinNail = '#ecc6ad'
  const sweaterCol = '#314258' // Pull / veste décontractée marine 2006
  const cuffCol = '#263447'
  const shirtCol = '#e6decb' // Poignet de chemise crème discret
  const innerSign = -side // +1 pour main gauche (pouce vers +X centre), -1 pour main droite (pouce vers -X centre)

  const parts = [
    // Manche de pull/veste décontractée 2006 (z = +0.055 .. +0.34)
    {
      geo: new THREE.CylinderGeometry(0.036, 0.048, 0.27, 14),
      tx: 0,
      ty: -0.002,
      tz: 0.2,
      rx: Math.PI * 0.5,
      color: sweaterCol,
    },
    // Bord-côte tricoté du poignet de manche
    {
      geo: new THREE.CylinderGeometry(0.034, 0.037, 0.035, 14),
      tx: 0,
      ty: -0.001,
      tz: 0.06,
      rx: Math.PI * 0.5,
      color: cuffCol,
    },
    // Liseré de chemise crème sous la manche
    {
      geo: new THREE.CylinderGeometry(0.031, 0.032, 0.018, 14),
      tx: 0,
      ty: 0,
      tz: 0.04,
      rx: Math.PI * 0.5,
      color: shirtCol,
    },
    // Poignet & avant-bras peau naturelle
    {
      geo: new THREE.CylinderGeometry(0.026, 0.029, 0.065, 14),
      tx: 0,
      ty: 0,
      tz: 0.01,
      rx: Math.PI * 0.5,
      sy: 1,
      sx: 1.08,
      sz: 0.84,
      color: skinMain,
    },
    // Paume humaine organique sculptée (légèrement aplatie + arrondie)
    {
      geo: new THREE.SphereGeometry(0.042, 14, 10),
      tx: 0,
      ty: -0.002,
      tz: -0.048,
      sx: 0.94,
      sy: 0.44,
      sz: 1.12,
      color: skinMain,
    },
    // Relief doux des métacarpes / base des doigts fondu dans la carnation de la paume
    {
      geo: new THREE.CylinderGeometry(0.013, 0.014, 0.064, 12),
      tx: 0,
      ty: 0.0,
      tz: -0.08,
      rz: Math.PI * 0.5,
      color: skinMain,
    },
  ]

  // 4 doigts humains sculptés individuellement (index -> auriculaire, 2 phalanges + ongle naturel !)
  const fingers = [
    { offset: 0.027, len1: 0.04, len2: 0.03, r: 0.0085, spread: 0.07 },
    { offset: 0.009, len1: 0.044, len2: 0.033, r: 0.0088, spread: 0.02 },
    { offset: -0.009, len1: 0.041, len2: 0.031, r: 0.0083, spread: -0.03 },
    { offset: -0.026, len1: 0.032, len2: 0.024, r: 0.0074, spread: -0.09 },
  ]
  fingers.forEach((f) => {
    const fx = innerSign * f.offset
    const ry = innerSign * f.spread
    // Phalange proximale (légèrement fléchie naturellement)
    parts.push({
      geo: new THREE.CylinderGeometry(f.r * 0.88, f.r, f.len1, 9),
      tx: fx,
      ty: -0.002,
      tz: -0.088 - f.len1 * 0.46,
      rx: Math.PI * 0.5 + 0.14,
      ry,
      color: skinMain,
    })
    // Phalange distale légèrement courbée + bout du doigt arrondi + ongle discret
    const tipZ = -0.088 - f.len1 * 0.9 - f.len2 * 0.44
    const tipY = -0.008 - f.len2 * 0.2
    parts.push(
      {
        geo: new THREE.CylinderGeometry(f.r * 0.72, f.r * 0.86, f.len2, 9),
        tx: fx + innerSign * f.spread * 0.03,
        ty: tipY,
        tz: tipZ,
        rx: Math.PI * 0.5 + 0.36,
        ry,
        color: skinMain,
      },
      {
        geo: new THREE.SphereGeometry(f.r * 0.72, 8, 6),
        tx: fx + innerSign * f.spread * 0.04,
        ty: tipY - f.len2 * 0.18,
        tz: tipZ - f.len2 * 0.44,
        color: skinShade,
      },
      {
        geo: new THREE.BoxGeometry(f.r * 1.05, 0.0024, f.r * 1.15),
        tx: fx + innerSign * f.spread * 0.04,
        ty: tipY + f.r * 0.52,
        tz: tipZ - f.len2 * 0.25,
        rx: 0.34,
        ry,
        color: skinNail,
      },
    )
  })

  // Pouce humain opposable (2 phalanges + articulation réaliste côté intérieur)
  parts.push(
    {
      geo: new THREE.CylinderGeometry(0.01, 0.012, 0.036, 9),
      tx: innerSign * 0.038,
      ty: -0.006,
      tz: -0.052,
      rx: Math.PI * 0.5 + 0.18,
      ry: -innerSign * 0.52,
      color: skinMain,
    },
    {
      geo: new THREE.CylinderGeometry(0.0082, 0.0098, 0.028, 9),
      tx: innerSign * 0.052,
      ty: -0.011,
      tz: -0.074,
      rx: Math.PI * 0.5 + 0.26,
      ry: -innerSign * 0.34,
      color: skinMain,
    },
    {
      geo: new THREE.SphereGeometry(0.0082, 8, 6),
      tx: innerSign * 0.057,
      ty: -0.015,
      tz: -0.087,
      color: skinNail,
    },
  )

  // Montre-bracelet analogique classique 2006 au poignet gauche UNIQUEMENT (bien visible en vue FPS, zéro sci-fi)
  if (side === -1) {
    parts.push(
      // Bracelet cuir brun foncé
      {
        geo: new THREE.CylinderGeometry(0.0305, 0.0305, 0.017, 14),
        tx: 0,
        ty: 0,
        tz: 0.002,
        rx: Math.PI * 0.5,
        sx: 1.08,
        sz: 0.88,
        color: '#2e241d',
      },
      // Boîtier rond acier brossé
      {
        geo: new THREE.CylinderGeometry(0.018, 0.019, 0.0085, 18),
        tx: 0.002,
        ty: 0.024,
        tz: 0.002,
        color: '#c2c8d1',
      },
      // Cadran analogique ivoire + aiguilles sombres
      {
        geo: new THREE.CylinderGeometry(0.015, 0.015, 0.002, 18),
        tx: 0.002,
        ty: 0.0288,
        tz: 0.002,
        color: '#f5efdf',
      },
      {
        geo: new THREE.BoxGeometry(0.0022, 0.0014, 0.0108),
        tx: 0.002,
        ty: 0.0302,
        tz: -0.002,
        color: '#22262e',
      },
      {
        geo: new THREE.BoxGeometry(0.0088, 0.0014, 0.002),
        tx: 0.0055,
        ty: 0.0302,
        tz: 0.002,
        color: '#22262e',
      },
      // Petit remontoir métallique
      {
        geo: new THREE.CylinderGeometry(0.0022, 0.0022, 0.005, 8),
        tx: 0.002,
        ty: 0.024,
        tz: -0.016,
        rx: Math.PI * 0.5,
        color: '#b8bec8',
      },
    )
  }

  return mergeColored(parts)
}

// ============================================================================
// 2. BRAS & MAINS FUTURISTES / AUGMENTÉS 2046 (EXOSQUELETTE CÉRAMIQUE + CHRONO-SCANNER)
// ============================================================================
export function createBionicFpsArmGeometry(side) {
  const ceramicWhite = '#e6eef7'
  const titaniumMid = '#c7d5e4'
  const carbonDark = '#1a2330'
  const goldPin = '#d4af68'
  const cyanGlow = '#48ecff'
  const innerSign = -side

  const parts = [
    // Avant-bras exosquelette carbone + coques céramique blanche profilées
    {
      geo: new THREE.CylinderGeometry(0.032, 0.044, 0.28, 12),
      tx: 0,
      ty: -0.003,
      tz: 0.19,
      rx: Math.PI * 0.5,
      color: carbonDark,
    },
    {
      geo: new THREE.BoxGeometry(0.056, 0.024, 0.24),
      tx: 0,
      ty: 0.018,
      tz: 0.17,
      color: ceramicWhite,
    },
    {
      geo: new THREE.BoxGeometry(0.066, 0.016, 0.16),
      tx: 0,
      ty: 0.002,
      tz: 0.16,
      color: titaniumMid,
    },
    // Jointure de poignet articulée carbone + bague laiton 2046
    {
      geo: new THREE.CylinderGeometry(0.025, 0.028, 0.042, 12),
      tx: 0,
      ty: 0,
      tz: 0.015,
      rx: Math.PI * 0.5,
      color: carbonDark,
    },
    {
      geo: new THREE.CylinderGeometry(0.031, 0.031, 0.01, 14),
      tx: 0,
      ty: 0,
      tz: 0.036,
      rx: Math.PI * 0.5,
      color: goldPin,
    },
    // Paume bionique carbone + plaque dorsale céramique biseautée
    {
      geo: new THREE.BoxGeometry(0.072, 0.022, 0.082),
      tx: 0,
      ty: -0.002,
      tz: -0.046,
      color: carbonDark,
    },
    {
      geo: new THREE.BoxGeometry(0.064, 0.012, 0.066),
      tx: 0,
      ty: 0.011,
      tz: -0.044,
      color: ceramicWhite,
    },
    // Barre d'articulation des phalanges en titane
    {
      geo: new THREE.CylinderGeometry(0.011, 0.011, 0.072, 10),
      tx: 0,
      ty: 0.002,
      tz: -0.086,
      rz: Math.PI * 0.5,
      color: goldPin,
    },
  ]

  // 4 doigts bioniques articulés (carbone + phalanges céramique + articulations laiton)
  const fingers = [
    { offset: 0.027, len1: 0.04, len2: 0.03, r: 0.0082, spread: 0.06 },
    { offset: 0.009, len1: 0.044, len2: 0.033, r: 0.0085, spread: 0.02 },
    { offset: -0.009, len1: 0.041, len2: 0.031, r: 0.008, spread: -0.02 },
    { offset: -0.026, len1: 0.032, len2: 0.024, r: 0.0072, spread: -0.07 },
  ]
  fingers.forEach((f) => {
    const fx = innerSign * f.offset
    const ry = innerSign * f.spread
    parts.push(
      {
        geo: new THREE.BoxGeometry(f.r * 1.85, f.r * 1.55, f.len1),
        tx: fx,
        ty: -0.001,
        tz: -0.088 - f.len1 * 0.48,
        rx: 0.14,
        ry,
        color: ceramicWhite,
      },
      {
        geo: new THREE.SphereGeometry(f.r * 0.9, 8, 6),
        tx: fx + innerSign * f.spread * 0.02,
        ty: -0.004,
        tz: -0.088 - f.len1 * 0.94,
        color: carbonDark,
      },
      {
        geo: new THREE.BoxGeometry(f.r * 1.55, f.r * 1.35, f.len2),
        tx: fx + innerSign * f.spread * 0.035,
        ty: -0.009 - f.len2 * 0.16,
        tz: -0.088 - f.len1 * 0.94 - f.len2 * 0.45,
        rx: 0.34,
        ry,
        color: titaniumMid,
      },
    )
  })

  // Pouce bionique articulé
  parts.push(
    {
      geo: new THREE.BoxGeometry(0.018, 0.016, 0.036),
      tx: innerSign * 0.038,
      ty: -0.005,
      tz: -0.052,
      rx: 0.16,
      ry: -innerSign * 0.5,
      color: ceramicWhite,
    },
    {
      geo: new THREE.BoxGeometry(0.015, 0.014, 0.028),
      tx: innerSign * 0.053,
      ty: -0.01,
      tz: -0.075,
      rx: 0.24,
      ry: -innerSign * 0.32,
      color: titaniumMid,
    },
  )

  if (side === -1) {
    // Chrono-Scanner holographique intégré à l'avant-bras gauche 2046
    parts.push(
      {
        geo: new THREE.BoxGeometry(0.054, 0.016, 0.078),
        tx: 0.002,
        ty: 0.029,
        tz: 0.048,
        color: '#111a28',
      },
      {
        geo: new THREE.BoxGeometry(0.042, 0.006, 0.058),
        tx: 0.002,
        ty: 0.038,
        tz: 0.048,
        color: cyanGlow,
      },
      {
        geo: new THREE.BoxGeometry(0.058, 0.005, 0.008),
        tx: 0.002,
        ty: 0.032,
        tz: 0.012,
        color: goldPin,
      },
    )
  } else {
    // Liseré optique dorsal cyan subtil sur la main droite 2046
    parts.push({
      geo: new THREE.BoxGeometry(0.012, 0.005, 0.044),
      tx: 0,
      ty: 0.0185,
      tz: -0.044,
      color: cyanGlow,
    })
  }

  return mergeColored(parts)
}
