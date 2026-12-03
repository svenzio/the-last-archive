# THE LAST ARCHIVE — Règles Globales du Projet (Nuit de l'Info 2026)

## Présentation
**THE LAST ARCHIVE** est un musée futuriste explorable en 3D directement dans le navigateur (Vite + React + Three.js / React Three Fiber).

## Contrainte absolue : Budget 0 €
- **Aucun outil payant**, aucun service nécessitant une carte bancaire et **aucune API payante**.
- Uniquement des dépendances open source (MIT / Apache 2.0) et des assets 3D/textures gratuits (CC0 / Free CC).

## Équipe d'agents spécialisés
Les instructions détaillées de chaque agent se trouvent dans `.antigravity/agents/` :

1. **`agent-dev-r3f.md` — Développement React & Three.js**
   - *Quand déléguer* : scène R3F, déplacements à la première personne, collisions Rapier, état Zustand, HUD, interactions, post-processing et optimisation 60 FPS.
2. **`agent-3d-shaders.md` — Modélisation 3D, Pipeline GLTF & Shaders**
   - *Quand déléguer* : recherche/import d'assets gratuits, compression `.glb` via `gltf-transform`, génération de composants `gltfjsx`, shaders GLSL (hologrammes, Fresnel, scanlines) et scripts Python Blender (`bpy`).
3. **`agent-qa-perf.md` — Tests, Performance & Débogage Navigateur**
   - *Quand déléguer* : profiling `r3f-perf` (draw calls < 100, mémoire GPU), tests E2E Playwright (canvas WebGL, zéro erreur console/réseau, interactions) et captures dans `tests/screenshots/`.
4. **`agent-ui-designer.md` — UI Designer & Direction Artistique Anti-Slop**
   - *Quand déléguer* : design du HUD, écran d'accueil, menus, fiches d'archive, typographie, palette de couleurs, CSS et revue visuelle pour éviter tout rendu générique ("AI slop").

## Architecture des dossiers
- `src/components/scene/` — Scène 3D, lumières, physique, contrôles
- `src/components/exhibits/` — Œuvres et fiches d'archive
- `src/shaders/` — Shaders GLSL personnalisés
- `src/store/` — Stores Zustand
- `public/models/` — Modèles `.glb` optimisés (< 3 Mo)
- `public/hdri/` — Environnements HDRI
- `tests/screenshots/` — Captures automatiques Playwright

## Scripts npm utiles (`package.json`)
- `npm run dev` : lance le serveur de développement Vite.
- `npm run test:e2e` : exécute la suite de tests Playwright.
- `npm run optimize:glb` : optimise un modèle `.glb` avec `gltf-transform` (compression Draco + textures WebP 1024px).
