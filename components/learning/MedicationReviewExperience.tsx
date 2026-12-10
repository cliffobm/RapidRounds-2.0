'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/store/useAuth'
import {
  currentLearnerScope,
  REMEDIATION_STORAGE_EVENT_KEY,
} from '@/lib/learning/storage'
import {
  answerRemediationStep,
  loadRemediationSession,
  medicationRemediationPack as pack,
  newRemediationSession,
  nextRemediationStep,
  remediationSummary,
  saveRemediationSession,
  remediationStorageNeedsRecovery,
  recoverRemediationSession,
  type RemediationSession,
} from '@/lib/learning/remediation'

const phaseNames = {
  diagnostic: 'Find the gap',
  focused: 'Connect the findings',
  priority: 'Choose the priority',
  transfer: 'Try a new situation',
  recheck: 'Check again',
} as const

export default function MedicationReviewExperience() {
  const owner = useAuth((state) => state.user?.id ?? null)
  return <MedicationReviewWorkspace key={owner ?? 'offline'} owner={owner} />
}

function MedicationReviewWorkspace({ owner }: { owner: string | null }) {
  const [session, setSession] = useState<RemediationSession | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState('')
  const [feedbackIndex, setFeedbackIndex] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(() => new Date().toISOString())
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const refresh = () => {
      setSession(loadRemediationSession())
      setNow(new Date().toISOString())
      setSelected('')
      setFeedbackIndex(null)
    }
    refresh()
    setLoaded(true)
    const tick = window.setInterval(
      () => setNow(new Date().toISOString()),
      30_000
    )
    const stored = (event: StorageEvent) => {
      if (
        event.key === REMEDIATION_STORAGE_EVENT_KEY(owner) ||
        event.key === null
      )
        refresh()
    }
    window.addEventListener('storage', stored)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('storage', stored)
    }
  }, [owner])
  const summary = session ? remediationSummary(session, now) : null
  const step = session ? nextRemediationStep(session, now) : null
  const feedback = feedbackIndex === null ? null : pack.steps[feedbackIndex]
  const focus = () =>
    window.requestAnimationFrame(() => heading.current?.focus())
  function start() {
    const next = newRemediationSession()
    if (!saveRemediationSession(next)) {
      setNotice(
        'This review could not be saved. Check browser storage and try again; existing work has been kept.'
      )
      return
    }
    setSession(next)
    setNotice('')
    focus()
  }
  function submit() {
    if (!session || !step) return
    const next = answerRemediationStep(session, selected)
    if (!next || !saveRemediationSession(next)) {
      setNotice(
        'Your saved review changed or could not be updated. Reload to resume the saved version.'
      )
      return
    }
    setFeedbackIndex(session.answers.length)
    setSession(next)
    setSelected('')
    setNotice('')
    setNow(new Date().toISOString())
    focus()
  }
  function recover() {
    const next = recoverRemediationSession()
    if (!next) {
      setNotice(
        'The saved copy could not be preserved. Existing work has been kept. Export your progress before changing browser storage.'
      )
      return
    }
    setSession(next)
    setNotice(
      'Your previous review was kept in this browser. You can export it from Progress.'
    )
    focus()
  }
  if (currentLearnerScope() !== owner)
    return <p role="status">Loading your saved review…</p>
  return (
    <div
      className={`rr-experience pathway-layout remediation-experience page-enter${session ? 'remediation-active' : ''}`}
    >
      <Link href="/progress" className="back-link">
        ← Progress
      </Link>
      <p className="eyebrow">FOCUSED REVIEW</p>
      <h1>Medication safety</h1>
      <p className="eyebrow">OPIOIDS, SEDATION AND BREATHING</p>
      {!session ? (
        <p className="progress-lead">
          Notice medication harm. Connect the changes. Choose the next action.
        </p>
      ) : null}
      <p className="progress-local-note">
        {session
          ? 'Saved in this browser.'
          : 'This review stays with your account in this browser. Return here to continue.'}
      </p>
      {notice ? (
        <p className="storage-notice" role="alert">
          {notice}
        </p>
      ) : null}
      {!loaded ? (
        <p role="status">Loading your review…</p>
      ) : !session ? (
        <section
          className="remediation-panel"
          aria-labelledby="review-start-heading"
        >
          <h2 id="review-start-heading">A clearer next step</h2>
          <p>
            Start with the basics, work through competing priorities, then apply
            the reasoning to a different patient. A final question opens the
            next day.
          </p>
          <ul className="review-route">
            <li>8 decisions now</li>
            <li>1 different question after 24 hours</li>
            <li>Explanations after each answer</li>
          </ul>
          {remediationStorageNeedsRecovery() ? (
            <>
              <p>
                This browser has a review from another version or an unreadable
                saved record. Keep a copy before starting this version.
              </p>
              <button className="rr-button" onClick={recover}>
                Keep old copy and start updated review
              </button>
            </>
          ) : (
            <button className="rr-button" onClick={start}>
              Start review →
            </button>
          )}
        </section>
      ) : (
        <>
          <div
            className="remediation-progress"
            role="progressbar"
            aria-label="Review decisions completed"
            aria-valuemin={0}
            aria-valuemax={pack.steps.length}
            aria-valuenow={session.answers.length}
          >
            <span
              style={{
                width: `${(session.answers.length / pack.steps.length) * 100}%`,
              }}
            />
          </div>
          <p className="quiet-label">
            {session.answers.length} of {pack.steps.length} decisions completed
          </p>
          {feedback ? (
            <section
              className="remediation-panel"
              aria-labelledby="review-feedback-heading"
            >
              <h2 ref={heading} tabIndex={-1} id="review-feedback-heading">
                {session.answers[feedbackIndex!]!.selected === feedback.correct
                  ? 'Correct'
                  : 'Review this decision'}
              </h2>
              <p className="remediation-takeaway">{feedback.takeaway}</p>
              <p>
                <strong>Your choice:</strong>{' '}
                {
                  feedback.options.find(
                    (option) =>
                      option.id === session.answers[feedbackIndex!]!.selected
                  )?.text
                }
              </p>
              <p>
                <strong>Best response:</strong>{' '}
                {
                  feedback.options.find(
                    (option) => option.id === feedback.correct
                  )?.text
                }
              </p>
              <details>
                <summary>Why each option fits or falls short</summary>
                <ul className="remediation-rationales">
                  {feedback.options.map((option) => (
                    <li key={option.id}>
                      <strong>{option.text}</strong>
                      <p>{option.explanation}</p>
                    </li>
                  ))}
                </ul>
              </details>
              <button
                className="rr-button"
                onClick={() => {
                  setFeedbackIndex(null)
                  focus()
                }}
              >
                {summary?.waiting
                  ? 'View next step'
                  : summary?.complete
                    ? 'View review results'
                    : 'Next decision →'}
              </button>
            </section>
          ) : step ? (
            <section
              className="remediation-panel"
              aria-labelledby="review-question-heading"
            >
              <p className="eyebrow">{phaseNames[step.phase]}</p>
              <p className="remediation-context">{step.context}</p>
              <h2 id="review-question-heading" ref={heading} tabIndex={-1}>
                {step.prompt}
              </h2>
              <fieldset className="remediation-options">
                <legend className="sr-only">Choose one response</legend>
                {step.options.map((option) => (
                  <label
                    key={option.id}
                    className={selected === option.id ? 'is-selected' : ''}
                  >
                    <input
                      type="radio"
                      name="review-response"
                      value={option.id}
                      checked={selected === option.id}
                      onChange={() => setSelected(option.id)}
                    />
                    <span>{option.text}</span>
                  </label>
                ))}
              </fieldset>
              <button
                className="rr-button"
                disabled={!selected}
                onClick={submit}
              >
                Submit answer
              </button>
            </section>
          ) : (
            <section
              className="remediation-panel"
              aria-labelledby="review-results-heading"
            >
              <h2 id="review-results-heading" ref={heading} tabIndex={-1}>
                {summary?.complete
                  ? 'Your review results'
                  : 'Come back for a fresh check'}
              </h2>
              <p className="remediation-score">
                {summary?.earned} / {summary?.possible}{' '}
                <span>answered decisions correct</span>
              </p>
              {summary?.waiting && summary.dueAt ? (
                <p>
                  The different-patient recheck opens{' '}
                  <time dateTime={summary.dueAt}>
                    {new Date(summary.dueAt).toLocaleString()}
                  </time>
                  . Your work is saved; you can close the app.
                </p>
              ) : null}
              {summary?.complete ? (
                <p>
                  {summary.recheck === 'correct'
                    ? 'You answered the later recheck correctly. Keep testing this reasoning in new cases.'
                    : 'The later recheck needs another look. Review the explanation, then practice this topic in a new question set.'}{' '}
                  This review describes your responses here; it does not
                  establish mastery.
                </p>
              ) : null}
              <div className="quick-launch">
                <Link
                  href="/practice?collection=medications-safety&mode=check"
                  className="rr-button"
                >
                  Practice medication questions →
                </Link>
                <Link href="/progress" className="rr-button-secondary">
                  View progress
                </Link>
              </div>
            </section>
          )}
          {session.answers.length ? (
            <details className="remediation-history">
              <summary>Your answers and explanations</summary>
              {session.answers.map((answer, index) => {
                const item = pack.steps[index]!
                return (
                  <div className="remediation-history-item" key={item.id}>
                    <h3>
                      {index + 1}. {item.prompt}
                    </h3>
                    <p>
                      <strong>Your choice:</strong>{' '}
                      {
                        item.options.find(
                          (option) => option.id === answer.selected
                        )?.text
                      }
                    </p>
                    <p>
                      <strong>Best response:</strong>{' '}
                      {
                        item.options.find(
                          (option) => option.id === item.correct
                        )?.text
                      }
                    </p>
                    <p>{item.takeaway}</p>
                    <ul>
                      {item.options.map((option) => (
                        <li key={option.id}>
                          <strong>{option.text}</strong> — {option.explanation}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </details>
          ) : null}
        </>
      )}
      <p className="review-note">
        Pilot learning content · Qualified clinical review pending
      </p>
    </div>
  )
}
