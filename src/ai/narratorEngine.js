// Moteur de Voix-Off multilingue natif (Web Speech API — 0 € strict, 100 % navigateur)
// Sélection prioritaire de voix neuronales naturelles (Denise / Henri / Google / Amelie / Thomas)
// + découpage naturel par phrases avec micro-pauses + dégradation gracieuse sous Chromium headless

const LANG_MAP = {
  fr: 'fr-FR',
  'fr-fr': 'fr-FR',
  en: 'en-US',
  'en-us': 'en-US',
  ar: 'ar-SA',
  'ar-sa': 'ar-SA',
  has: 'ar-SA',
}

// Classement explicite de qualité vocale (évite les vieilles voix SAPI robotiques Hortense/Paul)
const PREFERRED_VOICE_PATTERNS = {
  fr: [
    /microsoft\s+denise\s+online\s*\(natural\)/i,
    /microsoft\s+henri\s+online\s*\(natural\)/i,
    /denise.*natural|natural.*denise/i,
    /henri.*natural|natural.*henri/i,
    /google\s+fran[cç]ais/i,
    /\bam[eé]lie\b/i,
    /\bthomas\b/i,
    /natural|neural|online/i,
  ],
  en: [
    /microsoft\s+(aria|jenny|guy)\s+online\s*\(natural\)/i,
    /google\s+us\s+english|google\s+uk\s+english/i,
    /\bsamantha\b|\bdaniel\b/i,
    /natural|neural|online/i,
  ],
  ar: [
    /microsoft\s+(zariyah|hamed|salma)\s+online\s*\(natural\)/i,
    /google\s+.*arab/i,
    /natural|neural|online/i,
  ],
}

const LEGACY_ROBOTIC_PATTERN = /\b(hortense|paul|julie|david|zira|hedda)\b/i
const SENTENCE_PAUSE_MS = 165

export function resolveSpeechLang(lang = 'fr-FR') {
  const key = String(lang || 'fr-FR').toLowerCase()
  return LANG_MAP[key] || lang || 'fr-FR'
}

export function isSpeechSynthesisSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

function splitSentences(rawText) {
  const cleaned = String(rawText || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return []
  const chunks = cleaned
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return chunks.length > 0 ? chunks : [cleaned]
}

class NarratorEngine {
  constructor() {
    this.muted = false
    this.voiceCache = {}
    this.activeOnEnd = null
    this.sequenceId = 0
    this.pauseTimer = null
    this._bindVoicesChanged()
  }

  _isSupported() {
    return isSpeechSynthesisSupported()
  }

  _bindVoicesChanged() {
    if (!this._isSupported()) return
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.voiceCache = {}
      })
    } catch {
      // Ignore si addEventListener n'est pas disponible sur speechSynthesis
    }
  }

  _pickVoiceForLang(bcp47) {
    if (!this._isSupported()) return null
    const prefix = bcp47.split('-')[0].toLowerCase()
    try {
      const voices = window.speechSynthesis.getVoices() || []
      if (voices.length === 0) return this.voiceCache[prefix] || null

      const exactMatcher = new RegExp(`^${prefix}\\b`, 'i')
      const matching = voices.filter((v) => exactMatcher.test(v.lang))
      if (matching.length === 0) return null

      const patterns = PREFERRED_VOICE_PATTERNS[prefix] || [/natural|neural|online/i]
      for (const pattern of patterns) {
        const hit = matching.find((v) => pattern.test(v.name))
        if (hit) {
          this.voiceCache[prefix] = hit
          return hit
        }
      }

      // Écarte les anciennes voix Windows robotiques (Hortense / Paul) si une autre voix existe
      const modernFallback =
        matching.find((v) => !LEGACY_ROBOTIC_PATTERN.test(v.name)) || matching[0]

      this.voiceCache[prefix] = modernFallback
      return modernFallback
    } catch {
      return null
    }
  }

  _clearPauseTimer() {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer)
      this.pauseTimer = null
    }
  }

  speak(text, options = {}) {
    if (this.muted || !text || !this._isSupported()) {
      options.onEnd?.()
      return false
    }

    const sentences = splitSentences(text)
    if (sentences.length === 0) {
      options.onEnd?.()
      return false
    }

    try {
      this._clearPauseTimer()
      this._notifyAndClearOnEnd()
      window.speechSynthesis.cancel()

      const seqId = this.sequenceId + 1
      this.sequenceId = seqId

      const bcp47 = resolveSpeechLang(options.lang || 'fr-FR')
      const rate = options.rate ?? 1.02
      const pitch = options.pitch ?? 1.0
      const volume = options.volume ?? 0.94
      const voice = this._pickVoiceForLang(bcp47)

      const finish = () => {
        if (this.sequenceId !== seqId) return
        this._clearPauseTimer()
        if (this.activeOnEnd === finish) {
          this.activeOnEnd = null
          options.onEnd?.()
        }
      }

      if (typeof options.onEnd === 'function') {
        this.activeOnEnd = finish
      }

      let startedNotified = false

      const speakAt = (idx) => {
        if (this.sequenceId !== seqId || this.muted) return
        if (idx >= sentences.length) {
          finish()
          return
        }

        const utterance = new window.SpeechSynthesisUtterance(sentences[idx])
        utterance.lang = bcp47
        utterance.rate = rate
        utterance.pitch = pitch
        utterance.volume = volume
        if (voice) {
          utterance.voice = voice
        }

        utterance.onstart = () => {
          if (this.sequenceId !== seqId) return
          if (!startedNotified) {
            startedNotified = true
            options.onStart?.()
          }
        }

        utterance.onend = () => {
          if (this.sequenceId !== seqId) return
          if (idx + 1 < sentences.length) {
            this.pauseTimer = window.setTimeout(() => {
              this.pauseTimer = null
              speakAt(idx + 1)
            }, SENTENCE_PAUSE_MS)
          } else {
            finish()
          }
        }

        utterance.onerror = () => {
          finish()
        }

        window.speechSynthesis.speak(utterance)
      }

      speakAt(0)
      return true
    } catch {
      this._notifyAndClearOnEnd()
      return false
    }
  }

  _notifyAndClearOnEnd() {
    if (typeof this.activeOnEnd === 'function') {
      const cb = this.activeOnEnd
      this.activeOnEnd = null
      cb()
    }
  }

  stop() {
    this.sequenceId += 1
    this._clearPauseTimer()
    this._notifyAndClearOnEnd()
    if (!this._isSupported()) return
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Dégradation gracieuse silencieuse
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted)
    if (this.muted) {
      this.stop()
    }
  }
}

export const narratorEngine = new NarratorEngine()
