import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import {
  CANVAS_H,
  CANVAS_W,
  createDedaleGame,
  firePlayerLaser,
  loadLeaderboard,
  renderDedaleCanvas,
  saveLeaderboardEntry,
  sortLeaderboard,
  stepDedaleGame,
} from '../../lasergame/dedaleEngine'

function extractHudSnapshot(game) {
  const activeTags = []
  if (game.effects.overdriveTimer > 0) {
    activeTags.push(`OVERDRIVE x2 (${game.effects.overdriveTimer.toFixed(1)}s)`)
  }
  if (game.effects.tripleLaserTimer > 0) {
    activeTags.push(`TIR TRIPLE (${game.effects.tripleLaserTimer.toFixed(1)}s)`)
  }
  if (game.effects.invertControlsTimer > 0) {
    activeTags.push(`CMD INVERSÉES (${game.effects.invertControlsTimer.toFixed(1)}s)`)
  }
  if (game.effects.invertPointsTimer > 0) {
    activeTags.push(`PTS INVERSÉS (${game.effects.invertPointsTimer.toFixed(1)}s)`)
  }

  return {
    status: game.status,
    score: game.score,
    totalTime: game.elapsedSec + game.penaltySec,
    penaltySec: game.penaltySec,
    doorsPassed: game.doorsPassed,
    shots: game.shots,
    doorRotationTimer: game.doorRotationTimer,
    secretProgress: game.secretProgress,
    banner: game.lastBanner,
    activeTags,
  }
}

export function LasergameModal() {
  const dialogRef = useRef(null)
  const canvasRef = useRef(null)
  const gameRef = useRef(createDedaleGame('RIP Tiago'))
  const savedRunRef = useRef(false)
  const inputRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    mouseX: 0,
    mouseY: 0,
    pointerActive: false,
  })
  const titleId = useId()

  const isLasergameOpen = useArchiveStore((state) => state.isLasergameOpen)
  const setLasergameOpen = useArchiveStore((state) => state.setLasergameOpen)

  const [phase, setPhase] = useState('ready') // 'ready' | 'playing' | 'won'
  const [pseudo, setPseudo] = useState('RIP Tiago')
  const [sortBy, setSortBy] = useState('score')
  const [leaderboard, setLeaderboard] = useState(() => loadLeaderboard())
  const [hud, setHud] = useState(() => extractHudSnapshot(createDedaleGame('RIP Tiago')))

  // Synchronise ouverture/fermeture native du <dialog>
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isLasergameOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) {
        renderDedaleCanvas(ctx, gameRef.current)
      }
    } else if (dialog.open) {
      dialog.close()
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

  const startNewRun = useCallback(() => {
    const cleanPseudo = pseudo.trim() || 'RIP Tiago'
    gameRef.current = createDedaleGame(cleanPseudo)
    savedRunRef.current = false
    inputRef.current.up = false
    inputRef.current.down = false
    inputRef.current.left = false
    inputRef.current.right = false
    setHud(extractHudSnapshot(gameRef.current))
    setPhase('playing')
    soundEngine.playChipClick()
  }, [pseudo])

  // Clavier dédié au Dédale (ZQSD / WASD / Flèches + Espace tir laser)
  useEffect(() => {
    if (!isLasergameOpen || phase !== 'playing') return undefined

    const setMoveKey = (code, pressed) => {
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.up = pressed
      else if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.down = pressed
      else if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = pressed
      else if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = pressed
    }

    const onKeyDown = (event) => {
      if (event.target instanceof HTMLInputElement) return
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault()
        firePlayerLaser(gameRef.current, soundEngine)
        return
      }
      if (
        event.code === 'ArrowUp' ||
        event.code === 'ArrowDown' ||
        event.code === 'ArrowLeft' ||
        event.code === 'ArrowRight'
      ) {
        event.preventDefault()
      }
      setMoveKey(event.code, true)
    }

    const onKeyUp = (event) => {
      setMoveKey(event.code, false)
    }

    const onBlur = () => {
      inputRef.current.up = false
      inputRef.current.down = false
      inputRef.current.left = false
      inputRef.current.right = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [isLasergameOpen, phase])

  // Boucle 60 FPS Canvas 2D (RAF pur, synchronisation HUD à 10 Hz pour zéro surcharge React)
  useEffect(() => {
    if (!isLasergameOpen) return undefined

    let rafId = 0
    let lastTime = performance.now()
    let hudAccumulator = 0

    const loop = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const game = gameRef.current
      if (phase === 'playing' && game.status === 'playing') {
        stepDedaleGame(game, inputRef.current, dt, soundEngine)

        if (game.status === 'won' && !savedRunRef.current) {
          savedRunRef.current = true
          const totalTime = Number((game.elapsedSec + game.penaltySec).toFixed(1))
          const nextBoard = saveLeaderboardEntry({
            id: `run-${Date.now()}`,
            pseudo: game.pseudo,
            score: game.score,
            timeSec: totalTime,
            doorsPassed: game.doorsPassed,
            shots: game.shots,
          })
          setLeaderboard(nextBoard)
          setHud(extractHudSnapshot(game))
          setPhase('won')
        }
      }

      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) {
        renderDedaleCanvas(ctx, game)
      }

      hudAccumulator += dt
      if (hudAccumulator >= 0.1 && phase === 'playing') {
        hudAccumulator = 0
        setHud(extractHudSnapshot(game))
      }

      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [isLasergameOpen, phase])

  const handleCanvasPointerMove = (event) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = CANVAS_W / rect.width
    const scaleY = CANVAS_H / rect.height
    inputRef.current.mouseX = (event.clientX - rect.left) * scaleX
    inputRef.current.mouseY = (event.clientY - rect.top) * scaleY
    inputRef.current.pointerActive = true
  }

  const handleCanvasClick = (event) => {
    if (phase !== 'playing') return
    handleCanvasPointerMove(event)
    firePlayerLaser(gameRef.current, soundEngine)
  }

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setLasergameOpen(false)
  }

  const sortedBoard = useMemo(() => sortLeaderboard(leaderboard, sortBy), [leaderboard, sortBy])

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog dedale-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isLasergameOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header dedale-header">
            <div className="dedale-header__top">
              <span className="archive-tag">
                DÉFI LASERGAME-EVOLUTION // DÉDALE EMAGRESAL OF ZE NIGHT
              </span>
              <span className="dedale-mutation-badge">
                MUTATION PORTES : {hud.doorRotationTimer.toFixed(1)} s
              </span>
            </div>

            <div className="dedale-title-row">
              <h1 id={titleId} className="archive-sheet__title">
                DÉDALE TEMPOREL
              </h1>

              <div className="dedale-pseudo-bar">
                <label htmlFor="dedale-pseudo" className="dedale-pseudo-label">
                  PSEUDO
                </label>
                <input
                  id="dedale-pseudo"
                  type="text"
                  maxLength={20}
                  className="dedale-pseudo-input"
                  value={pseudo}
                  onChange={(e) => setPseudo(e.target.value)}
                />
                <button type="button" className="archive-close-btn" onClick={startNewRun}>
                  {phase === 'ready' ? 'Lancer la partie' : 'Rejouer'}
                </button>
              </div>
            </div>

            {/* Bandeau HUD de partie */}
            <div className="dedale-hud-strip">
              <span>SCORE : {hud.score}</span>
              <span>
                CHRONO : {hud.totalTime.toFixed(1)} s
                {hud.penaltySec > 0 ? ` (+${hud.penaltySec.toFixed(0)}s)` : ''}
              </span>
              <span>PORTES : {hud.doorsPassed}</span>
              <span>TIRS : {hud.shots}</span>
              <span>SÉQUENCE : {hud.secretProgress} / 3</span>
            </div>
          </header>

          <div className="archive-sheet__body dedale-body">
            {/* Effets actifs + bandeau de retour événementiel */}
            <div className="dedale-status-bar">
              <span className="dedale-status-bar__msg">{hud.banner}</span>
              {hud.activeTags.length > 0 && (
                <div className="dedale-effect-tags">
                  {hud.activeTags.map((tag) => (
                    <span key={tag} className="dedale-effect-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Canvas 2D 60 FPS + légende compacte */}
            <div className="dedale-canvas-wrap">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                className="dedale-canvas"
                onMouseMove={handleCanvasPointerMove}
                onClick={handleCanvasClick}
              />

              {phase === 'ready' && (
                <div className="dedale-canvas-overlay">
                  <p className="dedale-overlay-text">
                    ZQSD / Flèches : déplacement · Clic / Espace : tir laser · Murs fissurés ambre :
                    destructibles (+50) · Murs renforcés : ricochet (-25 / +2s) · Portes P-01..04 :
                    effets imprévisibles (rotation 10 s) · Bots rouges : +200 pts.
                  </p>
                  <button
                    type="button"
                    className="intro-enter-btn"
                    onClick={startNewRun}
                    autoFocus
                  >
                    LANCER LA PARTIE
                  </button>
                </div>
              )}

              {phase === 'won' && (
                <div className="dedale-canvas-overlay">
                  <span className="epilogue-tag">SORTIE ATTEINTE · SCORE ENREGISTRÉ</span>
                  <p className="dedale-overlay-score">
                    {hud.score} PTS · {hud.totalTime.toFixed(1)} s · {hud.doorsPassed} PORTES ·{' '}
                    {hud.shots} TIRS
                  </p>
                  <button type="button" className="intro-enter-btn" onClick={startNewRun} autoFocus>
                    REJOUER
                  </button>
                </div>
              )}
            </div>

            {/* Classement multi-critères persistant (localStorage) */}
            <div className="dedale-leaderboard">
              <div className="dedale-leaderboard__head">
                <span className="archive-section-label">CLASSEMENT MULTI-CRITÈRES (LOCAL)</span>
                <div className="dedale-sort-group" role="group" aria-label="Trier le classement">
                  {[
                    { key: 'score', label: 'Score' },
                    { key: 'timeSec', label: 'Temps' },
                    { key: 'doorsPassed', label: 'Portes' },
                    { key: 'shots', label: 'Tirs' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`frugal-lang-btn ${sortBy === opt.key ? 'frugal-lang-btn--active' : ''}`}
                      onClick={() => setSortBy(opt.key)}
                      aria-pressed={sortBy === opt.key}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <table className="dedale-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>PSEUDO</th>
                    <th>SCORE</th>
                    <th>TEMPS</th>
                    <th>PORTES</th>
                    <th>TIRS</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedBoard.slice(0, 5).map((row, idx) => (
                    <tr key={row.id}>
                      <td>0{idx + 1}</td>
                      <td>{row.pseudo}</td>
                      <td>{row.score}</td>
                      <td>{row.timeSec.toFixed(1)} s</td>
                      <td>{row.doorsPassed}</td>
                      <td>{row.shots}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              ZQSD / FLÈCHES · CLIC / ESPACE : LASER · TOUCHE L OU ÉCHAP POUR FERMER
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
