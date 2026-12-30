import { describe, expect, it } from 'vitest'
import type { AttemptRecord, ItemOutcome } from './attempt-history'
import { medicationReviewEvidence } from './medication-review-evidence'
import {
  getPracticeQuestion,
  PRACTICE_LIBRARY_REVISION,
} from './practice-library'
import {
  applicableReviewPacks,
  getRemediationRecommendation,
} from './remediation-recommendations'

const now = '2026-12-11T12:00:00.000Z'
function outcome(itemId: string, earned = 0): ItemOutcome {
  const question = getPracticeQuestion(itemId)!
  if (!question) throw Error(`Missing fixture question ${itemId}`)
  return {
    itemId,
    revision: PRACTICE_LIBRARY_REVISION,
    topicId: question.collectionId,
    topicTitle: question.collectionTitle,
    skill: question.skill,
    level: question.level,
    earned,
    possible: 1,
    assisted: false,
    skipped: false,
  }
}
function attempt(
  id: string,
  items: ItemOutcome[],
  date = now,
  overrides: Partial<AttemptRecord> = {}
): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'all',
    title: 'Practice',
    revision: PRACTICE_LIBRARY_REVISION,
    level: 'mixed',
    mode: 'check',
    variant: '',
    correct: items.filter((item) => item.earned === item.possible).length,
    answered: items.length,
    skipped: 0,
    assisted: items.filter((item) => item.assisted).length,
    completedAt: date,
    source: 'tracked',
    href: '/practice',
    skills: [],
    itemOutcomes: items,
    ...overrides,
  }
}
const scopes = [
  ['renal-metabolic', 'v2-renal-f-output', 'v2-renal-c-rebound'],
  [
    'cardiorespiratory-deterioration',
    'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation',
    'v2-cv-shock-a2',
  ],
] as const

describe('focused review recommendation scope and recency', () => {
  it.each([
    [
      'medication-safety',
      'v2-progress-med-gabapentin-opioid-supplemental-oxygen',
      'v2-progress-med-opioid-osa-wake-sleep-response',
    ],
    [
      'renal-metabolic',
      'v2-progress-renal-congested-kidney',
      'v2-progress-renal-ongoing-stoma-replacement',
    ],
    [
      'cardiorespiratory-deterioration',
      'v2-progress-cr-rib-trauma-fatigue',
      'v2-progress-cr-positive-pressure-hypotension',
    ],
  ] as const)(
    'connects relevant new %s misses to the existing focused pathway',
    (packId, firstId, secondId) => {
      const first = attempt(
        'expanded-first',
        [outcome(firstId)],
        '2026-12-10T12:00:00.000Z'
      )
      const second = attempt('expanded-second', [outcome(secondId)])
      expect(
        getRemediationRecommendation(packId, [first, second], now)
          ?.recommendationEligible
      ).toBe(true)
      expect(
        getRemediationRecommendation(
          packId,
          [first, { ...second, mode: 'guided' }],
          now
        )?.recommendationEligible
      ).toBe(false)
    }
  )

  it('does not label new unrelated medication or metabolic misses as a narrow review need', () => {
    const unrelated = [
      attempt(
        'expanded-unrelated-first',
        [
          outcome('v2-progress-med-heparin-platelet-relative-fall'),
          outcome('v2-progress-renal-hypercalcemia-water-loss'),
        ],
        '2026-12-10T12:00:00.000Z'
      ),
      attempt('expanded-unrelated-second', [
        outcome('v2-progress-med-methotrexate-daily-label'),
        outcome('v2-progress-renal-refeeding-shift'),
      ]),
    ]
    expect(
      getRemediationRecommendation('medication-safety', unrelated, now)
        ?.recommendationEligible ?? false
    ).toBe(false)
    expect(
      getRemediationRecommendation('renal-metabolic', unrelated, now)
        ?.recommendationEligible ?? false
    ).toBe(false)
    expect(applicableReviewPacks('cardiorespiratory-deterioration')).toEqual([
      'cardiorespiratory-deterioration',
    ])
  })
  it.each(scopes)(
    'requires distinct independent misses in separate sessions for %s',
    (packId, firstId, secondId) => {
      const first = attempt(
        'first',
        [outcome(firstId)],
        '2026-12-10T12:00:00.000Z'
      )
      const second = attempt('second', [outcome(secondId)])
      expect(
        getRemediationRecommendation(packId, [first, second], now)
          ?.recommendationEligible
      ).toBe(true)
      expect(
        getRemediationRecommendation(packId, [first, first], now)
          ?.recommendationEligible
      ).toBe(false)
      const sameSession = attempt('both', [outcome(firstId), outcome(secondId)])
      expect(
        getRemediationRecommendation(packId, [sameSession], now)
          ?.recommendationEligible
      ).toBe(false)
      expect(
        getRemediationRecommendation(
          packId,
          [first, { ...second, mode: 'guided' }],
          now
        )?.recommendationEligible
      ).toBe(false)
      expect(
        getRemediationRecommendation(
          packId,
          [
            first,
            attempt('assisted', [{ ...outcome(secondId), assisted: true }]),
          ],
          now
        )?.recommendationEligible
      ).toBe(false)
    }
  )

  it.each(scopes)(
    'keeps older exposure without allowing it to trigger a recent %s recommendation',
    (packId, firstId, secondId) => {
      const old = attempt('old', [outcome(firstId)], '2026-10-01T12:00:00.000Z')
      const other = attempt('other', [outcome(secondId)])
      expect(
        getRemediationRecommendation(packId, [old, other], now)
          ?.recommendationEligible
      ).toBe(false)
      const familiar = attempt(
        'familiar',
        [outcome(firstId)],
        '2026-12-10T12:00:00.000Z'
      )
      expect(
        getRemediationRecommendation(packId, [old, familiar, other], now)
          ?.recommendationEligible
      ).toBe(false)
      const recentPair = [
        attempt('first', [outcome(firstId)], '2026-12-10T12:00:00.000Z'),
        other,
      ]
      expect(
        getRemediationRecommendation(packId, recentPair, now)
          ?.recommendationEligible
      ).toBe(true)
      expect(
        getRemediationRecommendation(packId, recentPair, 'invalid')
      ).toBeNull()
    }
  )

  it.each(scopes)(
    'includes the exact 30-day boundary but excludes older and future %s errors',
    (packId, firstId, secondId) => {
      const boundary = new Date(
        Date.parse(now) - 30 * 24 * 60 * 60 * 1000
      ).toISOString()
      const first = attempt('first', [outcome(firstId)], boundary)
      const second = attempt('second', [outcome(secondId)])
      expect(
        getRemediationRecommendation(packId, [first, second], now)
          ?.recommendationEligible
      ).toBe(true)
      expect(
        getRemediationRecommendation(
          packId,
          [
            {
              ...first,
              completedAt: new Date(Date.parse(boundary) - 1).toISOString(),
            },
            second,
          ],
          now
        )?.recommendationEligible
      ).toBe(false)
      expect(
        getRemediationRecommendation(
          packId,
          [{ ...first, completedAt: '2026-12-12T12:00:00.000Z' }, second],
          now
        )?.recommendationEligible
      ).toBe(false)
    }
  )

  it('does not infer renal remediation from DKA/retention-only misses or unrelated medication errors', () => {
    for (const ids of [
      ['v2-renal-c-ketones', 'v2-renal-a-euglycemic'],
      ['v2-renal-f-retention', 'v2-renal-a-diuresis'],
      ['v2-med-f2', 'v2-med-a1'],
    ]) {
      const records = ids.map((id, index) =>
        attempt(
          String(index),
          [outcome(id)],
          `2026-12-${10 + index}T12:00:00.000Z`
        )
      )
      expect(
        getRemediationRecommendation('renal-metabolic', records, now)
      ).toBeNull()
    }
  })

  it('does not infer cardiorespiratory remediation from arithmetic, sensor verification, aspiration or infection-source-control errors', () => {
    for (const ids of [
      [
        'v2-ac-pulm-template-foundation-tidal-volume-and-minute-ventilation',
        'v2-ac-pulm-template-challenge-equal-minute-volume-with-different-breathing-patterns',
      ],
      [
        'v2-ac-pulm-template-foundation-coughing-during-oral-intake',
        'v2-ac-pulm-template-challenge-vomiting-during-noninvasive-ventilation',
      ],
      [
        'v2-ac-pulm-template-advanced-low-saturation-with-uncertain-signal-quality',
        'v2-ac-pulm-template-challenge-vomiting-during-noninvasive-ventilation',
      ],
      ['v2-cv-sepsis-f5', 'v2-ncjmm-sepsis-challenge-source-control'],
    ]) {
      const records = ids.map((id, index) =>
        attempt(
          String(index),
          [outcome(id)],
          `2026-12-${10 + index}T12:00:00.000Z`
        )
      )
      expect(
        getRemediationRecommendation(
          'cardiorespiratory-deterioration',
          records,
          now
        )
      ).toBeNull()
    }
  })

  it.each([
    ['renal-metabolic', 'case-room-kidney-trend'],
    ['renal-metabolic', 'case-challenge-kidney-trend'],
    ['cardiorespiratory-deterioration', 'case-room-respiratory-change'],
    ['cardiorespiratory-deterioration', 'case-challenge-breathing-change'],
  ] as const)(
    'matches the relevant Case Room family for %s without accepting unrelated cases',
    (packId, family) => {
      const first = attempt(
        'first',
        [
          {
            ...outcome('v2-renal-f-output'),
            itemId: 'case-stage-one',
            level: 'unclassified',
          },
        ],
        '2026-12-10T12:00:00.000Z',
        { kind: 'evolving-case', contentId: family }
      )
      const second = attempt(
        'second',
        [
          {
            ...outcome('v2-renal-f-output'),
            itemId: 'case-stage-two',
            level: 'unclassified',
          },
        ],
        now,
        { kind: 'evolving-case', contentId: family }
      )
      expect(
        getRemediationRecommendation(packId, [first, second], now)
          ?.recommendationEligible
      ).toBe(true)
      expect(
        getRemediationRecommendation(
          packId,
          [first, { ...second, contentId: 'case-room-lithium-toxicity' }],
          now
        )?.recommendationEligible
      ).toBe(false)
    }
  )

  it('deduplicates recency and evidence consistently and treats conflicting copies conservatively', () => {
    const old = attempt(
      'same',
      [outcome('v2-renal-f-output')],
      '2026-10-01T12:00:00.000Z'
    )
    const conflicting = { ...old, completedAt: now }
    const other = attempt('other', [outcome('v2-renal-c-rebound')])
    expect(
      getRemediationRecommendation(
        'renal-metabolic',
        [old, conflicting, other],
        now
      )?.recommendationEligible
    ).toBe(false)
    expect(
      getRemediationRecommendation(
        'renal-metabolic',
        [conflicting, old, other],
        now
      )?.recommendationEligible
    ).toBe(false)
    const canonical = attempt(
      'same',
      [outcome('v2-renal-f-output')],
      '2026-12-10T12:00:00.000Z'
    )
    const saved: AttemptRecord = {
      ...canonical,
      source: 'saved',
      completedAt: null,
    }
    expect(
      getRemediationRecommendation(
        'renal-metabolic',
        [saved, canonical, other],
        now
      )?.recommendationEligible
    ).toBe(true)
  })

  it('preserves the existing medication recommendation for unambiguous records', () => {
    const records = [
      attempt('first', [outcome('v2-med-f2')], '2026-12-10T12:00:00.000Z'),
      attempt('second', [outcome('v2-med-a1')]),
    ]
    expect(
      getRemediationRecommendation('medication-safety', records, now)
    ).toEqual(medicationReviewEvidence(records, now))
    expect(
      getRemediationRecommendation('medication-safety', records, now)
        ?.recommendationEligible
    ).toBe(true)
  })

  it('offers only applicable optional links and gives exact case scope priority over broad collections', () => {
    expect(applicableReviewPacks('renal-metabolic')).toEqual([
      'renal-metabolic',
    ])
    expect(applicableReviewPacks('pulm_template')).toEqual([
      'cardiorespiratory-deterioration',
    ])
    expect(applicableReviewPacks('medications-safety')).toEqual([
      'medication-safety',
    ])
    expect(
      applicableReviewPacks('medications-safety', 'case-room-lithium-toxicity')
    ).toEqual([])
    expect(applicableReviewPacks(undefined, 'case-room-kidney-trend')).toEqual([
      'renal-metabolic',
    ])
    expect(applicableReviewPacks(undefined, 'respiratory-change')).toEqual([
      'cardiorespiratory-deterioration',
    ])
    expect(
      applicableReviewPacks('pulm_template', 'case-challenge-kidney-trend')
    ).toEqual(['renal-metabolic'])
    expect(
      applicableReviewPacks(
        'renal-metabolic',
        'case-challenge-breathing-change'
      )
    ).toEqual(['cardiorespiratory-deterioration'])
    expect(
      applicableReviewPacks('renal-metabolic', 'case-challenge-unknown')
    ).toEqual([])
    expect(applicableReviewPacks('sepsis_septic_shock')).toEqual([])
    expect(applicableReviewPacks('all')).toEqual([])
  })
})
