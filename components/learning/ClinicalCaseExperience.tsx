'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { pillars } from '@/lib/learning/pillars'
import {
  availablePoints,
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
import { recordAttempt } from '@/lib/learning/attempt-history'
import { useLearningSession } from './useLearningSession'
import ItemFeedback from './ItemFeedback'
import { bloomStages, bloomStage } from '@/lib/learning/blooms-taxonomy'
import BloomProgress from './BloomProgress'
import { CasePlanBuilder, CasePlanReview } from './CasePlanBuilder'

function Explanation({ item, answer }: { item: CaseItem; answer: string[] }) {
  return (
    <section
      className="clinical-case-review"
      aria-label={`Review: ${item.prompt}`}
    >
      <p>
        <strong>
          {scoreCaseItem(item, answer)} / {availablePoints(item)} points
        </strong>
      </p>
      <h3>Decisive findings</h3>
      <ul>
        {item.keyCues.map((cue) => (
          <li key={cue}>{cue}</li>
        ))}
      </ul>
      <h3>Clinical reasoning</h3>
      <p>{item.reasoning}</p>
      <h3>Your decisions and the alternatives</h3>
      {item.format === 'plan' ? (
        <CasePlanReview item={item} answer={answer} />
      ) : item.format === 'matrix' ? (
        item.rows.map((row) => {
          const chosen = item.columns.find((c) =>
            answer.includes(`${row.id}:${c.id}`)
          )
          return (
            <div key={row.id}>
              <p>
                <strong>{row.text}</strong>
                <br />
                Your answer: {chosen?.text}. Correct:{' '}
                {item.columns.find((c) => c.id === row.correct)?.text}.
              </p>
              <p>{row.rationale}</p>
            </div>
          )
        })
      ) : (
        item.options.map((option) => (
          <div key={option.id}>
            <p>
              <strong>{option.text}</strong>{' '}
              {answer.includes(option.id) && <span> · Selected</span>}{' '}
              {(item.format === 'single'
                ? item.correct === option.id
                : item.correct.includes(option.id)) && <span> · Correct</span>}
            </p>
            <p>{option.rationale}</p>
          </div>
        ))
      )}
      <h3>Carry this forward</h3>
      <p>{item.debrief}</p>
      {item.bloomLevel && (
        <p className="review-note">
          <strong>{bloomStage(item.bloomLevel).title}:</strong> {item.objective}
        </p>
      )}
    </section>
  )
}

export default function ClinicalCaseExperience({
  story,
}: {
  story: ClinicalCase
}) {
  const [initial] = useState(() => newClinicalCaseSession())
  const schema = useMemo(() => clinicalCaseSessionSchema(story), [story])
  const [session, updateSession, notice] = useLearningSession(
    clinicalCaseSessionId(story),
    story.revision,
    initial,
    schema
  )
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
    if (!session.complete) return
    const saved = recordAttempt(
      clinicalCaseAttempt(story, session, session.updatedAt)
    )
    if (!saved)
      setHistoryNotice(
        'Your case is complete, but this result could not be added to Progress. Keep this page open to review it.'
      )
  }, [story, session])
  const possible = variant.items.reduce(
    (sum, step) => sum + availablePoints(step),
    0
  )
  const earned = variant.items.reduce(
    (sum, step, i) => sum + scoreCaseItem(step, session.answers[i] ?? []),
    0
  )
  const revisionsNeeded = variant.items.flatMap((step, i) =>
    step.format === 'plan' &&
    scoreCaseItem(step, session.answers[i] ?? []) < availablePoints(step)
      ? [i]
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
  return (
    <div
      className="rr-experience clinical-case page-enter"
      data-learning-active={session.started && !session.complete}
    >
      <Link href="/rr" className="back-link">
        ← Rounds
      </Link>
      <p className="review-note">
        Educational draft · Independent clinical review pending · Revision{' '}
        {story.revision}
      </p>
      {(notice || historyNotice) && (
        <p role="status">{notice || historyNotice}</p>
      )}
      {!session.started ? (
        <section>
          <p className="eyebrow">
            {progressive ? 'CLINICAL CASE ROOM' : 'UNFOLDING CASE'}
          </p>
          <h1>{story.title}</h1>
          <p>{story.summary}</p>
          <p>
            {variant.items.length} decisions ·{' '}
            {progressive ? 'Six thinking stages' : 'Changing observations'}
          </p>
          {progressive && (
            <>
              <BloomProgress
                items={variant.items}
                index={0}
                answered={0}
                showCurrent={false}
              />
              <p className="case-room-format-note">
                Recall the essentials, work through the changes, then build and
                adapt a care plan. Two questions at each stage.
              </p>
            </>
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
                {v.label}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Feedback</legend>
            {(
              [
                { id: 'check', label: 'Independent · Review after the case' },
                {
                  id: 'guided',
                  label: 'Guided · Explanation after each decision',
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
        <section>
          <p className="eyebrow">CASE DEBRIEF</p>
          <h1 ref={heading} tabIndex={-1}>
            {Math.round((earned / possible) * 100)}% · Case score
          </h1>
          <p>
            {earned} of {possible} points ·{' '}
            {session.mode === 'guided'
              ? 'Guided practice'
              : 'Independent practice'}
          </p>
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
              <p>
                Useful components earned points. Review the unmet criteria
                before carrying the whole response forward.
              </p>
              <ul>
                {revisionsNeeded.map((i) => (
                  <li key={i}>
                    <a href={`#case-decision-${i + 1}`}>
                      Review Decision {i + 1} →
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
          <p>
            {progressive
              ? 'Correct responses and met plan criteria earn points. These results describe this practice attempt; they do not establish mastery or clinical competence.'
              : 'Select-two items earn one point per correct selection. Each matrix row earns one point. This practice score is not a measure of clinical competence.'}
          </p>
          {progressive && (
            <section aria-label="Results by Bloom level">
              <h2>Your thinking progression</h2>
              <div className="bloom-results">
                {bloomStages.map((stage) => {
                  const steps = variant.items.flatMap((step, i) =>
                    step.bloomLevel === stage.id ? [{ step, i }] : []
                  )
                  const stageEarned = steps.reduce(
                    (sum, { step, i }) =>
                      sum + scoreCaseItem(step, session.answers[i]!),
                    0
                  )
                  const stagePossible = steps.reduce(
                    (sum, { step }) => sum + availablePoints(step),
                    0
                  )
                  return (
                    <div key={stage.id}>
                      <h3>{stage.title}</h3>
                      <strong>
                        {stagePossible
                          ? Math.round((stageEarned / stagePossible) * 100)
                          : 0}
                        %
                      </strong>
                      <p>
                        {stageEarned} of {stagePossible} points · {steps.length}{' '}
                        questions
                      </p>
                    </div>
                  )
                })}
              </div>
              <p className="review-note">
                More than one response can meet the criteria. Points reflect
                both the parts you chose and how they fit together.
              </p>
            </section>
          )}
          <div className="clinical-case-skill-list">
            {progressive && <h2>Clinical judgment skills</h2>}
            {pillars
              .filter((pillar) =>
                variant.items.some((step) => step.skill === pillar.id)
              )
              .map((pillar) => (
                <p key={pillar.id}>
                  {pillar.title}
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
          <div className="completion-actions">
            {/* Completed sessions are already saved. Direct navigation keeps
                remediation reliable if a client route transition stalls. */}
            <a
              className="rr-button"
              href={`/practice?collection=${story.practiceCollectionId}&level=challenge`}
            >
              Practice this topic →
            </a>
            <a
              className="rr-button-secondary"
              href={`/study/topics/${story.studyTopicId}`}
            >
              Study the reasoning
            </a>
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
          </div>
          <h2>Decision review</h2>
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
                  {pillars.find((p) => p.id === step.skill)!.title} ·{' '}
                  {scoreCaseItem(step, session.answers[i]!)} /{' '}
                  {availablePoints(step)}
                </summary>
                <p>{step.update}</p>
                <ul>
                  {step.observations.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
                <h2>{step.prompt}</h2>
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
          <h2>Clinical references</h2>
          <ul>
            {story.references.map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noreferrer">
                  {ref.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <p className="eyebrow">
            {progressive ? 'QUESTION' : 'DECISION'} {session.index + 1} OF{' '}
            {variant.items.length} ·{' '}
            {item.bloomLevel
              ? bloomStage(item.bloomLevel).title
              : pillars.find((p) => p.id === item.skill)!.title}
          </p>
          <h1 ref={heading} tabIndex={-1}>
            {story.title}
          </h1>
          {item.bloomLevel && (
            <>
              <details className="bloom-overview">
                <summary>
                  Stage{' '}
                  {bloomStages.findIndex(
                    (stage) => stage.id === item.bloomLevel
                  ) + 1}{' '}
                  of {bloomStages.length} · View progression
                </summary>
                <BloomProgress
                  items={variant.items}
                  index={session.index}
                  answered={session.answers.length}
                />
                <p>{bloomStage(item.bloomLevel).purpose}</p>
              </details>
              <div className="bloom-current" data-bloom-level={item.bloomLevel}>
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
                  {pillars.find((p) => p.id === item.skill)!.title}
                </span>
              </div>
            </>
          )}
          <p className="clinical-case-patient">
            <strong>{variant.patient}</strong>
          </p>
          <details open={session.index === 0}>
            <summary>Admission handoff</summary>
            <p>{variant.handoff}</p>
          </details>
          {session.index > 0 && (
            <details>
              <summary>Earlier observations</summary>
              {variant.items.slice(0, session.index).map((earlier, i) => (
                <div key={earlier.id}>
                  <h3>Update {i + 1}</h3>
                  <p>{earlier.update}</p>
                  <ul>
                    {earlier.observations.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          )}
          <section
            className="clinical-case-observations"
            aria-label="Current patient update"
          >
            <h2>Current observations</h2>
            <p>{item.update}</p>
            <ul>
              {item.observations.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </section>
          <h2>{item.prompt}</h2>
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
                  <legend>{row.text}</legend>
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
                      {column.text}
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
                  {option.text}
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
