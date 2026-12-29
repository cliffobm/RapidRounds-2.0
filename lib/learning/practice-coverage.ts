import type { AttemptRecord } from './attempt-history'
import {
  learningEvidenceRules,
  topicForCollection,
  type LearningTopicEvidence,
} from './learning-evidence'
import type { PillarId } from './pillars'
import { practiceExposureId } from './practice-exposure'

export type PracticeCoverageQuestion = {
  id: string
  collectionId: string
  collectionTitle: string
  level: 'foundation' | 'challenge' | 'advanced' | 'unclassified'
  skill?: PillarId
}
export type PracticeTrendContext = {
  topicId: string
  level: PracticeCoverageQuestion['level']
  skill: PillarId
  revision: string
  questionIds: string[]
  distinctProblemCount: number
  eligible: boolean
}
export type PracticeTopicCoverage = {
  topicId: string
  title: string
  questionIds: string[]
  contexts: PracticeTrendContext[]
  trendAvailable: boolean
}

/**
 * A necessary content condition, not a validated trend or scheduling promise.
 * Practice outcomes store the WHOLE LIBRARY revision, not an item's editorial
 * revision. Keep this inventory aligned with practiceAttemptRecord and
 * compareWindows; archived/current editions must never be pooled.
 */
export function practiceCoverage(
  questions: readonly PracticeCoverageQuestion[],
  libraryRevision: string
) {
  const minimumDistinctQuestions =
    learningEvidenceRules.minimumItemsPerWindow * 2
  const minimumSessions = learningEvidenceRules.minimumSessionsPerWindow * 2
  const topics = new Map<string, PracticeTopicCoverage>()
  const groups = new Map<string, PracticeTrendContext>()
  const seen = new Set<string>()
  for (const question of questions) {
    if (seen.has(question.id)) continue
    seen.add(question.id)
    const { topicId, topicTitle } = topicForCollection(
      question.collectionId,
      question.collectionTitle
    )
    const topic: PracticeTopicCoverage = topics.get(topicId) ?? {
      topicId,
      title: topicTitle,
      questionIds: [],
      contexts: [],
      trendAvailable: false,
    }
    topic.questionIds.push(question.id)
    topics.set(topicId, topic)
    // Unclassified work still contributes coverage; it cannot establish
    // comparable difficulty or an improving/declining label.
    if (question.level === 'unclassified' || !question.skill) continue
    const key = JSON.stringify([
      topicId,
      'practice',
      'check',
      question.level,
      question.skill,
      libraryRevision,
    ])
    let context = groups.get(key)
    if (!context) {
      context = {
        topicId,
        level: question.level,
        skill: question.skill,
        revision: libraryRevision,
        questionIds: [],
        distinctProblemCount: 0,
        eligible: false,
      }
      groups.set(key, context)
      topic.contexts.push(context)
    }
    context.questionIds.push(question.id)
  }
  const contexts = [...groups.values()]
  for (const context of contexts) {
    context.distinctProblemCount = new Set(
      context.questionIds.map(practiceExposureId)
    ).size
    context.eligible = context.distinctProblemCount >= minimumDistinctQuestions
    if (context.eligible) topics.get(context.topicId)!.trendAvailable = true
  }
  return {
    questionCount: seen.size,
    topicCount: topics.size,
    contexts,
    topics: [...topics.values()].sort((a, b) => a.title.localeCompare(b.title)),
    trendEligibleContextCount: contexts.filter((context) => context.eligible)
      .length,
    largestContextSize: Math.max(
      0,
      ...contexts.map((c) => c.distinctProblemCount)
    ),
    minimumDistinctQuestions,
    minimumSessions,
  }
}

/** Coverage counts a question once, including guided/repeated earlier versions.
 * It is participation, never an independent learning or competence measure. */
export function triedPracticeQuestions(
  attempts: readonly AttemptRecord[],
  topic: PracticeTopicCoverage
) {
  const available = new Set(topic.questionIds)
  const tried = new Set<string>()
  for (const attempt of attempts) {
    if (attempt.kind !== 'practice') continue
    for (const item of attempt.itemOutcomes ?? []) {
      if (!item.skipped && available.has(item.itemId)) tried.add(item.itemId)
    }
  }
  return tried.size
}

export function topicProgressLabel(
  topic: LearningTopicEvidence,
  coverage?: PracticeTopicCoverage
) {
  // Actual retained comparisons survive catalog changes. Inventory limits
  // never rewrite previously eligible evidence or its original definitions.
  if (topic.status === 'improving') return 'Improving'
  if (topic.status === 'maintaining') return 'Maintaining'
  if (topic.status === 'possible-decline') return 'Possible decline'
  if (topic.comparison) return 'Mixed evidence'
  return !coverage || !coverage.trendAvailable
    ? 'Practice recorded'
    : 'Building evidence'
}

export function topicProgressExplanation(
  topic: LearningTopicEvidence,
  coverage?: PracticeTopicCoverage
) {
  if (topic.status !== 'insufficient' || topic.comparison)
    return topic.explanation
  if (!coverage)
    return 'These records show your practice history. No matching current question collection supports a growth comparison. Original results remain in History.'
  if (coverage && !coverage.trendAvailable)
    return 'The current question bank is too small to compare growth within the same level and decision skill for this topic. Your results and questions tried are still recorded. Repeating questions alone cannot unlock a growth comparison.'
  return topic.explanation
}
