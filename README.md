# THE LAST ARCHIVE — Le Musée des Réussites de l'Humanité (2006–2046)

> **Nuit de l'Info 2026** — Équipe **RIP Tiago**
> *SEDDIK Mohamed-Anis · COUSIN Florimond · GOSSELIN Baptiste · MAILLARD Lucas*

**Démo en ligne (GitHub Pages) :** https://svenzio.github.io/the-last-archive/

---

## Le Concept (Sujet National 2026)

De retour de **2046** alors que vos souvenirs du futur s'effacent, vous pénétrez dans **THE LAST ARCHIVE**, un musée spatial explorable en **3D temps réel** dans le navigateur (budget **0 € strict**, 100 % open source, `< 100` draw calls).

- **Cinématique d'introduction « Saut Temporel 2046 → 2026 » (5 s)** : plongée caméra courbe sous la verrière étoilée (`FOV 78° → 60°`) accompagnée d'un balayage sonore procédural Web Audio (passable avec `Espace`).
- **5 Jalons majeurs 2006–2046 à restaurer** :
  1. `[2012]` **CRISPR-Cas9** — Édition génomique de précision (*Biotechnologie*)
  2. `[2020]` **Vaccins à ARNm** — Médecine programmable rapide (*Santé*)
  3. `[2026]` **IA Frugale & Open-Source** — Intelligence souveraine basse consommation (*Numérique*)
  4. `[2035]` **Fusion Compacte & Stockage Solide** — Énergie propre décentralisée (*Climat & Énergie*)
  5. `[2044]` **Bio-Matériaux Auto-Cicatrisants** — Villes régénératives à bilan carbone négatif (*Architecture*)
- **Mécanique « Mémoire qui se stabilise »** : chaque archive restaurée fait monter la **Stabilité Mémorielle** de `20 %` à `100 %` (`+16 %` par œuvre), calme le micro-glitch GLSL des hologrammes et illumine son conduit lumineux au sol vers le **Portail Nord**.
- **Séquence finale** : à `5 / 5`, la barrière énergétique du Portail Nord s'ouvre fluidement sur le **Sanctuaire de Synthèse** et son **Monolithe interactif** (épilogue & crédits).

---

## Les 5 Défis Partenaires Intégrés

| Défi | Module intégré dans THE LAST ARCHIVE | Accès rapide | Fichiers clés |
| --- | --- | --- | --- |
| **FST Nouakchott** *(IA Frugale 100 % Offline)* | **Guide Archivistique Local** — Moteur BM25 + synonymes **FR / EN / AR** (`dir="rtl"`), citations exactes `[ARC-20XX-00X]`, gestion honnête hors-corpus, inférence `< 1 ms`, `~14 Ko`, `0 requête réseau`, PWA Service Worker. | Touche **`I`** ou bouton **`GUIDE IA [I]`** | `src/ai/frugalGuide.js`, `src/components/ui/FrugalAssistant.jsx`, `public/sw.js` |
| **myDiL Lille** *(Jumeau Numérique IoT)* | **CHRONO-PULSE 2046** — Capteur fixé sous la verrière couplé en direct à la galerie (`1 Hz`) : dérive temporelle, stabilité, puissance (`W` / `gCO₂e/h`), climat, courbes SVG temps réel, simulation d'anomalie, recalibrage & Mode Éco. | Touche **`T`** ou bouton **`CAPTEUR IoT [T]`** | `src/iot/chronoPulseSim.js`, `src/components/ui/IotTwinPanel.jsx` |
| **CGI** *(All in sur l'expérience utilisateur)* | **CHRONO-BLUFF 2046** — Jeu de 3 cartes par manche avec Croupier IA adaptatif, Jetons de Mémoire fictifs (`0 €` réel), multiplicateurs (`x1.5` / `x2` / `x3`), **Roue du Destin SVG** guidant vers une œuvre 3D, sons procéduraux & **Easter Egg `#/404`**. | Touche **`C`** ou bouton **`CHRONO-BLUFF [C]`** (+ `Salle 404` dans l'Index ou `#/404`) | `src/casino/chronoBluffEngine.js`, `src/components/ui/CasinoTableModal.jsx`, `src/components/ui/NotFoundOverlay.jsx` |
| **Lasergame-Evolution** *(Dédale emagresal of ze night)* | **DÉDALE TEMPOREL** — Labyrinthe 2D 60 FPS dans `<dialog>` : murs fissurés destructibles (`+50`), murs renforcés à ricochet (`-25 / +2 s`), portes à effets imprévisibles (mutation toutes les `10 s`), séquence secrète **OVERDRIVE (`P-01 → P-02 → P-03`)**, 2 bots patrouilleurs, classement multi-critères `localStorage`. | Touche **`L`** ou bouton **`DÉDALE [L]`** | `src/lasergame/dedaleEngine.js`, `src/components/ui/LasergameModal.jsx` |
| **Salvia Développement** *(GreenSkill)* | **Skill IA `/greenskill-analyser`** au format Claude dédié à l'éco-conception (CPU, GPU/WebGL, Réseau, GC), catalogue d'anti-patterns multi-langages et audit réel appliqué au projet (`-16` buffers VRAM, `0` allocation GC à 60 FPS). | Commande **`/greenskill-analyser`** | `.claude/skills/greenskill-analyser/SKILL.md`, `references/anti-patterns-catalog.md`, `references/audit-the-last-archive.md` |

---

## Raccourcis Clavier & Contrôles

| Touche / Action | Effet |
| --- | --- |
| **`ZQSD` / `WASD` / `Flèches`** | Se déplacer dans le musée 3D (ou dans le Dédale Temporel) |
| **Clic sur la scène + Souris** | Activer le regard libre à la première personne (`YXZ`, pitch clampé ±77°) |
| **`Clic` / `E`** | Consulter une archive holographique ou activer le Monolithe final |
| **`Espace`** | Passer la cinématique d'intro · Tirer un laser dans le Dédale |
| **`Tab`** | Ouvrir l'**Index rapide jury** (statut 5 archives, relecture, recentrage, Salle 404) |
| **`I`** | Ouvrir le **Guide IA Frugal 100 % Offline** (FR / EN / AR) |
| **`T`** | Ouvrir le **Jumeau Numérique IoT CHRONO-PULSE 2046** |
| **`C`** | Ouvrir **CHRONO-BLUFF 2046** (Croupier IA + Roue du Destin) |
| **`L`** | Ouvrir **DÉDALE TEMPOREL** (Lasergame 60 FPS + Classement) |
| **`M`** | Activer / couper l'ambiance sonore procédurale Web Audio |
| **`Échap`** | Libérer le curseur ou fermer la fenêtre active |

---

## Tester le Mode Hors-Ligne (Défi FST Nouakchott)

1. Ouvrez l'application (en ligne sur GitHub Pages ou via `npm run build && npm run preview`).
2. Attendez 1 à 2 secondes que le Service Worker (`sw.js`) enregistre le cache local.
3. Ouvrez **DevTools → Réseau (Network)** et cochez **Hors connexion (Offline)** (ou activez le mode avion).
4. Rechargez la page puis appuyez sur **`I`** pour ouvrir le **Guide IA Frugal** :
   - Le bandeau indique **`OFFLINE READY · HORS LIGNE ACTIF`**.
   - Testez une question en **FR**, **EN** ou **AR** (ex. `CRISPR-Cas9`, `fusion 2035`, `ما هو ابتكار كريسبر 2012؟`) : l'inférence répond en **`< 1 ms`** avec **`0 requête réseau / 0 octet externe`**.

---

## Utiliser le Skill `/greenskill-analyser` (Défi Salvia Développement)

Le skill est installé dans `.claude/skills/greenskill-analyser/SKILL.md` (format standard Claude Skills).

- **Invocation explicite :**
  ```text
  /greenskill-analyser src/components/exhibits/ExhibitStand.jsx
  ```
- **Invocation en langage naturel :**
  - *« Fais un audit green IT de `src/lasergame/dedaleEngine.js` »*
  - *« Réduis la consommation CPU/GPU de ce composant Three.js »*
  - *« Optimise l'empreinte écologique de ce script Python »*

Le rapport d'audit réel exécuté sur ce dépôt est disponible dans `.claude/skills/greenskill-analyser/references/audit-the-last-archive.md`.

---

## Installation & Commandes Locales (100 % Open Source · 0 €)

```bash
# Installer les dépendances
npm ci

# Lancer le serveur de développement local (avec monitoring r3f-perf)
npm run dev

# Vérifier le linter (oxlint)
npm run lint

# Générer le build de production (r3f-perf exclu automatiquement)
npm run build

# Lancer la suite de tests Playwright E2E (Chromium)
npm run test:e2e
```

### Stack 100 % Gratuite (MIT / Apache 2.0)
`Vite` · `React` · `Three.js` · `@react-three/fiber` · `@react-three/drei` · `@react-three/rapier` · `@react-three/postprocessing` · `Zustand` · `Web Audio API` · `Playwright` · `GitHub Actions / Pages`.
