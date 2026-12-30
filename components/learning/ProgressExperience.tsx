'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import { feedbackModeLabels } from '@/lib/learning/feedback-mode-labels'
import { useState } from 'react'
import Link from 'next/link'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import { formatResponseTime } from '@/lib/learning/rapid-response-session'
import {
  comparePracticeAttempt,
  missedPracticeSkills,
  practicePercentage,
  recentPracticeAttempts,
} from '@/lib/learning/progress-view'
import { useLearningSync, LearningSyncStatus } from './LearnerDataProvider'
import {
  useOptionalProgressRecords,
  useProgressRecords,
} from './ProgressRecordsContext'
import ProgressRecordsProvider from './ProgressRecordsProvider'
import LearningEvidenceOverview from './LearningEvidenceOverview'
import RapidRoundProgress from './RapidRoundProgress'
import ProgressOverview from './ProgressOverview'
import ProgressDataTools from './ProgressDataTools'
import ProgressReviewPlan from './ProgressReviewPlan'

const kinds: Record<AttemptRecord['kind'], string> = {
  'rapid-round': 'Client encounter',
  'rapid-response': 'Rapid Response',
  study: 'Clinical study',
  practice: 'Practice questions',
  'guided-case': 'Guided case',
  'evolving-case': 'Evolving case',
  'legacy-practice': 'Question bank',
  'quick-check': 'Quick check',
}
const levels: Record<AttemptRecord['level'], string> = {
  foundation: 'Foundation',
  challenge: 'Challenge',
  advanced: 'Advanced',
  mixed: 'Mixed levels',
  unclassified: 'Level not recorded',
}
const modes: Record<AttemptRecord['mode'], string> = {
  ...feedbackModeLabels,
  case: 'Case practice',
}
function topicKey(attempt: AttemptRecord) {
  return JSON.stringify([attempt.kind, attempt.contentId])
}

function formattedDate(date: string | null) {
  if (!date || !Number.isFinite(Date.parse(date))) return 'Date not recorded'
  return new Date(date).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function pointChange(change: number) {
  if (change === 0) return 'No change'
  return `${change > 0 ? '+' : '−'}${Math.abs(change)} percentage points`
}

function ResultCard({
  attempt,
  attempts,
}: {
  attempt: AttemptRecord
  attempts: AttemptRecord[]
}) {
  const comparison = comparePracticeAttempt(attempt, attempts)
  const percentage = practicePercentage(attempt)
  const saved = comparison.label === 'saved'
  return (
    <article className="progress-result">
      <div className="progress-result-heading">
        <div>
          <p className="eyebrow">{kinds[attempt.kind]}</p>
          <h3>
            <Link prefetch={false} href={attempt.href}>
              {clinicalText(attempt.title ?? '')}
            </Link>
          </h3>
          <p className="progress-result-meta">
            {levels[attempt.level]} · {modes[attempt.mode]}
            {attempt.variant ? ` · ${attempt.variant}` : ''}
          </p>
        </div>
        <div className="progress-result-score">
          <strong>{percentage === null ? '—' : `${percentage}%`}</strong>
          <span>
            {percentage === null ? 'No scored answers' : 'Practice score'}
          </span>
        </div>
      </div>
      <p className="progress-result-date">
        {saved ? (
          'Saved result · completion date not recorded'
        ) : (
          <time dateTime={attempt.completedAt!}>
            {formattedDate(attempt.completedAt)}
          </time>
        )}
      </p>
      <dl className="progress-result-counts">
        <div>
          <dt>Full-credit decisions</dt>
          <dd>
            {attempt.correct} of {attempt.answered} answered
          </dd>
        </div>
        <div>
          <dt>Not answered</dt>
          <dd>{attempt.skipped}</dd>
        </div>
        <div>
          <dt>Recorded reference use</dt>
          <dd>
            {attempt.kind === 'guided-case' ||
            attempt.kind === 'study' ||
            attempt.kind === 'rapid-response'
              ? 'Not recorded'
              : attempt.assisted}
          </dd>
        </div>
      </dl>
      {attempt.credit ? (
        <p className="progress-result-meta">
          {Number(attempt.credit.earned.toFixed(1))} / {attempt.credit.possible}{' '}
          credits earned. Multi-part decisions can earn partial credit.
        </p>
      ) : null}
      {attempt.timing && (
        <p className="progress-timing">
          Active time {formatResponseTime(attempt.timing.activeMs)} ·{' '}
          {attempt.timing.mode === 'untimed'
            ? 'Open practice'
            : `Time budget ${formatResponseTime(attempt.timing.budgetMs!)}`}
          {attempt.timing.exceededBudget
            ? ' · Continued after the time budget'
            : ''}
          . Time is a practice reference, separate from accuracy.
        </p>
      )}
      {saved ? (
        <p className="progress-comparison">
          Earlier saved result. Its position in your attempt history is unknown.
        </p>
      ) : (
        <div className="progress-comparison">
          <p>
            <strong>
              {comparison.label === 'first-recorded'
                ? 'First recorded attempt'
                : `Repeat practice · recorded attempt ${comparison.number}`}
            </strong>
          </p>
          {comparison.first && (
            <p>
              {comparison.firstChange === null
                ? 'No score comparison available.'
                : `${pointChange(comparison.firstChange)} from your first recorded result`}
              {comparison.firstChange !== null &&
                ` (${practicePercentage(comparison.first)}%).`}
            </p>
          )}
          {comparison.previous &&
            comparison.number! > 2 &&
            comparison.previousChange !== null && (
              <p>
                {pointChange(comparison.previousChange)} since the previous
                comparable result.
              </p>
            )}
        </div>
      )}
      <details className="progress-record-details">
        <summary>Result details</summary>
        {attempt.kind === 'evolving-case' && attempt.credit && (
          <p>
            {attempt.scoringModel === 'equal-decisions-v1'
              ? `${Number(attempt.credit.earned.toFixed(1))} of ${attempt.credit.possible} decision credits. Each decision counts equally; multi-part answers can earn partial credit.`
              : `Case points: ${attempt.credit.earned} of ${attempt.credit.possible}. ${attempt.correct} of ${attempt.answered} decisions earned full credit. Select-N selections and matrix rows contribute individual points.`}
          </p>
        )}
        {attempt.kind === 'rapid-round' && attempt.credit && (
          <p>
            {Number(attempt.credit.earned.toFixed(1))} of{' '}
            {attempt.credit.possible} credits earned. Multi-part decisions can
            earn partial credit. These totals include any answered knowledge
            warm-up. Optional writing is ungraded.
          </p>
        )}
        <p>
          Content revision: {attempt.revision}. Comparisons use the same
          activity, content version, case variant, reasoning level, practice
          mode and number of decisions. Random practice sets are compared only
          when their recorded question identities match. Older practice
          summaries without those identities are not compared. Reference use
          does not reduce your score. Unanswered handoffs are excluded.
        </p>
      </details>
      <Link prefetch={false} className="progress-revisit" href={attempt.href}>
        Open activity →
      </Link>
    </article>
  )
}

export type ProgressView = 'overview' | 'topics' | 'history' | 'review' | 'data'
export default function ProgressExperience({
  view = 'overview',
}: { view?: ProgressView } = {}) {
  const records = useOptionalProgressRecords()
  return records ? (
    <ProgressWorkspace view={view} />
  ) : (
    <ProgressRecordsProvider>
      <ProgressWorkspace view={view} />
    </ProgressRecordsProvider>
  )
}
function ProgressWorkspace({ view }: { view: ProgressView }) {
  const {
    snapshot,
    allAttempts,
    loaded,
    owns,
    historyBusy,
    historyEnd,
    historyNotice,
    loadEarlier,
  } = useProgressRecords()
  const sync = useLearningSync()
  const [activity, setActivity] = useState('all')
  const [topic, setTopic] = useState('all')
  const [level, setLevel] = useState('all')
  const available = allAttempts.filter(
    (attempt) => activity === 'all' || attempt.kind === activity
  )
  const topics = [
    ...new Map(
      available.map((attempt) => [
        topicKey(attempt),
        { key: topicKey(attempt), title: attempt.title },
      ])
    ).values(),
  ].sort((a, b) => a.title.localeCompare(b.title))
  const filtered = allAttempts.filter(
    (attempt) =>
      (activity === 'all' || attempt.kind === activity) &&
      (topic === 'all' || topicKey(attempt) === topic) &&
      (level === 'all' || attempt.level === level)
  )
  const tracked = recentPracticeAttempts(filtered).filter(
    (attempt) => comparePracticeAttempt(attempt, allAttempts).label !== 'saved'
  )
  const saved = filtered.filter(
    (attempt) => comparePracticeAttempt(attempt, allAttempts).label === 'saved'
  )
  const review = missedPracticeSkills(filtered).slice(0, 3)
  const trackedTotal = allAttempts.filter(
    (attempt) => comparePracticeAttempt(attempt, allAttempts).label !== 'saved'
  ).length

  if (!owns()) return <p role="status">Loading your progress…</p>
  const titles = {
    overview: 'Progress',
    topics: 'Topics & skills',
    history: 'History',
    review: 'Review plan',
    data: 'Your data',
  }
  const descriptions = {
    overview: 'See how you’re doing. Choose what’s next.',
    topics: 'Explore your practice by topic and decision skill.',
    history: 'Your results and saved activities.',
    review: 'Practice a focus. Return for a recheck.',
    data: 'Manage saving and download your learning records.',
  }
  const progressPage =
    view === 'overview' || view === 'topics' || view === 'history'
  const legacy =
    allAttempts.some((attempt) => attempt.kind === 'rapid-round') ||
    snapshot.unfinished.some((item) => item.kind === 'rapid-round') ||
    !!sync.summary?.roundIds?.length
  return (
    <div className="rr-experience pathway-layout progress-experience page-enter">
      {view === 'data' && (
        <Link prefetch={false} className="text-link" href="/settings">
          ← Back to Settings
        </Link>
      )}
      <p className="eyebrow">
        {view === 'review'
          ? 'FOCUSED PRACTICE'
          : view === 'data'
            ? 'SETTINGS'
            : 'YOUR LEARNING'}
      </p>
      <h1>{titles[view]}</h1>
      <p className="progress-lead">{descriptions[view]}</p>
      {progressPage && (
        <nav className="progress-tabs" aria-label="Progress sections">
          {/* Commit the selected server page with document navigation. */}
          {[
            ['overview', 'Overview', '/progress'],
            ['topics', 'Topics', '/progress/topics'],
            ['history', 'History', '/progress/history'],
          ].map(([id, label, href]) => (
            <a
              key={id}
              href={href!}
              aria-current={view === id ? 'page' : undefined}
            >
              {clinicalText(label ?? '')}
            </a>
          ))}
        </nav>
      )}
      {view === 'data' ? <ProgressDataTools /> : <LearningSyncStatus compact />}
      {snapshot.storageUnavailable && (
        <p className="storage-notice" role="status">
          Saved progress is unavailable in this browser. Open{' '}
          <Link prefetch={false} href="/settings/data">
            Your data
          </Link>{' '}
          for saving options.
        </p>
      )}
      {!loaded ? (
        <p role="status">Loading your saved progress…</p>
      ) : (
        <>
          {view === 'overview' && (
            <ProgressOverview
              attempts={allAttempts}
              unfinished={snapshot.unfinished}
            />
          )}
          {view === 'topics' && (
            <>
              <LearningEvidenceOverview
                attempts={allAttempts}
                showHeading={false}
              />
              {sync.summary &&
                sync.summary.attempts > allAttempts.length &&
                !historyEnd && (
                  <button
                    className="rr-button-secondary"
                    disabled={historyBusy}
                    onClick={() => void loadEarlier()}
                  >
                    {historyBusy
                      ? 'Loading earlier attempts…'
                      : 'Load earlier account history'}
                  </button>
                )}
              {historyNotice && <p role="status">{historyNotice}</p>}
            </>
          )}
          {view === 'review' && <ProgressReviewPlan />}
          {view === 'history' && (
            <>
              <p className="progress-local-note">
                {Math.max(trackedTotal, sync.summary?.attempts ?? 0)} completed
                {Math.max(trackedTotal, sync.summary?.attempts ?? 0) === 1
                  ? ' attempt'
                  : ' attempts'}{' '}
                · {snapshot.unfinished.length} saved{' '}
                {snapshot.unfinished.length === 1 ? 'activity' : 'activities'}
              </p>
              {snapshot.unfinished.length > 0 && (
                <section
                  className="progress-resume"
                  id="unfinished"
                  aria-labelledby="progress-resume-heading"
                >
                  <h2 id="progress-resume-heading">Continue learning</h2>
                  <ul>
                    {snapshot.unfinished.map((item) => (
                      <li key={item.id}>
                        <div>
                          <h3>{clinicalText(item.title ?? '')}</h3>
                          <p>
                            {item.kind === 'rapid-round'
                              ? item.detail.replace(
                                  'Rapid Round',
                                  'Client encounter'
                                )
                              : item.detail}
                          </p>
                        </div>
                        <Link
                          prefetch={false}
                          className="rr-button-secondary"
                          href={item.href}
                        >
                          Resume {clinicalText(item.title ?? '')} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {!allAttempts.length ? (
                <section
                  className="progress-empty"
                  aria-label="No completed results"
                >
                  <h2>No results yet</h2>
                  <p>Complete a round or case to save your result here.</p>
                  <div className="quick-launch">
                    <Link
                      prefetch={false}
                      className="rr-button"
                      href="/practice"
                    >
                      Practice questions
                    </Link>
                    <Link
                      prefetch={false}
                      className="rr-button-secondary"
                      href="/case-room"
                    >
                      Choose a case
                    </Link>
                  </div>
                </section>
              ) : (
                <>
                  <section
                    className="progress-history"
                    aria-labelledby="progress-history-heading"
                  >
                    <div className="progress-section-heading">
                      <div>
                        <h2 id="progress-history-heading">Practice history</h2>
                        <p>
                          Review your results. Open Topics to explore your
                          learning patterns.
                        </p>
                      </div>
                    </div>
                    <details className="progress-history-method">
                      <summary>About this history</summary>
                      <p>
                        This browser caches the latest 200 attempts. Load
                        earlier account history below to expand this view.
                        Account-saved completed attempts are retained separately
                        from that cache, and lifetime totals do not reset when
                        old checkpoints leave the recent list. First recorded
                        means the earliest comparable result loaded here, not
                        your first exposure to the content. Repeated cases can
                        become familiar. Scores across different cases, levels
                        or modes are not combined into an average. Study
                        activities appear under Continue learning while they are
                        unfinished; they are not included in practice scores.
                      </p>
                    </details>
                    <div
                      className="progress-filters"
                      role="group"
                      aria-label="Filter results"
                    >
                      <label>
                        Activity
                        <select
                          value={activity}
                          onChange={(event) => {
                            setActivity(event.target.value)
                            setTopic('all')
                          }}
                        >
                          <option value="all">All activities</option>
                          {Object.entries(kinds).map(([key, label]) => (
                            <option value={key} key={key}>
                              {clinicalText(label ?? '')}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Topic or case
                        <select
                          value={topic}
                          onChange={(event) => setTopic(event.target.value)}
                        >
                          <option value="all">All topics and cases</option>
                          {topics.map((item) => (
                            <option value={item.key} key={item.key}>
                              {clinicalText(item.title ?? '')}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Reasoning level
                        <select
                          value={level}
                          onChange={(event) => setLevel(event.target.value)}
                        >
                          <option value="all">All levels</option>
                          {Object.entries(levels).map(([key, label]) => (
                            <option value={key} key={key}>
                              {clinicalText(label ?? '')}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <p aria-live="polite" className="progress-result-total">
                      {filtered.length}{' '}
                      {filtered.length === 1 ? 'result' : 'results'} in this
                      view
                    </p>
                    {review.length > 0 && (
                      <section
                        className="progress-study"
                        aria-labelledby="progress-study-heading"
                      >
                        <h3 id="progress-study-heading">
                          Review from these results
                        </h3>
                        <p>
                          Revisit the decision skills behind your missed
                          answers.
                        </p>
                        <ul>
                          {review.map((skill) => (
                            <li key={skill.id}>
                              <Link
                                prefetch={false}
                                href={`/study?pillar=${skill.id}`}
                              >
                                {clinicalText(skill.title ?? '')} →
                              </Link>
                              <span>
                                {skill.missed}{' '}
                                {skill.missed === 1 ? 'answer' : 'answers'} to
                                revisit
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {tracked.length > 0 && (
                      <div className="progress-results-grid">
                        {tracked.map((attempt) => (
                          <ResultCard
                            key={attempt.id}
                            attempt={attempt}
                            attempts={allAttempts}
                          />
                        ))}
                      </div>
                    )}
                    {saved.length > 0 && (
                      <section
                        className="progress-saved"
                        aria-labelledby="progress-saved-heading"
                      >
                        <h3 id="progress-saved-heading">
                          Earlier saved results · date unknown
                        </h3>
                        <p>
                          These results were recovered from saved activities.
                          Their completion time and attempt order were not
                          recorded, so they are kept separate from comparisons.
                        </p>
                        <div className="progress-results-grid">
                          {saved.map((attempt) => (
                            <ResultCard
                              key={attempt.id}
                              attempt={attempt}
                              attempts={allAttempts}
                            />
                          ))}
                        </div>
                      </section>
                    )}
                    {!filtered.length && (
                      <p className="progress-filter-empty">
                        No results match these filters. Choose another activity
                        or level.
                      </p>
                    )}
                  </section>
                  {sync.summary &&
                    sync.summary.attempts > allAttempts.length &&
                    !historyEnd && (
                      <button
                        className="rr-button-secondary"
                        disabled={historyBusy}
                        onClick={() => void loadEarlier()}
                      >
                        {historyBusy
                          ? 'Loading earlier attempts…'
                          : 'Load earlier account history'}
                      </button>
                    )}
                  {historyNotice && <p role="status">{historyNotice}</p>}
                </>
              )}
              {legacy && (
                <details className="progress-history-method">
                  <summary>Client encounters</summary>
                  <RapidRoundProgress />
                </details>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
