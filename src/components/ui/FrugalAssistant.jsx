import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  ENGINE_FOOTPRINT_LABEL,
  QUICK_SUGGESTIONS,
  queryFrugalGuide,
} from '../../ai/frugalGuide'
import { narratorEngine } from '../../ai/narratorEngine'
import { soundEngine } from '../../audio/soundEngine'
import { isSpeechRecognitionSupported, voiceEngine } from '../../ai/voiceEngine'

const WAVE_BAR_COUNT = 26
const WAVE_BARS = new Float32Array(WAVE_BAR_COUNT)

const UI_COPY = {
  fr: {
    eyebrow: 'DÉFI FST NOUAKCHOTT · IA FRUGALE 100 % OFFLINE',
    title: 'Guide Archivistique Local',
    placeholder: 'Posez une question sur une innovation (2006–2046)...',
    send: 'Interroger',
    close: 'Fermer',
    welcome:
      'Moteur BM25 local prêt. Posez une question à la voix ou au clavier sur les 5 innovations 2006–2046, le Portail Nord ou les commandes — aucun appel réseau n’est effectué.',
    networkZero: '0 requête réseau · 0 octet externe',
    offlineMode: 'OFFLINE READY · HORS LIGNE ACTIF',
    onlineReady: 'OFFLINE READY · CACHE LOCAL',
    sourceLabel: 'SOURCE',
    latencyLabel: 'INFÉRENCE',
    micIdle: "PARLER À L'ARCHIVE",
    micListening: 'ÉCOUTE EN COURS...',
    micUnsupported: 'Micro non supporté sur ce navigateur — saisie texte active',
    voiceReplyOn: 'VOIX OS : ON',
    voiceReplyOff: 'VOIX OS : OFF',
    voiceReplyMuted: 'VOIX OS : MUET',
    statusListening: 'MICRO ACTIF · PARLEZ MAINTENANT',
    statusSpeaking: 'SYNTHÈSE OS EN COURS...',
    statusReady: 'HOLO-TRANSMISSION ACTIVE · TOUCHE [V]',
  },
  en: {
    eyebrow: 'FST NOUAKCHOTT CHALLENGE · 100% OFFLINE FRUGAL AI',
    title: 'Local Archival Guide',
    placeholder: 'Ask about any 2006–2046 breakthrough or control...',
    send: 'Query',
    close: 'Close',
    welcome:
      'Local BM25 RAG engine ready. Speak or type about the 5 breakthroughs (2006–2046), the North Portal, or controls — zero external API or network calls.',
    networkZero: '0 network requests · 0 external bytes',
    offlineMode: 'OFFLINE READY · AIRPLANE MODE',
    onlineReady: 'OFFLINE READY · LOCAL INDEX',
    sourceLabel: 'SOURCE',
    latencyLabel: 'INFERENCE',
    micIdle: 'SPEAK TO ARCHIVE',
    micListening: 'LISTENING...',
    micUnsupported: 'Microphone not supported on this browser — text input active',
    voiceReplyOn: 'OS VOICE : ON',
    voiceReplyOff: 'OS VOICE : OFF',
    voiceReplyMuted: 'OS VOICE : MUTED',
    statusListening: 'MIC ACTIVE · SPEAK NOW',
    statusSpeaking: 'OS VOICE ACTIVE...',
    statusReady: 'HOLO-TRANSMISSION READY · KEY [V]',
  },
  ar: {
    eyebrow: 'تحدي كلية العلوم والتقنيات نواكشوط · ذكاء اصطناعي مقتصد محلي',
    title: 'الدليل الأرشيفي المحلي',
    placeholder: 'اطرح سؤالاً حول ابتكارات 2006–2046 أو أوامر الزيارة...',
    send: 'بحث',
    close: 'إغلاق',
    welcome:
      'محرك البحث المحلي BM25 جاهز للعمل دون اتصال بالإنترنت. اسأل بالصوت أو الكتابة عن الابتكارات الخمسة أو البوابة الشمالية دون أي طلب شبكي.',
    networkZero: '0 طلب شبكي · 0 بايت خارجي',
    offlineMode: 'OFFLINE READY · وضع عدم الاتصال',
    onlineReady: 'OFFLINE READY · فهرس محلي',
    sourceLabel: 'المصدر',
    latencyLabel: 'الاستجابة',
    micIdle: 'تحدّث إلى الأرشيف',
    micListening: 'جارٍ الاستماع...',
    micUnsupported: 'الميكروفون غير مدعوم في هذا المتصفح — الإدخال النصي نشط',
    voiceReplyOn: 'صوت النظام : ON',
    voiceReplyOff: 'صوت النظام : OFF',
    voiceReplyMuted: 'صوت النظام : صامت',
    statusListening: 'الميكروفون نشط · تحدّث الآن',
    statusSpeaking: 'جارٍ نطق الإجابة...',
    statusReady: 'البث الصوتي الهولوغرافي جاهز · [V]',
  },
}

// Visualiseur d'onde sonore 2D pur (0 draw call WebGL, 0 allocation par frame)
function VoiceWaveform({ mode }) {
  const canvasRef = useRef(null)
  const modeRef = useRef(mode)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let cssW = 240
    let cssH = 34

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = Math.max(120, Math.round(rect.width || 240))
      cssH = Math.max(28, Math.round(rect.height || 34))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(cssW * dpr)
      canvas.height = Math.floor(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    let ro = null
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(syncSize)
      ro.observe(canvas)
    }

    let rafId = 0
    const startMs = performance.now()

    const renderWave = (now) => {
      const t = (now - startMs) / 1000
      const activeMode = modeRef.current

      ctx.clearRect(0, 0, cssW, cssH)

      const cy = cssH * 0.5
      const step = cssW / WAVE_BAR_COUNT
      const barW = Math.max(2, step * 0.48)

      // Ligne centrale d'oscilloscope
      ctx.fillStyle = 'rgba(237, 231, 220, 0.12)'
      ctx.fillRect(0, Math.round(cy), cssW, 1)

      if (activeMode === 'listening') {
        ctx.fillStyle = '#22d3ee'
      } else if (activeMode === 'speaking') {
        ctx.fillStyle = '#7ce8b8'
      } else {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.34)'
      }

      for (let i = 0; i < WAVE_BAR_COUNT; i += 1) {
        const norm = (i / (WAVE_BAR_COUNT - 1)) * 2 - 1
        const envelope = Math.max(0.18, 1 - norm * norm * 0.78)
        let target = 0.08
        if (activeMode === 'listening') {
          const wave =
            0.5 +
            0.3 * Math.sin(t * 9.5 + i * 0.65) +
            0.2 * Math.cos(t * 14.2 - i * 1.1)
          target = (0.2 + wave * 0.78) * envelope
        } else if (activeMode === 'speaking') {
          const wave =
            0.48 +
            0.32 * Math.sin(t * 6.8 + i * 0.52) +
            0.2 * Math.sin(t * 11.4 + i * 0.95)
          target = (0.16 + wave * 0.68) * envelope
        } else {
          target = (0.08 + 0.06 * Math.sin(t * 1.8 + i * 0.45)) * envelope
        }

        WAVE_BARS[i] += (target - WAVE_BARS[i]) * 0.22
        const barH = Math.max(2, WAVE_BARS[i] * (cssH - 6))
        const x = i * step + (step - barW) * 0.5
        ctx.fillRect(x, cy - barH * 0.5, barW, barH)
      }

      rafId = window.requestAnimationFrame(renderWave)
    }

    rafId = window.requestAnimationFrame(renderWave)
    return () => {
      window.cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={`frugal-wave-canvas frugal-wave-canvas--${mode}`}
      aria-hidden="true"
    />
  )
}

export function FrugalAssistant() {
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const mountedRef = useRef(true)
  const handledVoiceNonceRef = useRef(0)
  const handledForgeNonceRef = useRef(0)
  const speakTimerRef = useRef(null)
  const titleId = useId()

  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const guideVoiceNonce = useArchiveStore((state) => state.guideVoiceNonce)
  const forgeGuidePayload = useArchiveStore((state) => state.forgeGuidePayload)
  const isMuted = useArchiveStore((state) => state.isMuted)
  const setGuideOpen = useArchiveStore((state) => state.setGuideOpen)

  const [micSupported] = useState(() => isSpeechRecognitionSupported())
  const [lang, setLang] = useState('fr')
  const [query, setQuery] = useState('')
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [lastLatencyMs, setLastLatencyMs] = useState(0.18)
  // Désactivé par défaut (mode HOLO-TRANSMISSION Web Audio) ; activable à la demande via "VOIX OS"
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [voiceNotice, setVoiceNotice] = useState('')
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: UI_COPY.fr.welcome,
      sourceId: 'ARCH-SYS-000',
      latencyMs: 0.18,
    },
  ])

  const clearSpeakTimer = useCallback(() => {
    if (speakTimerRef.current) {
      window.clearTimeout(speakTimerRef.current)
      speakTimerRef.current = null
    }
  }, [])

  const stopAllAudio = useCallback(() => {
    clearSpeakTimer()
    voiceEngine.stop()
    narratorEngine.stop()
  }, [clearSpeakTimer])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopAllAudio()
    }
  }, [stopAllAudio])

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isGuideOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else {
      stopAllAudio()
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [isGuideOpen, stopAllAudio])

  // Coupe la synthèse vocale si le son global [M] est muté
  useEffect(() => {
    if (isMuted) {
      clearSpeakTimer()
      narratorEngine.stop()
    }
  }, [isMuted, clearSpeakTimer])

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

  const speakResponse = useCallback(
    (text, targetLang) => {
      if (!voiceReplyEnabled || isMuted || !text) return
      clearSpeakTimer()
      const started = narratorEngine.speak(text, {
        lang: targetLang,
        onStart: () => {
          if (mountedRef.current) setIsSpeaking(true)
        },
        onEnd: () => {
          clearSpeakTimer()
          if (mountedRef.current) setIsSpeaking(false)
        },
      })
      if (started && mountedRef.current) {
        setIsSpeaking(true)
        // Filet de sécurité si un navigateur headless n'émet jamais onend
        const maxMs = Math.min(18_000, Math.max(2500, text.length * 68))
        speakTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current) setIsSpeaking(false)
        }, maxMs)
      }
    },
    [voiceReplyEnabled, isMuted, clearSpeakTimer],
  )

  const runQuery = useCallback(
    (textToRun, targetLang = lang) => {
      const trimmed = String(textToRun || '').trim()
      if (!trimmed) return

      const result = queryFrugalGuide(trimmed, targetLang)
      setLastLatencyMs(result.latencyMs)

      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `u-${Date.now()}`, role: 'user', text: trimmed },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: result.text,
          sourceId: result.sourceId,
          latencyMs: result.latencyMs,
          isOutOfScope: result.isOutOfScope,
        },
      ])
      setQuery('')
      if (voiceReplyEnabled && !isMuted) {
        speakResponse(result.text, targetLang)
      } else {
        soundEngine.playHoloTransmission(0.65)
      }
    },
    [lang, voiceReplyEnabled, isMuted, speakResponse],
  )

  const startVoiceCapture = useCallback(
    (captureLang = lang) => {
      if (!micSupported) return
      clearSpeakTimer()
      narratorEngine.stop()
      setIsSpeaking(false)
      setVoiceNotice('')
      setInterimText('')

      voiceEngine.start({
        lang: captureLang,
        onStart: () => {
          if (!mountedRef.current) return
          setIsListening(true)
        },
        onInterim: (partial) => {
          if (!mountedRef.current) return
          setInterimText(partial)
        },
        onFinal: (finalTranscript) => {
          if (!mountedRef.current) return
          setInterimText('')
          setIsListening(false)
          runQuery(finalTranscript, captureLang)
        },
        onError: (err) => {
          if (!mountedRef.current) return
          setIsListening(false)
          setInterimText('')
          setVoiceNotice(err?.message || '')
        },
        onEnd: () => {
          if (!mountedRef.current) return
          setIsListening(false)
        },
      })
    },
    [lang, micSupported, clearSpeakTimer, runQuery],
  )

  const startVoiceCaptureRef = useRef(startVoiceCapture)
  useEffect(() => {
    startVoiceCaptureRef.current = startVoiceCapture
  }, [startVoiceCapture])

  // Démarre l'écoute automatiquement si la modale a été ouverte via la touche [V] ou "VOCAL [V]"
  useEffect(() => {
    if (!isGuideOpen || guideVoiceNonce === 0) return
    if (handledVoiceNonceRef.current === guideVoiceNonce) return
    handledVoiceNonceRef.current = guideVoiceNonce

    if (micSupported) {
      const timerId = window.setTimeout(() => {
        if (mountedRef.current && useArchiveStore.getState().isGuideOpen) {
          startVoiceCaptureRef.current()
        }
      }, 60)
      return () => window.clearTimeout(timerId)
    }
    return undefined
  }, [isGuideOpen, guideVoiceNonce, micSupported])

  // Reçoit une synthèse envoyée depuis la Forge d'Avenir 2046 ("ENVOYER AU GUIDE IA")
  useEffect(() => {
    if (!isGuideOpen || !forgeGuidePayload) return undefined
    if (handledForgeNonceRef.current === forgeGuidePayload.nonce) return undefined
    handledForgeNonceRef.current = forgeGuidePayload.nonce

    const timerId = window.setTimeout(() => {
      if (!mountedRef.current) return
      const { code, title, year, summary, pair, impact } = forgeGuidePayload
      const userLine = `Analyse de synthèse Forge [${code}] : ${title} (${year})`
      const replyLine = `Synthèse validée (${pair[0]} + ${pair[1]}) — ${summary} Indices projetés : Écologie ${impact.ecologie} %, Santé ${impact.sante} %, Accessibilité ${impact.accessibilite} %.`
      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `u-forge-${Date.now()}`, role: 'user', text: userLine },
        {
          id: `a-forge-${Date.now() + 1}`,
          role: 'assistant',
          text: replyLine,
          sourceId: code,
          latencyMs: 0.14,
        },
      ])
      soundEngine.playHoloTransmission(0.75)
    }, 20)

    return () => window.clearTimeout(timerId)
  }, [isGuideOpen, forgeGuidePayload])

  const copy = UI_COPY[lang]
  const isRtl = lang === 'ar'
  const isVoiceReplyEffective = voiceReplyEnabled && !isMuted
  const activeVoiceMode = isListening
    ? 'listening'
    : isSpeaking && !isMuted
      ? 'speaking'
      : 'idle'

  const handleToggleMic = () => {
    if (!micSupported) {
      setVoiceNotice(copy.micUnsupported)
      inputRef.current?.focus()
      return
    }
    if (isListening) {
      voiceEngine.stop()
      setIsListening(false)
      setInterimText('')
      return
    }
    startVoiceCapture(lang)
  }

  const handleToggleVoiceReply = () => {
    setVoiceReplyEnabled((prev) => {
      const next = !prev
      if (!next) {
        clearSpeakTimer()
        narratorEngine.stop()
        setIsSpeaking(false)
      }
      return next
    })
  }

  const handleLanguageChange = (nextLang) => {
    stopAllAudio()
    setIsListening(false)
    setIsSpeaking(false)
    setInterimText('')
    setVoiceNotice('')
    setLang(nextLang)
    setMessages((prev) => [
      ...prev.slice(-5),
      {
        id: `lang-${Date.now()}`,
        role: 'assistant',
        text: UI_COPY[nextLang].welcome,
        sourceId: 'ARCH-SYS-000',
        latencyMs: 0.12,
      },
    ])
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    runQuery(query, lang)
  }

  const handleClose = () => {
    stopAllAudio()
    setIsListening(false)
    setIsSpeaking(false)
    setInterimText('')
    setVoiceNotice('')
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setGuideOpen(false)
  }

  const voiceStatusText = !micSupported
    ? copy.micUnsupported
    : voiceNotice
      ? voiceNotice
      : isListening
        ? copy.statusListening
        : isSpeaking && !isMuted
          ? copy.statusSpeaking
          : copy.statusReady

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog frugal-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isGuideOpen && (
        <section className="archive-sheet" dir={isRtl ? 'rtl' : 'ltr'}>
          <header className="archive-sheet__header frugal-header">
            <div className="frugal-header__top">
              <span className="archive-tag">{copy.eyebrow}</span>
              <div className="frugal-lang-group" role="group" aria-label="Langue / Language">
                {['fr', 'en', 'ar'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={`frugal-lang-btn ${lang === code ? 'frugal-lang-btn--active' : ''}`}
                    onClick={() => handleLanguageChange(code)}
                    aria-pressed={lang === code}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              {copy.title}
            </h1>

            {/* Bandeau de télémétrie frugale en direct */}
            <div className="frugal-telemetry" aria-label="Télémétrie frugale">
              <span className="frugal-telemetry__badge">
                {isOnline ? copy.onlineReady : copy.offlineMode}
              </span>
              <span>
                {copy.latencyLabel} : {lastLatencyMs.toFixed(2)} ms
              </span>
              <span>{ENGINE_FOOTPRINT_LABEL}</span>
              <span>{copy.networkZero}</span>
            </div>
          </header>

          <div className="archive-sheet__body frugal-body">
            {/* Console de Dialogue Vocal Bidirectionnel + Visualiseur d'Onde */}
            <div className="frugal-voice-bar" data-voice-mode={activeVoiceMode}>
              <div className="frugal-voice-controls">
                <button
                  type="button"
                  className={`frugal-mic-btn ${
                    isListening ? 'frugal-mic-btn--listening' : ''
                  } ${!micSupported ? 'frugal-mic-btn--unsupported' : ''}`}
                  aria-pressed={isListening}
                  aria-disabled={!micSupported || undefined}
                  onClick={handleToggleMic}
                >
                  <svg
                    className="frugal-mic-btn__icon"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    aria-hidden="true"
                  >
                    <rect x="4.8" y="1.5" width="4.4" height="6.8" rx="2.2" />
                    <path
                      d="M2.8 6.8a4.2 4.2 0 0 0 8.4 0M7 11v1.8M5 12.8h4"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{isListening ? copy.micListening : copy.micIdle}</span>
                </button>

                <VoiceWaveform mode={activeVoiceMode} />

                <button
                  type="button"
                  className={`frugal-voice-toggle ${
                    isVoiceReplyEffective ? 'frugal-voice-toggle--on' : ''
                  }`}
                  aria-pressed={isVoiceReplyEffective}
                  onClick={handleToggleVoiceReply}
                >
                  {isMuted
                    ? copy.voiceReplyMuted
                    : voiceReplyEnabled
                      ? copy.voiceReplyOn
                      : copy.voiceReplyOff}
                </button>
              </div>

              <div className="frugal-voice-status" role="status" aria-live="polite">
                <span
                  className={`frugal-voice-dot frugal-voice-dot--${activeVoiceMode}`}
                  aria-hidden="true"
                />
                <span>{interimText ? `« ${interimText} »` : voiceStatusText}</span>
              </div>
            </div>

            {/* Suggestions rapides cliquables */}
            <div className="frugal-suggestions">
              {QUICK_SUGGESTIONS[lang].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="frugal-chip"
                  onClick={() => runQuery(suggestion, lang)}
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {/* Fil d'échanges RAG local */}
            <div className="frugal-thread" aria-live="polite">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={`frugal-msg frugal-msg--${msg.role} ${
                    msg.isOutOfScope ? 'frugal-msg--oos' : ''
                  }`}
                >
                  <p className="frugal-msg__text">{msg.text}</p>
                  {msg.role === 'assistant' && (
                    <div className="frugal-msg__meta">
                      <span className="frugal-source-tag">
                        {copy.sourceLabel} : [{msg.sourceId}]
                      </span>
                      <span>{msg.latencyMs.toFixed(2)} ms</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>

          <footer className="archive-sheet__footer frugal-footer">
            <form className="frugal-input-form" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                className="frugal-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.placeholder}
                aria-label={copy.placeholder}
                autoFocus
              />
              <button type="submit" className="index-read-btn">
                {copy.send}
              </button>
            </form>

            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn">
                {copy.close}
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
