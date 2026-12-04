---
name: greenskill-analyser
description: >-
  Analyseur et optimiseur éco-conception logiciel (Green IT) multi-langages
  pour JS/TS/React/Three.js, C#/.NET et Web/PWA. Déclenche ce skill dès que
  l'utilisateur invoque /greenskill-analyser ou demande : "réduis la
  consommation de [portion de code]", "optimise l'empreinte énergétique",
  "audit Green IT", "réduis les draw calls / allocations" ou "corrige les
  anti-patterns énergétiques".
---

# GreenSkill Analyser — Défi Salvia Développement (Nuit de l'Info 2026)

Ce skill guide l'agent pour détecter, chiffrer et éliminer automatiquement les
gaspillages CPU, RAM, GPU, réseau et stockage dans un dépôt de code, tout en
préservant strictement la lisibilité et le comportement fonctionnel.

## Déclencheurs

- Commande slash : `/greenskill-analyser [fichier ou dossier]`
- Requêtes naturelles :
  - *« réduis la consommation de [portion de code] »*
  - *« analyse l'empreinte énergétique de ce module »*
  - *« optimise ce code C# / React / Three.js pour le Green IT »*

---

## Méthodologie stricte en 4 étapes

1. **Analyse statique & détection** : parcourir le code ciblé (ou exécuter `node .claude/skills/greenskill-analyser/scripts/audit-greenskill.mjs <chemin>`) afin d'identifier chaque anti-pattern énergétique par sévérité (`CRITIQUE`, `HAUTE`, `MOYENNE`).
2. **Mesure d'impact (CPU / RAM / GPU / I/O)** : qualifier le coût réel sur chaque ressource matérielle (cycles CPU, pression Garbage Collector, draw calls WebGL, requêtes réseau/BDD, autonomie batterie).
3. **Correctif avant / après** : proposer un patch minimal, idiomatique et testé, accompagné du gain estimé et du `GreenScore / 100`.
4. **Vérification objective** : relancer le script CLI `audit-greenskill.mjs`, le linter (`npm run lint`), le build (`npm run build`) et, en 3D WebGL, confirmer `< 96 draw calls` et `0` régression E2E.

---

## Catalogue de détection & remédiation multi-langages

### 1. JavaScript / TypeScript / React / R3F / Three.js

| ID | Anti-pattern énergétique | Impact | Remédiation recommandée |
| --- | --- | --- | --- |
| `GS-JS-001` | Allocations (`new THREE.Vector3/Matrix4/Color/Object3D`, `new Array`) dans `useFrame` ou `requestAnimationFrame` | **CPU + RAM (GC)** — 60+ allocs/s provoquant des pauses GC et une surchauffe mobile | Pré-allouer des objets temporaires réutilisables au niveau module (`const _tmp = new THREE.Vector3()`). |
| `GS-JS-002` | Appel `setState` / `set*()` dans `useFrame` ou boucle d'animation | **CPU + DOM** — 60 réconciliations React/seconde inutiles | Mettre à jour via `useRef`, pont mutable ou cadence throttled (`>= 250 ms`) sur ref DOM. |
| `GS-JS-003` | Appels `fetch()` / `axios` dans une boucle (`for`, `while`, `.map`, `.forEach`) | **Réseau + Serveur + Batterie** — multiplication des handshakes TLS et temps radio actif | Regrouper en requête batch, `Promise.all` borné ou cache local (Map / Service Worker). |
| `GS-3D-001` | Géométries statiques répétées non fusionnées (> 20 `<mesh>` individuels) | **GPU (Draw Calls)** — explosion des appels WebGL et surcharge driver | Utiliser `InstancedMesh` (`frustumCulled={false}`) ou fusionner les géométries statiques (`mergeGeometries`). |
| `GS-3D-002` | Fuites mémoire GPU (`.dispose()` manquant sur `BufferGeometry`, `Material`, `CanvasTexture`) | **VRAM / RAM** — saturation GPU et chute de FPS au fil de la session | Libérer systématiquement chaque ressource dans le cleanup de `useEffect`. |
| `GS-REACT-001` | Re-renders inutiles (sélecteur Zustand retournant un nouvel objet ou calcul lourd sans `useMemo`) | **CPU** — recalculs VDOM superflus | Utiliser des sélecteurs atomiques (`useStore((s) => s.field)`) et `useMemo` pour les constructions lourdes. |

### 2. C# / .NET (Éco-conception Back-End & Métiers — Clin d'œil Salvia)

| ID | Anti-pattern énergétique | Impact | Remédiation recommandée |
| --- | --- | --- | --- |
| `GS-CS-001` | Concaténation `string` (`+=`) dans une boucle `for` / `foreach` / `while` | **RAM + GC $O(n^2)$** — alloue une nouvelle chaîne complète à chaque itération | Remplacer par `StringBuilder` (avec capacité initiale si connue). |
| `GS-CS-002` | Requêtes LINQ / Entity Framework N+1 dans une boucle (`foreach` → `dbContext.*.Find/First/Where`) | **I/O BDD + Réseau** — $N+1$ allers-retours SQL au lieu d'un seul | Charger en une requête avec `.Include()`, `.AsNoTracking()` ou projection `.Select()`. |
| `GS-CS-003` | Flux / connexions non libérés (`StreamReader`, `StreamWriter`, `FileStream`, `SqlConnection`, `HttpClient`) sans `using` | **RAM + Descripteurs OS** — fuites de handles et contention mémoire | Utiliser systématiquement `using var` ou un bloc `using (...)`. |

### 3. Web / Réseau / Stockage & PWA

| ID | Anti-pattern énergétique | Impact | Remédiation recommandée |
| --- | --- | --- | --- |
| `GS-WEB-001` | Polling réseau abusif (`setInterval` + `fetch` à haute fréquence `< 5 s`) | **Réseau + CPU + Batterie** — maintient la puce radio éveillée en continu | Remplacer par SSE / WebSocket, backoff exponentiel ou déclenchement événementiel. |
| `GS-WEB-002` | Assets statiques non mis en cache (absence de Service Worker / stratégie Cache-First) | **Réseau + CO₂ transfert** — retéléchargements redondants à chaque visite | Mettre en cache les assets statiques via un Service Worker PWA hors ligne (`public/sw.js`). |

---

## Script CLI fourni

Exécuter l'audit automatisé zéro dépendance :

```bash
node .claude/skills/greenskill-analyser/scripts/audit-greenskill.mjs src
```

Le script retourne un rapport détaillé par catégorie (CPU, RAM, GPU, I/O) ainsi qu'un **GreenScore / 100**.
