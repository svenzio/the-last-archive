import { shaderMaterial } from '@react-three/drei'
import { extend } from '@react-three/fiber'

// Shader GLSL analytique Gargantua (1 seul mesh = 1 seul draw call) :
// cœur noir absolu (horizon des événements) + anneau de photons lentillé + disque d'accrétion plasma orange/violet/cyan
const BlackHoleMaterial = shaderMaterial(
  {
    uTime: 0,
    uIntensity: 0,
  },
  /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  /* glsl */ `
    precision highp float;
    uniform float uTime;
    uniform float uIntensity;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    void main() {
      // Coordonnées centrées [-1..1]
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      float angle = atan(p.y, p.x);

      // Rotation rapide du plasma + inclinaison cinématographique du disque d'accrétion (type Gargantua)
      float tilt = 0.24;
      float ct = cos(tilt);
      float st = sin(tilt);
      vec2 rp = vec2(p.x * ct - p.y * st, p.x * st + p.y * ct);

      // Rayon d'horizon des événements noir absolu
      float eventR = 0.245;
      float coreMask = 1.0 - smoothstep(eventR - 0.018, eventR + 0.016, r);

      // Anneau de photons incandescent (Einstein ring net entourant la sphère noire)
      float photonRing = exp(-pow((r - (eventR + 0.022)) * 30.0, 2.0)) * 1.48;

      // Arches gravitationnelles lentillées au-dessus et en-dessous de la sphère (signature Interstellar)
      float polarFactor = smoothstep(0.18, 0.88, abs(rp.y) / (r + 0.001));
      float upperLowerArc =
        exp(-pow((r - (eventR + 0.068)) * 14.5, 2.0)) * polarFactor * (0.72 + 0.28 * noise(vec2(angle * 4.0 + uTime * 1.8, r * 12.0)));

      // Disque d'accrétion incliné (bande plasma elliptique haute vitesse)
      vec2 diskCoord = vec2(rp.x, rp.y * 4.35);
      float dr = length(diskCoord);
      float swirlAngle = atan(diskCoord.y, diskCoord.x) + uTime * 3.4 + 2.2 / (dr + 0.25);
      float turb1 = noise(vec2(swirlAngle * 2.6, dr * 11.0 - uTime * 2.0));
      float turb2 = noise(vec2(swirlAngle * 5.4 - uTime * 1.5, dr * 18.0));
      float filaments = 0.48 + 0.42 * turb1 + 0.34 * turb2;

      float diskBand = smoothstep(eventR * 0.72, eventR + 0.075, dr) * (1.0 - smoothstep(0.64, 0.94, dr));
      // Effet Doppler relativiste (côté gauche en approche plus incandescent)
      float doppler = 0.76 + 0.42 * clamp(-rp.x * 1.35, -0.45, 0.75);
      float diskEnergy = diskBand * filaments * doppler * 1.18;

      // Halo gravitationnel spiralé violet/cyan autour de la singularité
      float spiral = 0.5 + 0.5 * sin(angle * 4.0 + uTime * 4.0 - r * 13.0);
      float outerHalo = exp(-pow((r - 0.38) * 3.8, 2.0)) * (0.38 + 0.62 * spiral) * 0.52;

      // Palette HDR maîtrisée (glow Bloom net sans jamais saturer l'écran en blanc)
      vec3 colWhiteGold = vec3(1.72, 1.48, 1.02);
      vec3 colOrange = vec3(1.58, 0.68, 0.16);
      vec3 colViolet = vec3(0.92, 0.28, 1.52);
      vec3 colCyan = vec3(0.22, 1.24, 1.55);

      vec3 diskColor = mix(colOrange, colViolet, smoothstep(0.36, 0.76, dr));
      diskColor = mix(diskColor, colCyan, smoothstep(0.62, 0.90, dr) * 0.58);

      vec3 ringColor = colWhiteGold * photonRing + mix(colOrange, colWhiteGold, 0.45) * upperLowerArc * 1.15;
      vec3 haloColor = mix(colViolet, colCyan, spiral) * outerHalo;

      // Le devant du disque passe DEVANT l'horizon noir (rp.y dans la bande frontale), avec edge0 < edge1 strict !
      float frontBand = 1.0 - smoothstep(0.015, 0.085, abs(rp.y + 0.032));
      float diskVisible = diskEnergy * (1.0 - coreMask * (1.0 - frontBand));

      // Aura sombre périphérique pour détacher le Trou Noir du marbre clair de la Salle 2
      float darkAura = exp(-pow((r - 0.34) * 2.8, 2.0)) * 0.78;
      vec3 baseDark = vec3(0.014, 0.008, 0.032);
      vec3 finalCol = baseDark * darkAura + diskColor * diskVisible + ringColor + haloColor;

      // Cœur absolument noir à l'intérieur de l'horizon (hors bande frontale lumineuse)
      float frontOcclude = clamp(frontBand * diskBand * 0.92, 0.0, 1.0);
      finalCol = mix(finalCol, vec3(0.004, 0.004, 0.010), coreMask * (1.0 - frontOcclude));
      finalCol = clamp(finalCol, vec3(0.0), vec3(2.05));

      float edgeFade = 1.0 - smoothstep(0.72, 0.98, r);
      float energyAlpha = clamp(darkAura * 0.85 + diskEnergy * 0.95 + photonRing + upperLowerArc + outerHalo, 0.0, 1.0);
      float alpha = clamp(max(coreMask, energyAlpha) * edgeFade * uIntensity, 0.0, 1.0);

      if (alpha < 0.015) discard;
      gl_FragColor = vec4(finalCol, alpha);
    }
  `,
)

extend({ BlackHoleMaterial })
export { BlackHoleMaterial }
