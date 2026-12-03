// Moteur de Voix-Off multilingue natif (Web Speech API — 0 € strict, 100 % navigateur)
// Support FR (fr-FR), EN (en-US), AR (ar-SA) + dégradation gracieuse sous Chromium headless

const LANG_MAP = {
  fr: 'fr-FR',
  'fr-fr': 'fr-FR',
  en: 'en-US',
  'en-us': 'en-US',
  ar: 'ar-SA',
  'ar-sa': 'ar-SA',
}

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

class NarratorEngine {
  constructor() {
    this.muted = false
    this.voiceCache = {}
    this.activeOnEnd = null
  }

  _isSupported() {
    return isSpeechSynthesisSupported()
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

      const preferred =
        matching.find((v) =>
          /natural|neural|denise|henri|thomas|amelie|aria|guy|zariyah|hamed|google/i.test(v.name),
        ) ||
        matching.find((v) => v.localService) ||
        matching[0]

      this.voiceCache[prefix] = preferred
      return preferred
    } catch {
      return null
    }
  }

  speak(text, options = {}) {
    if (this.muted || !text || !this._isSupported()) {
      options.onEnd?.()
      return false
    }
    try {
      this._notifyAndClearOnEnd()
      window.speechSynthesis.cancel()

      const bcp47 = resolveSpeechLang(options.lang || 'fr-FR')
      const utterance = new window.SpeechSynthesisUtterance(text)
      utterance.lang = bcp47
      utterance.rate = options.rate ?? 0.96
      utterance.pitch = options.pitch ?? 0.98
      utterance.volume = options.volume ?? 0.92

      const voice = this._pickVoiceForLang(bcp47)
      if (voice) {
        utterance.voice = voice
      }

      if (typeof options.onEnd === 'function') {
        const done = () => {
          if (this.activeOnEnd === done) {
            this.activeOnEnd = null
            options.onEnd()
          }
        }
        this.activeOnEnd = done
        utterance.onend = done
        utterance.onerror = done
      }

      if (typeof options.onStart === 'function') {
        utterance.onstart = () => options.onStart()
      }

      window.speechSynthesis.speak(utterance)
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
