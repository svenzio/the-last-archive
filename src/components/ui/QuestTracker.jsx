import { useEffect, useMemo, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { EXHIBITS } from '../../data/exhibitData'
import { RETRO_EXHIBITS } from '../../data/retroExhibitsData'
import { NORTH_WALL_Z } from '../../constants/museumLayout'
import { playerPose } from '../scene/playerPoseBridge'

// 180° affichés dans la fenêtre de boussole -> 2 px par degré (ruban 3×360° = boucle fluide sans coupure)
const PX_PER_DEG = 2.05
const CARDINAL_POINTS = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE', major: false },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE', major: false },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SO', major: false },
  { deg: 270, label: 'O', major: true },
  { deg: 315, label: 'NO', major: false },
]

// 3 répétitions (-360°, 0°, +360°) pour un défilement continu sans jamais voir les bords
const COMPASS_TICKS = [-360, 0, 360].flatMap((offset) =>
  CARDINAL_POINTS.map((pt) => ({
    key: `${offset + pt.deg}`,
    deg: offset + pt.deg,
    label: pt.label,
    major: pt.major,
  })),
)

const NORTH_PORTAL_POS = [0, NORTH_WALL_Z - 0.2]

function resolveNearestExhibit(list, discoveredIds, px, pz) {
  let best = null
  let bestDist = Infinity
  for (let i = 0; i < list.length; i += 1) {
    const ex = list[i]
    if (discoveredIds.includes(ex.id)) continue
    const d = Math.hypot(ex.position[0] - px, ex.position[2] - pz)
    if (d < bestDist) {
      bestDist = d
      best = ex
    }
  }
  return best || list[0]
}

export function QuestTracker() {
  const [collapsed, setCollapsed] = useState(false)

  const tapeRef = useRef(null)
  const markerRef = useRef(null)
  const headingRef = useRef(null)
  const targetLabelRef = useRef(null)
  const targetDistRef = useRef(null)

  const eraMode = useArchiveStore((state) => state.eraMode)
  const gameMode = useArchiveStore((state) => state.gameMode)
  const discoveredIds = useArchiveStore((state) => state.discoveredIds)
  const quiz1Passed = useArchiveStore((state) => state.quiz1Passed)
  const quiz2Passed = useArchiveStore((state) => state.quiz2Passed)
  const storyCompleted = useArchiveStore((state) => state.storyCompleted)
  const openPortalQuiz = useArchiveStore((state) => state.openPortalQuiz)

  const isRetro2006 = eraMode === '2006'
  const isStory = gameMode === 'story'

  const futureVisited = useMemo(
    () => EXHIBITS.filter((ex) => discoveredIds.includes(ex.id)).length,
    [discoveredIds],
  )
  const retroVisited = useMemo(
    () => RETRO_EXHIBITS.filter((ex) => discoveredIds.includes(ex.id)).length,
    [discoveredIds],
  )

  // Ref stable synchronisée via useEffect (0 accès ref pendant le render, 0 setState dans RAF)
  const goalConfigRef = useRef({
    eraMode,
    discoveredIds,
    quiz1Passed,
    quiz2Passed,
    storyCompleted,
    isStory,
  })
  useEffect(() => {
    goalConfigRef.current = {
      eraMode,
      discoveredIds,
      quiz1Passed,
      quiz2Passed,
      storyCompleted,
      isStory,
    }
  }, [eraMode, discoveredIds, quiz1Passed, quiz2Passed, storyCompleted, isStory])

  // Boussole directionnelle 60 FPS via refs DOM directes (0 setState, 0 allocation objet)
  useEffect(() => {
    let rafId = 0

    const updateCompass = () => {
      const cfg = goalConfigRef.current
      const px = playerPose.x
      const pz = playerPose.z
      const yaw = playerPose.yaw

      // Cap caméra en degrés : 0° = Nord (-Z), 90° = Est (+X), 180° = Sud (+Z), 270° = Ouest (-X)
      const headingDeg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360

      if (tapeRef.current) {
        const shiftX = -headingDeg * PX_PER_DEG
        tapeRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`
      }

      if (headingRef.current) {
        const rounded = Math.round(headingDeg) % 360
        headingRef.current.textContent = `${String(rounded).padStart(3, '0')}°`
      }

      // Détermine la cible dynamique prioritaire
      let tx = NORTH_PORTAL_POS[0]
      let tz = NORTH_PORTAL_POS[1]
      let label = 'PORTAIL NORD'

      if (cfg.eraMode === '2006') {
        const visited2006 = RETRO_EXHIBITS.filter((ex) => cfg.discoveredIds.includes(ex.id)).length
        if (visited2006 < 3) {
          const targetEx = resolveNearestExhibit(RETRO_EXHIBITS, cfg.discoveredIds, px, pz)
          tx = targetEx.position[0]
          tz = targetEx.position[2]
          label = targetEx.title.toUpperCase()
        } else if (!cfg.quiz2Passed) {
          tx = 0
          tz = NORTH_WALL_Z + 3.0
          label = 'QCM 2006 [Q] · RETOUR 2026'
        } else {
          tx = 0
          tz = NORTH_WALL_Z - 0.2
          label = 'SORTIE VERS 2026'
        }
      } else {
        const visited2046 = EXHIBITS.filter((ex) => cfg.discoveredIds.includes(ex.id)).length
        if (visited2046 < 3 && !cfg.quiz1Passed) {
          const targetEx = resolveNearestExhibit(EXHIBITS, cfg.discoveredIds, px, pz)
          tx = targetEx.position[0]
          tz = targetEx.position[2]
          label = targetEx.title.toUpperCase()
        } else if (!cfg.quiz1Passed) {
          tx = NORTH_PORTAL_POS[0]
          tz = NORTH_PORTAL_POS[1]
          label = 'QCM 2046 [Q] · PORTE NORD'
        } else if (!cfg.storyCompleted) {
          tx = NORTH_PORTAL_POS[0]
          tz = NORTH_WALL_Z - 3.5
          label = 'FRANCHIR LA PORTE NORD'
        } else {
          const targetEx = resolveNearestExhibit(EXHIBITS, cfg.discoveredIds, px, pz)
          tx = targetEx.position[0]
          tz = targetEx.position[2]
          label = targetEx.title.toUpperCase()
        }
      }

      const dx = tx - px
      const dz = tz - pz
      const distMeters = Math.max(1, Math.round(Math.hypot(dx, dz)))
      const targetBearingDeg = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360
      const relDeg = ((targetBearingDeg - headingDeg + 540) % 360) - 180
      const clampedRel = Math.max(-60, Math.min(60, relDeg))

      if (markerRef.current) {
        markerRef.current.style.transform = `translate3d(${(clampedRel * PX_PER_DEG).toFixed(1)}px, 0, 0) rotate(45deg)`
        markerRef.current.dataset.offscreen = Math.abs(relDeg) > 58 ? 'true' : 'false'
      }
      if (targetLabelRef.current) {
        targetLabelRef.current.textContent = label
      }
      if (targetDistRef.current) {
        targetDistRef.current.textContent = `${distMeters} m`
      }

      rafId = window.requestAnimationFrame(updateCompass)
    }

    rafId = window.requestAnimationFrame(updateCompass)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  // Tâches guidées du chapitre actif (Mode Histoire uniquement)
  const chapterTasks = isRetro2006
    ? [
        {
          id: 'explore-2006',
          label: `Explorer 3 pièces de 2006 (${Math.min(retroVisited, 3)}/3)`,
          done: retroVisited >= 3,
          action: null,
        },
        {
          id: 'qcm-2006',
          label: 'Réussir le QCM 2006 (80 %) [Q]',
          done: quiz2Passed,
          action: () => openPortalQuiz('2006'),
        },
        {
          id: 'return-2026',
          label: 'Activer le Retour en 2026',
          done: storyCompleted && quiz2Passed,
          action: quiz2Passed ? null : () => openPortalQuiz('2006'),
        },
      ]
    : [
        {
          id: 'explore-2046',
          label: `Explorer 3 œuvres du Futur (${Math.min(futureVisited, 3)}/3)`,
          done: futureVisited >= 3,
          action: null,
        },
        {
          id: 'qcm-2046',
          label: 'Réussir le QCM 2046 (80 %) [Q]',
          done: quiz1Passed,
          action: () => openPortalQuiz('2046'),
        },
        {
          id: 'north-portal',
          label: 'Franchir la Porte Nord',
          done: storyCompleted,
          action: null,
        },
      ]

  const activeTaskIdx = chapterTasks.findIndex((t) => !t.done)

  return (
    <>
      {/* Boussole directionnelle temps réel en haut au centre (0 setState par frame) */}
      <div
        className={`hud-compass ${isRetro2006 ? 'hud-compass--retro2006' : 'hud-compass--2046'}`}
        data-testid="temporal-compass"
        aria-label="Boussole directionnelle vers le prochain objectif"
      >
        <div className="hud-compass__viewport">
          <span className="hud-compass__center-tick" aria-hidden="true" />
          <div ref={tapeRef} className="hud-compass__tape" aria-hidden="true">
            {COMPASS_TICKS.map((tick) => (
              <span
                key={tick.key}
                className={`hud-compass__tick ${tick.major ? 'hud-compass__tick--major' : ''}`}
                style={{ left: `${tick.deg * PX_PER_DEG}px` }}
              >
                {tick.label}
              </span>
            ))}
          </div>
          <span
            ref={markerRef}
            className="hud-compass__marker"
            data-offscreen="false"
            aria-hidden="true"
            title="Direction du prochain objectif"
          />
        </div>
        <div className="hud-compass__readout">
          <span ref={headingRef} className="hud-compass__deg">
            000°
          </span>
          <span className="hud-compass__sep" aria-hidden="true">
            ·
          </span>
          <span ref={targetLabelRef} className="hud-compass__target">
            OBJECTIF
          </span>
          <span ref={targetDistRef} className="hud-compass__dist">
            -- m
          </span>
        </div>
      </div>

      {/* Panneau discret et repliable de tâches guidées en haut à gauche (Mode Histoire) */}
      {isStory && (
        <aside
          className={`quest-tracker ${isRetro2006 ? 'quest-tracker--retro2006' : 'quest-tracker--2046'} ${collapsed ? 'quest-tracker--collapsed' : ''}`}
          data-testid="quest-tracker"
          aria-label="Suivi des tâches guidées"
        >
          <button
            type="button"
            className="quest-tracker__toggle"
            onClick={(e) => {
              e.stopPropagation()
              setCollapsed((prev) => !prev)
            }}
            aria-expanded={!collapsed}
          >
            <span className="quest-tracker__heading">
              {isRetro2006 ? 'CHAPITRE 2 — 2006' : 'CHAPITRE 1 — 2046'}
            </span>
            <span className="quest-tracker__chevron" aria-hidden="true">
              {collapsed ? '▸' : '▾'}
            </span>
          </button>

          {!collapsed && (
            <ol className="quest-tracker__list">
              {chapterTasks.map((task, idx) => {
                const isActive = idx === activeTaskIdx
                return (
                  <li
                    key={task.id}
                    className={`quest-tracker__item ${
                      task.done
                        ? 'quest-tracker__item--done'
                        : isActive
                          ? 'quest-tracker__item--active'
                          : ''
                    }`}
                  >
                    <span className="quest-tracker__box" aria-hidden="true">
                      {task.done ? '✓' : ''}
                    </span>
                    {task.action && !task.done ? (
                      <button
                        type="button"
                        className="quest-tracker__link"
                        onClick={(e) => {
                          e.stopPropagation()
                          task.action()
                        }}
                      >
                        {task.label}
                      </button>
                    ) : (
                      <span className="quest-tracker__text">{task.label}</span>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </aside>
      )}
    </>
  )
}
