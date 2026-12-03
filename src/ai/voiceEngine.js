// Moteur de Reconnaissance Vocale bidirectionnel (Web Speech API — 0 € strict)
// Encapsule SpeechRecognition / webkitSpeechRecognition avec dégradation gracieuse

import { narratorEngine, resolveSpeechLang } from './narratorEngine'

const VOICE_ERRORS = {
  fr: {
    'not-allowed': 'Accès micro refusé — autorisez le microphone ou utilisez la saisie texte.',
    'service-not-allowed':
      'Service micro indisponible dans ce contexte — utilisez la saisie texte.',
    'no-speech': 'Aucune voix détectée — rapprochez-vous du micro et réessayez.',
    'audio-capture': 'Aucun microphone détecté — saisie texte active.',
    network:
      'Reconnaissance vocale indisponible hors ligne sur ce navigateur — saisie texte 100 % offline active.',
    unsupported: 'Micro non supporté sur ce navigateur — saisie texte active.',
    generic: 'Écoute vocale interrompue — vous pouvez poser votre question au clavier.',
  },
  en: {
    'not-allowed': 'Microphone permission denied — allow mic access or use text input.',
    'service-not-allowed': 'Speech recognition service unavailable — use text input.',
    'no-speech': 'No speech detected — speak closer to the mic and try again.',
    'audio-capture': 'No microphone detected — text input remains active.',
    network:
      'Browser speech recognition requires connectivity — 100% offline text input remains active.',
    unsupported: 'Microphone not supported in this browser — text input active.',
    generic: 'Voice listening interrupted — you can type your question below.',
  },
  ar: {
    'not-allowed': 'تم رفض إذن الميكروفون — اسمح بالوصول أو استخدم الإدخال النصي.',
    'service-not-allowed': 'خدمة التعرف الصوتي غير متاحة — استخدم الإدخال النصي.',
    'no-speech': 'لم يتم التقاط صوت — حاول التحدث بوضوح مرة أخرى.',
    'audio-capture': 'لم يتم العثور على ميكروفون — الإدخال النصي نشط.',
    network: 'التعرف الصوتي غير متاح دون اتصال في هذا المتصفح — الإدخال النصي المحلي يعمل بالكامل.',
    unsupported: 'الميكروفون غير مدعوم في هذا المتصفح — الإدخال النصي نشط.',
    generic: 'توقف الاستماع الصوتي — يمكنك كتابة سؤالك أدناه.',
  },
}

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function isSpeechRecognitionSupported() {
  return typeof getRecognitionConstructor() === 'function'
}

export function getVoiceErrorMessage(code, lang = 'fr') {
  const dict = VOICE_ERRORS[lang] || VOICE_ERRORS.fr
  return dict[code] || dict.generic
}

class VoiceEngine {
  constructor() {
    this.recognition = null
    this.listening = false
    this.sessionId = 0
  }

  isListening() {
    return this.listening
  }

  start({ lang = 'fr', onStart, onInterim, onFinal, onError, onEnd } = {}) {
    const Ctor = getRecognitionConstructor()
    if (typeof Ctor !== 'function') {
      onError?.({
        code: 'unsupported',
        message: getVoiceErrorMessage('unsupported', lang),
      })
      return false
    }

    // Coupe immédiatement la synthèse vocale et toute écoute précédente
    narratorEngine.stop()
    this.stop()

    const currentSession = this.sessionId + 1
    this.sessionId = currentSession

    try {
      const recognition = new Ctor()
      recognition.lang = resolveSpeechLang(lang)
      recognition.continuous = false
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      let finalDelivered = false

      recognition.onstart = () => {
        if (this.sessionId !== currentSession) return
        this.listening = true
        onStart?.()
      }

      recognition.onresult = (event) => {
        if (this.sessionId !== currentSession) return
        let interimTranscript = ''
        let finalTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const transcript = result?.[0]?.transcript || ''
          if (result.isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }

        if (interimTranscript.trim()) {
          onInterim?.(interimTranscript.trim())
        }

        if (finalTranscript.trim() && !finalDelivered) {
          finalDelivered = true
          onFinal?.(finalTranscript.trim())
        }
      }

      recognition.onerror = (event) => {
        if (this.sessionId !== currentSession) return
        this.listening = false
        const code = event?.error || 'generic'
        if (code === 'aborted') return
        onError?.({
          code,
          message: getVoiceErrorMessage(code, lang),
        })
      }

      recognition.onend = () => {
        if (this.sessionId !== currentSession) return
        this.listening = false
        this.recognition = null
        onEnd?.()
      }

      this.recognition = recognition
      this.listening = true
      recognition.start()
      return true
    } catch {
      this.listening = false
      this.recognition = null
      onError?.({
        code: 'generic',
        message: getVoiceErrorMessage('generic', lang),
      })
      return false
    }
  }

  stop() {
    this.sessionId += 1
    this.listening = false
    const active = this.recognition
    this.recognition = null
    if (!active) return
    try {
      active.onstart = null
      active.onresult = null
      active.onerror = null
      active.onend = null
      active.stop()
    } catch {
      try {
        active.abort()
      } catch {
        // Ignore
      }
    }
  }
}

export const voiceEngine = new VoiceEngine()
