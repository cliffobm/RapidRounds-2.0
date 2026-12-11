import {
  reviewReadResponseSchema,
  reviewWriteResponseSchema,
  reviewWriteSchema,
} from './review-cloud-contract'
import { cloudCaptureEnabled, pendingReviewWrites, type PendingReview } from './cloud-outbox'

export class ReviewCloudError extends Error {
  constructor(message: string, public readonly status = 0, public readonly code = 'unavailable') {
    super(message)
    this.name = 'ReviewCloudError'
  }
}
function current(owner: string, signal?: AbortSignal) {
  if (signal?.aborted || !cloudCaptureEnabled(owner)) throw new ReviewCloudError('The signed-in account changed. The pending device copy is kept.', 0, 'owner-changed')
}
export async function readAccountReviews(owner: string, signal?: AbortSignal) {
  current(owner, signal)
  const response = await fetch('/api/review-progress', { cache: 'no-store', credentials: 'same-origin', signal: signal ?? null })
  current(owner, signal)
  if (!response.ok) throw new ReviewCloudError('Account review saving is unavailable. Your device copies are kept.', response.status)
  const value: unknown = await response.json()
  current(owner, signal)
  const parsed = reviewReadResponseSchema.safeParse(value)
  if (!parsed.success || parsed.data.owner !== owner) throw new ReviewCloudError('The account review response could not be verified.', response.status, 'invalid-response')
  return parsed.data
}
export async function writeAccountReview(owner: string, pending: PendingReview, signal?: AbortSignal) {
  current(owner, signal)
  const retained = pendingReviewWrites(owner).find(entry => entry.write.packId === pending.write.packId && entry.operationId === pending.operationId)
  if (!retained || pending.owner !== owner || JSON.stringify(retained.write) !== JSON.stringify(pending.write)) throw new ReviewCloudError('This pending review was superseded. The current device copy is kept.', 0, 'superseded')
  const body = reviewWriteSchema.safeParse(retained.write)
  if (!body.success || body.data.expectedOwner !== owner) throw new ReviewCloudError('The pending review does not belong to the current account.', 0, 'owner-changed')
  const response = await fetch('/api/review-progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body.data),
    cache: 'no-store',
    signal: signal ?? null,
  })
  current(owner, signal)
  if (!response.ok) throw new ReviewCloudError('The account review was not saved. Your pending device copy is kept.', response.status)
  const value: unknown = await response.json()
  current(owner, signal)
  const parsed = reviewWriteResponseSchema.safeParse(value)
  if (!parsed.success || parsed.data.owner !== owner || parsed.data.record.packId !== body.data.packId) throw new ReviewCloudError('The account review response could not be verified.', response.status, 'invalid-response')
  return parsed.data
}
