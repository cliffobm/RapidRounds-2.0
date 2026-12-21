'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/store/useAuth'
import {
  currentLearnerScope,
  learnerStorage,
  remediationRecordKey,
  learningDataEvent,
  learningEventChange,
  learningStorageEventKey,
} from '@/lib/learning/storage'
import {
  answerRemediationStep,
  loadRemediationSession,
  newRemediationSession,
  nextRemediationStep,
  remediationSummary,
  saveRemediationSession,
  remediationStorageNeedsRecovery,
  recoverRemediationSession,
  type RemediationSession,
} from '@/lib/learning/remediation-pathway'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import { clinicalText } from '@/lib/learning/clinical-language'
import type {
  RemediationPack,
  RemediationPackId,
} from '@/lib/learning/remediation-types'
import { pillars } from '@/lib/learning/pillars'
import InlineReferenceText from './InlineReferenceText'
import { LearningSyncStatus } from './LearnerDataProvider'
import {
  historyKey,
  readAttempts,
  type AttemptRecord,
} from '@/lib/learning/attempt-history'
import {
  reviewCaseHref,
  reviewResponseOutcomes,
} from '@/lib/learning/case-review-journey'
import CaseReviewRecords from './CaseReviewRecords'

const phaseNames = {
  diagnostic: 'Find the gap',
  focused: 'Connect the findings',
  priority: 'Choose the priority',
  transfer: 'Try a new situation',
  recheck: 'Check again',
} as const

export default function RemediationExperience({
  packId,
}: {
  packId: RemediationPackId
}) {
  const owner = useAuth((state) => state.user?.id ?? null)
  const pack = getRemediationPack(packId)
  return (
    <RemediationWorkspace
      key={`${owner ?? 'offline'}:${packId}`}
      owner={owner}
      pack={pack}
    />
  )
}

function RemediationWorkspace({
  owner,
  pack,
}: {
  owner: string | null
  pack: RemediationPack
}) {
  const [session, setSession] = useState<RemediationSession | null>(null)
  const [attempts, setAttempts] = useState<AttemptRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState('')
  const [feedbackIndex, setFeedbackIndex] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(() => new Date().toISOString())
  const heading = useRef<HTMLHeadingElement>(null)
  const savedRaw = useRef<string | null | undefined>(undefined)
  const owns = () =>
    currentLearnerScope() === owner &&
    (useAuth.getState().user?.id ?? null) === owner
  useEffect(() => {
    const refresh = () => {
      if (
        currentLearnerScope() !== owner ||
        (useAuth.getState().user?.id ?? null) !== owner
      )
        return
      const raw = learnerStorage(owner).getItem(remediationRecordKey(pack.id))
      setAttempts(readAttempts(learnerStorage(owner).getItem(historyKey)))
      setNow(new Date().toISOString())
      // Account hydration can also update an archive or acknowledge the same
      // prefix. Neither event should erase an unsubmitted radio selection.
      if (raw !== savedRaw.current) {
        savedRaw.current = raw
        setSession(loadRemediationSession(pack.id))
        setSelected('')
        setFeedbackIndex(null)
      }
      setLoaded(true)
    }
    refresh()
    const tick = window.setInterval(() => {
      if (
        currentLearnerScope() === owner &&
        (useAuth.getState().user?.id ?? null) === owner
      )
        setNow(new Date().toISOString())
    }, 30_000)
    const stored = (event: StorageEvent) => {
      const key = learningStorageEventKey(event, owner)
      if (
        key === '' ||
        key === remediationRecordKey(pack.id) ||
        key === historyKey
      )
        refresh()
    }
    const hydrated = (event: Event) => {
      const change = learningEventChange(event, owner)
      if (
        change?.source === 'cloud' &&
        (change.key === remediationRecordKey(pack.id) ||
          change.key === historyKey)
      )
        refresh()
    }
    window.addEventListener('storage', stored)
    window.addEventListener(learningDataEvent, hydrated)
    window.addEventListener('rapidrounds-progress', refresh)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('storage', stored)
      window.removeEventListener(learningDataEvent, hydrated)
      window.removeEventListener('rapidrounds-progress', refresh)
    }
  }, [owner, pack.id])
  const summary = session ? remediationSummary(pack.id, session, now) : null
  const outcomes = session ? reviewResponseOutcomes(pack, session) : null
  const step = session ? nextRemediationStep(pack.id, session, now) : null
  const feedback = feedbackIndex === null ? null : pack.steps[feedbackIndex]
  const missedSkill = pillars
    .map((pillar) => ({
      ...pillar,
      missed:
        session?.answers.filter(
          (answer, index) =>
            pack.steps[index]?.skill === pillar.id &&
            answer.selected !== pack.steps[index]?.correct
        ).length ?? 0,
    }))
    .filter((pillar) => pillar.missed > 0)
    .sort((a, b) => b.missed - a.missed)[0]
  const focus = () =>
    window.requestAnimationFrame(() => heading.current?.focus())
  function start() {
    if (!owns()) return
    const next = newRemediationSession(pack.id)
    if (!saveRemediationSession(pack.id, next)) {
      setNotice(
        'This review could not be saved. Check browser storage and try again; existing work has been kept.'
      )
      return
    }
    savedRaw.current = learnerStorage(owner).getItem(
      remediationRecordKey(pack.id)
    )
    setSession(next)
    setNotice('')
    focus()
  }
  function submit() {
    if (!owns() || !session || !step) return
    const next = answerRemediationStep(pack.id, session, selected)
    if (!next || !saveRemediationSession(pack.id, next)) {
      setNotice(
        'Your saved review changed or could not be updated. Reload to resume the saved version.'
      )
      return
    }
    setFeedbackIndex(session.answers.length)
    savedRaw.current = learnerStorage(owner).getItem(
      remediationRecordKey(pack.id)
    )
    setSession(next)
    setSelected('')
    setNotice('')
    setNow(new Date().toISOString())
    focus()
  }
  function recover() {
    if (!owns()) return
    const next = recoverRemediationSession(pack.id)
    if (!next) {
      setNotice(
        'The saved copy could not be preserved. Existing work has been kept. Export your progress before changing browser storage.'
      )
      return
    }
    savedRaw.current = learnerStorage(owner).getItem(
      remediationRecordKey(pack.id)
    )
    setSession(next)
    setNotice(
      'Your previous review was preserved. Check the saving status above; you can export all saved copies from Progress.'
    )
    focus()
  }
  if (!owns()) return <p role="status">Loading your saved review…</p>
  return (
    <div
      className={`rr-experience pathway-layout remediation-experience page-enter${session ? 'remediation-active' : ''}`}
    >
      <a href="/progress" className="back-link">
        ← Progress
      </a>
      <p className="eyebrow">FOCUSED REVIEW</p>
      <h1>{clinicalText(pack.title)}</h1>
      <p className="eyebrow">{clinicalText(pack.subtitle)}</p>
      {!session ? (
        <p className="progress-lead">{clinicalText(pack.description)}</p>
      ) : null}
      <LearningSyncStatus reviewOnly />
      {session ? (
        <p className="quiet-label">
          Saved review started{' '}
          <time dateTime={session.startedAt}>
            {new Date(session.startedAt).toLocaleString()}
          </time>
          . This saved review may predate your latest case; its committed
          answers are kept.
        </p>
      ) : null}
      <CaseReviewRecords
        packId={pack.id}
        attempts={attempts}
        session={session}
      />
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
            the reasoning to a different client. A final question opens the next
            day.
          </p>
          <ul className="review-route">
            <li>8 decisions now</li>
            <li>1 different question after 24 hours</li>
            <li>Explanations after each answer</li>
          </ul>
          {remediationStorageNeedsRecovery(pack.id) ? (
            <>
              <p>
                This account’s saved review is from another version or cannot be
                read. Preserve it before starting the updated review.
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
              <p className="remediation-takeaway">
                <InlineReferenceText text={clinicalText(feedback.takeaway)} />
              </p>
              <p>
                <strong>Your choice:</strong>{' '}
                {clinicalText(
                  feedback.options.find(
                    (option) =>
                      option.id === session.answers[feedbackIndex!]!.selected
                  )?.text ?? ''
                )}
              </p>
              <p>
                <strong>Best response:</strong>{' '}
                {clinicalText(
                  feedback.options.find(
                    (option) => option.id === feedback.correct
                  )?.text ?? ''
                )}
              </p>
              <details>
                <summary>Why each option fits or falls short</summary>
                <ul className="remediation-rationales">
                  {feedback.options.map((option) => (
                    <li key={option.id}>
                      <strong>{clinicalText(option.text)}</strong>
                      <p>{clinicalText(option.explanation)}</p>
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
              {step.phase === 'recheck' ? (
                <p>
                  A recheck with a different client. Commit your response before
                  seeing the explanation. This outcome is kept separate from the
                  guided review.
                </p>
              ) : null}
              <p className="remediation-context">
                <InlineReferenceText text={clinicalText(step.context)} />
              </p>
              <h2 id="review-question-heading" ref={heading} tabIndex={-1}>
                {clinicalText(step.prompt)}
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
                    <span>{clinicalText(option.text)}</span>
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
              <dl className="learning-evidence-counts">
                <div>
                  <dt>Guided review</dt>
                  <dd>
                    {outcomes?.guidedCorrect} of {outcomes?.guidedAnswered}{' '}
                    correct
                  </dd>
                </div>
                <div>
                  <dt>Delayed recheck</dt>
                  <dd>
                    {outcomes?.recheck === 'correct'
                      ? 'Correct'
                      : outcomes?.recheck === 'incorrect'
                        ? 'Needs review'
                        : 'Not answered yet'}
                  </dd>
                </div>
              </dl>
              <p>
                The guided review and delayed recheck describe separate
                responses. Neither replaces your original case result.
              </p>
              {summary?.waiting && summary.dueAt ? (
                <p>
                  The recheck with a different client opens{' '}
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
              {summary?.complete && missedSkill ? (
                <div className="review-next-target">
                  <h3>One skill to revisit</h3>
                  <p>
                    {clinicalText(missedSkill.title)}: {missedSkill.missed}{' '}
                    {missedSkill.missed === 1 ? 'decision' : 'decisions'} to
                    review in this pathway.
                  </p>
                  <Link
                    href={`/study?pillar=${missedSkill.id}`}
                    className="text-link"
                  >
                    Study {clinicalText(missedSkill.title.toLowerCase())} →
                  </Link>
                </div>
              ) : null}
              <div className="quick-launch">
                <Link
                  href={`/practice?collection=${encodeURIComponent(pack.practiceCollectionId)}&mode=check`}
                  className="rr-button"
                >
                  {pack.id === 'medication-safety'
                    ? 'Practice medication questions →'
                    : pack.id === 'renal-metabolic'
                      ? 'Practice renal questions →'
                      : 'Practice breathing questions →'}
                </Link>
                {pack.id === 'cardiorespiratory-deterioration' ? (
                  <Link
                    href="/practice?collection=multisystem_core_shock&mode=check"
                    className="rr-button-secondary"
                  >
                    Practice perfusion questions →
                  </Link>
                ) : null}
                <a href="/progress" className="rr-button-secondary">
                  View progress
                </a>
              </div>
              {summary?.complete ? (
                <p>
                  <Link href={reviewCaseHref(pack.id)} className="text-link">
                    Apply this reasoning in a case →
                  </Link>
                </p>
              ) : null}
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
                      {index + 1}. {clinicalText(item.prompt)}
                    </h3>
                    <p>
                      <strong>Your choice:</strong>{' '}
                      {clinicalText(
                        item.options.find(
                          (option) => option.id === answer.selected
                        )?.text ?? ''
                      )}
                    </p>
                    <p>
                      <strong>Best response:</strong>{' '}
                      {clinicalText(
                        item.options.find(
                          (option) => option.id === item.correct
                        )?.text ?? ''
                      )}
                    </p>
                    <p>{clinicalText(item.takeaway)}</p>
                    <ul>
                      {item.options.map((option) => (
                        <li key={option.id}>
                          <strong>{clinicalText(option.text)}</strong> —{' '}
                          {clinicalText(option.explanation)}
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
