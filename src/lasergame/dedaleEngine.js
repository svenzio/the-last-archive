// Moteur de jeu « DÉDALE TEMPOREL » — Défi Lasergame-Evolution
// Canvas 2D 60 FPS pur JS, budget 0 € strict, classement multi-critères localStorage

export const TILE_SIZE = 40
export const GRID_COLS = 17
export const GRID_ROWS = 11
export const CANVAS_W = GRID_COLS * TILE_SIZE // 680
export const CANVAS_H = GRID_ROWS * TILE_SIZE // 440

export const TILE_FLOOR = 0
export const TILE_WALL = 1 // Mur renforcé indestructible (ricochet + pénalité)
export const TILE_CRACKED = 2 // Mur fissuré destructible (+50 pts, raccourci)
export const TILE_DOOR = 3 // Porte dynamique à effet imprévisible (rotation 10s)
export const TILE_EXIT = 4 // Sortie du Dédale Temporel

const STORAGE_KEY = 'the-last-archive-dedale-leaderboard-v1'

// Carte 17x11 équilibrée avec raccourcis destructibles, 4 portes dynamiques et couloirs de patrouille
const BASE_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 3, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 2, 1, 0, 1],
  [1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 0, 1, 2, 1, 1, 1, 0, 1, 1, 2, 1, 1, 0, 1, 1, 1],
  [1, 0, 1, 0, 0, 3, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 1, 1, 0, 2, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 4, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
]

const DOOR_EFFECT_POOL = [
  { id: 'INVERT_CONTROLS', label: 'COMMANDES INVERSÉES (5 s)' },
  { id: 'INVERT_POINTS', label: 'POINTS INVERSÉS (6 s)' },
  { id: 'TELEPORT', label: 'TÉLÉPORTATION ALÉATOIRE' },
  { id: 'TRIPLE_LASER', label: 'TIR LASER TRIPLE (8 s)' },
  { id: 'BONUS_150', label: 'BONUS ARCHIVE +150 PTS' },
  { id: 'MALUS_100', label: 'PARASITE TEMPOREL -100 PTS' },
]

const SECRET_SEQUENCE = ['P-01', 'P-02', 'P-03']

function cloneGrid() {
  return BASE_MAP.map((row) => [...row])
}

function shuffleEffects() {
  return [...DOOR_EFFECT_POOL].sort(() => Math.random() - 0.5)
}

function collectDoors(grid) {
  const doors = []
  const shuffled = shuffleEffects()
  let idx = 0
  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let c = 0; c < GRID_COLS; c += 1) {
      if (grid[r][c] === TILE_DOOR) {
        doors.push({
          id: `P-0${idx + 1}`,
          col: c,
          row: r,
          x: (c + 0.5) * TILE_SIZE,
          y: (r + 0.5) * TILE_SIZE,
          effect: shuffled[idx % shuffled.length],
          cooldown: 0,
        })
        idx += 1
      }
    }
  }
  return doors
}

export function createDedaleGame(pseudo = 'RIP Tiago') {
  const grid = cloneGrid()
  const doors = collectDoors(grid)

  return {
    pseudo: pseudo.trim() || 'RIP Tiago',
    status: 'playing', // 'playing' | 'won'
    grid,
    doors,
    doorRotationTimer: 10.0,
    elapsedSec: 0,
    penaltySec: 0,
    score: 100,
    shots: 0,
    doorsPassed: 0,
    wallsDestroyed: 0,
    botsEliminated: 0,
    secretProgress: 0,
    lastBanner: 'DÉDALE ACTIF · DÉTRUISEZ LES MURS FISSURÉS OU FRANCHISSEZ LES PORTES',
    bannerTimer: 4.0,
    player: {
      x: 1.5 * TILE_SIZE,
      y: 1.5 * TILE_SIZE,
      radius: 11,
      aimAngle: 0,
      fireCooldown: 0,
      invulnTimer: 0,
    },
    effects: {
      invertControlsTimer: 0,
      invertPointsTimer: 0,
      tripleLaserTimer: 0,
      overdriveTimer: 0,
    },
    bots: [
      {
        id: 'bot-1',
        x: 7.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        vx: 82,
        vy: 0,
        radius: 12,
        alive: true,
        fireTimer: 1.5,
      },
      {
        id: 'bot-2',
        x: 13.5 * TILE_SIZE,
        y: 7.5 * TILE_SIZE,
        vx: 0,
        vy: -76,
        radius: 12,
        alive: true,
        fireTimer: 2.1,
      },
    ],
    lasers: [],
    ricochets: [],
    particles: [],
  }
}

function applyScoreDelta(game, rawDelta) {
  let delta = rawDelta
  if (game.effects.invertPointsTimer > 0) {
    delta = -delta
  }
  if (delta > 0 && game.effects.overdriveTimer > 0) {
    delta *= 2
  }
  game.score += delta
  return delta
}

function spawnParticles(game, x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 45 + Math.random() * 130
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.32 + Math.random() * 0.25,
      maxLife: 0.55,
      color,
    })
  }
}

function isSolidTile(grid, col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return true
  const tile = grid[row][col]
  return tile === TILE_WALL || tile === TILE_CRACKED
}

function resolveCircleVsGrid(grid, entity) {
  const minCol = Math.max(0, Math.floor((entity.x - entity.radius) / TILE_SIZE))
  const maxCol = Math.min(GRID_COLS - 1, Math.floor((entity.x + entity.radius) / TILE_SIZE))
  const minRow = Math.max(0, Math.floor((entity.y - entity.radius) / TILE_SIZE))
  const maxRow = Math.min(GRID_ROWS - 1, Math.floor((entity.y + entity.radius) / TILE_SIZE))

  for (let r = minRow; r <= maxRow; r += 1) {
    for (let c = minCol; c <= maxCol; c += 1) {
      if (!isSolidTile(grid, c, r)) continue
      const rx = c * TILE_SIZE
      const ry = r * TILE_SIZE
      const closestX = Math.max(rx, Math.min(entity.x, rx + TILE_SIZE))
      const closestY = Math.max(ry, Math.min(entity.y, ry + TILE_SIZE))
      const dx = entity.x - closestX
      const dy = entity.y - closestY
      const distSq = dx * dx + dy * dy
      if (distSq < entity.radius * entity.radius && distSq > 0.0001) {
        const dist = Math.sqrt(distSq)
        const push = entity.radius - dist
        entity.x += (dx / dist) * push
        entity.y += (dy / dist) * push
      }
    }
  }
}

export function firePlayerLaser(game, audio) {
  if (game.status !== 'playing' || game.player.fireCooldown > 0) return false
  game.player.fireCooldown = 0.22
  game.shots += 1
  audio?.playLaserShot?.()

  const angles =
    game.effects.tripleLaserTimer > 0
      ? [game.player.aimAngle - 0.24, game.player.aimAngle, game.player.aimAngle + 0.24]
      : [game.player.aimAngle]

  for (const angle of angles) {
    game.lasers.push({
      owner: 'player',
      x: game.player.x + Math.cos(angle) * 14,
      y: game.player.y + Math.sin(angle) * 14,
      vx: Math.cos(angle) * 460,
      vy: Math.sin(angle) * 460,
      life: 1.3,
      bounced: false,
    })
  }
  return true
}

function triggerDoor(game, door, audio) {
  door.cooldown = 2.4
  game.doorsPassed += 1
  audio?.playDoorEffect?.()

  // Vérification de la séquence secrète (P-01 -> P-02 -> P-03) -> MODE OVERDRIVE (8s)
  if (door.id === SECRET_SEQUENCE[game.secretProgress]) {
    game.secretProgress += 1
    if (game.secretProgress >= SECRET_SEQUENCE.length) {
      game.secretProgress = 0
      game.effects.overdriveTimer = 8.0
      game.lastBanner = 'SÉQUENCE SECRÈTE VALIDÉE — OVERDRIVE (VITESSE + POINTS x2 · 8 s)'
      game.bannerTimer = 4.0
      audio?.playJackpot?.()
      spawnParticles(game, door.x, door.y, '#7ce8b8', 18)
      return
    }
  } else {
    game.secretProgress = door.id === SECRET_SEQUENCE[0] ? 1 : 0
  }

  const eff = door.effect
  switch (eff.id) {
    case 'INVERT_CONTROLS':
      game.effects.invertControlsTimer = 5.0
      game.lastBanner = `${door.id} : COMMANDES INVERSÉES (5 s)`
      break
    case 'INVERT_POINTS':
      game.effects.invertPointsTimer = 6.0
      game.lastBanner = `${door.id} : POINTS INVERSÉS (6 s)`
      break
    case 'TELEPORT': {
      const openTiles = []
      for (let r = 1; r < GRID_ROWS - 1; r += 1) {
        for (let c = 1; c < GRID_COLS - 1; c += 1) {
          if (game.grid[r][c] === TILE_FLOOR && (c !== door.col || r !== door.row)) {
            openTiles.push({ c, r })
          }
        }
      }
      if (openTiles.length > 0) {
        const dest = openTiles[Math.floor(Math.random() * openTiles.length)]
        game.player.x = (dest.c + 0.5) * TILE_SIZE
        game.player.y = (dest.r + 0.5) * TILE_SIZE
        spawnParticles(game, game.player.x, game.player.y, '#22d3ee', 16)
      }
      game.lastBanner = `${door.id} : TÉLÉPORTATION ALÉATOIRE`
      break
    }
    case 'TRIPLE_LASER':
      game.effects.tripleLaserTimer = 8.0
      game.lastBanner = `${door.id} : TIR LASER TRIPLE ACTIVÉ (8 s)`
      break
    case 'BONUS_150': {
      const gained = applyScoreDelta(game, 150)
      game.lastBanner = `${door.id} : BONUS ARCHIVE (${gained >= 0 ? `+${gained}` : gained} PTS)`
      break
    }
    case 'MALUS_100': {
      const delta = applyScoreDelta(game, -100)
      game.lastBanner = `${door.id} : PARASITE TEMPOREL (${delta >= 0 ? `+${delta}` : delta} PTS)`
      break
    }
    default:
      break
  }
  game.bannerTimer = 3.2
  spawnParticles(game, door.x, door.y, '#d9a05b', 12)
}

export function stepDedaleGame(game, input, dt, audio) {
  if (game.status !== 'playing') return

  const clampedDt = Math.min(dt, 0.05)
  game.elapsedSec += clampedDt
  game.player.fireCooldown = Math.max(0, game.player.fireCooldown - clampedDt)
  game.player.invulnTimer = Math.max(0, game.player.invulnTimer - clampedDt)
  game.bannerTimer = Math.max(0, game.bannerTimer - clampedDt)

  game.effects.invertControlsTimer = Math.max(0, game.effects.invertControlsTimer - clampedDt)
  game.effects.invertPointsTimer = Math.max(0, game.effects.invertPointsTimer - clampedDt)
  game.effects.tripleLaserTimer = Math.max(0, game.effects.tripleLaserTimer - clampedDt)
  game.effects.overdriveTimer = Math.max(0, game.effects.overdriveTimer - clampedDt)

  // Rotation imprévisible des effets de portes toutes les 10 secondes
  game.doorRotationTimer -= clampedDt
  if (game.doorRotationTimer <= 0) {
    game.doorRotationTimer = 10.0
    const nextEffects = shuffleEffects()
    game.doors.forEach((d, idx) => {
      d.effect = nextEffects[idx % nextEffects.length]
    })
  }
  for (const d of game.doors) {
    d.cooldown = Math.max(0, d.cooldown - clampedDt)
  }

  // Mouvement joueur (inversé si effet actif, accéléré en Overdrive)
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0)
  if (game.effects.invertControlsTimer > 0) {
    mx = -mx
    my = -my
  }
  const len = Math.hypot(mx, my)
  const speed = game.effects.overdriveTimer > 0 ? 225 : 158
  if (len > 0) {
    mx /= len
    my /= len
    game.player.x += mx * speed * clampedDt
    game.player.y += my * speed * clampedDt
    if (!input.pointerActive) {
      game.player.aimAngle = Math.atan2(my, mx)
    }
  }
  if (input.pointerActive) {
    game.player.aimAngle = Math.atan2(input.mouseY - game.player.y, input.mouseX - game.player.x)
  }

  resolveCircleVsGrid(game.grid, game.player)

  // Déclenchement des portes dynamiques
  for (const door of game.doors) {
    if (door.cooldown > 0) continue
    const dist = Math.hypot(game.player.x - door.x, game.player.y - door.y)
    if (dist < 18) {
      triggerDoor(game, door, audio)
    }
  }

  // Vérification de la sortie du Dédale
  const pCol = Math.floor(game.player.x / TILE_SIZE)
  const pRow = Math.floor(game.player.y / TILE_SIZE)
  if (game.grid[pRow]?.[pCol] === TILE_EXIT) {
    applyScoreDelta(game, 250)
    game.status = 'won'
    game.lastBanner = 'SORTIE ATTEINTE — EXTRACTION RÉUSSIE (+250 PTS)'
    audio?.playJackpot?.()
    return
  }

  // Mise à jour des Bots Patrouilleurs
  for (const bot of game.bots) {
    if (!bot.alive) continue
    const nextX = bot.x + bot.vx * clampedDt
    const nextY = bot.y + bot.vy * clampedDt
    const aheadX = nextX + Math.sign(bot.vx) * (bot.radius + 2)
    const aheadY = nextY + Math.sign(bot.vy) * (bot.radius + 2)
    if (isSolidTile(game.grid, Math.floor(aheadX / TILE_SIZE), Math.floor(aheadY / TILE_SIZE))) {
      bot.vx = -bot.vx
      bot.vy = -bot.vy
    } else {
      bot.x = nextX
      bot.y = nextY
    }

    bot.fireTimer -= clampedDt
    if (bot.fireTimer <= 0) {
      bot.fireTimer = 2.2 + Math.random() * 0.8
      const distToPlayer = Math.hypot(game.player.x - bot.x, game.player.y - bot.y)
      if (distToPlayer < 260) {
        const angle = Math.atan2(game.player.y - bot.y, game.player.x - bot.x)
        game.lasers.push({
          owner: 'bot',
          x: bot.x + Math.cos(angle) * 14,
          y: bot.y + Math.sin(angle) * 14,
          vx: Math.cos(angle) * 235,
          vy: Math.sin(angle) * 235,
          life: 1.8,
          bounced: false,
        })
      }
    }
  }

  // Mise à jour des rayons lasers en place (zéro allocation GC à 60 FPS)
  let writeIdx = 0
  for (let i = 0; i < game.lasers.length; i += 1) {
    const l = game.lasers[i]
    l.life -= clampedDt
    if (l.life <= 0) continue

    const prevX = l.x
    const prevY = l.y
    l.x += l.vx * clampedDt
    l.y += l.vy * clampedDt

    const col = Math.floor(l.x / TILE_SIZE)
    const row = Math.floor(l.y / TILE_SIZE)
    const tile = game.grid[row]?.[col] ?? TILE_WALL

    // Collision mur destructible fissuré -> destruction + raccourci (+50 pts)
    if (tile === TILE_CRACKED && l.owner === 'player') {
      game.grid[row][col] = TILE_FLOOR
      game.wallsDestroyed += 1
      const gained = applyScoreDelta(game, 50)
      game.lastBanner = `MUR FISSURÉ DÉTRUIT · RACCOURCI OUVERT (${gained >= 0 ? `+${gained}` : gained} PTS)`
      game.bannerTimer = 2.2
      audio?.playWallBreak?.()
      spawnParticles(game, (col + 0.5) * TILE_SIZE, (row + 0.5) * TILE_SIZE, '#e6a245', 14)
      continue
    }

    // Collision mur renforcé indestructible -> rebond visuel + pénalité (-25 pts / +2s)
    if (tile === TILE_WALL || tile === TILE_CRACKED) {
      if (l.owner === 'player' && !l.bounced) {
        const prevCol = Math.floor(prevX / TILE_SIZE)
        const hitHorizontal = prevCol !== col
        l.vx = hitHorizontal ? -l.vx : l.vx
        l.vy = hitHorizontal ? l.vy : -l.vy
        l.x = prevX
        l.y = prevY
        l.bounced = true
        l.life = Math.min(l.life, 0.25)

        game.penaltySec += 2.0
        const delta = applyScoreDelta(game, -25)
        game.lastBanner = `RICOCHET SUR MUR RENFORCÉ (${delta} PTS · +2,0 s)`
        game.bannerTimer = 2.0
        spawnParticles(game, prevX, prevY, '#f07b5c', 8)
        game.ricochets.push({
          x1: prevX,
          y1: prevY,
          x2: prevX + l.vx * 0.14,
          y2: prevY + l.vy * 0.14,
          life: 0.22,
        })
        game.lasers[writeIdx] = l
        writeIdx += 1
      }
      continue
    }

    // Laser joueur -> Bot Patrouilleur (+200 pts)
    if (l.owner === 'player') {
      let hitBot = false
      for (const bot of game.bots) {
        if (!bot.alive) continue
        if (Math.hypot(l.x - bot.x, l.y - bot.y) < bot.radius + 5) {
          bot.alive = false
          game.botsEliminated += 1
          const gained = applyScoreDelta(game, 200)
          game.lastBanner = `BOT PATROUILLEUR NEUTRALISÉ (${gained >= 0 ? `+${gained}` : gained} PTS)`
          game.bannerTimer = 2.8
          audio?.playWallBreak?.()
          spawnParticles(game, bot.x, bot.y, '#22d3ee', 18)
          hitBot = true
          break
        }
      }
      if (hitBot) continue
    }

    // Laser bot -> Joueur (-50 pts)
    if (l.owner === 'bot' && game.player.invulnTimer <= 0) {
      if (Math.hypot(l.x - game.player.x, l.y - game.player.y) < game.player.radius + 4) {
        game.player.invulnTimer = 1.2
        const delta = applyScoreDelta(game, -50)
        game.lastBanner = `TOUCHÉ PAR UN BOT (${delta} PTS)`
        game.bannerTimer = 2.2
        spawnParticles(game, game.player.x, game.player.y, '#f07b5c', 12)
        continue
      }
    }

    game.lasers[writeIdx] = l
    writeIdx += 1
  }
  game.lasers.length = writeIdx

  // Compaction en place des flashs de ricochet (0 allocation GC)
  let ricWrite = 0
  for (let i = 0; i < game.ricochets.length; i += 1) {
    const r = game.ricochets[i]
    r.life -= clampedDt
    if (r.life > 0) {
      game.ricochets[ricWrite] = r
      ricWrite += 1
    }
  }
  game.ricochets.length = ricWrite

  // Compaction en place des particules (0 allocation GC)
  let ptWrite = 0
  for (let i = 0; i < game.particles.length; i += 1) {
    const p = game.particles[i]
    p.life -= clampedDt
    if (p.life > 0) {
      p.x += p.vx * clampedDt
      p.y += p.vy * clampedDt
      game.particles[ptWrite] = p
      ptWrite += 1
    }
  }
  game.particles.length = ptWrite
}

export function renderDedaleCanvas(ctx, game) {
  ctx.fillStyle = '#070a12'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Quadrillage discret du sol
  ctx.strokeStyle = 'rgba(237, 231, 220, 0.045)'
  ctx.lineWidth = 1
  for (let c = 0; c <= GRID_COLS; c += 1) {
    ctx.beginPath()
    ctx.moveTo(c * TILE_SIZE, 0)
    ctx.lineTo(c * TILE_SIZE, CANVAS_H)
    ctx.stroke()
  }
  for (let r = 0; r <= GRID_ROWS; r += 1) {
    ctx.beginPath()
    ctx.moveTo(0, r * TILE_SIZE)
    ctx.lineTo(CANVAS_W, r * TILE_SIZE)
    ctx.stroke()
  }

  // Tuiles du dédale
  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let c = 0; c < GRID_COLS; c += 1) {
      const tile = game.grid[r][c]
      const x = c * TILE_SIZE
      const y = r * TILE_SIZE

      if (tile === TILE_WALL) {
        ctx.fillStyle = '#131a29'
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2)
        ctx.strokeStyle = 'rgba(110, 152, 212, 0.28)'
        ctx.strokeRect(x + 1.5, y + 1.5, TILE_SIZE - 3, TILE_SIZE - 3)
      } else if (tile === TILE_CRACKED) {
        ctx.fillStyle = '#231a15'
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4)
        ctx.strokeStyle = '#e6a245'
        ctx.lineWidth = 1.4
        ctx.strokeRect(x + 2.5, y + 2.5, TILE_SIZE - 5, TILE_SIZE - 5)
        // Lignes de fissures diagonales
        ctx.beginPath()
        ctx.moveTo(x + 8, y + 8)
        ctx.lineTo(x + 22, y + 19)
        ctx.lineTo(x + 14, y + 32)
        ctx.moveTo(x + 22, y + 19)
        ctx.lineTo(x + 32, y + 26)
        ctx.stroke()
        ctx.lineWidth = 1
      } else if (tile === TILE_EXIT) {
        ctx.fillStyle = 'rgba(124, 232, 184, 0.2)'
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4)
        ctx.strokeStyle = '#7ce8b8'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6)
        ctx.fillStyle = '#7ce8b8'
        ctx.font = '600 9px "IBM Plex Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillText('SORTIE', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 3)
        ctx.lineWidth = 1
      }
    }
  }

  // Portes dynamiques neutres/trompeuses
  for (const door of game.doors) {
    const x = door.col * TILE_SIZE
    const y = door.row * TILE_SIZE
    ctx.fillStyle = door.cooldown > 0 ? 'rgba(100, 116, 139, 0.16)' : 'rgba(34, 211, 238, 0.14)'
    ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8)
    ctx.strokeStyle = door.cooldown > 0 ? 'rgba(148, 163, 184, 0.4)' : '#22d3ee'
    ctx.strokeRect(x + 4.5, y + 4.5, TILE_SIZE - 9, TILE_SIZE - 9)
    ctx.fillStyle = '#ede7dc'
    ctx.font = '500 9px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText(door.id, door.x, door.y + 3)
  }

  // Ricochets visuels
  for (const r of game.ricochets) {
    ctx.strokeStyle = '#f07b5c'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(r.x1, r.y1)
    ctx.lineTo(r.x2, r.y2)
    ctx.stroke()
  }

  // Bots patrouilleurs
  for (const bot of game.bots) {
    if (!bot.alive) continue
    ctx.fillStyle = '#f07b5c'
    ctx.beginPath()
    ctx.moveTo(bot.x, bot.y - bot.radius)
    ctx.lineTo(bot.x + bot.radius, bot.y)
    ctx.lineTo(bot.x, bot.y + bot.radius)
    ctx.lineTo(bot.x - bot.radius, bot.y)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#ffd0c2'
    ctx.stroke()
  }

  // Ligne de visée laser discrète du joueur
  const p = game.player
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)'
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.moveTo(p.x, p.y)
  ctx.lineTo(p.x + Math.cos(p.aimAngle) * 76, p.y + Math.sin(p.aimAngle) * 76)
  ctx.stroke()
  ctx.setLineDash([])

  // Joueur (halo Overdrive si actif)
  if (game.effects.overdriveTimer > 0) {
    ctx.strokeStyle = '#7ce8b8'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius + 5, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = p.invulnTimer > 0 ? '#f07b5c' : '#22d3ee'
  ctx.beginPath()
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ede7dc'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Lasers actifs
  for (const l of game.lasers) {
    ctx.strokeStyle = l.owner === 'player' ? '#67e8f9' : '#ff6b57'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(l.x, l.y)
    ctx.lineTo(l.x - l.vx * 0.032, l.y - l.vy * 0.032)
    ctx.stroke()
  }

  // Particules
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife)
    ctx.fillStyle = pt.color
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4)
  }
  ctx.globalAlpha = 1
}

// Classement multi-critères persistant dans localStorage
const SEED_SCORES = [
  {
    id: 'seed-archive-2046',
    pseudo: 'ARCHIVE-2046',
    score: 340,
    timeSec: 26.4,
    doorsPassed: 3,
    shots: 9,
  },
]

export function loadLeaderboard() {
  if (typeof window === 'undefined') return SEED_SCORES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return SEED_SCORES
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_SCORES
  } catch {
    return SEED_SCORES
  }
}

export function saveLeaderboardEntry(entry) {
  const current = loadLeaderboard()
  const next = [entry, ...current].slice(0, 20)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota errors in private mode
    }
  }
  return next
}

export function sortLeaderboard(list, sortBy) {
  const copy = [...list]
  switch (sortBy) {
    case 'timeSec':
      return copy.sort((a, b) => a.timeSec - b.timeSec)
    case 'doorsPassed':
      return copy.sort((a, b) => b.doorsPassed - a.doorsPassed)
    case 'shots':
      return copy.sort((a, b) => a.shots - b.shots)
    case 'score':
    default:
      return copy.sort((a, b) => b.score - a.score)
  }
}
