'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import { formatResponseTime } from '@/lib/learning/rapid-response-session'
import { readProgress, type ProgressSnapshot } from '@/lib/learning/progress'
import RapidRoundProgress from './RapidRoundProgress'
import LearningEvidenceOverview from './LearningEvidenceOverview'
import {
  readRemediationSession,
  readRemediationArchive,
  REMEDIATION_KEY,
  REMEDIATION_ARCHIVE_KEY,
} from '@/lib/learning/remediation'
import {
  currentLearnerScope,
  learnerStorage,
  remediationRecordKey,
  learningDataEvent,
  learningEventChange,
  learningStorageEventKey,
} from '@/lib/learning/storage'
import { remediationPacks } from '@/lib/learning/remediation-packs'
import {
  readRemediationSession as readPathwaySession,
  readRemediationArchive as readPathwayArchive,
} from '@/lib/learning/remediation-pathway'
import { useLearningSync, LearningSyncStatus } from './LearnerDataProvider'
import { useAuth } from '@/store/useAuth'
import { readAttempts } from '@/lib/learning/attempt-history'
import { REVIEW_LEARNING_SYNC_ENABLED } from '@/lib/learning/review-cloud-flags'
import { readAccountReviews } from '@/lib/learning/review-cloud-transport'
import { preservedReviewCopies } from './useReviewCloudSync'
import type { CloudReviewRecord } from '@/lib/learning/review-cloud-contract'
import { CLOUD_OUTBOX_PREFIX, pendingAttempts, pendingCheckpoints, pendingReviewWrites, outboxHasUnreadableEntries } from '@/lib/learning/cloud-outbox'
import {
  comparePracticeAttempt,
  missedPracticeSkills,
  practicePercentage,
  recentPracticeAttempts,
} from '@/lib/learning/progress-view'

const kinds: Record<AttemptRecord['kind'], string> = {
  'rapid-round': 'Rapid Round',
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
  guided: 'Guided practice',
  check: 'Knowledge check',
  case: 'Case practice',
}
const emptySnapshot: ProgressSnapshot = {
  attempts: [],
  unfinished: [],
  storageUnavailable: false,
}
function hasFocusedRecords() {
  try {
    const storage = learnerStorage(currentLearnerScope())
    return remediationPacks.some(
      (pack) =>
        storage.getItem(remediationRecordKey(pack.id)) !== null ||
        storage.getItem(remediationRecordKey(pack.id, true)) !== null
    )
  } catch {
    return false
  }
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
            <Link href={attempt.href}>{attempt.title}</Link>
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
      <Link className="progress-revisit" href={attempt.href}>
        Open activity →
      </Link>
    </article>
  )
}

export default function ProgressExperience() {
  const owner = useAuth((s) => s.user?.id ?? null)
  return <ProgressWorkspace key={owner ?? 'offline'} owner={owner} />
}

function ProgressWorkspace({ owner }: { owner: string | null }) {
  const sync = useLearningSync()
  const userId = useAuth((s) => s.user?.id)
  const [earlier, setEarlier] = useState<AttemptRecord[]>([]),
    [historyPage, setHistoryPage] = useState(1),
    [historyBusy, setHistoryBusy] = useState(false),
    [historyEnd, setHistoryEnd] = useState(false),
    [historyNotice, setHistoryNotice] = useState('')
  const [ownsDeviceHistory, setOwnsDeviceHistory] = useState(false)
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>(emptySnapshot)
  const [loaded, setLoaded] = useState(false)
  const [activity, setActivity] = useState('all')
  const [topic, setTopic] = useState('all')
  const [level, setLevel] = useState('all')
  const [exportNotice, setExportNotice] = useState('')
  const lifetime = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  const owns = () => mounted.current && currentLearnerScope() === owner &&
    (useAuth.getState().user?.id ?? null) === owner
  useEffect(() => {
    mounted.current = true
    const controller = new AbortController()
    lifetime.current = controller
    const refresh = () => {
      if (controller.signal.aborted || currentLearnerScope() !== owner ||
          (useAuth.getState().user?.id ?? null) !== owner) return
      setSnapshot(readProgress())
      setLoaded(true)
    }
    refresh()
    const stored = (event: StorageEvent) => {
      if (learningStorageEventKey(event, owner) !== null) refresh()
    }
    const changed = (event: Event) => {
      if (learningEventChange(event, owner)) refresh()
    }
    const unsubscribe = useAuth.subscribe((state) => {
      if ((state.user?.id ?? null) !== owner) controller.abort()
    })
    window.addEventListener('storage', stored)
    window.addEventListener(learningDataEvent, changed)
    window.addEventListener('rapidrounds-progress', refresh)
    return () => {
      mounted.current = false
      controller.abort()
      unsubscribe()
      window.removeEventListener('storage', stored)
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('rapidrounds-progress', refresh)
    }
  }, [owner])

  const allAttempts = [
    ...new Map(
      [...snapshot.attempts, ...earlier].map((a) => [a.id, a])
    ).values(),
  ]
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

  async function loadEarlier() {
    if (!owns()) return
    setHistoryBusy(true)
    setHistoryNotice('')
    try {
      const r = await fetch(`/api/learning-progress?page=${historyPage}`, {
        cache: 'no-store', signal: lifetime.current?.signal ?? null,
      })
      if (!owns()) return
      const data = await r.json()
      if (!owns()) return
      if (!r.ok || data.owner !== owner)
        throw Error(data.error ?? 'Earlier account history is unavailable.')
      setEarlier((v) => [
        ...new Map(
          [...v, ...readAttempts(JSON.stringify(data.attempts))].map((a) => [
            a.id,
            a,
          ])
        ).values(),
      ])
      setHistoryPage((p) => p + 1)
      setHistoryEnd(!data.hasMore)
    } catch (e) {
      if (!owns()) return
      setHistoryNotice(
        e instanceof Error ? e.message : 'Earlier history could not be loaded.'
      )
    } finally {
      if (owns()) setHistoryBusy(false)
    }
  }
  async function exportProgress() {
    const owner = userId ?? null
    const assertOwner = () => {
      if (
        !mounted.current || lifetime.current?.signal.aborted ||
        currentLearnerScope() !== owner ||
        (useAuth.getState().user?.id ?? null) !== owner
      )
        throw Error('Account changed during export')
    }
    try {
      assertOwner()
      setExportNotice('Preparing your progress export…')
      const exported = new Map(allAttempts.map((a) => [a.id, a]))
      const pendingActivity = owner ? pendingAttempts(owner) : []
      for (const entry of pendingActivity) exported.set(entry.attempt.id, entry.attempt)
      const pendingCheckpointWrites = owner ? pendingCheckpoints(owner) : []
      const pendingReviewOperations = owner ? pendingReviewWrites(owner) : []
      // Export exact durable queue text, including unreadable entries, so an
      // offline backup never silently drops records beyond the 200-item cache.
      const preservedCheckpointCopies = owner ? Object.keys(window.localStorage)
        .filter((key) => key.startsWith('rr.checkpoint.preserved.v1:' + owner + ':'))
        .map((key) => ({ key, raw: window.localStorage.getItem(key) })) : []
      const rawPendingWrites = owner ? Object.keys(window.localStorage)
        .filter((key) => key.startsWith(CLOUD_OUTBOX_PREFIX + encodeURIComponent(owner) + ':'))
        .map((key) => ({ key, raw: window.localStorage.getItem(key) })) : []
      // Pin browser data to the initiating owner before any asynchronous work.
      const storage = learnerStorage(owner)
      const reviewRaw = storage.getItem(REMEDIATION_KEY)
      const review = readRemediationSession(reviewRaw)
      const archives =
        readRemediationArchive(storage.getItem(REMEDIATION_ARCHIVE_KEY)) ?? []
      const reviews = remediationPacks.map((pack) => {
        const raw = storage.getItem(remediationRecordKey(pack.id))
        const archiveRaw = storage.getItem(remediationRecordKey(pack.id, true))
        const session = readPathwaySession(pack.id, raw)
        return {
          packId: pack.id,
          revision: pack.revision,
          session: session?.ownerId === owner ? session : null,
          raw,
          archives: readPathwayArchive(pack.id, archiveRaw) ?? [],
          archiveRaw,
        }
      })
      let accountExportComplete = !userId
      let accountExportWarning = ''
      let accountReviews: CloudReviewRecord[] = []
      if (userId && sync.summary) {
        try {
        let page = 0
        for (;;) {
          const response = await fetch(`/api/learning-progress?page=${page}`, {
            cache: 'no-store', signal: lifetime.current?.signal ?? null,
          })
          assertOwner()
          const data = await response.json()
          assertOwner()
          if (!response.ok || data.owner !== userId)
            throw Error('Account export unavailable')
          for (const a of readAttempts(JSON.stringify(data.attempts)))
            exported.set(a.id, a)
          if (!data.hasMore) break
          page++
        }
        accountExportComplete = true
        } catch {
          assertOwner()
          accountExportWarning = 'Account history was unavailable; this export includes the device cache.'
        }
      } else if (userId) {
        accountExportWarning = 'Account history has not been loaded; this export includes the device cache.'
      }
      if (userId && REVIEW_LEARNING_SYNC_ENABLED) {
        try {
          const data = await readAccountReviews(userId, lifetime.current?.signal)
          assertOwner()
          accountReviews = data.reviews
        } catch {
          assertOwner()
          accountExportComplete = false
          accountExportWarning = 'Account review data was unavailable; exact device copies are included.'
        }
      }
      assertOwner()
      const preservedDeviceReviewCopies = preservedReviewCopies(owner)
      const blob = new Blob(
        [
          JSON.stringify(
            {
              format: 'rapidrounds-progress-export-v1',
              exportedAt: new Date().toISOString(),
              attempts: [...exported.values()],
              unfinished: snapshot.unfinished,
              browserOnlyReview: review?.ownerId === owner ? review : null,
              browserOnlyReviewRaw: reviewRaw,
              browserOnlyReviewArchives: archives,
              browserOnlyReviews: reviews,
              // Retained legacy export fields above so old review tooling can
              // still recover the exact raw. These names no longer imply that
              // review data is excluded from account sync.
              focusedReviews: reviews,
              accountReviews,
              preservedDeviceReviewCopies,
              accountExportComplete,
              accountExportWarning,
              reviewSyncState: sync.reviewState,
              pendingActivity,
              pendingCheckpointWrites,
              pendingReviewOperations,
              rawPendingWrites,
              preservedCheckpointCopies,
              pendingDataUnreadable: owner ? outboxHasUnreadableEntries(owner) : false,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `rapidrounds-progress-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      try {
        assertOwner()
        link.click()
      } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      if (owns()) setExportNotice(accountExportWarning || 'Your progress export is ready in your downloads.')
    } catch {
      if (!owns()) return
      setExportNotice(
        'The complete export could not be prepared. Your saved progress is unchanged; retry when account history is available.'
      )
    }
  }

  if (!owns()) return <p role="status">Loading your progress…</p>
  return (
    <div className="rr-experience pathway-layout progress-experience page-enter">
      <p className="eyebrow">YOUR LEARNING</p>
      <h1>Progress</h1>
      <p className="progress-lead">
        Pick up where you left off. See what to practice next.
      </p>
      <LearningSyncStatus />
      {sync.importAvailable && (
        <section className="learning-history-import">
          <h2>Earlier history on this browser</h2>
          <p>
            Older unassigned activities may belong to someone else who used this
            device. Import only your own work. Existing account checkpoints are
            kept.
          </p>
          <label>
            <input
              type="checkbox"
              checked={ownsDeviceHistory}
              onChange={(e) => setOwnsDeviceHistory(e.target.checked)}
            />{' '}
            These earlier activities are mine.
          </label>
          <button
            className="rr-button-secondary"
            disabled={!ownsDeviceHistory}
            onClick={() => void sync.importHistory()}
          >
            Import my earlier history
          </button>
        </section>
      )}
      {!loaded ? (
        <p role="status">Loading your saved progress…</p>
      ) : (
        <>
          {snapshot.storageUnavailable && (
            <p className="storage-notice" role="status">
              Saved progress is unavailable in this browser. New activities are
              still available below.
            </p>
          )}
          <LearningEvidenceOverview attempts={allAttempts} />
          <details className="progress-history-method">
            <summary>Rapid Round activity</summary>
            <RapidRoundProgress showEmpty />
          </details>
          {allAttempts.length || snapshot.unfinished.length ? (
            <section
              className="progress-overview"
              aria-label="Your activity summary"
            >
              <div>
                <strong>
                  {Math.max(trackedTotal, sync.summary?.attempts ?? 0)}
                </strong>
                <span>Completed practice attempts</span>
              </div>
              <div>
                <strong>{snapshot.unfinished.length}</strong>
                <span>Activities to continue</span>
              </div>
              <div>
                <strong>{allAttempts.length - trackedTotal}</strong>
                <span>Earlier saved results</span>
              </div>
            </section>
          ) : null}
          {snapshot.unfinished.length > 0 && (
            <section
              className="progress-resume"
              aria-labelledby="progress-resume-heading"
            >
              <h2 id="progress-resume-heading">Continue learning</h2>
              <ul>
                {snapshot.unfinished.map((item) => (
                  <li key={item.id}>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                    </div>
                    <Link className="rr-button-secondary" href={item.href}>
                      Resume {item.title} →
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!allAttempts.length ? (
            <section
              className="progress-empty"
              aria-labelledby="progress-empty-heading"
            >
              <h2 id="progress-empty-heading">Your next round starts here</h2>
              <p>Finish a question set or case to save your result here.</p>
              <div className="quick-launch">
                <Link className="rr-button" href="/practice">
                  Practice questions
                </Link>
                <Link className="rr-button-secondary" href="/rr">
                  Choose a case
                </Link>
              </div>
              {hasFocusedRecords() ? (
                <>
                  <button
                    type="button"
                    className="rr-button-secondary"
                    onClick={exportProgress}
                  >
                    Export progress
                  </button>
                  {exportNotice ? <p role="status">{exportNotice}</p> : null}
                </>
              ) : null}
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
                      Review your results. Identical repeated sets are kept
                      separate from new independent work above.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="rr-button-secondary"
                    onClick={exportProgress}
                  >
                    Export progress
                  </button>
                </div>
                <details className="progress-history-method">
                  <summary>About this history</summary>
                  <p>
                    This browser caches the latest 200 attempts. Load earlier
                    account history below to expand this view. Account-saved
                    completed attempts are retained separately from that cache,
                    and lifetime totals do not reset when old checkpoints leave
                    the recent list. First recorded means the earliest
                    comparable result loaded here, not your first exposure to
                    the content. Repeated cases can become familiar. Scores
                    across different cases, levels or modes are not combined
                    into an average. Study activities appear under Continue
                    learning while they are unfinished; they are not included in
                    practice scores.
                  </p>
                </details>
                {exportNotice && <p role="status">{exportNotice}</p>}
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
                          {label}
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
                          {item.title}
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
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p aria-live="polite" className="progress-result-total">
                  {filtered.length}{' '}
                  {filtered.length === 1 ? 'result' : 'results'} in this view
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
                      Revisit the decision skills behind your missed answers.
                    </p>
                    <ul>
                      {review.map((skill) => (
                        <li key={skill.id}>
                          <Link href={`/study?pillar=${skill.id}`}>
                            {skill.title} →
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
                      These results were recovered from saved activities. Their
                      completion time and attempt order were not recorded, so
                      they are kept separate from comparisons.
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
                    No results match these filters. Choose another activity or
                    level.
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
        </>
      )}
    </div>
  )
}
