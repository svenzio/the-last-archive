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
    <section className="notfound-overlay" role="alertdialog" aria-labelledby="notfound-title">
      <div className="notfound-panel">
        <p className="intro-eyebrow">ARCHIVE INTROUVABLE // SECTEUR 404 · CHRONO-BLUFF</p>
        <h1 id="notfound-title" className="notfound-title">
          ERREUR 404 — LES JEUX SONT FAITS, CETTE ARCHIVE N&apos;EXISTE PAS
        </h1>
        <p className="intro-subtitle">
          Même le Croupier de 2046 ne peut restaurer un fragment qui n&apos;a jamais été archivé.
          Les cinq véritables jalons 2006–2046 vous attendent dans la galerie principale.
        </p>
        <div className="intro-actions">
          <button type="button" className="intro-enter-btn" onClick={handleReturn} autoFocus>
            RETOUR AU MUSÉE
          </button>
          <span className="intro-audio-note">ROUTE #/404 · EASTER EGG DÉFI CGI</span>
        </div>
      </div>
    </section>
  )
}
