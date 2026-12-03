import { useEffect, useId, useRef, useState } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { PORTAL_QUIZ_PASS_PERCENT, PORTAL_QUIZ_QUESTIONS } from '../../data/portalQuizData'
import { soundEngine } from '../../audio/soundEngine'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

export function PortalQuizModal() {
  const dialogRef = useRef(null)
  const titleId = useId()

  const portalQuizOpen = useArchiveStore((state) => state.portalQuizOpen)
  const quizBestScore = useArchiveStore((state) => state.quizBestScore)
  const closePortalQuiz = useArchiveStore((state) => state.closePortalQuiz)
  const submitPortalQuiz = useArchiveStore((state) => state.submitPortalQuiz)

  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState([])
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (portalQuizOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [portalQuizOpen])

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

  const resetQuiz = () => {
    setStep(0)
    setAnswers([])
    setFinished(false)
  }

  const handleClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      dialog.returnValue = ''
    }
    resetQuiz()
    closePortalQuiz()
  }

  const handleAnswer = (optionIndex) => {
    const nextAnswers = [...answers]
    nextAnswers[step] = optionIndex
    setAnswers(nextAnswers)

    if (step + 1 < PORTAL_QUIZ_QUESTIONS.length) {
      setStep(step + 1)
      return
    }

    // Dernière question répondue -> calcul du score et mise à jour du store
    const correctCount = PORTAL_QUIZ_QUESTIONS.reduce(
      (acc, q, idx) => (nextAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0,
    )
    const scorePercent = Math.round((correctCount / PORTAL_QUIZ_QUESTIONS.length) * 100)
    setFinished(true)
    submitPortalQuiz(scorePercent)
    if (scorePercent >= PORTAL_QUIZ_PASS_PERCENT) {
      soundEngine.playOpenArchive()
    }
  }

  const totalQuestions = PORTAL_QUIZ_QUESTIONS.length
  const currentQuestion = PORTAL_QUIZ_QUESTIONS[step]
  const correctCount = PORTAL_QUIZ_QUESTIONS.reduce(
    (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
    0,
  )
  const scorePercent = Math.round((correctCount / totalQuestions) * 100)
  const isPassed = scorePercent >= PORTAL_QUIZ_PASS_PERCENT

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog portal-quiz-dialog"
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleClose}
    >
      {portalQuizOpen && (
        <section className="archive-sheet portal-quiz-sheet">
          <header className="archive-sheet__header portal-quiz-header">
            <div className="portal-quiz-header__top">
              <div className="archive-sheet__eyebrow">
                <span className="archive-tag">PORTAIL NORD // CONTRÔLE DE COHÉRENCE</span>
                <span className="archive-divider" aria-hidden="true">
                  /
                </span>
                <span>
                  {finished
                    ? `RÉSULTAT FINAL · ${scorePercent} %`
                    : `QUESTION ${step + 1} / ${totalQuestions}`}
                </span>
              </div>
              <span className="portal-quiz-threshold">
                SEUIL DE VALIDATION : 80 % — 4/5 MINIMUM
              </span>
            </div>

            <h1 id={titleId} className="archive-sheet__title">
              QCM d&apos;Accès — Porte Nord
            </h1>
            <p className="archive-sheet__subtitle">
              Validez vos connaissances sur les cinq percées de 2012–2044 pour déverrouiller le
              Portail Nord vers la Salle 2.
            </p>
          </header>

          {!finished && currentQuestion ? (
            <div className="archive-sheet__body portal-quiz-body">
              <div className="portal-quiz-progress" aria-hidden="true">
                {PORTAL_QUIZ_QUESTIONS.map((q, idx) => (
                  <span
                    key={q.id}
                    className={`portal-quiz-progress__seg ${
                      idx < step
                        ? 'portal-quiz-progress__seg--done'
                        : idx === step
                          ? 'portal-quiz-progress__seg--active'
                          : ''
                    }`}
                  />
                ))}
              </div>

              <div className="portal-quiz-meta">
                <span className="portal-quiz-meta__pill">
                  {currentQuestion.year} · {currentQuestion.topic}
                </span>
                <span className="portal-quiz-meta__code">{currentQuestion.exhibitId}</span>
              </div>

              <h2 className="portal-quiz-question">{currentQuestion.question}</h2>

              <div className="portal-quiz-options" role="group" aria-label="Choix de réponse">
                {currentQuestion.options.map((option, idx) => (
                  <button
                    key={option}
                    type="button"
                    className="portal-quiz-option"
                    onClick={() => handleAnswer(idx)}
                    data-option-index={idx}
                  >
                    <span className="portal-quiz-option__letter">{OPTION_LETTERS[idx]}</span>
                    <span className="portal-quiz-option__text">{option}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="archive-sheet__body portal-quiz-body">
              <div
                className={`portal-quiz-result-banner ${
                  isPassed ? 'portal-quiz-result-banner--pass' : 'portal-quiz-result-banner--fail'
                }`}
                role="status"
                aria-live="polite"
              >
                <div className="portal-quiz-score">
                  {scorePercent} % — {correctCount} / {totalQuestions}
                </div>
                <div className="portal-quiz-status">
                  {isPassed
                    ? 'ACCÈS ACCORDÉ — PORTE NORD DÉVERROUILLÉE'
                    : 'SEUIL NON ATTEINT (80 % REQUIS)'}
                </div>
              </div>

              <ul className="portal-quiz-recap">
                {PORTAL_QUIZ_QUESTIONS.map((q, idx) => {
                  const chosen = answers[idx]
                  const ok = chosen === q.correctIndex
                  return (
                    <li
                      key={q.id}
                      className={`portal-quiz-recap__item ${
                        ok ? 'portal-quiz-recap__item--ok' : 'portal-quiz-recap__item--ko'
                      }`}
                    >
                      <div className="portal-quiz-recap__head">
                        <span className="portal-quiz-recap__topic">
                          {idx + 1}. {q.topic} ({q.year})
                        </span>
                        <span
                          className={`portal-quiz-recap__badge ${
                            ok ? 'portal-quiz-recap__badge--ok' : 'portal-quiz-recap__badge--ko'
                          }`}
                        >
                          {ok ? 'CORRECT' : 'INCORRECT'}
                        </span>
                      </div>
                      <p className="portal-quiz-recap__exp">{q.explanation}</p>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <footer className="archive-sheet__footer portal-quiz-footer">
            <span className="archive-sheet__hint">
              {quizBestScore > 0 ? `MEILLEUR SCORE : ${quizBestScore} %` : 'RACCOURCI : [Q]'}
            </span>

            <div className="archive-footer-actions">
              {!finished && step > 0 && (
                <button
                  type="button"
                  className="index-recenter-btn"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  Question précédente
                </button>
              )}

              {finished && !isPassed && (
                <button type="button" className="portal-quiz-retry-btn" onClick={resetQuiz}>
                  RETENTER LE QCM
                </button>
              )}

              {finished && isPassed ? (
                <button
                  type="button"
                  className="portal-quiz-success-btn"
                  onClick={handleClose}
                  autoFocus
                >
                  RETOURNER AU MUSÉE
                </button>
              ) : (
                <form method="dialog">
                  <button type="submit" value="close" className="archive-close-btn">
                    Fermer
                  </button>
                </form>
              )}
            </div>
          </footer>
        </section>
      )}
    </dialog>
  )
}
