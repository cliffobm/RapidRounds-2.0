import { beforeEach, describe, expect, it } from 'vitest'
import december21 from './archives/practice-2026-12-21.json'
import published from './archives/practice-2026-12-24.json'
import december24Delta from './archives/practice-2026-12-24.delta.json'
import { historyKey, readAttempts } from './attempt-history'
import { learningEvidence } from './learning-evidence'
import type { PillarId } from './pillars'
import {
  DECEMBER_24_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  practiceLibrary,
} from './practice-library'
import {
  createPracticeSession,
  PRACTICE_SESSIONS_KEY,
  practiceAttemptRecord,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from './practice-session'
import { readProgress } from './progress'
import { contentRevision } from './sessions'
import { learningStorage, setLearnerScope } from './storage'

const reviewedSkills = [
  {
    id: 'v2-legacy-ngn-sepsis-organ-dysfunction',
    oldSkill: 'recognize_cues',
    newSkill: 'analyze_cues',
  },
  {
    id: 'v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery',
    oldSkill: 'evaluate_outcomes',
    newSkill: 'take_action',
  },
] as const
const timestamp = '2026-12-24T12:00:00.000Z'
const changedCollections = new Set(
  reviewedSkills.map(
    ({ id }) => published.find((q) => q.id === id)!.collectionId
  )
)
const completedIds = [
  ...reviewedSkills.map(({ id }) => id),
  ...published
    .filter((q) => !changedCollections.has(q.collectionId))
    .slice(0, 3)
    .map((q) => q.id),
]

function session({
  ids = completedIds,
  revision = DECEMBER_24_PRACTICE_LIBRARY_REVISION,
  mode = 'check',
  complete = true,
  skill,
}: {
  ids?: string[]
  revision?: string
  mode?: 'guided' | 'check'
  complete?: boolean
  skill?: PillarId
} = {}): UnifiedPracticeSession {
  const answered = complete ? ids.length : mode === 'guided' ? 2 : 1
  const selected = complete
    ? ''
    : getPracticeQuestion(ids[1]!, revision)!.correct[0]!
  return {
    id: complete ? 'december24-completed-review' : `december24-paused-${mode}`,
    revision,
    mode,
    surface: 'practice',
    ...(skill ? { skill } : {}),
    collectionId: 'all',
    title: 'All topics',
    level: 'all',
    ids,
    index: complete ? ids.length - 1 : 1,
    answers: ids.slice(0, answered).map((id) => ({
      selected: getPracticeQuestion(id, revision)!.correct[0]!,
      assisted: false,
    })),
    selected,
    assisted: false,
    complete,
    startedAt: timestamp,
    updatedAt: timestamp,
  }
}

beforeEach(() => {
  setLearnerScope(null)
  window.localStorage.clear()
})

describe('clinical review preserves the published 350-question edition', () => {
  it('reconstructs the complete ordered historical edition using only the frozen base and 11-item delta', () => {
    expect(december21).toHaveLength(340)
    expect(december24Delta.replacements).toHaveLength(1)
    expect(december24Delta.additions).toHaveLength(10)
    const original = new Map(
      december21.map((question) => [question.id, question])
    )
    for (const question of december24Delta.replacements) {
      expect(original.has(question.id)).toBe(true)
      original.set(question.id, question)
    }
    for (const question of december24Delta.additions) {
      expect(original.has(question.id)).toBe(false)
      original.set(question.id, question)
    }
    const reconstructed = [...original.values()]
    expect(reconstructed).toEqual(published)
    expect(`practice-1:${contentRevision(reconstructed)}`).toBe(
      'practice-1:6398c4de'
    )
    // The production resolver is hash-guarded against this exact reconstruction.
    expect(
      reconstructed.map((question) =>
        getPracticeQuestion(question.id, DECEMBER_24_PRACTICE_LIBRARY_REVISION)
      )
    ).toEqual(published)
  })

  it('resolves every original definition, key and stable ID through its immutable revision', () => {
    expect(published).toHaveLength(350)
    expect(DECEMBER_24_PRACTICE_LIBRARY_REVISION).toBe('practice-1:6398c4de')
    expect(`practice-1:${contentRevision(published)}`).toBe(
      DECEMBER_24_PRACTICE_LIBRARY_REVISION
    )
    expect(new Set(published.map((q) => q.id)).size).toBe(350)
    expect(
      practiceLibrary
        .slice(0, published.length)
        .map((q) => q.id)
        .sort()
    ).toEqual(published.map((q) => q.id).sort())
    for (const original of published) {
      const restored = getPracticeQuestion(
        original.id,
        DECEMBER_24_PRACTICE_LIBRARY_REVISION
      )
      expect(restored, original.id).toEqual(original)
      expect(restored!.correct, original.id).toEqual(original.correct)
    }
    expect(
      getPracticeQuestion('unknown-item', DECEMBER_24_PRACTICE_LIBRARY_REVISION)
    ).toBeUndefined()
    expect(
      getPracticeQuestion(published[0]!.id, 'unknown-revision')
    ).toBeUndefined()
  })

  it('keeps all six reviewed items at their original answer letter and index', () => {
    const reviewedKeys = [
      ['v2-legacy-ngn-acs-ischemic-injury', 'B', 1],
      ['v2-legacy-ngn-heart-sound-murmur-timing', 'C', 2],
      ['v2-legacy-ngn-ventilation-pressure-clearance', 'C', 2],
      ['v2-legacy-ngn-sedation-agitation-assessment', 'D', 3],
      ['v2-legacy-ngn-sepsis-organ-dysfunction', 'C', 2],
      [reviewedSkills[1].id, 'C', 2],
    ] as const
    for (const [id, letter, index] of reviewedKeys) {
      const original = published.find((q) => q.id === id)!
      const archived = getPracticeQuestion(
        id,
        DECEMBER_24_PRACTICE_LIBRARY_REVISION
      )!
      const current = getPracticeQuestion(id)!
      expect(archived.correct, id).toEqual([letter])
      expect(archived.options[index]!.id, id).toBe(letter)
      expect(archived, id).toEqual(original)
      expect(current.correct, id).toEqual([letter])
      expect(current.options[index]!.id, id).toBe(letter)
      expect(
        current.options.map((option) => option.id),
        id
      ).toEqual(archived.options.map((option) => option.id))
    }
  })

  it.each(reviewedSkills)(
    'keeps the original $oldSkill tag when replaying $id',
    ({ id, oldSkill, newSkill }) => {
      const original = published.find((q) => q.id === id)!
      const archived = getPracticeQuestion(
        id,
        DECEMBER_24_PRACTICE_LIBRARY_REVISION
      )!
      const current = getPracticeQuestion(id)!
      expect(archived).toEqual(original)
      expect(archived.skill).toBe(oldSkill)
      expect(current.skill).toBe(newSkill)
      expect(current.revision).not.toBe(archived.revision)
      expect(current).not.toBe(archived)
    }
  )

  for (const { id, oldSkill } of reviewedSkills) {
    it.each(['check', 'guided'] as const)(
      `resumes a published ${oldSkill} %s session with its committed answers and draft intact`,
      (mode) => {
        const ids = [
          id,
          ...published
            .filter((q) => q.id !== id && q.skill === oldSkill)
            .slice(0, 4)
            .map((q) => q.id),
        ]
        const paused = session({ ids, complete: false, mode, skill: oldSkill })
        const raw = JSON.stringify([paused], null, 2)
        learningStorage.setItem(PRACTICE_SESSIONS_KEY, raw)
        const restored = readPracticeSessions(
          learningStorage.getItem(PRACTICE_SESSIONS_KEY)
        )[0]!
        expect(restored).toEqual(paused)
        expect(
          getPracticeQuestion(restored.ids[0]!, restored.revision)?.skill
        ).toBe(oldSkill)
        expect(learningStorage.getItem(PRACTICE_SESSIONS_KEY)).toBe(raw)
      }
    )
  }

  it('rebuilds historical grades and progress evidence from the saved edition without remapping stored attempts', () => {
    const complete = session()
    const rawSession = JSON.stringify([complete], null, 2)
    learningStorage.setItem(PRACTICE_SESSIONS_KEY, rawSession)
    const restored = readPracticeSessions(rawSession)[0]!
    expect(restored).toEqual(complete)
    const tracked = practiceAttemptRecord(restored)
    expect(tracked).toMatchObject({
      revision: DECEMBER_24_PRACTICE_LIBRARY_REVISION,
      correct: 5,
      answered: 5,
    })
    for (const { id, oldSkill } of reviewedSkills) {
      expect(
        tracked.itemOutcomes!.find((item) => item.itemId === id)
      ).toMatchObject({
        itemId: id,
        revision: DECEMBER_24_PRACTICE_LIBRARY_REVISION,
        skill: oldSkill,
        earned: 1,
      })
      expect(tracked.skills).toContainEqual(
        expect.objectContaining({
          skill: oldSkill,
          correct: expect.any(Number),
        })
      )
    }

    const recovered = readProgress()
    expect(recovered.storageUnavailable).toBe(false)
    expect(recovered.attempts).toEqual([
      practiceAttemptRecord(restored, 'saved'),
    ])
    expect(recovered.attempts[0]!.itemOutcomes).toEqual(tracked.itemOutcomes)
    const rawAttempt = JSON.stringify([tracked], null, 2)
    learningStorage.setItem(historyKey, rawAttempt)
    const attempts = readAttempts(learningStorage.getItem(historyKey))
    expect(attempts).toEqual([tracked])
    expect(readProgress().attempts).toEqual([tracked])
    const evidence = learningEvidence(attempts)
    for (const { id, oldSkill } of reviewedSkills) {
      const original = published.find((q) => q.id === id)!
      expect(
        evidence.find((topic) => topic.topicId === original.collectionId)
          ?.skills
      ).toEqual([
        expect.objectContaining({
          skill: oldSkill,
          count: 1,
          earned: 1,
          possible: 1,
        }),
      ])
    }
    expect(learningStorage.getItem(PRACTICE_SESSIONS_KEY)).toBe(rawSession)
    expect(learningStorage.getItem(historyKey)).toBe(rawAttempt)
  })

  it('starts fresh sessions and records fresh skill evidence under the reviewed edition', () => {
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_24_PRACTICE_LIBRARY_REVISION
    )
    const fresh = createPracticeSession({
      mode: 'check',
      count: 5,
      id: 'fresh-clinical-review',
      previousSessions: [],
      previousAttempts: [],
    })!
    expect(fresh.revision).toBe(PRACTICE_LIBRARY_REVISION)
    expect(readPracticeSessions(JSON.stringify([fresh]))).toEqual([fresh])
    const current = practiceAttemptRecord(session({ revision: fresh.revision }))
    for (const { id, newSkill } of reviewedSkills)
      expect(
        current.itemOutcomes!.find((item) => item.itemId === id)
      ).toMatchObject({
        revision: PRACTICE_LIBRARY_REVISION,
        skill: newSkill,
        earned: 1,
      })
  })
})
