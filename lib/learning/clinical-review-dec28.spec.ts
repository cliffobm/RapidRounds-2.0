import { describe, expect, it } from 'vitest'
import december24 from './archives/practice-2026-12-24.json'
import december26Delta from './archives/practice-2026-12-26.delta.json'
import frozenKidney from './clinical-cases/archive/flagship-kidney-2026-12-17.json'
import { flagshipKidneyTrend } from './clinical-cases/flagship-kidney-trend'
import { resolveClinicalCase } from './case-room'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
  newClinicalCaseSession,
} from './clinical-case-session'
import { type CaseItem, type ClinicalCase } from './clinical-case-types'
import {
  DECEMBER_26_PRACTICE_LIBRARY_REVISION,
  DECEMBER_28_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  practiceLibrary,
  type UnifiedPracticeQuestion,
} from './practice-library'
import { compileQualityBank } from './quality-bank-authoring'
import { december28ClinicalQuestionIds } from './quality-banks/independent-review-dec28'
import {
  practiceAttemptRecord,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from './practice-session'
import { contentRevision } from './sessions'

const frozenReplacements = new Map(
  (december26Delta.replacements as UnifiedPracticeQuestion[]).map((q) => [
    q.id,
    q,
  ])
)
const published = (december24 as UnifiedPracticeQuestion[]).map(
  (q) => frozenReplacements.get(q.id) ?? q
)
const old = (id: string) => published.find((q) => q.id === id)!
const current = (id: string) => practiceLibrary.find((q) => q.id === id)!
const priorKidney = frozenKidney as ClinicalCase
const perfect = (item: CaseItem): string[] =>
  item.format === 'plan'
    ? item.examples[0]!
    : item.format === 'matrix'
      ? item.rows.map((row) => `${row.id}:${row.correct}`)
      : item.format === 'single'
        ? [item.correct]
        : item.correct

describe('bounded December 28 clinical quality revision', () => {
  it('resolves every original December 26 question through a frozen six-item delta and pinned edition hash', () => {
    expect(december26Delta.replacements).toHaveLength(6)
    expect(published).toHaveLength(350)
    expect(`practice-1:${contentRevision(published)}`).toBe(
      'practice-1:d6e5a00'
    )
    expect(DECEMBER_26_PRACTICE_LIBRARY_REVISION).toBe('practice-1:d6e5a00')
    expect(
      published.map((q) =>
        getPracticeQuestion(q.id, DECEMBER_26_PRACTICE_LIBRARY_REVISION)
      )
    ).toEqual(published)
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_26_PRACTICE_LIBRARY_REVISION
    )
  })

  it('changes exactly the ten sampled items while retaining IDs, key positions, intended levels and draft status', () => {
    const bank = compileQualityBank()
    const changed = published
      .map(
        (q) => getPracticeQuestion(q.id, DECEMBER_28_PRACTICE_LIBRARY_REVISION)!
      )
      .filter(
        (q) =>
          published.some((item) => item.id === q.id) &&
          JSON.stringify(q) !== JSON.stringify(old(q.id))
      )
    expect(changed.map((q) => q.id).sort()).toEqual(
      [...december28ClinicalQuestionIds].sort()
    )
    expect(changed).toHaveLength(10)
    for (const q of changed) {
      const canonical = bank.canonical.find(
        (candidate) => candidate.id === q.id
      )!
      expect(q.revision).toBe('2.0:2026-12-28.1')
      expect(q.correct).toEqual(old(q.id).correct)
      expect(q.options.map((o) => o.id)).toEqual(
        old(q.id).options.map((o) => o.id)
      )
      expect(q.level).toBe(old(q.id).level)
      expect(q.collectionId).toBe(old(q.id).collectionId)
      expect(canonical.review_status).toBe('draft')
      expect(canonical.clinical_review).toBeNull()
      expect(canonical.calibration_status).toBe('uncalibrated')
    }
    expect(
      current(
        'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation'
      ).skill
    ).toBe('take_action')
    expect(
      old(
        'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation'
      ).skill
    ).toBe('analyze_cues')
  })

  it('supplies the assay threshold and retains uncertain wake-up onset with direct treatment-guideline references', () => {
    const acs = current('v2-cv-ami-c2')
    expect(acs.context).toContain('32 to 118 ng/L')
    expect(acs.context).toContain(
      'sex-specific 99th-percentile upper reference limit of 14 ng/L'
    )
    expect(
      acs.review?.references?.some((r) =>
        r.url.endsWith('CIR.0000000000001477')
      )
    ).toBe(true)
    const stroke = current(
      'v2-ac-neuro-template-advanced-wake-up-deficit-with-uncertain-onset'
    )
    expect(
      stroke.options.find((o) => stroke.correct.includes(o.id))?.text
    ).toContain('actual onset still uncertain')
    expect(stroke.skill).toBe('analyze_cues')
    expect(old(stroke.id).skill).toBe('generate_solutions')
    expect(
      stroke.review?.references?.some((r) =>
        r.url.endsWith('STR.0000000000000513')
      )
    ).toBe(true)
  })

  it('keeps a paused December 26 practice set and completed outcome on their original wording and skill tags', () => {
    const ids = [
      'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation',
      ...december28ClinicalQuestionIds
        .filter(
          (id) =>
            id !==
            'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation'
        )
        .slice(0, 4),
    ]
    const session: UnifiedPracticeSession = {
      id: 'published-dec26-resume',
      revision: DECEMBER_26_PRACTICE_LIBRARY_REVISION,
      mode: 'check',
      surface: 'practice',
      collectionId: 'all',
      title: 'All topics',
      level: 'all',
      ids,
      index: 1,
      answers: [{ selected: old(ids[0]!).correct[0]!, assisted: false }],
      selected: old(ids[1]!).options[0]!.id,
      assisted: false,
      complete: false,
      startedAt: '2026-12-26T12:00:00.000Z',
      updatedAt: '2026-12-26T12:01:00.000Z',
    }
    expect(readPracticeSessions(JSON.stringify([session]))).toEqual([session])
    const completed = {
      ...session,
      complete: true,
      index: 4,
      answers: ids.map((id) => ({
        selected: old(id).correct[0]!,
        assisted: false,
      })),
    }
    expect(readPracticeSessions(JSON.stringify([completed]))).toEqual([
      completed,
    ])
    const attempt = practiceAttemptRecord(completed, '2026-12-28T12:00:00.000Z')
    expect(attempt.correct).toBe(5)
    expect(attempt.revision).toBe(DECEMBER_26_PRACTICE_LIBRARY_REVISION)
    expect(attempt.itemOutcomes?.[0]?.skill).toBe('analyze_cues')
    expect(getPracticeQuestion(ids[0]!, completed.revision)?.context).toBe(
      old(ids[0]!).context
    )
  })

  it('preserves the complete prior kidney course, checkpoint identity and original grades', () => {
    const resolved = resolveClinicalCase(priorKidney.id, priorKidney.revision)!
    expect(resolved).toEqual(priorKidney)
    expect(clinicalCaseSessionId(resolved)).toBe(
      'ncjmm:case-challenge-kidney-trend:b3e8ea4d'
    )
    expect(clinicalCaseSessionId(flagshipKidneyTrend)).not.toBe(
      clinicalCaseSessionId(resolved)
    )
    for (const path of resolved.variants) {
      const paused = {
        ...newClinicalCaseSession(path.id),
        started: true,
        index: 5,
        answers: path.items.slice(0, 5).map(perfect),
        selected: perfect(path.items[5]!),
      }
      expect(
        clinicalCaseSessionSchema(resolved).safeParse(paused).success
      ).toBe(true)
      const complete = {
        ...paused,
        complete: true,
        index: 11,
        answers: path.items.map(perfect),
        selected: perfect(path.items[11]!),
      }
      const result = clinicalCaseAttempt(
        resolved,
        complete,
        '2026-12-28T12:00:00.000Z'
      )
      expect(result.correct).toBe(12)
      expect(result.credit).toEqual({ earned: 12, possible: 12 })
      expect(result.revision).toBe('2026-12-17.1-flagship')
    }
  })

  it('uses prompt-specific Maya cues and skills without changing Leon or the answer IDs and grading rules', () => {
    expect(flagshipKidneyTrend.revision).toBe('2026-12-28.1-flagship')
    expect(flagshipKidneyTrend.variants[1]).toEqual(priorKidney.variants[1])
    const maya = flagshipKidneyTrend.variants[0]!.items
    expect(maya[3]!.skill).toBe('analyze_cues')
    expect(maya[5]!.skill).toBe('generate_solutions')
    expect(maya[11]!.skill).toBe('generate_solutions')
    expect(priorKidney.variants[0]!.items[3]!.skill).toBe('generate_solutions')
    expect(priorKidney.variants[0]!.items[5]!.skill).toBe(
      'prioritize_hypotheses'
    )
    expect(maya[0]!.keyCues).toHaveLength(2)
    expect(maya[2]!.keyCues.join(' ')).toMatch(/naproxen.*lisinopril/)
    for (const [i, item] of maya.entries()) {
      expect(item.keyCues).not.toEqual(item.observations)
      expect(perfect(item)).toEqual(perfect(priorKidney.variants[0]!.items[i]!))
    }
    const first = maya[0]!
    if (first.format !== 'single') throw Error('Expected initial comparison')
    expect(
      first.options.some((o) => o.text.includes('absence of peaked T waves'))
    ).toBe(false)
  })
})
