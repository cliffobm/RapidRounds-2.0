import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReviewCloudSync, appendReviewArchives, preservedReviewCopies } from './useReviewCloudSync'
import { configureCloudCapture, pendingReviewWrites } from '@/lib/learning/cloud-outbox'
import { learnerStorage, setLearnerScope, remediationRecordKey } from '@/lib/learning/storage'
import { newRemediationSession, answerRemediationStep } from '@/lib/learning/remediation-pathway'
import { remediationPacks } from '@/lib/learning/remediation-packs'
import type { CloudReviewRecord, ReviewEnvelope } from '@/lib/learning/review-cloud-contract'

const state = vi.hoisted(() => ({
  owner: 'owner-a',
  read: vi.fn(),
  write: vi.fn(),
  listeners: new Set<(state: { user: { id: string } | null }) => void>(),
}))
vi.mock('@/lib/learning/review-cloud-flags', () => ({ REVIEW_LEARNING_SYNC_ENABLED: true }))
vi.mock('@/lib/learning/review-cloud-transport', () => ({
  readAccountReviews: (...args: unknown[]) => state.read(...args),
  writeAccountReview: (...args: unknown[]) => state.write(...args),
}))
vi.mock('@/store/useAuth', () => ({
  useAuth: Object.assign((selector: any) => selector({ user: state.owner ? { id: state.owner } : null }), {
    getState: () => ({ user: state.owner ? { id: state.owner } : null }),
    subscribe: (listener: any) => {
      state.listeners.add(listener)
      return () => state.listeners.delete(listener)
    },
  }),
}))
function envelope(packId: ReviewEnvelope['packId'], answers = 0): ReviewEnvelope {
  let session = newRemediationSession(packId, '2026-12-11T12:00:00.000Z')
  const pack = remediationPacks.find((pack) => pack.id === packId)!
  for (let i = 0; i < answers; i++)
    session = answerRemediationStep(packId, session, pack.steps[i]!.correct,
      new Date(Date.parse(session.startedAt) + (i + 1) * 60_000).toISOString())!
  return { formatVersion: 1, packId, activeRaw: JSON.stringify(session), archives: [] }
}
function local(value: ReviewEnvelope) {
  const storage = learnerStorage(state.owner)
  storage.setItem(remediationRecordKey(value.packId), value.activeRaw!)
  storage.setItem(remediationRecordKey(value.packId, true), JSON.stringify(value.archives))
}
beforeEach(() => {
  localStorage.clear()
  state.owner = 'owner-a'
  state.listeners.clear()
  setLearnerScope(state.owner)
  configureCloudCapture(state.owner, true)
  state.read.mockReset().mockResolvedValue({ owner: state.owner, reviews: [] })
  state.write.mockReset().mockImplementation(async (owner, pending) => ({
    owner, saved: true,
    record: { packId: pending.write.packId, version: pending.write.version + 1, envelope: pending.write.envelope },
  }))
})
afterEach(() => {
  vi.useRealTimers()
  configureCloudCapture(null, false)
  setLearnerScope(null)
})
describe('account review reconciliation', () => {
  it('restores all packs and the original 24-hour due time without interpreting obsolete answers', async () => {
    const records = remediationPacks.map((pack) => ({ packId: pack.id, version: 3, envelope: envelope(pack.id, 8) }))
    state.read.mockResolvedValue({ owner: state.owner, reviews: records })
    const view = renderHook(() => useReviewCloudSync(state.owner, true))
    await waitFor(() => expect(view.result.current.state).toBe('saved'))
    for (const record of records) {
      const raw = learnerStorage(state.owner).getItem(remediationRecordKey(record.packId))
      expect(raw).toBe(record.envelope.activeRaw)
      expect(JSON.parse(raw!).dueAt).toBe('2026-12-12T12:08:00.000Z')
    }
    expect(state.write).not.toHaveBeenCalled()
  })
  it('preserves a divergent device branch and appends its exact raw only after an explicit account choice', async () => {
    const device = envelope('renal-metabolic', 1)
    const account = envelope('renal-metabolic', 1) // different immutable session id
    local(device)
    state.read.mockResolvedValue({ owner: state.owner, reviews: [{ packId: account.packId, version: 4, envelope: account }] })
    const view = renderHook(() => useReviewCloudSync(state.owner, true))
    await waitFor(() => expect(view.result.current.state).toBe('conflict'))
    expect(learnerStorage(state.owner).getItem(remediationRecordKey(account.packId))).toBe(device.activeRaw)
    expect(state.write).not.toHaveBeenCalled()
    act(() => view.result.current.continueAccount(account.packId))
    await waitFor(() => expect(view.result.current.state).toBe('saved'))
    const submitted = state.write.mock.calls[0]![1].write
    expect(submitted.action).toBe('advance')
    expect(submitted.envelope.activeRaw).toBe(account.activeRaw)
    expect(submitted.envelope.archives.map((entry: any) => entry.raw)).toContain(device.activeRaw)
    expect(JSON.parse(preservedReviewCopies(state.owner)[0]!.raw)[0].envelope.activeRaw).toBe(device.activeRaw)
  })
  it('replays the identical operation after a lost acknowledgment rather than replacing it with a newly based write', async () => {
    const device = envelope('medication-safety', 1)
    local(device)
    let committed: CloudReviewRecord | undefined
    state.write.mockImplementationOnce(async (_owner, pending) => {
      committed = { packId: device.packId, version: 1, envelope: pending.write.envelope }
      throw Error('acknowledgment lost')
    }).mockImplementation(async (owner) => ({ owner, saved: true, record: committed }))
    const view = renderHook(() => useReviewCloudSync(state.owner, true))
    await waitFor(() => expect(view.result.current.state).toBe('offline'))
    const operation = pendingReviewWrites(state.owner)[0]!.operationId
    state.read.mockResolvedValue({ owner: state.owner, reviews: [committed] })
    act(() => view.result.current.retry())
    await waitFor(() => expect(view.result.current.state).toBe('saved'))
    expect(state.write.mock.calls[1]![1].operationId).toBe(operation)
    expect(pendingReviewWrites(state.owner)).toHaveLength(0)
  })
  it('retains an offline operation across reload and respects its persisted retry deadline', async () => {
    vi.useFakeTimers()
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    local(envelope('cardiorespiratory-deterioration', 2))
    state.read.mockRejectedValue(Error('offline'))
    try {
      const first = renderHook(() => useReviewCloudSync(state.owner, true))
      await act(async () => vi.advanceTimersByTimeAsync(0))
      expect(first.result.current.state).toBe('offline')
      const operation = pendingReviewWrites(state.owner)[0]!
      expect(operation.nextAttemptAt).toBeGreaterThan(Date.now())
      first.unmount()
      state.read.mockResolvedValue({ owner: state.owner, reviews: [] })
      const second = renderHook(() => useReviewCloudSync(state.owner, true))
      await act(async () => vi.advanceTimersByTimeAsync(0))
      expect(second.result.current.state).toBe('saving')
      expect(pendingReviewWrites(state.owner)[0]!.operationId).toBe(operation.operationId)
      expect(state.write).not.toHaveBeenCalled()
      const remaining = operation.nextAttemptAt - Date.now()
      await act(async () => vi.advanceTimersByTimeAsync(remaining - 1))
      expect(state.write).not.toHaveBeenCalled()
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(second.result.current.state).toBe('saved')
      expect(state.write).toHaveBeenCalledOnce()
      expect(state.write.mock.calls[0]![1].operationId).toBe(operation.operationId)
    } finally { visible.mockRestore() }
  })
  it('aborts and ignores a late previous-owner read immediately on Auth change', async () => {
    let finish!: (data: unknown) => void
    state.read.mockImplementation(() => new Promise((resolve) => { finish = resolve }))
    const record = { packId: 'renal-metabolic' as const, version: 1, envelope: envelope('renal-metabolic', 1) }
    const view = renderHook(({ owner }) => useReviewCloudSync(owner, true), { initialProps: { owner: state.owner } })
    const signal = state.read.mock.calls[0]![1] as AbortSignal
    act(() => {
      state.owner = 'owner-b'
      state.listeners.forEach((listener) => listener({ user: { id: state.owner } }))
      setLearnerScope(state.owner)
    })
    expect(signal.aborted).toBe(true)
    await act(async () => finish({ owner: 'owner-a', reviews: [record] }))
    expect(learnerStorage('owner-a').getItem(remediationRecordKey(record.packId))).toBeNull()
    expect(learnerStorage('owner-b').getItem(remediationRecordKey(record.packId))).toBeNull()
    view.unmount()
  })
  it('rejects archive overflow without truncating the canonical list', () => {
    const original = Array.from({ length: 10 }, (_, i) => ({ raw: `raw-${i}`, archivedAt: '2026-12-11T12:00:00.000Z' }))
    expect(() => appendReviewArchives(original, [{ raw: 'losing branch', archivedAt: '2026-12-11T12:00:00.000Z' }])).toThrow(/archive is full/)
    expect(original).toHaveLength(10)
    expect(appendReviewArchives(original, [original[0]!])).toEqual(original)
  })
  it('uses a bounded backoff timer for a visible pending review and cancels it when unmounted', async () => {
    vi.useFakeTimers()
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    local(envelope('renal-metabolic', 1))
    state.write.mockRejectedValueOnce(Error('temporary network error'))
      .mockImplementation(async (owner, pending) => ({ owner, saved: true,
        record: { packId: pending.write.packId, version: 1, envelope: pending.write.envelope } }))
    try {
      const view = renderHook(() => useReviewCloudSync(state.owner, true))
      await act(async () => vi.advanceTimersByTimeAsync(0))
      expect(view.result.current.state).toBe('offline')
      expect(state.write).toHaveBeenCalledTimes(1)
      await act(async () => vi.advanceTimersByTimeAsync(999))
      expect(state.write).toHaveBeenCalledTimes(1)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(state.write).toHaveBeenCalledTimes(2)
      expect(view.result.current.state).toBe('saved')
      view.unmount()
      await act(async () => vi.advanceTimersByTimeAsync(60000))
      expect(state.write).toHaveBeenCalledTimes(2)
    } finally { visible.mockRestore() }
  })

  it('retains an explicit retry requested during a busy background read without automatically bypassing backoff', async () => {
    vi.useFakeTimers()
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    local(envelope('medication-safety', 1))
    let finish!: (value: unknown) => void
    state.read.mockResolvedValueOnce({ owner: state.owner, reviews: [] })
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
      .mockResolvedValue({ owner: state.owner, reviews: [] })
    state.write.mockRejectedValueOnce(Error('temporary outage'))
      .mockImplementation(async (owner, pending) => ({ owner, saved: true,
        record: { packId: pending.write.packId, version: 1, envelope: pending.write.envelope } }))
    try {
      const view = renderHook(() => useReviewCloudSync(state.owner, true))
      await act(async () => vi.advanceTimersByTimeAsync(0))
      const retryAt = pendingReviewWrites(state.owner)[0]!.nextAttemptAt
      act(() => window.dispatchEvent(new Event('focus')))
      expect(state.read).toHaveBeenCalledTimes(2)
      expect(state.write).toHaveBeenCalledTimes(1)
      act(() => view.result.current.retry())
      await act(async () => finish({ owner: state.owner, reviews: [] }))
      expect(Date.now()).toBeLessThan(retryAt)
      expect(state.read).toHaveBeenCalledTimes(3)
      expect(state.write).toHaveBeenCalledTimes(2)
      expect(view.result.current.state).toBe('saved')
    } finally { visible.mockRestore() }
  })

})
