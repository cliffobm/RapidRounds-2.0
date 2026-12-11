import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { historyKey, readAttempts, recordAttempt, type AttemptRecord } from './attempt-history'
import {
  CLOUD_OUTBOX_PREFIX, acknowledgeAttempts, acknowledgeCheckpoint, acknowledgeReview,
  cloudCaptureEnabled, configureCloudCapture, enqueueAttempt, hasAcknowledgedAttempt,
  isCloudOutboxStorageEvent, isOutboxEntryDue, markOutboxFailure, outboxHasUnreadableEntries,
  pendingAttempts, pendingCheckpoints, pendingReviewWrites, queueCheckpoint, queueReviewWrite,
  recordAcknowledgedAttempts,
} from './cloud-outbox'
import { hydrateLearningRecord, learnerStorage, learningDataEvent, learningEventChange, learningStorage, learningStorageEventKey, setLearnerScope } from './storage'
import { answerRemediationStep, medicationRemediationPack, newRemediationSession } from './remediation'
import type { ReviewWrite } from './review-cloud-contract'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
function attempt(index: number): AttemptRecord {
  return { id: 'offline-' + index, kind: 'practice', contentId: 'renal-metabolic', title: 'Practice', revision: 'test-v1', level: 'foundation', mode: 'check', variant: '', correct: 1, answered: 1, skipped: 0, assisted: 0, completedAt: '2026-12-11T12:00:00.000Z', source: 'tracked', href: '/practice', skills: [] }
}
function draft(session = newRemediationSession('2026-12-11T12:00:00.000Z')): Omit<ReviewWrite, 'expectedOwner' | 'operationId'> {
  return { packId: 'medication-safety', version: 0, action: 'advance', envelope: { formatVersion: 1, packId: 'medication-safety', activeRaw: JSON.stringify(session), archives: [] } }
}
beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(A)
  configureCloudCapture(A, true)
})
afterEach(() => { setLearnerScope(null); configureCloudCapture(null, false); vi.restoreAllMocks() })

describe('durable owner-scoped learning outbox', () => {
  it('retains every offline completion independently of the two-hundred-attempt display cache', () => {
    for (let index = 0; index < 230; index++) expect(recordAttempt(attempt(index))).toBe(true)
    expect(readAttempts(learnerStorage(A).getItem(historyKey))).toHaveLength(200)
    expect(pendingAttempts(A)).toHaveLength(230)
    const sent = pendingAttempts(A).slice(0, 50)
    expect(acknowledgeAttempts(A, sent, A, sent.map(entry => entry.attempt.id))).toBe(true)
    expect(pendingAttempts(A)).toHaveLength(180)
    // The omitted first thirty completions were still available for upload.
    expect(sent.some(entry => entry.attempt.id === 'offline-0')).toBe(true)
  })
  it('keeps operation IDs across a lost acknowledgement and persists bounded retry backoff', () => {
    expect(enqueueAttempt(A, attempt(1))).toBe(true)
    const first = pendingAttempts(A)[0]!
    expect(markOutboxFailure(A, first.operationId, 1000)).toBe(true)
    configureCloudCapture(null, false)
    configureCloudCapture(A, true)
    const retried = pendingAttempts(A)[0]!
    expect(retried.operationId).toBe(first.operationId)
    expect(retried.failures).toBe(1)
    expect(isOutboxEntryDue(retried, 1999)).toBe(false)
    expect(isOutboxEntryDue(retried, 2000)).toBe(true)
    expect(markOutboxFailure(A, first.operationId, Number.MAX_SAFE_INTEGER)).toBe(false)
    expect(acknowledgeAttempts(A, [retried], A, [retried.attempt.id])).toBe(true)
    expect(pendingAttempts(A)).toEqual([])
  })
  it('retains durable receipts so history reseeding and remounts do not reupload acknowledged IDs', () => {
    expect(enqueueAttempt(A, attempt(1))).toBe(true)
    const pending = pendingAttempts(A)
    expect(acknowledgeAttempts(A, pending, A, ['offline-1'])).toBe(true)
    expect(hasAcknowledgedAttempt(A, 'offline-1')).toBe(true)
    expect(enqueueAttempt(A, attempt(1))).toBe(true)
    expect(pendingAttempts(A)).toEqual([])
    expect(recordAcknowledgedAttempts(A, [attempt(2)], A)).toBe(true)
    expect(enqueueAttempt(A, attempt(2))).toBe(true)
    expect(pendingAttempts(A)).toEqual([])
  })
  it('never acknowledges a different owner or an old account after a scope switch', () => {
    enqueueAttempt(A, attempt(1))
    const sent = pendingAttempts(A)
    expect(acknowledgeAttempts(A, sent, B, ['offline-1'])).toBe(false)
    setLearnerScope(B)
    configureCloudCapture(B, true)
    expect(cloudCaptureEnabled(A)).toBe(false)
    expect(acknowledgeAttempts(A, sent, A, ['offline-1'])).toBe(false)
    expect(enqueueAttempt(A, attempt(2))).toBe(false)
    expect(pendingAttempts(B)).toEqual([])
    expect(pendingAttempts(A)).toHaveLength(1)
    expect(hasAcknowledgedAttempt(B, 'offline-1')).toBe(false)
  })
  it('makes a checkpoint deletion supersede the earlier pending write without resurrecting it from cloud hydration', () => {
    const key = 'rapidrounds-study-v1'
    learningStorage.setItem(key, '{"index":1}')
    const earlier = pendingCheckpoints(A)[0]!
    learningStorage.removeItem(key)
    const deletion = pendingCheckpoints(A)[0]!
    expect(deletion.raw).toBe('null')
    expect(deletion.operationId).not.toBe(earlier.operationId)
    expect(acknowledgeCheckpoint(A, earlier.operationId, key, A)).toBe(false)
    expect(hydrateLearningRecord(A, key, '{"index":1}', { source: 'cloud' })).toBe(false)
    expect(learningStorage.getItem(key)).toBeNull()
    const beforeClear = pendingCheckpoints(A)
    learnerStorage(A).clear()
    expect(pendingCheckpoints(A)).toEqual(beforeClear)
    expect(acknowledgeCheckpoint(A, deletion.operationId, key, B)).toBe(false)
    expect(acknowledgeCheckpoint(A, deletion.operationId, key, A)).toBe(true)
  })
  it('emits owner-scoped cloud hydration events without creating a recursive pending write', () => {
    const seen: Array<ReturnType<typeof learningEventChange>> = []
    const listener = (event: Event) => seen.push(learningEventChange(event, A))
    window.addEventListener(learningDataEvent, listener)
    try {
      expect(hydrateLearningRecord(A, 'rapidrounds-study-v1', '{"index":2}', { source: 'cloud' })).toBe(true)
      expect(pendingCheckpoints(A)).toEqual([])
      expect(seen).toEqual([{ owner: A, key: 'rapidrounds-study-v1', source: 'cloud' }])
      expect(hydrateLearningRecord(A, 'rapidrounds-study-v1', '{"index":2}', { source: 'cloud' })).toBe(true)
      expect(seen).toHaveLength(1)
      const foreign = new CustomEvent(learningDataEvent, { detail: { owner: B, key: 'rapidrounds-study-v1', source: 'local' } })
      expect(learningEventChange(foreign, A)).toBeNull()
      expect(learningStorageEventKey(new StorageEvent('storage', { key: 'rr.learner.v2:' + B + ':rapidrounds-study-v1' }), A)).toBeNull()
      expect(learningStorageEventKey(new StorageEvent('storage', { key: 'rr.learner.v2:' + A + ':rapidrounds-study-v1' }), A)).toBe('rapidrounds-study-v1')
      expect(isCloudOutboxStorageEvent(new StorageEvent('storage', { key: CLOUD_OUTBOX_PREFIX + encodeURIComponent(B) + ':attempt:x' }), A)).toBe(false)
    } finally { window.removeEventListener(learningDataEvent, listener) }
  })
  it('keeps all review and archive keys out of ordinary checkpoints', () => {
    for (const key of ['rapidrounds-remediation-v1', 'rapidrounds-remediation-archive-v1', 'rapidrounds-remediation-v1:renal-metabolic', 'rapidrounds-remediation-archive-v1:cardiorespiratory-deterioration']) expect(queueCheckpoint(A, key, '{}')).toBe(false)
    expect(pendingCheckpoints(A)).toEqual([])
  })
  it('retains a stable typed review operation until acknowledged and rejects stale-prefix replacement', () => {
    const session = newRemediationSession('2026-12-11T12:00:00.000Z')
    const first = queueReviewWrite(A, draft(session))!
    expect(first).not.toBeNull()
    expect(queueReviewWrite(A, draft(session))?.operationId).toBe(first.operationId)
    const answered = answerRemediationStep(session, medicationRemediationPack.steps[0]!.correct, '2026-12-11T12:01:00.000Z')!
    const second = queueReviewWrite(A, draft(answered))!
    expect(second.operationId).not.toBe(first.operationId)
    expect(acknowledgeReview(A, first.operationId, 'medication-safety', A)).toBe(false)
    expect(queueReviewWrite(A, draft(session))).toBeNull()
    const altered = { ...answered, answers: [{ ...answered.answers[0]!, selected: answered.answers[0]!.selected === 'A' ? 'B' : 'A' }] }
    expect(queueReviewWrite(A, draft(altered))).toBeNull()
    expect(queueReviewWrite(A, draft({ ...answered, startedAt: '2026-12-11T11:00:00.000Z' }))).toBeNull()
    expect(pendingReviewWrites(A)[0]!.operationId).toBe(second.operationId)
    expect(acknowledgeReview(A, second.operationId, 'medication-safety', A)).toBe(true)
  })
  it('rejects foreign-owner review payloads and preserves already retained operations when bounds fail', () => {
    const session = newRemediationSession('2026-12-11T12:00:00.000Z')
    const pending = queueReviewWrite(A, draft(session))!
    expect(queueReviewWrite(A, draft({ ...session, ownerId: B }))).toBeNull()
    const empty = draft(session)
    empty.envelope.activeRaw = null
    expect(queueReviewWrite(A, empty)).toBeNull()
    const oversized = draft(session)
    oversized.envelope.archives = [{ archivedAt: '2026-12-11T12:00:00.000Z', raw: 'x'.repeat(20_001) }]
    expect(queueReviewWrite(A, oversized)).toBeNull()
    expect(pendingReviewWrites(A)[0]!.operationId).toBe(pending.operationId)
    const large = { ...attempt(9), responses: Array.from({ length: 100 }, (_, index) => ({ itemId: 'item-' + index, selected: Array(20).fill('x'.repeat(180)) as string[], assisted: false, skipped: false })) }
    expect(enqueueAttempt(A, large)).toBe(false)
    expect(queueCheckpoint(A, 'rapidrounds-study-v1', JSON.stringify('x'.repeat(200_000)))).toBe(false)
    expect(queueCheckpoint(A, 'rapidrounds-study-v1', '{"number":1e999}')).toBe(false)
  })
  it('does not overwrite or trim unreadable pending entries', () => {
    const key = CLOUD_OUTBOX_PREFIX + encodeURIComponent(A) + ':checkpoint:' + encodeURIComponent('rapidrounds-study-v1')
    window.localStorage.setItem(key, '{broken')
    expect(outboxHasUnreadableEntries(A)).toBe(true)
    expect(queueCheckpoint(A, 'rapidrounds-study-v1', '{"index":1}')).toBe(false)
    expect(window.localStorage.getItem(key)).toBe('{broken')
  })
  it('preserves old device state or the durable pending copy when quota writes fail', () => {
    const key = 'rapidrounds-study-v1'
    hydrateLearningRecord(A, key, '{"index":0}')
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, physical, value) {
      if (physical.startsWith(CLOUD_OUTBOX_PREFIX)) throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, physical, value)
    })
    expect(() => learningStorage.setItem(key, '{"index":1}')).toThrow()
    expect(learningStorage.getItem(key)).toBe('{"index":0}')
    vi.restoreAllMocks()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, physical, value) {
      if (physical.startsWith('rr.learner.v2:')) throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, physical, value)
    })
    expect(recordAttempt(attempt(4))).toBe(false)
    expect(pendingAttempts(A).map(entry => entry.attempt.id)).toEqual(['offline-4'])
    expect(learningStorage.getItem(key)).toBe('{"index":0}')
  })
  it('does not discard pending completions if persisting an acknowledgement receipt fails', () => {
    enqueueAttempt(A, attempt(1))
    const sent = pendingAttempts(A), original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, physical, value) {
      if (physical.startsWith('rr.cloud.ack.v1:')) throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, physical, value)
    })
    expect(acknowledgeAttempts(A, sent, A, ['offline-1'])).toBe(false)
    expect(pendingAttempts(A)).toHaveLength(1)
    expect(hasAcknowledgedAttempt(A, 'offline-1')).toBe(false)
  })
  it('leaves device writes and pending operations intact when capture is disabled', () => {
    enqueueAttempt(A, attempt(1))
    configureCloudCapture(A, false)
    expect(recordAttempt(attempt(2))).toBe(true)
    expect(readAttempts(learningStorage.getItem(historyKey)).some(value => value.id === 'offline-2')).toBe(true)
    expect(pendingAttempts(A).map(entry => entry.attempt.id)).toEqual(['offline-1'])
    learningStorage.setItem('rapidrounds-study-v1', '{"index":3}')
    expect(pendingCheckpoints(A)).toEqual([])
  })
})

it('retains every pending raw copy when canonical archive order changes during rebase', () => {
  const session = newRemediationSession('2026-12-11T12:00:00.000Z')
  const first = draft(session)
  first.envelope.archives = [
    { archivedAt: '2026-12-11T12:00:00.000Z', raw: 'canonical-R' },
    { archivedAt: '2026-12-11T12:01:00.000Z', raw: 'device-L1' },
  ]
  const pending = queueReviewWrite(A, first)!
  const rebased = draft(session)
  rebased.version = 2
  rebased.envelope.archives = [
    { archivedAt: '2026-12-11T11:00:00.000Z', raw: 'canonical-R' },
    { archivedAt: '2026-12-11T12:02:00.000Z', raw: 'other-device-L2' },
    first.envelope.archives[1]!,
  ]
  const next = queueReviewWrite(A, rebased)!
  expect(next).not.toBeNull()
  expect(next.operationId).not.toBe(pending.operationId)
  expect(acknowledgeReview(A, pending.operationId, 'medication-safety', A)).toBe(false)
  const dropped = { ...rebased, envelope: { ...rebased.envelope, archives: rebased.envelope.archives.slice(0, 2) } }
  expect(queueReviewWrite(A, dropped)).toBeNull()
  expect(pendingReviewWrites(A)[0]!.write.envelope.archives.map(entry => entry.raw))
    .toEqual(['canonical-R', 'other-device-L2', 'device-L1'])
})
