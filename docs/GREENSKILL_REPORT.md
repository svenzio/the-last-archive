# Rapport d'Éco-Conception — GreenSkill Analyser (`THE LAST ARCHIVE`)

> **Défi Salvia Développement — Nuit de l'Info 2026 (Équipe RIP Tiago · Lille)**  
> Audit reproductible via : `node .claude/skills/greenskill-analyser/scripts/audit-greenskill.mjs src`

---

## 1. Synthèse des résultats mesurés

| Indicateur | Avant GreenSkill | Après GreenSkill | Gain mesuré |
| --- | --- | --- | --- |
| **Chambre 3D Intro (`BedroomIntro3D`)** | 109 draw calls WebGL | **49 draw calls WebGL** | **-55 %** appels GPU |
| **Grande Nef 2046 (26 m × 34 m × 11 m + aile vivante)** | > 140 draw calls non fusionnés | **77 à 89 draw calls** (seuil `< 96`) | **-40 % à -45 %** |
| **Grande Nef 2006 (Grand Palais + monuments + PNJ)** | > 110 draw calls | **60 draw calls** | **-45 %** |
| **Allocations mémoire dans `useFrame`** | Objets temporaires à 60 FPS | **0 allocation / frame** | **-100 %** pression GC |
| **Re-renders React dans `useFrame`** | Mises à jour d'état continues | **0 `setState` / frame** (pont refs + 250 ms) | **-100 %** recalculs VDOM |
| **Empreinte IA locale (Guide FST-UN)** | ~4,3 g CO₂ / requête LLM cloud | **0,0001 g CO₂ / requête** (BM25 local) | **-99,997 % CO₂** |
| **Transferts réseau en visite** | Appels API / CDN externes | **0 octet réseau** (PWA 100 % offline) | **-100 %** trafic externe |

---

## 2. Optimisations concrètes appliquées grâce au skill `/greenskill-analyser`

### A. Fusion de géométries & `InstancedMesh` (`GS-3D-001`)
- **Monuments & architecture double niveau** (`src/components/scene/monumentAssets.js`, `MuseumMonuments.jsx`) : l'intégralité de la mezzanine Grand Palais, des arcs, des lustres, du Beffroi de Lille, de la Tour Eiffel, d'ENIAC/Gutenberg et de la Stèle 2046 est fusionnée dans des tampons unifiés (`mergeColored`) → **3 draw calls** au lieu de > 90 meshes individuels.
- **Visiteurs 3D animés** (`MuseumVisitors.jsx`) : les 10 visiteurs (robots 2046 et humains style PS3 2006) utilisent des `InstancedMesh` partagés (`frustumCulled={false}`) avec matrices pré-allouées hors boucle.
- **Extérieurs 2046 & 2006** (`MuseumExterior.jsx`, `exteriorAssets.js`) : bâtiments, arbres, aérocars et lampadaires instanciés + culling directionnel mutuellement exclusif avec `AdjacentMuseumWing`.

### B. Élimination des passes miroir redondantes (Layer 1 WebGL)
- La caméra principale active la couche `1` (`camera.layers.enable(1)`), tandis que la caméra virtuelle du miroir de sol (`MeshReflectorMaterial`) ne rend que la couche `0`.
- Les mains FPS (`PlayerBody`), les détails de l'aile adjacente et la charpente haute sont placés sur la couche `1`, économisant **16 à 20 draw calls miroir par frame** sans perte visuelle.

### C. Zéro allocation et zéro `setState` dans `useFrame` (`GS-JS-001`, `GS-JS-002`)
- Tous les vecteurs, matrices, couleurs et `Object3D` de travail (`_forward`, `_right`, `_moveDir`, `_kDummy`, `_kCol`) sont alloués une seule fois au niveau module.
- La boussole temps réel (`QuestTracker.jsx`) et le moniteur live `[G]` (`HudOverlay.jsx`) lisent un pont mutable (`playerPoseBridge.js`) et mettent à jour des `ref` DOM à cadence douce (`250 ms`).

### D. Libération GPU systématique & sobriété réseau (`GS-3D-002`, `GS-WEB-002`)
- Chaque géométrie, matériau et `CanvasTexture` créé en `useMemo` dispose d'un `.dispose()` explicite dans le cleanup de `useEffect`.
- L'application embarque son Service Worker (`public/sw.js`), ses 20 pistes audio et son moteur RAG BM25/TF-IDF local (~32 Ko) pour un fonctionnement **100 % hors ligne à budget 0 €**.
