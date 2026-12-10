import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from './attempt-history'
import { medicationReviewEvidence } from './medication-review-evidence'

const now = '2026-12-11T12:00:00.000Z'
function record(
  id: string,
  itemId: string,
  completedAt: string,
  overrides: Partial<AttemptRecord> = {}
): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'medications-safety',
    title: 'Medication safety',
    revision: 'test',
    level: 'challenge',
    mode: 'check',
    variant: '',
    correct: 0,
    answered: 1,
    skipped: 0,
    assisted: 0,
    completedAt,
    source: 'tracked',
    href: '/practice',
    skills: [],
    itemOutcomes: [
      {
        itemId,
        revision: 'test',
        topicId: 'medication-safety',
        topicTitle: 'Medication safety',
        skill: 'analyze_cues',
        level: 'challenge',
        earned: 0,
        possible: 1,
        assisted: false,
        skipped: false,
      },
    ],
    ...overrides,
  }
}
describe('focused medication review recommendations', () => {
  it('requires different relevant decisions in more than one recent session', () => {
    const first = record('one', 'v2-med-f2', '2026-12-09T12:00:00.000Z')
    const second = record('two', 'v2-med-a1', '2026-12-10T12:00:00.000Z')
    expect(medicationReviewEvidence([first], now)?.recommendationEligible).toBe(
      false
    )
    expect(
      medicationReviewEvidence([first, second], now)?.recommendationEligible
    ).toBe(true)
    expect(
      medicationReviewEvidence([first, { ...second, mode: 'guided' }], now)
        ?.recommendationEligible
    ).toBe(false)
    expect(
      medicationReviewEvidence(
        [first, { ...second, itemOutcomes: first.itemOutcomes }],
        now
      )?.recommendationEligible
    ).toBe(false)
  })
  it('does not send insulin or lithium errors into an opioid-focused pathway', () => {
    expect(
      medicationReviewEvidence(
        [
          record('one', 'v2-med-f1', now),
          record('two', 'v2-medtox-lithium-changing-neurology', now),
        ],
        now
      )
    ).toBeNull()
  })
  it('keeps old exposure but excludes old and future errors from eligibility', () => {
    const old = record('old', 'v2-med-f2', '2026-11-01T12:00:00.000Z')
    const recent = record('recent', 'v2-med-a1', '2026-12-10T12:00:00.000Z')
    expect(
      medicationReviewEvidence([old, recent], now)?.recommendationEligible
    ).toBe(false)
    expect(
      medicationReviewEvidence(
        [
          old,
          { ...old, id: 'repeat', completedAt: '2026-12-09T12:00:00.000Z' },
          recent,
        ],
        now
      )?.recommendationEligible
    ).toBe(false)
    expect(
      medicationReviewEvidence(
        [recent, record('future', 'v2-med-f2', '2026-12-12T12:00:00.000Z')],
        now
      )?.recommendationEligible
    ).toBe(false)
    expect(
      medicationReviewEvidence(
        [record('boundary', 'v2-med-f2', '2026-11-11T12:00:00.000Z'), recent],
        now
      )?.recommendationEligible
    ).toBe(true)
  })
})
