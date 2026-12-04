// Simulateur physique continu du Jumeau Numérique « CHRONO-NODE S1 » (Défi CTRL+ALT+LAB · myDiL EPSI Lille)
// Processus d'Ornstein-Uhlenbeck (retour à l'équilibre + inertie thermique) + cycles doux d'affluence (0 Math.random() chaotique)

export const CHRONO_NODE_IDENTITY = {
  name: 'CHRONO-NODE S1',
  subtitle: 'Boîtier IoT de conservation patrimoniale & sobriété énergétique — prototype myDiL EPSI Lille',
  location: 'Grande Nef Centrale — Musée The Last Archive (Lille)',
  purpose:
    'Protège en temps réel les archives physiques 2006 (supports magnétiques et papier sensibles à l’humidité) et régule l’empreinte énergétique des installations 2046 selon l’affluence des visiteurs.',
  protocol: 'MQTT / LoRaWAN simulé · 2 Hz (500 ms) · 100 % Offline',
}

export const IOT_SENSORS = [
  {
    key: 'temperature',
    label: 'Température Nef',
    shortLabel: 'TEMP',
    unit: '°C',
    nominal: 20.2,
    threshold: 24.5,
    min: 16.0,
    max: 30.0,
    color: '#f59e0b',
    decimals: 1,
    riskNote: 'Dilatation des supports et surchauffe des projecteurs',
  },
  {
    key: 'humidity',
    label: 'Hygrométrie',
    shortLabel: 'HR',
    unit: '% HR',
    nominal: 48.0,
    threshold: 62.0,
    min: 30.0,
    max: 78.0,
    color: '#38bdf8',
    decimals: 1,
    riskNote: 'Risque critique de dégradation des archives papier/magnétiques 2006',
  },
  {
    key: 'co2',
    label: 'CO₂ Visiteurs',
    shortLabel: 'CO₂',
    unit: 'ppm',
    nominal: 520,
    threshold: 1000,
    min: 380,
    max: 1550,
    color: '#a78bfa',
    decimals: 0,
    riskNote: 'Qualité d’air dégradée et condensation dans la Grande Nef',
  },
  {
    key: 'power',
    label: 'Puissance Galerie',
    shortLabel: 'PWR',
    unit: 'kW',
    nominal: 3.4,
    threshold: 6.0,
    min: 1.5,
    max: 8.5,
    color: '#34d399',
    decimals: 2,
    riskNote: 'Pic énergétique sur les hologrammes 2046 et l’éclairage',
  },
]

const MAX_HISTORY = 36

function formatClock(date = new Date()) {
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

// Bruit gaussien borné (Box-Muller) pour les fluctuations thermiques naturelles d'Ornstein-Uhlenbeck
function gaussianNoise(seed) {
  const u1 = Math.max(1e-6, (Math.sin(seed * 12.9898 + 4.1414) * 43758.5453) % 1)
  const u2 = Math.max(1e-6, (Math.sin(seed * 78.233 + 1.618) * 43758.5453) % 1)
  const a = Math.abs(u1) || 0.5
  const b = Math.abs(u2) || 0.5
  return Math.max(-2.1, Math.min(2.1, Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b)))
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function computeEquilibrium(visitors, eraContext, mitigationActive, tick) {
  const crowdRatio = clamp((visitors - 5) / 115, 0, 1) // 5..120 visiteurs
  const cycleWave = Math.sin(tick * 0.14) * 0.5 + Math.cos(tick * 0.06) * 0.5
  const is2006 = eraContext === '2006'

  let tempTarget = 19.7 + crowdRatio * 2.9 + (is2006 ? 0.45 : -0.15) + cycleWave * 0.25
  let humTarget = 46.5 + crowdRatio * 9.5 + (is2006 ? 2.4 : -1.0) + cycleWave * 0.8
  let co2Target = 465 + crowdRatio * 430 + cycleWave * 18
  let pwrTarget = (is2006 ? 3.1 : 3.55) + crowdRatio * 1.65 + cycleWave * 0.12

  if (mitigationActive) {
    // Ventilation & Déshumidification d'Urgence + Mode Éco-Éclairage ramènent progressivement sous les seuils
    tempTarget = Math.min(tempTarget, 19.8)
    humTarget = Math.min(humTarget, 46.0)
    co2Target = Math.min(co2Target, 490)
    pwrTarget = Math.min(pwrTarget, 2.75)
  }

  return {
    temperature: tempTarget,
    humidity: humTarget,
    co2: co2Target,
    power: pwrTarget,
  }
}

function evaluateBreaches(values) {
  const breached = []
  for (const sensor of IOT_SENSORS) {
    if (values[sensor.key] > sensor.threshold) {
      breached.push(sensor)
    }
  }
  return breached
}

export function createInitialIotState(visitors = 28, eraContext = '2046') {
  const baseEq = computeEquilibrium(visitors, eraContext, false, 0)
  const history = {
    temperature: [],
    humidity: [],
    co2: [],
    power: [],
  }

  let cur = {
    temperature: 20.2,
    humidity: 48.0,
    co2: 520,
    power: 3.4,
  }

  // Pré-remplit 24 points fluides pour un graphique immédiatement vivant à l'ouverture
  for (let t = 0; t < 24; t += 1) {
    const eq = computeEquilibrium(visitors, eraContext, false, t)
    cur = {
      temperature: Number((cur.temperature + 0.18 * (eq.temperature - cur.temperature) + gaussianNoise(t + 1.1) * 0.07).toFixed(2)),
      humidity: Number((cur.humidity + 0.16 * (eq.humidity - cur.humidity) + gaussianNoise(t + 3.7) * 0.24).toFixed(2)),
      co2: Math.round(cur.co2 + 0.17 * (eq.co2 - cur.co2) + gaussianNoise(t + 7.3) * 6),
      power: Number((cur.power + 0.2 * (eq.power - cur.power) + gaussianNoise(t + 11.9) * 0.04).toFixed(2)),
    }
    history.temperature.push(cur.temperature)
    history.humidity.push(cur.humidity)
    history.co2.push(cur.co2)
    history.power.push(cur.power)
  }

  return {
    tick: 24,
    visitors,
    eraContext,
    values: cur,
    history,
    status: 'nominal', // 'nominal' | 'alert' | 'recovering'
    mitigationActive: false,
    breachedKeys: [],
    alertMessage: '',
    breachCounter: 0,
    recoveryHoldTicks: 0,
    logs: [
      {
        id: 'init-1',
        time: formatClock(),
        level: 'ok',
        text: `CHRONO-NODE S1 connecté (Grande Nef Lille) — 4 capteurs nominaux (${baseEq.temperature.toFixed(1)} °C · ${Math.round(baseEq.humidity)} % HR).`,
      },
    ],
  }
}

export function stepIotSimulation(prev, { visitors, eraContext }) {
  const nextTick = prev.tick + 1
  const dt = 0.5 // 500 ms
  const eq = computeEquilibrium(visitors, eraContext, prev.mitigationActive, nextTick)

  // Inertie physique d'Ornstein-Uhlenbeck (plus rapide si mitigation d'urgence active)
  const thetaTemp = prev.mitigationActive ? 0.34 : 0.14
  const thetaHum = prev.mitigationActive ? 0.32 : 0.12
  const thetaCo2 = prev.mitigationActive ? 0.36 : 0.15
  const thetaPwr = prev.mitigationActive ? 0.42 : 0.18

  const nextValues = {
    temperature: Number(
      clamp(
        prev.values.temperature +
          thetaTemp * (eq.temperature - prev.values.temperature) * dt +
          gaussianNoise(nextTick * 1.13) * 0.075,
        16.0,
        30.0,
      ).toFixed(2),
    ),
    humidity: Number(
      clamp(
        prev.values.humidity +
          thetaHum * (eq.humidity - prev.values.humidity) * dt +
          gaussianNoise(nextTick * 1.71 + 4) * 0.28,
        30.0,
        78.0,
      ).toFixed(2),
    ),
    co2: Math.round(
      clamp(
        prev.values.co2 +
          thetaCo2 * (eq.co2 - prev.values.co2) * dt +
          gaussianNoise(nextTick * 2.31 + 9) * 7.5,
        380,
        1550,
      ),
    ),
    power: Number(
      clamp(
        prev.values.power +
          thetaPwr * (eq.power - prev.values.power) * dt +
          gaussianNoise(nextTick * 2.97 + 15) * 0.045,
        1.5,
        8.5,
      ).toFixed(2),
    ),
  }

  const nextHistory = {
    temperature: [...prev.history.temperature, nextValues.temperature].slice(-MAX_HISTORY),
    humidity: [...prev.history.humidity, nextValues.humidity].slice(-MAX_HISTORY),
    co2: [...prev.history.co2, nextValues.co2].slice(-MAX_HISTORY),
    power: [...prev.history.power, nextValues.power].slice(-MAX_HISTORY),
  }

  const breachedSensors = evaluateBreaches(nextValues)
  const breachedKeys = breachedSensors.map((s) => s.key)
  let nextMitigation = prev.mitigationActive
  let nextStatus = prev.status
  let nextAlertMessage = prev.alertMessage
  let nextRecoveryHold = prev.recoveryHoldTicks
  let nextLogs = prev.logs
  let newlyBreached = false

  if (breachedSensors.length > 0) {
    const primary = breachedSensors[0]
    nextStatus = 'alert'
    nextRecoveryHold = 0
    nextAlertMessage = `ALERTE SEUIL DÉPASSÉ — ${primary.label} (${nextValues[primary.key].toFixed(primary.decimals)} ${primary.unit} > ${primary.threshold} ${primary.unit}) : ${primary.riskNote}.`

    if (!prev.mitigationActive) {
      newlyBreached = true
      nextMitigation = true
      nextLogs = [
        {
          id: `act-${nextTick}`,
          time: formatClock(),
          level: 'action',
          text: 'Action corrective auto : Ventilation & Déshumidification d’Urgence + Mode Éco-Éclairage activés.',
        },
        {
          id: `alert-${nextTick}`,
          time: formatClock(),
          level: 'alert',
          text: nextAlertMessage,
        },
        ...prev.logs,
      ].slice(0, 12)
    }
  } else if (prev.mitigationActive) {
    // Tous les capteurs sont repassés sous le seuil : phase de stabilisation puis « Retour à la normale »
    nextRecoveryHold = prev.recoveryHoldTicks + 1
    if (nextRecoveryHold >= 3) {
      nextMitigation = false
      nextStatus = 'nominal'
      nextAlertMessage = ''
      nextRecoveryHold = 0
      nextLogs = [
        {
          id: `norm-${nextTick}`,
          time: formatClock(),
          level: 'ok',
          text: 'Retour à la normale — Seuils de conservation 2006/2046 restaurés, régulation d’urgence mise en veille.',
        },
        ...prev.logs,
      ].slice(0, 12)
    } else {
      nextStatus = 'recovering'
      nextAlertMessage =
        'Régulation automatique active : stabilisation des capteurs sous les seuils critiques...'
    }
  } else {
    nextStatus = 'nominal'
    nextAlertMessage = ''
  }

  return {
    state: {
      ...prev,
      tick: nextTick,
      visitors,
      eraContext,
      values: nextValues,
      history: nextHistory,
      status: nextStatus,
      mitigationActive: nextMitigation,
      breachedKeys,
      alertMessage: nextAlertMessage,
      recoveryHoldTicks: nextRecoveryHold,
      logs: nextLogs,
    },
    newlyBreached,
  }
}

export function simulateThresholdBreach(prev) {
  const nextTick = prev.tick + 1
  const modeIndex = prev.breachCounter % 2
  const is2006 = prev.eraContext === '2006'

  // Injecte un pic physique réaliste au-dessus des seuils (Hygrométrie + CO2 en 2006, ou Température + Puissance en 2046)
  const spikedValues =
    is2006 || modeIndex === 0
      ? {
          temperature: Math.max(prev.values.temperature, 25.6),
          humidity: Math.max(prev.values.humidity, 68.4),
          co2: Math.max(prev.values.co2, 1185),
          power: Math.max(prev.values.power, 5.4),
        }
      : {
          temperature: Math.max(prev.values.temperature, 26.2),
          humidity: Math.max(prev.values.humidity, 63.8),
          co2: Math.max(prev.values.co2, 1120),
          power: Math.max(prev.values.power, 6.85),
        }

  const nextHistory = {
    temperature: [...prev.history.temperature, spikedValues.temperature].slice(-MAX_HISTORY),
    humidity: [...prev.history.humidity, spikedValues.humidity].slice(-MAX_HISTORY),
    co2: [...prev.history.co2, spikedValues.co2].slice(-MAX_HISTORY),
    power: [...prev.history.power, spikedValues.power].slice(-MAX_HISTORY),
  }

  const breachedSensors = evaluateBreaches(spikedValues)
  const primary = breachedSensors[0] || IOT_SENSORS[1]
  const alertText = `ALERTE CRITIQUE — ${primary.label} (${spikedValues[primary.key].toFixed(primary.decimals)} ${primary.unit} > seuil ${primary.threshold} ${primary.unit}) · ${breachedSensors.length} capteur(s) en dépassement !`

  return {
    ...prev,
    tick: nextTick,
    breachCounter: prev.breachCounter + 1,
    values: spikedValues,
    history: nextHistory,
    status: 'alert',
    mitigationActive: true,
    breachedKeys: breachedSensors.map((s) => s.key),
    alertMessage: alertText,
    recoveryHoldTicks: 0,
    logs: [
      {
        id: `auto-${nextTick}`,
        time: formatClock(),
        level: 'action',
        text: 'Auto-régulation déclenchée : Ventilation & Déshumidification d’Urgence + Mode Éco-Éclairage.',
      },
      {
        id: `sim-${nextTick}`,
        time: formatClock(),
        level: 'alert',
        text: alertText,
      },
      ...prev.logs,
    ].slice(0, 12),
  }
}
