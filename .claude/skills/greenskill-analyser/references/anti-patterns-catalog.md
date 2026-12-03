# Catalogue d'Anti-Patterns Énergivores (Avant / Après)

Référence multi-langages utilisée par `/greenskill-analyser` pour détecter et corriger les goulets CPU, GPU/WebGL, RAM et Réseau.

---

## 1. GPU & WebGL (Three.js / React Three Fiber)

### 1.1 Allocation d'objets Three.js et `setState` dans `useFrame`
**Impact :** pics GC à 60 FPS + re-renders React continus (+40 à +120 % CPU).

```jsx
// AVANT (énergivore)
useFrame((state) => {
  const dir = new THREE.Vector3() // Alloué 60 fois/s
  state.camera.getWorldDirection(dir)
  setCameraY(state.camera.position.y) // Re-render React 60 fois/s
})

// APRÈS (sobre : zéro allocation, zéro setState)
const _dir = new THREE.Vector3()
useFrame((state) => {
  state.camera.getWorldDirection(_dir)
  if (meshRef.current) {
    meshRef.current.position.y = state.camera.position.y
  }
})
```

### 1.2 Géométries répétées non partagées & draw calls excessifs
**Impact :** multiplication des appels GPU et buffers VRAM.

```jsx
// AVANT : 13 meshes séparés = 13 draw calls (+ double en passe de réflexion)
{segments.map((s, i) => (
  <mesh key={i} position={s.pos} scale={s.scale}>
    <boxGeometry args={[1, 1, 1]} />
    <meshBasicMaterial color={s.color} />
  </mesh>
))}

// APRÈS : 1 seul InstancedMesh avec instanceColor = 1 draw call total
<instancedMesh ref={conduitsRef} args={[null, null, segments.length]} material={sharedMat}>
  <boxGeometry args={[1, 1, 1]} />
</instancedMesh>
```

### 1.3 Fuite VRAM sur `CanvasTexture` / `Material` dynamiques
**Impact :** fuite mémoire GPU persistante à chaque démontage/mise à jour.

```jsx
// AVANT : la texture reste en VRAM après changement d'état
const texture = useMemo(() => createPlaqueTexture(data), [data])

// APRÈS : libération explicite GPU
const texture = useMemo(() => createPlaqueTexture(data), [data])
useEffect(() => () => texture?.dispose(), [texture])
```

---

## 2. CPU, Boucles & Mémoire (JavaScript / C# / Python)

### 2.1 Allocations `.map().filter()` dans une boucle `requestAnimationFrame` (JS)
**Impact :** > 180 tableaux temporaires/s au Garbage Collector.

```js
// AVANT (alloue 2 nouveaux tableaux à chaque frame 60 FPS)
game.ricochets = game.ricochets
  .map((r) => ({ ...r, life: r.life - dt }))
  .filter((r) => r.life > 0)

// APRÈS (compaction en place, 0 allocation)
let write = 0
for (let i = 0; i < game.ricochets.length; i += 1) {
  const r = game.ricochets[i]
  r.life -= dt
  if (r.life > 0) {
    game.ricochets[write] = r
    write += 1
  }
}
game.ricochets.length = write
```

### 2.2 Concaténation de chaînes en boucle (C# / Python)
**Impact :** complexité `O(n²)` en copies mémoire sur grands volumes.

```csharp
// AVANT (C#)
string csv = "";
foreach (var row in rows) {
    csv += row.Id + ";" + row.Label + "\n"; // Réalloue la chaîne à chaque itération
}

// APRÈS (C#)
var sb = new StringBuilder(rows.Count * 32);
foreach (var row in rows) {
    sb.Append(row.Id).Append(';').Append(row.Label).Append('\n');
}
string csv = sb.ToString();
```

```python
# AVANT (Python)
report = ""
for item in items:
    report += f"{item.id}: {item.score}\n"

# APRÈS (Python)
report = "\n".join(f"{item.id}: {item.score}" for item in items)
```

---

## 3. Réseau, Base de Données & IA

### 3.1 Requêtes SQL N+1
**Impact :** latence réseau multipliée et surcharge CPU base de données.

```sql
-- AVANT : 1 requête pour la liste + N requêtes dans la boucle applicative
SELECT id, title FROM exhibits;
-- Puis pour chaque id :
SELECT note FROM technical_notes WHERE exhibit_id = ?;

-- APRÈS : 1 seule requête jointe avec colonnes strictement utiles (jamais SELECT *)
SELECT e.id, e.title, n.note
FROM exhibits e
LEFT JOIN technical_notes n ON n.exhibit_id = e.id;
```

### 3.2 Médias lourds & appels LLM cloud pour un corpus fermé
**Impact :** bande passante inutile (Mo de `.mp3`/`.wav`) et consommation datacenter élevée (~0,3–3 Wh par requête LLM cloud).

- **Audio** : synthétiser les ambiances et SFX via **Web Audio API** pure (`0` fichier externe, `0` octet réseau).
- **Assistant documentaire** : utiliser un moteur **BM25 / RAG local (~14 Ko)** + Service Worker (`0` requête réseau, inférence `< 1 ms`, fonctionnement hors connexion garanti).
