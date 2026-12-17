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
