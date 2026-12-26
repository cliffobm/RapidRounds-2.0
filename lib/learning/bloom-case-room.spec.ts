import { beforeEach, describe, expect, it } from 'vitest'
import { bloomStages } from './blooms-taxonomy'
import { caseRoomCases, allClinicalCases, clinicalCaseHref } from './case-room'
import { clinicalCases } from './clinical-cases'
import {
  availablePoints,
  completeCaseAnswer,
  planCriteria,
  scoreCaseItem,
  validCaseSelection,
  type CaseItem,
  type ClinicalCase,
  type PlanCaseItem,
} from './clinical-case-types'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
  newClinicalCaseSession,
  type ClinicalCaseSession,
} from './clinical-case-session'
import {
  attemptRecordSchema,
  historyKey,
  isLearningHref,
  readAttempts,
  recordAttempt,
} from './attempt-history'
import { learningStoragePrefix, contentRevision, readSession } from './sessions'
import { learnerStorage, learningStorage, setLearnerScope } from './storage'
import { readProgress } from './progress'
import { pillars } from './pillars'

const now = '2026-12-07T18:00:00.000Z'
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
const slotAnswer = (slot: string, option: string) => `${slot}:${option}`

function perfect(item: CaseItem): string[] {
  if (item.format === 'plan') return [...item.examples[0]!]
  if (item.format === 'matrix')
    return item.rows.map((row) => `${row.id}:${row.correct}`)
  return item.format === 'single' ? [item.correct] : [...item.correct]
}

function completed(
  story: ClinicalCase,
  variantId: 'v01' | 'v02' = 'v01',
  mode: 'guided' | 'check' = 'check'
): ClinicalCaseSession {
  const path = story.variants.find((v) => v.id === variantId)!
  const answers = path.items.map(perfect)
  return {
    ...newClinicalCaseSession(variantId),
    mode,
    started: true,
    index: path.items.length - 1,
    answers,
    selected: [...answers.at(-1)!],
    complete: true,
    updatedAt: now,
  }
}

const keyFor = (story: ClinicalCase) =>
  learningStoragePrefix + clinicalCaseSessionId(story)
const envelope = (story: ClinicalCase, state: ClinicalCaseSession) =>
  JSON.stringify({ revision: story.revision, state })

function combinations<T>(sets: T[][]): T[][] {
  return sets.reduce<T[][]>(
    (current, values) =>
      current.flatMap((set) => values.map((v) => [...set, v])),
    [[]]
  )
}

// The two individually acceptable actions require different monitoring and
// contingency partners. A filled plan is not automatically a coherent plan.
const planFixture: PlanCaseItem = {
  id: 'test-plan-construction',
  bloomLevel: 'create',
  objective: 'Build a coherent action, monitoring and contingency plan.',
  skill: 'generate_solutions',
  format: 'plan',
  update: 'The patient is being reassessed after the initial team response.',
  observations: ['Two context-appropriate pathways remain available.'],
  prompt: 'Assemble an action, monitoring and contingency plan.',
  keyCues: ['The monitoring must correspond to the selected action.'],
  reasoning: 'Each component and the relationships between components matter.',
  debrief:
    'Construct the whole plan, then check whether its parts work together.',
  slots: [
    {
      id: 'action',
      label: 'Action',
      options: [
        {
          id: 'a1',
          text: 'Action one',
          rationale: 'Action one fits pathway one.',
        },
        {
          id: 'a2',
          text: 'Action two',
          rationale: 'Action two fits pathway two.',
        },
        {
          id: 'ax',
          text: 'Unsuited action',
          rationale: 'This action misses the current problem.',
        },
      ],
      accepted: ['a1', 'a2'],
      rationale: 'Choose an action that addresses the current problem.',
    },
    {
      id: 'monitor',
      label: 'Monitoring',
      options: [
        {
          id: 'm1',
          text: 'Monitor one',
          rationale: 'Monitor one follows action one.',
        },
        {
          id: 'm2',
          text: 'Monitor two',
          rationale: 'Monitor two follows action two.',
        },
        {
          id: 'mx',
          text: 'Unsuited monitoring',
          rationale: 'This monitoring does not assess the response.',
        },
      ],
      accepted: ['m1', 'm2'],
      rationale: 'Assess a response that is relevant to the chosen action.',
    },
    {
      id: 'contingency',
      label: 'Contingency',
      options: [
        {
          id: 'e1',
          text: 'Escalation one',
          rationale: 'Escalation one responds to monitoring one.',
        },
        {
          id: 'e2',
          text: 'Escalation two',
          rationale: 'Escalation two responds to monitoring two.',
        },
        {
          id: 'ex',
          text: 'Unsuited escalation',
          rationale: 'This contingency misses a concerning response.',
        },
      ],
      accepted: ['e1', 'e2'],
      rationale: 'Tie the next response to the findings being monitored.',
    },
  ],
  links: [
    {
      id: 'action-monitor',
      label: 'Action and monitoring fit',
      leftSlot: 'action',
      rightSlot: 'monitor',
      pairs: [
        ['a1', 'm1'],
        ['a2', 'm2'],
      ],
      rationale: 'The action and monitoring must belong to the same pathway.',
    },
    {
      id: 'monitor-escalation',
      label: 'Monitoring and contingency fit',
      leftSlot: 'monitor',
      rightSlot: 'contingency',
      pairs: [
        ['m1', 'e1'],
        ['m2', 'e2'],
      ],
      rationale: 'The contingency must respond to the monitored findings.',
    },
  ],
  examples: [
    ['action:a1', 'monitor:m1', 'contingency:e1'],
    ['action:a2', 'monitor:m2', 'contingency:e2'],
  ],
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})

describe('Bloom clinical case-room authoring contract', () => {
  it('covers remaining topics with separately identified families without repointing the original four case identities or definitions', () => {
    expect(contentRevision(clinicalCases)).toBe('2ec5bc2e')
    expect(clinicalCases.map((c) => c.id)).toEqual([
      'neuro-deterioration',
      'sepsis-reassessment',
      'lithium-toxicity',
      'insulin-safety',
    ])
    expect(caseRoomCases).toHaveLength(19)
    expect(allClinicalCases).toHaveLength(23)
    expect(new Set(allClinicalCases.map((c) => c.id)).size).toBe(23)
    expect(
      caseRoomCases
        .map((c) => c.sourceCaseId)
        .filter((id): id is string => Boolean(id))
        .sort()
    ).toEqual(
      [
        'neuro-deterioration',
        'sepsis-reassessment',
        'lithium-toxicity',
        'insulin-safety',
        'fever-neuro',
        'pancreas-balance',
        'skin-systemic',
        'leg-to-lung',
        'abdomen-turn',
        'nutrition-context',
        'medication-shift',
        'kidney-trend',
        'tavr',
        'chest-pain',
        'respiratory-change',
        'fluid-loss',
      ].sort()
    )
    for (const story of caseRoomCases) {
      if (story.sourceCaseId) {
        expect(story.id).toBe(`case-room-${story.sourceCaseId}`)
        expect(story.revision).not.toBe(
          clinicalCases.find((c) => c.id === story.sourceCaseId)?.revision
        )
      } else
        expect([
          'case-room-stroke-uncertainty',
          'case-challenge-kidney-trend',
          'case-challenge-breathing-change',
        ]).toContain(story.id)
      expect(story.progression).toBe('blooms')
      expect(story.reviewStatus).toBe('draft')
      expect(allClinicalCases.find((c) => c.id === story.id)).toBe(story)
      expect(isLearningHref(`/evolving/${story.id}`)).toBe(true)
    }
    for (const original of clinicalCases)
      expect(allClinicalCases.find((c) => c.id === original.id)).toBe(original)
  })

  it('provides two distinct questions at every ordered Bloom stage and independently covers all six NCJMM skills in each course', () => {
    let count = 0
    const ids = new Set<string>()
    const stems = new Set<string>()
    for (const story of caseRoomCases) {
      expect(story.variants.map((v) => v.id)).toEqual(['v01', 'v02'])
      expect(story.variants[0]!.handoff).not.toBe(story.variants[1]!.handoff)
      expect(story.references.length).toBeGreaterThan(0)
      for (const reference of story.references)
        expect(new URL(reference.url).protocol).toBe('https:')
      for (const variant of story.variants) {
        expect(variant.items).toHaveLength(12)
        expect(variant.items.map((i) => i.bloomLevel)).toEqual(
          bloomStages.flatMap((stage) => [stage.id, stage.id])
        )
        expect(new Set(variant.items.map((i) => i.skill))).toEqual(
          new Set(pillars.map((p) => p.id))
        )
        expect(
          bloomStages.some(
            (stage) =>
              new Set(
                variant.items
                  .filter((i) => i.bloomLevel === stage.id)
                  .map((i) => i.skill)
              ).size > 1
          )
        ).toBe(true)
        for (const item of variant.items) {
          expect(ids.has(item.id), item.id).toBe(false)
          ids.add(item.id)
          const stem = normalize(
            `${variant.handoff} ${item.update} ${item.observations.join(' ')} ${item.prompt}`
          )
          expect(stems.has(stem), item.id).toBe(false)
          stems.add(stem)
          expect(item.objective?.length, item.id).toBeGreaterThan(20)
          expect(item.observations.length, item.id).toBeGreaterThan(0)
          expect(item.keyCues.length, item.id).toBeGreaterThan(0)
          expect(item.reasoning.length, item.id).toBeGreaterThan(60)
          expect(item.debrief.length, item.id).toBeGreaterThan(40)
          expect(item.prompt).not.toMatch(
            /scripted teaching update|teaching answers matched/i
          )
          expect(completeCaseAnswer(item, perfect(item)), item.id).toBe(true)
          expect(scoreCaseItem(item, perfect(item)), item.id).toBe(
            availablePoints(item)
          )
          if (item.bloomLevel === 'create') expect(item.format).toBe('plan')
          else expect(item.format).not.toBe('plan')
          if (item.format === 'matrix') {
            expect(new Set(item.rows.map((r) => r.id)).size).toBe(
              item.rows.length
            )
            expect(new Set(item.columns.map((c) => c.id)).size).toBe(
              item.columns.length
            )
            for (const row of item.rows) {
              expect(item.columns.some((c) => c.id === row.correct)).toBe(true)
              expect(row.rationale.length).toBeGreaterThan(40)
            }
          } else if (item.format !== 'plan') {
            expect(new Set(item.options.map((o) => o.id)).size).toBe(
              item.options.length
            )
            expect(
              new Set(item.options.map((o) => normalize(o.text))).size
            ).toBe(item.options.length)
            for (const option of item.options)
              expect(option.rationale.length).toBeGreaterThan(40)
          }
          count += 1
        }
      }
    }
    expect(count).toBe(456)
    expect(ids.size).toBe(456)
    expect(stems.size).toBe(456)
  })

  it('makes every Create item construct a coherent artifact with multiple valid examples and patient-specific rubric checks', () => {
    const plans = caseRoomCases
      .flatMap((s) => s.variants.flatMap((v) => v.items))
      .filter((item): item is PlanCaseItem => item.format === 'plan')
    expect(plans).toHaveLength(76)
    for (const item of plans) {
      expect(item.slots.length, item.id).toBeGreaterThanOrEqual(3)
      expect(new Set(item.slots.map((s) => s.id)).size).toBe(item.slots.length)
      // Independent clinical parts need no extra link criterion. Links are
      // reserved for an actual conditional relationship, not duplicate credit.
      expect(item.examples.length, item.id).toBeGreaterThanOrEqual(2)
      expect(
        new Set(item.examples.map((e) => [...e].sort().join('|'))).size
      ).toBe(item.examples.length)
      for (const slot of item.slots) {
        expect(new Set(slot.options.map((o) => o.id)).size).toBe(
          slot.options.length
        )
        expect(slot.accepted.length).toBeGreaterThan(0)
        expect(
          slot.accepted.every((id) => slot.options.some((o) => o.id === id))
        ).toBe(true)
        expect(slot.rationale.length).toBeGreaterThan(40)
        for (const option of slot.options)
          expect(option.rationale.length).toBeGreaterThan(40)
      }
      for (const link of item.links) {
        const left = item.slots.find((s) => s.id === link.leftSlot)!
        const right = item.slots.find((s) => s.id === link.rightSlot)!
        expect(left, `${item.id}: ${link.id} left slot`).toBeDefined()
        expect(right, `${item.id}: ${link.id} right slot`).toBeDefined()
        expect(left.id).not.toBe(right.id)
        expect(link.pairs.length).toBeGreaterThan(0)
        for (const [a, b] of link.pairs) {
          expect(left.accepted.includes(a)).toBe(true)
          expect(right.accepted.includes(b)).toBe(true)
        }
        expect(link.rationale.length).toBeGreaterThan(40)
      }
      for (const example of item.examples) {
        expect(completeCaseAnswer(item, example), item.id).toBe(true)
        expect(scoreCaseItem(item, example), item.id).toBe(
          availablePoints(item)
        )
        expect(planCriteria(item, example).every((c) => c.earned === 1)).toBe(
          true
        )
      }
      const acceptedCombinations = combinations(
        item.slots.map((slot) =>
          slot.accepted.map((id) => slotAnswer(slot.id, id))
        )
      )
      const incompatible = acceptedCombinations.find(
        (answer) => scoreCaseItem(item, answer) < availablePoints(item)
      )
      if (!incompatible) {
        // Equivalent clinically sound components may combine freely. A rubric
        // must not invent a penalty merely to enforce one example's phrasing.
        for (const answer of acceptedCombinations) {
          expect(completeCaseAnswer(item, answer)).toBe(true)
          expect(scoreCaseItem(item, answer)).toBe(availablePoints(item))
        }
        continue
      }
      expect(
        incompatible,
        `${item.id}: an accepted component mix must still need coherence checking`
      ).toBeDefined()
      expect(completeCaseAnswer(item, incompatible!)).toBe(true)
      const feedback = planCriteria(item, incompatible!)
      expect(feedback).toHaveLength(item.slots.length + item.links.length)
      expect(feedback.some((c) => c.earned === 0)).toBe(true)
      expect(feedback.every((c) => c.feedback.length > 0)).toBe(true)
    }
  })
})

describe('supported plan construction scoring and selection', () => {
  it('varies authored option positions so repeated Create items cannot be solved by selecting the first choices', () => {
    const patterns = new Set<string>()
    const examplePositions = new Set<string>()
    const plans: PlanCaseItem[] = []
    for (const story of caseRoomCases) {
      const familyPlans = story.variants
        .flatMap((variant) => variant.items)
        .filter((item): item is PlanCaseItem => item.format === 'plan')
      plans.push(...familyPlans)
      const familyPatterns = new Set<string>()
      for (const item of familyPlans) {
        for (const slot of item.slots) {
          const positions = slot.accepted
            .map((id) => slot.options.findIndex((option) => option.id === id))
            .sort()
            .join(',')
          patterns.add(positions)
          familyPatterns.add(positions)
        }
        for (const example of item.examples)
          examplePositions.add(
            item.slots
              .map((slot) =>
                slot.options.findIndex((option) =>
                  example.includes(`${slot.id}:${option.id}`)
                )
              )
              .join(',')
          )
      }
      expect(familyPatterns.size, story.id).toBeGreaterThan(1)
      expect(
        familyPlans.every(
          (item) =>
            scoreCaseItem(
              item,
              item.slots.map((slot) => `${slot.id}:${slot.options[0]!.id}`)
            ) === availablePoints(item)
        ),
        `${story.id}: always choosing the first option must not solve every plan`
      ).toBe(false)
    }
    expect(plans).toHaveLength(76)
    expect(patterns.size).toBeGreaterThan(1)
    expect(examplePositions.size).toBeGreaterThan(1)
  })

  it('awards full credit to distinct coherent plans, and partial credit to individually appropriate but incompatible parts', () => {
    expect(availablePoints(planFixture)).toBe(5)
    for (const example of planFixture.examples) {
      expect(validCaseSelection(planFixture, example)).toBe(true)
      expect(completeCaseAnswer(planFixture, example)).toBe(true)
      expect(scoreCaseItem(planFixture, example)).toBe(5)
    }
    const inconsistent = ['action:a1', 'monitor:m2', 'contingency:e2']
    expect(completeCaseAnswer(planFixture, inconsistent)).toBe(true)
    expect(scoreCaseItem(planFixture, inconsistent)).toBe(4)
    expect(
      planCriteria(planFixture, inconsistent)
        .filter((c) => c.earned === 0)
        .map((c) => c.label)
    ).toEqual(['Action and monitoring fit'])
    expect(
      scoreCaseItem(planFixture, ['action:ax', 'monitor:m1', 'contingency:e1'])
    ).toBe(3)
  })

  it('retains a legitimate unfinished plan while rejecting duplicate, unknown, and wrong-slot selections', () => {
    const partial = ['action:a2', 'monitor:m2']
    expect(validCaseSelection(planFixture, partial)).toBe(true)
    expect(completeCaseAnswer(planFixture, partial)).toBe(false)
    expect(scoreCaseItem(planFixture, partial)).toBe(0)
    for (const answer of [
      ['action:a1', 'action:a1', 'monitor:m1', 'contingency:e1'],
      ['action:a1', 'action:a2', 'contingency:e1'],
      ['action:unknown', 'monitor:m1', 'contingency:e1'],
      ['action:m1', 'monitor:m1', 'contingency:e1'],
      ['unknown:a1', 'monitor:m1', 'contingency:e1'],
    ]) {
      expect(validCaseSelection(planFixture, answer)).toBe(false)
      expect(completeCaseAnswer(planFixture, answer)).toBe(false)
      expect(scoreCaseItem(planFixture, answer)).toBe(0)
    }
  })
})

describe('twelve-question case sessions and Progress', () => {
  it('restores all stage boundaries and both partial plan drafts against the exact case revision', () => {
    for (const story of caseRoomCases)
      for (const path of story.variants)
        for (const index of [0, 2, 4, 6, 8, 10, 11]) {
          const item = path.items[index]!
          const selected =
            item.format === 'plan' ? perfect(item).slice(0, 2) : []
          const state: ClinicalCaseSession = {
            ...newClinicalCaseSession(path.id),
            started: true,
            index,
            answers: path.items.slice(0, index).map(perfect),
            selected,
            updatedAt: now,
          }
          learningStorage.setItem(keyFor(story), envelope(story, state))
          expect(
            readSession(
              learningStorage.getItem(keyFor(story)),
              story.revision,
              clinicalCaseSessionSchema(story)
            ),
            `${story.id}/${path.id}/${index}`
          ).toEqual(state)
          expect(
            readSession(
              envelope(story, state),
              `${story.revision}-changed`,
              clinicalCaseSessionSchema(story)
            )
          ).toBeNull()
        }
  })

  it('accepts a committed guided Create checkpoint, rejects changed feedback answers, and requires independent answers to advance', () => {
    const story = caseRoomCases[0]!
    const path = story.variants[0]!
    const answer = perfect(path.items[10]!)
    const state: ClinicalCaseSession = {
      ...newClinicalCaseSession(),
      started: true,
      mode: 'guided',
      index: 10,
      answers: path.items.slice(0, 11).map(perfect),
      selected: answer,
    }
    const schema = clinicalCaseSessionSchema(story)
    expect(schema.safeParse(state).success).toBe(true)
    expect(schema.safeParse({ ...state, mode: 'check' }).success).toBe(false)
    expect(
      schema.safeParse({ ...state, selected: answer.slice(0, 1) }).success
    ).toBe(false)
    expect(
      schema.safeParse({ ...state, mode: 'check', index: 11, selected: [] })
        .success
    ).toBe(true)
  })

  it('records twelve responses and aggregates repeated NCJMM skills into at most six valid history entries', () => {
    for (const story of caseRoomCases)
      for (const path of story.variants) {
        const session = completed(story, path.id)
        expect(
          clinicalCaseSessionSchema(story).safeParse(session).success
        ).toBe(true)
        const result = clinicalCaseAttempt(story, session, now)
        const possible = 12
        expect(result).toMatchObject({
          contentId: story.id,
          revision: story.revision,
          variantId: path.id,
          level: 'mixed',
          correct: 12,
          answered: 12,
          assisted: 0,
          credit: { earned: possible, possible },
          href: clinicalCaseHref(story),
        })
        expect(result.responses).toHaveLength(12)
        expect(result.skills.length).toBeLessThanOrEqual(6)
        expect(new Set(result.skills.map((s) => s.skill)).size).toBe(
          result.skills.length
        )
        expect(result.skills.reduce((sum, s) => sum + s.answered, 0)).toBe(12)
        expect(result.skills.reduce((sum, s) => sum + s.correct, 0)).toBe(12)
        expect(attemptRecordSchema.safeParse(result).success).toBe(true)
        expect(recordAttempt(result)).toBe(true)
        expect(recordAttempt(result)).toBe(true)
        learningStorage.setItem(keyFor(story), envelope(story, session))
      }
    expect(readAttempts(learningStorage.getItem(historyKey))).toHaveLength(
      caseRoomCases.length * 2
    )
    expect(
      readProgress().attempts.filter((a) =>
        caseRoomCases.some((c) => c.id === a.contentId)
      )
    ).toHaveLength(caseRoomCases.length * 2)
  })

  it('counts guided assistance for all twelve decisions and retains partial plan credit rather than marking the whole plan correct', () => {
    const story = caseRoomCases.find(
      (story) => story.id === 'case-room-neuro-deterioration'
    )!
    const session = completed(story, 'v01', 'guided')
    const path = story.variants[0]!
    const plan = path.items[11]! as PlanCaseItem
    expect(plan.format).toBe('plan')
    const incompleteFit = combinations(
      plan.slots.map((slot) =>
        slot.accepted.map((id) => slotAnswer(slot.id, id))
      )
    ).find((answer) => scoreCaseItem(plan, answer) < availablePoints(plan))!
    session.answers[11] = incompleteFit
    session.selected = [...incompleteFit]
    const result = clinicalCaseAttempt(story, session, now)
    expect(result.assisted).toBe(12)
    expect(result.answered).toBe(12)
    expect(result.correct).toBe(11)
    expect(result.skills.reduce((sum, s) => sum + s.correct, 0)).toBe(11)
    expect(result.credit!.earned).toBeLessThan(result.credit!.possible)
    expect(result.credit!.earned).toBeGreaterThan(0)
    expect(result.responses!.every((r) => r.assisted)).toBe(true)
    expect(attemptRecordSchema.safeParse(result).success).toBe(true)
  })

  it('rejects false completion, extra responses, and forged plan selections without destroying a neighboring valid session', () => {
    const story = caseRoomCases[0]!
    const valid = completed(story)
    const schema = clinicalCaseSessionSchema(story)
    for (const state of [
      { ...valid, index: 12 },
      { ...valid, answers: valid.answers.slice(0, 11) },
      { ...valid, answers: [...valid.answers, valid.answers[0]!] },
      { ...valid, selected: ['unknown:option'] },
      { ...valid, index: 5, complete: true },
    ])
      expect(schema.safeParse(state).success).toBe(false)
    expect(readSession(envelope(story, valid), story.revision, schema)).toEqual(
      valid
    )
    const unfinished = {
      ...valid,
      answers: valid.answers.slice(0, 10),
      index: 10,
      selected: [],
      complete: false,
    }
    expect(() => clinicalCaseAttempt(story, unfinished, now)).toThrow()
  })

  it('keeps original six-question cases resumable alongside new twelve-question cases in the same learner scope', () => {
    setLearnerScope('bloom-tester-a')
    const original = clinicalCases[0]!
    const room = caseRoomCases.find((c) => c.sourceCaseId === original.id)!
    expect(clinicalCaseSessionId(original)).not.toBe(
      clinicalCaseSessionId(room)
    )
    const oldPath = original.variants[0]!
    const oldSession: ClinicalCaseSession = {
      ...newClinicalCaseSession(),
      started: true,
      index: 1,
      answers: [perfect(oldPath.items[0]!)],
      selected: [perfect(oldPath.items[1]!)[0]!],
      updatedAt: now,
    }
    const roomPath = room.variants[0]!
    const roomSession: ClinicalCaseSession = {
      ...newClinicalCaseSession(),
      started: true,
      index: 10,
      answers: roomPath.items.slice(0, 10).map(perfect),
      selected: perfect(roomPath.items[10]!).slice(0, 1),
      updatedAt: now,
    }
    learningStorage.setItem(keyFor(original), envelope(original, oldSession))
    learningStorage.setItem(keyFor(room), envelope(room, roomSession))
    const progress = readProgress()
    expect(progress.unfinished).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ href: clinicalCaseHref(original) }),
        expect.objectContaining({ href: clinicalCaseHref(room) }),
      ])
    )
    expect(
      readSession(
        learningStorage.getItem(keyFor(original)),
        original.revision,
        clinicalCaseSessionSchema(original)
      )
    ).toEqual(oldSession)
    const oldResult = clinicalCaseAttempt(original, completed(original), now)
    expect(oldResult).toMatchObject({
      answered: 6,
      correct: 6,
      level: 'challenge',
    })
    expect(attemptRecordSchema.safeParse(oldResult).success).toBe(true)
    expect(learnerStorage('bloom-tester-b').getItem(keyFor(room))).toBeNull()
    setLearnerScope(null)
    expect(learningStorage.getItem(keyFor(room))).toBeNull()
  })
})
