import { describe, expect, it } from 'vitest'
import { practiceExposureId } from './practice-exposure'
import { learningEvidence } from './learning-evidence'
import { practiceCoverage } from './practice-coverage'
import { selectPracticeQuestions } from './practice-selection'
import {
  getPracticeQuestion,
  PRACTICE_LIBRARY_REVISION,
  practicePool,
} from './practice-library'
import type { AttemptRecord } from './attempt-history'

const oldId = 'v2-renal-c-ketones'
const relatedId = 'v2-progress-renal-dka-glucose-before-ketones'
function record(
  id: string,
  day: number,
  ids: string[],
  guided = false
): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'renal-metabolic',
    title: 'Renal/metabolic trends',
    revision: PRACTICE_LIBRARY_REVISION,
    level: 'mixed',
    mode: guided ? 'guided' : 'check',
    variant: '',
    correct: ids.length,
    answered: ids.length,
    skipped: 0,
    assisted: 0,
    completedAt: `2026-12-${day + 20}T12:00:00.000Z`,
    source: 'tracked',
    href: '/practice',
    skills: [],
    itemOutcomes: ids.map((itemId) => {
      const question = getPracticeQuestion(itemId)!
      return {
        itemId,
        revision: PRACTICE_LIBRARY_REVISION,
        topicId: 'renal-metabolic',
        topicTitle: 'Renal/metabolic trends',
        skill: question.skill,
        level: question.level,
        earned: 1,
        possible: 1,
        skipped: false,
        assisted: false,
      }
    }),
  }
}

describe('conservative clinical-problem exposure identities', () => {
  it('does not turn a related teaching problem into fresh evidence through a new item ID', () => {
    expect(practiceExposureId(relatedId)).toBe(practiceExposureId(oldId))
    const evidence = learningEvidence([
      record('prior-guided', 1, [oldId], true),
      record('related-independent', 2, [relatedId]),
    ])[0]!
    expect(evidence).toMatchObject({
      independentCount: 0,
      familiarCount: 1,
      guidedCount: 1,
      status: 'insufficient',
    })
    // The raw item record and its grade remain present; only the claim of an
    // unfamiliar decision is withheld.
    expect(record('related-independent', 2, [relatedId]).correct).toBe(1)
  })

  it('counts at most one unfamiliar practice decision per related problem inside one attempt', () => {
    expect(
      learningEvidence([record('same-attempt', 1, [oldId, relatedId])])[0]
    ).toMatchObject({ independentCount: 1, familiarCount: 1 })
  })

  it('treats a viewed-but-skipped sibling as prior exposure within the same set', () => {
    const attempt = record('skipped-sibling', 1, [oldId, relatedId])
    attempt.itemOutcomes![0]!.skipped = true
    attempt.itemOutcomes![0]!.earned = 0
    expect(learningEvidence([attempt])[0]).toMatchObject({
      independentCount: 0,
      familiarCount: 1,
    })
  })

  it('cannot turn nine clinical problems into an eligible ten-question context', () => {
    const base = getPracticeQuestion(oldId)!
    const questions = [
      oldId,
      relatedId,
      ...Array.from({ length: 8 }, (_, i) => `independent-${i}`),
    ].map((id) => ({
      ...base,
      id,
      level: 'challenge' as const,
      skill: 'analyze_cues' as const,
    }))
    const context = practiceCoverage(questions, PRACTICE_LIBRARY_REVISION)
      .contexts[0]!
    expect(context.questionIds).toHaveLength(10)
    expect(context.distinctProblemCount).toBe(9)
    expect(context.eligible).toBe(false)
  })

  it('prioritizes different unfamiliar problems over related wording in selection', () => {
    const other = practicePool('renal-metabolic')
      .filter(
        (q) =>
          ![oldId, relatedId].includes(q.id) &&
          practiceExposureId(q.id) === q.id
      )
      .slice(0, 5)
    const pool = [
      getPracticeQuestion(oldId)!,
      getPracticeQuestion(relatedId)!,
      ...other,
    ]
    const selected = selectPracticeQuestions(pool, 5, 42, [
      { ids: [oldId], at: '2026-12-20T12:00:00.000Z' },
    ])
    expect(selected.sort()).toEqual(other.map((q) => q.id).sort())
    const first = selectPracticeQuestions(pool, 5, 42, [])
    expect(new Set(first.map(practiceExposureId)).size).toBe(5)
  })
})
