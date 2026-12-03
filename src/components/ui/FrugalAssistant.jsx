import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import {
  ENGINE_FOOTPRINT_LABEL,
  QUICK_SUGGESTIONS,
  queryFrugalGuide,
} from '../../ai/frugalGuide'

const UI_COPY = {
  fr: {
    eyebrow: 'DÉFI FST NOUAKCHOTT · IA FRUGALE 100 % OFFLINE',
    title: 'Guide Archivistique Local',
    placeholder: 'Posez une question sur une innovation (2006–2046)...',
    send: 'Interroger',
    close: 'Fermer',
    welcome:
      'Moteur BM25 local prêt. Posez une question sur les 5 innovations 2006–2046, le Portail Nord ou les commandes — aucun appel réseau n’est effectué.',
    networkZero: '0 requête réseau · 0 octet externe',
    offlineMode: 'OFFLINE READY · HORS LIGNE ACTIF',
    onlineReady: 'OFFLINE READY · CACHE LOCAL',
    sourceLabel: 'SOURCE',
    latencyLabel: 'INFÉRENCE',
  },
  en: {
    eyebrow: 'FST NOUAKCHOTT CHALLENGE · 100% OFFLINE FRUGAL AI',
    title: 'Local Archival Guide',
    placeholder: 'Ask about any 2006–2046 breakthrough or control...',
    send: 'Query',
    close: 'Close',
    welcome:
      'Local BM25 RAG engine ready. Ask about the 5 breakthroughs (2006–2046), the North Portal, or controls — zero external API or network calls.',
    networkZero: '0 network requests · 0 external bytes',
    offlineMode: 'OFFLINE READY · AIRPLANE MODE',
    onlineReady: 'OFFLINE READY · LOCAL INDEX',
    sourceLabel: 'SOURCE',
    latencyLabel: 'INFERENCE',
  },
  ar: {
    eyebrow: 'تحدي كلية العلوم والتقنيات نواكشوط · ذكاء اصطناعي مقتصد محلي',
    title: 'الدليل الأرشيفي المحلي',
    placeholder: 'اطرح سؤالاً حول ابتكارات 2006–2046 أو أوامر الزيارة...',
    send: 'بحث',
    close: 'إغلاق',
    welcome:
      'محرك البحث المحلي BM25 جاهز للعمل دون اتصال بالإنترنت. اسأل عن الابتكارات الخمسة أو البوابة الشمالية أو أوامر التحكم دون أي طلب شبكي.',
    networkZero: '0 طلب شبكي · 0 بايت خارجي',
    offlineMode: 'OFFLINE READY · وضع عدم الاتصال',
    onlineReady: 'OFFLINE READY · فهرس محلي',
    sourceLabel: 'المصدر',
    latencyLabel: 'الاستجابة',
  },
}

export function FrugalAssistant() {
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const titleId = useId()

  const isGuideOpen = useArchiveStore((state) => state.isGuideOpen)
  const setGuideOpen = useArchiveStore((state) => state.setGuideOpen)

  const [lang, setLang] = useState('fr')
  const [query, setQuery] = useState('')
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [lastLatencyMs, setLastLatencyMs] = useState(0.18)
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: UI_COPY.fr.welcome,
      sourceId: 'ARCH-SYS-000',
      latencyMs: 0.18,
    },
  ])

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
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isGuideOpen])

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

  const copy = UI_COPY[lang]
  const isRtl = lang === 'ar'

  const handleLanguageChange = (nextLang) => {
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

  const runQuery = (textToRun) => {
    const trimmed = textToRun.trim()
    if (!trimmed) return

    const result = queryFrugalGuide(trimmed, lang)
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
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    runQuery(query)
  }

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setGuideOpen(false)
  }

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
            {/* Suggestions rapides cliquables */}
            <div className="frugal-suggestions">
              {QUICK_SUGGESTIONS[lang].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="frugal-chip"
                  onClick={() => runQuery(suggestion)}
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
