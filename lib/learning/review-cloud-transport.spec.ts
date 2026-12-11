import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { answerRemediationStep, medicationRemediationPack, newRemediationSession } from './remediation'
import { configureCloudCapture, pendingReviewWrites, queueReviewWrite } from './cloud-outbox'
import { setLearnerScope } from './storage'
import { readAccountReviews, writeAccountReview } from './review-cloud-transport'
import type { ReviewWrite } from './review-cloud-contract'
const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
function draft(session = newRemediationSession('2026-12-11T12:00:00.000Z')): Omit<ReviewWrite, 'expectedOwner' | 'operationId'> {
  return { packId: 'medication-safety', version: 0, action: 'advance', envelope: { formatVersion: 1, packId: 'medication-safety', activeRaw: JSON.stringify(session), archives: [] } }
}
beforeEach(() => { window.localStorage.clear(); setLearnerScope(A); configureCloudCapture(A, true) })
afterEach(() => { setLearnerScope(null); configureCloudCapture(null, false); vi.unstubAllGlobals() })
describe('owner-checked review transport', () => {
  it('sends the retained operation and expected owner without implicitly acknowledging the pending device copy', async () => {
    const pending = queueReviewWrite(A, draft())!
    const response = { owner: A, saved: true, record: { packId: pending.write.packId, version: 1, envelope: pending.write.envelope } }
    const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => response })
    vi.stubGlobal('fetch', fetcher)
    expect(await writeAccountReview(A, pending)).toEqual(response)
    expect(JSON.parse(fetcher.mock.calls[0]![1]!.body as string)).toEqual(pending.write)
    expect(pendingReviewWrites(A)[0]!.operationId).toBe(pending.operationId)
  })
  it('refuses to transmit a superseded review payload', async () => {
    const session = newRemediationSession('2026-12-11T12:00:00.000Z')
    const old = queueReviewWrite(A, draft(session))!
    const next = answerRemediationStep(session, medicationRemediationPack.steps[0]!.correct, '2026-12-11T12:01:00.000Z')!
    queueReviewWrite(A, draft(next))
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    await expect(writeAccountReview(A, old)).rejects.toMatchObject({ code: 'superseded' })
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('rejects an account change while awaiting the network response', async () => {
    let release!: (value: unknown) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise(resolve => { release = resolve })))
    const request = readAccountReviews(A)
    setLearnerScope(B); configureCloudCapture(B, true)
    release({ ok: true, status: 200, json: async () => ({ owner: A, reviews: [] }) })
    await expect(request).rejects.toMatchObject({ code: 'owner-changed' })
  })
  it('rechecks account ownership after asynchronous JSON parsing', async () => {
    let finish!: (value: unknown) => void
    const json = vi.fn(() => new Promise(resolve => { finish = resolve }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json }))
    const request = readAccountReviews(A)
    await Promise.resolve()
    expect(json).toHaveBeenCalledOnce()
    setLearnerScope(B); configureCloudCapture(B, true)
    finish({ owner: A, reviews: [] })
    await expect(request).rejects.toMatchObject({ code: 'owner-changed' })
  })
  it('rejects a mismatched echoed owner and keeps the pending operation', async () => {
    const pending = queueReviewWrite(A, draft())!
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ owner: B, saved: true, record: { packId: pending.write.packId, version: 1, envelope: pending.write.envelope } }) }))
    await expect(writeAccountReview(A, pending)).rejects.toMatchObject({ code: 'invalid-response' })
    expect(pendingReviewWrites(A)).toHaveLength(1)
  })
  it('keeps pending data on unavailable responses and performs no request while the feature is disabled', async () => {
    const pending = queueReviewWrite(A, draft())!
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 503 })
    vi.stubGlobal('fetch', fetcher)
    await expect(writeAccountReview(A, pending)).rejects.toMatchObject({ status: 503 })
    configureCloudCapture(A, false)
    await expect(readAccountReviews(A)).rejects.toMatchObject({ code: 'owner-changed' })
    await expect(writeAccountReview(A, pending)).rejects.toMatchObject({ code: 'owner-changed' })
    expect(fetcher).toHaveBeenCalledOnce()
    expect(pendingReviewWrites(A)).toHaveLength(1)
  })
})
