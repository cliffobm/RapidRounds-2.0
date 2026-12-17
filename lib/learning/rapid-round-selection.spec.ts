import { beforeEach, describe, expect, it } from 'vitest'
import {
  createPracticeSession,
  practiceAttemptRecord,
  practiceSessionHref,
  readPracticeSessions,
  savePracticeSession,
  type UnifiedPracticeSession,
} from './practice-session'
import { getPracticeQuestion, practicePool } from './practice-library'
import { setLearnerScope } from './storage'
import { selectPracticeQuestions } from './practice-selection'

const now = '2026-12-17T15:00:00.000Z'
const rapid = (
  id: string,
  extra: Partial<Parameters<typeof createPracticeSession>[0]> = {}
) =>
  createPracticeSession({
    id,
    now,
    mode: 'check',
    surface: 'rapid-rounds',
    count: 10,
    level: 'challenge',
    previousSessions: [],
    previousAttempts: [],
    ...extra,
  })!

function complete(session: UnifiedPracticeSession): UnifiedPracticeSession {
  return {
    ...session,
    complete: true,
    index: session.ids.length - 1,
    answers: session.ids.map((id) => ({
      selected: getPracticeQuestion(id, session.revision)!.correct[0]!,
      assisted: false,
    })),
    selected: '',
    updatedAt: '2026-12-17T15:05:00.000Z',
  }
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})

describe('mixed Rapid Rounds selection and retained progress', () => {
  it.each(['foundation', 'challenge', 'advanced'] as const)(
    'balances a fresh ten-question %s round without silently changing its level',
    (level) => {
      const session = rapid(`balanced-${level}`, { level })
      expect(session.ids).toHaveLength(10)
      expect(new Set(session.ids).size).toBe(10)
      const questions = session.ids.map(
        (id) => getPracticeQuestion(id, session.revision)!
      )
      expect(questions.every((question) => question.level === level)).toBe(true)
      expect(
        new Set(questions.map((question) => question.collectionId)).size
      ).toBeGreaterThanOrEqual(5)
      expect(
        new Set(questions.map((question) => question.skill)).size
      ).toBeGreaterThanOrEqual(4)
      expect(session.collectionId).toBe('all')
      expect(session.mode).toBe('check')
    }
  )

  it('defaults Rapid Rounds to Challenge and keeps its independent mixed-bank contract', () => {
    const session = createPracticeSession({
      id: 'rapid-default-policy',
      now,
      mode: 'guided',
      collectionId: 'renal-metabolic',
      surface: 'rapid-rounds',
      count: 5,
      previousSessions: [],
      previousAttempts: [],
    })!
    expect(session.level).toBe('challenge')
    expect(session.collectionId).toBe('all')
    expect(session.mode).toBe('check')
    expect(practiceSessionHref(session)).toBe(
      '/rapid-rounds?session=rapid-default-policy'
    )
    expect(practiceAttemptRecord(complete(session))).toMatchObject({
      kind: 'practice',
      href: '/rapid-rounds?session=rapid-default-policy',
    })
  })

  it('uses unseen questions before recently saved questions when enough are available', () => {
    const first = rapid('first-mixed-round')
    const second = rapid('second-mixed-round', {
      previousSessions: [complete(first)],
    })
    expect(second.ids.some((id) => first.ids.includes(id))).toBe(false)
    expect(second.ids).not.toEqual(first.ids)
  })

  it('recognizes guided Practice questions as familiar in a new Rapid Round', () => {
    const previous = complete(
      createPracticeSession({
        id: 'prior-guided-practice',
        now,
        mode: 'guided',
        level: 'challenge',
        count: 10,
        previousSessions: [],
        previousAttempts: [],
      })!
    )
    const guided = practiceAttemptRecord(previous)
    const next = rapid('rapid-after-guided', { previousAttempts: [guided] })
    expect(next.ids.some((id) => previous.ids.includes(id))).toBe(false)
  })

  it('avoids an already recorded ordered set when a small eligible bank must repeat its questions', () => {
    const pool = practicePool('reasoning:fever-neuro', 'foundation').slice(0, 5)
    expect(pool).toHaveLength(5)
    const first = selectPracticeQuestions(pool, 5, 4321, [])
    const second = selectPracticeQuestions(pool, 5, 4321, [
      { ids: first, at: now },
    ])
    const third = selectPracticeQuestions(pool, 5, 4321, [
      { ids: first, at: now },
      { ids: second, at: now },
    ])
    expect(new Set(second)).toEqual(new Set(first))
    expect(second).not.toEqual(first)
    expect(third).not.toEqual(first)
    expect(third).not.toEqual(second)
  })

  it('is deterministic for the same identity, policy and injected history', () => {
    const previous = complete(rapid('same-history-fixture'))
    const a = rapid('stable-new-round', { previousSessions: [previous] })
    const b = rapid('stable-new-round', { previousSessions: [previous] })
    expect(a.ids).toEqual(b.ids)
    expect(a.revision).toBe(b.revision)
  })

  it('restores an unfinished round with its exact revision, order and selected draft', () => {
    const original = rapid('resume-a-rapid-round', { count: 5 })
    const first = getPracticeQuestion(original.ids[0]!, original.revision)!
    const second = getPracticeQuestion(original.ids[1]!, original.revision)!
    const draft = {
      ...original,
      index: 1,
      answers: [{ selected: first.correct[0]!, assisted: false }],
      selected: second.options[1]!.id,
      updatedAt: '2026-12-17T15:01:00.000Z',
    }
    expect(savePracticeSession(draft)).toBe(true)
    const restored = readPracticeSessions(JSON.stringify([draft]))[0]!
    expect(restored).toEqual(draft)
    expect(practiceSessionHref(restored)).toBe(
      '/rapid-rounds?session=resume-a-rapid-round'
    )
    rapid('unrelated-new-session')
    expect(readPracticeSessions(JSON.stringify([draft]))[0]).toEqual(restored)
  })

  it('keeps older surface-less saved Practice sessions readable and correctly linked', () => {
    const session = createPracticeSession({
      id: 'published-practice-session',
      now,
      mode: 'guided',
      count: 5,
      previousSessions: [],
      previousAttempts: [],
    })!
    const { surface: _surface, ...published } = session
    const restored = readPracticeSessions(JSON.stringify([published]))[0]!
    expect(restored).toBeDefined()
    expect(restored.ids).toEqual(published.ids)
    expect(restored.revision).toBe(published.revision)
    expect(practiceSessionHref(restored)).toBe(
      '/practice?session=published-practice-session'
    )
  })

  it('does not mix learner histories in account-scoped recent-question selection', () => {
    setLearnerScope('learner-a')
    const first = rapid('learner-a-round')
    expect(savePracticeSession(complete(first))).toBe(true)
    const sameOwner = createPracticeSession({
      id: 'learner-a-next',
      now,
      surface: 'rapid-rounds',
      mode: 'check',
      count: 10,
      level: 'challenge',
    })!
    expect(sameOwner.ids.some((id) => first.ids.includes(id))).toBe(false)
    setLearnerScope('learner-b')
    const otherOwner = createPracticeSession({
      id: 'learner-b-clean',
      now,
      surface: 'rapid-rounds',
      mode: 'check',
      count: 10,
      level: 'challenge',
    })!
    const clean = rapid('learner-b-clean')
    expect(otherOwner.ids).toEqual(clean.ids)
  })

  it('keeps a focused Practice skill filter exact and rejects an undersized intersection', () => {
    const skill = 'prioritize_hypotheses' as const
    const session = createPracticeSession({
      id: 'skill-focused-practice',
      now,
      mode: 'guided',
      collectionId: 'all',
      skill,
      level: 'challenge',
      count: 5,
      previousSessions: [],
      previousAttempts: [],
    })!
    expect(session).not.toBeNull()
    expect(
      session.ids.every((id) => getPracticeQuestion(id)!.skill === skill)
    ).toBe(true)
    const sparse = practicePool('all', 'foundation').find(
      (question) =>
        practicePool(question.collectionId, 'foundation').filter(
          (item) => item.skill === question.skill
        ).length < 5
    )!
    const unavailable = createPracticeSession({
      id: 'sparse-focus-not-broadened',
      now,
      mode: 'guided',
      collectionId: sparse.collectionId,
      skill: sparse.skill!,
      level: 'foundation',
      count: 5,
      previousSessions: [],
      previousAttempts: [],
    })
    expect(unavailable).toBeNull()
  })
})
