import { beforeEach, describe, expect, it } from 'vitest'
import {
  archivedClinicalCases,
  caseRoomCases,
  clinicalCaseHref,
  resolveClinicalCase,
} from './case-room'
import {
  availablePoints,
  caseCredit,
  scoreCaseItem,
  type CaseItem,
} from './clinical-case-types'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  newClinicalCaseSession,
} from './clinical-case-session'
import { learningStoragePrefix, contentRevision } from './sessions'
import { learningStorage, setLearnerScope } from './storage'
import { readProgress } from './progress'
import { attemptRecordSchema, historyKey } from './attempt-history'
import publishedDecember7 from './clinical-cases/archive/bloom-2026-12-07.json'

const perfect = (item: CaseItem): string[] =>
  item.format === 'plan'
    ? item.examples[0]!
    : item.format === 'matrix'
      ? item.rows.map((r) => `${r.id}:${r.correct}`)
      : item.format === 'single'
        ? [item.correct]
        : item.correct
beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})
describe('published revisions and transparent case scores', () => {
  it('freezes every December 7 definition and exact session key', () => {
    // Later archives extend the resolver; they must not change this frozen
    // edition or its original storage keys. Resolve each original identity.
    const december7 = publishedDecember7.map(
      (original) =>
        archivedClinicalCases.find(
          (story) =>
            story.id === original.id && story.revision === original.revision
        )!
    )
    expect(december7).toEqual(publishedDecember7)
    expect(contentRevision(december7)).toBe('52d020ef')
    expect(december7.map(clinicalCaseSessionId)).toEqual([
      'ncjmm:case-room-neuro-deterioration:2f3cc1d3',
      'ncjmm:case-room-sepsis-reassessment:e34b8086',
      'ncjmm:case-room-lithium-toxicity:eb65fd5e',
      'ncjmm:case-room-insulin-safety:697f5c14',
      'ncjmm:case-room-stroke-uncertainty:aa6fb93c',
    ])
    for (const old of archivedClinicalCases) {
      expect(resolveClinicalCase(old.id, old.revision)).toBe(old)
      expect(clinicalCaseSessionId(resolveClinicalCase(old.id)!)).not.toBe(
        clinicalCaseSessionId(old)
      )
      expect(resolveClinicalCase(old.id, 'unknown')).toBeUndefined()
    }
  })
  it('discovers old unfinished work and reopens that exact revision without copying answers into the update', () => {
    const old = archivedClinicalCases[0]!,
      latest = resolveClinicalCase(old.id)!
    const path = old.variants[0]!
    const state = {
      ...newClinicalCaseSession(),
      started: true,
      index: 1,
      answers: [perfect(path.items[0]!)],
      selected: [],
    }
    learningStorage.setItem(
      learningStoragePrefix + clinicalCaseSessionId(old),
      JSON.stringify({ revision: old.revision, state })
    )
    const progress = readProgress()
    expect(progress.unfinished).toContainEqual(
      expect.objectContaining({
        href: clinicalCaseHref(old),
        id: state.attemptId,
      })
    )
    expect(
      learningStorage.getItem(
        learningStoragePrefix + clinicalCaseSessionId(latest)
      )
    ).toBeNull()
  })
  it('keeps archived component scoring and uses equal decision weight only for new revisions', () => {
    const old = archivedClinicalCases[0]!,
      latest = resolveClinicalCase(old.id)!,
      items = latest.variants[0]!.items
    const answers = items.map(perfect)
    const single = items.findIndex((i) => i.format === 'single'),
      matrix = items.findIndex((i) => i.format === 'matrix'),
      plan = items.findIndex((i) => i.format === 'plan')
    expect([single, matrix, plan].every((i) => i >= 0)).toBe(true)
    expect(caseCredit(latest, items, answers)).toEqual({
      earned: 12,
      possible: 12,
    })
    for (const index of [single, matrix, plan]) {
      const wrong = answers.map((a) => [...a])
      wrong[index] = []
      expect(caseCredit(latest, items, wrong)).toEqual({
        earned: 11,
        possible: 12,
      })
    }
    const partial = answers.map((a) => [...a]),
      row = items[matrix]!
    if (row.format !== 'matrix') throw Error('matrix fixture')
    partial[matrix] = row.rows.map(
      (r, i) =>
        `${r.id}:${i === 0 ? row.columns.find((c) => c.id !== r.correct)!.id : r.correct}`
    )
    expect(caseCredit(latest, items, partial).earned).toBeCloseTo(
      11 + scoreCaseItem(row, partial[matrix]!) / availablePoints(row)
    )
    expect(
      caseCredit(
        old,
        old.variants[0]!.items,
        old.variants[0]!.items.map(perfect)
      ).possible
    ).toBeGreaterThan(12)
  })
  it('retains old history credit and adds revision-specific links without rewriting storage', () => {
    const old = archivedClinicalCases[0]!,
      items = old.variants[0]!.items,
      answers = items.map(perfect)
    const state = {
      ...newClinicalCaseSession(),
      started: true,
      index: 11,
      answers,
      selected: answers[11]!,
      complete: true,
    }
    const record = clinicalCaseAttempt(old, state, state.updatedAt)
    const legacy = { ...record, href: `/evolving/${old.id}` }
    learningStorage.setItem(historyKey, JSON.stringify([legacy]))
    const result = readProgress().attempts[0]!
    expect(result.credit).toEqual(record.credit)
    expect(result.href).toBe(clinicalCaseHref(old))
    expect(learningStorage.getItem(historyKey)).toBe(JSON.stringify([legacy]))
    expect(attemptRecordSchema.safeParse(result).success).toBe(true)
  })
  it('records the new scoring model with the same overall credit used on the result screen', () => {
    for (const story of caseRoomCases) {
      const items = story.variants[0]!.items,
        answers = items.map(perfect)
      const state = {
        ...newClinicalCaseSession(),
        started: true,
        index: 11,
        answers,
        selected: answers[11]!,
        complete: true,
      }
      const result = clinicalCaseAttempt(story, state, state.updatedAt)
      expect(result).toMatchObject({
        scoringModel: 'equal-decisions-v1',
        credit: { earned: 12, possible: 12 },
        href: clinicalCaseHref(story),
      })
      expect(attemptRecordSchema.safeParse(result).success).toBe(true)
    }
  })
  it('uses the requested analytical cue roles with the clinically limited meaning of a normal glucose and earlier CT', () => {
    const item = caseRoomCases
      .find((story) => story.id === 'case-room-neuro-deterioration')!
      .variants[0]!.items.find(
        (i) => i.id === 'bloom-neuro-v01-analyze-evidence'
      )!
    expect(item.prompt).toBe(
      'Determine how each finding contributes to clinical judgment regarding an acute neurologic change.'
    )
    if (item.format !== 'matrix') throw Error('Analyze matrix')
    expect(item.columns.map((c) => c.text)).toEqual([
      'Supports current neurologic deterioration',
      'Helps exclude an alternative cause',
      'Provides historical context',
    ])
    expect(item.rows.map((r) => r.correct)).toEqual([
      'focal',
      'mimic',
      'history',
    ])
    expect(item.reasoning).toContain('hypoglycemia')
    expect(item.rows[2]!.rationale).toContain('cannot')
  })
})
