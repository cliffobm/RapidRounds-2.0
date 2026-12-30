import { describe, expect, it } from 'vitest'
import {
  createPracticeSession,
  type UnifiedPracticeSession,
} from './practice-session'
import { getPracticeQuestion, practicePool } from './practice-library'
import { practiceFocusRecommendations } from './practice-focus'

function finished(
  wrong: number[] = [],
  skipped: number[] = []
): UnifiedPracticeSession {
  const session = createPracticeSession({
    id: 'focused-feedback-result',
    now: '2026-12-17T16:00:00.000Z',
    mode: 'check',
    surface: 'rapid-rounds',
    count: 5,
    level: 'challenge',
    previousSessions: [],
    previousAttempts: [],
  })!
  const ids = practicePool('reasoning:fever-neuro', 'challenge')
    .slice(0, 5)
    .map((question) => question.id)
  return {
    ...session,
    ids,
    complete: true,
    index: 4,
    answers: ids.map((id, index) => {
      const question = getPracticeQuestion(id)!
      return {
        selected: skipped.includes(index)
          ? null
          : wrong.includes(index)
            ? question.options.find(
                (option) => !question.correct.includes(option.id)
              )!.id
            : question.correct[0]!,
        assisted: false,
      }
    }),
    updatedAt: '2026-12-17T16:05:00.000Z',
  }
}

describe('actionable practice recommendations after a round', () => {
  it('makes sparse skill suggestions usable and explicitly identifies the mixed-level pool', () => {
    const rare = practicePool('all', 'foundation').find(
      (q) => q.skill === 'generate_solutions'
    )!
    expect(practicePool('all', rare.level, rare.skill).length).toBeLessThan(5)
    const ids = [
      rare.id,
      ...practicePool(rare.collectionId, rare.level)
        .filter((q) => q.id !== rare.id)
        .slice(0, 4)
        .map((q) => q.id),
    ]
    const session = {
      ...finished(),
      level: rare.level,
      ids,
      answers: ids.map((id, index) => {
        const q = getPracticeQuestion(id)!
        return {
          selected:
            index === 0
              ? q.options.find((o) => !q.correct.includes(o.id))!.id
              : q.correct[0]!,
          assisted: false,
        }
      }),
    }
    const suggestion = practiceFocusRecommendations(session).skills.find(
      (group) => group.id === rare.skill
    )!
    expect(suggestion).toMatchObject({ mixedLevels: true, level: 'all' })
    expect(
      new URL(suggestion.href, 'https://rapidrounds.example').searchParams.get(
        'level'
      )
    ).toBe('all')
    expect(
      practicePool('all', 'all', rare.skill).length
    ).toBeGreaterThanOrEqual(5)
  })
  it('links a missed topic to a viable topic pool without accidentally intersecting one skill', () => {
    const session = finished([0])
    const question = getPracticeQuestion(session.ids[0]!)!
    const focus = practiceFocusRecommendations(session)
    const topic = focus.topics.find(
      (entry) => entry.id === question.collectionId
    )!
    expect(topic).toBeDefined()
    const link = new URL(topic.href, 'https://rapidrounds.example')
    expect(link.pathname).toBe('/practice')
    expect(link.searchParams.get('collection')).toBe(question.collectionId)
    expect(link.searchParams.get('skill')).toBeNull()
    expect(link.searchParams.get('mode')).toBe('guided')
    expect(link.searchParams.get('level')).toBe('challenge')
    expect(topic.answered).toBe(5)
    expect(topic.correct).toBe(4)
  })

  it('links a missed skill across topics instead of trapping the learner in a sparse intersection', () => {
    const session = finished([0])
    const question = getPracticeQuestion(session.ids[0]!)!
    const skill = practiceFocusRecommendations(session).skills.find(
      (entry) => entry.id === question.skill
    )!
    expect(skill).toBeDefined()
    const link = new URL(skill.href, 'https://rapidrounds.example')
    expect(link.pathname).toBe('/practice')
    expect(link.searchParams.get('skill')).toBe(question.skill)
    expect(['all', null]).toContain(link.searchParams.get('collection'))
    expect(link.searchParams.get('level')).toBe('challenge')
    expect(link.searchParams.get('mode')).toBe('guided')
  })

  it('does not invent a deficit after all-correct or entirely skipped answers', () => {
    expect(practiceFocusRecommendations(finished())).toEqual({
      topics: [],
      skills: [],
    })
    expect(practiceFocusRecommendations(finished([], [0, 1, 2, 3, 4]))).toEqual(
      { topics: [], skills: [] }
    )
  })

  it('does not treat a skipped item as an incorrectly answered recommendation', () => {
    const focus = practiceFocusRecommendations(finished([1], [0]))
    expect(focus.topics).toHaveLength(1)
    expect(focus.topics[0]).toMatchObject({ answered: 4, correct: 3 })
    expect(focus.skills.every((entry) => entry.answered > entry.correct)).toBe(
      true
    )
  })
})
