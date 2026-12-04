import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import {
  MAZE_CANVAS_H,
  MAZE_CANVAS_W,
  createLaserMazeGame,
  fireMazeLaser,
  loadLaserLeaderboard,
  renderLaserMazeCanvas,
  saveLaserScore,
  sortLaserLeaderboard,
  stepLaserMazeGame,
} from '../../utils/laserMazeEngine'

const GAME_MODES = [
  { id: 'solo', label: 'SOLO 60 s (+2 BOTS)' },
  { id: 'versus', label: '2 JOUEURS LOCAL' },
  { id: 'spectator', label: 'VUE VISITEUR (IA)' },
]

const LEADERBOARD_TABS = [
  { id: 'score', label: 'Meilleur Score' },
  { id: 'doors', label: 'Max Portes' },
  { id: 'shots', label: 'Tirs / Clics' },
  { id: 'bestTime', label: 'Temps Sortie' },
]

function buildHud(game) {
  const p1 = game.players[0]
  const p2 = game.players[1] || null
  const alerts = []
  if (p1.effects.overdriveTimer > 0) alerts.push(`OVERDRIVE ×2 (${p1.effects.overdriveTimer.toFixed(1)}s)`)
  if (p1.effects.invertControlsTimer > 0) alerts.push(`CMD INVERSÉES (${p1.effects.invertControlsTimer.toFixed(1)}s)`)
  if (p1.effects.invertPointsPending) alerts.push('PTS INVERSÉS')
  if (p1.effects.tripleBounceTimer > 0) alerts.push(`TIR TRIPLE (${p1.effects.tripleBounceTimer.toFixed(1)}s)`)
  if (p1.effects.speedBoostTimer > 0) alerts.push(`BOOST VITESSE (${p1.effects.speedBoostTimer.toFixed(1)}s)`)

  return {
    mode: game.mode,
    status: game.status,
    timeLeft: game.timeLeftSec,
    mutationIn: game.doorMutationTimer,
    p1Score: p1.score,
    p2Score: p2 ? p2.score : null,
    doors: p1.doorsPassed,
    shots: p1.shots,
    wallsBroken: p1.wallsBroken,
    banner: game.banner,
    winnerText: game.winnerText,
    alerts,
  }
}

export function LaserMazeModal() {
  const dialogRef = useRef(null)
  const canvasRef = useRef(null)
  const gameRef = useRef(createLaserMazeGame('solo', 'RIP Tiago'))
  const savedEndRef = useRef(false)
  const inputsRef = useRef({
    p1Up: false,
    p1Down: false,
    p1Left: false,
    p1Right: false,
    p2Up: false,
    p2Down: false,
    p2Left: false,
    p2Right: false,
    mouseX: 0,
    mouseY: 0,
    pointerActive: false,
  })
  const titleId = useId()

  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const isMuted = useArchiveStore((state) => state.isMuted)
  const toggleMute = useArchiveStore((state) => state.toggleMute)
  const setLasergameOpen = useArchiveStore((state) => state.setLasergameOpen)

  const [mode, setMode] = useState('solo')
  const [pseudo, setPseudo] = useState('RIP Tiago')
  const [lbTab, setLbTab] = useState('score')
  const [leaderboard, setLeaderboard] = useState(() => loadLaserLeaderboard())
  const [hud, setHud] = useState(() => buildHud(createLaserMazeGame('solo', 'RIP Tiago')))

  const sortedLeaderboard = useMemo(
    () => sortLaserLeaderboard(leaderboard, lbTab).slice(0, 5),
    [leaderboard, lbTab],
  )

  const restartWithMode = useCallback(
    (nextMode, nextPseudo = pseudo) => {
      savedEndRef.current = false
      const fresh = createLaserMazeGame(nextMode, nextPseudo)
      gameRef.current = fresh
      setMode(nextMode)
      setHud(buildHud(fresh))
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) renderLaserMazeCanvas(ctx, fresh)
    },
    [pseudo],
  )

  // Synchronise <dialog> + bande-son synthwave Web Audio (coupée immédiatement à la fermeture)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isLasergameOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
      soundEngine.startLaserMusic()
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) renderLaserMazeCanvas(ctx, gameRef.current)
    } else {
      soundEngine.stopLaserMusic()
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [isLasergameOpen])

  useEffect(() => {
    return () => {
      soundEngine.stopLaserMusic()
    }
  }, [])

  // Boucle 2D Canvas 60 FPS active uniquement lorsque la modale LaserGame est ouverte
  useEffect(() => {
    if (!isLasergameOpen) return undefined

    let rafId = 0
    let lastTs = performance.now()
    let lastHudSync = 0

    const sfxCallbacks = {
      onShot: () => soundEngine.playLaserShot(),
      onWallBreak: () => soundEngine.playWallBreak(),
      onRicochet: () => soundEngine.playLaserRicochet(),
      onDoor: (kind) => soundEngine.playLaserDoorWacky(kind),
      onWin: () => soundEngine.playJackpot(),
    }

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000))
      lastTs = now
      const game = gameRef.current

      if (game.status === 'playing') {
        stepLaserMazeGame(game, inputsRef.current, dt, sfxCallbacks)
        if (game.status === 'ended' && !savedEndRef.current) {
          savedEndRef.current = true
          const p1 = game.players[0]
          const nextLb = saveLaserScore({
            pseudo: game.mode === 'spectator' ? 'IA Visiteur' : pseudo,
            mode: game.mode,
            score: p1.score,
            doors: p1.doorsPassed,
            shots: p1.shots,
            exitTime: p1.exitTime,
          })
          setLeaderboard(nextLb)
          setHud(buildHud(game))
        }
      }

      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) {
        renderLaserMazeCanvas(ctx, game)
      }

      if (now - lastHudSync >= 140) {
        lastHudSync = now
        setHud(buildHud(game))
      }

      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [isLasergameOpen, pseudo])

  // Commandes clavier : Solo (ZQSD/Flèches + Espace), 2J Versus (J1 ZQSD+Espace / J2 Flèches+Entrée)
  useEffect(() => {
    if (!isLasergameOpen) return undefined

    const handleKey = (event, isDown) => {
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }
      const inp = inputsRef.current
      const currentMode = gameRef.current.mode
      const k = typeof event.key === 'string' ? event.key.toLowerCase() : ''

      if (event.code === 'KeyW' || k === 'z' || k === 'w') inp.p1Up = isDown
      if (event.code === 'KeyS' || k === 's') inp.p1Down = isDown
      if (event.code === 'KeyA' || k === 'q' || k === 'a') inp.p1Left = isDown
      if (event.code === 'KeyD' || k === 'd') inp.p1Right = isDown

      if (currentMode === 'versus') {
        if (event.code === 'ArrowUp') {
          event.preventDefault()
          inp.p2Up = isDown
        }
        if (event.code === 'ArrowDown') {
          event.preventDefault()
          inp.p2Down = isDown
        }
        if (event.code === 'ArrowLeft') {
          event.preventDefault()
          inp.p2Left = isDown
        }
        if (event.code === 'ArrowRight') {
          event.preventDefault()
          inp.p2Right = isDown
        }
        if (isDown && event.code === 'Enter') {
          event.preventDefault()
          fireMazeLaser(gameRef.current, 1, { onShot: () => soundEngine.playLaserShot() })
        }
      } else {
        if (event.code === 'ArrowUp') {
          event.preventDefault()
          inp.p1Up = isDown
        }
        if (event.code === 'ArrowDown') {
          event.preventDefault()
          inp.p1Down = isDown
        }
        if (event.code === 'ArrowLeft') {
          event.preventDefault()
          inp.p1Left = isDown
        }
        if (event.code === 'ArrowRight') {
          event.preventDefault()
          inp.p1Right = isDown
        }
      }

      if (isDown && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault()
        if (currentMode !== 'spectator') {
          fireMazeLaser(gameRef.current, 0, { onShot: () => soundEngine.playLaserShot() })
        }
      }
    }

    const onKeyDown = (e) => handleKey(e, true)
    const onKeyUp = (e) => handleKey(e, false)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [isLasergameOpen])

  // Fallback progressif light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const onPointerDown = (event) => {
      pressedOutside = isOutside(event)
    }
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  const handleCanvasMove = (event) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    inputsRef.current.mouseX = ((event.clientX - rect.left) / rect.width) * MAZE_CANVAS_W
    inputsRef.current.mouseY = ((event.clientY - rect.top) / rect.height) * MAZE_CANVAS_H
    inputsRef.current.pointerActive = true
  }

  const handleCanvasClick = (event) => {
    handleCanvasMove(event)
    if (gameRef.current.mode !== 'spectator') {
      fireMazeLaser(gameRef.current, 0, { onShot: () => soundEngine.playLaserShot() })
    }
  }

  const handleClose = () => {
    soundEngine.stopLaserMusic()
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setLasergameOpen(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog dedale-dialog lasermaze-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      data-testid="laser-maze-dialog"
    >
      {isLasergameOpen && (
        <section className="archive-sheet lasermaze-sheet">
          <header className="archive-sheet__header lasermaze-header">
            <div className="lasermaze-header__top">
              <div>
                <span className="archive-tag">
                  DÉFI LASERGAME-EVOLUTION // MINI-JEU NÉON 2D · 100 % OFFLINE
                </span>
                <h1 id={titleId} className="archive-sheet__title lasermaze-title">
                  DÉDALE EMAGRESAL OF ZE NIGHT
                </h1>
              </div>

              <div className="lasermaze-mode-group" role="group" aria-label="Modes de jeu Dédale">
                {GAME_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`btn-laser-mode-${m.id}`}
                    aria-pressed={mode === m.id}
                    className={`frugal-lang-btn ${mode === m.id ? 'frugal-lang-btn--active' : ''}`}
                    onClick={() => restartWithMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bandeau stats live + effets actifs */}
            <div className="lasermaze-hud-bar">
              <span>
                CHRONO : <strong>{hud.timeLeft.toFixed(1)} s</strong>
              </span>
              <span>
                {hud.mode === 'versus' ? (
                  <>
                    J1 : <strong className="laser-cyan">{hud.p1Score}</strong> · J2 :{' '}
                    <strong className="laser-magenta">{hud.p2Score ?? 0}</strong>
                  </>
                ) : (
                  <>
                    SCORE : <strong className="laser-gold">{hud.p1Score} pts</strong>
                  </>
                )}
              </span>
              <span>
                PORTES : <strong>{hud.doors}</strong> · TIRS : <strong>{hud.shots}</strong>
              </span>
              <span>
                MUTATION : <strong>{hud.mutationIn.toFixed(1)} s</strong>
              </span>
              <button type="button" className="frugal-lang-btn" onClick={toggleMute}>
                {isMuted ? 'SON : OFF' : 'SYNTHWAVE : ON'}
              </button>
            </div>

            <div className="lasermaze-banner" role="status">
              <span>{hud.status === 'ended' ? hud.winnerText : hud.banner}</span>
              {hud.alerts.length > 0 && (
                <div className="lasermaze-alert-tags">
                  {hud.alerts.map((tag) => (
                    <span key={tag} className="lasermaze-alert-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </header>

          <div className="archive-sheet__body lasermaze-body">
            {/* Arène 2D Canvas 19×13 + Mini-Radar */}
            <div className="lasermaze-arena-wrap">
              <canvas
                ref={canvasRef}
                width={MAZE_CANVAS_W}
                height={MAZE_CANVAS_H}
                className="lasermaze-canvas"
                data-testid="laser-maze-canvas"
                onMouseMove={handleCanvasMove}
                onClick={handleCanvasClick}
              />
            </div>

            {/* Panneau latéral Pseudo + Multi-Classements localStorage + Règles rapides */}
            <aside className="lasermaze-sidebar">
              <div className="lasermaze-pseudo-box">
                <label className="archive-section-label" htmlFor="laser-pseudo-input">
                  PSEUDO JOUEUR
                </label>
                <div className="lasermaze-pseudo-row">
                  <input
                    id="laser-pseudo-input"
                    type="text"
                    className="frugal-input lasermaze-pseudo-input"
                    value={pseudo}
                    maxLength={18}
                    onChange={(e) => setPseudo(e.target.value)}
                  />
                  <button
                    type="button"
                    className="index-read-btn"
                    onClick={() => restartWithMode(mode, pseudo)}
                  >
                    Rejouer
                  </button>
                </div>
              </div>

              <div className="lasermaze-rules-mini">
                <span className="archive-section-label">RÈGLES RAPIDES</span>
                <ul>
                  <li>
                    <strong>Murs fissurés or :</strong> tir = raccourci <strong>+4 s / +100 pts</strong>
                  </li>
                  <li>
                    <strong>Mur indestructible :</strong> ricochet <strong>-2 s</strong>
                  </li>
                  <li>
                    <strong>3 portes &lt; 10 s :</strong> <strong>OVERDRIVE ×2</strong>
                  </li>
                  <li>
                    <strong>2J :</strong> J1 ZQSD+Espace · J2 Flèches+Entrée
                  </li>
                </ul>
              </div>

              <div className="lasermaze-lb-box" data-testid="laser-leaderboard">
                <span className="archive-section-label">CLASSEMENTS MULTI-CRITÈRES</span>
                <div className="lasermaze-lb-tabs" role="tablist">
                  {LEADERBOARD_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={lbTab === tab.id}
                      className={`lasermaze-lb-tab ${lbTab === tab.id ? 'lasermaze-lb-tab--active' : ''}`}
                      onClick={() => setLbTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <ol className="lasermaze-lb-list">
                  {sortedLeaderboard.map((row, idx) => (
                    <li key={row.id} className="lasermaze-lb-row">
                      <span className="lasermaze-lb-rank">#{idx + 1}</span>
                      <span className="lasermaze-lb-name">{row.pseudo}</span>
                      <strong className="lasermaze-lb-val">
                        {lbTab === 'doors'
                          ? `${row.doors} p.`
                          : lbTab === 'shots'
                            ? `${row.shots} tirs`
                            : lbTab === 'bestTime'
                              ? row.exitTime != null
                                ? `${row.exitTime} s`
                                : '—'
                              : `${row.score} pts`}
                      </strong>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              CLIC / ESPACE : TIR LASER · TOUCHE [L] OU ÉCHAP POUR FERMER · +0 DRAW CALL WEBGL
            </span>
            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn">
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
