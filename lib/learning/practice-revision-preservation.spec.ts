import { beforeEach, describe, expect, it, vi } from 'vitest'
import published from './archives/practice-2026-12-21.json'
import november from './archives/practice-2026-11-02.json'
import december from './archives/practice-2026-12-06.json'
import { loadPractice } from '@/lib/cjis/practice'
import { contentRevision } from './sessions'
import { learningStorage, setLearnerScope } from './storage'

// Deliberately change an answer key in a TEST-ONLY current-bank fixture. An old
// attempt must still score against its frozen definition, even when today's
// definition with the same ID has different wording and a different answer.
vi.mock('./quality-practice.generated.json', async () => {
  const { default: snapshot } = await import(
    './archives/practice-2026-12-21.json'
  )
  const revised = JSON.parse(JSON.stringify(snapshot)) as typeof snapshot
  const question = revised.find((q) => q.context.includes('infusion trigger'))!
  question.context =
    'Current fixture: the antibiotic infusion was stopped and its tubing disconnected.'
  question.correct = [
    question.options.find((o) => !question.correct.includes(o.id))!.id,
  ]
  revised.push({ ...revised[0]!, id: 'new-reviewed-revision-fixture' })
  return { default: revised }
})

import {
  DECEMBER_21_PRACTICE_LIBRARY_REVISION,
  DECEMBER_PRACTICE_LIBRARY_REVISION,
  LEGACY_PRACTICE_LIBRARY_REVISION,
  NCJMM_PRACTICE_LIBRARY_REVISION,
  NOVEMBER_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  PREVIOUS_PRACTICE_LIBRARY_REVISION,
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

const infusion = published.find((q) => q.context.includes('infusion trigger'))!
const infusionIds = [
  infusion.id,
  ...published
    .filter((q) => q.id !== infusion.id)
    .slice(0, 4)
    .map((q) => q.id),
]
const timestamp = '2026-12-21T12:00:00.000Z'
function saved(
  revision = DECEMBER_21_PRACTICE_LIBRARY_REVISION,
  ids = infusionIds,
  complete = false
): UnifiedPracticeSession {
  const committed = complete ? 5 : 1
  return {
    id: complete ? 'published-completed-check' : 'published-paused-check',
    revision,
    mode: 'check',
    surface: 'practice',
    collectionId: 'all',
    title: 'All topics',
    level: 'all',
    ids,
    index: complete ? 4 : 1,
    answers: ids.slice(0, committed).map((id) => ({
      selected: getPracticeQuestion(id, revision)!.correct[0]!,
      assisted: false,
    })),
    selected: complete
      ? ''
      : getPracticeQuestion(ids[1]!, revision)!.options[1]!.id,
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

describe('published practice revision preservation after a current-bank edit', () => {
  it('freezes the exact published 340 definitions and the earlier 320 prefix', () => {
    expect(published).toHaveLength(340)
    expect(`practice-1:${contentRevision(published)}`).toBe(
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )
    expect(DECEMBER_21_PRACTICE_LIBRARY_REVISION).toBe('practice-1:3e2b6b53')
    expect(`practice-1:${contentRevision(published.slice(0, 320))}`).toBe(
      NCJMM_PRACTICE_LIBRARY_REVISION
    )
    for (const original of published)
      expect(
        getPracticeQuestion(original.id, DECEMBER_21_PRACTICE_LIBRARY_REVISION)
      ).toEqual(original)
    for (const original of published.slice(0, 320))
      expect(
        getPracticeQuestion(original.id, NCJMM_PRACTICE_LIBRARY_REVISION)
      ).toEqual(original)
  })

  it('retains the old infusion wording and key while fresh lookups use the changed definition', () => {
    const historical = getPracticeQuestion(
      infusion.id,
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )!
    const current = getPracticeQuestion(infusion.id)!
    expect(historical.context).toContain(
      'the infusion trigger has remained disconnected'
    )
    expect(historical.correct).toEqual(infusion.correct)
    expect(current.context).toContain('the antibiotic infusion was stopped')
    expect(current.correct).not.toEqual(historical.correct)
    expect(current).not.toBe(historical)
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )
    expect(
      practiceLibrary.some((q) => q.id === 'new-reviewed-revision-fixture')
    ).toBe(true)
    expect(
      getPracticeQuestion(
        'new-reviewed-revision-fixture',
        DECEMBER_21_PRACTICE_LIBRARY_REVISION
      )
    ).toBeUndefined()
    expect(getPracticeQuestion(infusion.id, 'unknown-revision')).toBeUndefined()
    expect(
      createPracticeSession({
        mode: 'check',
        count: 5,
        id: 'new-current-check',
      })?.revision
    ).toBe(PRACTICE_LIBRARY_REVISION)
  })

  it('resumes the committed answer and unsubmitted draft without writing or changing the stored review', () => {
    const paused = saved()
    const raw = JSON.stringify([paused], null, 2)
    learningStorage.setItem(PRACTICE_SESSIONS_KEY, raw)
    const restored = readPracticeSessions(
      learningStorage.getItem(PRACTICE_SESSIONS_KEY)
    )[0]!
    expect(restored).toEqual(paused)
    expect(restored.answers[0]!.selected).toBe(infusion.correct[0])
    expect(
      getPracticeQuestion(restored.ids[0]!, restored.revision)?.context
    ).toBe(infusion.context)
    expect(learningStorage.getItem(PRACTICE_SESSIONS_KEY)).toBe(raw)
    expect(practiceAttemptRecord(restored)).toMatchObject({
      correct: 1,
      answered: 1,
      revision: DECEMBER_21_PRACTICE_LIBRARY_REVISION,
    })
  })

  it('keeps completed grading at five of five even when the current key for the infusion item has changed', () => {
    const complete = saved(
      DECEMBER_21_PRACTICE_LIBRARY_REVISION,
      infusionIds,
      true
    )
    const raw = JSON.stringify([complete])
    const restored = readPracticeSessions(raw)[0]!
    expect(restored).toEqual(complete)
    expect(practiceAttemptRecord(restored)).toMatchObject({
      correct: 5,
      answered: 5,
      revision: DECEMBER_21_PRACTICE_LIBRARY_REVISION,
      responses: complete.ids.map((itemId, index) => ({
        itemId,
        selected: [complete.answers[index]!.selected],
        assisted: false,
        skipped: false,
      })),
    })
    expect(
      practiceAttemptRecord(restored).itemOutcomes?.every(
        (o) =>
          o.revision === DECEMBER_21_PRACTICE_LIBRARY_REVISION && o.earned === 1
      )
    ).toBe(true)
    expect(JSON.stringify(restored)).toBe(JSON.stringify(complete))
  })

  it('still restores and grades all earlier supported libraries against their original keys', () => {
    const legacyIds = loadPractice('acute_mi')
      .items.slice(0, 5)
      .map((q) => q.id)
    for (const [revision, ids] of [
      [LEGACY_PRACTICE_LIBRARY_REVISION, legacyIds],
      [PREVIOUS_PRACTICE_LIBRARY_REVISION, legacyIds],
      [
        NOVEMBER_PRACTICE_LIBRARY_REVISION,
        november.slice(0, 5).map((q) => q.id),
      ],
      [
        DECEMBER_PRACTICE_LIBRARY_REVISION,
        december.slice(0, 5).map((q) => q.id),
      ],
      [NCJMM_PRACTICE_LIBRARY_REVISION, infusionIds],
    ] as const) {
      const complete = saved(revision, [...ids], true)
      const restored = readPracticeSessions(JSON.stringify([complete]))[0]!
      expect(restored, revision).toEqual(complete)
      expect(practiceAttemptRecord(restored)).toMatchObject({
        correct: 5,
        answered: 5,
        revision,
      })
    }
  })
})
