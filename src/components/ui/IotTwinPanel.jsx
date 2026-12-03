import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  SENSOR_IDENTITY,
  createInitialTelemetry,
  injectTemporalAnomaly,
  recalibrateChronoPulse,
  stepTelemetry,
} from '../../iot/chronoPulseSim'

function Sparkline({ data, unit, strokeColor, label, minFloor = 0 }) {
  const width = 280
  const height = 66
  const pad = 6
  const rawMin = Math.min(...data, minFloor)
  const rawMax = Math.max(...data, rawMin + 1)
  const span = rawMax - rawMin || 1

  const points = data
    .map((val, idx) => {
      const x = pad + (idx / Math.max(1, data.length - 1)) * (width - pad * 2)
      const y = height - pad - ((val - rawMin) / span) * (height - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const latest = data[data.length - 1]

  return (
    <div className="iot-chart">
      <div className="iot-chart__head">
        <span className="iot-chart__label">{label}</span>
        <span className="iot-chart__value" style={{ color: strokeColor }}>
          {latest} {unit}
        </span>
      </div>
      <svg
        className="iot-chart__svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${label}: ${latest} ${unit}`}
      >
        <line x1={pad} y1={pad} x2={width - pad} y2={pad} className="iot-chart__grid" />
        <line
          x1={pad}
          y1={height / 2}
          x2={width - pad}
          y2={height / 2}
          className="iot-chart__grid"
        />
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          className="iot-chart__grid"
        />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />
      </svg>
      <div className="iot-chart__scale">
        <span>MIN {rawMin.toFixed(1)} {unit}</span>
        <span>MAX {rawMax.toFixed(1)} {unit}</span>
      </div>
    </div>
  )
}

export function IotTwinPanel() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const isIotOpen = useArchiveStore((state) => state.isIotOpen)
  const setIotOpen = useArchiveStore((state) => state.setIotOpen)
  const discoveredCount = useArchiveStore((state) => state.discoveredIds.length)

  const [ecoMode, setEcoMode] = useState(false)
  const [telemetry, setTelemetry] = useState(() => createInitialTelemetry(discoveredCount, false))

  // Synchronise ouverture/fermeture native du <dialog>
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

  // Échantillonnage temps réel 1 Hz uniquement lorsque le panneau jumeau numérique est ouvert
  useEffect(() => {
    if (!isIotOpen) return undefined

    const interval = setInterval(() => {
      const currentCount = useArchiveStore.getState().discoveredIds.length
      setTelemetry((prev) => stepTelemetry(prev, { discoveredCount: currentCount, ecoMode }))
    }, 1000)

    return () => clearInterval(interval)
  }, [isIotOpen, ecoMode])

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

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setIotOpen(false)
  }

  const handleToggleEco = () => {
    const nextEco = !ecoMode
    setEcoMode(nextEco)
    const currentCount = useArchiveStore.getState().discoveredIds.length
    setTelemetry((prev) => stepTelemetry(prev, { discoveredCount: currentCount, ecoMode: nextEco }))
  }

  const handleSimulateAnomaly = () => {
    setTelemetry((prev) => injectTemporalAnomaly(prev))
  }

  const handleRecalibrate = () => {
    const currentCount = useArchiveStore.getState().discoveredIds.length
    setTelemetry((prev) => recalibrateChronoPulse(prev, currentCount, ecoMode))
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog iot-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isIotOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header iot-header">
            <div className="iot-header__top">
              <span className="archive-tag">
                DÉFI myDiL LILLE // JUMEAU NUMÉRIQUE IoT · {SENSOR_IDENTITY.id}
              </span>
              <span className={`iot-status iot-status--${telemetry.status.code}`}>
                {telemetry.status.label}
              </span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              {SENSOR_IDENTITY.name}
            </h1>
            <p className="archive-sheet__subtitle">
              {SENSOR_IDENTITY.role} · {SENSOR_IDENTITY.location}
            </p>
          </header>

          <div className="archive-sheet__body iot-body">
            {/* Grille de 6 mesures IoT temps réel couplées à l'état du musée */}
            <dl className="iot-kpi-grid">
              <div className="iot-kpi">
                <dt>DÉRIVE TEMPORELLE</dt>
                <dd className="iot-kpi__val">{telemetry.temporalDriftNs.toFixed(2)} ns/s</dd>
              </div>
              <div className="iot-kpi">
                <dt>STABILITÉ MÉMORIELLE</dt>
                <dd className="iot-kpi__val">{telemetry.memoryStabilityPct} %</dd>
              </div>
              <div className="iot-kpi">
                <dt>PUISSANCE GALERIE</dt>
                <dd className="iot-kpi__val">
                  {telemetry.powerWatts.toFixed(1)} W
                  <span className="iot-kpi__sub"> · {telemetry.co2GramsPerHour} gCO₂e/h</span>
                </dd>
              </div>
              <div className="iot-kpi">
                <dt>CLIMAT VERRIÈRE</dt>
                <dd className="iot-kpi__val">
                  {telemetry.tempC.toFixed(1)} °C · {telemetry.humidityPct.toFixed(1)} % HR
                </dd>
              </div>
              <div className="iot-kpi">
                <dt>FLUX HOLOGRAPHIQUE</dt>
                <dd className="iot-kpi__val">{telemetry.fluxLumens} lm</dd>
              </div>
              <div className="iot-kpi">
                <dt>CONDUITS ACTIFS</dt>
                <dd className="iot-kpi__val">
                  {discoveredCount} / 5{' '}
                  <span className="iot-kpi__sub">({ecoMode ? 'MODE ÉCO' : 'NOMINAL'})</span>
                </dd>
              </div>
            </dl>

            {/* Courbes SVG temps réel (0 dépendance externe) */}
            <div className="iot-charts-grid">
              <Sparkline
                data={telemetry.driftHistory}
                unit="ns/s"
                strokeColor={telemetry.status.code === 'alert' ? '#f07b5c' : '#22d3ee'}
                label="DÉRIVE TEMPORELLE (24 s)"
              />
              <Sparkline
                data={telemetry.powerHistory}
                unit="W"
                strokeColor="#7ce8b8"
                label="CONSOMMATION GALERIE (24 s)"
                minFloor={20}
              />
            </div>

            {/* Commandes interactives du Jumeau Numérique */}
            <div className="iot-controls-bar">
              <button type="button" className="index-read-btn" onClick={handleSimulateAnomaly}>
                Simuler anomalie
              </button>
              <button type="button" className="index-read-btn" onClick={handleRecalibrate}>
                Recalibrer capteur
              </button>
              <button
                type="button"
                className={`index-read-btn ${ecoMode ? 'iot-btn--active' : ''}`}
                onClick={handleToggleEco}
                aria-pressed={ecoMode}
              >
                {ecoMode ? 'Mode Éco : Actif' : 'Activer Mode Éco'}
              </button>
            </div>

            {/* Journal télémétrique horodaté */}
            <div className="iot-log-box">
              <span className="archive-section-label">
                JOURNAL TÉLÉMÉTRIQUE ({SENSOR_IDENTITY.frequencyLabel})
              </span>
              <ul className="iot-log-list">
                {telemetry.logs.map((entry) => (
                  <li key={entry.id} className={`iot-log-item iot-log-item--${entry.level}`}>
                    <span className="iot-log-item__time">[{entry.time}]</span>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">TOUCHE T OU ÉCHAP POUR REPRENDRE LA VISITE</span>
            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn" autoFocus>
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
