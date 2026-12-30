import { beforeEach, describe, expect, it } from 'vitest'
import type { AttemptRecord, ItemOutcome } from './attempt-history'
import type { ResumeActivity } from './progress'
import { progressNextStep, type ProgressReview } from './progress-next-step'
import {
  answerRemediationStep,
  newRemediationSession,
} from './remediation-pathway'
import { getRemediationPack } from './remediation-packs'
import type { RemediationPackId } from './remediation-types'
import { setLearnerScope } from './storage'

const start = '2026-12-10T12:00:00.000Z'
const at = (minutes: number) =>
  new Date(Date.parse(start) + minutes * 60_000).toISOString()
const now = '2026-12-11T12:00:00.000Z'
function waitingReview(packId: RemediationPackId): ProgressReview {
  const pack = getRemediationPack(packId)
  let session = newRemediationSession(packId, start)
  for (let index = 0; index < pack.steps.length - 1; index++) {
    session = answerRemediationStep(
      packId,
      session,
      pack.steps[index]!.correct,
      at(index + 1)
    )!
  }
  return { packId, session, recovery: false }
}
function unfinished(id: string, updatedAt: string | null): ResumeActivity {
  return {
    id,
    title: id,
    href: `/practice?session=${id}`,
    kind: 'practice',
    detail: 'Paused',
    updatedAt,
  }
}
function missed(id: string, itemId: string, date: string): AttemptRecord {
  const outcome: ItemOutcome = {
    itemId,
    revision: 'review-fixture',
    topicId: 'renal-metabolic',
    topicTitle: 'Kidney & metabolic changes',
    skill: 'recognize_cues',
    level: 'foundation',
    earned: 0,
    possible: 1,
    assisted: false,
    skipped: false,
  }
  return {
    id,
    kind: 'practice',
    contentId: 'all',
    title: 'Practice',
    revision: 'review-fixture',
    level: 'mixed',
    mode: 'check',
    variant: '',
    correct: 0,
    answered: 1,
    skipped: 0,
    assisted: 0,
    completedAt: date,
    source: 'tracked',
    href: '/practice',
    skills: [],
    itemOutcomes: [outcome],
  }
}
const eligible = () => [
  missed('first', 'v2-renal-f-output', start),
  missed('second', 'v2-renal-c-rebound', now),
]
beforeEach(() => {
  setLearnerScope(null)
})

describe('the next Progress action', () => {
  it('starts a mixed five-question round without inventing a topic deficit', () => {
    expect(
      progressNextStep({ attempts: [], unfinished: [], reviews: [], now })
    ).toMatchObject({ kind: 'start', href: '/rapid-rounds?count=5' })
    expect(
      progressNextStep({
        attempts: eligible().slice(0, 1),
        unfinished: [],
        reviews: [],
        now,
      }).kind
    ).toBe('start')
  })

  it('waits until the saved recheck time, then gives it priority over resumed work and a recommendation', () => {
    const review = waitingReview('renal-metabolic')
    const preserved = JSON.stringify(review)
    expect(
      progressNextStep({ attempts: [], unfinished: [], reviews: [review], now })
        .kind
    ).toBe('start')
    const due = progressNextStep({
      attempts: eligible(),
      unfinished: [unfinished('new-draft', '2026-12-12T12:00:00.000Z')],
      reviews: [review],
      now: review.session!.dueAt!,
    })
    expect(due).toMatchObject({
      kind: 'recheck',
      href: '/review/renal-metabolic',
    })
    expect(JSON.stringify(review)).toBe(preserved)
  })

  it('resumes the most recently updated activity before recommending new review', () => {
    const next = progressNextStep({
      attempts: eligible(),
      unfinished: [
        unfinished('old', start),
        unfinished('latest', now),
        unfinished('undated', null),
      ],
      reviews: [],
      now,
    })
    expect(next).toMatchObject({
      kind: 'resume',
      title: 'latest',
      href: '/practice?session=latest',
    })
  })

  it('includes an unfinished focused review when choosing the most recent work', () => {
    const pack = getRemediationPack('renal-metabolic')
    const session = answerRemediationStep(
      pack.id,
      newRemediationSession(pack.id, start),
      pack.steps[0]!.correct,
      at(2)
    )!
    const next = progressNextStep({
      attempts: [],
      unfinished: [unfinished('older-case', at(1))],
      reviews: [{ packId: pack.id, session, recovery: false }],
      now,
    })
    expect(next).toMatchObject({
      kind: 'resume',
      href: '/review/renal-metabolic',
    })
  })

  it('uses the existing independent-miss recommendation rules after unfinished work is resolved', () => {
    expect(
      progressNextStep({
        attempts: eligible(),
        unfinished: [],
        reviews: [],
        now,
      })
    ).toMatchObject({ kind: 'review', href: '/review/renal-metabolic' })
  })

  it('opens the review plan for a preserved version that needs recovery', () => {
    expect(
      progressNextStep({
        attempts: [],
        unfinished: [],
        reviews: [
          { packId: 'medication-safety', session: null, recovery: true },
        ],
        now,
      })
    ).toMatchObject({ kind: 'recovery', href: '/practice/review' })
  })
})
