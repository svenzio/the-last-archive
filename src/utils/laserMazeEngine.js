// Moteur 2D Canvas complet — DÉDALE EMAGRESAL OF ZE NIGHT (Défi LaserGame-Evolution)
// Grille 19×13 · 11 Portes mutantes (8 s) · Murs destructibles (+4 s / +100 pts) · Ricochet (-2 s)
// 3 Modes : Solo Contre-la-montre (60 s + 2 bots), 2 Joueurs Local (Versus), Vue Visiteur (Spectateur IA)

export const TILE_SIZE = 36
export const GRID_COLS = 19
export const GRID_ROWS = 13
export const MAZE_CANVAS_W = GRID_COLS * TILE_SIZE // 684
export const MAZE_CANVAS_H = GRID_ROWS * TILE_SIZE // 468
export const ROUND_DURATION_SEC = 60
export const DOOR_MUTATION_INTERVAL_SEC = 8.0

// '#' = mur indestructible, 'B' = mur destructible (raccourci +4s / +100pts), 'D' = porte mystère (11 portes), 'E' = sortie
const MAZE_TEMPLATE = [
  '###################',
  '#S.D.#..B..#..D..2#',
  '#.##.#.###.#.###.##',
  '#..B...D.#...B...D#',
  '###.####.#.####.###',
  '#D..#..D...D..#..B#',
  '#.#.#.##.#.##.#.#.#',
  '#B..#....D....#..D#',
  '###.####.#.####.###',
  '#D...B...#...D...B#',
  '##.###.#.###.#.##.#',
  '#....D.#..B..#...E#',
  '###################',
]

const DOOR_EFFECT_POOL = [
  { id: 'bonus_150', label: '+150 PTS', sfx: 'bonus' },
  { id: 'invert_controls', label: 'CMD INVERSÉES 4,5s', sfx: 'invert' },
  { id: 'invert_points', label: 'POINTS INVERSÉS', sfx: 'invert' },
  { id: 'teleport', label: 'TÉLÉPORTATION', sfx: 'bonus' },
  { id: 'super_triple', label: 'SUPER TIR TRIPLE 6s', sfx: 'overdrive' },
  { id: 'speed_boost', label: 'BOOST VITESSE 5s', sfx: 'bonus' },
  { id: 'surprise_sound', label: 'SON SURPRENANT +75', sfx: 'surprise' },
  { id: 'malus_50', label: 'MALUS -50 PTS', sfx: 'malus' },
]

const LEADERBOARD_KEY = 'the_last_archive_emagresal_lb_v2'

const SEED_LEADERBOARD = [
  { id: 'bot-1', pseudo: 'Néon-Lille', mode: 'solo', score: 1180, doors: 7, shots: 18, exitTime: 34.2 },
  { id: 'bot-2', pseudo: 'Laser-Kira', mode: 'solo', score: 940, doors: 6, shots: 14, exitTime: 41.8 },
  { id: 'bot-3', pseudo: 'Cypher-2046', mode: 'solo', score: 790, doors: 5, shots: 22, exitTime: 48.5 },
  { id: 'bot-4', pseudo: 'Bot-Emagresal', mode: 'solo', score: 620, doors: 4, shots: 11, exitTime: 53.9 },
]

function shuffleCopy(arr) {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}

function tileCenter(col, row) {
  return {
    x: (col + 0.5) * TILE_SIZE,
    y: (row + 0.5) * TILE_SIZE,
  }
}

function createPlayerActor(id, name, color, col, row, aimAngle) {
  const pos = tileCenter(col, row)
  return {
    id,
    name,
    color,
    x: pos.x,
    y: pos.y,
    radius: 10.5,
    aimAngle,
    score: 0,
    doorsPassed: 0,
    shots: 0,
    wallsBroken: 0,
    finished: false,
    exitTime: null,
    fireCooldown: 0,
    invulnTimer: 0,
    recentDoorTimes: [],
    effects: {
      invertControlsTimer: 0,
      invertPointsPending: false,
      tripleBounceTimer: 0,
      speedBoostTimer: 0,
      overdriveTimer: 0,
    },
    aiTarget: null,
    aiRepickTimer: 0,
  }
}

export function createLaserMazeGame(mode = 'solo', pseudo = 'RIP Tiago') {
  const grid = []
  const doors = []
  let p1Spawn = { col: 1, row: 1 }
  let p2Spawn = { col: 17, row: 1 }
  let exitTile = { col: 17, row: 11 }

  const shuffledEffects = shuffleCopy([
    ...DOOR_EFFECT_POOL,
    DOOR_EFFECT_POOL[0],
    DOOR_EFFECT_POOL[4],
    DOOR_EFFECT_POOL[5],
  ])

  for (let r = 0; r < GRID_ROWS; r += 1) {
    const rowArr = []
    for (let c = 0; c < GRID_COLS; c += 1) {
      const ch = MAZE_TEMPLATE[r][c]
      if (ch === 'S') {
        p1Spawn = { col: c, row: r }
        rowArr.push('.')
      } else if (ch === '2') {
        p2Spawn = { col: c, row: r }
        rowArr.push('.')
      } else if (ch === 'E') {
        exitTile = { col: c, row: r }
        rowArr.push('E')
      } else if (ch === 'D') {
        const eff = shuffledEffects[doors.length % shuffledEffects.length]
        doors.push({
          id: `door-${c}-${r}`,
          col: c,
          row: r,
          effectId: eff.id,
          effectLabel: eff.label,
          effectSfx: eff.sfx,
          cooldown: 0,
          crossedCount: 0,
        })
        rowArr.push('D')
      } else {
        rowArr.push(ch)
      }
    }
    grid.push(rowArr)
  }

  const players = [
    createPlayerActor(
      'p1',
      mode === 'spectator' ? 'IA Explorateur' : pseudo || 'J1',
      '#22d3ee',
      p1Spawn.col,
      p1Spawn.row,
      0,
    ),
  ]

  if (mode === 'versus') {
    players.push(createPlayerActor('p2', 'Joueur 2', '#f472b6', p2Spawn.col, p2Spawn.row, Math.PI))
  }

  // 2 bots Laser-Guards actifs en Solo & Spectateur
  const bots =
    mode === 'versus'
      ? []
      : [
          {
            id: 'guard-1',
            ...tileCenter(9, 5),
            vx: 68,
            vy: 0,
            radius: 10,
            stunTimer: 0,
            fireTimer: 1.6,
            aimAngle: 0,
          },
          {
            id: 'guard-2',
            ...tileCenter(9, 9),
            vx: -68,
            vy: 0,
            radius: 10,
            stunTimer: 0,
            fireTimer: 2.3,
            aimAngle: Math.PI,
          },
        ]

  return {
    mode, // 'solo' | 'versus' | 'spectator'
    status: 'playing', // 'playing' | 'ended'
    grid,
    doors,
    exitTile,
    players,
    bots,
    lasers: [],
    particles: [],
    elapsedSec: 0,
    timeLeftSec: ROUND_DURATION_SEC,
    doorMutationTimer: DOOR_MUTATION_INTERVAL_SEC,
    overdriveFlash: 0,
    banner:
      mode === 'versus'
        ? '2 JOUEURS LOCAL : J1 (ZQSD+Espace) vs J2 (Flèches+Entrée) !'
        : mode === 'spectator'
          ? 'VUE VISITEUR LIVE : IA autonome dans le Dédale Emagresal !'
          : 'SOLO 60 s : Traversez les portes mutantes, cassez les murs fissurés (+4 s) et atteignez la sortie !',
    winnerText: '',
  }
}

function isSolidTile(grid, col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return true
  const cell = grid[row][col]
  return cell === '#' || cell === 'B'
}

function moveWithCollision(grid, actor, dx, dy) {
  const r = actor.radius
  const nextX = actor.x + dx
  const colMinX = Math.floor((nextX - r) / TILE_SIZE)
  const colMaxX = Math.floor((nextX + r) / TILE_SIZE)
  const rowMinX = Math.floor((actor.y - r) / TILE_SIZE)
  const rowMaxX = Math.floor((actor.y + r) / TILE_SIZE)
  let blockedX = false
  for (let rr = rowMinX; rr <= rowMaxX; rr += 1) {
    for (let cc = colMinX; cc <= colMaxX; cc += 1) {
      if (isSolidTile(grid, cc, rr)) blockedX = true
    }
  }
  if (!blockedX) actor.x = nextX

  const nextY = actor.y + dy
  const colMinY = Math.floor((actor.x - r) / TILE_SIZE)
  const colMaxY = Math.floor((actor.x + r) / TILE_SIZE)
  const rowMinY = Math.floor((nextY - r) / TILE_SIZE)
  const rowMaxY = Math.floor((nextY + r) / TILE_SIZE)
  let blockedY = false
  for (let rr = rowMinY; rr <= rowMaxY; rr += 1) {
    for (let cc = colMinY; cc <= colMaxY; cc += 1) {
      if (isSolidTile(grid, cc, rr)) blockedY = true
    }
  }
  if (!blockedY) actor.y = nextY
  return { blockedX, blockedY }
}

function spawnParticles(game, x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.45
    const spd = 45 + Math.random() * 135
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      life: 0.35 + Math.random() * 0.32,
      maxLife: 0.65,
      color,
      size: 2.2 + Math.random() * 2.4,
    })
  }
}

function applyScoreDelta(player, rawDelta) {
  let delta = rawDelta
  if (player.effects.invertPointsPending) {
    delta = -delta
    player.effects.invertPointsPending = false
  }
  if (delta > 0 && player.effects.overdriveTimer > 0) {
    delta *= 2
  }
  player.score = Math.max(0, player.score + delta)
  return delta
}

export function fireMazeLaser(game, playerIndex, callbacks = {}) {
  if (game.status !== 'playing') return
  const player = game.players[playerIndex]
  if (!player || player.fireCooldown > 0) return

  player.fireCooldown = 0.24
  player.shots += 1
  const triple = player.effects.tripleBounceTimer > 0
  const spreads = triple ? [-0.22, 0, 0.22] : [0]

  for (const offset of spreads) {
    const angle = player.aimAngle + offset
    game.lasers.push({
      ownerId: player.id,
      fromBot: false,
      x: player.x + Math.cos(angle) * 14,
      y: player.y + Math.sin(angle) * 14,
      vx: Math.cos(angle) * 430,
      vy: Math.sin(angle) * 430,
      bouncesLeft: triple ? 1 : 0,
      color: player.color,
      life: 1.5,
    })
  }
  callbacks.onShot?.()
}

function mutateUncrossedDoors(game) {
  const pool = shuffleCopy(DOOR_EFFECT_POOL)
  let p = 0
  for (const door of game.doors) {
    if (door.crossedCount === 0) {
      const next = pool[p % pool.length]
      p += 1
      door.effectId = next.id
      door.effectLabel = next.label
      door.effectSfx = next.sfx
    }
  }
  game.banner = 'MUTATION DES PORTES ! Les effets cachés ont permuté dans le dédale !'
}

function triggerDoorForPlayer(game, player, door, callbacks) {
  door.cooldown = 3.2
  door.crossedCount += 1
  player.doorsPassed += 1
  player.recentDoorTimes.push(game.elapsedSec)
  player.recentDoorTimes = player.recentDoorTimes.filter((t) => game.elapsedSec - t <= 10.0)

  const pos = tileCenter(door.col, door.row)
  spawnParticles(game, pos.x, pos.y, '#e879f9', 14)

  // Séquence spéciale : 3 portes en < 10 s -> COMBO LASER OVERDRIVE (×2 points) !
  if (player.recentDoorTimes.length >= 3 && player.effects.overdriveTimer <= 0) {
    player.effects.overdriveTimer = 10.0
    player.recentDoorTimes = []
    game.overdriveFlash = 1.0
    applyScoreDelta(player, 200)
    game.banner = `COMBO LASER OVERDRIVE (×2 POINTS) débloqué par ${player.name} !`
    callbacks.onDoor?.('overdrive')
    return
  }

  switch (door.effectId) {
    case 'bonus_150': {
      const d = applyScoreDelta(player, 150)
      game.banner = `${player.name} · Porte Mystère : ${d >= 0 ? `+${d}` : d} pts !`
      break
    }
    case 'invert_controls':
      player.effects.invertControlsTimer = 4.5
      game.banner = `${player.name} · Porte Piège : COMMANDES INVERSÉES (4,5 s) !`
      break
    case 'invert_points':
      player.effects.invertPointsPending = true
      game.banner = `${player.name} · Porte Chaos : PROCHAIN GAIN/PERTE INVERSÉ !`
      break
    case 'teleport': {
      const others = game.doors.filter((d) => d.id !== door.id)
      const dest = others[Math.floor(Math.random() * others.length)]
      if (dest) {
        const destPos = tileCenter(dest.col, dest.row)
        player.x = destPos.x
        player.y = destPos.y
        dest.cooldown = 2.6
        spawnParticles(game, destPos.x, destPos.y, '#22d3ee', 16)
      }
      applyScoreDelta(player, 60)
      game.banner = `${player.name} · TÉLÉPORTATION vers une autre porte (+60 pts) !`
      break
    }
    case 'super_triple':
      player.effects.tripleBounceTimer = 6.0
      game.banner = `${player.name} · SUPER TIR TRIPLE + REBOND activé (6 s) !`
      break
    case 'speed_boost':
      player.effects.speedBoostTimer = 5.0
      game.banner = `${player.name} · BOOST VITESSE TURBO activé (5 s) !`
      break
    case 'surprise_sound': {
      const d = applyScoreDelta(player, 75)
      game.banner = `${player.name} · Effet Sonore Surprenant ! (${d >= 0 ? `+${d}` : d} pts)`
      break
    }
    case 'malus_50': {
      const d = applyScoreDelta(player, -50)
      game.banner = `${player.name} · Porte Malus : ${d >= 0 ? `+${d}` : d} pts !`
      break
    }
    default:
      break
  }

  callbacks.onDoor?.(door.effectSfx)
}

// Pilote IA autonome pour la « VUE VISITEUR (SPECTATEUR LIVE) »
function computeSpectatorAiControl(game, aiPlayer, dt) {
  aiPlayer.aiRepickTimer -= dt
  const curCol = Math.floor(aiPlayer.x / TILE_SIZE)
  const curRow = Math.floor(aiPlayer.y / TILE_SIZE)

  // Cherche un mur destructible ou bot proche à viser
  let wantFire = false
  let targetAngle = aiPlayer.aimAngle

  const activeBot = game.bots.find(
    (b) => b.stunTimer <= 0 && Math.hypot(b.x - aiPlayer.x, b.y - aiPlayer.y) < 170,
  )
  if (activeBot) {
    targetAngle = Math.atan2(activeBot.y - aiPlayer.y, activeBot.x - aiPlayer.x)
    wantFire = true
  } else {
    // Cherche une tuile mur destructible 'B' adjacente
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]
    for (const [dc, dr] of dirs) {
      const nc = curCol + dc
      const nr = curRow + dr
      if (nc >= 0 && nr >= 0 && nc < GRID_COLS && nr < GRID_ROWS && game.grid[nr][nc] === 'B') {
        targetAngle = Math.atan2(dr, dc)
        wantFire = true
        break
      }
    }
  }

  // Choix d'une cible libre (porte proche non franchie, puis sortie)
  if (!aiPlayer.aiTarget || aiPlayer.aiRepickTimer <= 0 || Math.hypot(aiPlayer.aiTarget.x - aiPlayer.x, aiPlayer.aiTarget.y - aiPlayer.y) < 14) {
    aiPlayer.aiRepickTimer = 1.6
    const openDoors = game.doors.filter((d) => d.cooldown <= 0)
    const goalTile =
      openDoors.length > 0 && aiPlayer.doorsPassed < 5
        ? openDoors[Math.floor(Math.random() * openDoors.length)]
        : game.exitTile

    // BFS rapide sur la grille 19×13 (<= 247 cases, < 0.05 ms)
    const queue = [[curCol, curRow]]
    const visited = new Set([`${curCol},${curRow}`])
    const parent = new Map()
    let found = null
    while (queue.length > 0) {
      const [c, r] = queue.shift()
      if (c === goalTile.col && r === goalTile.row) {
        found = `${c},${r}`
        break
      }
      const neighbors = [
        [c + 1, r],
        [c - 1, r],
        [c, r + 1],
        [c, r - 1],
      ]
      for (const [nc, nr] of neighbors) {
        const key = `${nc},${nr}`
        if (visited.has(key) || isSolidTile(game.grid, nc, nr)) continue
        visited.add(key)
        parent.set(key, `${c},${r}`)
        queue.push([nc, nr])
      }
    }

    if (found) {
      let stepKey = found
      while (parent.get(stepKey) && parent.get(stepKey) !== `${curCol},${curRow}`) {
        stepKey = parent.get(stepKey)
      }
      const [sc, sr] = stepKey.split(',').map(Number)
      aiPlayer.aiTarget = tileCenter(sc, sr)
    } else {
      aiPlayer.aiTarget = tileCenter(game.exitTile.col, game.exitTile.row)
    }
  }

  const dx = aiPlayer.aiTarget.x - aiPlayer.x
  const dy = aiPlayer.aiTarget.y - aiPlayer.y
  const len = Math.hypot(dx, dy) || 1
  if (!wantFire) {
    targetAngle = Math.atan2(dy, dx)
  }
  return {
    mx: dx / len,
    my: dy / len,
    aimAngle: targetAngle,
    fire: wantFire,
  }
}

function finalizeGame(game) {
  game.status = 'ended'
  if (game.mode === 'versus') {
    const [p1, p2] = game.players
    if (p1.score > p2.score) {
      game.winnerText = `VICTOIRE J1 (${p1.name}) : ${p1.score} pts vs ${p2.score} pts !`
    } else if (p2.score > p1.score) {
      game.winnerText = `VICTOIRE J2 (${p2.name}) : ${p2.score} pts vs ${p1.score} pts !`
    } else {
      game.winnerText = `ÉGALITÉ PARFAITE : ${p1.score} pts partout !`
    }
  } else {
    const p1 = game.players[0]
    game.winnerText = p1.finished
      ? `SORTIE ATTEINTE en ${p1.exitTime.toFixed(1)} s · Score final : ${p1.score} pts !`
      : `TEMPS ÉCOULÉ ! Score : ${p1.score} pts · ${p1.doorsPassed} portes · ${p1.wallsBroken} murs brisés.`
  }
}

export function stepLaserMazeGame(game, inputs, dt, callbacks = {}) {
  if (game.status !== 'playing') return

  const clampedDt = Math.min(dt, 0.05)
  game.elapsedSec += clampedDt
  game.timeLeftSec = Math.max(0, game.timeLeftSec - clampedDt)
  game.overdriveFlash = Math.max(0, game.overdriveFlash - clampedDt * 1.4)

  // Mutation périodique des effets de portes toutes les 8 secondes
  game.doorMutationTimer -= clampedDt
  if (game.doorMutationTimer <= 0) {
    game.doorMutationTimer = DOOR_MUTATION_INTERVAL_SEC
    mutateUncrossedDoors(game)
  }

  for (const door of game.doors) {
    if (door.cooldown > 0) door.cooldown = Math.max(0, door.cooldown - clampedDt)
  }

  // Mise à jour des joueurs (Solo / Versus / IA Spectateur)
  game.players.forEach((player, idx) => {
    player.fireCooldown = Math.max(0, player.fireCooldown - clampedDt)
    player.invulnTimer = Math.max(0, player.invulnTimer - clampedDt)
    player.effects.invertControlsTimer = Math.max(0, player.effects.invertControlsTimer - clampedDt)
    player.effects.tripleBounceTimer = Math.max(0, player.effects.tripleBounceTimer - clampedDt)
    player.effects.speedBoostTimer = Math.max(0, player.effects.speedBoostTimer - clampedDt)
    player.effects.overdriveTimer = Math.max(0, player.effects.overdriveTimer - clampedDt)

    let mx = 0
    let my = 0
    if (game.mode === 'spectator' && idx === 0) {
      const ai = computeSpectatorAiControl(game, player, clampedDt)
      mx = ai.mx
      my = ai.my
      player.aimAngle = ai.aimAngle
      if (ai.fire) fireMazeLaser(game, 0, callbacks)
    } else if (idx === 0) {
      if (inputs.p1Up) my -= 1
      if (inputs.p1Down) my += 1
      if (inputs.p1Left) mx -= 1
      if (inputs.p1Right) mx += 1
      if (inputs.pointerActive) {
        player.aimAngle = Math.atan2(inputs.mouseY - player.y, inputs.mouseX - player.x)
      } else if (mx !== 0 || my !== 0) {
        const sign = player.effects.invertControlsTimer > 0 ? -1 : 1
        player.aimAngle = Math.atan2(my * sign, mx * sign)
      }
    } else if (idx === 1) {
      if (inputs.p2Up) my -= 1
      if (inputs.p2Down) my += 1
      if (inputs.p2Left) mx -= 1
      if (inputs.p2Right) mx += 1
      if (mx !== 0 || my !== 0) {
        const sign = player.effects.invertControlsTimer > 0 ? -1 : 1
        player.aimAngle = Math.atan2(my * sign, mx * sign)
      }
    }

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1
      const invertSign = player.effects.invertControlsTimer > 0 ? -1 : 1
      const speed = player.effects.speedBoostTimer > 0 ? 225 : 148
      moveWithCollision(
        game.grid,
        player,
        (mx / len) * speed * clampedDt * invertSign,
        (my / len) * speed * clampedDt * invertSign,
      )
    }

    // Détection portes mystères
    const pCol = Math.floor(player.x / TILE_SIZE)
    const pRow = Math.floor(player.y / TILE_SIZE)
    for (const door of game.doors) {
      if (door.cooldown <= 0 && door.col === pCol && door.row === pRow) {
        triggerDoorForPlayer(game, player, door, callbacks)
      }
    }

    // Détection sortie illuminée
    if (pCol === game.exitTile.col && pRow === game.exitTile.row) {
      player.finished = true
      player.exitTime = Number(game.elapsedSec.toFixed(1))
      const timeBonus = Math.round(game.timeLeftSec * 12)
      applyScoreDelta(player, 250 + timeBonus)
      spawnParticles(game, player.x, player.y, '#f5c26b', 24)
      callbacks.onWin?.()
      finalizeGame(game)
    }
  })

  if (game.status !== 'playing') return

  // Mise à jour des 2 bots Laser-Guards (Solo & Spectateur)
  const targetP1 = game.players[0]
  for (const bot of game.bots) {
    if (bot.stunTimer > 0) {
      bot.stunTimer = Math.max(0, bot.stunTimer - clampedDt)
      continue
    }

    const res = moveWithCollision(game.grid, bot, bot.vx * clampedDt, bot.vy * clampedDt)
    if (res.blockedX || res.blockedY || Math.random() < 0.015) {
      const choices = [
        [72, 0],
        [-72, 0],
        [0, 72],
        [0, -72],
      ]
      const pick = choices[Math.floor(Math.random() * choices.length)]
      bot.vx = pick[0]
      bot.vy = pick[1]
    }

    const dist = Math.hypot(targetP1.x - bot.x, targetP1.y - bot.y)
    bot.aimAngle = Math.atan2(targetP1.y - bot.y, targetP1.x - bot.x)
    bot.fireTimer -= clampedDt
    if (bot.fireTimer <= 0 && dist < 240) {
      bot.fireTimer = 2.15
      game.lasers.push({
        ownerId: bot.id,
        fromBot: true,
        x: bot.x + Math.cos(bot.aimAngle) * 14,
        y: bot.y + Math.sin(bot.aimAngle) * 14,
        vx: Math.cos(bot.aimAngle) * 240,
        vy: Math.sin(bot.aimAngle) * 240,
        bouncesLeft: 0,
        color: '#f43f5e',
        life: 1.4,
      })
    }
  }

  // Mise à jour des faisceaux laser + murs destructibles (+4 s / +100 pts) + ricochets (-2 s)
  const remainingLasers = []
  for (const beam of game.lasers) {
    beam.life -= clampedDt
    if (beam.life <= 0) continue

    const nextX = beam.x + beam.vx * clampedDt
    const nextY = beam.y + beam.vy * clampedDt
    const col = Math.floor(nextX / TILE_SIZE)
    const row = Math.floor(nextY / TILE_SIZE)

    if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) continue

    const cell = game.grid[row][col]
    if (cell === 'B' && !beam.fromBot) {
      // Mur fissuré destructible explosé -> raccourci + 4 s bonus + 100 pts !
      game.grid[row][col] = '.'
      const owner = game.players.find((p) => p.id === beam.ownerId)
      if (owner) {
        owner.wallsBroken += 1
        applyScoreDelta(owner, 100)
        game.timeLeftSec = Math.min(99, game.timeLeftSec + 4)
        game.banner = `${owner.name} · MUR BRISÉ ! Raccourci ouvert (+4 s & +100 pts) !`
      }
      const center = tileCenter(col, row)
      spawnParticles(game, center.x, center.y, '#f5c26b', 18)
      callbacks.onWallBreak?.()
      continue
    }

    if (cell === '#' || cell === 'B') {
      spawnParticles(game, beam.x, beam.y, '#38bdf8', 6)
      if (!beam.fromBot) {
        if (beam.bouncesLeft > 0) {
          beam.bouncesLeft -= 1
          const prevCol = Math.floor(beam.x / TILE_SIZE)
          if (prevCol !== col) beam.vx = -beam.vx
          else beam.vy = -beam.vy
          callbacks.onRicochet?.()
          remainingLasers.push(beam)
        } else {
          // Ricochet sur mur indestructible -> pénalité -2 s
          game.timeLeftSec = Math.max(0, game.timeLeftSec - 2)
          game.banner = 'RICOCHET SUR MUR INDESTRUCTIBLE ! Pénalité -2 s !'
          callbacks.onRicochet?.()
        }
      }
      continue
    }

    // Impact sur un bot Laser-Guard
    if (!beam.fromBot) {
      const hitBot = game.bots.find(
        (b) => b.stunTimer <= 0 && Math.hypot(b.x - nextX, b.y - nextY) < b.radius + 5,
      )
      if (hitBot) {
        hitBot.stunTimer = 4.2
        const owner = game.players.find((p) => p.id === beam.ownerId)
        if (owner) {
          applyScoreDelta(owner, 120)
          game.banner = `${owner.name} · Bot Laser-Guard étourdi (+120 pts) !`
        }
        spawnParticles(game, hitBot.x, hitBot.y, '#e879f9', 16)
        callbacks.onWallBreak?.()
        continue
      }
    }

    // Impact laser bot ou rival sur un joueur
    const hitPlayer = game.players.find(
      (p) =>
        p.id !== beam.ownerId &&
        p.invulnTimer <= 0 &&
        Math.hypot(p.x - nextX, p.y - nextY) < p.radius + 4,
    )
    if (hitPlayer) {
      hitPlayer.invulnTimer = 1.25
      applyScoreDelta(hitPlayer, -60)
      if (!beam.fromBot) {
        const shooter = game.players.find((p) => p.id === beam.ownerId)
        if (shooter) applyScoreDelta(shooter, 80)
      }
      game.banner = `${hitPlayer.name} touché par un faisceau laser (-60 pts) !`
      spawnParticles(game, hitPlayer.x, hitPlayer.y, '#f43f5e', 14)
      callbacks.onRicochet?.()
      continue
    }

    beam.x = nextX
    beam.y = nextY
    remainingLasers.push(beam)
  }
  game.lasers = remainingLasers

  // Mise à jour particules
  const nextParticles = []
  for (const pt of game.particles) {
    pt.life -= clampedDt
    if (pt.life <= 0) continue
    pt.x += pt.vx * clampedDt
    pt.y += pt.vy * clampedDt
    pt.vx *= 0.92
    pt.vy *= 0.92
    nextParticles.push(pt)
  }
  game.particles = nextParticles

  if (game.timeLeftSec <= 0) {
    finalizeGame(game)
  }
}

export function renderLaserMazeCanvas(ctx, game) {
  ctx.clearRect(0, 0, MAZE_CANVAS_W, MAZE_CANVAS_H)

  // Fond arène Laser Tag sombre avec quadrillage néon discret
  ctx.fillStyle = '#070b14'
  ctx.fillRect(0, 0, MAZE_CANVAS_W, MAZE_CANVAS_H)

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)'
  ctx.lineWidth = 1
  for (let c = 0; c <= GRID_COLS; c += 1) {
    ctx.beginPath()
    ctx.moveTo(c * TILE_SIZE, 0)
    ctx.lineTo(c * TILE_SIZE, MAZE_CANVAS_H)
    ctx.stroke()
  }
  for (let r = 0; r <= GRID_ROWS; r += 1) {
    ctx.beginPath()
    ctx.moveTo(0, r * TILE_SIZE)
    ctx.lineTo(MAZE_CANVAS_W, r * TILE_SIZE)
    ctx.stroke()
  }

  const pulse = 0.5 + 0.5 * Math.sin(game.elapsedSec * 5.2)

  // Tuiles du labyrinthe
  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let c = 0; c < GRID_COLS; c += 1) {
      const cell = game.grid[r][c]
      const x = c * TILE_SIZE
      const y = r * TILE_SIZE

      if (cell === '#') {
        ctx.fillStyle = '#131d31'
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2)
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)'
        ctx.strokeRect(x + 1.5, y + 1.5, TILE_SIZE - 3, TILE_SIZE - 3)
      } else if (cell === 'B') {
        // Mur destructible subtilement fissuré (indice visuel ambre)
        ctx.fillStyle = '#1f2336'
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2)
        ctx.strokeStyle = 'rgba(245, 194, 107, 0.55)'
        ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4)
        ctx.beginPath()
        ctx.strokeStyle = '#f5c26b'
        ctx.lineWidth = 1.4
        ctx.moveTo(x + 7, y + 6)
        ctx.lineTo(x + 18, y + 17)
        ctx.lineTo(x + 14, y + 23)
        ctx.lineTo(x + 27, y + 30)
        ctx.stroke()
        ctx.lineWidth = 1
      } else if (cell === 'E') {
        // Sortie illuminée or / émeraude
        ctx.fillStyle = `rgba(245, 194, 107, ${0.24 + pulse * 0.22})`
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4)
        ctx.strokeStyle = '#f5c26b'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6)
        ctx.fillStyle = '#fff5d6'
        ctx.font = '700 10px "IBM Plex Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('EXIT', x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5)
        ctx.lineWidth = 1
      }
    }
  }

  // 11 Portes Mystères (apparence identique pour ne jamais trahir l'effet caché)
  for (const door of game.doors) {
    const cx = (door.col + 0.5) * TILE_SIZE
    const cy = (door.row + 0.5) * TILE_SIZE
    const ready = door.cooldown <= 0
    ctx.save()
    ctx.strokeStyle = ready ? '#e879f9' : 'rgba(148, 163, 184, 0.45)'
    ctx.fillStyle = ready ? `rgba(232, 121, 249, ${0.18 + pulse * 0.14})` : 'rgba(30, 41, 59, 0.4)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = ready ? '#fdf4ff' : '#94a3b8'
    ctx.font = '700 13px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', cx, cy + 0.5)
    ctx.restore()
  }

  // Bots Laser-Guards
  for (const bot of game.bots) {
    const stunned = bot.stunTimer > 0
    ctx.save()
    ctx.translate(bot.x, bot.y)
    ctx.fillStyle = stunned ? '#475569' : '#f43f5e'
    ctx.strokeStyle = stunned ? '#94a3b8' : '#fda4af'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(bot.aimAngle) * 12, Math.sin(bot.aimAngle) * 12)
    ctx.lineTo(Math.cos(bot.aimAngle + 2.3) * 10, Math.sin(bot.aimAngle + 2.3) * 10)
    ctx.lineTo(Math.cos(bot.aimAngle - 2.3) * 10, Math.sin(bot.aimAngle - 2.3) * 10)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Joueurs (J1 Cyan / J2 Magenta) + visée laser
  for (const player of game.players) {
    ctx.save()
    ctx.translate(player.x, player.y)
    if (player.effects.overdriveTimer > 0) {
      ctx.strokeStyle = '#f5c26b'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(0, 0, 15 + pulse * 2.5, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.strokeStyle = player.color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(player.aimAngle) * 20, Math.sin(player.aimAngle) * 20)
    ctx.stroke()

    ctx.fillStyle = player.invulnTimer > 0 && Math.floor(game.elapsedSec * 16) % 2 === 0 ? '#ffffff' : player.color
    ctx.beginPath()
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#070b14'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#06101c'
    ctx.font = '700 9px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(player.id === 'p1' ? (game.mode === 'spectator' ? 'IA' : 'J1') : 'J2', 0, 0.5)
    ctx.restore()
  }

  // Faisceaux laser néon
  for (const beam of game.lasers) {
    ctx.save()
    ctx.strokeStyle = beam.color
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(beam.x, beam.y)
    ctx.lineTo(beam.x - beam.vx * 0.032, beam.y - beam.vy * 0.032)
    ctx.stroke()
    ctx.restore()
  }

  // Particules d'explosion
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife)
    ctx.fillStyle = pt.color
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size)
  }
  ctx.globalAlpha = 1

  // Flash Overdrive néon or
  if (game.overdriveFlash > 0) {
    ctx.fillStyle = `rgba(245, 194, 107, ${game.overdriveFlash * 0.28})`
    ctx.fillRect(0, 0, MAZE_CANVAS_W, MAZE_CANVAS_H)
  }

  // Mini-Radar tactique incrusté en haut à droite du canvas
  const radScale = 4.6
  const radW = GRID_COLS * radScale
  const radH = GRID_ROWS * radScale
  const radX = MAZE_CANVAS_W - radW - 8
  const radY = 8
  ctx.fillStyle = 'rgba(5, 10, 20, 0.86)'
  ctx.fillRect(radX - 3, radY - 3, radW + 6, radH + 6)
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)'
  ctx.strokeRect(radX - 3, radY - 3, radW + 6, radH + 6)
  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let c = 0; c < GRID_COLS; c += 1) {
      const cell = game.grid[r][c]
      if (cell === '#') ctx.fillStyle = 'rgba(100, 116, 139, 0.55)'
      else if (cell === 'B') ctx.fillStyle = 'rgba(245, 194, 107, 0.7)'
      else if (cell === 'D') ctx.fillStyle = '#e879f9'
      else if (cell === 'E') ctx.fillStyle = '#34d399'
      else continue
      ctx.fillRect(radX + c * radScale, radY + r * radScale, radScale - 0.5, radScale - 0.5)
    }
  }
  for (const player of game.players) {
    ctx.fillStyle = player.color
    ctx.fillRect(
      radX + (player.x / TILE_SIZE) * radScale - 1.5,
      radY + (player.y / TILE_SIZE) * radScale - 1.5,
      3.5,
      3.5,
    )
  }
}

export function loadLaserLeaderboard() {
  if (typeof window === 'undefined') return [...SEED_LEADERBOARD]
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY)
    if (!raw) return [...SEED_LEADERBOARD]
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEED_LEADERBOARD]
  } catch {
    return [...SEED_LEADERBOARD]
  }
}

export function saveLaserScore(entry) {
  const existing = loadLaserLeaderboard()
  const next = [
    {
      id: `run-${Date.now()}`,
      pseudo: String(entry.pseudo || 'Archiviste').slice(0, 18),
      mode: entry.mode || 'solo',
      score: Math.max(0, Math.round(entry.score || 0)),
      doors: Math.max(0, Math.round(entry.doors || 0)),
      shots: Math.max(0, Math.round(entry.shots || 0)),
      exitTime: typeof entry.exitTime === 'number' ? Number(entry.exitTime.toFixed(1)) : null,
    },
    ...existing,
  ].slice(0, 24)

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota
    }
  }
  return next
}

export function sortLaserLeaderboard(entries, criterion = 'score') {
  const copy = [...entries]
  if (criterion === 'doors') {
    return copy.sort((a, b) => b.doors - a.doors || b.score - a.score)
  }
  if (criterion === 'shots') {
    return copy.sort((a, b) => b.shots - a.shots || b.score - a.score)
  }
  if (criterion === 'bestTime') {
    return copy.sort((a, b) => {
      const ta = a.exitTime ?? 999
      const tb = b.exitTime ?? 999
      return ta - tb || b.score - a.score
    })
  }
  return copy.sort((a, b) => b.score - a.score)
}
