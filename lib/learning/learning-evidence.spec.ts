import { describe, expect, it } from 'vitest'
import {
  attemptRecordSchema,
  readAttempts,
  type AttemptRecord,
  type ItemOutcome,
} from './attempt-history'
import { learningEvidence, topicForCollection } from './learning-evidence'
import {
  createPracticeSession,
  practiceAttemptRecord,
} from './practice-session'
import { getPracticeQuestion, practicePool } from './practice-library'
import {
  clinicalCaseAttempt,
  newClinicalCaseSession,
} from './clinical-case-session'
import type { ClinicalCase } from './clinical-case-types'

function outcome(overrides: Partial<ItemOutcome> = {}): ItemOutcome {
  return {
    itemId: 'q1',
    revision: 'library-1',
    topicId: 'medication-safety',
    topicTitle: 'Medication safety',
    skill: 'analyze_cues',
    level: 'challenge',
    earned: 0,
    possible: 1,
    assisted: false,
    skipped: false,
    ...overrides,
  }
}

function attempt(
  id: string,
  day: number,
  items: ItemOutcome[],
  overrides: Partial<AttemptRecord> = {}
): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'medications-safety',
    title: 'Medication safety',
    revision: 'library-1',
    level: 'challenge',
    mode: 'check',
    variant: '',
    correct: items.filter(
      (item) => item.earned === item.possible && !item.skipped
    ).length,
    answered: items.filter((item) => !item.skipped).length,
    skipped: items.filter((item) => item.skipped).length,
    assisted: items.filter((item) => !item.skipped && item.assisted).length,
    completedAt: `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`,
    source: 'tracked',
    href: '/practice',
    itemOutcomes: items,
    skills: [],
    ...overrides,
  }
}

function pattern(
  earlier: number,
  recent: number,
  level: ItemOutcome['level'] = 'challenge'
) {
  return [1, 2, 3, 4].map((day) =>
    attempt(
      `${level}-${day}`,
      day,
      [0, 1, 2].map((index) =>
        outcome({
          itemId: `${level}-${day}-${index}`,
          level,
          earned: day < 3 ? earlier : recent,
        })
      )
    )
  )
}

describe('question-level progress record', () => {
  it('preserves older summary records without inventing item outcomes', () => {
    const old = attempt('old', 1, [outcome()])
    delete old.itemOutcomes
    expect(readAttempts(JSON.stringify([old]))).toEqual([old])
    expect(learningEvidence([old])).toEqual([])
  })

  it.each([
    { earned: 2, possible: 1 },
    { earned: -1 },
    { possible: 0 },
    { earned: 1, skipped: true },
    { skill: 'made-up-skill' },
    { level: 'expert' },
  ])('rejects malformed outcome credit and labels: %j', (bad) => {
    const record = attempt('bad', 1, [outcome()])
    record.itemOutcomes = [{ ...outcome(), ...bad } as ItemOutcome]
    expect(attemptRecordSchema.safeParse(record).success).toBe(false)
  })

  it('rejects duplicate, incomplete and inconsistent item records', () => {
    const valid = attempt('valid', 1, [outcome(), outcome({ itemId: 'q2' })])
    expect(attemptRecordSchema.safeParse(valid).success).toBe(true)
    expect(
      attemptRecordSchema.safeParse({ ...valid, itemOutcomes: [outcome()] })
        .success
    ).toBe(false)
    expect(
      attemptRecordSchema.safeParse({
        ...valid,
        itemOutcomes: [outcome(), outcome()],
      }).success
    ).toBe(false)
    expect(
      attemptRecordSchema.safeParse({ ...valid, skipped: 1 }).success
    ).toBe(false)
  })

  it('records exact practice identities, revision, responses, skip and assistance', () => {
    const session = createPracticeSession({
      mode: 'check',
      count: 5,
      collectionId: 'medications-safety',
      id: 'evidence-practice',
    })!
    session.ids = practicePool('medications-safety', 'foundation')
      .slice(0, 5)
      .map((question) => question.id)
    session.answers = session.ids.map((id, index) => {
      const question = getPracticeQuestion(id, session.revision)!
      return {
        selected:
          index === 2
            ? null
            : index === 1
              ? question.options.find(
                  (option) => !question.correct.includes(option.id)
                )!.id
              : question.correct[0]!,
        assisted: index === 3,
      }
    })
    session.index = 4
    session.complete = true
    const record = practiceAttemptRecord(session)
    expect(readAttempts(JSON.stringify([record]))).toEqual([record])
    expect(record.responses).toHaveLength(5)
    expect(record.responses![2]).toMatchObject({
      itemId: session.ids[2],
      selected: [],
      skipped: true,
    })
    expect(record.itemOutcomes!.map((item) => item.itemId)).toEqual(session.ids)
    expect(record.itemOutcomes![0]).toMatchObject({
      revision: session.revision,
      topicId: 'medication-safety',
      earned: 1,
      possible: 1,
      level: 'foundation',
    })
    expect(record.itemOutcomes![1]).toMatchObject({ earned: 0, skipped: false })
    expect(record.itemOutcomes![2]).toMatchObject({ earned: 0, skipped: true })
    expect(record.itemOutcomes![3]).toMatchObject({ assisted: true })
    expect(practiceAttemptRecord(session, 'saved').completedAt).toBeNull()
  })

  it('records equal-decision case partial credit without reclassifying Bloom as difficulty', () => {
    const story: ClinicalCase = {
      id: 'case-room-lithium-toxicity',
      revision: 'case-test-1',
      title: 'Test case',
      topic: 'Drug exposure',
      summary: 'Test fixture',
      practiceCollectionId: 'medications-safety',
      studyTopicId: 'medication-toxicity',
      reviewStatus: 'draft',
      scoringModel: 'equal-decisions-v1',
      progression: 'blooms',
      references: [],
      variants: [
        {
          id: 'v01',
          label: 'First version',
          patient: 'Test patient',
          handoff: 'Test handoff',
          items: [
            {
              id: 'case-q1',
              skill: 'recognize_cues',
              bloomLevel: 'remember',
              format: 'single',
              update: '',
              observations: [],
              prompt: 'Test',
              keyCues: [],
              reasoning: '',
              debrief: '',
              options: [
                { id: 'a', text: 'A', rationale: 'A' },
                { id: 'b', text: 'B', rationale: 'B' },
              ],
              correct: 'a',
            },
            {
              id: 'case-q2',
              skill: 'analyze_cues',
              bloomLevel: 'analyze',
              format: 'matrix',
              update: '',
              observations: [],
              prompt: 'Test',
              keyCues: [],
              reasoning: '',
              debrief: '',
              columns: [
                { id: 'a', text: 'A' },
                { id: 'b', text: 'B' },
              ],
              rows: [
                { id: 'first', text: 'First', correct: 'a', rationale: '' },
                { id: 'second', text: 'Second', correct: 'a', rationale: '' },
              ],
            },
          ],
        },
      ],
    }
    const session = {
      ...newClinicalCaseSession(),
      started: true,
      complete: true,
      index: 1,
      answers: [['b'], ['first:a', 'second:b']],
      selected: ['first:a', 'second:b'],
    }
    const record = clinicalCaseAttempt(
      story,
      session,
      '2026-12-10T12:00:00.000Z'
    )
    expect(attemptRecordSchema.safeParse(record).success).toBe(true)
    expect(record.credit).toEqual({ earned: 0.5, possible: 2 })
    expect(
      record.itemOutcomes!.map((item) => [item.earned, item.possible])
    ).toEqual([
      [0, 1],
      [0.5, 1],
    ])
    expect(record.itemOutcomes![1]).toMatchObject({
      topicId: 'medication-safety',
      bloomLevel: 'analyze',
      level: 'unclassified',
      skill: 'analyze_cues',
    })
  })
})

describe('retained learning evidence', () => {
  it('uses canonical medication topics for practice and related case collections', () => {
    for (const id of [
      'medications-safety',
      'medication-toxicity',
      'reasoning:medication-shift',
    ])
      expect(topicForCollection(id, 'Original title')).toEqual({
        topicId: 'medication-safety',
        topicTitle: 'Medication safety',
      })
    expect(topicForCollection('renal-metabolic', 'Kidney trends')).toEqual({
      topicId: 'renal-metabolic',
      topicTitle: 'Kidney trends',
    })
  })

  it('keeps guided, assisted, familiar and first-recorded checks separate', () => {
    const records = [
      attempt('guided', 1, [outcome()], { mode: 'guided' }),
      attempt('after-guidance', 2, [outcome({ earned: 1 })]),
      attempt('new-independent', 3, [
        outcome({ itemId: 'q2', earned: 0.5, possible: 1 }),
      ]),
      attempt('assisted', 4, [outcome({ itemId: 'q3', assisted: true })]),
      attempt('skipped', 5, [outcome({ itemId: 'q4', skipped: true })]),
    ]
    const evidence = learningEvidence(records)[0]!
    expect(evidence).toMatchObject({
      guidedCount: 2,
      familiarCount: 1,
      independentCount: 1,
      earned: 0.5,
      possible: 1,
      percentage: 50,
      status: 'insufficient',
      recommendationEligible: false,
    })
    expect(evidence.skills).toMatchObject([
      { skill: 'analyze_cues', count: 1, percentage: 50 },
    ])
  })

  it('never promotes a revised or undated previously seen item into unfamiliar evidence', () => {
    const saved = attempt('undated', 1, [outcome({ itemId: 'q2' })], {
      source: 'saved',
      completedAt: null,
    })
    const records = [
      saved,
      attempt('first', 2, [outcome()]),
      attempt('revised', 3, [
        outcome({ revision: 'library-2' }),
        outcome({ itemId: 'q2' }),
      ]),
    ]
    expect(learningEvidence(records)[0]).toMatchObject({
      independentCount: 1,
      familiarCount: 2,
      status: 'insufficient',
    })
  })

  it('deduplicates attempt IDs and input order does not change exposure history', () => {
    const first = attempt('first', 1, [outcome()])
    const second = attempt('second', 2, [outcome({ earned: 1 })])
    expect(learningEvidence([second, first, first])).toEqual(
      learningEvidence([first, second])
    )
    expect(learningEvidence([second, first])[0]).toMatchObject({
      independentCount: 1,
      familiarCount: 1,
    })
  })

  it('does not guess first exposure from UUID order when checks share a timestamp', () => {
    const first = attempt('a', 1, [outcome()])
    const second = attempt('b', 1, [outcome({ earned: 1 })])
    const forward = learningEvidence([first, second])[0]!
    const reversedIds = learningEvidence([
      { ...second, id: 'a' },
      { ...first, id: 'b' },
    ])[0]!
    expect(forward).toEqual(reversedIds)
    expect(forward).toMatchObject({
      independentCount: 0,
      familiarCount: 2,
      status: 'insufficient',
      recommendationEligible: false,
    })
  })

  it('keeps simultaneous guided exposure and checks separate regardless of IDs or date precision', () => {
    const check = attempt('a', 1, [outcome({ earned: 1 })])
    const guided = attempt('b', 1, [outcome()], {
      mode: 'guided',
      completedAt: '2026-12-01T12:00:00Z',
    })
    const forward = learningEvidence([check, guided])[0]!
    const reversedIds = learningEvidence([
      { ...guided, id: 'a' },
      { ...check, id: 'b' },
    ])[0]!
    expect(forward.independentCount).toBe(0)
    expect(forward.familiarCount).toBe(1)
    expect(forward.guidedCount).toBe(1)
    expect(reversedIds).toMatchObject({
      independentCount: 0,
      familiarCount: 1,
      guidedCount: 1,
      status: 'insufficient',
    })
  })

  it('orders actual instants correctly when timestamps use different fractional precision', () => {
    const earlier = attempt('z', 1, [outcome()], {
      mode: 'guided',
      completedAt: '2026-12-01T12:00:00Z',
    })
    const later = attempt('a', 1, [outcome({ earned: 1 })], {
      completedAt: '2026-12-01T12:00:00.500Z',
    })
    expect(learningEvidence([later, earlier])[0]).toMatchObject({
      independentCount: 0,
      familiarCount: 1,
      guidedCount: 1,
      lastPracticedAt: later.completedAt,
    })
  })

  it('keeps related case-stage variants familiar even when item wording and IDs differ', () => {
    const first = attempt(
      'case1',
      1,
      [
        outcome({
          itemId: 'bloom-lithium-v01-analyze-labs',
          bloomLevel: 'analyze',
        }),
      ],
      { kind: 'evolving-case', contentId: 'case-room-lithium-toxicity' }
    )
    const second = attempt(
      'case2',
      2,
      [
        outcome({
          itemId: 'bloom-lithium-v02-analyze-kidney',
          bloomLevel: 'analyze',
        }),
      ],
      { kind: 'evolving-case', contentId: 'case-room-lithium-toxicity' }
    )
    expect(learningEvidence([first, second])[0]).toMatchObject({
      independentCount: 1,
      familiarCount: 1,
    })
  })

  it.each([
    [0, 1, 'improving'],
    [1, 0, 'possible-decline'],
    [0.5, 0.5, 'maintaining'],
  ] as const)(
    'describes a sufficiently sampled matched context: %s -> %s',
    (earlier, recent, status) => {
      const evidence = learningEvidence(pattern(earlier, recent))[0]!
      expect(evidence.status).toBe(status)
      expect(evidence.comparison).toMatchObject({
        earlier: { count: 6, sessions: 2, earned: earlier * 6, possible: 6 },
        recent: { count: 6, sessions: 2, earned: recent * 6, possible: 6 },
      })
      expect(evidence.explanation).toContain('not the entire topic')
    }
  )

  it.each(['level', 'skill', 'revision', 'kind'] as const)(
    'does not pool different %s contexts to manufacture a trend',
    (field) => {
      const records = pattern(0, 1)
      for (const record of records.slice(2)) {
        if (field === 'kind') record.kind = 'evolving-case'
        else
          for (const item of record.itemOutcomes!) {
            if (field === 'level') item.level = 'advanced'
            if (field === 'skill') item.skill = 'take_action'
            if (field === 'revision') item.revision = 'library-2'
          }
      }
      expect(learningEvidence(records)[0]!.status).toBe('insufficient')
    }
  )

  it('does not assign a topic-wide direction when eligible contexts conflict', () => {
    const evidence = learningEvidence([
      ...pattern(0, 1),
      ...pattern(1, 0, 'advanced'),
    ])[0]!
    expect(evidence.status).toBe('insufficient')
    expect(evidence.explanation).toContain('opposite directions')
    expect(evidence.comparison).toBeDefined()
  })

  it('requires mistakes across distinct independent items and sessions for recommended review', () => {
    const one = attempt('one', 1, [outcome(), outcome({ itemId: 'q2' })])
    expect(learningEvidence([one])[0]!.recommendationEligible).toBe(false)
    const repeat = attempt('repeat', 2, [outcome(), outcome({ itemId: 'q2' })])
    expect(learningEvidence([one, repeat])[0]!.recommendationEligible).toBe(
      false
    )
    const distinct = attempt('distinct', 3, [outcome({ itemId: 'q3' })])
    expect(
      learningEvidence([one, repeat, distinct])[0]!.recommendationEligible
    ).toBe(true)
  })
})
