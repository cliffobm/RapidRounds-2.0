'use client'

import { clinicalText } from '@/lib/learning/clinical-language'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import type { ResumeActivity } from '@/lib/learning/progress'
import { learningEvidence } from '@/lib/learning/learning-evidence'
import {
  practiceCoverage,
  topicProgressLabel,
  triedPracticeQuestions,
} from '@/lib/learning/practice-coverage'
import {
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
} from '@/lib/learning/practice-library'
import {
  recentPracticeAttempts,
  practicePercentage,
} from '@/lib/learning/progress-view'
import { remediationPacks } from '@/lib/learning/remediation-packs'
import {
  loadRemediationSession,
  remediationStorageNeedsRecovery,
} from '@/lib/learning/remediation-pathway'
import {
  progressNextStep,
  type ProgressReview,
} from '@/lib/learning/progress-next-step'
import {
  currentLearnerScope,
  learningDataEvent,
  learningEventChange,
  learningStorageEventKey,
} from '@/lib/learning/storage'
import { useAuth } from '@/store/useAuth'

const currentCoverage = practiceCoverage(
  practiceLibrary,
  PRACTICE_LIBRARY_REVISION
)
const trendPriority = {
  'possible-decline': 0,
  improving: 1,
  maintaining: 2,
  insufficient: 3,
} as const
const levelLabels = {
  foundation: 'Foundation',
  challenge: 'Challenge',
  advanced: 'Advanced',
  mixed: 'Mixed levels',
  unclassified: 'Level not recorded',
} as const

function dateLabel(date: string | null) {
  return date && Number.isFinite(Date.parse(date))
    ? new Date(date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date not recorded'
}

export default function ProgressOverview({
  attempts,
  unfinished,
}: {
  attempts: AttemptRecord[]
  unfinished: ResumeActivity[]
}) {
  const owner = useAuth((state) => state.user?.id ?? null)
  const [view, setView] = useState<{
    owner: string | null | undefined
    reviews: ProgressReview[]
    now: string
  }>({
    owner: undefined,
    reviews: [],
    now: new Date().toISOString(),
  })
  useEffect(() => {
    let timer: number | undefined
    const refresh = () => {
      if (
        currentLearnerScope() !== owner ||
        (useAuth.getState().user?.id ?? null) !== owner
      )
        return
      const reviews = remediationPacks.map((pack) => ({
        packId: pack.id,
        session: loadRemediationSession(pack.id),
        recovery: remediationStorageNeedsRecovery(pack.id),
      }))
      const now = Date.now()
      setView({ owner, reviews, now: new Date(now).toISOString() })
      window.clearTimeout(timer)
      const due = reviews.flatMap((review) => {
        const time = review.session?.dueAt
          ? Date.parse(review.session.dueAt)
          : NaN
        return time > now ? [time] : []
      })
      if (due.length)
        timer = window.setTimeout(
          refresh,
          Math.min(Math.min(...due) - now, 2_147_483_647)
        )
    }
    const stored = (event: StorageEvent) => {
      if (learningStorageEventKey(event, owner) !== null) refresh()
    }
    const changed = (event: Event) => {
      if (learningEventChange(event, owner)) refresh()
    }
    refresh()
    window.addEventListener('rapidrounds-progress', refresh)
    window.addEventListener('storage', stored)
    window.addEventListener(learningDataEvent, changed)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('rapidrounds-progress', refresh)
      window.removeEventListener('storage', stored)
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('focus', refresh)
    }
  }, [owner])
  if (view.owner !== owner || currentLearnerScope() !== owner)
    return <p role="status">Loading your next step…</p>

  const next = progressNextStep({
    attempts,
    unfinished,
    reviews: view.reviews,
    now: view.now,
  })
  const topics = learningEvidence(attempts)
    .sort(
      (a, b) =>
        trendPriority[a.status] - trendPriority[b.status] ||
        (b.lastPracticedAt ?? '').localeCompare(a.lastPracticedAt ?? '') ||
        a.title.localeCompare(b.title)
    )
    .slice(0, 3)
    .map((topic) => {
      const coverage = currentCoverage.topics.find(
        (entry) => entry.topicId === topic.topicId
      )
      return {
        ...topic,
        coverage,
        tried: coverage ? triedPracticeQuestions(attempts, coverage) : null,
      }
    })
  const recent = recentPracticeAttempts(attempts)
    .filter(
      (attempt) =>
        attempt.source === 'tracked' &&
        attempt.completedAt &&
        Number.isFinite(Date.parse(attempt.completedAt))
    )
    .slice(0, 3)
  return (
    <div className="progress-overview-content">
      <section
        className="progress-overview-next"
        aria-labelledby="progress-next-heading"
      >
        <p className="eyebrow">YOUR NEXT STEP</p>
        <h2 id="progress-next-heading">{clinicalText(next.title ?? '')}</h2>
        <p>{clinicalText(next.detail ?? '')}</p>
        <Link
          prefetch={false}
          className="rr-button"
          href={next.href}
          aria-label={`${next.label}: ${next.title}`}
        >
          {clinicalText(next.label ?? '')} →
        </Link>
        <div className="progress-overview-secondary">
          <Link prefetch={false} className="text-link" href="/practice/review">
            Your review plan →
          </Link>
          {unfinished.length > 1 && (
            <Link
              prefetch={false}
              className="text-link"
              href="/progress/history#unfinished"
            >
              View all unfinished ({unfinished.length}) →
            </Link>
          )}
        </div>
      </section>

      <section
        className="progress-overview-section"
        aria-labelledby="progress-learning-heading"
      >
        <div className="progress-overview-section-heading">
          <h2 id="progress-learning-heading">Your learning</h2>
          <Link prefetch={false} className="text-link" href="/progress/topics">
            View all topics →
          </Link>
        </div>
        {topics.length ? (
          <ul className="progress-overview-list">
            {topics.map((topic) => (
              <li key={topic.topicId}>
                <Link
                  prefetch={false}
                  className="progress-topic-preview"
                  href={`/progress/topics#${encodeURIComponent(`progress-topic-${topic.topicId}`)}`}
                >
                  <span>
                    <strong>{clinicalText(topic.title ?? '')}</strong>
                    <small>
                      Last practice {dateLabel(topic.lastPracticedAt)}
                    </small>
                  </span>
                  <span
                    className="learning-pattern-status"
                    data-pattern={topic.status}
                  >
                    {topic.status === 'insufficient' &&
                    !topic.comparison &&
                    topic.coverage
                      ? `${topic.tried} of ${topic.coverage.questionIds.length} tried`
                      : topicProgressLabel(topic, topic.coverage)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="progress-overview-empty">
            Finish a question set or case to begin your practice history.
          </p>
        )}
        <p className="progress-overview-note">
          See questions tried, results and next steps. Growth comparisons are
          available only when the question bank and your records support them.
        </p>
      </section>

      <section
        className="progress-overview-section"
        aria-labelledby="progress-recent-heading"
      >
        <div className="progress-overview-section-heading">
          <h2 id="progress-recent-heading">Recent results</h2>
          <Link prefetch={false} className="text-link" href="/progress/history">
            View history →
          </Link>
        </div>
        {recent.length ? (
          <ul className="progress-overview-list">
            {recent.map((attempt) => {
              const percentage = practicePercentage(attempt)
              return (
                <li key={attempt.id}>
                  <Link
                    prefetch={false}
                    className="progress-result-preview"
                    href={attempt.href}
                  >
                    <span>
                      <strong>{clinicalText(attempt.title ?? '')}</strong>
                      <small>
                        {levelLabels[attempt.level]} ·{' '}
                        <time dateTime={attempt.completedAt!}>
                          {dateLabel(attempt.completedAt)}
                        </time>
                      </small>
                    </span>
                    <span className="progress-preview-score">
                      <strong>
                        {percentage === null ? '—' : `${percentage}%`}
                      </strong>
                      <small>Result</small>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="progress-overview-empty">
            Your completed rounds and cases will appear here. Earlier undated
            work stays in History.
          </p>
        )}
      </section>
    </div>
  )
}
