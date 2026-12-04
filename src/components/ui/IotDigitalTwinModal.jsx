import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { soundEngine } from '../../audio/soundEngine'
import {
  CHRONO_NODE_IDENTITY,
  IOT_SENSORS,
  createInitialIotState,
  simulateThresholdBreach,
  stepIotSimulation,
} from '../../utils/iotSimulator'

// Graphique multi-courbes SVG temps réel normalisé par rapport au seuil d'alerte (ligne rouge pointillée à 100 %)
function MultiCurveChart({ history }) {
  const width = 560
  const height = 166
  const padL = 36
  const padR = 14
  const padT = 14
  const padB = 20
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  // Échelle verticale commune : 0 % -> 130 % du seuil d'alerte (ligne pointillée critique à 100 %)
  const maxRatio = 1.32
  const thresholdY = padT + (1 - 1.0 / maxRatio) * plotH

  const buildPolyline = (sensor) => {
    const arr = history[sensor.key] || []
    if (arr.length === 0) return ''
    return arr
      .map((val, idx) => {
        const x = padL + (idx / Math.max(1, arr.length - 1)) * plotW
        const ratio = Math.max(0.05, Math.min(maxRatio, val / sensor.threshold))
        const y = padT + (1 - ratio / maxRatio) * plotH
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }

  return (
    <div className="iot-multichart">
      <div className="iot-multichart__head">
        <span className="archive-section-label">
          COURBES MULTI-CAPTEURS EN DIRECT (% DU SEUIL CRITIQUE)
        </span>
        <div className="iot-multichart__legend">
          {IOT_SENSORS.map((s) => (
            <span key={s.key} className="iot-legend-item">
              <i style={{ backgroundColor: s.color }} aria-hidden="true" />
              {s.shortLabel}
            </span>
          ))}
        </div>
      </div>

      <svg
        className="iot-multichart__svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Graphique temps réel des 4 capteurs Chrono-Node S1 avec ligne de seuil critique"
      >
        {/* Grille horizontale */}
        {[0.25, 0.5, 0.75, 1.0].map((r) => {
          const y = padT + (1 - r / maxRatio) * plotH
          return (
            <g key={r}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={r === 1.0 ? 'rgba(248, 113, 113, 0.85)' : 'rgba(237, 231, 220, 0.12)'}
                strokeWidth={r === 1.0 ? '1.4' : '1'}
                strokeDasharray={r === 1.0 ? '5 4' : undefined}
              />
              <text
                x={padL - 5}
                y={y + 3}
                textAnchor="end"
                fill={r === 1.0 ? '#fca5a5' : '#94a3b8'}
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {Math.round(r * 100)}%
              </text>
            </g>
          )
        })}

        <text
          x={width - padR - 4}
          y={thresholdY - 4}
          textAnchor="end"
          fill="#fca5a5"
          fontSize="8"
          fontFamily="IBM Plex Mono, monospace"
        >
          SEUIL ALERTE (100 %)
        </text>

        {/* 4 courbes physiques continues */}
        {IOT_SENSORS.map((sensor) => (
          <polyline
            key={sensor.key}
            fill="none"
            stroke={sensor.color}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={buildPolyline(sensor)}
          />
        ))}
      </svg>
    </div>
  )
}

// Schéma visuel du boîtier physique CHRONO-NODE S1 avec LED d'état pulsante (Nominal / Alerte / Régulation)
function HardwareNodeSchematic({ status, mitigationActive, values }) {
  const ledColor =
    status === 'alert' ? '#ef4444' : status === 'recovering' ? '#38bdf8' : '#22c55e'
  const ledLabel =
    status === 'alert'
      ? 'LED ALARME CRITIQUE'
      : status === 'recovering'
        ? 'LED RÉGULATION AUTO'
        : 'LED NOMINAL OK'

  return (
    <div
      className={`iot-hardware-box iot-hardware-box--${status}`}
      data-testid="iot-hardware-schematic"
    >
      <div className="iot-hardware-box__head">
        <span className="archive-section-label">BOÎTIER CHRONO-NODE S1 (myDiL EPSI)</span>
        <span className="iot-led-pill" style={{ color: ledColor }}>
          <span
            className={`iot-led-dot iot-led-dot--${status}`}
            style={{ backgroundColor: ledColor }}
            aria-hidden="true"
          />
          {ledLabel}
        </span>
      </div>

      <svg
        className="iot-hardware-svg"
        viewBox="0 0 260 118"
        role="img"
        aria-label={`Schéma du boîtier Chrono-Node S1 — ${ledLabel}`}
      >
        {/* Châssis aluminium brossé DIN-rail */}
        <rect x="8" y="10" width="244" height="98" rx="10" fill="#111926" stroke={ledColor} strokeWidth="1.6" />
        <rect x="16" y="18" width="228" height="82" rx="6" fill="#0b111b" stroke="rgba(237,231,220,0.16)" strokeWidth="1" />

        {/* Aérations capteurs BME688 / SCD41 */}
        {[28, 36, 44, 52].map((y) => (
          <line key={y} x1="26" y1={y} x2="54" y2={y} stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        ))}
        <text x="40" y="72" textAnchor="middle" fill="#94a3b8" fontSize="6.5" fontFamily="IBM Plex Mono, monospace">
          SCD41/BME
        </text>

        {/* Écran OLED intégré du boîtier */}
        <rect x="66" y="25" width="124" height="52" rx="4" fill="#06141e" stroke="#38bdf8" strokeWidth="1" />
        <text x="74" y="40" fill="#7dd3fc" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
          CHRONO-NODE S1
        </text>
        <text x="74" y="54" fill="#f8fafc" fontSize="8" fontFamily="IBM Plex Mono, monospace">
          {values.temperature.toFixed(1)}°C · {values.humidity.toFixed(0)}%HR
        </text>
        <text x="74" y="68" fill={ledColor} fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
          {values.co2}ppm · {values.power.toFixed(1)}kW
        </text>

        {/* LED matérielle d'état + Relais ventilation / éclairage */}
        <circle cx="216" cy="36" r="7" fill={ledColor} opacity="0.26" />
        <circle cx="216" cy="36" r="4.2" fill={ledColor} />
        <text x="216" y="52" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontFamily="IBM Plex Mono, monospace">
          STATUS
        </text>

        <rect
          x="198"
          y="60"
          width="36"
          height="14"
          rx="3"
          fill={mitigationActive ? 'rgba(56, 189, 248, 0.28)' : 'rgba(148, 163, 184, 0.12)'}
          stroke={mitigationActive ? '#38bdf8' : '#475569'}
        />
        <text x="216" y="70" textAnchor="middle" fill={mitigationActive ? '#e0f2fe' : '#94a3b8'} fontSize="6.5" fontFamily="IBM Plex Mono, monospace">
          {mitigationActive ? 'HVAC ON' : 'VEILLE'}
        </text>

        {/* Bandeau inférieur identification matérielle */}
        <text x="130" y="92" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontFamily="IBM Plex Mono, monospace">
          ESP32-S3 · LoRaWAN · CONSERV. 2006 / SOBRIÉTÉ 2046
        </text>
      </svg>

      {/* Actionneurs automatiques visibles */}
      <div className="iot-actuators" data-testid="iot-actuators">
        <span className={`iot-actuator-pill ${mitigationActive ? 'iot-actuator-pill--on' : ''}`}>
          {mitigationActive
            ? '● VENTILATION & DÉSHUMIDIFICATION D’URGENCE : ACTIVE'
            : '○ Ventilation d’urgence : en veille'}
        </span>
        <span className={`iot-actuator-pill ${mitigationActive ? 'iot-actuator-pill--on' : ''}`}>
          {mitigationActive ? '● MODE ÉCO-ÉCLAIRAGE : ACTIF (-32 %)' : '○ Éclairage galerie : nominal'}
        </span>
      </div>
    </div>
  )
}

export function IotDigitalTwinModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const eraMode = useArchiveStore((state) => state.eraMode)
  const setIotOpen = useArchiveStore((state) => state.setIotOpen)

  const [visitors, setVisitors] = useState(32)
  const [eraContext, setEraContext] = useState(() => (eraMode === '2006' ? '2006' : '2046'))
  const [sim, setSim] = useState(() => createInitialIotState(32, eraMode === '2006' ? '2006' : '2046'))

  const visitorsRef = useRef(visitors)
  const eraContextRef = useRef(eraContext)

  useEffect(() => {
    visitorsRef.current = visitors
  }, [visitors])

  useEffect(() => {
    eraContextRef.current = eraContext
  }, [eraContext])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isIotOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isIotOpen])

  // Simulation physique continue toutes les 500 ms uniquement quand le jumeau numérique est ouvert
  useEffect(() => {
    if (!isIotOpen) return undefined
    const timer = window.setInterval(() => {
      setSim((prev) => {
        const { state: nextState, newlyBreached } = stepIotSimulation(prev, {
          visitors: visitorsRef.current,
          eraContext: eraContextRef.current,
        })
        if (newlyBreached) {
          soundEngine.playIotAlertBeep()
        }
        return nextState
      })
    }, 500)
    return () => window.clearInterval(timer)
  }, [isIotOpen])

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

  const handleSimulateBreach = () => {
    soundEngine.playIotAlertBeep()
    setSim((prev) => simulateThresholdBreach(prev))
  }

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setIotOpen(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className={`archive-dialog iot-dialog iot-twin-dialog ${
        sim.status === 'alert' ? 'iot-twin-dialog--alert' : ''
      }`}
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      data-testid="iot-digital-twin-dialog"
      data-iot-status={sim.status}
    >
      {isIotOpen && (
        <section className="archive-sheet iot-twin-sheet">
          {/* 1. En-tête Identité claire CHRONO-NODE S1 + Bouton Simuler un dépassement */}
          <header className="archive-sheet__header iot-twin-header">
            <div className="iot-twin-header__top">
              <div className="iot-twin-header__id">
                <span className="archive-tag">
                  DÉFI CTRL+ALT+LAB (myDiL EPSI LILLE) // JUMEAU NUMÉRIQUE IoT
                </span>
                <h1 id={titleId} className="archive-sheet__title iot-twin-title">
                  {CHRONO_NODE_IDENTITY.name}
                </h1>
                <p className="iot-twin-subtitle">
                  {CHRONO_NODE_IDENTITY.subtitle} · <strong>{CHRONO_NODE_IDENTITY.location}</strong>
                </p>
              </div>

              <button
                type="button"
                className="iot-breach-btn"
                data-testid="btn-iot-simulate-breach"
                onClick={handleSimulateBreach}
              >
                Simuler un dépassement
              </button>
            </div>

            <p className="iot-twin-purpose">{CHRONO_NODE_IDENTITY.purpose}</p>

            {/* Bandeau critique / régulation automatique visible immédiatement */}
            {sim.status !== 'nominal' && (
              <div
                className={`iot-alert-banner iot-alert-banner--${sim.status}`}
                role="alert"
                data-testid="iot-alert-banner"
              >
                <span className="iot-alert-banner__dot" aria-hidden="true" />
                <span>{sim.alertMessage}</span>
              </div>
            )}

            {/* Contrôles interactifs bonus : Affluence visiteurs (5..120) & Contexte 2006/2046 */}
            <div className="iot-controls-strip">
              <label className="iot-slider-field" htmlFor="iot-visitors-slider">
                <span>
                  AFFLUENCE VISITEURS : <strong>{visitors} pers.</strong>
                </span>
                <input
                  id="iot-visitors-slider"
                  type="range"
                  min={5}
                  max={120}
                  step={1}
                  value={visitors}
                  onChange={(e) => setVisitors(Number(e.target.value))}
                />
              </label>

              <div className="iot-era-toggle" role="group" aria-label="Contexte muséal 2006 ou 2046">
                <span className="iot-era-toggle__label">CONTEXTE :</span>
                <button
                  type="button"
                  className={`frugal-lang-btn ${eraContext === '2006' ? 'frugal-lang-btn--active' : ''}`}
                  aria-pressed={eraContext === '2006'}
                  onClick={() => setEraContext('2006')}
                >
                  2006 (ARCHIVES PHYSIQUES)
                </button>
                <button
                  type="button"
                  className={`frugal-lang-btn ${eraContext === '2046' ? 'frugal-lang-btn--active' : ''}`}
                  aria-pressed={eraContext === '2046'}
                  onClick={() => setEraContext('2046')}
                >
                  2046 (GALERIE SOLARPUNK)
                </button>
              </div>
            </div>
          </header>

          <div className="archive-sheet__body iot-twin-body">
            {/* 2. 4 Cartes capteurs temps réel avec jauges & marqueur de seuil */}
            <div className="iot-sensor-grid">
              {IOT_SENSORS.map((sensor) => {
                const value = sim.values[sensor.key]
                const isBreached = sim.breachedKeys.includes(sensor.key)
                const fillPct = Math.max(
                  4,
                  Math.min(100, ((value - sensor.min) / (sensor.max - sensor.min)) * 100),
                )
                const thresholdPct = ((sensor.threshold - sensor.min) / (sensor.max - sensor.min)) * 100

                return (
                  <article
                    key={sensor.key}
                    className={`iot-sensor-card ${isBreached ? 'iot-sensor-card--alert' : ''}`}
                    data-testid={`iot-card-${sensor.key}`}
                  >
                    <div className="iot-sensor-card__head">
                      <span className="iot-sensor-card__name">{sensor.label}</span>
                      <span
                        className={`iot-sensor-card__badge ${
                          isBreached ? 'iot-sensor-card__badge--alert' : ''
                        }`}
                      >
                        {isBreached ? 'ALERTE' : 'NOMINAL'}
                      </span>
                    </div>
                    <div className="iot-sensor-card__val" style={{ color: isBreached ? '#fca5a5' : sensor.color }}>
                      {value.toFixed(sensor.decimals)} <span>{sensor.unit}</span>
                    </div>
                    <div className="iot-gauge-track" aria-hidden="true">
                      <div
                        className="iot-gauge-fill"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: isBreached ? '#ef4444' : sensor.color,
                        }}
                      />
                      <span className="iot-gauge-thresh" style={{ left: `${thresholdPct}%` }} />
                    </div>
                    <div className="iot-sensor-card__foot">
                      <span>Nominal {sensor.nominal} {sensor.unit}</span>
                      <span>Seuil &gt; {sensor.threshold} {sensor.unit}</span>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* 3. Graphique multi-courbes en direct + Schéma boîtier CHRONO-NODE S1 */}
            <div className="iot-visual-grid">
              <MultiCurveChart history={sim.history} />
              <HardwareNodeSchematic
                status={sim.status}
                mitigationActive={sim.mitigationActive}
                values={sim.values}
              />
            </div>

            {/* 4. Journal d'événements horodaté en direct */}
            <div className="iot-log-box" data-testid="iot-event-log">
              <span className="archive-section-label">
                JOURNAL D&apos;ÉVÉNEMENTS HORODATÉ EN DIRECT ({CHRONO_NODE_IDENTITY.protocol})
              </span>
              <ul className="iot-log-list">
                {sim.logs.slice(0, 4).map((entry) => (
                  <li key={entry.id} className={`iot-log-item iot-log-item--${entry.level}`}>
                    <span className="iot-log-item__time">[{entry.time}]</span>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              ORNSTEIN-UHLENBECK CONTINU 500 MS · TOUCHE [T] OU ÉCHAP POUR FERMER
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
