import { useEffect } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'

function is404Hash() {
  if (typeof window === 'undefined') return false
  const h = window.location.hash.toLowerCase()
  return h === '#/404' || h === '#404'
}

export function NotFoundOverlay() {
  const is404Open = useArchiveStore((state) => state.is404Open)
  const set404Open = useArchiveStore((state) => state.set404Open)

  useEffect(() => {
    const syncFromHash = () => {
      if (is404Hash()) {
        set404Open(true)
      }
    }

    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [set404Open])

  if (!is404Open) return null

  const handleReturn = () => {
    if (typeof window !== 'undefined' && is404Hash()) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    set404Open(false)
  }

  return (
    <section
      className="notfound-overlay notfound-overlay--casino"
      role="alertdialog"
      aria-labelledby="notfound-title"
      data-testid="casino-404-overlay"
    >
      <div className="notfound-panel notfound-panel--casino">
        <p className="intro-eyebrow">TABLE 404 // CHRONO-BLUFF · DÉFI CGI</p>
        <div className="notfound-casino-cards" aria-hidden="true">
          <span className="notfound-casino-card">4♠</span>
          <span className="notfound-casino-card notfound-casino-card--red">0♦</span>
          <span className="notfound-casino-card">4♣</span>
        </div>
        <h1 id="notfound-title" className="notfound-title">
          404 — Tapis perdu ! La maison n&apos;a pas trouvé cette archive
        </h1>
        <p className="intro-subtitle">
          Même le Croupier IA de 2046 ne peut restaurer un fragment inexistant. Les véritables
          archives 2006–2046 vous attendent dans la Grande Nef.
        </p>
        <div className="intro-actions">
          <button
            type="button"
            className="intro-enter-btn"
            data-testid="btn-return-from-404"
            onClick={handleReturn}
            autoFocus
          >
            RETOUR VERS THE LAST ARCHIVE
          </button>
          <a className="index-secret-btn" href="./404.html" target="_blank" rel="noreferrer">
            Ouvrir public/404.html ↗
          </a>
        </div>
      </div>
    </section>
  )
}
