import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as legacy from './remediation'
import { getRemediationPack } from './remediation-packs'
import type { RemediationPackId } from './remediation-types'
import {
  answerRemediationStep,
  loadRemediationArchive,
  loadRemediationSession,
  newRemediationSession,
  nextRemediationStep,
  readRemediationSession,
  recoverRemediationSession,
  remediationStorageNeedsRecovery,
  remediationSummary,
  RECHECK_DELAY_MS,
  saveRemediationSession,
} from './remediation-pathway'
import {
  currentLearnerScope,
  learnerStorage,
  learningDataEvent,
  remediationRecordKey,
  setLearnerScope,
} from './storage'

const start = '2026-12-11T12:00:00.000Z'
const at = (minutes: number) =>
  new Date(Date.parse(start) + minutes * 60_000).toISOString()
const addedPacks = [
  'renal-metabolic',
  'cardiorespiratory-deterioration',
] as const
function throughTransfer(packId: RemediationPackId) {
  const pack = getRemediationPack(packId)
  let session = newRemediationSession(packId, start)
  expect(saveRemediationSession(packId, session)).toBe(true)
  for (let index = 0; index < pack.steps.length - 1; index++) {
    session = answerRemediationStep(
      packId,
      session,
      pack.steps[index]!.correct,
      at(index + 1)
    )!
    expect(saveRemediationSession(packId, session)).toBe(true)
  }
  return session
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope('tester-A')
})
afterEach(() => {
  setLearnerScope(null)
  vi.restoreAllMocks()
})

describe('independent browser-only remediation pathways', () => {
  it('delegates medication without changing its record, revision, keys or retained answers', () => {
    const saved = legacy.newRemediationSession(start)
    const first = legacy.answerRemediationStep(
      saved,
      legacy.medicationRemediationPack.steps[0]!.correct,
      at(1)
    )!
    expect(legacy.saveRemediationSession(first)).toBe(true)
    const raw = learnerStorage('tester-A').getItem(legacy.REMEDIATION_KEY)
    expect(loadRemediationSession('medication-safety')).toEqual(first)
    expect(readRemediationSession('medication-safety', raw)).toEqual(first)
    expect(remediationSummary('medication-safety', first, at(1))).toEqual(
      legacy.remediationSummary(first, at(1))
    )
    expect(saveRemediationSession('medication-safety', first)).toBe(true)
    expect(learnerStorage('tester-A').getItem(legacy.REMEDIATION_KEY)).toBe(raw)
    expect(
      window.localStorage.getItem(
        'rr.learner.v2:tester-A:rapidrounds-remediation-v1:medication-safety'
      )
    ).toBeNull()
  })

  it('saves separate sessions for all packs and keeps progress independent between accounts', () => {
    const ids: RemediationPackId[] = ['medication-safety', ...addedPacks]
    for (const packId of ids) {
      const session = newRemediationSession(packId, start)
      expect(saveRemediationSession(packId, session)).toBe(true)
    }
    const renal = loadRemediationSession('renal-metabolic')!
    const answer = answerRemediationStep(
      'renal-metabolic',
      renal,
      getRemediationPack('renal-metabolic').steps[0]!.correct,
      at(1)
    )!
    expect(saveRemediationSession('renal-metabolic', answer)).toBe(true)
    expect(
      loadRemediationSession('cardiorespiratory-deterioration')!.answers
    ).toEqual([])
    expect(loadRemediationSession('medication-safety')!.answers).toEqual([])
    setLearnerScope('tester-B')
    for (const packId of ids) expect(loadRemediationSession(packId)).toBeNull()
    expect(saveRemediationSession('renal-metabolic', answer)).toBe(false)
    const own = newRemediationSession('renal-metabolic', at(2))
    expect(saveRemediationSession('renal-metabolic', own)).toBe(true)
    setLearnerScope('tester-A')
    expect(loadRemediationSession('renal-metabolic')).toEqual(answer)
    learnerStorage('tester-A').clear()
    expect(
      learnerStorage('tester-B').getItem(
        remediationRecordKey('renal-metabolic')
      )
    ).not.toBeNull()
  })

  it.each(addedPacks)(
    'keeps the exact 24-hour boundary and raw outcome separate for %s',
    (packId) => {
      const pack = getRemediationPack(packId)
      const saved = throughTransfer(packId)
      const due = new Date(
        Date.parse(saved.updatedAt) + RECHECK_DELAY_MS
      ).toISOString()
      const before = new Date(Date.parse(due) - 1).toISOString()
      expect(saved.dueAt).toBe(due)
      expect(loadRemediationSession(packId)).toEqual(saved)
      expect(nextRemediationStep(packId, saved, before)).toBeNull()
      expect(
        answerRemediationStep(packId, saved, pack.steps.at(-1)!.correct, before)
      ).toBeNull()
      expect(remediationSummary(packId, saved, before)).toMatchObject({
        waiting: true,
        complete: false,
        recheck: 'pending',
      })
      expect(nextRemediationStep(packId, saved, due)?.phase).toBe('recheck')
      expect(remediationSummary(packId, saved, due).recheck).toBe('due')
      const finished = answerRemediationStep(
        packId,
        saved,
        pack.steps.at(-1)!.correct,
        due
      )!
      expect(saveRemediationSession(packId, finished)).toBe(true)
      expect(remediationSummary(packId, finished, due)).toMatchObject({
        earned: pack.steps.length,
        possible: pack.steps.length,
        complete: true,
        recheck: 'correct',
      })
      expect(remediationSummary(packId, finished, due)).not.toHaveProperty(
        'mastery'
      )
      expect(
        answerRemediationStep(packId, finished, pack.steps[0]!.correct, due)
      ).toBeNull()
    }
  )

  it.each(addedPacks)(
    'rejects malformed, wrong-pack, stale-revision and early-unlock state for %s',
    (packId) => {
      const saved = throughTransfer(packId)
      for (const value of [
        { ...saved, revision: 'old' },
        { ...saved, packId: 'medication-safety' },
        { ...saved, ownerId: '' },
        { ...saved, formatVersion: 2 },
        { ...saved, answers: [...saved.answers].reverse() },
        {
          ...saved,
          answers: saved.answers.map((answer, index) =>
            index ? answer : { ...answer, selected: 'unknown' }
          ),
        },
        { ...saved, dueAt: saved.updatedAt },
        { ...saved, updatedAt: start },
        { ...saved, added: true },
      ])
        expect(readRemediationSession(packId, JSON.stringify(value))).toBeNull()
      expect(readRemediationSession(packId, ' '.repeat(20_001))).toBeNull()
      expect(readRemediationSession(packId, '{')).toBeNull()
      expect(readRemediationSession(packId, null)).toBeNull()
      const other =
        packId === 'renal-metabolic'
          ? 'cardiorespiratory-deterioration'
          : 'renal-metabolic'
      expect(nextRemediationStep(other, saved, saved.dueAt!)).toBeNull()
      expect(answerRemediationStep(other, saved, 'A', saved.dueAt!)).toBeNull()
      expect(saveRemediationSession(other, saved)).toBe(false)
      expect(() => remediationSummary(other, saved)).toThrow('another pathway')
    }
  )

  it('preserves committed prefixes and rejects stale tabs, answer changes and replacement attempts', () => {
    const id = 'renal-metabolic'
    const pack = getRemediationPack(id)
    const original = newRemediationSession(id, start)
    expect(saveRemediationSession(id, original)).toBe(true)
    const first = answerRemediationStep(
      id,
      original,
      pack.steps[0]!.correct,
      at(1)
    )!
    expect(saveRemediationSession(id, first)).toBe(true)
    expect(saveRemediationSession(id, original)).toBe(false)
    const different = pack.steps[0]!.options.find(
      (option) => option.id !== pack.steps[0]!.correct
    )!.id
    expect(
      saveRemediationSession(id, {
        ...first,
        answers: [{ ...first.answers[0]!, selected: different }],
      })
    ).toBe(false)
    const second = answerRemediationStep(
      id,
      first,
      pack.steps[1]!.correct,
      at(2)
    )!
    const third = answerRemediationStep(
      id,
      second,
      pack.steps[2]!.correct,
      at(3)
    )!
    expect(saveRemediationSession(id, third)).toBe(false)
    expect(saveRemediationSession(id, newRemediationSession(id, at(4)))).toBe(
      false
    )
    expect(loadRemediationSession(id)).toEqual(first)
  })

  it.each(addedPacks)(
    'preserves an incompatible exact snapshot before explicit recovery for %s',
    (packId) => {
      const raw = JSON.stringify({
        ...newRemediationSession(packId, start),
        revision: 'previous-published-version',
      })
      learnerStorage('tester-A').setItem(remediationRecordKey(packId), raw)
      expect(loadRemediationSession(packId)).toBeNull()
      expect(remediationStorageNeedsRecovery(packId)).toBe(true)
      const fresh = recoverRemediationSession(packId, at(1))!
      expect(fresh.answers).toEqual([])
      expect(loadRemediationSession(packId)).toEqual(fresh)
      expect(loadRemediationArchive(packId)).toEqual([
        { archivedAt: at(1), raw },
      ])
      expect(remediationStorageNeedsRecovery(packId)).toBe(false)
      expect(recoverRemediationSession(packId, at(2))).toBeNull()
      const other =
        packId === 'renal-metabolic'
          ? 'cardiorespiratory-deterioration'
          : 'renal-metabolic'
      expect(loadRemediationArchive(other)).toEqual([])
    }
  )

  it('keeps active data when archive writing fails or the archive cannot preserve another snapshot', () => {
    const packId = 'renal-metabolic'
    const raw = '{old-unreadable-review}'
    const key = remediationRecordKey(packId)
    const archiveKey = remediationRecordKey(packId, true)
    learnerStorage('tester-A').setItem(key, raw)
    const original = Storage.prototype.setItem
    const write = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (this: Storage, name, value) {
        if (name.endsWith(archiveKey))
          throw new DOMException('Full', 'QuotaExceededError')
        return original.call(this, name, value)
      })
    expect(recoverRemediationSession(packId, at(1))).toBeNull()
    expect(learnerStorage('tester-A').getItem(key)).toBe(raw)
    write.mockRestore()
    learnerStorage('tester-A').setItem(
      archiveKey,
      JSON.stringify(
        Array.from({ length: 10 }, () => ({ archivedAt: start, raw: 'kept' }))
      )
    )
    expect(recoverRemediationSession(packId, at(1))).toBeNull()
    expect(learnerStorage('tester-A').getItem(key)).toBe(raw)
  })

  it('cannot remove another owner’s active review when scope changes during recovery', () => {
    const packId = 'cardiorespiratory-deterioration'
    const key = remediationRecordKey(packId)
    const archiveKey = remediationRecordKey(packId, true)
    learnerStorage('tester-A').setItem(key, 'prior-A')
    learnerStorage('tester-B').setItem(key, 'prior-B')
    const switchOwner = (event: Event) => {
      if ((event as CustomEvent).detail?.key === archiveKey)
        setLearnerScope('tester-B')
    }
    window.addEventListener(learningDataEvent, switchOwner)
    try {
      expect(recoverRemediationSession(packId, at(1))).toBeNull()
      expect(currentLearnerScope()).toBe('tester-B')
      expect(learnerStorage('tester-A').getItem(key)).toBe('prior-A')
      expect(learnerStorage('tester-B').getItem(key)).toBe('prior-B')
    } finally {
      window.removeEventListener(learningDataEvent, switchOwner)
    }
  })
})
