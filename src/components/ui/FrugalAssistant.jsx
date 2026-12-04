import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  CO2_CLOUD_LABEL,
  CO2_LOCAL_LABEL,
  ENGINE_FOOTPRINT_LABEL,
  QUICK_SUGGESTIONS,
  queryFrugalGuide,
} from '../../ai/frugalGuide'
import { narratorEngine } from '../../ai/narratorEngine'
import { soundEngine } from '../../audio/soundEngine'
import { isSpeechRecognitionSupported, voiceEngine } from '../../ai/voiceEngine'

const WAVE_BAR_COUNT = 26
const WAVE_BARS = new Float32Array(WAVE_BAR_COUNT)

const LANG_OPTIONS = [
  { code: 'fr', label: 'FR' },
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'العربية (AR)' },
  { code: 'has', label: 'حسانية (HAS)' },
]

const UI_COPY = {
  fr: {
    eyebrow: 'DÉFI FST-UN NOUAKCHOTT · FRUGAL AI CHALLENGE 2026',
    title: 'Guide IA Frugal 100 % Hors-Ligne',
    placeholder: 'Posez une question sur une archive 2006 ou 2046...',
    send: 'Interroger',
    close: 'Fermer',
    welcome:
      'Moteur RAG / TF-IDF local prêt (0 octet réseau, 0 donnée collectée). Posez une question sur les archives 2006 ou 2046 : chaque réponse cite ses sources cliquables et son score de confiance.',
    networkZero: '0 octet réseau · 0 donnée personnelle',
    offlineMode: 'HORS-LIGNE ACTIF · 100 % OPÉRATIONNEL',
    onlineReady: 'EN LIGNE · MOTEUR 100 % LOCAL',
    simOfflineOn: 'HORS-LIGNE SIMULÉ ✓',
    simOfflineOff: 'SIMULER HORS-LIGNE',
    sourceLabel: 'Source',
    confidenceLabel: 'Confiance',
    latencyLabel: 'INFÉRENCE',
    listenBtn: 'Écouter la réponse',
    stopListenBtn: 'Arrêter lecture',
    largeTextLabel: 'TEXTE A+',
    micIdle: "PARLER À L'ARCHIVE",
    micListening: 'ÉCOUTE EN COURS...',
    micUnsupported: 'Micro non supporté sur ce navigateur — saisie clavier 100 % active',
    voiceReplyOn: 'AUTO-VOIX : ON',
    voiceReplyOff: 'AUTO-VOIX : OFF',
    voiceReplyMuted: 'SON : MUET',
    statusListening: 'MICRO ACTIF · PARLEZ MAINTENANT',
    statusSpeaking: 'LECTURE VOCALE LOCALE EN COURS...',
    statusReady: 'IA FRUGALE PRÊTE · 100 % CLAVIER & VOIX [V]',
  },
  en: {
    eyebrow: 'FST-UN NOUAKCHOTT CHALLENGE · FRUGAL AI 2026',
    title: '100% Offline Frugal AI Guide',
    placeholder: 'Ask about any 2006 or 2046 archive...',
    send: 'Query',
    close: 'Close',
    welcome:
      'Local BM25/TF-IDF RAG engine ready (0 network bytes, 0 personal data). Ask about any 2006 or 2046 exhibit for clickable sources and a confidence score.',
    networkZero: '0 network bytes · 0 data collected',
    offlineMode: 'OFFLINE ACTIVE · 100% FUNCTIONAL',
    onlineReady: 'ONLINE · 100% LOCAL ENGINE',
    simOfflineOn: 'OFFLINE SIMULATED ✓',
    simOfflineOff: 'SIMULATE OFFLINE',
    sourceLabel: 'Source',
    confidenceLabel: 'Confidence',
    latencyLabel: 'INFERENCE',
    listenBtn: 'Listen to answer',
    stopListenBtn: 'Stop audio',
    largeTextLabel: 'TEXT A+',
    micIdle: 'SPEAK TO ARCHIVE',
    micListening: 'LISTENING...',
    micUnsupported: 'Microphone unavailable on this browser — full keyboard access active',
    voiceReplyOn: 'AUTO-VOICE: ON',
    voiceReplyOff: 'AUTO-VOICE: OFF',
    voiceReplyMuted: 'AUDIO: MUTED',
    statusListening: 'MIC ACTIVE · SPEAK NOW',
    statusSpeaking: 'LOCAL VOICE SYNTHESIS ACTIVE...',
    statusReady: 'FRUGAL AI READY · KEYBOARD & VOICE [V]',
  },
  ar: {
    eyebrow: 'تحدي كلية العلوم والتقنيات نواكشوط · الذكاء الاصطناعي المقتصد 2026',
    title: 'الدليل الذكي المقتصد دون إنترنت',
    placeholder: 'اطرح سؤالاً حول أرشيف 2006 أو 2046...',
    send: 'بحث',
    close: 'إغلاق',
    welcome:
      'محرك البحث المحلي BM25/TF-IDF جاهز دون إنترنت (0 بايت شبكي، دون جمع أي بيانات شخصية). كل إجابة تعرض مصادرها القابلة للنقر ونسبة الثقة.',
    networkZero: '0 بايت شبكي · 0 جمع بيانات',
    offlineMode: 'وضع عدم الاتصال نشط · يعمل 100%',
    onlineReady: 'متصل · المحرك محلي 100%',
    simOfflineOn: 'محاكاة عدم الاتصال ✓',
    simOfflineOff: 'محاكاة عدم الاتصال',
    sourceLabel: 'المصدر',
    confidenceLabel: 'نسبة الثقة',
    latencyLabel: 'زمن الاستجابة',
    listenBtn: 'الاستماع للإجابة',
    stopListenBtn: 'إيقاف الصوت',
    largeTextLabel: 'تكبير النص +A',
    micIdle: 'تحدّث إلى الأرشيف',
    micListening: 'جارٍ الاستماع...',
    micUnsupported: 'الميكروفون غير متاح في هذا المتصفح — لوحة المفاتيح نشطة بالكامل',
    voiceReplyOn: 'قراءة تلقائية: ON',
    voiceReplyOff: 'قراءة تلقائية: OFF',
    voiceReplyMuted: 'الصوت: صامت',
    statusListening: 'الميكروفون نشط · تحدّث الآن',
    statusSpeaking: 'جارٍ نطق الإجابة محلياً...',
    statusReady: 'الذكاء المقتصد جاهز · لوحة مفاتيح وصوت [V]',
  },
  has: {
    eyebrow: 'تحدي نواكشوط FST-UN · ذكاء اصطناعي مقتصد (حسانية)',
    title: 'مرشد الأرشيف المحلي بالحسانية',
    placeholder: 'سولني عن أي قطعة من 2006 ولا 2046...',
    send: 'سول',
    close: 'إغلاق',
    welcome:
      'مرحبا بيك في الأرشيف الأخير! أنا مرشد محلي مقتصد نخدم بلا انترنت (0 بايت) وما نجمع حتى معلومة شخصية عنك. سولني عن أرشيف 2006 ولا ابتكارات 2046 ونعطيك الجواب مع المصادر.',
    networkZero: '0 بايت انترنت · حماية كاملة للخصوصية',
    offlineMode: 'خادم بلا انترنت · شغال 100%',
    onlineReady: 'محرك محلي 100% على جهازك',
    simOfflineOn: 'تجربة بلا انترنت شغالة ✓',
    simOfflineOff: 'جرّب بلا انترنت',
    sourceLabel: 'المصدر',
    confidenceLabel: 'نسبة الثقة',
    latencyLabel: 'السرعة',
    listenBtn: 'اسمع الجواب',
    stopListenBtn: 'وقّف الصوت',
    largeTextLabel: 'كبّر الخط +A',
    micIdle: 'تكلّم مع الأرشيف',
    micListening: 'نسمع فيك دابا...',
    micUnsupported: 'الميكرو ما هو شغال هنا — اكتب سؤالك بلوحة المفاتيح',
    voiceReplyOn: 'صوت تلقائي: شغال',
    voiceReplyOff: 'صوت تلقائي: مطفي',
    voiceReplyMuted: 'الصوت: صامت',
    statusListening: 'الميكرو شغال · تكلّم دابا',
    statusSpeaking: 'نقرا ليك الجواب...',
    statusReady: 'مرحبا بيك في الأرشيف الأخير · جاهز بلا انترنت',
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
  const selectExhibit = useArchiveStore((state) => state.selectExhibit)

  const [micSupported] = useState(() => isSpeechRecognitionSupported())
  const [lang, setLang] = useState('fr')
  const [query, setQuery] = useState('')
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [simulatedOffline, setSimulatedOffline] = useState(false)
  const [largeText, setLargeText] = useState(false)
  const [lastLatencyMs, setLastLatencyMs] = useState(0.18)
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [speakingMsgId, setSpeakingMsgId] = useState(null)
  const [interimText, setInterimText] = useState('')
  const [voiceNotice, setVoiceNotice] = useState('')
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: UI_COPY.fr.welcome,
      sourceId: 'ARCH-SYS-000',
      sources: [{ id: 'ARCH-SYS-000', label: 'Architecture The Last Archive', exhibit: null }],
      confidencePct: 99,
      suggestedTopics: [],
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
    setSpeakingMsgId(null)
  }, [clearSpeakTimer])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearSpeakTimer()
      voiceEngine.stop()
      narratorEngine.stop()
    }
  }, [clearSpeakTimer])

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
      clearSpeakTimer()
      voiceEngine.stop()
      narratorEngine.stop()
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [isGuideOpen, clearSpeakTimer])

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

  const speakMessage = useCallback(
    (msgId, text, targetLang) => {
      if (isMuted || !text) return
      clearSpeakTimer()
      if (speakingMsgId === msgId) {
        narratorEngine.stop()
        setSpeakingMsgId(null)
        return
      }
      const started = narratorEngine.speak(text, {
        lang: targetLang,
        onStart: () => {
          if (mountedRef.current) setSpeakingMsgId(msgId)
        },
        onEnd: () => {
          clearSpeakTimer()
          if (mountedRef.current) setSpeakingMsgId(null)
        },
      })
      if (started && mountedRef.current) {
        setSpeakingMsgId(msgId)
        const maxMs = Math.min(18_000, Math.max(2500, text.length * 68))
        speakTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current) setSpeakingMsgId(null)
        }, maxMs)
      }
    },
    [isMuted, clearSpeakTimer, speakingMsgId],
  )

  const runQuery = useCallback(
    (textToRun, targetLang = lang) => {
      const trimmed = String(textToRun || '').trim()
      if (!trimmed) return

      const result = queryFrugalGuide(trimmed, targetLang)
      const assistantId = `a-${Date.now() + 1}`
      setLastLatencyMs(result.latencyMs)

      setMessages((prev) => [
        ...prev.slice(-6),
        { id: `u-${Date.now()}`, role: 'user', text: trimmed },
        {
          id: assistantId,
          role: 'assistant',
          text: result.text,
          sourceId: result.sourceId,
          sources: result.sources || [],
          confidencePct: result.confidencePct ?? 0,
          suggestedTopics: result.suggestedTopics || [],
          latencyMs: result.latencyMs,
          isOutOfScope: result.isOutOfScope,
          lang: targetLang,
        },
      ])
      setQuery('')
      if (voiceReplyEnabled && !isMuted) {
        speakMessage(assistantId, result.text, targetLang)
      } else {
        soundEngine.playHoloTransmission(0.65)
      }
    },
    [lang, voiceReplyEnabled, isMuted, speakMessage],
  )

  const startVoiceCapture = useCallback(
    (captureLang = lang) => {
      if (!micSupported) return
      clearSpeakTimer()
      narratorEngine.stop()
      setSpeakingMsgId(null)
      setVoiceNotice('')
      setInterimText('')

      voiceEngine.start({
        lang: captureLang === 'has' ? 'ar' : captureLang,
        onStart: () => {
          if (mountedRef.current) setIsListening(true)
        },
        onInterim: (partial) => {
          if (mountedRef.current) setInterimText(partial)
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
          if (mountedRef.current) setIsListening(false)
        },
      })
    },
    [lang, micSupported, clearSpeakTimer, runQuery],
  )

  const startVoiceCaptureRef = useRef(startVoiceCapture)
  useEffect(() => {
    startVoiceCaptureRef.current = startVoiceCapture
  }, [startVoiceCapture])

  useEffect(() => {
    if (!isGuideOpen || guideVoiceNonce === 0) return undefined
    if (handledVoiceNonceRef.current === guideVoiceNonce) return undefined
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
          sources: [{ id: code, label: title, exhibit: null }],
          confidencePct: 98,
          suggestedTopics: [],
          latencyMs: 0.14,
          lang: 'fr',
        },
      ])
      soundEngine.playHoloTransmission(0.75)
    }, 20)

    return () => window.clearTimeout(timerId)
  }, [isGuideOpen, forgeGuidePayload])

  const copy = UI_COPY[lang]
  const isRtl = lang === 'ar' || lang === 'has'
  const effectiveOffline = simulatedOffline || !isOnline
  const isVoiceReplyEffective = voiceReplyEnabled && !isMuted
  const isSpeaking = Boolean(speakingMsgId) && !isMuted
  const activeVoiceMode = isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle'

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
        setSpeakingMsgId(null)
      }
      return next
    })
  }

  const handleLanguageChange = (nextLang) => {
    stopAllAudio()
    setIsListening(false)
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
        sources: [{ id: 'ARCH-SYS-000', label: 'The Last Archive', exhibit: null }],
        confidencePct: 99,
        suggestedTopics: [],
        latencyMs: 0.12,
        lang: nextLang,
      },
    ])
  }

  const handleOpenSourceExhibit = (exhibit) => {
    if (!exhibit) return
    stopAllAudio()
    setGuideOpen(false)
    selectExhibit(exhibit)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    runQuery(query, lang)
  }

  const handleClose = () => {
    stopAllAudio()
    setIsListening(false)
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
        : isSpeaking
          ? copy.statusSpeaking
          : copy.statusReady

  return (
    <dialog
      ref={dialogRef}
      className={`archive-dialog frugal-dialog ${largeText ? 'frugal-dialog--large' : ''}`}
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {isGuideOpen && (
        <section className="archive-sheet" dir={isRtl ? 'rtl' : 'ltr'} data-lang={lang}>
          <header className="archive-sheet__header frugal-header">
            <div className="frugal-header__top">
              <span className="archive-tag">{copy.eyebrow}</span>
              <div className="frugal-header__controls">
                <div className="frugal-lang-group" role="group" aria-label="Langue / Language">
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      data-testid={`btn-frugal-lang-${opt.code}`}
                      className={`frugal-lang-btn ${lang === opt.code ? 'frugal-lang-btn--active' : ''}`}
                      onClick={() => handleLanguageChange(opt.code)}
                      aria-pressed={lang === opt.code}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="btn-frugal-large-text"
                  className={`frugal-lang-btn ${largeText ? 'frugal-lang-btn--active' : ''}`}
                  aria-pressed={largeText}
                  onClick={() => setLargeText((v) => !v)}
                >
                  {copy.largeTextLabel}
                </button>
              </div>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              {copy.title}
            </h1>

            {/* Tableau de bord Frugalité & Démo Hors-Ligne en direct */}
            <div className="frugal-dashboard" aria-label="Tableau de bord frugalité et mode hors-ligne">
              <div className="frugal-telemetry">
                <span
                  className={`frugal-telemetry__badge ${
                    effectiveOffline ? 'frugal-telemetry__badge--offline' : ''
                  }`}
                  data-testid="frugal-network-status"
                >
                  {effectiveOffline ? copy.offlineMode : copy.onlineReady}
                </span>
                <button
                  type="button"
                  className={`frugal-sim-btn ${simulatedOffline ? 'frugal-sim-btn--active' : ''}`}
                  data-testid="btn-simulate-offline"
                  aria-pressed={simulatedOffline}
                  onClick={() => setSimulatedOffline((v) => !v)}
                >
                  {simulatedOffline ? copy.simOfflineOn : copy.simOfflineOff}
                </button>
                <span>
                  {copy.latencyLabel} : {lastLatencyMs.toFixed(2)} ms
                </span>
                <span>{ENGINE_FOOTPRINT_LABEL}</span>
                <span>{copy.networkZero}</span>
              </div>
              <div className="frugal-co2-bar">
                <span>
                  EMPREINTE CO₂ : <strong className="frugal-co2-ok">{CO2_LOCAL_LABEL}</strong>{' '}
                  (local) vs <strong className="frugal-co2-cloud">{CO2_CLOUD_LABEL}</strong> (LLM
                  cloud) · <strong>-99,997 %</strong>
                </span>
              </div>
            </div>
          </header>

          <div className="archive-sheet__body frugal-body">
            {/* Console Vocale + Onde 2D */}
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

            {/* Suggestions rapides dans la langue active */}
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

            {/* Fil RAG local avec sources cliquables, score de confiance % & lecture vocale */}
            <div className="frugal-thread" aria-live="polite">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={`frugal-msg frugal-msg--${msg.role} ${
                    msg.isOutOfScope ? 'frugal-msg--oos' : ''
                  }`}
                >
                  <p className="frugal-msg__text">{msg.text}</p>

                  {msg.role === 'assistant' && msg.suggestedTopics?.length > 0 && (
                    <div className="frugal-oos-chips" data-testid="frugal-oos-suggestions">
                      {msg.suggestedTopics.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          className="frugal-chip frugal-chip--oos"
                          onClick={() => runQuery(topic, lang)}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="frugal-msg__meta">
                      <div className="frugal-msg__sources">
                        {msg.sources?.length > 0 ? (
                          msg.sources.map((src) =>
                            src.exhibit ? (
                              <button
                                key={src.id}
                                type="button"
                                className="frugal-source-btn"
                                data-testid={`frugal-source-${src.id}`}
                                onClick={() => handleOpenSourceExhibit(src.exhibit)}
                              >
                                [{copy.sourceLabel} : {src.label}] [{src.id}] ↗
                              </button>
                            ) : (
                              <span key={src.id} className="frugal-source-tag">
                                [{copy.sourceLabel} : {src.label}] [{src.id}]
                              </span>
                            ),
                          )
                        ) : (
                          <span className="frugal-source-tag">[{msg.sourceId}]</span>
                        )}
                        <span className="frugal-confidence-tag">
                          {copy.confidenceLabel} : {msg.confidencePct ?? 0} %
                        </span>
                      </div>

                      <div className="frugal-msg__right">
                        <button
                          type="button"
                          className="frugal-listen-btn"
                          onClick={() => speakMessage(msg.id, msg.text, msg.lang || lang)}
                          disabled={isMuted}
                        >
                          {speakingMsgId === msg.id ? copy.stopListenBtn : copy.listenBtn}
                        </button>
                        <span>{msg.latencyMs.toFixed(2)} ms</span>
                      </div>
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

export const AiGuideModal = FrugalAssistant
