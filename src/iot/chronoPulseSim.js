// Jumeau Numérique IoT — CHRONO-PULSE 2046 (Défi myDiL Lille)
// Simulation physique crédible 100 % locale (0 € strict, zéro cloud)

export const SENSOR_IDENTITY = {
  id: 'CP-2046-VERRIERE-01',
  name: 'CHRONO-PULSE 2046',
  role: 'Capteur de stabilité temporelle & environnementale installé sous la verrière',
  location: 'Verrière Centrale · Altitude +5,90 m · Secteur 01',
  frequencyLabel: 'ÉCHANTILLONNAGE 1 Hz · LOCAL',
}

const HISTORY_LEN = 24

function formatTime() {
  const d = new Date()
  return d.toTimeString().slice(0, 8)
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

function computeBaseline(discoveredCount, ecoMode) {
  const stability = Math.min(100, 20 + discoveredCount * 16)
  // Dérive temporelle forte à 20 % (~14.5 ns/s), quasi nulle à 100 % (~0.45 ns/s)
  const baseDrift = Number((0.45 + ((100 - stability) / 80) * 14.0).toFixed(2))
  // Consommation frugale de la galerie holographique (en Watts)
  const rawPower = 41.5 + discoveredCount * 3.1 + (discoveredCount >= 5 ? 4.2 : 0)
  const basePower = Number((ecoMode ? rawPower * 0.74 : rawPower).toFixed(1))
  const fluxLumens = Math.round(
    (ecoMode ? 0.8 : 1) * (310 + discoveredCount * 52 + (discoveredCount >= 5 ? 115 : 0)),
  )
  return { stability, baseDrift, basePower, fluxLumens }
}

function deriveStatus(driftNs, anomalyOffset) {
  if (anomalyOffset > 2.5 || driftNs > 10.5) {
    return { code: 'alert', label: 'DÉRIVE CRITIQUE' }
  }
  if (driftNs > 2.2) {
    return { code: 'stabilizing', label: 'STABILISATION' }
  }
  return { code: 'nominal', label: 'NOMINAL · SYNCHRONISÉ' }
}

export function createInitialTelemetry(discoveredCount = 0, ecoMode = false) {
  const { stability, baseDrift, basePower, fluxLumens } = computeBaseline(discoveredCount, ecoMode)
  const driftHistory = Array.from({ length: HISTORY_LEN }, (_, idx) => {
    const wave = Math.sin(idx * 0.55) * 0.35
    return Number(Math.max(0.2, baseDrift + wave).toFixed(2))
  })
  const powerHistory = Array.from({ length: HISTORY_LEN }, (_, idx) => {
    const wave = Math.cos(idx * 0.45) * 0.8
    return Number(Math.max(18, basePower + wave).toFixed(1))
  })
  const currentDrift = driftHistory[HISTORY_LEN - 1]
  const currentPower = powerHistory[HISTORY_LEN - 1]

  return {
    tick: 0,
    anomalyOffset: 0,
    temporalDriftNs: currentDrift,
    memoryStabilityPct: stability,
    powerWatts: currentPower,
    co2GramsPerHour: Number((currentPower * 0.052).toFixed(2)),
    tempC: 19.2,
    humidityPct: 44.1,
    fluxLumens,
    activeConduits: discoveredCount,
    status: deriveStatus(currentDrift, 0),
    driftHistory,
    powerHistory,
    logs: [
      {
        id: 'init-1',
        time: formatTime(),
        level: 'info',
        text: 'Télémétrie CHRONO-PULSE 2046 initialisée (mode local 1 Hz).',
      },
      {
        id: 'init-2',
        time: formatTime(),
        level: stability >= 100 ? 'ok' : 'warn',
        text:
          stability >= 100
            ? 'Flux temporel stabilisé à 100 % · Sanctuaire synchronisé.'
            : `Dérive mémorielle détectée (${stability} % de stabilité).`,
      },
    ],
  }
}

export function stepTelemetry(prev, { discoveredCount, ecoMode }) {
  const nextTick = prev.tick + 1
  const { stability, baseDrift, basePower, fluxLumens } = computeBaseline(discoveredCount, ecoMode)

  // Décroissance naturelle d'une anomalie injectée
  const nextAnomaly = prev.anomalyOffset > 0.15 ? prev.anomalyOffset * 0.72 : 0

  // Légères fluctuations physiques réalistes (bruit capteur maîtrisé)
  const driftNoise = (Math.sin(nextTick * 1.3) * 0.25 + (Math.random() - 0.5) * 0.35)
  const nextDrift = Number(clamp(baseDrift + nextAnomaly + driftNoise, 0.2, 32).toFixed(2))

  const powerNoise = Math.cos(nextTick * 0.9) * 0.6 + (Math.random() - 0.5) * 0.7
  const anomalyPower = nextAnomaly > 0.5 ? nextAnomaly * 0.45 : 0
  const nextPower = Number(clamp(basePower + anomalyPower + powerNoise, 18, 95).toFixed(1))

  const nextTemp = Number(
    clamp(prev.tempC + (19.2 - prev.tempC) * 0.2 + (Math.random() - 0.5) * 0.08, 18.6, 20.4).toFixed(
      2,
    ),
  )
  const nextHumidity = Number(
    clamp(
      prev.humidityPct + (44.0 - prev.humidityPct) * 0.2 + (Math.random() - 0.5) * 0.22,
      41.0,
      48.0,
    ).toFixed(1),
  )

  const nextStatus = deriveStatus(nextDrift, nextAnomaly)
  const nextLogs = [...prev.logs]

  if (discoveredCount !== prev.activeConduits) {
    nextLogs.unshift({
      id: `conduit-${nextTick}-${discoveredCount}`,
      time: formatTime(),
      level: 'ok',
      text: `Conduit énergétique #${discoveredCount} activé · Stabilité ${stability} %.`,
    })
  }

  return {
    ...prev,
    tick: nextTick,
    anomalyOffset: nextAnomaly,
    temporalDriftNs: nextDrift,
    memoryStabilityPct: stability,
    powerWatts: nextPower,
    co2GramsPerHour: Number((nextPower * 0.052).toFixed(2)),
    tempC: nextTemp,
    humidityPct: nextHumidity,
    fluxLumens,
    activeConduits: discoveredCount,
    status: nextStatus,
    driftHistory: [...prev.driftHistory.slice(1), nextDrift],
    powerHistory: [...prev.powerHistory.slice(1), nextPower],
    logs: nextLogs.slice(0, 6),
  }
}

export function injectTemporalAnomaly(prev) {
  const boostedOffset = Math.min(18, prev.anomalyOffset + 11.5)
  const nextDrift = Number((prev.temporalDriftNs + 11.5).toFixed(2))
  const nextPower = Number((prev.powerWatts + 5.2).toFixed(1))

  return {
    ...prev,
    anomalyOffset: boostedOffset,
    temporalDriftNs: nextDrift,
    powerWatts: nextPower,
    co2GramsPerHour: Number((nextPower * 0.052).toFixed(2)),
    status: deriveStatus(nextDrift, boostedOffset),
    driftHistory: [...prev.driftHistory.slice(1), nextDrift],
    powerHistory: [...prev.powerHistory.slice(1), nextPower],
    logs: [
      {
        id: `anom-${Date.now()}`,
        time: formatTime(),
        level: 'warn',
        text: 'Pic d’anomalie temporelle injecté (+11,5 ns/s) · Compensation active.',
      },
      ...prev.logs,
    ].slice(0, 6),
  }
}

export function recalibrateChronoPulse(prev, discoveredCount, ecoMode) {
  const { stability, baseDrift, basePower, fluxLumens } = computeBaseline(discoveredCount, ecoMode)
  return {
    ...prev,
    anomalyOffset: 0,
    temporalDriftNs: baseDrift,
    memoryStabilityPct: stability,
    powerWatts: basePower,
    co2GramsPerHour: Number((basePower * 0.052).toFixed(2)),
    fluxLumens,
    status: deriveStatus(baseDrift, 0),
    driftHistory: [...prev.driftHistory.slice(1), baseDrift],
    powerHistory: [...prev.powerHistory.slice(1), basePower],
    logs: [
      {
        id: `cal-${Date.now()}`,
        time: formatTime(),
        level: 'ok',
        text: `Recalibrage capteur exécuté · Dérive ramenée à ${baseDrift} ns/s.`,
      },
      ...prev.logs,
    ].slice(0, 6),
  }
}
