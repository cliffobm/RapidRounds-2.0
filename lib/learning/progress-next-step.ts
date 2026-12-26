import type { AttemptRecord } from './attempt-history'
import type { ResumeActivity } from './progress'
import { getRemediationRecommendation } from './remediation-recommendations'
import { remediationPacks, remediationHref } from './remediation-packs'
import {
  remediationSummary,
  type RemediationSession,
} from './remediation-pathway'
import type { RemediationPackId } from './remediation-types'

export type ProgressReview = {
  packId: RemediationPackId
  session: RemediationSession | null
  recovery: boolean
}

export type ProgressNextStep = {
  kind: 'recheck' | 'resume' | 'review' | 'recovery' | 'start'
  title: string
  detail: string
  label: string
  href: string
}

function timestamp(value: string | null | undefined) {
  const parsed = value ? Date.parse(value) : NaN
  return Number.isFinite(parsed) ? parsed : -Infinity
}

/** One action from existing owner-scoped work; it never changes saved records. */
export function progressNextStep({
  attempts,
  unfinished,
  reviews,
  now,
}: {
  attempts: AttemptRecord[]
  unfinished: ResumeActivity[]
  reviews: ProgressReview[]
  now: string
}): ProgressNextStep {
  const saved = remediationPacks.map((pack) => {
    const review = reviews.find((candidate) => candidate.packId === pack.id)
    let summary: ReturnType<typeof remediationSummary> | null = null
    if (review?.session) {
      try {
        summary = remediationSummary(pack.id, review.session, now)
      } catch {
        /* Invalid copies stay in the review plan. */
      }
    }
    return { pack, review, summary }
  })
  const due = saved
    .filter((entry) => entry.summary?.recheck === 'due')
    .sort(
      (a, b) =>
        timestamp(a.review?.session?.dueAt) -
        timestamp(b.review?.session?.dueAt)
    )[0]
  if (due)
    return {
      kind: 'recheck',
      title: `${due.pack.title} recheck`,
      detail: 'Apply your review to a different patient.',
      label: 'Take the recheck',
      href: remediationHref(due.pack.id),
    }

  const candidates = unfinished.map((activity) => ({
    updatedAt: timestamp(activity.updatedAt),
    id: activity.id,
    action: {
      kind: 'resume' as const,
      title: activity.title,
      detail: 'Pick up where you left off.',
      label: 'Continue',
      href: activity.href,
    },
  }))
  for (const { pack, review, summary } of saved) {
    if (summary && !summary.complete && !summary.waiting)
      candidates.push({
        updatedAt: timestamp(review?.session?.updatedAt),
        id: `review:${pack.id}`,
        action: {
          kind: 'resume',
          title: `${pack.title} review`,
          detail: 'Your focused review is in progress.',
          label: 'Continue',
          href: remediationHref(pack.id),
        },
      })
  }
  const resume = candidates.sort(
    (a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id)
  )[0]
  if (resume) return resume.action

  const recovery = saved.find((entry) => entry.review?.recovery)
  if (recovery)
    return {
      kind: 'recovery',
      title: `${recovery.pack.title} review`,
      detail: 'Check your saved version before continuing.',
      label: 'Open review plan',
      href: '/practice/review',
    }
  const recommended = saved.find(
    ({ pack, review }) =>
      !review?.session &&
      getRemediationRecommendation(pack.id, attempts, now)
        ?.recommendationEligible
  )
  if (recommended)
    return {
      kind: 'review',
      title: `${recommended.pack.title} review`,
      detail: 'Revisit decisions from your recent independent practice.',
      label: 'Start focused review',
      href: remediationHref(recommended.pack.id),
    }
  return {
    kind: 'start',
    title: 'Start your next Rapid Round',
    detail: 'Five mixed clinical questions.',
    label: 'Start 5 questions',
    href: '/rapid-rounds?count=5',
  }
}
