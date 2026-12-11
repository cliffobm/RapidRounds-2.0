import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answerRemediationStep,
  loadRemediationSession,
  loadRemediationArchive,
  medicationRemediationPack,
  newRemediationSession,
  nextRemediationStep,
  readRemediationSession,
  RECHECK_DELAY_MS,
  REMEDIATION_KEY,
  REMEDIATION_ARCHIVE_KEY,
  recoverRemediationSession,
  remediationStorageNeedsRecovery,
  remediationSummary,
  saveRemediationSession,
  type RemediationSession,
} from './remediation'
import { learnerStorage, setLearnerScope } from './storage'
import published from './__fixtures__/published-medication-fa5f477.json'
import * as pathway from './remediation-pathway'

const start = '2026-12-10T12:00:00.000Z'
const at = (minutes: number) =>
  new Date(Date.parse(start) + minutes * 60_000).toISOString()
function throughTransfer() {
  let session = newRemediationSession(start)
  for (let index = 0; index < 8; index++) {
    session = answerRemediationStep(
      session,
      medicationRemediationPack.steps[index]!.correct,
      at(index + 1)
    )!
  }
  return session
}

describe('medication safety remediation', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setLearnerScope('tester-A')
  })
  afterEach(() => {
    setLearnerScope(null)
    vi.restoreAllMocks()
  })

  it.each(published.sessions)(
    'preserves the fa5f477 published $state record before explicit recovery without regrading prior answers',
    (fixture) => {
      expect(published.sourceCommit).toBe(
        'fa5f477e3303675a4ed246fe5ec75515448e1f96'
      )
      expect(published.synthetic).toBe(true)
      expect(published.publishedRevision).toBe('med-review-1:d840cb87')
      expect(fixture.session.ownerId).toBeNull()
      expect(fixture.session.answers).toHaveLength(fixture.expectedPriorCorrect)
      expect(medicationRemediationPack.revision).not.toBe(
        published.publishedRevision
      )
      const old = {
        ...fixture.session,
        ownerId: 'tester-A',
      } as RemediationSession
      const raw = `  ${JSON.stringify(old)}\n`
      const storage = learnerStorage('tester-A')
      storage.setItem(REMEDIATION_KEY, raw)
      expect(readRemediationSession(raw)).toBeNull()
      expect(loadRemediationSession()).toBeNull()
      expect(remediationStorageNeedsRecovery()).toBe(true)
      expect(nextRemediationStep(old, old.dueAt!)).toBeNull()
      expect(() => remediationSummary(old, old.dueAt!)).toThrow('current pack')
      expect(saveRemediationSession(old)).toBe(false)
      expect(
        pathway.readRemediationSession('medication-safety', raw)
      ).toBeNull()
      expect(pathway.loadRemediationSession('medication-safety')).toBeNull()
      expect(
        pathway.nextRemediationStep(
          'medication-safety',
          old as pathway.RemediationSession,
          old.dueAt!
        )
      ).toBeNull()
      expect(() =>
        pathway.remediationSummary(
          'medication-safety',
          old as pathway.RemediationSession,
          old.dueAt!
        )
      ).toThrow('current pack')
      expect(
        saveRemediationSession(
          newRemediationSession('2026-12-13T12:00:00.000Z')
        )
      ).toBe(false)
      expect(storage.getItem(REMEDIATION_KEY)).toBe(raw)

      const restart = '2026-12-13T12:00:00.000Z'
      const fresh =
        fixture.state === 'waiting'
          ? recoverRemediationSession(restart)!
          : pathway.recoverRemediationSession('medication-safety', restart)!
      expect(fresh).not.toBeNull()
      expect(fresh.id).not.toBe(old.id)
      expect(fresh.revision).toBe(medicationRemediationPack.revision)
      expect(fresh.answers).toEqual([])
      expect(fresh.dueAt).toBeNull()
      expect(loadRemediationArchive()).toEqual([{ archivedAt: restart, raw }])
      expect(pathway.loadRemediationArchive('medication-safety')).toEqual([
        { archivedAt: restart, raw },
      ])
      expect(loadRemediationSession()).toEqual(fresh)
      expect(pathway.loadRemediationSession('medication-safety')).toEqual(fresh)
      expect(remediationSummary(fresh, restart)).toMatchObject({
        earned: 0,
        possible: 0,
        complete: false,
        recheck: 'pending',
        dueAt: null,
      })
      expect(nextRemediationStep(fresh, restart)?.id).toBe(
        medicationRemediationPack.steps[0]!.id
      )
      expect(
        pathway.recoverRemediationSession('medication-safety', restart)
      ).toBeNull()
      const first = pathway.answerRemediationStep(
        'medication-safety',
        fresh as pathway.RemediationSession,
        medicationRemediationPack.steps[0]!.correct,
        '2026-12-13T12:01:00.000Z'
      )!
      expect(pathway.saveRemediationSession('medication-safety', first)).toBe(
        true
      )
      expect(remediationSummary(first)).toMatchObject({
        earned: 1,
        possible: 1,
        complete: false,
        recheck: 'pending',
        dueAt: null,
      })
      expect(loadRemediationArchive()).toEqual([{ archivedAt: restart, raw }])
      setLearnerScope('tester-B')
      expect(loadRemediationSession()).toBeNull()
      expect(loadRemediationArchive()).toEqual([])
      setLearnerScope('tester-A')
      expect(loadRemediationArchive()).toEqual([{ archivedAt: restart, raw }])
    }
  )

  it('offers distinct questions through diagnosis, support, prioritization, transfer and a later recheck', () => {
    const steps = medicationRemediationPack.steps
    expect(new Set(steps.map((step) => step.id)).size).toBe(9)
    expect(steps.map((step) => step.phase)).toEqual([
      'diagnostic',
      'diagnostic',
      'focused',
      'focused',
      'priority',
      'priority',
      'transfer',
      'transfer',
      'recheck',
    ])
    for (const step of steps) {
      expect(step.options).toHaveLength(4)
      expect(new Set(step.options.map((option) => option.id)).size).toBe(4)
      expect(
        step.options.filter((option) => option.id === step.correct)
      ).toHaveLength(1)
      expect(
        step.options.every((option) => option.explanation.length > 30)
      ).toBe(true)
      expect(step.sources.length).toBeGreaterThan(0)
    }
    expect(medicationRemediationPack.reviewStatus).toBe('educational-draft')
  })

  it('records one answer without mutating earlier responses and reports raw credit', () => {
    const session = newRemediationSession(start)
    const first = answerRemediationStep(session, 'A', at(1))!
    const second = answerRemediationStep(
      first,
      medicationRemediationPack.steps[1]!.correct,
      at(2)
    )!
    expect(session.answers).toEqual([])
    expect(first.answers).toHaveLength(1)
    expect(second.answers[0]).toEqual(first.answers[0])
    expect(remediationSummary(second, at(2))).toMatchObject({
      earned: 1,
      possible: 2,
      percentage: 50,
      complete: false,
      recheck: 'pending',
    })
    expect(nextRemediationStep(second, at(2))?.id).toBe(
      medicationRemediationPack.steps[2]!.id
    )
    expect(answerRemediationStep(second, 'unknown', at(3))).toBeNull()
    expect(answerRemediationStep(second, 'A', start)).toBeNull()
  })

  it('keeps the different-item recheck unavailable until exactly 24 hours after transfer', () => {
    const session = throughTransfer()
    const due = new Date(Date.parse(at(8)) + RECHECK_DELAY_MS).toISOString()
    const justBefore = new Date(Date.parse(due) - 1).toISOString()
    expect(session.dueAt).toBe(due)
    expect(remediationSummary(session, justBefore)).toMatchObject({
      earned: 8,
      possible: 8,
      waiting: true,
      complete: false,
      recheck: 'pending',
    })
    expect(nextRemediationStep(session, justBefore)).toBeNull()
    expect(answerRemediationStep(session, 'B', justBefore)).toBeNull()
    expect(nextRemediationStep(session, due)?.phase).toBe('recheck')
    expect(remediationSummary(session, due).recheck).toBe('due')
    const complete = answerRemediationStep(session, 'B', due)!
    expect(remediationSummary(complete, due)).toMatchObject({
      earned: 9,
      possible: 9,
      percentage: 100,
      waiting: false,
      complete: true,
      recheck: 'correct',
    })
    expect(nextRemediationStep(complete, due)).toBeNull()
    expect(answerRemediationStep(complete, 'A', due)).toBeNull()
  })

  it('reports a missed independent recheck without turning guided success into mastery', () => {
    const session = throughTransfer()
    const final = answerRemediationStep(session, 'A', session.dueAt!)!
    expect(remediationSummary(final, session.dueAt!)).toMatchObject({
      earned: 8,
      possible: 9,
      recheck: 'incorrect',
      complete: true,
    })
    expect(remediationSummary(final)).not.toHaveProperty('mastery')
  })

  it('rejects malformed, reordered, stale-revision and prematurely unlocked records', () => {
    const valid = throughTransfer()
    expect(readRemediationSession(JSON.stringify(valid))).toEqual(valid)
    for (const value of [
      { ...valid, revision: 'old-revision' },
      { ...valid, formatVersion: 2 },
      { ...valid, dueAt: at(8) },
      { ...valid, updatedAt: start },
      { ...valid, extra: true },
      { ...valid, answers: [...valid.answers].reverse() },
      {
        ...valid,
        answers: valid.answers.map((a, i) =>
          i ? a : { ...a, selected: 'unknown' }
        ),
      },
      {
        ...valid,
        answers: [
          ...valid.answers,
          {
            itemId: medicationRemediationPack.steps[8]!.id,
            selected: 'B',
            answeredAt: at(9),
          },
        ],
        updatedAt: at(9),
      },
    ])
      expect(readRemediationSession(JSON.stringify(value))).toBeNull()
    expect(readRemediationSession('{')).toBeNull()
    expect(readRemediationSession(' '.repeat(20_001))).toBeNull()
    expect(readRemediationSession(null)).toBeNull()
  })

  it('resumes account-specific browser progress without allowing stale tabs or new sessions to replace it', () => {
    const session = newRemediationSession(start)
    expect(saveRemediationSession(session)).toBe(true)
    const first = answerRemediationStep(session, 'B', at(1))!
    expect(saveRemediationSession(first)).toBe(true)
    expect(loadRemediationSession()).toEqual(first)
    expect(saveRemediationSession(session)).toBe(false)
    expect(saveRemediationSession(newRemediationSession(start))).toBe(false)
    const changed = {
      ...first,
      answers: [{ ...first.answers[0]!, selected: 'A' }],
    }
    expect(saveRemediationSession(changed)).toBe(false)
    expect(loadRemediationSession()).toEqual(first)
    expect(saveRemediationSession(first)).toBe(true)
  })

  it('binds saves to their owner across account switching and logout', () => {
    const accountA = newRemediationSession(start)
    expect(saveRemediationSession(accountA)).toBe(true)
    setLearnerScope('tester-B')
    expect(loadRemediationSession()).toBeNull()
    expect(saveRemediationSession(accountA)).toBe(false)
    const accountB = newRemediationSession(start)
    expect(saveRemediationSession(accountB)).toBe(true)
    setLearnerScope(null)
    expect(loadRemediationSession()).toBeNull()
    expect(saveRemediationSession(accountB)).toBe(false)
    setLearnerScope('tester-A')
    expect(loadRemediationSession()?.id).toBe(accountA.id)
    setLearnerScope('tester-B')
    expect(loadRemediationSession()?.id).toBe(accountB.id)
  })

  it('does not replace an unreadable retained record and surfaces storage failure', () => {
    learnerStorage('tester-A').setItem(REMEDIATION_KEY, '{')
    expect(saveRemediationSession(newRemediationSession(start))).toBe(false)
    expect(loadRemediationSession()).toBeNull()
    learnerStorage('tester-A').removeItem(REMEDIATION_KEY)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })
    expect(saveRemediationSession(newRemediationSession(start))).toBe(false)
  })

  it('rejects invalid times and does not modify an invalid state', () => {
    expect(() => newRemediationSession('bad')).toThrow()
    const invalid = {
      ...newRemediationSession(start),
      updatedAt: at(1),
    } as RemediationSession
    expect(nextRemediationStep(invalid)).toBeNull()
    expect(answerRemediationStep(invalid, 'B')).toBeNull()
    expect(nextRemediationStep(newRemediationSession(start), 'bad')).toBeNull()
  })

  it('recovers an older revision only by archiving its exact raw record first', () => {
    const prior = answerRemediationStep(
      newRemediationSession(start),
      'B',
      at(1)
    )!
    const raw = `  ${JSON.stringify({ ...prior, revision: 'earlier-content-revision' })}\n`
    learnerStorage('tester-A').setItem(REMEDIATION_KEY, raw)
    expect(remediationStorageNeedsRecovery()).toBe(true)
    expect(loadRemediationSession()).toBeNull()
    const recovered = recoverRemediationSession(at(2))!
    expect(recovered).toMatchObject({
      ownerId: 'tester-A',
      answers: [],
      startedAt: at(2),
    })
    expect(recovered.id).not.toBe(prior.id)
    expect(loadRemediationSession()).toEqual(recovered)
    expect(loadRemediationArchive()).toEqual([{ archivedAt: at(2), raw }])
    expect(remediationStorageNeedsRecovery()).toBe(false)
    setLearnerScope('tester-B')
    expect(loadRemediationArchive()).toEqual([])
    expect(loadRemediationSession()).toBeNull()
    expect(remediationStorageNeedsRecovery()).toBe(false)
    setLearnerScope('tester-A')
    expect(loadRemediationArchive()[0]!.raw).toBe(raw)
  })

  it('never uses recovery to reset a valid active session or create work without a retained record', () => {
    expect(recoverRemediationSession(start)).toBeNull()
    const valid = answerRemediationStep(
      newRemediationSession(start),
      'B',
      at(1)
    )!
    expect(saveRemediationSession(valid)).toBe(true)
    expect(remediationStorageNeedsRecovery()).toBe(false)
    expect(recoverRemediationSession(at(2))).toBeNull()
    expect(loadRemediationSession()).toEqual(valid)
    expect(loadRemediationArchive()).toEqual([])
  })

  it('preserves the active raw record if writing its archive fails', () => {
    const raw = '{an unreadable prior version'
    learnerStorage('tester-A').setItem(REMEDIATION_KEY, raw)
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key,
      value
    ) {
      if (key.endsWith(REMEDIATION_ARCHIVE_KEY))
        throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, key, value)
    })
    expect(recoverRemediationSession(start)).toBeNull()
    expect(learnerStorage('tester-A').getItem(REMEDIATION_KEY)).toBe(raw)
    expect(loadRemediationArchive()).toEqual([])
  })

  it('keeps an archived copy if removing old work or saving new work fails', () => {
    const raw = 'legacy content'
    learnerStorage('tester-A').setItem(REMEDIATION_KEY, raw)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError')
    })
    expect(recoverRemediationSession(start)).toBeNull()
    expect(learnerStorage('tester-A').getItem(REMEDIATION_KEY)).toBe(raw)
    expect(loadRemediationArchive()).toEqual([{ archivedAt: start, raw }])
    vi.restoreAllMocks()
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key,
      value
    ) {
      if (key.endsWith(`:${REMEDIATION_KEY}`))
        throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, key, value)
    })
    expect(recoverRemediationSession(at(1))).toBeNull()
    expect(learnerStorage('tester-A').getItem(REMEDIATION_KEY)).toBeNull()
    expect(loadRemediationArchive().map((entry) => entry.raw)).toEqual([
      raw,
      raw,
    ])
  })

  it('refuses to discard snapshots when the archive is full or unreadable', () => {
    const storage = learnerStorage('tester-A')
    storage.setItem(REMEDIATION_KEY, 'legacy')
    const entries = Array.from({ length: 10 }, (_, index) => ({
      archivedAt: at(index),
      raw: `older-${index}`,
    }))
    const full = JSON.stringify(entries)
    storage.setItem(REMEDIATION_ARCHIVE_KEY, full)
    expect(recoverRemediationSession(at(20))).toBeNull()
    expect(storage.getItem(REMEDIATION_KEY)).toBe('legacy')
    expect(storage.getItem(REMEDIATION_ARCHIVE_KEY)).toBe(full)
    expect(loadRemediationArchive()).toEqual(entries)
    storage.setItem(REMEDIATION_ARCHIVE_KEY, '{')
    expect(recoverRemediationSession(at(20))).toBeNull()
    expect(storage.getItem(REMEDIATION_KEY)).toBe('legacy')
    expect(storage.getItem(REMEDIATION_ARCHIVE_KEY)).toBe('{')
  })

  it('does not overwrite valid work installed by another tab during recovery', () => {
    const storage = learnerStorage('tester-A')
    storage.setItem(REMEDIATION_KEY, 'legacy')
    const replacement = newRemediationSession(start)
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key,
      value
    ) {
      original.call(this, key, value)
      if (key.endsWith(REMEDIATION_ARCHIVE_KEY)) {
        original.call(
          this,
          key.replace(REMEDIATION_ARCHIVE_KEY, REMEDIATION_KEY),
          JSON.stringify(replacement)
        )
      }
    })
    expect(recoverRemediationSession(at(1))).toBeNull()
    expect(loadRemediationSession()).toEqual(replacement)
    expect(loadRemediationArchive()).toEqual([
      { archivedAt: at(1), raw: 'legacy' },
    ])
  })

  it('stops recovery if the browser account changes during archiving', () => {
    learnerStorage('tester-A').setItem(REMEDIATION_KEY, 'legacy-A')
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key,
      value
    ) {
      original.call(this, key, value)
      if (key.endsWith(REMEDIATION_ARCHIVE_KEY)) setLearnerScope('tester-B')
    })
    expect(recoverRemediationSession(start)).toBeNull()
    expect(loadRemediationSession()).toBeNull()
    expect(loadRemediationArchive()).toEqual([])
    expect(learnerStorage('tester-A').getItem(REMEDIATION_KEY)).toBe('legacy-A')
    setLearnerScope('tester-A')
    expect(loadRemediationArchive()).toEqual([
      { archivedAt: start, raw: 'legacy-A' },
    ])
  })
})
