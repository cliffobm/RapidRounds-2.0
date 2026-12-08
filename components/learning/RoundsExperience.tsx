'use client'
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
import { caseRoomCases } from '@/lib/learning/case-room'
import { bloomStages } from '@/lib/learning/blooms-taxonomy'
export function RoundsLobby() {
  const [query, setQuery] = useState('')
  const visibleCases = caseRoomCases.filter((story) =>
    `${story.title} ${story.topic} ${story.summary}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  )
  return (
    <div className="rr-experience page-enter">
      <p className="eyebrow">RAPID ROUNDS</p>
      <h1>Clinical Case Room</h1>
      <section className="case-room-section" aria-labelledby="case-room-title">
        <div className="case-room-heading">
          <p className="eyebrow">BUILD YOUR REASONING</p>
          <h2 id="case-room-title">Choose a case</h2>
          <p>Follow the changes. Build your reasoning.</p>
          <ol className="case-room-stage-line" aria-label="Thinking stages">
            {bloomStages.map((stage, i) => (
              <li key={stage.id}>
                <span>{i + 1}</span>
                {stage.title}
              </li>
            ))}
          </ol>
        </div>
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
        <div className="case-room-grid">
          {visibleCases.map((story) => (
            <Link
              key={story.id}
              href={`/evolving/${story.id}`}
              className={`case-room-card case-room-tone-${caseRoomCases.indexOf(story) % 5}`}
            >
              <div className="case-room-card-top">
                <span className="topic-meta">{story.topic}</span>
                <Layers3 size={22} aria-hidden="true" />
              </div>
              <h3>{story.title}</h3>
              <p>{story.summary}</p>
              <span className="case-room-card-footer">
                {story.variants[0]!.items.length} decisions{' '}
                <ArrowRight size={18} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="round-recommended">
        <h2>Short on time?</h2>
        <p>One patient. Four decisions.</p>
        <Link href="/rapid-rounds" className="rr-button rr-button-mint">
          Start a Rapid Round <ArrowRight size={18} />
        </Link>
      </section>
      <section className="home-modes">
        <h2>Keep practicing</h2>
        <div className="mode-grid">
          <Link className="mode-card tone-mint" href="/practice">
            <h3>Focused practice</h3>
            <p>Work on one clinical topic or decision skill.</p>
          </Link>
          <Link className="mode-card tone-violet" href="/study">
            <h3>Study the why</h3>
            <p>Review mechanisms and explanations behind your decisions.</p>
          </Link>
          <Link className="mode-card tone-coral" href="/ecg">
            <h3>ECG reference</h3>
            <p>Compare rhythms and their clinical context.</p>
          </Link>
        </div>
      </section>
      <details className="round-catalog">
        <summary>Focused six-decision cases</summary>
        <section
          className="pathway-section"
          aria-labelledby="clinical-cases-title"
        >
          <p className="eyebrow">UNFOLDING CASES</p>
          <h2 id="clinical-cases-title">Follow the change.</h2>
          <div className="topic-grid">
            {clinicalCases.map((story) => (
              <Link
                key={story.id}
                href={`/evolving/${story.id}`}
                className="topic-card tone-blue"
              >
                <span className="topic-meta">{story.topic}</span>
                <h3>{story.title}</h3>
                <p>{story.summary}</p>
                <span>6 decisions →</span>
              </Link>
            ))}
          </div>
        </section>
      </details>
      <details className="round-catalog">
        <summary>More practice formats</summary>
        <p>Continue a saved case or try another format.</p>
        <Link href="/progress" className="text-link">
          Find a saved activity →
        </Link>
        <div className="round-catalog-grid">
          <Link href="/rapid-response">
            <h3>Rapid Response</h3>
            <p>ECG and deterioration cases with an optional clock.</p>
          </Link>
          {guidedCases.map((story) => (
            <Link key={story.id} href={`/rr/${story.id}`}>
              <h3>{story.title}</h3>
              <p>{story.summary}</p>
              <span>Six guided decisions →</span>
            </Link>
          ))}
        </div>
        <EvolvingCaseGallery />
      </details>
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
      <Link href="/rr" className="back-link">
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
        <p className="lesson-objective">Learning aim: {story.objective}</p>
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
                  <strong>{entry.title}</strong>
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
              <h1>{story.subtitle}</h1>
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
              <h2>{story.patient}</h2>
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
              {pillar.title}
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
