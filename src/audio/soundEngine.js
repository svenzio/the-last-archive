// Moteur audio 100 % procédural (Web Audio API pure, 0 € strict, aucun fichier externe)

class ProceduralSoundEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.ambientStarted = false
    this.muted = false
    this.ambientNodes = []
    this.cinematicNodes = []
    this.cinematicGain = null
    this.completeTimer = null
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
    return this.ctx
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

  playTimeWarp() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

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

    const now = ctx.currentTime
    const scoreGain = ctx.createGain()
    scoreGain.gain.setValueAtTime(0.0001, now)
    scoreGain.gain.linearRampToValueAtTime(0.08, now + 1.8)
    scoreGain.connect(this.masterGain)

    // Filtre passe-bas évolutif sur 35 secondes
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.setValueAtTime(1.8, now)
    filter.frequency.setValueAtTime(180, now)
    filter.frequency.linearRampToValueAtTime(620, now + 18)
    filter.frequency.linearRampToValueAtTime(360, now + 35)
    filter.connect(scoreGain)

    // LFO lent d'oscillation atmosphérique
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(0.14, now)
    lfoGain.gain.setValueAtTime(42, now)
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start(now)

    // Nappe cinématique évolutive (Ré1 + La1 + Mi2 + Fa#2 doux)
    const chord = [
      { type: 'sine', freq: 73.42, gain: 0.48 },
      { type: 'triangle', freq: 110.0, gain: 0.25 },
      { type: 'sawtooth', freq: 146.83, gain: 0.12 },
      { type: 'sine', freq: 220.0, gain: 0.16 },
    ]

    const created = [lfo, lfoGain, filter, scoreGain]
    chord.forEach(({ type, freq, gain }) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      g.gain.setValueAtTime(gain, now)
      osc.connect(g)
      g.connect(filter)
      osc.start(now)
      created.push(osc, g)
    })

    this.cinematicGain = scoreGain
    this.cinematicNodes = created
  }

  stopCinematicScore() {
    if (!this.ctx || this.cinematicNodes.length === 0) return
    const now = this.ctx.currentTime
    const nodesToStop = this.cinematicNodes
    const gainNode = this.cinematicGain
    this.cinematicNodes = []
    this.cinematicGain = null

    if (gainNode) {
      try {
        gainNode.gain.cancelScheduledValues(now)
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now)
        gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.45)
      } catch {
        // Ignore
      }
    }

    setTimeout(() => {
      nodesToStop.forEach((node) => {
        try {
          if (typeof node.stop === 'function') node.stop()
          if (typeof node.disconnect === 'function') node.disconnect()
        } catch {
          // Ignore already stopped
        }
      })
    }, 520)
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
    if (!this.ctx || !this.masterGain) return

    const now = this.ctx.currentTime
    const current = this.masterGain.gain.value
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setValueAtTime(current, now)
    this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0.0 : 1.0, now + 0.18)
  }

  playOpenArchive() {
    const ctx = this._ensureContext()
    if (!ctx || !this.masterGain) return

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
