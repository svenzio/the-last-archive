import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { GREENSKILL_PRESETS, analyzeGreenSkillCode } from '../../ai/greenSkillAnalyzer'
import { soundEngine } from '../../audio/soundEngine'
import skillMarkdownRaw from 'virtual:greenskill-md'

export function GreenSkillModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const greenSkillOpen = useArchiveStore((state) => state.greenSkillOpen)
  const setGreenSkillOpen = useArchiveStore((state) => state.setGreenSkillOpen)

  const [activeTab, setActiveTab] = useState('analyzer') // 'analyzer' | 'skill'
  const [selectedPresetId, setSelectedPresetId] = useState(GREENSKILL_PRESETS[0].id)
  const [codeInput, setCodeInput] = useState(GREENSKILL_PRESETS[0].code)
  const [analysis, setAnalysis] = useState(() => analyzeGreenSkillCode(GREENSKILL_PRESETS[0].code))
  const [downloadStatus, setDownloadStatus] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (greenSkillOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [greenSkillOpen])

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

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    setGreenSkillOpen(false)
  }

  const handleSelectPreset = (preset) => {
    soundEngine.playChipClick()
    setSelectedPresetId(preset.id)
    setCodeInput(preset.code)
    setAnalysis(analyzeGreenSkillCode(preset.code))
    setActiveTab('analyzer')
  }

  const handleRunAnalysis = () => {
    soundEngine.playHoloTransmission(0.55)
    setAnalysis(analyzeGreenSkillCode(codeInput))
  }

  const handleDownloadSkill = () => {
    soundEngine.playChipClick()
    const blob = new Blob([skillMarkdownRaw], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'SKILL.md'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setDownloadStatus('SKILL.md téléchargé (prêt pour .claude/skills/greenskill-analyser/)')
  }

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog greenskill-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
      data-testid="greenskill-dialog"
    >
      {greenSkillOpen && (
        <section className="archive-sheet">
          <header className="archive-sheet__header greenskill-header">
            <div className="greenskill-header__top">
              <span className="archive-tag">
                DÉFI SALVIA DÉVELOPPEMENT // CLAUDE SKILL · /greenskill-analyser
              </span>
              <div className="greenskill-tabs" role="tablist" aria-label="Vues GreenSkill">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'analyzer'}
                  className={`frugal-lang-btn ${activeTab === 'analyzer' ? 'frugal-lang-btn--active' : ''}`}
                  onClick={() => setActiveTab('analyzer')}
                >
                  TESTEUR LIVE
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'skill'}
                  data-testid="tab-greenskill-md"
                  className={`frugal-lang-btn ${activeTab === 'skill' ? 'frugal-lang-btn--active' : ''}`}
                  onClick={() => setActiveTab('skill')}
                >
                  SKILL.MD OFFICIEL
                </button>
              </div>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              GREENSKILL ANALYSER — ÉCO-CONCEPTION CODE
            </h1>

            <div className="greenskill-proof-bar">
              <span>DÉPÔT : .claude/skills/greenskill-analyser/SKILL.md</span>
              <span>AUDIT PROJET : &lt; 96 DRAW CALLS · 0 ALLOC/FRAME · 100 % OFFLINE</span>
              <button
                type="button"
                className="index-read-btn"
                data-testid="btn-download-skill-md"
                onClick={handleDownloadSkill}
              >
                TÉLÉCHARGER SKILL.MD ↓
              </button>
            </div>
            {downloadStatus && (
              <div className="greenskill-download-status" role="status" data-testid="greenskill-download-status">
                ✓ {downloadStatus}
              </div>
            )}
          </header>

          <div className="archive-sheet__body greenskill-body">
            {activeTab === 'analyzer' ? (
              <>
                <div className="greenskill-presets" role="group" aria-label="Exemples prédéfinis">
                  {GREENSKILL_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`btn-greenskill-preset-${preset.id}`}
                      className={`frugal-chip ${selectedPresetId === preset.id ? 'greenskill-chip--active' : ''}`}
                      onClick={() => handleSelectPreset(preset)}
                    >
                      {preset.label} ({preset.language})
                    </button>
                  ))}
                </div>

                <div className="greenskill-editor-grid">
                  <div className="greenskill-pane">
                    <label className="archive-section-label" htmlFor="greenskill-code-input">
                      CODE À ANALYSER (JS / TS / REACT / THREE.JS / C#)
                    </label>
                    <textarea
                      id="greenskill-code-input"
                      className="greenskill-textarea"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      spellCheck={false}
                      rows={10}
                    />
                    <div className="greenskill-run-row">
                      <button
                        type="button"
                        className="archive-close-btn greenskill-run-btn"
                        data-testid="btn-run-greenskill"
                        onClick={handleRunAnalysis}
                      >
                        LANCER /greenskill-analyser
                      </button>
                      <span className="greenskill-latency">
                        Analyse locale : {analysis.latencyMs.toFixed(2)} ms · 0 requête réseau
                      </span>
                    </div>
                  </div>

                  <div className="greenskill-pane">
                    <div className="greenskill-scores" data-testid="greenskill-scores">
                      <div className="greenskill-score-box greenskill-score-box--before">
                        <span>GREENSCORE AVANT</span>
                        <strong>{analysis.scoreBefore} / 100</strong>
                      </div>
                      <span className="greenskill-score-arrow" aria-hidden="true">
                        →
                      </span>
                      <div className="greenskill-score-box greenskill-score-box--after">
                        <span>GREENSCORE APRÈS</span>
                        <strong>{analysis.scoreAfter} / 100</strong>
                      </div>
                    </div>

                    <span className="archive-section-label">CODE CORRIGÉ OPTIMISÉ</span>
                    <pre className="greenskill-code-out" data-testid="greenskill-fixed-code">
                      <code>{analysis.fixedCode}</code>
                    </pre>
                  </div>
                </div>

                <div className="greenskill-issues" data-testid="greenskill-issues">
                  <span className="archive-section-label">{analysis.summary}</span>
                  {analysis.issues.length > 0 && (
                    <ul className="greenskill-issue-list">
                      {analysis.issues.map((item) => (
                        <li key={item.ruleId} className="greenskill-issue">
                          <div className="greenskill-issue__head">
                            <span className="greenskill-issue__rule">{item.ruleId}</span>
                            <span className="greenskill-issue__sev">{item.severity}</span>
                            <span className="greenskill-issue__cat">{item.category}</span>
                            <strong>{item.title}</strong>
                          </div>
                          <p className="greenskill-issue__impact">Impact : {item.impact}</p>
                          <p className="greenskill-issue__fix">Correctif : {item.fix}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <div className="greenskill-md-view" data-testid="greenskill-md-content">
                <pre className="greenskill-md-pre">
                  <code>{skillMarkdownRaw}</code>
                </pre>
              </div>
            )}
          </div>

          <footer className="archive-sheet__footer">
            <span className="archive-sheet__hint">
              CLI : node .claude/skills/greenskill-analyser/scripts/audit-greenskill.mjs · RAPPORT :
              docs/GREENSKILL_REPORT.md
            </span>
            <form method="dialog">
              <button type="submit" value="close" className="archive-close-btn">
                Fermer
              </button>
            </form>
          </footer>
        </section>
      )}
    </dialog>
  )
}
