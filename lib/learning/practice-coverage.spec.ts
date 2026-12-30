import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from './attempt-history'
import { learningEvidence, learningEvidenceRules } from './learning-evidence'
import { PRACTICE_LIBRARY_REVISION, practiceLibrary } from './practice-library'
import {
  createPracticeSession,
  practiceAttemptRecord,
} from './practice-session'
import {
  practiceCoverage,
  topicProgressExplanation,
  topicProgressLabel,
  triedPracticeQuestions,
  type PracticeCoverageQuestion,
} from './practice-coverage'

const question = (index: number): PracticeCoverageQuestion => ({
  id: `question-${index}`,
  collectionId: 'medications-safety',
  collectionTitle: 'Medication safety',
  level: 'challenge',
  skill: 'analyze_cues',
})

function record(id: string, day: number, ids: string[]): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'medications-safety',
    title: 'Medication safety',
    revision: 'library-1',
    level: 'challenge',
    mode: 'check',
    variant: '',
    correct: day < 3 ? 0 : ids.length,
    answered: ids.length,
    skipped: 0,
    assisted: 0,
    completedAt: `2026-12-0${day}T12:00:00.000Z`,
    source: 'tracked',
    href: '/practice',
    skills: [],
    itemOutcomes: ids.map((id) => ({
      itemId: id,
      revision: 'library-1',
      topicId: 'medication-safety',
      topicTitle: 'Medication safety',
      skill: 'analyze_cues',
      level: 'challenge',
      earned: day < 3 ? 0 : 1,
      possible: 1,
      assisted: false,
      skipped: false,
    })),
  }
}

describe('current practice coverage and the content condition for trends', () => {
  it('counts unique questions and normalizes medication collections without pooling levels or skills', () => {
    const questions = Array.from({ length: 12 }, (_, index) => ({
      ...question(index),
      collectionId: index < 6 ? 'medications-safety' : 'medication-toxicity',
      level: index < 6 ? ('challenge' as const) : ('advanced' as const),
    }))
    const result = practiceCoverage([...questions, questions[0]!], 'library-1')
    expect(result).toMatchObject({
      questionCount: 12,
      topicCount: 1,
      largestContextSize: 6,
      trendEligibleContextCount: 0,
      minimumDistinctQuestions: learningEvidenceRules.minimumItemsPerWindow * 2,
      minimumSessions: learningEvidenceRules.minimumSessionsPerWindow * 2,
    })
    expect(result.contexts).toHaveLength(2)
    expect(result.topics[0]!.trendAvailable).toBe(false)
  })

  it('keeps unclassified and untagged questions as coverage without advertising comparable trends', () => {
    const questions = Array.from({ length: 12 }, (_, index) => question(index))
    const unclassified = questions.map((q) => ({
      ...q,
      level: 'unclassified' as const,
    }))
    const untagged = questions.map((q) => ({ ...q, skill: undefined }))
    for (const catalog of [unclassified, untagged]) {
      const result = practiceCoverage(catalog, 'library-1')
      expect(result.questionCount).toBe(12)
      expect(result.contexts).toHaveLength(0)
      expect(result.topics[0]!.trendAvailable).toBe(false)
    }
    expect(
      practiceCoverage(questions, 'library-1').topics[0]!.trendAvailable
    ).toBe(true)
  })

  it('matches the actual released attempt-record context, including whole-library revision', () => {
    const produced = [] as NonNullable<AttemptRecord['itemOutcomes']>
    for (let offset = 0; offset < practiceLibrary.length; offset += 5) {
      const session = createPracticeSession({
        mode: 'check',
        count: 5,
        id: `coverage-${offset}`,
      })!
      const questions = practiceLibrary.slice(offset, offset + 5)
      session.ids = questions.map((q) => q.id)
      session.answers = questions.map((q) => ({
        selected: q.correct[0]!,
        assisted: false,
      }))
      session.index = session.ids.length - 1
      session.complete = true
      produced.push(...practiceAttemptRecord(session).itemOutcomes!)
    }
    const actual = new Map<string, string[]>()
    for (const item of produced) {
      if (item.level === 'unclassified' || !item.skill) continue
      const key = JSON.stringify([
        item.topicId,
        item.level,
        item.skill,
        item.revision,
      ])
      const ids = actual.get(key) ?? []
      ids.push(item.itemId)
      actual.set(key, ids)
    }
    const result = practiceCoverage(practiceLibrary, PRACTICE_LIBRARY_REVISION)
    expect(result.questionCount).toBe(practiceLibrary.length)
    expect(result.contexts).toHaveLength(actual.size)
    for (const context of result.contexts) {
      const key = JSON.stringify([
        context.topicId,
        context.level,
        context.skill,
        context.revision,
      ])
      expect(context.questionIds).toEqual(actual.get(key))
      expect(context.eligible).toBe(
        context.questionIds.length >= result.minimumDistinctQuestions
      )
      expect(context.revision).toBe(PRACTICE_LIBRARY_REVISION)
    }
    for (const topic of result.topics) {
      expect(topic.trendAvailable).toBe(
        topic.contexts.some((context) => context.eligible)
      )
    }
  })

  it('counts tried questions once across support, repetition and older editions, excluding skips and case items', () => {
    const topic = practiceCoverage(
      Array.from({ length: 4 }, (_, i) => question(i)),
      'library-2'
    ).topics[0]!
    const first = record('first', 1, ['question-0', 'question-1'])
    first.mode = 'guided'
    first.itemOutcomes![1]!.skipped = true
    const repeated = record('repeated', 2, [
      'question-0',
      'question-2',
      'retired-question',
    ])
    const caseResult = record('case', 3, ['question-3'])
    caseResult.kind = 'evolving-case'
    expect(
      triedPracticeQuestions([first, repeated, caseResult, repeated], topic)
    ).toBe(2)
  })

  it('explains unsupported current topics without suggesting that repetition will unlock a trend', () => {
    const coverage = practiceCoverage([question(0)], 'library-2').topics[0]!
    const topic = learningEvidence([record('first', 1, ['question-0'])])[0]!
    expect(topicProgressLabel(topic, coverage)).toBe('Practice recorded')
    expect(topicProgressExplanation(topic, coverage)).toContain(
      'current question bank is too small'
    )
    expect(topicProgressExplanation(topic, coverage)).toContain(
      'Repeating questions alone cannot unlock'
    )
    expect(topicProgressLabel(topic)).toBe('Practice recorded')
    expect(topicProgressExplanation(topic)).toContain(
      'Original results remain in History'
    )
  })

  it('preserves a genuinely eligible historical comparison despite an undersized current catalog', () => {
    const attempts = [1, 2, 3, 4].map((day) =>
      record(
        `historical-${day}`,
        day,
        [0, 1, 2].map((index) => `old-${day}-${index}`)
      )
    )
    const topic = learningEvidence(attempts)[0]!
    const undersized = practiceCoverage([question(0)], 'new-library').topics[0]!
    expect(topic.status).toBe('improving')
    expect(topicProgressLabel(topic, undersized)).toBe('Improving')
    expect(topicProgressExplanation(topic, undersized)).toBe(topic.explanation)
    const conflicting = {
      ...topic,
      status: 'insufficient' as const,
      explanation: 'Recorded contexts point in opposite directions.',
    }
    expect(topicProgressLabel(conflicting, undersized)).toBe('Mixed evidence')
    expect(topicProgressExplanation(conflicting, undersized)).toBe(
      conflicting.explanation
    )
  })
})
