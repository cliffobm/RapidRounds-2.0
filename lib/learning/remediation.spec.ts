import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answerRemediationStep,
  loadRemediationSession,
  medicationRemediationPack,
  newRemediationSession,
  nextRemediationStep,
  readRemediationSession,
  RECHECK_DELAY_MS,
  REMEDIATION_KEY,
  remediationSummary,
  saveRemediationSession,
  type RemediationSession,
} from './remediation'
import { learnerStorage, setLearnerScope } from './storage'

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
})
