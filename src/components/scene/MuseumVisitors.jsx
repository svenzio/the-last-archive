import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  PS3_ATLAS_COLS,
  PS3_ATLAS_ROWS,
  createFabricTexture,
  createHumanArmGeometry,
  createHumanHandGeometry,
  createHumanLegGeometry,
  createHumanTorsoGeometry,
  createPs3FaceAtlasTexture,
  createPs3HeadGeometry,
  createRobotArmGeometry,
  createRobotCeramicTexture,
  createRobotChassisGeometry,
  createRobotHeadGeometry,
  createRobotLegGeometry,
  createRobotVisorEmissiveTexture,
  createRobotVisorGeometry,
  getPs3FaceSkinColor,
} from './npcVisualAssets'

// 10 visiteurs 3D vivants adaptés à l'époque :
// - 2046 : 10 robots / androïdes (5 InstancedMesh max -> chassis, têtes, visières LED, bras, jambes)
// - 2006 : 10 humains style PS3 avec têtes semi-polygonales + atlas 6 visages peints (5 InstancedMesh -> torses, têtes+cou, bras, mains, jambes)
// 0 allocation mémoire dans useFrame, 0 setState dans useFrame, frustumCulled={false}, .dispose() complet
const VISITOR_COUNT = 10

const VISITOR_SPECS = [
  // 5 observateurs devant les œuvres et monuments majeurs de la grande nef (26 m × 34 m)
  {
    mode: 'admire',
    x: -4.4,
    z: 10.0,
    yaw: -Math.PI * 0.5 + 0.12, // Regarde vers le stand Ouest 01 (-7.2, 10.6)
    heightScale: 1.02,
    phase: 0.4,
    faceIndex: 0, // Homme barbe courte + coupe rasée
    robotShell: '#edf3fa',
    robotTrim: '#d8e3ef',
    visorLed: [0.34, 0.88, 1.0], // Cyan glacier doux
    coat2006: '#324256', // Veste marine
    legs2006: '#28394f', // Jean foncé
  },
  {
    mode: 'admire',
    x: 4.5,
    z: 3.4,
    yaw: Math.PI * 0.5 - 0.14, // Regarde vers le stand Est 04 / monument
    heightScale: 0.96,
    phase: 1.5,
    faceIndex: 1, // Femme châtain mi-long
    robotShell: '#d9e6f2',
    robotTrim: '#c5d6e6',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#7c5d46', // Veste camel / marron
    legs2006: '#272c36',
  },
  {
    mode: 'admire',
    x: -4.6,
    z: -3.8,
    yaw: -Math.PI * 0.5 - 0.1, // Regarde vers le stand Ouest / alcôve monumentale
    heightScale: 1.0,
    phase: 2.7,
    faceIndex: 2, // Homme barbe de 3 jours
    robotShell: '#e5edf4',
    robotTrim: '#cedbe8',
    visorLed: [1.0, 0.72, 0.34], // Ambre doux (androïde conservateur)
    coat2006: '#4c5b4a', // Parka kaki
    legs2006: '#2c3c52',
  },
  {
    mode: 'admire',
    x: 4.5,
    z: -10.2,
    yaw: Math.PI * 0.5 + 0.1, // Regarde vers le stand Est Nord
    heightScale: 1.04,
    phase: 3.9,
    faceIndex: 3, // Homme rasé peau foncée
    robotShell: '#cbd9e7',
    robotTrim: '#b8cadc',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#69393c', // Pull bordeaux sobre
    legs2006: '#242932',
  },
  {
    mode: 'admire',
    x: -2.4,
    z: 6.4,
    yaw: 0.28, // Orienté 3/4 vers l'entrée et le visiteur (visage / visière bien lisible dès l'arrivée)
    heightScale: 0.97,
    phase: 5.1,
    faceIndex: 4, // Femme carré brun foncé
    robotShell: '#e2eceb',
    robotTrim: '#cde0de',
    visorLed: [1.0, 0.74, 0.36], // Ambre doux
    coat2006: '#9b8a74', // Veste beige 2006
    legs2006: '#2e3e54',
  },
  // 5 promeneurs sur grandes boucles dégagées contournant le monument central (r > 3.2 m)
  {
    mode: 'walk',
    speed: 0.76,
    startOffset: 0.62,
    waypoints: [
      [-3.8, 12.2],
      [-3.8, -12.2],
      [3.8, -12.2],
      [3.8, 12.2],
    ],
    heightScale: 1.01,
    phase: 0.9,
    faceIndex: 5, // Homme tempes grisonnantes + bouc
    robotShell: '#dce7f2',
    robotTrim: '#c5d5e6',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#2b323d', // Blouson noir/charbon
    legs2006: '#31455f',
  },
  {
    mode: 'walk',
    speed: 0.72,
    startOffset: 0.22,
    waypoints: [
      [4.4, -11.5],
      [4.4, 11.5],
      [-4.4, 11.5],
      [-4.4, -11.5],
    ],
    heightScale: 0.97,
    phase: 2.2,
    faceIndex: 1,
    robotShell: '#edf2f7',
    robotTrim: '#d8e3ee',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#5a4a3c', // Pull marron foncé
    legs2006: '#252a33',
  },
  {
    mode: 'walk',
    speed: 0.66,
    startOffset: 0.72,
    waypoints: [
      [3.25, 9.2],
      [3.25, -9.2],
      [-3.25, -9.2],
      [-3.25, 9.2],
    ],
    heightScale: 1.03,
    phase: 3.4,
    faceIndex: 0,
    robotShell: '#c7d9ea',
    robotTrim: '#b3c9df',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#3b4e43', // Blouson kaki foncé
    legs2006: '#2a3748',
  },
  {
    mode: 'walk',
    speed: 0.62,
    startOffset: 0.7,
    waypoints: [
      [-4.2, 12.8],
      [4.2, 12.8],
      [4.2, 4.4],
      [-4.2, 4.4],
    ],
    heightScale: 0.95,
    phase: 4.6,
    faceIndex: 4,
    robotShell: '#dee7f0',
    robotTrim: '#c8d6e4',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#7c7061', // Veste taupe beige
    legs2006: '#2d3c50',
  },
  {
    mode: 'walk',
    speed: 0.68,
    startOffset: 0.4,
    waypoints: [
      [-4.2, -4.4],
      [-4.2, -12.8],
      [4.2, -12.8],
      [4.2, -4.4],
    ],
    heightScale: 0.99,
    phase: 5.7,
    faceIndex: 2,
    robotShell: '#d1dfea',
    robotTrim: '#bcd0df',
    visorLed: [0.34, 0.88, 1.0],
    coat2006: '#363c46', // Veste gris anthracite
    legs2006: '#354860',
  },
]

// Pré-calcul des segments de chaque boucle de marche (zéro allocation dans useFrame)
const WALK_LOOPS = VISITOR_SPECS.map((spec) => {
  if (spec.mode !== 'walk') return null
  const pts = spec.waypoints
  const segLengths = []
  let totalLength = 0
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    segLengths.push(len)
    totalLength += len
  }
  return { pts, segLengths, totalLength }
})

// Objets temporaires réutilisés hors boucle useFrame (0 allocation par frame)
const _dummy = new THREE.Object3D()
const _handDummy = new THREE.Object3D()
const _tmpColor = new THREE.Color()
const _wristLocal = new THREE.Vector3()

_dummy.rotation.order = 'YXZ'
_handDummy.rotation.order = 'YXZ'

function buildRobotAssets() {
  const chassisGeo = createRobotChassisGeometry()
  const headGeo = createRobotHeadGeometry()
  const visorGeo = createRobotVisorGeometry()
  const armGeo = createRobotArmGeometry()
  const legGeo = createRobotLegGeometry()

  // Attribut instancié de couleur LED par robot (cyan glacier / ambre doux)
  const ledColors = new Float32Array(VISITOR_COUNT * 3)
  for (let i = 0; i < VISITOR_COUNT; i += 1) {
    const [r, g, b] = VISITOR_SPECS[i].visorLed
    ledColors[i * 3] = r
    ledColors[i * 3 + 1] = g
    ledColors[i * 3 + 2] = b
  }
  visorGeo.setAttribute('aLedColor', new THREE.InstancedBufferAttribute(ledColors, 3))

  const ceramicTex = createRobotCeramicTexture()
  const visorEmissiveTex = createRobotVisorEmissiveTexture()

  // Coque céramique / titane brossé (vertexColors pour préserver les articulations carbone sombres)
  const chassisMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: ceramicTex,
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.55,
  })

  // Bras & jambes articulés bicolores titane + fibre de carbone mate
  const limbMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.45,
  })

  // Visière optique noire brillante avec fin bandeau LED cyan/ambre doux (emissiveIntensity: 1.1)
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#090e16',
    roughness: 0.08,
    metalness: 0.92,
    emissive: '#ffffff',
    emissiveMap: visorEmissiveTex,
    emissiveIntensity: 1.1,
  })
  visorMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         attribute vec3 aLedColor;
         varying vec3 vLedColor;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vLedColor = aLedColor;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vLedColor;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance *= vLedColor;`,
      )
  }
  visorMat.customProgramCacheKey = () => 'robot-visor-led-v1'

  return {
    chassisGeo,
    headGeo,
    visorGeo,
    armGeo,
    legGeo,
    ceramicTex,
    visorEmissiveTex,
    chassisMat,
    limbMat,
    visorMat,
  }
}

function buildHumanAssets() {
  const torsoGeo = createHumanTorsoGeometry()
  const headGeo = createPs3HeadGeometry()
  const armGeo = createHumanArmGeometry()
  const handGeo = createHumanHandGeometry()
  const legGeo = createHumanLegGeometry()

  // Attribut instancié aUvRect sélectionnant l'un des 6 visages peints de l'atlas 1024×512
  const uvRects = new Float32Array(VISITOR_COUNT * 4)
  const padU = 0.004
  const padV = 0.004
  const cellU = 1 / PS3_ATLAS_COLS
  const cellV = 1 / PS3_ATLAS_ROWS
  for (let i = 0; i < VISITOR_COUNT; i += 1) {
    const faceIdx = VISITOR_SPECS[i].faceIndex
    const col = faceIdx % PS3_ATLAS_COLS
    const row = Math.floor(faceIdx / PS3_ATLAS_COLS)
    // flipY = true : row 0 en haut (v = 0.5..1.0), row 1 en bas (v = 0.0..0.5)
    uvRects[i * 4] = col * cellU + padU
    uvRects[i * 4 + 1] = 1 - (row + 1) * cellV + padV
    uvRects[i * 4 + 2] = cellU - padU * 2
    uvRects[i * 4 + 3] = cellV - padV * 2
  }
  headGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4))

  const faceAtlasTex = createPs3FaceAtlasTexture()
  const fabricTex = createFabricTexture()

  // Peau style PS3 (légère brillance spéculaire réaliste : roughness 0.48, metalness 0.04)
  const headMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: faceAtlasTex,
    roughness: 0.48,
    metalness: 0.04,
  })
  headMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <uv_pars_vertex>',
        `#include <uv_pars_vertex>
         attribute vec4 aUvRect;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
         #ifdef USE_MAP
           vMapUv = aUvRect.xy + vMapUv * aUvRect.zw;
         #endif`,
      )
  }
  headMat.customProgramCacheKey = () => 'ps3-human-head-atlas-v1'

  // Tissus 2006 mats (vestes, pulls, jeans, baskets)
  const clothMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: fabricTex,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.02,
  })

  // Mains humaines (teintées exactement selon la carnation du visage)
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.03,
  })

  return {
    torsoGeo,
    headGeo,
    armGeo,
    handGeo,
    legGeo,
    faceAtlasTex,
    fabricTex,
    headMat,
    clothMat,
    skinMat,
  }
}

export function MuseumVisitors({ eraOverride = null, zOffset = 0, name = 'museum-visitors-3d' } = {}) {
  const groupRef = useRef(null)

  // Refs 2046 Robots (5 InstancedMesh)
  const rChassisRef = useRef(null)
  const rHeadsRef = useRef(null)
  const rVisorsRef = useRef(null)
  const rArmsRef = useRef(null)
  const rLegsRef = useRef(null)

  // Refs 2006 Humains PS3 (5 InstancedMesh)
  const hTorsosRef = useRef(null)
  const hHeadsRef = useRef(null)
  const hArmsRef = useRef(null)
  const hHandsRef = useRef(null)
  const hLegsRef = useRef(null)

  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const collapsePhase = useArchiveStore((state) => state.collapsePhase)
  const effectiveEra = eraOverride ?? eraMode
  const isRetro2006 = effectiveEra === '2006'

  // État mutable de marche par visiteur (hors React, 0 setState)
  const runtimeRef = useRef(
    VISITOR_SPECS.map((spec, idx) => ({
      dist: WALK_LOOPS[idx] ? spec.startOffset * WALK_LOOPS[idx].totalLength : 0,
      yaw: spec.yaw ?? 0,
      walkCycle: spec.phase,
      walkBlend: spec.mode === 'walk' ? 1 : 0,
    })),
  )

  const robotAssets = useMemo(() => buildRobotAssets(), [])
  const humanAssets = useMemo(() => buildHumanAssets(), [])

  // Libération GPU propre au démontage
  useEffect(() => {
    return () => {
      robotAssets.chassisGeo.dispose()
      robotAssets.headGeo.dispose()
      robotAssets.visorGeo.dispose()
      robotAssets.armGeo.dispose()
      robotAssets.legGeo.dispose()
      robotAssets.ceramicTex?.dispose()
      robotAssets.visorEmissiveTex?.dispose()
      robotAssets.chassisMat.dispose()
      robotAssets.limbMat.dispose()
      robotAssets.visorMat.dispose()

      humanAssets.torsoGeo.dispose()
      humanAssets.headGeo.dispose()
      humanAssets.armGeo.dispose()
      humanAssets.handGeo.dispose()
      humanAssets.legGeo.dispose()
      humanAssets.faceAtlasTex?.dispose()
      humanAssets.fabricTex?.dispose()
      humanAssets.headMat.dispose()
      humanAssets.clothMat.dispose()
      humanAssets.skinMat.dispose()
    }
  }, [robotAssets, humanAssets])

  // Applique les teintes par instance dès le montage de la variante d'époque active
  useEffect(() => {
    if (isRetro2006) {
      const torsos = hTorsosRef.current
      const arms = hArmsRef.current
      const hands = hHandsRef.current
      const legs = hLegsRef.current
      if (!torsos || !arms || !hands || !legs) return

      for (let i = 0; i < VISITOR_COUNT; i += 1) {
        const spec = VISITOR_SPECS[i]
        _tmpColor.set(spec.coat2006)
        torsos.setColorAt(i, _tmpColor)
        arms.setColorAt(i * 2, _tmpColor)
        arms.setColorAt(i * 2 + 1, _tmpColor)

        _tmpColor.set(getPs3FaceSkinColor(spec.faceIndex))
        hands.setColorAt(i * 2, _tmpColor)
        hands.setColorAt(i * 2 + 1, _tmpColor)

        _tmpColor.set(spec.legs2006)
        legs.setColorAt(i * 2, _tmpColor)
        legs.setColorAt(i * 2 + 1, _tmpColor)
      }

      if (torsos.instanceColor) torsos.instanceColor.needsUpdate = true
      if (arms.instanceColor) arms.instanceColor.needsUpdate = true
      if (hands.instanceColor) hands.instanceColor.needsUpdate = true
      if (legs.instanceColor) legs.instanceColor.needsUpdate = true
    } else {
      const chassis = rChassisRef.current
      const heads = rHeadsRef.current
      const arms = rArmsRef.current
      const legs = rLegsRef.current
      if (!chassis || !heads || !arms || !legs) return

      for (let i = 0; i < VISITOR_COUNT; i += 1) {
        const spec = VISITOR_SPECS[i]
        _tmpColor.set(spec.robotShell)
        chassis.setColorAt(i, _tmpColor)
        heads.setColorAt(i, _tmpColor)

        _tmpColor.set(spec.robotTrim)
        arms.setColorAt(i * 2, _tmpColor)
        arms.setColorAt(i * 2 + 1, _tmpColor)
        legs.setColorAt(i * 2, _tmpColor)
        legs.setColorAt(i * 2 + 1, _tmpColor)
      }

      if (chassis.instanceColor) chassis.instanceColor.needsUpdate = true
      if (heads.instanceColor) heads.instanceColor.needsUpdate = true
      if (arms.instanceColor) arms.instanceColor.needsUpdate = true
      if (legs.instanceColor) legs.instanceColor.needsUpdate = true
    }
  }, [isRetro2006, bedroomIntroActive, collapsePhase])

  useFrame((state, delta) => {
    const root = groupRef.current
    if (!root) return

    const store = useArchiveStore.getState()
    const visible = !store.bedroomIntroActive && store.collapsePhase === 'idle'
    root.visible = visible
    if (!visible) return
    if (
      eraOverride !== null &&
      root.parent &&
      (!root.parent.visible || (root.parent.parent && !root.parent.parent.visible))
    ) {
      return
    }

    const activeEra = eraOverride ?? store.eraMode
    const retroNow = activeEra === '2006'
    const rChassis = rChassisRef.current
    const rHeads = rHeadsRef.current
    const rVisors = rVisorsRef.current
    const rArms = rArmsRef.current
    const rLegs = rLegsRef.current

    const hTorsos = hTorsosRef.current
    const hHeads = hHeadsRef.current
    const hArms = hArmsRef.current
    const hHands = hHandsRef.current
    const hLegs = hLegsRef.current

    if (retroNow) {
      if (!hTorsos || !hHeads || !hArms || !hHands || !hLegs) return
    } else if (!rChassis || !rHeads || !rVisors || !rArms || !rLegs) {
      return
    }

    const dt = Math.min(delta, 0.05)
    const elapsed = state.clock.elapsedTime
    const camX = state.camera.position.x
    const camZ = state.camera.position.z
    const runtime = runtimeRef.current

    for (let i = 0; i < VISITOR_COUNT; i += 1) {
      const spec = VISITOR_SPECS[i]
      const rt = runtime[i]
      const hs = spec.heightScale

      let x = spec.x ?? 0
      let z = spec.z ?? 0
      let yaw = rt.yaw
      let headYawOffset = 0
      let headPitch = 0
      let headRoll = 0
      let stride = 0
      let bobY = 0

      if (spec.mode === 'walk') {
        const loop = WALK_LOOPS[i]
        let dCur = ((rt.dist % loop.totalLength) + loop.totalLength) % loop.totalLength
        let segIdx = 0
        while (segIdx < loop.segLengths.length - 1 && dCur > loop.segLengths[segIdx]) {
          dCur -= loop.segLengths[segIdx]
          segIdx += 1
        }
        const a = loop.pts[segIdx]
        const b = loop.pts[(segIdx + 1) % loop.pts.length]
        const segLen = loop.segLengths[segIdx] || 1
        const frac = dCur / segLen
        x = a[0] + (b[0] - a[0]) * frac
        z = a[1] + (b[1] - a[1]) * frac

        const distToPlayer = Math.hypot(x - camX, z + zOffset - camZ)
        const targetBlend = distToPlayer < 1.65 ? 0 : 1
        rt.walkBlend = THREE.MathUtils.damp(rt.walkBlend, targetBlend, 6, dt)

        rt.dist = (rt.dist + spec.speed * dt * rt.walkBlend) % loop.totalLength
        rt.walkCycle += dt * (4.1 * spec.speed) * rt.walkBlend

        let dNext = ((rt.dist % loop.totalLength) + loop.totalLength) % loop.totalLength
        let nextIdx = 0
        while (nextIdx < loop.segLengths.length - 1 && dNext > loop.segLengths[nextIdx]) {
          dNext -= loop.segLengths[nextIdx]
          nextIdx += 1
        }
        const pa = loop.pts[nextIdx]
        const pb = loop.pts[(nextIdx + 1) % loop.pts.length]
        const nextLen = loop.segLengths[nextIdx] || 1
        const nextFrac = dNext / nextLen
        x = pa[0] + (pb[0] - pa[0]) * nextFrac
        z = pa[1] + (pb[1] - pa[1]) * nextFrac

        const targetYaw = Math.atan2(pb[0] - pa[0], pb[1] - pa[1])
        let deltaYaw = targetYaw - rt.yaw
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2
        rt.yaw += deltaYaw * Math.min(1, dt * 6)
        yaw = rt.yaw

        stride = Math.sin(rt.walkCycle) * 0.36 * rt.walkBlend
        bobY = Math.abs(Math.sin(rt.walkCycle)) * 0.024 * rt.walkBlend
        headYawOffset = Math.sin(elapsed * 0.55 + spec.phase) * 0.14
        headPitch = Math.sin(elapsed * 0.8 + spec.phase) * 0.03
      } else {
        // Observateur devant une œuvre : léger balayage / inclinaison de tête naturel
        yaw = spec.yaw + Math.sin(elapsed * 0.34 + spec.phase) * 0.055
        headYawOffset = Math.sin(elapsed * 0.72 + spec.phase) * 0.22
        headPitch = Math.sin(elapsed * 0.55 + spec.phase * 1.3) * 0.065 - 0.02
        headRoll = retroNow ? 0 : Math.sin(elapsed * 0.48 + spec.phase) * 0.045
        bobY = Math.sin(elapsed * 1.45 + spec.phase) * 0.007
      }

      const cosY = Math.cos(yaw)
      const sinY = Math.sin(yaw)

      if (!retroNow) {
        // ==================== MONDE 2046 : ROBOTS / ANDROÏDES ====================
        // 1. Châssis / Torse céramique + taille carbone
        _dummy.position.set(x, (1.13 + bobY) * hs, z)
        _dummy.rotation.set(stride * 0.05, yaw, Math.sin(rt.walkCycle) * 0.018 * rt.walkBlend)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rChassis.setMatrixAt(i, _dummy.matrix)

        // 2 & 3. Tête profilée + Visière optique LED (matrice rigoureusement identique)
        _dummy.position.set(x, (1.575 + bobY * 1.05) * hs, z)
        _dummy.rotation.set(headPitch, yaw + headYawOffset, headRoll)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rHeads.setMatrixAt(i, _dummy.matrix)
        rVisors.setMatrixAt(i, _dummy.matrix)

        // 4. Bras articulés carbone/titane (balancement opposé aux jambes, pivot emboîté sous l'épaulière)
        const shOff = 0.208 * hs
        const shY = (1.295 + bobY) * hs
        const idleArm = Math.sin(elapsed * 0.9 + spec.phase) * 0.028 * (1 - rt.walkBlend)

        // Bras gauche (+X local)
        _dummy.position.set(x + cosY * shOff, shY, z - sinY * shOff)
        _dummy.rotation.set(-stride * 0.78 + idleArm, yaw, 0.055)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rArms.setMatrixAt(i * 2, _dummy.matrix)

        // Bras droit (-X local)
        _dummy.position.set(x - cosY * shOff, shY, z + sinY * shOff)
        _dummy.rotation.set(stride * 0.78 - idleArm, yaw, -0.055)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rArms.setMatrixAt(i * 2 + 1, _dummy.matrix)

        // 5. Jambes bicolores articulées (pivot hanche y = 0.84 -> semelle au sol y = 0)
        const hipOff = 0.092 * hs
        const hipY = 0.84 * hs

        // Jambe gauche (+X local)
        _dummy.position.set(x + cosY * hipOff, hipY, z - sinY * hipOff)
        _dummy.rotation.set(stride, yaw, 0)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rLegs.setMatrixAt(i * 2, _dummy.matrix)

        // Jambe droite (-X local)
        _dummy.position.set(x - cosY * hipOff, hipY, z + sinY * hipOff)
        _dummy.rotation.set(-stride, yaw, 0)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        rLegs.setMatrixAt(i * 2 + 1, _dummy.matrix)
      } else {
        // ==================== MONDE 2006 : HUMAINS STYLE PS3 ====================
        // 1. Torse habillé (veste / pull / col)
        _dummy.position.set(x, (1.11 + bobY) * hs, z)
        _dummy.rotation.set(stride * 0.055, yaw, Math.sin(rt.walkCycle) * 0.022 * rt.walkBlend)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hTorsos.setMatrixAt(i, _dummy.matrix)

        // 2. Tête semi-polygonale PS3 avec cou intégré & visage peint orienté +Z
        _dummy.position.set(x, (1.575 + bobY * 1.05) * hs, z)
        _dummy.rotation.set(headPitch, yaw + headYawOffset, 0)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hHeads.setMatrixAt(i, _dummy.matrix)

        // 3 & 4. Bras habillés + Mains peau synchronisées exactement au poignet (épaules naturelles fondues dans la veste)
        const shOff = 0.192 * hs
        const shY = (1.305 + bobY) * hs
        const idleArm = Math.sin(elapsed * 0.85 + spec.phase) * 0.025 * (1 - rt.walkBlend)

        // Bras gauche + main gauche (+X local)
        _dummy.position.set(x + cosY * shOff, shY, z - sinY * shOff)
        _dummy.rotation.set(-stride * 0.8 + idleArm, yaw, 0.05)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hArms.setMatrixAt(i * 2, _dummy.matrix)

        _wristLocal.set(0, -0.515, 0.043).applyMatrix4(_dummy.matrix)
        _handDummy.position.copy(_wristLocal)
        _handDummy.quaternion.copy(_dummy.quaternion)
        _handDummy.scale.set(hs, hs, hs)
        _handDummy.updateMatrix()
        hHands.setMatrixAt(i * 2, _handDummy.matrix)

        // Bras droit + main droite (-X local)
        _dummy.position.set(x - cosY * shOff, shY, z + sinY * shOff)
        _dummy.rotation.set(stride * 0.8 - idleArm, yaw, -0.05)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hArms.setMatrixAt(i * 2 + 1, _dummy.matrix)

        _wristLocal.set(0, -0.515, 0.043).applyMatrix4(_dummy.matrix)
        _handDummy.position.copy(_wristLocal)
        _handDummy.quaternion.copy(_dummy.quaternion)
        _handDummy.scale.set(hs, hs, hs)
        _handDummy.updateMatrix()
        hHands.setMatrixAt(i * 2 + 1, _handDummy.matrix)

        // 5. Jambes (jeans / pantalons + baskets 2006, semelle à y = 0)
        const hipOff = 0.095 * hs
        const hipY = 0.84 * hs

        _dummy.position.set(x + cosY * hipOff, hipY, z - sinY * hipOff)
        _dummy.rotation.set(stride, yaw, 0)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hLegs.setMatrixAt(i * 2, _dummy.matrix)

        _dummy.position.set(x - cosY * hipOff, hipY, z + sinY * hipOff)
        _dummy.rotation.set(-stride, yaw, 0)
        _dummy.scale.set(hs, hs, hs)
        _dummy.updateMatrix()
        hLegs.setMatrixAt(i * 2 + 1, _dummy.matrix)
      }
    }

    if (!retroNow) {
      rChassis.instanceMatrix.needsUpdate = true
      rHeads.instanceMatrix.needsUpdate = true
      rVisors.instanceMatrix.needsUpdate = true
      rArms.instanceMatrix.needsUpdate = true
      rLegs.instanceMatrix.needsUpdate = true
    } else {
      hTorsos.instanceMatrix.needsUpdate = true
      hHeads.instanceMatrix.needsUpdate = true
      hArms.instanceMatrix.needsUpdate = true
      hHands.instanceMatrix.needsUpdate = true
      hLegs.instanceMatrix.needsUpdate = true
    }
  })

  if (bedroomIntroActive && collapsePhase === 'idle') {
    return null
  }

  return (
    <group
      ref={groupRef}
      position={[0, 0, zOffset]}
      name={name}
      userData={{ visitorStyle: isRetro2006 ? 'humans-2006' : 'robots-2046' }}
    >
      {!isRetro2006 ? (
        <>
          <instancedMesh
            ref={rChassisRef}
            args={[robotAssets.chassisGeo, robotAssets.chassisMat, VISITOR_COUNT]}
            frustumCulled={false}
            name="robots-chassis"
          />
          <instancedMesh
            ref={rHeadsRef}
            args={[robotAssets.headGeo, robotAssets.chassisMat, VISITOR_COUNT]}
            frustumCulled={false}
            name="robots-heads"
          />
          <instancedMesh
            ref={rVisorsRef}
            args={[robotAssets.visorGeo, robotAssets.visorMat, VISITOR_COUNT]}
            frustumCulled={false}
            name="robots-visors"
          />
          <instancedMesh
            ref={rArmsRef}
            args={[robotAssets.armGeo, robotAssets.limbMat, VISITOR_COUNT * 2]}
            frustumCulled={false}
            name="robots-arms"
          />
          <instancedMesh
            ref={rLegsRef}
            args={[robotAssets.legGeo, robotAssets.limbMat, VISITOR_COUNT * 2]}
            frustumCulled={false}
            name="robots-legs"
          />
        </>
      ) : (
        <>
          <instancedMesh
            ref={hTorsosRef}
            args={[humanAssets.torsoGeo, humanAssets.clothMat, VISITOR_COUNT]}
            frustumCulled={false}
            name="humans-torsos"
          />
          <instancedMesh
            ref={hHeadsRef}
            args={[humanAssets.headGeo, humanAssets.headMat, VISITOR_COUNT]}
            frustumCulled={false}
            name="humans-heads"
          />
          <instancedMesh
            ref={hArmsRef}
            args={[humanAssets.armGeo, humanAssets.clothMat, VISITOR_COUNT * 2]}
            frustumCulled={false}
            name="humans-arms"
          />
          <instancedMesh
            ref={hHandsRef}
            args={[humanAssets.handGeo, humanAssets.skinMat, VISITOR_COUNT * 2]}
            frustumCulled={false}
            name="humans-hands"
          />
          <instancedMesh
            ref={hLegsRef}
            args={[humanAssets.legGeo, humanAssets.clothMat, VISITOR_COUNT * 2]}
            frustumCulled={false}
            name="humans-legs"
          />
        </>
      )}
    </group>
  )
}
