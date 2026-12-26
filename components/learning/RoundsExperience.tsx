'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  HeartPulse,
  Activity,
  Clock3,
  Layers3,
  CheckCircle2,
} from 'lucide-react'
import { guidedCases, type GuidedCase } from '@/lib/learning/cases'
import { pillars } from '@/lib/learning/pillars'
import DecisionCard from './DecisionCard'
import { ReferenceCard } from './InlineReferenceText'
import { useLearningSession } from './useLearningSession'
import { caseRevision } from '@/lib/learning/case-coaching'
import { recordActivity } from '@/lib/learning/sessions'
import { ReferenceShelf } from './GlossaryExperience'
import { EvolvingCaseGallery } from './EvolvingCases'
import { PracticeScore } from './PracticeFeedback'
import { summarizePractice } from '@/lib/learning/practice-result'
import {
  guidedSessionSchema,
  type GuidedSession,
} from '@/lib/learning/legacy-sessions'
import { newAttemptId, recordAttempt } from '@/lib/learning/attempt-history'
import { guidedAttempt } from '@/lib/learning/attempt-adapters'
import { clinicalCases } from '@/lib/learning/clinical-cases'
import { caseRoomCases, clinicalCaseHref } from '@/lib/learning/case-room'
import type { ClinicalCase } from '@/lib/learning/clinical-case-types'
const flagshipIds = new Set([
  'case-challenge-kidney-trend',
  'case-challenge-breathing-change',
])

function CaseRoomCard({
  story,
  featured = false,
  tone = 0,
}: {
  story: ClinicalCase
  featured?: boolean
  tone?: number
}) {
  return (
    <article
      className={[
        'case-room-card',
        `case-room-tone-${tone % 5}`,
        featured ? 'case-room-featured-card' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Link href={clinicalCaseHref(story)} className="case-room-card-link">
        <div className="case-room-card-top">
          <span className="topic-meta">
            {featured ? 'CASE CHALLENGE' : story.topic}
          </span>
          <Layers3 size={22} aria-hidden="true" />
        </div>
        <h3>{clinicalText(story.title ?? '')}</h3>
        {featured && (
          <span className="case-room-topic">
            {clinicalText(story.topic ?? '')}
          </span>
        )}
        <span className="case-room-card-footer">
          {story.variants[0]!.items.length} decisions
          <ArrowRight size={18} aria-hidden="true" />
        </span>
      </Link>
      <details className="case-room-details">
        <summary>Details</summary>
        <p>{clinicalText(story.summary ?? '')}</p>
      </details>
    </article>
  )
}

export function RoundsLobby() {
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const visibleCases = caseRoomCases.filter((story) =>
    `${story.title} ${story.topic} ${story.summary}`
      .toLowerCase()
      .includes(search)
  )
  const featured = visibleCases.filter((story) => flagshipIds.has(story.id))
  const otherCases = visibleCases.filter((story) => !flagshipIds.has(story.id))
  return (
    <div className="rr-experience case-room-hub page-enter">
      <header className="case-room-intro">
        <p className="eyebrow">PUT IT TOGETHER</p>
        <h1>Case Room</h1>
        <p>Follow a client. Respond to the changes.</p>
        <details className="case-room-method">
          <summary>About the cases</summary>
          <p>
            Choose guided learning or make your decisions independently and
            review afterward. You can pause and resume a case.
          </p>
        </details>
      </header>

      <label className="glossary-search">
        Search cases
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Topic or case name"
        />
      </label>
      {visibleCases.length === 0 && (
        <p role="status">No matching cases. Try another topic.</p>
      )}

      {featured.length > 0 && (
        <section
          className="case-room-section"
          aria-labelledby="case-challenges-title"
        >
          <div className="case-room-heading">
            <h2 id="case-challenges-title">Case Challenges</h2>
          </div>
          <div className="case-room-grid">
            {featured.map((story, index) => (
              <CaseRoomCard
                key={story.id}
                story={story}
                featured
                tone={index}
              />
            ))}
          </div>
        </section>
      )}

      {otherCases.length > 0 &&
        (search || featured.length === 0 ? (
          <section
            className="case-room-section"
            aria-labelledby="more-cases-title"
          >
            <h2 id="more-cases-title">
              {search ? 'Matching cases' : 'Choose a case'}
            </h2>
            <div className="case-room-grid">
              {otherCases.map((story, index) => (
                <CaseRoomCard key={story.id} story={story} tone={index + 2} />
              ))}
            </div>
          </section>
        ) : (
          <details className="round-catalog case-room-more">
            <summary>More cases</summary>
            <div className="case-room-grid">
              {otherCases.map((story, index) => (
                <CaseRoomCard key={story.id} story={story} tone={index + 2} />
              ))}
            </div>
          </details>
        ))}

      <Link className="case-room-short-link" href="/case-room/encounters">
        <span>
          <strong>Short client encounters</strong>
          <small>One client. Four decisions.</small>
        </span>
        <ArrowRight size={20} aria-hidden="true" />
      </Link>

      <details className="round-catalog">
        <summary>Earlier cases and other formats</summary>
        <div className="round-catalog-grid">
          {clinicalCases.map((story) => (
            <Link key={story.id} href={`/evolving/${story.id}`}>
              <h3>{clinicalText(story.title ?? '')}</h3>
              <span>6 decisions →</span>
            </Link>
          ))}
          {guidedCases.map((story) => (
            <Link key={story.id} href={`/rr/${story.id}`}>
              <h3>{clinicalText(story.title ?? '')}</h3>
              <span>Six guided decisions →</span>
            </Link>
          ))}
          <Link href="/rapid-response">
            <h3>Rapid Response</h3>
            <p>Rhythms and deterioration, with an optional clock.</p>
          </Link>
        </div>
        <EvolvingCaseGallery />
      </details>
      <div className="case-room-resources">
        <Link className="text-link" href="/rapid-rounds">
          Try 5 or 10 mixed questions →
        </Link>
        <Link className="text-link" href="/practice">
          Focused practice →
        </Link>
        <Link className="text-link" href="/study">
          Study the why →
        </Link>
      </div>
    </div>
  )
}
export function GuidedRound({ story }: { story: GuidedCase }) {
  const [initial] = useState<GuidedSession>(() => ({
    index: 0,
    answer: null,
    responses: [],
    complete: false,
    attemptId: newAttemptId('guided'),
    startedAt: new Date().toISOString(),
  }))
  const [session, setSession, notice] = useLearningSession<GuidedSession>(
    `case:${story.id}`,
    story.revision ?? caseRevision,
    initial,
    guidedSessionSchema
  )
  const [historyNotice, setHistoryNotice] = useState('')
  const { index, answer, responses, complete } = session
  const step = story.stages[index]!
  const pillar = pillars.find((entry) => entry.id === step.competency)!
  return (
    <div
      className="rr-experience round-layout page-enter"
      data-learning-active={!complete}
    >
      <Link href="/case-room" className="back-link">
        <ArrowLeft size={17} /> Case room
      </Link>
      <p className="review-note">
        Educational draft · Clinical reviewer not yet assigned · Revision{' '}
        {story.revision ?? caseRevision}. Answers save on this device after
        confirmation.
      </p>
      {(historyNotice || notice) && (
        <p role="status">{historyNotice || notice}</p>
      )}
      {story.objective && (
        <p className="lesson-objective">
          Learning aim: {clinicalText(story.objective ?? '')}
        </p>
      )}
      {complete ? (
        <section className="completion-card">
          <span className="completion-icon">
            <CheckCircle2 size={40} />
          </span>
          <p className="eyebrow">HANDOVER COMPLETE</p>
          <h1>
            You saw the story
            <br />
            through all six lenses.
          </h1>
          <PracticeScore
            result={summarizePractice(
              responses.map((correct) => ({ correct }))
            )}
          />
          <div className="debrief-list">
            {pillars.map((entry, position) => (
              <div key={entry.id}>
                <span
                  className={`debrief-dot ${responses[position] ? 'is-correct' : ''}`}
                >
                  {responses[position] ? '✓' : '↗'}
                </span>
                <Link href={`/study?pillar=${entry.id}`}>
                  <strong>{clinicalText(entry.title ?? '')}</strong>
                </Link>
                <span>{responses[position] ? 'Correct' : 'Incorrect'}</span>
              </div>
            ))}
          </div>
          <div className="reflection-box">
            <h3>Before you move on…</h3>
            <p>
              Which cue changed your priority? What would you tell the next
              nurse in one sentence?
            </p>
          </div>
          <div className="completion-actions">
            <Link href="/pathway" className="rr-button-secondary">
              Return to the deterioration pathway
            </Link>
            <Link href="/study" className="rr-button">
              Strengthen the reasoning <ArrowRight size={18} />
            </Link>
            <Link href="/rr" className="rr-button-secondary">
              Choose another case
            </Link>
          </div>
          <button
            className="skip-link"
            onClick={() =>
              setSession({
                index: 0,
                answer: null,
                responses: [],
                complete: false,
                attemptId: newAttemptId('guided'),
                startedAt: new Date().toISOString(),
              })
            }
          >
            Replay case from the beginning
          </button>
        </section>
      ) : (
        <>
          <div className="round-heading">
            <div>
              <p className="eyebrow">GUIDED CASE / {story.category}</p>
              <h1>{clinicalText(story.subtitle)}</h1>
            </div>
            <span className="round-counter">
              {index + 1}
              <span> / 6</span>
            </span>
          </div>
          <div className="case-stepper" aria-label="Case stages">
            {pillars.map((entry, position) => (
              <span
                className={
                  position === index
                    ? 'is-current'
                    : position < index
                      ? 'is-done'
                      : ''
                }
                key={entry.id}
              >
                <i>{position < index ? '✓' : position + 1}</i>
                <span>{entry.short}</span>
              </span>
            ))}
          </div>
          <div className="patient-panel">
            <div className={`patient-avatar tone-${story.color}`}>
              {story.initials}
            </div>
            <div>
              <h2>{clinicalText(story.patient ?? '')}</h2>
              <p>{story.setting}</p>
            </div>
            <div className="patient-vitals">
              {['HR / min', 'BP / mmHg', 'RR / min'].map((name, position) => (
                <div key={name}>
                  <small>{name}</small>
                  <strong>
                    {position === 0 || position === 2 ? (
                      <ReferenceCard
                        key={`vital:${index}:${position}`}
                        label={`${position === 0 ? 'Heart rate' : 'Respiratory rate'} ${step.vitals[position]} per minute`}
                        reference={{
                          kind: 'value',
                          id: position === 0 ? 'pulse' : 'breathing',
                        }}
                      >
                        {step.vitals[position]!}
                      </ReferenceCard>
                    ) : (
                      step.vitals[position]
                    )}
                  </strong>
                </div>
              ))}
            </div>
          </div>
          <div className="question-meta">
            <span className={`skill-tag tone-${pillar.color}`}>
              {clinicalText(pillar.title ?? '')}
            </span>
            <span>Decision {index + 1} of 6</span>
          </div>
          <DecisionCard
            key={index}
            enableReferences
            title={step.prompt}
            feedbackContext={{
              activity: 'guided',
              itemId: `${story.id}:${index}`,
              revision: caseRevision,
              prompt: step.prompt,
              patientContext: step.update,
            }}
            committedId={answer === null ? undefined : String(answer)}
            context={step.update}
            options={step.options.map((text, position) => ({
              id: String(position),
              text,
            }))}
            feedback={
              answer === null
                ? null
                : {
                    correct: answer === step.correct,
                    correctId: String(step.correct),
                    rationale: step.rationale,
                    explanations: step.explanations,
                  }
            }
            onCommit={(value) => {
              if (answer !== null) return
              const chosen = Number(value)
              setSession((previous) => ({
                ...previous,
                answer: chosen,
                responses: [...previous.responses, chosen === step.correct],
              }))
            }}
            onNext={() => {
              if (index === story.stages.length - 1) {
                if (
                  !recordAttempt(
                    guidedAttempt(story, session, new Date().toISOString())
                  )
                )
                  setHistoryNotice(
                    'Your result is visible, but could not be added to Progress on this device.'
                  )
                setSession((previous) => ({ ...previous, complete: true }))
                recordActivity({
                  id: `case:${story.id}:${story.revision ?? caseRevision}`,
                  title: story.subtitle,
                  href: `/rr/${story.id}`,
                  completedAt: new Date().toISOString(),
                })
              } else {
                setSession((previous) => ({
                  ...previous,
                  index: previous.index + 1,
                  answer: null,
                }))
              }
            }}
            nextLabel={index === 5 ? 'See your debrief' : 'Continue the story'}
          />
          {answer !== null && (
            <section className="reflection-box" aria-label="Reasoning debrief">
              <h2>Reasoning walkthrough</h2>
              <p>{step.thinkAloud}</p>
              <h3>What is still missing?</h3>
              <p>{step.missing}</p>
              <Link
                className="text-link"
                href={`/study?pillar=${step.competency}`}
              >
                Review {pillar.title.toLowerCase()} →
              </Link>
            </section>
          )}
        </>
      )}
      <details className="source-note">
        <summary>Case sources & review status</summary>
        <p>
          Fictional guided draft. No clinical approval or calibration is
          implied. The story advances after feedback; it does not predict a real
          treatment response.
        </p>
        {story.sources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noreferrer"
          >
            {source.title} ↗
          </a>
        ))}
      </details>
      <ReferenceShelf />
    </div>
  )
}
