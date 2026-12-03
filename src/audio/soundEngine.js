// Moteur audio 100 % procédural (Web Audio API pure, 0 € strict, aucun fichier externe)

class ProceduralSoundEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.ambientStarted = false
    this.muted = false
    this.ambientNodes = []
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
}

export const soundEngine = new ProceduralSoundEngine()
