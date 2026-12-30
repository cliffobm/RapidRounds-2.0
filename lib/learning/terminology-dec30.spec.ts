import { describe, expect, it } from 'vitest'
import {
  DECEMBER_28_PRACTICE_LIBRARY_REVISION,
  DECEMBER_29_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  practiceLibrary,
} from './practice-library'
import december29 from './archives/practice-2026-12-29.delta.json'
import {
  december30LanguageQuestionIds,
  DECEMBER_30_LANGUAGE_REVISION,
} from './quality-banks/terminology-dec30'
import {
  december30BankTerminologyIds,
  DECEMBER_30_BANK_TERMINOLOGY_REVISION,
} from './quality-banks/terminology-bank-dec30'
import { contentRevision } from './sessions'
import {
  practiceAttemptRecord,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from './practice-session'

const revisedIds = new Set([
  ...december30LanguageQuestionIds,
  ...december30BankTerminologyIds,
])
const prior = practiceLibrary.map(
  (q) => getPracticeQuestion(q.id, DECEMBER_29_PRACTICE_LIBRARY_REVISION)!
)

describe('December 30 terminology revision and historical continuity', () => {
  it('restores every published definition under the exact 475-item edition hash', () => {
    expect(december29.baseRevision).toBe(DECEMBER_28_PRACTICE_LIBRARY_REVISION)
    expect(december29.replacements).toEqual([])
    expect(december29.additions).toHaveLength(125)
    expect(prior).toHaveLength(475)
    expect(prior.every(Boolean)).toBe(true)
    expect(`practice-1:${contentRevision(prior)}`).toBe('practice-1:486ed7fc')
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_29_PRACTICE_LIBRARY_REVISION
    )
    const changed = practiceLibrary.filter(
      (q, i) => JSON.stringify(q) !== JSON.stringify(prior[i])
    )
    expect(changed.map((q) => q.id).sort()).toEqual([...revisedIds].sort())
    for (const q of changed) {
      const old = getPracticeQuestion(
        q.id,
        DECEMBER_29_PRACTICE_LIBRARY_REVISION
      )!
      expect(q.revision).toBe(
        `2.0:${
          december30BankTerminologyIds.includes(q.id)
            ? DECEMBER_30_BANK_TERMINOLOGY_REVISION
            : DECEMBER_30_LANGUAGE_REVISION
        }`
      )
      expect(q.correct).toEqual(old.correct)
      expect(q.options.map((o) => o.id)).toEqual(old.options.map((o) => o.id))
      expect([q.level, q.skill, q.collectionId]).toEqual([
        old.level,
        old.skill,
        old.collectionId,
      ])
    }
  })

  it('keeps an interrupted and completed old set on its original questions and score', () => {
    const ids = [
      ...december30LanguageQuestionIds,
      ...december30BankTerminologyIds.slice(0, 2),
    ]
    expect(ids).toHaveLength(5)
    const old = (id: string) =>
      getPracticeQuestion(id, DECEMBER_29_PRACTICE_LIBRARY_REVISION)!
    const session: UnifiedPracticeSession = {
      id: 'dec29-language-resume',
      revision: DECEMBER_29_PRACTICE_LIBRARY_REVISION,
      mode: 'check',
      surface: 'practice',
      collectionId: 'all',
      title: 'All topics',
      level: 'all',
      ids,
      index: 1,
      answers: [{ selected: old(ids[0]!).correct[0]!, assisted: false }],
      selected: old(ids[1]!).correct[0]!,
      assisted: false,
      complete: false,
      startedAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:01:00.000Z',
    }
    expect(readPracticeSessions(JSON.stringify([session]))).toEqual([session])
    const completed = {
      ...session,
      index: 4,
      complete: true,
      answers: ids.map((id) => ({
        selected: old(id).correct[0]!,
        assisted: false,
      })),
    }
    expect(readPracticeSessions(JSON.stringify([completed]))).toEqual([
      completed,
    ])
    expect(practiceAttemptRecord(completed)).toMatchObject({
      correct: 5,
      answered: 5,
      revision: DECEMBER_29_PRACTICE_LIBRARY_REVISION,
    })
    expect(old(ids[0]!).context).toContain('room-air saturation')
    expect(getPracticeQuestion(ids[0]!)!.context).toContain(
      'without supplemental oxygen'
    )
  })
})
