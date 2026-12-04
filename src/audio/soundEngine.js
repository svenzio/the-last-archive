// Moteur audio hybride Open Source (vrais fichiers public/audio/*.mp3 via fetch + decodeAudioData
// + fallback Web Audio API procédural silencieux si un fichier est absent, 0 € strict)

const AUDIO_FILES = {
  drone: 'cinematic-drone.mp3',
  typingGlitch: 'typing-glitch.mp3',
  timeWarp: 'time-warp.mp3',
  holoOpen: 'holo-open.mp3',
  footstep: 'footstep.mp3',
  heartbeatRiser: 'heartbeat-riser.mp3',
  cinemaBraam: 'cinema-braam.mp3',
  solarSwell: 'solar-swell.mp3',
  glassShatter: 'glass-shatter.mp3',
  awakeningChime: 'awakening-chime.mp3',
  bedSheetsRustle: 'bed-sheets-rustle.mp3',
  alarm2046: 'alarm-2046.mp3',
  shockTinnitus: 'shock-tinnitus.mp3',
  faintThud: 'faint-thud.mp3',
  rewind2006: 'rewind-2006.mp3',
  lofi2006Room: 'lofi-2006-room.mp3',
  city2046Ambience: 'city-2046-ambience.mp3',
  voiceWakeup: 'voice-wakeup.mp3',
  voiceShock2046: 'voice-shock-2046.mp3',
  voiceFaint: 'voice-faint.mp3',
}

function resolveAudioUrl(filename) {
  const base = import.meta.env?.BASE_URL || './'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  return `${normalizedBase}audio/${filename}`
}

class ProceduralSoundEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.ambientStarted = false
    this.muted = false
    this.ambientNodes = []
    this.cinematicNodes = []
    this.cinematicBusGain = null
    this.cinematicGain = null
    this.cinematicSessionId = 0
    this.cityAmbienceGain = null
    this.cityAmbienceFilter = null
    this.cityAmbienceBaseVol = 0.36
    this.cityAmbienceMuffled = false
    this.exteriorGain = null
    this.exteriorNodes = []
    this.exteriorActiveEra = null
    this.galleryAmbienceKey = 'none'
    this.galleryMasterGain = null
    this.gallery2046Gain = null
    this.gallery2006Gain = null
    this.galleryNodes = []
    this.stepNoiseBuffer = null
    this.stepSide = 1
    this.activeVoiceCount = 0
    this.alarmNodes = []
    this.alarmTimer = null
    this.laserMusicTimer = null
    this.laserMusicStep = 0
    this.completeTimer = null
    this.activeOneShotGains = new Set()
    this.buffers = new Map()
    this.loadingPromises = new Map()
    this.preloaded = false
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 1.0, this.ctx.currentTime)
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    if (!this.preloaded) {
      this.preloaded = true
      this.preloadAudioBuffers()
    }
    return this.ctx
  }

  loadBuffer(key) {
    if (this.buffers.has(key)) return Promise.resolve(this.buffers.get(key))
    if (this.loadingPromises.has(key)) return this.loadingPromises.get(key)

    const filename = AUDIO_FILES[key]
    if (!filename || typeof fetch !== 'function') return Promise.resolve(null)

    const ctx = this.ctx
    if (!ctx) return Promise.resolve(null)

    const promise = fetch(resolveAudioUrl(filename))
      .then((res) => (res && res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr.slice(0)) : null))
      .then((decoded) => {
        if (decoded) {
          this.buffers.set(key, decoded)
        }
        return decoded
      })
      .catch(() => null)

    this.loadingPromises.set(key, promise)
    return promise
  }

  preloadAudioBuffers() {
    Object.keys(AUDIO_FILES).forEach((key) => {
      this.loadBuffer(key)
    })
  }

  _ensureCinematicBus() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return null
    if (!this.cinematicBusGain) {
      this.cinematicBusGain = ctx.createGain()
      this.cinematicBusGain.gain.setValueAtTime(this.muted ? 0.0001 : 1.0, ctx.currentTime)
      this.cinematicBusGain.connect(this.masterGain)
    }
    return this.cinematicBusGain
  }

  _playDecodedBuffer(
    key,
    { volume = 0.5, loop = false, playbackRate = 1.0, fadeIn = 0.015, trackCinematic = false } = {},
  ) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return null
    const buffer = this.buffers.get(key)
    if (!buffer) return null

    try {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = loop
      source.playbackRate.setValueAtTime(playbackRate, ctx.currentTime)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + Math.max(0.008, fadeIn))

      const dest = trackCinematic ? this._ensureCinematicBus() || this.masterGain : this.masterGain
      source.connect(gain)
      gain.connect(dest)
      source.start(ctx.currentTime)

      if (trackCinematic) {
        this.cinematicNodes.push(source, gain)
      } else {
        this.activeOneShotGains.add(gain)
        source.onended = () => {
          this.activeOneShotGains.delete(gain)
        }
      }
      return { source, gain }
    } catch {
      return null
    }
  }

  // Joue un MP3 cinéma immédiatement s'il est décodé, sinon le charge puis le lance si la même session cinéma est toujours active
  _playCinematicTrack(key, options, fallbackFn) {
    const played = this._playDecodedBuffer(key, { ...options, trackCinematic: true })
    if (played) return played

    const sessionAtCall = this.cinematicSessionId
    this.loadBuffer(key).then((decoded) => {
      if (decoded && this.cinematicSessionId === sessionAtCall && this.cinematicBusGain) {
        this._playDecodedBuffer(key, { ...options, trackCinematic: true })
      }
    })
    if (fallbackFn) fallbackFn()
    return null
  }

  resume() {
    const ctx = this._ensureContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    return ctx
  }

  start() {
    const ctx = this._ensureContext()
    if (!ctx || this.ambientStarted) return

    const now = ctx.currentTime

    // Filtre passe-bas profond pour une nappe spatiale douce et chaleureuse
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.setValueAtTime(195, now)
    lowpass.Q.setValueAtTime(1.1, now)

    // Volume de la nappe avec fondu d'entrée progressif (zéro clic audio)
    const droneGain = ctx.createGain()
    droneGain.gain.setValueAtTime(0.0001, now)
    droneGain.gain.linearRampToValueAtTime(0.085, now + 2.2)

    // LFO lent qui fait respirer la fréquence de coupure du filtre
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(0.065, now)
    lfoGain.gain.setValueAtTime(55, now)
    lfo.connect(lfoGain)
    lfoGain.connect(lowpass.frequency)

    // Trois oscillateurs basse fréquence légèrement désaccordés (La1 / Mi2 / La2)
    const voices = [
      { type: 'sine', freq: 55.0, gain: 0.55 },
      { type: 'triangle', freq: 82.41, gain: 0.22 },
      { type: 'sine', freq: 110.28, gain: 0.18 },
    ]

    voices.forEach(({ type, freq, gain }) => {
      const osc = ctx.createOscillator()
      const vGain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      vGain.gain.setValueAtTime(gain, now)
      osc.connect(vGain)
      vGain.connect(lowpass)
      osc.start(now)
      this.ambientNodes.push(osc, vGain)
    })

    lowpass.connect(droneGain)
    droneGain.connect(this.masterGain)
    lfo.start(now)

    this.ambientNodes.push(lfo, lfoGain, lowpass, droneGain)
    this.ambientStarted = true
  }

  playTimeWarp(trackCinematic = false) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    if (trackCinematic) {
      this._playCinematicTrack('timeWarp', { volume: 0.46, fadeIn: 0.06 })
      return
    }
    if (this._playDecodedBuffer('timeWarp', { volume: 0.44, trackCinematic: false })) {
      return
    }

    const now = ctx.currentTime
    const duration = 4.9

    // Filtre passe-bande glissant pour évoquer le saut temporel 2046 -> 2026
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.setValueAtTime(3.2, now)
    filter.frequency.setValueAtTime(1040, now)
    filter.frequency.exponentialRampToValueAtTime(185, now + duration * 0.85)
    filter.connect(this.masterGain)

    // Onde grave descendante
    const subOsc = ctx.createOscillator()
    const subGain = ctx.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.setValueAtTime(154, now)
    subOsc.frequency.exponentialRampToValueAtTime(55, now + duration)

    subGain.gain.setValueAtTime(0.0001, now)
    subGain.gain.linearRampToValueAtTime(0.095, now + 0.6)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    subOsc.connect(subGain)
    subGain.connect(this.masterGain)
    subOsc.start(now)
    subOsc.stop(now + duration + 0.05)

    // Harmonique aérienne traversant le filtre passe-bande
    const sweepOsc = ctx.createOscillator()
    const sweepGain = ctx.createGain()
    sweepOsc.type = 'sawtooth'
    sweepOsc.frequency.setValueAtTime(440, now)
    sweepOsc.frequency.exponentialRampToValueAtTime(110, now + duration)

    sweepGain.gain.setValueAtTime(0.0001, now)
    sweepGain.gain.linearRampToValueAtTime(0.045, now + 0.75)
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    sweepOsc.connect(sweepGain)
    sweepGain.connect(filter)
    sweepOsc.start(now)
    sweepOsc.stop(now + duration + 0.05)

    // Impulsion cristalline d'arrivée en 2026
    const chimeOsc = ctx.createOscillator()
    const chimeGain = ctx.createGain()
    const tArrive = now + 4.15
    chimeOsc.type = 'sine'
    chimeOsc.frequency.setValueAtTime(659.25, tArrive)
    chimeGain.gain.setValueAtTime(0.0001, tArrive)
    chimeGain.gain.linearRampToValueAtTime(0.045, tArrive + 0.05)
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, tArrive + 0.85)
    chimeOsc.connect(chimeGain)
    chimeGain.connect(this.masterGain)
    chimeOsc.start(tArrive)
    chimeOsc.stop(tArrive + 0.9)
  }

  startCinematicScore() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return
    this.stopCinematicScore()
    this.cinematicSessionId += 1
    const bus = this._ensureCinematicBus()
    if (!bus) return

    const now = ctx.currentTime
    bus.gain.cancelScheduledValues(now)
    bus.gain.setValueAtTime(this.muted ? 0.0001 : 1.0, now)

    const played = this._playDecodedBuffer('drone', {
      volume: 0.3,
      loop: true,
      fadeIn: 0.85,
      trackCinematic: true,
    })
    if (played) {
      this.cinematicGain = played.gain
      return
    }

    // Si le drone MP3 est encore en cours de décodage, lance-le dès qu'il arrive
    const sessionAtCall = this.cinematicSessionId
    this.loadBuffer('drone').then((decoded) => {
      if (decoded && this.cinematicSessionId === sessionAtCall && !this.cinematicGain) {
        const late = this._playDecodedBuffer('drone', {
          volume: 0.3,
          loop: true,
          fadeIn: 0.85,
          trackCinematic: true,
        })
        if (late) this.cinematicGain = late.gain
      }
    })
  }

  duckCinematicDrone(targetVolume = 0.14, rampSec = 0.9) {
    if (!this.ctx || !this.cinematicGain) return
    const now = this.ctx.currentTime
    try {
      this.cinematicGain.gain.cancelScheduledValues(now)
      this.cinematicGain.gain.setValueAtTime(Math.max(0.0001, this.cinematicGain.gain.value), now)
      this.cinematicGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, targetVolume),
        now + Math.max(0.05, rampSec),
      )
    } catch {
      // Ignore
    }
  }

  stopCinematicScore() {
    this.cinematicSessionId += 1
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const nodesToStop = this.cinematicNodes
    const busNode = this.cinematicBusGain
    this.cinematicNodes = []
    this.cinematicGain = null
    this.cinematicBusGain = null
    this.cityAmbienceGain = null
    this.cityAmbienceFilter = null
    this.cityAmbienceMuffled = false
    this.activeVoiceCount = 0

    if (busNode) {
      try {
        busNode.gain.cancelScheduledValues(now)
        busNode.gain.setValueAtTime(Math.max(0.0001, busNode.gain.value), now)
        busNode.gain.linearRampToValueAtTime(0.0001, now + 0.28)
      } catch {
        // Ignore
      }
    }

    if (nodesToStop.length > 0 || busNode) {
      setTimeout(() => {
        nodesToStop.forEach((node) => {
          try {
            if (typeof node.stop === 'function') node.stop()
            if (typeof node.disconnect === 'function') node.disconnect()
          } catch {
            // Ignore already stopped
          }
        })
        if (busNode) {
          try {
            busNode.disconnect()
          } catch {
            // Ignore
          }
        }
      }, 340)
    }
  }

  playActTransition() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1600, now)
    filter.connect(this.masterGain)

    // Souffle harmonique grave + note cristalline de transition d'acte
    const notes = [
      { type: 'sine', f0: 146.83, f1: 110.0, peak: 0.06, dur: 0.7 },
      { type: 'triangle', f0: 440.0, f1: 587.33, peak: 0.035, dur: 0.55 },
    ]
    notes.forEach(({ type, f0, f1, peak, dur }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(f0, now)
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(peak, now + 0.06)
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur)
      osc.connect(env)
      env.connect(filter)
      osc.start(now)
      osc.stop(now + dur + 0.03)
    })
  }

  // Mode audio « HOLO-TRANSMISSION » (façon Portal / Mass Effect — zéro voix robotique OS)
  playHoloTransmission(intensity = 1) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1450, now)
    filter.Q.setValueAtTime(1.2, now)
    filter.connect(this.masterGain)

    // Micro-impulsions cristallines douces synchronisées à l'apparition des sous-titres
    const pulses = [
      { delay: 0.0, freq: 587.33, dur: 0.22, gain: 0.032 },
      { delay: 0.075, freq: 880.0, dur: 0.24, gain: 0.028 },
      { delay: 0.16, freq: 1174.66, dur: 0.3, gain: 0.024 },
      { delay: 0.26, freq: 1318.51, dur: 0.38, gain: 0.02 },
    ]

    pulses.forEach(({ delay, freq, dur, gain }) => {
      const t0 = now + delay
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(gain * intensity, t0 + 0.016)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(filter)
      osc.start(t0)
      osc.stop(t0 + dur + 0.02)
    })
  }

  // Micro-impulsion douce pour l'écriture terminal du Prologue 2026
  playPrologueTick() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1320 + Math.random() * 140, now)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.012, now + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)
    osc.connect(env)
    env.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.04)
  }

  // Onde de choc sonore « CHRONO-SHIFT 2026 <-> 2046 » (100 % Web Audio API)
  playChronoShift(toEra = '2026') {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const toPast = toEra === '2026'

    // 1. Impact sub-basse de distorsion temporelle
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(toPast ? 96 : 62, now)
    sub.frequency.exponentialRampToValueAtTime(toPast ? 34 : 118, now + 0.42)
    subGain.gain.setValueAtTime(0.0001, now)
    subGain.gain.linearRampToValueAtTime(0.14, now + 0.03)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)
    sub.connect(subGain)
    subGain.connect(this.masterGain)
    sub.start(now)
    sub.stop(now + 0.5)

    // 2. Balayage de phase cristallin descendant (2026 faille) ou ascendant (2046 atrium solaire)
    const sweepFilter = ctx.createBiquadFilter()
    sweepFilter.type = 'bandpass'
    sweepFilter.Q.setValueAtTime(3.2, now)
    sweepFilter.frequency.setValueAtTime(toPast ? 1850 : 320, now)
    sweepFilter.frequency.exponentialRampToValueAtTime(toPast ? 260 : 2100, now + 0.42)
    sweepFilter.connect(this.masterGain)

    const sweep = ctx.createOscillator()
    const sweepGain = ctx.createGain()
    sweep.type = 'sawtooth'
    sweep.frequency.setValueAtTime(toPast ? 520 : 196, now)
    sweep.frequency.exponentialRampToValueAtTime(toPast ? 130 : 587.33, now + 0.42)
    sweepGain.gain.setValueAtTime(0.0001, now)
    sweepGain.gain.linearRampToValueAtTime(0.048, now + 0.05)
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46)
    sweep.connect(sweepGain)
    sweepGain.connect(sweepFilter)
    sweep.start(now)
    sweep.stop(now + 0.48)

    // 3. Accord harmonique de signature d'époque
    const chord = toPast ? [220, 329.63, 466.16] : [440, 659.25, 880]
    chord.forEach((freq, i) => {
      const t0 = now + 0.06 + i * 0.04
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(0.026, t0 + 0.025)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(t0)
      osc.stop(t0 + 0.48)
    })
  }

  // Son de fusion combinatoire « FORGE D'AVENIR 2046 » (0,85 s, 100 % Web Audio API)
  playForgeSynthesis() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.setValueAtTime(2.6, now)
    filter.frequency.setValueAtTime(280, now)
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.56)
    filter.connect(this.masterGain)

    // Deux faisceaux harmoniques qui convergent vers 440 Hz au point de fusion (0,56 s)
    const beams = [
      { f0: 220, f1: 440, type: 'triangle', peak: 0.05 },
      { f0: 660, f1: 440, type: 'sine', peak: 0.045 },
    ]
    beams.forEach(({ f0, f1, type, peak }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(f0, now)
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.56)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(peak, now + 0.44)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.62)
      osc.connect(env)
      env.connect(filter)
      osc.start(now)
      osc.stop(now + 0.64)
    })

    // Éclosion cristalline au moment de la révélation (t = 0,56 s)
    const revealAt = now + 0.54
    const revealChord = [587.33, 739.99, 880.0, 1174.66]
    revealChord.forEach((freq, i) => {
      const t0 = revealAt + i * 0.025
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(0.032, t0 + 0.02)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(t0)
      osc.stop(t0 + 0.58)
    })
  }

  setMuted(muted) {
    this.muted = Boolean(muted)
    if (this.muted) {
      this.stopCollapseAlarm()
    }
    if (!this.ctx || !this.masterGain) return

    const now = this.ctx.currentTime
    const rampDur = this.muted ? 0.035 : 0.09
    const targetMaster = this.muted ? 0.0001 : 1.0

    // Rampe douce sans clic sur le bus principal
    try {
      const curMaster = Math.max(0.0001, this.masterGain.gain.value)
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(curMaster, now)
      this.masterGain.gain.linearRampToValueAtTime(targetMaster, now + rampDur)
      if (this.muted) {
        this.masterGain.gain.setValueAtTime(0.0, now + rampDur + 0.005)
      }
    } catch {
      // Ignore
    }

    // Coupe / restaure immédiatement le bus cinématique actif
    if (this.cinematicBusGain) {
      try {
        const curBus = Math.max(0.0001, this.cinematicBusGain.gain.value)
        this.cinematicBusGain.gain.cancelScheduledValues(now)
        this.cinematicBusGain.gain.setValueAtTime(curBus, now)
        this.cinematicBusGain.gain.linearRampToValueAtTime(targetMaster, now + rampDur)
      } catch {
        // Ignore
      }
    }

    // Atténue proprement toute piste ponctuelle en cours si passage en mute
    if (this.muted && this.activeOneShotGains.size > 0) {
      this.activeOneShotGains.forEach((gNode) => {
        try {
          gNode.gain.cancelScheduledValues(now)
          gNode.gain.setValueAtTime(Math.max(0.0001, gNode.gain.value), now)
          gNode.gain.linearRampToValueAtTime(0.0001, now + rampDur)
        } catch {
          // Ignore
        }
      })
    }
  }

  // Son cinéma Acte I : frappe terminal + surcharge + fissure écran (typing-glitch.mp3)
  playTypingGlitch() {
    this._playCinematicTrack('typingGlitch', { volume: 0.42, fadeIn: 0.05 }, () => {
      this.playPrologueTick()
    })
  }

  // Son cinéma Acte I : battement de cœur accélérant + montée de tension (heartbeat-riser.mp3)
  playHeartbeatRiser() {
    this._playCinematicTrack('heartbeatRiser', { volume: 0.44, fadeIn: 0.35 })
  }

  // Son cinéma Acte II & V : impact grave façon Interstellar / Inception (cinema-braam.mp3)
  playCinemaBraam(volume = 0.54) {
    this._playCinematicTrack('cinemaBraam', { volume, fadeIn: 0.01 }, () => {
      this.playChronoShift('2026')
    })
  }

  // Son cinéma Acte IV : nappe harmonique lumineuse de l'Âge d'Or 2046 (solar-swell.mp3)
  playSolarSwell() {
    this._playCinematicTrack('solarSwell', { volume: 0.48, fadeIn: 0.75 }, () => {
      this.playEpilogueChord()
    })
  }

  // Son cinéma Acte V : brisure cristalline + inversion temporelle (glass-shatter.mp3)
  playGlassShatter() {
    this._playCinematicTrack('glassShatter', { volume: 0.52, fadeIn: 0.01 }, () => {
      this.playChronoShift('2026')
    })
  }

  // Son cinéma Acte VI / Respawn : accord cristallin + souffle de réveil (awakening-chime.mp3)
  playAwakeningChime() {
    this._playCinematicTrack('awakeningChime', { volume: 0.5, fadeIn: 0.25 }, () => {
      this.playOpenArchive()
    })
  }

  // Intro 3D Chambre Temps 1 : froissement doux de draps + respiration calme (bed-sheets-rustle.mp3)
  playBedSheetsRustle() {
    this._playCinematicTrack('bedSheetsRustle', { volume: 0.56, fadeIn: 0.12 })
  }

  // Intro 3D Chambre Temps 2 : carillon matinal futuriste sobre qui s'arrête net (alarm-2046.mp3)
  playAlarm2046() {
    this._playCinematicTrack('alarm2046', { volume: 0.52, fadeIn: 0.04 }, () => {
      this.playHoloTransmission(0.75)
    })
  }

  // Intro 3D Chambre Temps 3 : souffle coupé + acouphène progressif + battement cardiaque (shock-tinnitus.mp3)
  playShockTinnitus() {
    this._playCinematicTrack('shockTinnitus', { volume: 0.55, fadeIn: 0.02 }, () => {
      this.playChronoShift('2026')
    })
  }

  // Intro 3D Chambre Temps 4 : chute sourde au sol + réverbération étouffée (faint-thud.mp3)
  playFaintThud() {
    this._playCinematicTrack('faintThud', { volume: 0.62, fadeIn: 0.01 }, () => {
      this.playChronoShift('2026')
    })
  }

  // Finale 2006 : cassette VHS / bande magnétique qui rembobine -20 ans (rewind-2006.mp3)
  playRewind2006() {
    this._ensureCinematicBus()
    this._playCinematicTrack('rewind2006', { volume: 0.56, fadeIn: 0.04 }, () => {
      this.playTimeWarp(true)
    })
  }

  // Finale 2006 : ambiance réaliste PC 2006 (ventilateur + disque dur) + pluie calme (lofi-2006-room.mp3)
  playLofi2006Room() {
    this._ensureCinematicBus()
    this._playCinematicTrack('lofi2006Room', { volume: 0.44, loop: true, fadeIn: 0.85 })
  }

  // Ambiance métropole 2046 en hauteur (souffle + navettes Doppler, duckable -5 dB sous la voix + low-pass chute)
  startCity2046Ambience(volume = 0.36) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return
    this.cityAmbienceBaseVol = volume
    this.cityAmbienceMuffled = false

    const launchWithBuffer = (buffer) => {
      if (!buffer || !this.ctx || !this.cinematicBusGain || this.cityAmbienceGain) return
      try {
        const now = this.ctx.currentTime
        const source = this.ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true

        const filter = this.ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(18000, now)
        filter.Q.setValueAtTime(0.7, now)

        const gain = this.ctx.createGain()
        const target = this.activeVoiceCount > 0 ? volume * 0.562 : volume
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(target, now + 0.9)

        source.connect(filter)
        filter.connect(gain)
        gain.connect(this.cinematicBusGain)
        source.start(now)

        this.cityAmbienceFilter = filter
        this.cityAmbienceGain = gain
        this.cinematicNodes.push(source, filter, gain)
      } catch {
        // Ignore
      }
    }

    this._ensureCinematicBus()
    const cached = this.buffers.get('city2046Ambience')
    if (cached) {
      launchWithBuffer(cached)
      return
    }

    const sessionAtCall = this.cinematicSessionId
    this.loadBuffer('city2046Ambience').then((decoded) => {
      if (decoded && this.cinematicSessionId === sessionAtCall && !this.cityAmbienceMuffled) {
        launchWithBuffer(decoded)
      }
    })
  }

  _updateCityAmbienceDucking() {
    if (!this.ctx || !this.cityAmbienceGain || this.cityAmbienceMuffled) return
    const now = this.ctx.currentTime
    // Ducking -5 dB (facteur ~0.562) tant qu'une réplique vocale est en cours
    const target =
      this.activeVoiceCount > 0 ? this.cityAmbienceBaseVol * 0.562 : this.cityAmbienceBaseVol
    try {
      this.cityAmbienceGain.gain.cancelScheduledValues(now)
      this.cityAmbienceGain.gain.setValueAtTime(
        Math.max(0.0001, this.cityAmbienceGain.gain.value),
        now,
      )
      this.cityAmbienceGain.gain.linearRampToValueAtTime(target, now + 0.24)
    } catch {
      // Ignore
    }
  }

  // Coupure étouffée (oreilles qui se bouchent) de l'ambiance ville au moment de la chute au sol (18.2 s)
  muffleAndStopCity2046Ambience() {
    this.cityAmbienceMuffled = true
    if (!this.ctx) return
    const now = this.ctx.currentTime
    if (this.cityAmbienceFilter) {
      try {
        this.cityAmbienceFilter.frequency.cancelScheduledValues(now)
        this.cityAmbienceFilter.frequency.setValueAtTime(
          Math.max(120, this.cityAmbienceFilter.frequency.value),
          now,
        )
        this.cityAmbienceFilter.frequency.exponentialRampToValueAtTime(150, now + 0.62)
      } catch {
        // Ignore
      }
    }
    if (this.cityAmbienceGain) {
      try {
        this.cityAmbienceGain.gain.cancelScheduledValues(now)
        this.cityAmbienceGain.gain.setValueAtTime(
          Math.max(0.0001, this.cityAmbienceGain.gain.value),
          now,
        )
        this.cityAmbienceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92)
      } catch {
        // Ignore
      }
    }
  }

  // Voix réelle enregistrée d'Eliott (raccordée au cinematicBusGain + ducking automatique -5 dB de la ville)
  playVoiceLine(key, volume = 0.9) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return
    this._ensureCinematicBus()

    const startVoice = (buffer) => {
      if (!buffer || !this.ctx || !this.cinematicBusGain) return
      try {
        const now = this.ctx.currentTime
        const source = this.ctx.createBufferSource()
        source.buffer = buffer

        const gain = this.ctx.createGain()
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(volume, now + 0.025)

        source.connect(gain)
        gain.connect(this.cinematicBusGain)

        this.activeVoiceCount += 1
        this._updateCityAmbienceDucking()

        source.onended = () => {
          this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1)
          this._updateCityAmbienceDucking()
        }

        source.start(now)
        this.cinematicNodes.push(source, gain)
      } catch {
        // Ignore
      }
    }

    const cached = this.buffers.get(key)
    if (cached) {
      startVoice(cached)
      return
    }

    const sessionAtCall = this.cinematicSessionId
    this.loadBuffer(key).then((decoded) => {
      if (decoded && this.cinematicSessionId === sessionAtCall && this.cinematicBusGain) {
        startVoice(decoded)
      }
    })
  }

  playVoiceWakeup() {
    this.playVoiceLine('voiceWakeup', 0.92)
  }

  playVoiceShock2046() {
    this.playVoiceLine('voiceShock2046', 0.94)
  }

  playVoiceFaint() {
    this.playVoiceLine('voiceFaint', 0.92)
  }

  // Alarme de rupture temporelle Salle 2 (Web Audio API multicouche, arrêt propre via stopCollapseAlarm)
  playCollapseAlarm() {
    if (this.muted) return
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return
    this.stopCollapseAlarm()

    const now = ctx.currentTime
    const bus = ctx.createGain()
    bus.gain.setValueAtTime(0.0001, now)
    bus.gain.linearRampToValueAtTime(0.22, now + 0.12)
    bus.gain.setValueAtTime(0.22, now + 3.2)
    bus.gain.exponentialRampToValueAtTime(0.0001, now + 3.85)
    bus.connect(this.masterGain)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(640, now)
    filter.Q.setValueAtTime(2.6, now)
    filter.connect(bus)

    const nodes = [bus, filter]
    // 5 impulsions d'alarme grave bitonale façon confinement sci-fi
    for (let i = 0; i < 5; i += 1) {
      const t0 = now + i * 0.68
      const oscA = ctx.createOscillator()
      const oscB = ctx.createOscillator()
      const env = ctx.createGain()

      oscA.type = 'sawtooth'
      oscB.type = 'triangle'
      oscA.frequency.setValueAtTime(311.13, t0) // Ré#4 tendu
      oscA.frequency.exponentialRampToValueAtTime(233.08, t0 + 0.42) // Si♭3
      oscB.frequency.setValueAtTime(155.56, t0)
      oscB.frequency.exponentialRampToValueAtTime(116.54, t0 + 0.42)

      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(0.5, t0 + 0.04)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48)

      oscA.connect(env)
      oscB.connect(env)
      env.connect(filter)

      oscA.start(t0)
      oscB.start(t0)
      oscA.stop(t0 + 0.5)
      oscB.stop(t0 + 0.5)
      nodes.push(oscA, oscB, env)
    }

    this.alarmNodes = nodes
    this.alarmTimer = setTimeout(() => {
      this.stopCollapseAlarm()
    }, 4000)
  }

  stopCollapseAlarm() {
    if (this.alarmTimer) {
      clearTimeout(this.alarmTimer)
      this.alarmTimer = null
    }
    if (this.alarmNodes.length === 0) return
    const nodes = this.alarmNodes
    this.alarmNodes = []
    nodes.forEach((node) => {
      try {
        if (typeof node.stop === 'function') node.stop()
        if (typeof node.disconnect === 'function') node.disconnect()
      } catch {
        // Ignore already stopped
      }
    })
  }

  _ensureStepNoiseBuffer(ctx) {
    if (this.stepNoiseBuffer && this.stepNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.stepNoiseBuffer
    }
    const len = Math.max(256, Math.floor(ctx.sampleRate * 0.25))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    let pink = 0
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1
      pink = pink * 0.82 + white * 0.18
      ch[i] = white * 0.55 + pink * 0.45
    }
    this.stepNoiseBuffer = buf
    return buf
  }

  // Bruits de pas adaptatifs 100 % Web Audio (0 fichier externe requis, respecte setMuted) :
  // - 'marble'   : marbre 2046 (impact sec et clair + micro-réverbération douce d'atrium)
  // - 'wood'     : parquet bois 2006 (impact chaud et grave + très léger grincement boisé subtil)
  // - 'exterior' : extérieur pierre/pavés (impact plus mat et sec sans réverbération intérieure)
  playFootstep(surface = 'marble') {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    this.stepSide = -this.stepSide
    const pitch = (0.93 + Math.random() * 0.14) * (this.stepSide > 0 ? 1.025 : 0.975)
    const noiseBuf = this._ensureStepNoiseBuffer(ctx)

    if (surface === 'wood') {
      // 1. Impact chaud et grave sur lame de parquet en chêne
      const bodyOsc = ctx.createOscillator()
      const bodyEnv = ctx.createGain()
      bodyOsc.type = 'triangle'
      bodyOsc.frequency.setValueAtTime(128 * pitch, now)
      bodyOsc.frequency.exponentialRampToValueAtTime(50 * pitch, now + 0.085)
      bodyEnv.gain.setValueAtTime(0.0001, now)
      bodyEnv.gain.linearRampToValueAtTime(0.082, now + 0.005)
      bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.095)
      bodyOsc.connect(bodyEnv)
      bodyEnv.connect(this.masterGain)
      bodyOsc.start(now)
      bodyOsc.stop(now + 0.105)

      // 2. Frappe boisée feutrée (médium-grave filtré)
      const tapSrc = ctx.createBufferSource()
      tapSrc.buffer = noiseBuf
      const tapBp = ctx.createBiquadFilter()
      tapBp.type = 'bandpass'
      tapBp.frequency.setValueAtTime(410 * pitch, now)
      tapBp.Q.setValueAtTime(2.4, now)
      const tapEnv = ctx.createGain()
      tapEnv.gain.setValueAtTime(0.0001, now)
      tapEnv.gain.linearRampToValueAtTime(0.068, now + 0.004)
      tapEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
      tapSrc.connect(tapBp)
      tapBp.connect(tapEnv)
      tapEnv.connect(this.masterGain)
      tapSrc.start(now, Math.random() * 0.12, 0.065)

      // 3. Très léger grincement boisé subtil (organique sur ~45 % des pas)
      if (Math.random() < 0.48) {
        const creakOsc = ctx.createOscillator()
        const creakBp = ctx.createBiquadFilter()
        const creakEnv = ctx.createGain()
        const tCreak = now + 0.022
        creakOsc.type = 'sawtooth'
        creakOsc.frequency.setValueAtTime(510 * pitch, tCreak)
        creakOsc.frequency.linearRampToValueAtTime(615 * pitch, tCreak + 0.048)
        creakOsc.frequency.exponentialRampToValueAtTime(465 * pitch, tCreak + 0.105)
        creakBp.type = 'bandpass'
        creakBp.frequency.setValueAtTime(590 * pitch, tCreak)
        creakBp.Q.setValueAtTime(6.5, tCreak)
        creakEnv.gain.setValueAtTime(0.0001, tCreak)
        creakEnv.gain.linearRampToValueAtTime(0.011, tCreak + 0.028)
        creakEnv.gain.exponentialRampToValueAtTime(0.0001, tCreak + 0.115)
        creakOsc.connect(creakBp)
        creakBp.connect(creakEnv)
        creakEnv.connect(this.masterGain)
        creakOsc.start(tCreak)
        creakOsc.stop(tCreak + 0.125)
      }
      return
    }

    if (surface === 'exterior') {
      // Pas mat et sec sur pierre / pavés extérieurs (zéro queue de réverbération)
      const gritSrc = ctx.createBufferSource()
      gritSrc.buffer = noiseBuf
      const gritBp = ctx.createBiquadFilter()
      gritBp.type = 'bandpass'
      gritBp.frequency.setValueAtTime(760 * pitch, now)
      gritBp.Q.setValueAtTime(1.45, now)
      const gritEnv = ctx.createGain()
      gritEnv.gain.setValueAtTime(0.0001, now)
      gritEnv.gain.linearRampToValueAtTime(0.072, now + 0.005)
      gritEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.056)
      gritSrc.connect(gritBp)
      gritBp.connect(gritEnv)
      gritEnv.connect(this.masterGain)
      gritSrc.start(now, Math.random() * 0.12, 0.068)

      const thud = ctx.createOscillator()
      const thudEnv = ctx.createGain()
      thud.type = 'sine'
      thud.frequency.setValueAtTime(98 * pitch, now)
      thud.frequency.exponentialRampToValueAtTime(44 * pitch, now + 0.055)
      thudEnv.gain.setValueAtTime(0.0001, now)
      thudEnv.gain.linearRampToValueAtTime(0.062, now + 0.004)
      thudEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.062)
      thud.connect(thudEnv)
      thudEnv.connect(this.masterGain)
      thud.start(now)
      thud.stop(now + 0.07)
      return
    }

    // Marbre 2046 (par défaut) : impact sec et clair + micro-réverbération douce d'atrium
    const heelOsc = ctx.createOscillator()
    const heelEnv = ctx.createGain()
    heelOsc.type = 'sine'
    heelOsc.frequency.setValueAtTime(215 * pitch, now)
    heelOsc.frequency.exponentialRampToValueAtTime(76 * pitch, now + 0.052)
    heelEnv.gain.setValueAtTime(0.0001, now)
    heelEnv.gain.linearRampToValueAtTime(0.068, now + 0.003)
    heelEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.062)
    heelOsc.connect(heelEnv)
    heelEnv.connect(this.masterGain)
    heelOsc.start(now)
    heelOsc.stop(now + 0.07)

    // Transitoire clair + 2 micro-réflexions précoces d'atrium (réverbération douce)
    const reflections = [
      { delay: 0.0, freq: 1620 * pitch, peak: 0.068, dur: 0.036, q: 2.6 },
      { delay: 0.044, freq: 1320 * pitch, peak: 0.024, dur: 0.055, q: 1.9 },
      { delay: 0.096, freq: 980 * pitch, peak: 0.013, dur: 0.075, q: 1.5 },
    ]
    reflections.forEach(({ delay, freq, peak, dur, q }) => {
      const t0 = now + delay
      const src = ctx.createBufferSource()
      src.buffer = noiseBuf
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(freq, t0)
      bp.Q.setValueAtTime(q, t0)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.003)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      src.connect(bp)
      bp.connect(env)
      env.connect(this.masterGain)
      src.start(t0, Math.random() * 0.1, dur + 0.015)
    })
  }

  // Ambiance subtile d'intérieur de galerie (atrium calme 2046 vs murmure feutré 2006), s'estompe automatiquement à l'extérieur
  setGalleryAmbience(isInterior, eraMode = '2046') {
    const nextKey = isInterior ? (eraMode === '2006' ? '2006' : '2046') : 'none'
    if (this.galleryAmbienceKey === nextKey) return
    this.galleryAmbienceKey = nextKey

    if (nextKey === 'none') {
      if (this.galleryMasterGain && this.ctx) {
        const now = this.ctx.currentTime
        try {
          this.galleryMasterGain.gain.cancelScheduledValues(now)
          this.galleryMasterGain.gain.setTargetAtTime(0.0001, now, 0.35)
        } catch {
          // Ignore
        }
      }
      return
    }

    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    if (!this.galleryMasterGain) {
      const now = ctx.currentTime
      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, now)
      master.connect(this.masterGain)
      this.galleryMasterGain = master

      // Couche 2046 : bourdonnement d'atrium solaire calme et aérien
      const g2046 = ctx.createGain()
      g2046.gain.setValueAtTime(0.0001, now)
      g2046.connect(master)
      this.gallery2046Gain = g2046

      const atriumLp = ctx.createBiquadFilter()
      atriumLp.type = 'lowpass'
      atriumLp.frequency.setValueAtTime(340, now)
      atriumLp.connect(g2046)

      const humA = ctx.createOscillator()
      const humB = ctx.createOscillator()
      const humAGain = ctx.createGain()
      const humBGain = ctx.createGain()
      humA.type = 'sine'
      humB.type = 'sine'
      humA.frequency.setValueAtTime(110.0, now)
      humB.frequency.setValueAtTime(164.81, now)
      humAGain.gain.setValueAtTime(0.55, now)
      humBGain.gain.setValueAtTime(0.28, now)
      humA.connect(humAGain)
      humB.connect(humBGain)
      humAGain.connect(atriumLp)
      humBGain.connect(atriumLp)
      humA.start(now)
      humB.start(now)

      // Couche 2006 : murmure feutré de grande galerie de musée (bruit rose filtré + respiration lente)
      const g2006 = ctx.createGain()
      g2006.gain.setValueAtTime(0.0001, now)
      g2006.connect(master)
      this.gallery2006Gain = g2006

      const roomLen = ctx.sampleRate * 3
      const roomBuf = ctx.createBuffer(1, roomLen, ctx.sampleRate)
      const roomCh = roomBuf.getChannelData(0)
      let prev = 0
      for (let i = 0; i < roomLen; i += 1) {
        prev = prev * 0.94 + (Math.random() * 2 - 1) * 0.06
        roomCh[i] = prev * 2.8
      }
      const murmurSrc = ctx.createBufferSource()
      murmurSrc.buffer = roomBuf
      murmurSrc.loop = true

      const murmurBp1 = ctx.createBiquadFilter()
      murmurBp1.type = 'bandpass'
      murmurBp1.frequency.setValueAtTime(340, now)
      murmurBp1.Q.setValueAtTime(1.6, now)

      const murmurBp2 = ctx.createBiquadFilter()
      murmurBp2.type = 'bandpass'
      murmurBp2.frequency.setValueAtTime(620, now)
      murmurBp2.Q.setValueAtTime(2.4, now)

      const murmurLfo = ctx.createOscillator()
      const murmurLfoGain = ctx.createGain()
      murmurLfo.type = 'sine'
      murmurLfo.frequency.setValueAtTime(0.18, now)
      murmurLfoGain.gain.setValueAtTime(65, now)
      murmurLfo.connect(murmurLfoGain)
      murmurLfoGain.connect(murmurBp2.frequency)

      murmurSrc.connect(murmurBp1)
      murmurSrc.connect(murmurBp2)
      murmurBp1.connect(g2006)
      murmurBp2.connect(g2006)
      murmurSrc.start(now)
      murmurLfo.start(now)

      this.galleryNodes.push(
        master,
        g2046,
        atriumLp,
        humA,
        humB,
        humAGain,
        humBGain,
        g2006,
        murmurSrc,
        murmurBp1,
        murmurBp2,
        murmurLfo,
        murmurLfoGain,
      )
    }

    const now = ctx.currentTime
    this.galleryMasterGain.gain.cancelScheduledValues(now)
    this.galleryMasterGain.gain.setTargetAtTime(1.0, now, 0.45)

    this.gallery2046Gain.gain.cancelScheduledValues(now)
    this.gallery2046Gain.gain.setTargetAtTime(nextKey === '2046' ? 0.028 : 0.0001, now, 0.42)

    this.gallery2006Gain.gain.cancelScheduledValues(now)
    this.gallery2006Gain.gain.setTargetAtTime(nextKey === '2006' ? 0.042 : 0.0001, now, 0.42)
  }

  // Jingle rétro 8-bit chiptune Web Audio pour l'Easter Egg Konami « RIP TIAGO »
  playKonamiJingle() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(4200, now)
    lp.connect(this.masterGain)

    // Arpège secret 8-bit lumineux (Do5 -> Mi5 -> Sol5 -> Do6 -> Sol5 -> Do6)
    const leadNotes = [
      { freq: 523.25, delay: 0.0, dur: 0.095, peak: 0.055 },
      { freq: 659.25, delay: 0.09, dur: 0.095, peak: 0.055 },
      { freq: 783.99, delay: 0.18, dur: 0.095, peak: 0.058 },
      { freq: 1046.5, delay: 0.27, dur: 0.14, peak: 0.064 },
      { freq: 783.99, delay: 0.43, dur: 0.09, peak: 0.05 },
      { freq: 1046.5, delay: 0.53, dur: 0.34, peak: 0.068 },
    ]
    leadNotes.forEach(({ freq, delay, dur, peak }) => {
      const t0 = now + delay
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.008)
      env.gain.setValueAtTime(peak * 0.82, t0 + dur * 0.72)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(lp)
      osc.start(t0)
      osc.stop(t0 + dur + 0.015)
    })

    // Basse triangle chiptune de soutien
    const bassNotes = [
      { freq: 261.63, delay: 0.0, dur: 0.26, peak: 0.055 },
      { freq: 392.0, delay: 0.27, dur: 0.24, peak: 0.055 },
      { freq: 523.25, delay: 0.53, dur: 0.36, peak: 0.06 },
    ]
    bassNotes.forEach(({ freq, delay, dur, peak }) => {
      const t0 = now + delay
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.012)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(lp)
      osc.start(t0)
      osc.stop(t0 + dur + 0.015)
    })
  }

  // Son authentique 2006 : clic souris mécanique double-détente + court accès disque dur IDE / CD-ROM
  playRetroWindowOpen() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime

    // 1. Double micro-clic mécanique de souris (appui + relâchement)
    const clickSpecs = [
      { delay: 0.0, freq: 2450, peak: 0.095, dur: 0.016 },
      { delay: 0.044, freq: 3200, peak: 0.068, dur: 0.014 },
    ]
    clickSpecs.forEach(({ delay, freq, peak, dur }) => {
      const t0 = now + delay
      const osc = ctx.createOscillator()
      const hp = ctx.createBiquadFilter()
      const env = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, t0)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.35, t0 + dur)
      hp.type = 'highpass'
      hp.frequency.setValueAtTime(1100, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.002)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(hp)
      hp.connect(env)
      env.connect(this.masterGain)
      osc.start(t0)
      osc.stop(t0 + dur + 0.008)
    })

    // 2. Courte rafale de lecture tête disque dur IDE (crépitements mécaniques 0.07s -> 0.36s)
    const seekOffsets = [0.075, 0.118, 0.146, 0.195, 0.232, 0.285, 0.325]
    seekOffsets.forEach((off, idx) => {
      const t0 = now + off
      const dur = 0.022
      const bufSize = Math.max(64, Math.floor(ctx.sampleRate * dur))
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate)
      const ch = buf.getChannelData(0)
      for (let i = 0; i < bufSize; i += 1) {
        const envShape = Math.sin((i / bufSize) * Math.PI)
        ch[i] = (Math.random() * 2 - 1) * envShape
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(1250 + (idx % 3) * 340, t0)
      bp.Q.setValueAtTime(4.2, t0)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.linearRampToValueAtTime(0.055, t0 + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      src.connect(bp)
      bp.connect(gain)
      gain.connect(this.masterGain)
      src.start(t0)
      src.stop(t0 + dur + 0.006)
    })

    // 3. Léger ronronnement moteur 5400 tr/min bref
    const hum = ctx.createOscillator()
    const humEnv = ctx.createGain()
    hum.type = 'sawtooth'
    hum.frequency.setValueAtTime(182, now + 0.06)
    hum.frequency.linearRampToValueAtTime(196, now + 0.24)
    hum.frequency.linearRampToValueAtTime(174, now + 0.42)
    const humLp = ctx.createBiquadFilter()
    humLp.type = 'lowpass'
    humLp.frequency.setValueAtTime(420, now + 0.06)
    humEnv.gain.setValueAtTime(0.0001, now + 0.06)
    humEnv.gain.linearRampToValueAtTime(0.022, now + 0.14)
    humEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.44)
    hum.connect(humLp)
    humLp.connect(humEnv)
    humEnv.connect(this.masterGain)
    hum.start(now + 0.06)
    hum.stop(now + 0.46)
  }

  playOpenArchive() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    if (this._playDecodedBuffer('holoOpen', { volume: 0.38 })) {
      return
    }

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(3400, now)
    filter.connect(this.masterGain)

    // Son court et cristallin (harmoniques pures en quinte et neuvième)
    const partials = [
      { freq: 587.33, delay: 0.0, peak: 0.09, duration: 0.36 },
      { freq: 880.0, delay: 0.035, peak: 0.065, duration: 0.42 },
      { freq: 1318.51, delay: 0.07, peak: 0.035, duration: 0.48 },
    ]

    partials.forEach(({ freq, delay, peak, duration }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const t0 = now + delay

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0)

      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.015)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

      osc.connect(env)
      env.connect(filter)

      osc.start(t0)
      osc.stop(t0 + duration + 0.02)
    })
  }

  playArchiveComplete() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    if (this.completeTimer) {
      clearTimeout(this.completeTimer)
      this.completeTimer = null
    }

    // Accord harmonique subtil (La majeur 9) décalé légèrement après le son d'ouverture
    this.completeTimer = setTimeout(() => {
      this.playEpilogueChord()
    }, 220)
  }

  playEpilogueChord() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1850, now)
    filter.Q.setValueAtTime(0.7, now)
    filter.connect(this.masterGain)

    const chordNotes = [
      { freq: 220.0, delay: 0.0, peak: 0.06 },
      { freq: 277.18, delay: 0.07, peak: 0.05 },
      { freq: 329.63, delay: 0.14, peak: 0.055 },
      { freq: 493.88, delay: 0.22, peak: 0.045 },
      { freq: 659.25, delay: 0.3, peak: 0.038 },
    ]

    chordNotes.forEach(({ freq, delay, peak }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const t0 = now + delay

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)

      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.24)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.5)

      osc.connect(env)
      env.connect(filter)

      osc.start(t0)
      osc.stop(t0 + 2.56)
    })
  }

  playChipClick() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    // Double impulsion céramique/laiton sobre (clic de jeton sans agressivité)
    const clicks = [
      { freq: 2450, delay: 0.0, peak: 0.055, dur: 0.028 },
      { freq: 3600, delay: 0.018, peak: 0.035, dur: 0.024 },
    ]
    clicks.forEach(({ freq, delay, peak, dur }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const t0 = now + delay
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, t0 + dur)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.003)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(t0)
      osc.stop(t0 + dur + 0.01)
    })
  }

  // Clic sec de roue de la fortune / cliquet casino (100 % Web Audio, respecte setMuted)
  playWheelTick(pitch = 1.0) {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const bp = ctx.createBiquadFilter()
    const env = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1650 * pitch, now)
    osc.frequency.exponentialRampToValueAtTime(520 * pitch, now + 0.024)
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1400 * pitch, now)
    bp.Q.setValueAtTime(2.0, now)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.06, now + 0.002)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.026)
    osc.connect(bp)
    bp.connect(env)
    env.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.032)
  }

  playCardFlip() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const dur = 0.11

    // Souffle bref filtré + note douce de révélation de carte holographique
    const bufferSize = Math.floor(ctx.sampleRate * dur)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1600, now)
    bp.Q.setValueAtTime(2.2, now)
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.0001, now)
    nGain.gain.linearRampToValueAtTime(0.045, now + 0.02)
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    noise.connect(bp)
    bp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + dur + 0.01)

    const tick = ctx.createOscillator()
    const tGain = ctx.createGain()
    tick.type = 'sine'
    tick.frequency.setValueAtTime(520, now + 0.03)
    tick.frequency.exponentialRampToValueAtTime(780, now + 0.12)
    tGain.gain.setValueAtTime(0.0001, now + 0.03)
    tGain.gain.linearRampToValueAtTime(0.04, now + 0.045)
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    tick.connect(tGain)
    tGain.connect(this.masterGain)
    tick.start(now + 0.03)
    tick.stop(now + 0.17)
  }

  playJackpot() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2800, now)
    filter.connect(this.masterGain)

    // Fanfare harmonique discrète (Ré majeur ascendant, élégante et muséale)
    const notes = [
      { freq: 587.33, delay: 0.0, peak: 0.065, dur: 0.34 },
      { freq: 739.99, delay: 0.075, peak: 0.06, dur: 0.36 },
      { freq: 880.0, delay: 0.15, peak: 0.065, dur: 0.42 },
      { freq: 1174.66, delay: 0.23, peak: 0.055, dur: 0.62 },
    ]

    notes.forEach(({ freq, delay, peak, dur }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const t0 = now + delay
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.018)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(filter)
      osc.start(t0)
      osc.stop(t0 + dur + 0.02)
    })
  }

  playLaserShot() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const dur = 0.11

    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(1180, now)
    osc.frequency.exponentialRampToValueAtTime(210, now + dur)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1400, now)
    filter.Q.setValueAtTime(2.5, now)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.065, now + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    osc.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain)

    osc.start(now)
    osc.stop(now + dur + 0.015)
  }

  playWallBreak() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const dur = 0.19

    // Éclat filtré de mur fissuré + impact grave
    const bufferSize = Math.floor(ctx.sampleRate * dur)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1250, now)
    lp.frequency.exponentialRampToValueAtTime(240, now + dur)
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.085, now)
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + dur + 0.02)

    const thud = ctx.createOscillator()
    const tGain = ctx.createGain()
    thud.type = 'sine'
    thud.frequency.setValueAtTime(118, now)
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.16)
    tGain.gain.setValueAtTime(0.09, now)
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17)
    thud.connect(tGain)
    tGain.connect(this.masterGain)
    thud.start(now)
    thud.stop(now + 0.18)
  }

  playDoorEffect() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const dur = 0.26

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const env = ctx.createGain()

    osc1.type = 'triangle'
    osc1.frequency.setValueAtTime(340, now)
    osc1.frequency.exponentialRampToValueAtTime(860, now + 0.12)
    osc1.frequency.exponentialRampToValueAtTime(480, now + dur)

    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(510, now)
    osc2.frequency.exponentialRampToValueAtTime(640, now + dur)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.06, now + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    osc1.connect(env)
    osc2.connect(env)
    env.connect(this.masterGain)

    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + dur + 0.02)
    osc2.stop(now + dur + 0.02)
  }

  // Bip d'alerte IoT sobre (CHRONO-NODE S1 dépassement de seuil, respecte setMuted)
  playIotAlertBeep() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const tones = [
      { delay: 0.0, freq: 880, dur: 0.09 },
      { delay: 0.13, freq: 659.25, dur: 0.12 },
    ]
    tones.forEach(({ delay, freq, dur }) => {
      const t0 = now + delay
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(0.065, t0 + 0.01)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(t0)
      osc.stop(t0 + dur + 0.01)
    })
  }

  // Ricochet métallique sur mur indestructible dans le Dédale Emagresal (-2 s)
  playLaserRicochet() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(1850, now)
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.07)
    osc.frequency.exponentialRampToValueAtTime(1420, now + 0.16)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1450, now)
    bp.Q.setValueAtTime(3.2, now)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.068, now + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    osc.connect(bp)
    bp.connect(env)
    env.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.19)
  }

  // Effets sonores loufoques / surprenants des portes mutantes du Dédale LaserGame
  playLaserDoorWacky(kind = 'bonus') {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime

    if (kind === 'overdrive') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
      notes.forEach((freq, i) => {
        const t0 = now + i * 0.045
        const osc = ctx.createOscillator()
        const env = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(freq, t0)
        env.gain.setValueAtTime(0.0001, t0)
        env.gain.linearRampToValueAtTime(0.055, t0 + 0.01)
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24)
        osc.connect(env)
        env.connect(this.masterGain)
        osc.start(t0)
        osc.stop(t0 + 0.26)
      })
      return
    }

    if (kind === 'invert' || kind === 'surprise') {
      // Effet « boing / warp » ludique surprenant
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = kind === 'surprise' ? 'square' : 'triangle'
      osc.frequency.setValueAtTime(kind === 'surprise' ? 280 : 620, now)
      osc.frequency.exponentialRampToValueAtTime(kind === 'surprise' ? 1140 : 210, now + 0.11)
      osc.frequency.exponentialRampToValueAtTime(kind === 'surprise' ? 420 : 880, now + 0.24)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.06, now + 0.012)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 0.3)
      return
    }

    if (kind === 'malus') {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(340, now)
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.26)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.055, now + 0.015)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 0.3)
      return
    }

    this.playDoorEffect()
  }

  // Boucle rythmique synthwave légère 100 % Web Audio libre de droits pour Emagresal (coupée par Mute M ou fermeture)
  startLaserMusic() {
    if (this.laserMusicTimer !== null) return
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const bassPattern = [110, 110, 130.81, 110, 146.83, 146.83, 130.81, 98]
    const arpPattern = [440, 523.25, 659.25, 783.99, 659.25, 523.25, 587.33, 493.88]

    this.laserMusicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return
      const now = this.ctx.currentTime
      const step = this.laserMusicStep
      this.laserMusicStep = (step + 1) % 16

      // Basse synthwave pulsée (toutes les croches)
      const bassFreq = bassPattern[Math.floor(step / 2) % bassPattern.length]
      const bOsc = this.ctx.createOscillator()
      const bLp = this.ctx.createBiquadFilter()
      const bEnv = this.ctx.createGain()
      bOsc.type = 'sawtooth'
      bOsc.frequency.setValueAtTime(bassFreq, now)
      bLp.type = 'lowpass'
      bLp.frequency.setValueAtTime(step % 2 === 0 ? 480 : 290, now)
      bEnv.gain.setValueAtTime(0.0001, now)
      bEnv.gain.linearRampToValueAtTime(step % 2 === 0 ? 0.032 : 0.018, now + 0.01)
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)
      bOsc.connect(bLp)
      bLp.connect(bEnv)
      bEnv.connect(this.masterGain)
      bOsc.start(now)
      bOsc.stop(now + 0.12)

      // Arpège néon léger sur les temps pairs
      if (step % 2 === 0) {
        const arpFreq = arpPattern[(step / 2) % arpPattern.length]
        const aOsc = this.ctx.createOscillator()
        const aEnv = this.ctx.createGain()
        aOsc.type = 'triangle'
        aOsc.frequency.setValueAtTime(arpFreq, now)
        aEnv.gain.setValueAtTime(0.0001, now)
        aEnv.gain.linearRampToValueAtTime(0.018, now + 0.008)
        aEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.14)
        aOsc.connect(aEnv)
        aEnv.connect(this.masterGain)
        aOsc.start(now)
        aOsc.stop(now + 0.15)
      }
    }, 130)
  }

  stopLaserMusic() {
    if (this.laserMusicTimer !== null) {
      window.clearInterval(this.laserMusicTimer)
      this.laserMusicTimer = null
    }
  }

  // Transition audio courte et fluide à la traversée du Portail Nord (time-warp.mp3 + fallback doux)
  playPortalCross() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const played = this._playDecodedBuffer('timeWarp', { volume: 0.34, playbackRate: 1.28, fadeIn: 0.012 })
    if (played && played.gain) {
      const now = ctx.currentTime
      played.gain.gain.setValueAtTime(0.34, now + 0.42)
      played.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92)
      try {
        played.source.stop(now + 0.96)
      } catch {
        // Ignore stop race
      }
      return
    }

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(240, now)
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.24)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.56)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.07, now + 0.05)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.58)
    osc.connect(env)
    env.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.6)
  }

  // Ambiance extérieure douce (souffle d'air + ville futuriste 2046 ou brise crépusculaire 2006 quand z > 13)
  setExteriorAmbience(active, eraMode = '2046') {
    const targetEra = active ? eraMode : null
    if (this.exteriorActiveEra === targetEra) return
    this.exteriorActiveEra = targetEra

    if (!active) {
      if (this.exteriorGain && this.ctx) {
        const now = this.ctx.currentTime
        try {
          this.exteriorGain.gain.cancelScheduledValues(now)
          this.exteriorGain.gain.setTargetAtTime(0.0001, now, 0.25)
        } catch {
          // Ignore
        }
      }
      return
    }

    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    if (!this.exteriorGain) {
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, ctx.currentTime)
      gain.connect(this.masterGain)
      this.exteriorGain = gain

      // Souffle d'air filtré continu très doux (0 fichier externe requis)
      const len = ctx.sampleRate * 2
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let prev = 0
      for (let i = 0; i < len; i += 1) {
        prev = prev * 0.96 + (Math.random() * 2 - 1) * 0.04
        data[i] = prev * 3.2
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buf
      noise.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(520, ctx.currentTime)
      noise.connect(lp)
      lp.connect(gain)
      noise.start(ctx.currentTime)
      this.exteriorNodes.push(noise, lp, gain)

      // Si le mp3 ville 2046 est déjà décodé, l'ajoute très discrètement en couche de fond
      const cityBuf = this.buffers.get('city2046Ambience')
      if (cityBuf) {
        const citySrc = ctx.createBufferSource()
        citySrc.buffer = cityBuf
        citySrc.loop = true
        const cityGain = ctx.createGain()
        cityGain.gain.setValueAtTime(0.45, ctx.currentTime)
        citySrc.connect(cityGain)
        cityGain.connect(gain)
        citySrc.start(ctx.currentTime)
        this.exteriorNodes.push(citySrc, cityGain)
      }
    }

    const now = ctx.currentTime
    const targetVol = eraMode === '2046' ? 0.14 : 0.075
    this.exteriorGain.gain.cancelScheduledValues(now)
    this.exteriorGain.gain.setTargetAtTime(targetVol, now, 0.35)
  }

  playTeleportWarp() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const peakTime = now + 0.55

    // 1. Balayage fréquentiel ascendant (accélération 0 -> 0.55 s)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.setValueAtTime(3.0, now)
    bp.frequency.setValueAtTime(280, now)
    bp.frequency.exponentialRampToValueAtTime(2600, peakTime)
    bp.connect(this.masterGain)

    const warpVoices = [
      { type: 'sawtooth', f0: 120, f1: 880, peak: 0.05 },
      { type: 'sine', f0: 180, f1: 1320, peak: 0.045 },
    ]
    warpVoices.forEach(({ type, f0, f1, peak }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(f0, now)
      osc.frequency.exponentialRampToValueAtTime(f1, peakTime)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(peak, peakTime - 0.04)
      env.gain.exponentialRampToValueAtTime(0.0001, peakTime + 0.09)
      osc.connect(env)
      env.connect(bp)
      osc.start(now)
      osc.stop(peakTime + 0.12)
    })

    // 2. Impact sub-bass au pic exact de téléportation (0.55 s)
    const sub = ctx.createOscillator()
    const subEnv = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(118, peakTime)
    sub.frequency.exponentialRampToValueAtTime(36, peakTime + 0.42)
    subEnv.gain.setValueAtTime(0.0001, peakTime)
    subEnv.gain.linearRampToValueAtTime(0.11, peakTime + 0.02)
    subEnv.gain.exponentialRampToValueAtTime(0.0001, peakTime + 0.45)
    sub.connect(subEnv)
    subEnv.connect(this.masterGain)
    sub.start(peakTime)
    sub.stop(peakTime + 0.48)

    // 3. Réverbération synthétique cristalline (échos décroissants 0.55 s -> 1.25 s)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(3200, peakTime)
    lp.connect(this.masterGain)

    const shimmerTaps = [
      { freq: 659.25, delay: 0.0, peak: 0.055, dur: 0.52 },
      { freq: 987.77, delay: 0.06, peak: 0.042, dur: 0.58 },
      { freq: 1318.51, delay: 0.14, peak: 0.032, dur: 0.62 },
      { freq: 1760.0, delay: 0.24, peak: 0.02, dur: 0.65 },
    ]
    shimmerTaps.forEach(({ freq, delay, peak, dur }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const t0 = peakTime + delay
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0)
      env.gain.setValueAtTime(0.0001, t0)
      env.gain.linearRampToValueAtTime(peak, t0 + 0.02)
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(env)
      env.connect(lp)
      osc.start(t0)
      osc.stop(t0 + dur + 0.02)
    })
  }
}

export const soundEngine = new ProceduralSoundEngine()
