'use client'
import Link from 'next/link'
import { applicableReviewPacks } from '@/lib/learning/remediation-recommendations'
import {
  getRemediationPack,
  remediationHref,
} from '@/lib/learning/remediation-packs'
import { useEffect, useMemo, useRef, useState } from 'react'
import { pillars } from '@/lib/learning/pillars'
import {
  availablePoints,
  caseCredit,
  caseOutcome,
  completeCaseAnswer,
  scoreCaseItem,
  type CaseItem,
  type ClinicalCase,
} from '@/lib/learning/clinical-case-types'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
  newClinicalCaseSession,
  type ClinicalCaseSession,
} from '@/lib/learning/clinical-case-session'
import {
  historyKey,
  readAttempts,
  recordAttempt,
} from '@/lib/learning/attempt-history'
import { learningStorage } from '@/lib/learning/storage'
import { caseResultSession } from '@/lib/learning/case-review-journey'
import type { RemediationPackId } from '@/lib/learning/remediation-types'
import { useLearningSession } from './useLearningSession'
import ItemFeedback from './ItemFeedback'
import { bloomStages, bloomStage } from '@/lib/learning/blooms-taxonomy'
import BloomProgress from './BloomProgress'
import { CasePlanBuilder, CasePlanReview } from './CasePlanBuilder'
import LearningResultSummary, {
  ResultNextStep,
  openResultReview,
} from './LearningResultSummary'
import resultStyles from './LearningResultSummary.module.css'
import { clinicalText } from '@/lib/learning/clinical-language'
import { feedbackModeLabels } from '@/lib/learning/feedback-mode-labels'

function Explanation({ item, answer }: { item: CaseItem; answer: string[] }) {
  return (
    <section
      className="clinical-case-review"
      aria-label={`Review: ${clinicalText(item.prompt)}`}
    >
      <p>
        <strong>{caseOutcome(item, answer)}</strong>
      </p>
      <h3>Why it matters</h3>
      <p>{clinicalText(item.reasoning)}</p>
      {item.format === 'plan' && <CasePlanReview item={item} answer={answer} />}
      <details>
        <summary>Review findings and answer choices</summary>
        <h3>Key findings</h3>
        <ul>
          {item.keyCues.map((cue) => (
            <li key={cue}>{clinicalText(cue)}</li>
          ))}
        </ul>
        <h3>Answer review</h3>
        {item.format === 'plan'
          ? null
          : item.format === 'matrix'
            ? item.rows.map((row) => {
                const chosen = item.columns.find((c) =>
                  answer.includes(`${row.id}:${c.id}`)
                )
                return (
                  <div key={row.id}>
                    <p>
                      <strong>{clinicalText(row.text)}</strong>
                      <br />
                      Your answer: {clinicalText(chosen?.text ?? '')}. Correct:{' '}
                      {clinicalText(
                        item.columns.find((c) => c.id === row.correct)?.text ??
                          ''
                      )}
                      .
                    </p>
                    <p>{clinicalText(row.rationale)}</p>
                  </div>
                )
              })
            : item.options.map((option) => (
                <div key={option.id}>
                  <p>
                    <strong>{clinicalText(option.text)}</strong>{' '}
                    {answer.includes(option.id) && <span> · Selected</span>}{' '}
                    {(item.format === 'single'
                      ? item.correct === option.id
                      : item.correct.includes(option.id)) && (
                      <span> · Correct</span>
                    )}
                  </p>
                  <p>{clinicalText(option.rationale)}</p>
                </div>
              ))}
      </details>
      <h3>Takeaway</h3>
      <p>{clinicalText(item.debrief)}</p>
    </section>
  )
}

export default function ClinicalCaseExperience({
  story,
  latestRevision,
  afterReview,
  attemptId,
}: {
  story: ClinicalCase
  latestRevision?: string | undefined
  afterReview?: RemediationPackId | undefined
  attemptId?: string | undefined
}) {
  const [initial] = useState(() => newClinicalCaseSession())
  const schema = useMemo(() => clinicalCaseSessionSchema(story), [story])
  const [checkpoint, updateSession, notice] = useLearningSession(
    clinicalCaseSessionId(story),
    story.revision,
    initial,
    schema,
    !attemptId
  )
  const [recorded] = useState(() => {
    if (!attemptId) return undefined
    try {
      return readAttempts(learningStorage.getItem(historyKey)).find(
        (attempt) => attempt.id === attemptId
      )
    } catch {
      return undefined
    }
  })
  const historical = attemptId ? caseResultSession(story, recorded) : null
  const session = historical ?? checkpoint
  const reviewPack =
    afterReview &&
    applicableReviewPacks(story.practiceCollectionId, story.id).includes(
      afterReview
    )
      ? getRemediationPack(afterReview)
      : null
  const setSession = (next: ClinicalCaseSession) =>
    updateSession({ ...next, updatedAt: new Date().toISOString() })
  const [historyNotice, setHistoryNotice] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const feedbackHeading = useRef<HTMLHeadingElement>(null)
  const variant = story.variants.find((v) => v.id === session.variantId)!
  const item = variant.items[session.index]!
  const lastIndex = variant.items.length - 1
  const progressive = story.progression === 'blooms'
  const committed = Boolean(session.answers[session.index])
  useEffect(() => {
    if (session.started)
      (committed && !session.complete
        ? feedbackHeading
        : heading
      ).current?.focus()
  }, [session.started, session.index, session.complete, committed])
  useEffect(() => {
    if (!session.complete || attemptId) return
    const saved = recordAttempt(
      clinicalCaseAttempt(story, session, session.updatedAt)
    )
    if (!saved)
      setHistoryNotice(
        'Your case is complete, but this result could not be added to Progress. Keep this page open to review it.'
      )
  }, [story, session, attemptId])
  const { earned, possible } =
    historical && recorded
      ? (recorded.credit ?? {
          earned: recorded.correct,
          possible: recorded.answered,
        })
      : caseCredit(story, variant.items, session.answers)
  const equalDecisions = story.scoringModel === 'equal-decisions-v1'
  const resultReviews = applicableReviewPacks(
    story.practiceCollectionId,
    story.id
  )
  const practiceHref = `/practice?collection=${encodeURIComponent(variant.practiceCollectionId ?? story.practiceCollectionId)}&level=challenge`
  const revisionsNeeded = variant.items.flatMap((step, i) =>
    step.format === 'plan' &&
    scoreCaseItem(step, session.answers[i] ?? []) < availablePoints(step)
      ? [i]
      : []
  )
  const missed = variant.items.flatMap((step, index) =>
    session.complete &&
    scoreCaseItem(step, session.answers[index]!) < availablePoints(step)
      ? [{ index, skill: pillars.find((pillar) => pillar.id === step.skill)! }]
      : []
  )
  function confirm() {
    if (!completeCaseAnswer(item, session.selected) || committed) return
    const answers = [...session.answers, [...session.selected]]
    if (session.mode === 'guided') setSession({ ...session, answers })
    else advance(answers)
  }
  function advance(answers = session.answers) {
    if (session.index === lastIndex)
      setSession({ ...session, answers, complete: true })
    else
      setSession({
        ...session,
        answers,
        index: session.index + 1,
        selected: [],
      })
  }
  if (attemptId && !historical)
    return (
      <div className="rr-experience clinical-case">
        <h1>Recorded case result unavailable</h1>
        <p>
          This exact result is not in the history loaded here, or its original
          responses cannot be read. Open Progress to review or export retained
          account history.
        </p>
        <a className="rr-button" href="/progress">
          Open Progress
        </a>
        <a className="rr-button-secondary" href={`/evolving/${story.id}`}>
          Open current case
        </a>
      </div>
    )
  return (
    <div
      className="rr-experience clinical-case page-enter"
      data-learning-active={session.started && !session.complete}
    >
      <Link href="/case-room" className="back-link">
        ← Case Room
      </Link>
      {historical ? (
        <aside
          className="case-plan-verdict"
          role="note"
          aria-label="Recorded case result"
        >
          <strong>
            Recorded case feedback · {clinicalText(recorded?.variant ?? '')}
          </strong>
          <p>
            This completed result is read-only. Your current case checkpoint is
            kept.
          </p>
          <a href={`/evolving/${story.id}`}>Open current case →</a>
        </aside>
      ) : reviewPack ? (
        <aside
          className="case-plan-verdict"
          role="note"
          aria-label="After focused review"
        >
          <strong>
            {session.started && !session.complete
              ? 'Continue your saved case'
              : 'Apply your focused review'}
          </strong>
          <p>
            After {clinicalText(reviewPack.title.toLowerCase())}, use
            independent feedback to make your decisions before seeing
            explanations.{' '}
            {session.started && !session.complete
              ? 'Your in-progress version and feedback setting have been kept.'
              : 'Choose your case version and independent feedback below. A version you have seen before remains familiar practice.'}
          </p>
        </aside>
      ) : null}
      {latestRevision && latestRevision !== story.revision && (
        <aside
          className="case-plan-verdict"
          role="note"
          aria-label="Saved case version"
        >
          <p>
            You are reviewing an earlier version with its original questions and
            scoring.
          </p>
          <a href={`/evolving/${story.id}`}>Start the updated case →</a>
        </aside>
      )}
      <details className="review-note">
        <summary>Educational draft</summary>
        Independent clinical review pending · Revision {story.revision}
      </details>
      {(notice || historyNotice) && (
        <p role="status">{notice || historyNotice}</p>
      )}
      {!session.started ? (
        <section>
          <p className="eyebrow">
            {progressive ? 'CLINICAL CASE ROOM' : 'UNFOLDING CASE'}
          </p>
          <h1>{clinicalText(story.title)}</h1>
          <p>{clinicalText(story.summary)}</p>
          <p>
            {variant.items.length} decisions ·{' '}
            {progressive ? 'Six thinking stages' : 'Changing observations'}
          </p>
          {progressive && (
            <details className="bloom-overview">
              <summary>View thinking stages</summary>
              <BloomProgress
                items={variant.items}
                index={0}
                answered={0}
                showCurrent={false}
              />
            </details>
          )}
          <fieldset>
            <legend>Case version</legend>
            {story.variants.map((v) => (
              <label className="clinical-case-choice" key={v.id}>
                <input
                  type="radio"
                  name="variant"
                  checked={session.variantId === v.id}
                  onChange={() => setSession({ ...session, variantId: v.id })}
                />
                {clinicalText(v.label)}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>When should explanations appear?</legend>
            {(
              [
                {
                  id: 'check',
                  label:
                    'Review at the end · Score and explanations after the case',
                },
                {
                  id: 'guided',
                  label: 'Explain each answer · Feedback after each decision',
                },
              ] as const
            ).map((mode) => (
              <label className="clinical-case-choice" key={mode.id}>
                <input
                  type="radio"
                  name="mode"
                  checked={session.mode === mode.id}
                  onChange={() => setSession({ ...session, mode: mode.id })}
                />
                {mode.label}
              </label>
            ))}
          </fieldset>
          <button
            className="rr-button rr-button-mint"
            onClick={() => setSession({ ...session, started: true })}
          >
            Start case
          </button>
        </section>
      ) : session.complete ? (
        <section className={resultStyles.results}>
          <p className="quiet-label">
            {clinicalText(story.title)} · {clinicalText(variant.label)}
          </p>
          <LearningResultSummary
            headingLevel={1}
            headingRef={heading}
            ariaLabel="Case result"
            percentage={
              possible > 0 ? Math.round((earned / possible) * 100) : null
            }
            label="Case score"
            mode={feedbackModeLabels[session.mode]}
            detail={
              <>
                {equalDecisions ? Number(earned.toFixed(1)) : earned} of{' '}
                {possible} points
              </>
            }
            stats={[
              {
                label: 'Correct',
                value: variant.items.filter(
                  (step, i) =>
                    scoreCaseItem(step, session.answers[i]!) ===
                    availablePoints(step)
                ).length,
              },
              {
                label: 'Partial',
                value: variant.items.filter((step, i) => {
                  const score = scoreCaseItem(step, session.answers[i]!)
                  return score > 0 && score < availablePoints(step)
                }).length,
              },
              {
                label: 'Incorrect',
                value: variant.items.filter(
                  (step, i) => scoreCaseItem(step, session.answers[i]!) === 0
                ).length,
              },
            ]}
          >
            <details className={resultStyles.method}>
              <summary>Score details</summary>
              <p>
                {equalDecisions
                  ? 'Each decision is worth one point. Multi-part answers can earn partial credit.'
                  : 'Select-two items earn one point per correct selection; matrix items earn one point per correct row.'}
              </p>
              <p>This practice score does not establish clinical competence.</p>
            </details>
          </LearningResultSummary>
          {progressive && revisionsNeeded.length > 0 && (
            <aside
              className="case-plan-verdict"
              role="note"
              aria-label="Constructed responses needing revision"
            >
              <strong>
                {revisionsNeeded.length} constructed{' '}
                {revisionsNeeded.length === 1
                  ? 'response needs'
                  : 'responses need'}{' '}
                revision
              </strong>
              <p>Check the missing or conflicting plan choices.</p>
              <div className={resultStyles.inlineLinks}>
                {revisionsNeeded.map((i) => (
                  <a
                    key={i}
                    href={`#case-decision-${i + 1}`}
                    onClick={() => openResultReview(`case-decision-${i + 1}`)}
                  >
                    Review Decision {i + 1} →
                  </a>
                ))}
              </div>
            </aside>
          )}
          <div className={resultStyles.reviewToolbar}>
            <a
              className="rr-button-secondary"
              href={`#case-decision-${(missed[0]?.index ?? 0) + 1}`}
              onClick={() =>
                openResultReview(`case-decision-${(missed[0]?.index ?? 0) + 1}`)
              }
            >
              Review answers & rationales →
            </a>
            <span className="quiet-label">
              {missed.length
                ? `${missed.length} decisions to revisit`
                : 'All decisions reviewed below'}
            </span>
          </div>
          <ResultNextStep
            title="Your next learning step"
            titleId="case-next-learning-step"
            description={
              missed.length && resultReviews[0]
                ? clinicalText(getRemediationPack(resultReviews[0]).title)
                : 'Apply the reasoning to new questions.'
            }
            href={
              missed.length && resultReviews[0]
                ? remediationHref(resultReviews[0])
                : practiceHref
            }
            actionLabel={
              missed.length && resultReviews[0] ? (
                <>
                  Review{' '}
                  {clinicalText(
                    getRemediationPack(resultReviews[0]).title.toLowerCase()
                  )}{' '}
                  →
                </>
              ) : (
                'Practice this topic →'
              )
            }
          >
            <details className={resultStyles.moreOptions}>
              <summary>More learning options</summary>
              <div className="completion-actions">
                {missed.length > 0 && resultReviews[0] && (
                  <a className="rr-button-secondary" href={practiceHref}>
                    Practice this topic →
                  </a>
                )}
                <a
                  className="rr-button-secondary"
                  href={`/study/topics/${story.studyTopicId}`}
                >
                  Study the reasoning
                </a>
                {!historical && (
                  <button
                    className="rr-button-secondary"
                    onClick={() =>
                      setSession(
                        newClinicalCaseSession(
                          session.variantId === 'v01' ? 'v02' : 'v01'
                        )
                      )
                    }
                  >
                    Try the other case version
                  </button>
                )}
              </div>
              {missed.length > 0 && (
                <ul>
                  {missed.map(({ index, skill }) => (
                    <li key={index}>
                      <a
                        href={`#case-decision-${index + 1}`}
                        onClick={() =>
                          openResultReview(`case-decision-${index + 1}`)
                        }
                      >
                        Decision {index + 1}: {clinicalText(skill.title)}
                      </a>{' '}
                      ·{' '}
                      <a href={`/study?pillar=${skill.id}`}>
                        Study this skill →
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <p>
                Focused reviews include a different-client recheck after 24
                hours.
              </p>
            </details>
          </ResultNextStep>
          <details className={resultStyles.moreOptions}>
            <summary>Skills & thinking progression</summary>
            {progressive ? (
              <BloomProgress
                items={variant.items}
                index={lastIndex}
                answered={session.answers.length}
                showCurrent={false}
              />
            ) : (
              <div className="clinical-case-skill-list">
                {pillars
                  .filter((pillar) =>
                    variant.items.some((step) => step.skill === pillar.id)
                  )
                  .map((pillar) => (
                    <p key={pillar.id}>
                      {clinicalText(pillar.title)}
                      <strong>
                        {variant.items.reduce(
                          (sum, step, i) =>
                            step.skill === pillar.id
                              ? sum + scoreCaseItem(step, session.answers[i]!)
                              : sum,
                          0
                        )}{' '}
                        /{' '}
                        {variant.items.reduce(
                          (sum, step) =>
                            step.skill === pillar.id
                              ? sum + availablePoints(step)
                              : sum,
                          0
                        )}
                      </strong>
                    </p>
                  ))}
              </div>
            )}
          </details>
          <h2 id="case-answer-review" tabIndex={-1}>
            Decision review
          </h2>
          {variant.items.map((step, i) => (
            <div key={step.id}>
              {step.bloomLevel &&
                variant.items[i - 1]?.bloomLevel !== step.bloomLevel && (
                  <h2>{bloomStage(step.bloomLevel).title}</h2>
                )}
              <details
                className="clinical-case-debrief"
                id={`case-decision-${i + 1}`}
              >
                <summary>
                  Decision {i + 1}:{' '}
                  {clinicalText(
                    pillars.find((p) => p.id === step.skill)!.title
                  )}{' '}
                  · {caseOutcome(step, session.answers[i]!)}
                </summary>
                <p>{clinicalText(step.update)}</p>
                <ul>
                  {step.observations.map((o) => (
                    <li key={o}>{clinicalText(o)}</li>
                  ))}
                </ul>
                <h2>{clinicalText(step.prompt)}</h2>
                <Explanation item={step} answer={session.answers[i]!} />
                <ItemFeedback
                  item={{
                    activity: 'evolving',
                    itemId: `${story.id}:${variant.id}:${step.id}`,
                    revision: story.revision,
                    prompt: step.prompt,
                    patientContext: `${variant.patient}. ${variant.handoff} ${step.update} ${step.observations.join(' ')}`,
                    selected: session.answers[i]!,
                    phase: 'after',
                  }}
                />
              </details>
            </div>
          ))}
          <details className={resultStyles.moreOptions}>
            <summary>Clinical references</summary>
            <ul>
              {story.references.map((ref) => (
                <li key={ref.url}>
                  <a href={ref.url} target="_blank" rel="noreferrer">
                    {ref.title}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </section>
      ) : (
        <section>
          <p className="eyebrow">
            DECISION {session.index + 1} OF {variant.items.length}
            {item.challenge ? ' · CHALLENGE' : ''}
          </p>
          <h1 ref={heading} tabIndex={-1}>
            {clinicalText(story.title)}
          </h1>
          {item.bloomLevel && (
            <>
              <details className="bloom-overview">
                <summary>View progression</summary>
                <BloomProgress
                  items={variant.items}
                  index={session.index}
                  answered={session.answers.length}
                />
                <p>{clinicalText(bloomStage(item.bloomLevel).purpose)}</p>
                <div
                  className="bloom-current"
                  data-bloom-level={item.bloomLevel}
                >
                  <p>
                    <strong>
                      {bloomStage(item.bloomLevel).title} · Question{' '}
                      {
                        variant.items
                          .slice(0, session.index + 1)
                          .filter((step) => step.bloomLevel === item.bloomLevel)
                          .length
                      }{' '}
                      of{' '}
                      {
                        variant.items.filter(
                          (step) => step.bloomLevel === item.bloomLevel
                        ).length
                      }
                    </strong>
                  </p>
                  <span>
                    Clinical judgment focus:{' '}
                    {clinicalText(
                      pillars.find((p) => p.id === item.skill)!.title
                    )}
                  </span>
                </div>
              </details>
            </>
          )}
          <p className="clinical-case-patient">
            <strong>{clinicalText(variant.patient)}</strong>
          </p>
          <details key={`handoff-${session.index}`}>
            <summary>Admission handoff</summary>
            <p>{clinicalText(variant.handoff)}</p>
          </details>
          {session.index > 0 && (
            <details>
              <summary>Earlier observations</summary>
              {variant.items.slice(0, session.index).map((earlier, i) => (
                <div key={earlier.id}>
                  <h3>Update {i + 1}</h3>
                  <p>{clinicalText(earlier.update)}</p>
                  <ul>
                    {earlier.observations.map((o) => (
                      <li key={o}>{clinicalText(o)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          )}
          <section
            className="clinical-case-observations"
            aria-label="Current client update"
          >
            <h2>Current observations</h2>
            <p>{clinicalText(item.update)}</p>
            <ul>
              {item.observations.map((o) => (
                <li key={o}>{clinicalText(o)}</li>
              ))}
            </ul>
          </section>
          <h2>{clinicalText(item.prompt)}</h2>
          {item.format === 'plan' ? (
            <CasePlanBuilder
              key={item.id}
              item={item}
              answer={session.selected}
              disabled={committed}
              onChange={(selected) => setSession({ ...session, selected })}
            />
          ) : item.format === 'matrix' ? (
            <div>
              {item.rows.map((row) => (
                <fieldset key={row.id} disabled={committed}>
                  <legend>{clinicalText(row.text)}</legend>
                  {item.columns.map((column) => (
                    <label className="clinical-case-choice" key={column.id}>
                      <input
                        type="radio"
                        name={row.id}
                        checked={session.selected.includes(
                          `${row.id}:${column.id}`
                        )}
                        onChange={() =>
                          setSession({
                            ...session,
                            selected: [
                              ...session.selected.filter(
                                (id) => !id.startsWith(`${row.id}:`)
                              ),
                              `${row.id}:${column.id}`,
                            ],
                          })
                        }
                      />
                      {clinicalText(column.text)}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
          ) : (
            <fieldset disabled={committed}>
              <legend>
                {item.format === 'select-n'
                  ? `Select ${item.select} answers (${session.selected.length} selected).`
                  : 'Select one answer.'}
              </legend>
              {item.options.map((option) => (
                <label className="clinical-case-choice" key={option.id}>
                  <input
                    type={item.format === 'single' ? 'radio' : 'checkbox'}
                    name={item.id}
                    checked={session.selected.includes(option.id)}
                    disabled={
                      !committed &&
                      item.format === 'select-n' &&
                      !session.selected.includes(option.id) &&
                      session.selected.length >= item.select
                    }
                    onChange={() =>
                      setSession({
                        ...session,
                        selected:
                          item.format === 'single'
                            ? [option.id]
                            : session.selected.includes(option.id)
                              ? session.selected.filter(
                                  (id) => id !== option.id
                                )
                              : [...session.selected, option.id],
                      })
                    }
                  />
                  {clinicalText(option.text)}
                </label>
              ))}
            </fieldset>
          )}
          <ItemFeedback
            item={{
              activity: 'evolving',
              itemId: `${story.id}:${variant.id}:${item.id}`,
              revision: story.revision,
              prompt: item.prompt,
              patientContext: `${variant.patient}. ${variant.handoff} ${item.update} ${item.observations.join(' ')}`,
              selected: session.selected,
              phase: committed ? 'after' : 'before',
            }}
          />
          {committed ? (
            <>
              <h2 tabIndex={-1} ref={feedbackHeading}>
                Decision feedback
              </h2>
              <Explanation
                item={item}
                answer={session.answers[session.index]!}
              />
              <button className="rr-button" onClick={() => advance()}>
                {session.index === lastIndex
                  ? 'View case debrief'
                  : 'Continue case'}
              </button>
            </>
          ) : (
            <button
              className="rr-button rr-button-mint"
              disabled={!completeCaseAnswer(item, session.selected)}
              onClick={confirm}
            >
              {session.index === lastIndex && session.mode === 'check'
                ? 'Finish case'
                : 'Confirm decision'}
            </button>
          )}
          <p className="review-note">
            Selections save on this device. Returning resumes this case version
            and its original decisions.
          </p>
        </section>
      )}
    </div>
  )
}
