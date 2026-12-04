import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
]

function matchesKonamiStep(event, expected) {
  if (event.code === expected) return true
  const key = typeof event.key === 'string' ? event.key.toLowerCase() : ''
  if (expected === 'KeyB') return key === 'b'
  if (expected === 'KeyA') return key === 'a'
  return false
}

const TOAST_TITLE =
  "ARCHIVE SECRÈTE DÉBLOQUÉE — NUIT DE L'INFO 2026 · ÉQUIPE RIP TIAGO (LILLE)"
const TOAST_SUBTITLE = '« 20 ans de code, 0 € de budget, < 96 draw calls. Merci au jury ! »'

export function KonamiEasterEgg() {
  const [visible, setVisible] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const toastRef = useRef(null)
  const seqIdxRef = useRef(0)
  const timerRef = useRef(null)
  const prevFocusRef = useRef(null)
  const toastId = useId()

  const clearAutoTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const hideToast = useCallback(
    (restoreFocus = false) => {
      clearAutoTimer()
      const el = toastRef.current
      if (el && typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) {
            el.hidePopover()
          }
        } catch {
          // Dégradation gracieuse hors Popover API
        }
      }
      setVisible(false)
      if (restoreFocus && prevFocusRef.current instanceof HTMLElement) {
        try {
          prevFocusRef.current.focus()
        } catch {
          // Ignore focus cible démontée
        }
      }
    },
    [clearAutoTimer],
  )

  const scheduleAutoDismiss = useCallback(() => {
    clearAutoTimer()
    timerRef.current = window.setTimeout(() => {
      const el = toastRef.current
      if (el && el.contains(document.activeElement)) {
        return
      }
      hideToast(false)
    }, 9500)
  }, [clearAutoTimer, hideToast])

  const triggerEasterEgg = useCallback(() => {
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    soundEngine.resume()
    soundEngine.playKonamiJingle()

    const fullText = `${TOAST_TITLE}. ${TOAST_SUBTITLE}`
    if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
      try {
        document.ariaNotify(fullText)
      } catch {
        setAnnouncement(fullText)
      }
    } else {
      setAnnouncement(fullText)
    }

    setVisible(true)
    scheduleAutoDismiss()
  }, [scheduleAutoDismiss])

  // Synchronise popover="manual" en Top Layer (sans voler le focus)
  useEffect(() => {
    const el = toastRef.current
    if (!el || !visible) return
    if (typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) {
          el.showPopover()
        }
      } catch {
        // Fallback CSS position: fixed actif automatiquement
      }
    }
  }, [visible])

  // Écoute discrète du Konami Code hors champ de saisie (compatible QWERTY et AZERTY)
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return
      }

      const idx = seqIdxRef.current
      if (matchesKonamiStep(event, KONAMI_SEQUENCE[idx])) {
        const nextIdx = idx + 1
        if (nextIdx >= KONAMI_SEQUENCE.length) {
          // Empêche AZERTY A (event.code === 'KeyQ') d'ouvrir le QCM au dernier caractère du Konami Code
          event.preventDefault()
          event.stopPropagation()
          seqIdxRef.current = 0
          triggerEasterEgg()
        } else {
          seqIdxRef.current = nextIdx
        }
      } else if (matchesKonamiStep(event, KONAMI_SEQUENCE[0])) {
        // Conserve le préfixe si l'utilisateur appuie trois fois sur ArrowUp
        seqIdxRef.current = idx === 2 ? 2 : 1
      } else {
        seqIdxRef.current = 0
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      clearAutoTimer()
    }
  }, [triggerEasterEgg, clearAutoTimer])

  return (
    <div className="konami-toast-region" role="region" aria-label="Notifications secrètes">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div
        ref={toastRef}
        id={toastId}
        popover="manual"
        className={`konami-toast ${visible ? 'konami-toast--visible' : ''}`}
        data-testid="konami-easter-egg-toast"
        hidden={!visible}
        onFocus={clearAutoTimer}
        onBlur={(event) => {
          if (visible && !event.currentTarget.contains(event.relatedTarget)) {
            scheduleAutoDismiss()
          }
        }}
      >
        <div className="konami-toast__badge" aria-hidden="true">
          ★ 8-BIT
        </div>
        <div className="konami-toast__body">
          <strong className="konami-toast__title">{TOAST_TITLE}</strong>
          <p className="konami-toast__sub">{TOAST_SUBTITLE}</p>
        </div>
        <button
          type="button"
          className="konami-toast__close"
          popoverTarget={toastId}
          popoverTargetAction="hide"
          aria-label="Fermer la notification secrète"
          onClick={() => hideToast(true)}
        >
          ×
        </button>
      </div>
    </div>
  )
}
