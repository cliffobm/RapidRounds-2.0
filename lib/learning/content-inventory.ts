import { caseRoomCases, clinicalCaseHref } from './case-room'
import {
  practiceLibrary,
  PRACTICE_LIBRARY_REVISION,
  type UnifiedPracticeQuestion,
} from './practice-library'
import type { ClinicalCase } from './clinical-case-types'
import { practiceCoverage } from './practice-coverage'

/** The active learning catalogs are the source of truth; archives are excluded. */
export function contentInventory(
  questions: readonly UnifiedPracticeQuestion[],
  stories: readonly ClinicalCase[],
  libraryRevision: string
) {
  const collections = new Map<
    string,
    { id: string; title: string; count: number }
  >()
  for (const question of questions) {
    const collection = collections.get(question.collectionId) ?? {
      id: question.collectionId,
      title: question.collectionTitle,
      count: 0,
    }
    collection.count += 1
    collections.set(collection.id, collection)
  }
  return {
    practiceRevision: libraryRevision,
    questionCount: questions.length,
    collections: [...collections.values()].sort((a, b) =>
      a.title.localeCompare(b.title)
    ),
    practiceCoverage: practiceCoverage(questions, libraryRevision),
    cases: stories.map((story) => ({
      id: story.id,
      title: story.title,
      topic: story.topic,
      revision: story.revision,
      href: clinicalCaseHref(story),
      courses: story.variants.length,
      decisionsPerCourse: story.variants.map((course) => course.items.length),
      references: story.references,
    })),
    courseCount: stories.reduce((sum, story) => sum + story.variants.length, 0),
    caseDecisionCount: stories.reduce(
      (sum, story) =>
        sum + story.variants.reduce((n, course) => n + course.items.length, 0),
      0
    ),
  }
}

export const currentContentInventory = contentInventory(
  practiceLibrary,
  caseRoomCases,
  PRACTICE_LIBRARY_REVISION
)
