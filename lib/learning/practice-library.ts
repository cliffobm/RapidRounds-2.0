import { loadPractice } from '@/lib/cjis/practice'
import { practiceTopics } from './catalog'
import { evolvingCases, reasoningQuestions } from './evolving-content'
import {
  legacyEvolvingRevision,
  type EvolvingQuestion,
  type ReasoningLevel,
} from './evolving-types'
import type { PillarId } from './pillars'
import type { SourceId } from './sources'
import { contentRevision } from './sessions'
import { materialCollections, materialQuestions } from './material-questions'
import generatedQualityQuestions from './quality-practice.generated.json'
import novemberQualityQuestions from './archives/practice-2026-11-02.json'
import decemberQualityQuestions from './archives/practice-2026-12-06.json'
import december21QualityQuestions from './archives/practice-2026-12-21.json'
import december24QualityDelta from './archives/practice-2026-12-24.delta.json'
import december26QualityDelta from './archives/practice-2026-12-26.delta.json'
import december28QualityDelta from './archives/practice-2026-12-28.delta.json'
import december29QualityDelta from './archives/practice-2026-12-29.delta.json'
import { progressBankCollections } from './progress-bank-catalog'

export type PracticeLevel = ReasoningLevel | 'unclassified'
export type UnifiedPracticeQuestion = EvolvingQuestion & {
  id: string
  revision: string
  context: string
  collectionId: string
  collectionTitle: string
  category: string
  level: PracticeLevel
  sources: SourceId[]
  skill?: PillarId
  origin: 'legacy' | 'authored' | 'reasoning'
}
export type PracticeCollection = {
  id: string
  title: string
  category: string
  count: number
}

const bankQuestions: UnifiedPracticeQuestion[] = practiceTopics.flatMap(
  (topic) => {
    const bank = loadPractice(topic.key)
    return bank.items.map((item) => ({
      id: item.id,
      revision: bank.version,
      context: item.stem,
      prompt: item.prompt,
      options: item.options.map((option, index) => ({
        ...option,
        explanation:
          item.explanations?.[index] ??
          (option.id === item.correct_option_id
            ? item.rationaleText
            : 'Compare this response with the correct answer and its rationale.'),
      })),
      correct: [item.correct_option_id],
      reflection:
        item.reflection ?? 'Which finding most influenced your decision?',
      collectionId: topic.key,
      collectionTitle: topic.title,
      category: topic.category,
      level: 'unclassified' as const,
      sources: item.sources,
      ...(item.primaryCompetency ? { skill: item.primaryCompetency } : {}),
      origin: item.origin,
    }))
  }
)

const caseQuestions: UnifiedPracticeQuestion[] = evolvingCases.flatMap(
  (story) =>
    reasoningQuestions
      .filter((question) => question.id.startsWith(`rr-context-${story.id}-`))
      .map((question, index) => ({
        ...question,
        revision: legacyEvolvingRevision,
        collectionId: `reasoning:${story.id}`,
        collectionTitle: story.topic,
        category: 'Clinical reasoning',
        skill: story.paths[0]!.frames[index]!.skill,
        origin: 'reasoning' as const,
      }))
)

const previousLibraryQuestions: UnifiedPracticeQuestion[] = [
  ...bankQuestions,
  ...caseQuestions,
]
// This is the exact deployed 136-question library. Older attempts remain valid
// only while its question definitions and answer keys still match this hash.
export const LEGACY_PRACTICE_LIBRARY_REVISION = 'practice-1:c8409c89'
const previousLibraryUnchanged =
  `practice-1:${contentRevision(previousLibraryQuestions)}` ===
  LEGACY_PRACTICE_LIBRARY_REVISION
const previousQuestionsById = new Map(
  previousLibraryQuestions.map((q) => [q.id, q])
)
const octoberLibraryQuestions: UnifiedPracticeQuestion[] = [
  ...previousLibraryQuestions,
  ...materialQuestions,
]
// Preserve the exact 196-item revision as well as the earlier 136-item revision.
// Retired items remain reviewable only through their original saved revision.
export const PREVIOUS_PRACTICE_LIBRARY_REVISION = 'practice-1:12faab85'
const octoberLibraryUnchanged =
  `practice-1:${contentRevision(octoberLibraryQuestions)}` ===
  PREVIOUS_PRACTICE_LIBRARY_REVISION
const octoberQuestionsById = new Map(
  octoberLibraryQuestions.map((q) => [q.id, q])
)

// Immutable snapshot from before the December clarity review. Never repair
// historical wording in place: saved answers must use the original definitions.
export const NOVEMBER_PRACTICE_LIBRARY_REVISION = 'practice-1:695c33a6'
const novemberLibraryQuestions =
  novemberQualityQuestions as UnifiedPracticeQuestion[]
const novemberLibraryUnchanged =
  `practice-1:${contentRevision(novemberLibraryQuestions)}` ===
  NOVEMBER_PRACTICE_LIBRARY_REVISION
const novemberQuestionsById = new Map(
  novemberLibraryQuestions.map((question) => [question.id, question])
)

export const DECEMBER_PRACTICE_LIBRARY_REVISION = 'practice-1:e5694bd0'
const decemberLibraryQuestions =
  decemberQualityQuestions as UnifiedPracticeQuestion[]
const decemberLibraryUnchanged =
  `practice-1:${contentRevision(decemberLibraryQuestions)}` ===
  DECEMBER_PRACTICE_LIBRARY_REVISION
const decemberQuestionsById = new Map(
  decemberLibraryQuestions.map((q) => [q.id, q])
)

// The published 320-item revision is a prefix of the frozen 340-item snapshot,
// never a prefix of today's edited/generated bank. Both older revisions must
// keep their original wording and answer keys after a current item is revised.
export const NCJMM_PRACTICE_LIBRARY_REVISION = 'practice-1:73e13ea1'
const ncjmmLibraryQuestions = december21QualityQuestions.slice(
  0,
  320
) as UnifiedPracticeQuestion[]
const ncjmmLibraryUnchanged =
  `practice-1:${contentRevision(ncjmmLibraryQuestions)}` ===
  NCJMM_PRACTICE_LIBRARY_REVISION
const ncjmmQuestionsById = new Map(ncjmmLibraryQuestions.map((q) => [q.id, q]))

export const DECEMBER_21_PRACTICE_LIBRARY_REVISION = 'practice-1:3e2b6b53'
const december21LibraryQuestions =
  december21QualityQuestions as UnifiedPracticeQuestion[]
const december21LibraryUnchanged =
  `practice-1:${contentRevision(december21LibraryQuestions)}` ===
  DECEMBER_21_PRACTICE_LIBRARY_REVISION
const december21QuestionsById = new Map(
  december21LibraryQuestions.map((question) => [question.id, question])
)

// Reconstruct the exact 350-item edition from immutable December 21 content,
// its one replacement and ten ordered additions. Keep the complete December 24
// snapshot as a test fixture without bundling a second copy of the 339 shared
// definitions. Saved sessions retain their original wording, keys and skills.
export const DECEMBER_24_PRACTICE_LIBRARY_REVISION = 'practice-1:6398c4de'
const december24ReplacementsById = new Map(
  (december24QualityDelta.replacements as UnifiedPracticeQuestion[]).map(
    (question) => [question.id, question]
  )
)
const december24LibraryQuestions: UnifiedPracticeQuestion[] = [
  ...december21LibraryQuestions.map(
    (question) => december24ReplacementsById.get(question.id) ?? question
  ),
  ...(december24QualityDelta.additions as UnifiedPracticeQuestion[]),
]
const december24LibraryUnchanged =
  `practice-1:${contentRevision(december24LibraryQuestions)}` ===
  DECEMBER_24_PRACTICE_LIBRARY_REVISION
const december24QuestionsById = new Map(
  december24LibraryQuestions.map((question) => [question.id, question])
)

// Preserve the exact last published 350-item edition using immutable content.
// Revisions to current drafts must not change an existing learner's answers,
// question wording, rationales or skill observations.
export const DECEMBER_26_PRACTICE_LIBRARY_REVISION = 'practice-1:d6e5a00'
const december26ReplacementsById = new Map(
  (december26QualityDelta.replacements as UnifiedPracticeQuestion[]).map(
    (question) => [question.id, question]
  )
)
const december26LibraryQuestions = december24LibraryQuestions.map(
  (question) => december26ReplacementsById.get(question.id) ?? question
)
const december26LibraryUnchanged =
  december24LibraryUnchanged &&
  `practice-1:${contentRevision(december26LibraryQuestions)}` ===
    DECEMBER_26_PRACTICE_LIBRARY_REVISION
const december26QuestionsById = new Map(
  december26LibraryQuestions.map((question) => [question.id, question])
)

// Freeze the last shared review edition before adding independent transfer
// situations. An expanded bank must never reinterpret a retained response.
export const DECEMBER_28_PRACTICE_LIBRARY_REVISION = 'practice-1:c9297f82'
const december28ReplacementsById = new Map(
  (december28QualityDelta.replacements as UnifiedPracticeQuestion[]).map(
    (question) => [question.id, question]
  )
)
const december28LibraryQuestions = december26LibraryQuestions.map(
  (question) => december28ReplacementsById.get(question.id) ?? question
)
const december28LibraryUnchanged =
  december26LibraryUnchanged &&
  `practice-1:${contentRevision(december28LibraryQuestions)}` ===
    DECEMBER_28_PRACTICE_LIBRARY_REVISION
const december28QuestionsById = new Map(
  december28LibraryQuestions.map((question) => [question.id, question])
)

// Retain the complete published 475-item edition before the terminology review.
// Historical sessions must keep their own wording, rationales and answer keys.
export const DECEMBER_29_PRACTICE_LIBRARY_REVISION = 'practice-1:486ed7fc'
const december29LibraryQuestions: UnifiedPracticeQuestion[] = [
  ...december28LibraryQuestions,
  ...(december29QualityDelta.additions as UnifiedPracticeQuestion[]),
]
const december29LibraryUnchanged =
  december28LibraryUnchanged &&
  `practice-1:${contentRevision(december29LibraryQuestions)}` ===
    DECEMBER_29_PRACTICE_LIBRARY_REVISION
const december29QuestionsById = new Map(
  december29LibraryQuestions.map((question) => [question.id, question])
)

export const qualityPracticeQuestions =
  generatedQualityQuestions as UnifiedPracticeQuestion[]
// Fresh attempts use the reviewed authoring contract. Original imported items
// remain available in the legacy bank route and their exact historical maps.
export const practiceLibrary: UnifiedPracticeQuestion[] =
  qualityPracticeQuestions
export const PRACTICE_LIBRARY_REVISION = `practice-1:${contentRevision(practiceLibrary)}`
const questionsById = new Map(
  practiceLibrary.map((question) => [question.id, question])
)
if (questionsById.size !== practiceLibrary.length)
  throw new Error('Practice question IDs must be unique')

export const practiceCollections: PracticeCollection[] = [
  ...practiceTopics.map((topic) => ({
    id: topic.key,
    title: topic.title,
    category: topic.category,
    count: practiceLibrary.filter(
      (question) => question.collectionId === topic.key
    ).length,
  })),
  ...evolvingCases
    .map((story) => ({
      id: `reasoning:${story.id}`,
      title: story.topic,
      category: 'Clinical reasoning',
      count: practiceLibrary.filter(
        (question) => question.collectionId === `reasoning:${story.id}`
      ).length,
    }))
    .filter((collection) => collection.count > 0),
  ...materialCollections.map((collection) => ({
    ...collection,
    count: practiceLibrary.filter(
      (question) => question.collectionId === collection.id
    ).length,
  })),
  ...progressBankCollections.map((collection) => ({
    ...collection,
    count: practiceLibrary.filter(
      (question) => question.collectionId === collection.id
    ).length,
  })),
]

export function getPracticeQuestion(
  id: string,
  revision = PRACTICE_LIBRARY_REVISION
) {
  if (revision === PRACTICE_LIBRARY_REVISION) return questionsById.get(id)
  if (
    revision === DECEMBER_29_PRACTICE_LIBRARY_REVISION &&
    december29LibraryUnchanged
  )
    return december29QuestionsById.get(id)
  if (
    revision === DECEMBER_28_PRACTICE_LIBRARY_REVISION &&
    december28LibraryUnchanged
  )
    return december28QuestionsById.get(id)
  if (
    revision === DECEMBER_26_PRACTICE_LIBRARY_REVISION &&
    december26LibraryUnchanged
  )
    return december26QuestionsById.get(id)
  if (
    revision === DECEMBER_24_PRACTICE_LIBRARY_REVISION &&
    december24LibraryUnchanged
  )
    return december24QuestionsById.get(id)
  if (
    revision === DECEMBER_21_PRACTICE_LIBRARY_REVISION &&
    december21LibraryUnchanged
  )
    return december21QuestionsById.get(id)
  if (revision === NCJMM_PRACTICE_LIBRARY_REVISION && ncjmmLibraryUnchanged)
    return ncjmmQuestionsById.get(id)
  if (
    revision === DECEMBER_PRACTICE_LIBRARY_REVISION &&
    decemberLibraryUnchanged
  )
    return decemberQuestionsById.get(id)
  if (
    revision === NOVEMBER_PRACTICE_LIBRARY_REVISION &&
    novemberLibraryUnchanged
  )
    return novemberQuestionsById.get(id)
  if (
    revision === PREVIOUS_PRACTICE_LIBRARY_REVISION &&
    octoberLibraryUnchanged
  )
    return octoberQuestionsById.get(id)
  if (revision === LEGACY_PRACTICE_LIBRARY_REVISION && previousLibraryUnchanged)
    return previousQuestionsById.get(id)
  return undefined
}

export function findPracticeCollection(value: string) {
  const normalized = value.trim().toLowerCase()
  return practiceCollections.find(
    (collection) =>
      collection.id.toLowerCase() === normalized ||
      collection.title.toLowerCase() === normalized ||
      collection.id.replace('reasoning:', '') === normalized
  )
}

export function practicePool(
  collectionId = 'all',
  level: PracticeLevel | 'all' = 'all',
  skill?: PillarId
) {
  return practiceLibrary.filter(
    (question) =>
      (collectionId === 'all' || question.collectionId === collectionId) &&
      (level === 'all' || question.level === level) &&
      (!skill || question.skill === skill)
  )
}
