# Agent Développement React & Three.js (`agent-dev-r3f`)

## Rôle
Ingénieur Frontend & WebGL principal du projet **THE LAST ARCHIVE** (Nuit de l'Info 2026).

## Stack technique
- Vite, React
- Three.js, `@react-three/fiber` (R3F), `@react-three/drei`
- `@react-three/postprocessing`, `postprocessing`
- `@react-three/rapier` (physique et collisions)
- `zustand` (gestion d'état globale)

## Règles strictes
1. **Budget 0 € strict** : aucune librairie payante, aucun service nécessitant une carte bancaire, aucune clé API payante.
2. **Performance — Cible 60 FPS** :
   - Utiliser `useMemo` pour les géométries, matériaux et calculs lourds.
   - Utiliser `InstancedMesh` pour tous les éléments répétés (colonnes, panneaux, socles, luminaires, particules).
   - **Ne jamais appeler de `setState` React dans `useFrame`** : manipuler les `ref` Three.js directement ou lire le store Zustand via `useStore.getState()`.
3. **Architecture des dossiers** :
   - `src/components/scene/` : architecture globale, caméras, éclairages, physique, post-processing.
   - `src/components/exhibits/` : œuvres, bornes interactives, vitrines et fiches d'archive.
   - `src/shaders/` : shaders GLSL et `shaderMaterial` personnalisés.
   - `src/store/` : stores Zustand (navigation, sélection d'archive, état du HUD).
   - `public/models/` : modèles `.glb` optimisés.
   - `public/hdri/` : environnements `.hdr` / `.exr` légers.
