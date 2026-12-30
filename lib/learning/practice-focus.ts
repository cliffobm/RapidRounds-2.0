import { getPracticeQuestion, practicePool } from './practice-library'
import { matchesAnswer } from './evolving-types'
import { pillars, type PillarId } from './pillars'
import type { UnifiedPracticeSession } from './practice-session'

type Focus = {
  id: string
  title: string
  correct: number
  answered: number
  level: string
  href: string
  mixedLevels: boolean
}

/** Suggestions from this set's responses, not estimates of topic competence. */
export function practiceFocusRecommendations(session: UnifiedPracticeSession) {
  const topics = new Map<string, Focus>()
  const skills = new Map<PillarId, Focus>()
  const level = session.level === 'unclassified' ? 'all' : session.level
  for (let index = 0; index < session.answers.length; index++) {
    const answer = session.answers[index]!
    if (answer.selected === null) continue
    const question = getPracticeQuestion(session.ids[index]!, session.revision)
    if (!question) continue
    const correct = Number(matchesAnswer(question, [answer.selected]))
    const add = (
      map: Map<string, Focus>,
      id: string,
      title: string,
      parameter: 'collection' | 'skill'
    ) => {
      const focusedLevel =
        parameter === 'skill' &&
        practicePool('all', level, id as PillarId).length < 5
          ? 'all'
          : level
      const group = map.get(id) ?? {
        id,
        title,
        correct: 0,
        answered: 0,
        level: focusedLevel,
        mixedLevels: focusedLevel !== level,
        href: `/practice?${parameter}=${encodeURIComponent(id)}&level=${focusedLevel}&mode=guided`,
      }
      group.correct += correct
      group.answered++
      map.set(id, group)
    }
    add(topics, question.collectionId, question.collectionTitle, 'collection')
    if (question.skill)
      add(
        skills,
        question.skill,
        pillars.find((p) => p.id === question.skill)!.title,
        'skill'
      )
  }
  const suggestions = (groups: Map<string, Focus>) =>
    [...groups.values()]
      .filter((group) => group.correct < group.answered)
      .sort(
        (a, b) =>
          b.answered - b.correct - (a.answered - a.correct) ||
          a.title.localeCompare(b.title)
      )
      .slice(0, 3)
  return { topics: suggestions(topics), skills: suggestions(skills) }
}
