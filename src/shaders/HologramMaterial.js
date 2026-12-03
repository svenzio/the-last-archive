import * as THREE from 'three'
import { extend } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'

const hologramVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uGlitchStrength;

  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  varying float vGlitchPulse;

  float random2D(vec2 value) {
    return fract(sin(dot(value.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }

  void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);

    // Micro-effet de glitch / scintillement subtil et aléatoire sur les vertices
    float glitchTime = uTime - modelPosition.y * 1.4;
    float glitchWave =
      sin(glitchTime * 2.1) +
      sin(glitchTime * 5.7) +
      sin(glitchTime * 11.3);
    glitchWave /= 3.0;

    float glitchActive = smoothstep(0.55, 1.0, glitchWave);
    float strength = glitchActive * uGlitchStrength;

    float timeStep = floor(uTime * 24.0);
    modelPosition.x += (random2D(modelPosition.xz + timeStep * 0.13) - 0.5) * strength;
    modelPosition.z += (random2D(modelPosition.zx + timeStep * 0.27) - 0.5) * strength;

    vWorldPosition = modelPosition.xyz;
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vGlitchPulse = glitchActive;

    gl_Position = projectionMatrix * viewMatrix * modelPosition;
  }
`

const hologramFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uRimColor;
  uniform float uBloomStrength;
  uniform float uScanlineDensity;
  uniform float uOpacity;

  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  varying float vGlitchPulse;

  float hash11(float p) {
    return fract(sin(p * 127.1) * 43758.5453123);
  }

  void main() {
    vec3 normal = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      normal *= -1.0;
    }

    // Scanlines horizontales animées via uTime
    float primaryScan = mod((vWorldPosition.y - uTime * 0.09) * uScanlineDensity, 1.0);
    primaryScan = pow(primaryScan, 2.8);

    float fineScan = 0.5 + 0.5 * sin(vWorldPosition.y * uScanlineDensity * 5.0 - uTime * 3.5);
    float scanlines = mix(0.28, 1.0, primaryScan * 0.78 + fineScan * 0.22);

    // Effet Fresnel lumineux sur les contours
    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    float fresnel = 1.0 - max(dot(viewDirection, normal), 0.0);
    fresnel = pow(clamp(fresnel, 0.0, 1.0), 2.1);

    // Micro-scintillement temporel subtil
    float flicker = 0.94 + 0.06 * sin(uTime * 19.0) * hash11(floor(uTime * 18.0));

    // Corps saturé lisible sur marbre clair + contours Fresnel HDR pour Bloom sélectif
    vec3 coreColor = uColor * 0.72;
    vec3 baseColor = mix(coreColor, uRimColor, fresnel);
    vec3 finalColor =
      baseColor * (0.82 + fresnel * uBloomStrength + vGlitchPulse * 0.38) * flicker;

    float alpha = (0.36 + scanlines * 0.44 + fresnel * 0.85) * (1.0 + vGlitchPulse * 0.25);
    alpha = clamp(alpha * uOpacity * flicker, 0.0, 0.96);

    gl_FragColor = vec4(finalColor, alpha);
  }
`

export const HologramMaterial = shaderMaterial(
  {
    uTime: 0,
    uColor: new THREE.Color('#00a8ff'),
    uRimColor: new THREE.Color('#5ef2ff'),
    uBloomStrength: 2.35,
    uScanlineDensity: 24.0,
    uGlitchStrength: 0.045,
    uOpacity: 0.85,
  },
  hologramVertexShader,
  hologramFragmentShader,
  (material) => {
    material.transparent = true
    material.blending = THREE.NormalBlending
    material.depthWrite = false
    material.side = THREE.DoubleSide
    material.toneMapped = false
  },
)

const projectionBeamVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = modelPosition.xyz;
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    gl_Position = projectionMatrix * viewMatrix * modelPosition;
  }
`

const projectionBeamFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      normal *= -1.0;
    }

    // Atténuation douce en bas et en haut du faisceau + bords doux façon volume
    float verticalFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float edgeSoftness = pow(abs(dot(viewDir, normal)), 1.35);

    // Légères ondes ascendantes de projection
    float scan = 0.82 + 0.18 * sin(vUv.y * 38.0 - uTime * 2.4);

    float alpha = verticalFade * edgeSoftness * scan * uOpacity;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
  }
`

export const ProjectionBeamMaterial = shaderMaterial(
  {
    uTime: 0,
    uColor: new THREE.Color('#2cd8ff'),
    uOpacity: 0.18,
  },
  projectionBeamVertexShader,
  projectionBeamFragmentShader,
  (material) => {
    material.transparent = true
    material.blending = THREE.NormalBlending
    material.depthWrite = false
    material.side = THREE.DoubleSide
    material.toneMapped = false
  },
)

extend({ HologramMaterial, ProjectionBeamMaterial })
