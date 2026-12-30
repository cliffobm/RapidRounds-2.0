import { describe, expect, it } from 'vitest'
import { learningEvidence, learningEvidenceRules } from './learning-evidence'
import { practiceCoverage } from './practice-coverage'
import {
  practiceLibrary,
  PRACTICE_LIBRARY_REVISION,
  DECEMBER_28_PRACTICE_LIBRARY_REVISION,
  DECEMBER_29_PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
} from './practice-library'
import {
  createPracticeSession,
  practiceAttemptRecord,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from './practice-session'
import type { AttemptRecord } from './attempt-history'
import december21 from './archives/practice-2026-12-21.json'
import december24 from './archives/practice-2026-12-24.delta.json'
import december26 from './archives/practice-2026-12-26.delta.json'
import december28 from './archives/practice-2026-12-28.delta.json'
import { contentRevision } from './sessions'

const targets = [
  ['medications-safety', 'medication-safety'],
  ['renal-metabolic', 'renal-metabolic'],
  ['cardiorespiratory-deterioration', 'cardiorespiratory-deterioration'],
] as const
const contexts = [
  ['challenge', 'analyze_cues'],
  ['advanced', 'evaluate_outcomes'],
] as const

function fourSessions(
  collectionId: string,
  level: 'challenge' | 'advanced',
  skill: 'analyze_cues' | 'evaluate_outcomes',
  pattern: 'improving' | 'maintaining' | 'declining' = 'improving'
) {
  const sessions: UnifiedPracticeSession[] = []
  const attempts: AttemptRecord[] = []
  for (let day = 1; day <= 4; day++) {
    const session = createPracticeSession({
      collectionId,
      level,
      skill,
      mode: 'check',
      count: 5,
      id: `dec29-${collectionId}-${level}-${day}`,
      now: `2026-12-${day + 20}T12:00:00.000Z`,
      previousSessions: sessions,
      previousAttempts: attempts,
    })!
    expect(session).not.toBeNull()
    const right =
      pattern === 'maintaining' ||
      (pattern === 'improving' ? day > 2 : day <= 2)
    session.answers = session.ids.map((id) => {
      const question = getPracticeQuestion(id)!
      return {
        selected: right
          ? question.correct[0]!
          : question.options.find(
              (option) => !question.correct.includes(option.id)
            )!.id,
        assisted: false,
      }
    })
    session.index = 4
    session.complete = true
    session.selected = session.answers[4]!.selected!
    sessions.push(session)
    attempts.push(practiceAttemptRecord(session))
  }
  return { sessions, attempts }
}

describe('December29 progress-bank acceptance', () => {
  it('supports six content contexts without weakening the evidence rules', () => {
    expect(learningEvidenceRules).toEqual({
      minimumItemsPerWindow: 5,
      minimumSessionsPerWindow: 2,
      changeThresholdPoints: 15,
      recentReviewItems: 12,
    })
    const inventory = practiceCoverage(
      practiceLibrary,
      PRACTICE_LIBRARY_REVISION
    )
    expect(practiceLibrary).toHaveLength(475)
    for (const [, topicId] of targets)
      for (const [level, skill] of contexts) {
        const group = inventory.contexts.find(
          (entry) =>
            entry.topicId === topicId &&
            entry.level === level &&
            entry.skill === skill
        )!
        expect(group, `${topicId}/${level}/${skill}`).toBeDefined()
        expect(group.eligible).toBe(true)
        expect(group.questionIds.length).toBeGreaterThanOrEqual(20)
        expect(group.distinctProblemCount).toBeGreaterThanOrEqual(20)
      }
  })

  for (const [collectionId, topicId] of targets)
    for (const [level, skill] of contexts)
      it(`produces an actual four-session comparison for ${collectionId}/${level}`, () => {
        const { sessions, attempts } = fourSessions(collectionId, level, skill)
        expect(new Set(sessions.flatMap((session) => session.ids)).size).toBe(
          20
        )
        expect(readPracticeSessions(JSON.stringify(sessions))).toEqual(
          [...sessions].reverse()
        )
        const topic = learningEvidence(attempts).find(
          (item) => item.topicId === topicId
        )!
        expect(topic.status).toBe('improving')
        expect(topic.independentCount).toBe(20)
        expect(topic.comparison).toMatchObject({
          earlier: { count: 10, sessions: 2, percentage: 0 },
          recent: { count: 10, sessions: 2, percentage: 100 },
          change: 100,
        })
        expect(
          learningEvidence(attempts.slice(0, 3))[0]!.comparison
        ).toBeUndefined()
        const guided = attempts.map((attempt) => ({
          ...attempt,
          mode: 'guided' as const,
        }))
        expect(learningEvidence(guided)[0]!.comparison).toBeUndefined()
        const revised = attempts.map((attempt, i) =>
          i < 2
            ? {
                ...attempt,
                itemOutcomes: attempt.itemOutcomes!.map((item) => ({
                  ...item,
                  revision: 'different-library',
                })),
              }
            : attempt
        )
        expect(learningEvidence(revised)[0]!.comparison).toBeUndefined()
      })

  it('uses the same observed-score rules for stable and declining work', () => {
    expect(
      learningEvidence(
        fourSessions(
          'renal-metabolic',
          'advanced',
          'evaluate_outcomes',
          'maintaining'
        ).attempts
      )[0]!.status
    ).toBe('maintaining')
    expect(
      learningEvidence(
        fourSessions(
          'renal-metabolic',
          'advanced',
          'evaluate_outcomes',
          'declining'
        ).attempts
      )[0]!.status
    ).toBe('possible-decline')
  })

  it('preserves every December28 definition and excludes all new items from that saved edition', () => {
    const apply = (
      base: typeof december21,
      replacements: typeof december21
    ) => {
      const map = new Map(replacements.map((item) => [item.id, item]))
      return base.map((item) => map.get(item.id) ?? item)
    }
    const frozen = apply(
      apply(
        [
          ...apply(december21, december24.replacements),
          ...december24.additions,
        ],
        december26.replacements
      ),
      december28.replacements
    )
    expect(frozen).toHaveLength(350)
    expect(`practice-1:${contentRevision(frozen)}`).toBe(
      DECEMBER_28_PRACTICE_LIBRARY_REVISION
    )
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_28_PRACTICE_LIBRARY_REVISION
    )
    for (const item of frozen) {
      expect(
        getPracticeQuestion(item.id, DECEMBER_28_PRACTICE_LIBRARY_REVISION)
      ).toEqual(item)
      expect(
        getPracticeQuestion(item.id, DECEMBER_29_PRACTICE_LIBRARY_REVISION)
      ).toEqual(item)
    }
    for (const item of practiceLibrary.slice(350))
      expect(
        getPracticeQuestion(item.id, DECEMBER_28_PRACTICE_LIBRARY_REVISION)
      ).toBeUndefined()
    const session = createPracticeSession({
      collectionId: 'renal-metabolic',
      mode: 'check',
      count: 5,
      previousSessions: [],
      previousAttempts: [],
    })!
    session.revision = DECEMBER_28_PRACTICE_LIBRARY_REVISION
    session.ids = frozen
      .filter((item) => item.collectionId === 'renal-metabolic')
      .slice(0, 5)
      .map((item) => item.id)
    expect(readPracticeSessions(JSON.stringify([session]))).toEqual([session])
  })
})
