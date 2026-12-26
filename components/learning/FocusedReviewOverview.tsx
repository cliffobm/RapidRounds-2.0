'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import { useEffect, useState } from 'react'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import { useAuth } from '@/store/useAuth'
import { currentLearnerScope } from '@/lib/learning/storage'
import {
  remediationPacks,
  remediationHref,
} from '@/lib/learning/remediation-packs'
import {
  loadRemediationSession,
  remediationSummary,
  remediationStorageNeedsRecovery,
} from '@/lib/learning/remediation-pathway'
import { getRemediationRecommendation } from '@/lib/learning/remediation-recommendations'
import type { RemediationPackId } from '@/lib/learning/remediation-types'
import {
  reviewCaseHref,
  reviewResponseOutcomes,
} from '@/lib/learning/case-review-journey'
import CaseReviewRecords from './CaseReviewRecords'

const startLabels: Record<RemediationPackId, string> = {
  'medication-safety': 'Review opioids, sedation and breathing →',
  'renal-metabolic': 'Review renal and metabolic trends →',
  'cardiorespiratory-deterioration': 'Review cardiorespiratory deterioration →',
}
type SavedReview = {
  packId: RemediationPackId
  session: ReturnType<typeof loadRemediationSession>
  recovery: boolean
}
export default function FocusedReviewOverview({
  attempts,
}: {
  attempts: AttemptRecord[]
}) {
  const owner = useAuth((state) => state.user?.id ?? null)
  const [view, setView] = useState<{
    owner: string | null | undefined
    saved: SavedReview[]
    now: string
  }>({ owner: undefined, saved: [], now: new Date().toISOString() })
  useEffect(() => {
    let timer: number | undefined
    const refresh = () => {
      if (currentLearnerScope() !== owner) return
      const saved = remediationPacks.map((pack) => ({
        packId: pack.id,
        session: loadRemediationSession(pack.id),
        recovery: remediationStorageNeedsRecovery(pack.id),
      }))
      const now = Date.now()
      setView({ owner, saved, now: new Date(now).toISOString() })
      window.clearTimeout(timer)
      const due = saved.flatMap((review) =>
        review.session?.dueAt && Date.parse(review.session.dueAt) > now
          ? [Date.parse(review.session.dueAt)]
          : []
      )
      if (due.length)
        timer = window.setTimeout(
          refresh,
          Math.min(Math.min(...due) - now, 2_147_483_647)
        )
    }
    refresh()
    window.addEventListener('rapidrounds-progress', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('rapidrounds-progress', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [owner])
  if (view.owner !== owner || currentLearnerScope() !== owner)
    return <p role="status">Loading your focused reviews…</p>
  const reviews = remediationPacks
    .map((pack) => {
      const saved = view.saved.find((review) => review.packId === pack.id)
      const summary = saved?.session
        ? remediationSummary(pack.id, saved.session, view.now)
        : null
      const outcomes = saved?.session
        ? reviewResponseOutcomes(pack, saved.session)
        : null
      const evidence = getRemediationRecommendation(pack.id, attempts, view.now)
      const recommended = Boolean(
        !saved?.session && evidence?.recommendationEligible
      )
      const priority =
        summary?.recheck === 'due'
          ? 0
          : saved?.recovery
            ? 1
            : summary && !summary.waiting && !summary.complete
              ? 2
              : recommended
                ? 3
                : summary?.waiting
                  ? 4
                  : summary?.complete
                    ? 6
                    : 5
      return { pack, saved, summary, outcomes, evidence, recommended, priority }
    })
    .sort((a, b) => a.priority - b.priority)
  const active = reviews.filter((review) => review.priority < 5)
  const completed = reviews
    .filter((review) => review.summary?.complete)
    .sort((a, b) =>
      (b.saved?.session?.updatedAt ?? '').localeCompare(
        a.saved?.session?.updatedAt ?? ''
      )
    )
  const featured = active.length ? active : completed.slice(0, 1)
  const featuredIds = new Set(featured.map((review) => review.pack.id))
  const other = reviews.filter((review) => !featuredIds.has(review.pack.id))
  const renderCard = ({
    pack,
    saved,
    summary,
    outcomes,
    evidence,
    recommended,
  }: (typeof reviews)[number]) => (
    <section
      key={pack.id}
      className="focused-review-card"
      aria-labelledby={`focused-${pack.id}`}
    >
      <span className="learning-pattern-status">
        {summary?.recheck === 'due'
          ? 'Recheck ready'
          : saved?.recovery
            ? 'Saved version needs updating'
            : summary?.waiting
              ? 'Recheck scheduled'
              : summary?.complete
                ? 'Review completed'
                : summary
                  ? 'In progress'
                  : recommended
                    ? 'Recommended'
                    : 'Available'}
      </span>
      <h3 id={`focused-${pack.id}`}>{clinicalText(pack.title ?? '')}</h3>
      <p>{clinicalText(pack.subtitle)}</p>
      {summary ? (
        <p>
          {summary.complete
            ? `Guided review: ${outcomes?.guidedCorrect} of ${outcomes?.guidedAnswered} answers correct. Delayed recheck: ${summary.recheck === 'correct' ? 'correct' : 'needs review'}.`
            : summary.waiting && summary.dueAt
              ? `${summary.answered} decisions completed. Recheck opens ${new Date(summary.dueAt).toLocaleString()}.`
              : summary.recheck === 'due'
                ? 'Your different-client recheck is ready.'
                : `${summary.answered} of ${summary.total} decisions completed.`}
        </p>
      ) : (
        <p className="progress-local-note">
          {pack.steps.length} decisions · Next-day recheck
        </p>
      )}
      <CaseReviewRecords
        packId={pack.id}
        attempts={attempts}
        session={saved?.session ?? null}
      />
      {recommended ? (
        <details>
          <summary>Why this review?</summary>
          <p>
            Independent work in the last 30 days showed missed credit on
            different relevant decisions in more than one session. This is a
            practice suggestion, not a diagnosis of clinical competency.
          </p>
          <p>
            {evidence?.independentCount} relevant first-recorded decisions are
            available in this history.
          </p>
        </details>
      ) : null}
      <a
        className={
          recommended || summary?.recheck === 'due'
            ? 'rr-button'
            : 'rr-button-secondary'
        }
        href={remediationHref(pack.id)}
      >
        {saved?.recovery
          ? 'Keep previous work and update →'
          : summary?.complete
            ? 'Review your answers →'
            : summary?.recheck === 'due'
              ? 'Take the recheck →'
              : summary?.waiting
                ? 'View saved review →'
                : summary
                  ? 'Continue review →'
                  : startLabels[pack.id]}
      </a>
      {summary?.complete ? (
        <>
          <a className="text-link" href={reviewCaseHref(pack.id)}>
            Apply this reasoning in a case →
          </a>
          <a
            className="text-link"
            href={`/practice?collection=${encodeURIComponent(pack.practiceCollectionId)}&mode=check`}
          >
            Try a topic check →
          </a>
        </>
      ) : null}
    </section>
  )
  return (
    <section
      className="focused-reviews"
      aria-labelledby="focused-reviews-heading"
    >
      <h2 id="focused-reviews-heading">Focused review</h2>
      <p className="progress-local-note">
        Choose a topic or pick up your next step.
      </p>
      {featured.length ? (
        <div className="focused-reviews-grid">{featured.map(renderCard)}</div>
      ) : null}
      {other.length ? (
        <details
          className="focused-review-catalog"
          open={!featured.length && !attempts.length ? true : undefined}
        >
          <summary>
            {featured.length ? 'Other review topics' : 'Choose a review topic'}{' '}
            ({other.length})
          </summary>
          <div className="focused-reviews-grid">{other.map(renderCard)}</div>
        </details>
      ) : null}
      <p className="progress-local-note">
        Check the saving status above before leaving. Guided results and later
        rechecks stay separate from first-recorded independent practice
        patterns.
      </p>
    </section>
  )
}
