import { z } from 'zod'
import { attemptRecordSchema, type AttemptRecord } from './attempt-history'
import { reviewWriteSchema, type ReviewWrite } from './review-cloud-contract'
import type { RemediationPackId } from './remediation-types'

export const CLOUD_OUTBOX_PREFIX = 'rr.cloud.outbox.v1:'
const acknowledgedPrefix = 'rr.cloud.ack.v1:'
export const cloudOutboxEvent = 'rr-cloud-outbox'
const maxBytes = 600_000
let captureOwner: string | null = null
let captureEnabled = false
export function setCloudCaptureScope(owner: string | null) {
  if (captureOwner !== owner) {
    captureOwner = owner
    captureEnabled = false
  }
}
export function configureCloudCapture(owner: string | null, enabled: boolean) {
  captureOwner = owner
  captureEnabled = !!owner && enabled
}
export function cloudCaptureEnabled(owner: string | null): owner is string {
  return !!owner && captureEnabled && captureOwner === owner
}
const ownerSchema = z.string().min(1).max(150)
const ackSchema = z.object({ owner: ownerSchema, attemptId: z.string().min(1).max(240) }).strict()
const base = z.object({
  owner: ownerSchema,
  operationId: z.string().uuid(),
  createdAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  failures: z.number().int().min(0).max(100),
  nextAttemptAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
const attemptSchema = base.extend({
  kind: z.literal('attempt'),
  attempt: z.lazy(() => attemptRecordSchema),
}).strict()
const checkpointSchema = base.extend({
  kind: z.literal('checkpoint'),
  key: z.string().min(1).max(240),
  raw: z.string().max(200_000),
}).strict()
const reviewSchema = base.extend({
  kind: z.literal('review'),
  write: z.lazy(() => reviewWriteSchema),
}).strict()
export type PendingAttempt = z.infer<typeof attemptSchema>
export type PendingCheckpoint = z.infer<typeof checkpointSchema>
export type PendingReview = z.infer<typeof reviewSchema>
export type PendingCloudWrite = PendingAttempt | PendingCheckpoint | PendingReview
const entrySchema = z.union([attemptSchema, checkpointSchema, reviewSchema])
function bytes(text: string) {
  let size = 0
  for (const character of text) {
    const code = character.codePointAt(0)!
    size += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4
  }
  return size
}
function validJson(value: unknown, depth = 0): boolean {
  if (depth > 32) return false
  if (value === null || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.length <= 200_000
  if (Array.isArray(value)) return value.length <= 1000 && value.every(v => validJson(v, depth + 1))
  if (typeof value !== 'object') return false
  const entries = Object.values(value as Record<string, unknown>)
  return entries.length <= 1000 && entries.every(v => validJson(v, depth + 1))
}
function checkpointKey(key: string) {
  return /^(?:rapidrounds-(?:activity-v1|practice-sessions-v1|rapid-response-v1|study-v1|quick-attempt)|rapidrounds-(?:session-v1|evolving-v1|evolving-archive|quick-v1|study-session-v1|clinical-study-v1):[a-zA-Z0-9:_-]+|rr\.(?:blueprint\.rounds|round-completions|round-rotation)\.v1|scenario_(?:progress|completion)_[a-zA-Z0-9_-]+|scenario_completions)$/.test(key)
}
function ackKey(owner: string, id: string) {
  return acknowledgedPrefix + encodeURIComponent(owner) + ':' + encodeURIComponent(id)
}
export function hasAcknowledgedAttempt(owner: string, id: string) {
  try {
    const parsed = ackSchema.safeParse(JSON.parse(storage().getItem(ackKey(owner, id)) ?? 'null'))
    return parsed.success && parsed.data.owner === owner && parsed.data.attemptId === id
  } catch { return false }
}
function receipt(owner: string, id: string) {
  storage().setItem(ackKey(owner, id), JSON.stringify({ owner, attemptId: id }))
}
export function recordAcknowledgedAttempts(owner: string, attempts: readonly AttemptRecord[], responseOwner: string) {
  if (responseOwner !== owner || !cloudCaptureEnabled(owner)) return false
  try {
    for (const value of attempts) {
      const parsed = attemptRecordSchema.safeParse(value)
      if (!parsed.success) return false
      receipt(owner, parsed.data.id)
      const key = prefix(owner) + 'attempt:' + encodeURIComponent(parsed.data.id)
      const pending = parseEntry(storage().getItem(key), owner, key)
      if (pending?.kind === 'attempt' && JSON.stringify(pending.attempt) === JSON.stringify(parsed.data)) storage().removeItem(key)
    }
    notify({ owner })
    return true
  } catch { return false }
}
function prefix(owner: string) {
  return CLOUD_OUTBOX_PREFIX + encodeURIComponent(owner) + ':'
}
function entryKey(entry: PendingCloudWrite) {
  const entity = entry.kind === 'attempt' ? entry.attempt.id : entry.kind === 'checkpoint' ? entry.key : entry.write.packId
  return prefix(entry.owner) + entry.kind + ':' + encodeURIComponent(entity)
}
function parseEntry(raw: string | null, owner: string, key: string): PendingCloudWrite | null {
  try {
    if (!raw || bytes(raw) > maxBytes + 2000) return null
    const parsed = entrySchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return null
    const entry = parsed.data
    if (entry.owner !== owner || entryKey(entry) !== key) return null
    if (entry.kind === 'attempt' && bytes(JSON.stringify(entry.attempt)) > 30_000) return null
    if (entry.kind === 'checkpoint' && (!checkpointKey(entry.key) || bytes(entry.raw) > 200_000 || !validJson(JSON.parse(entry.raw)))) return null
    if (entry.kind === 'review' && (entry.write.expectedOwner !== owner || entry.write.operationId !== entry.operationId || bytes(JSON.stringify(entry.write)) > 280_000 || !ownedReview(entry.write, owner))) return null
    return entry
  } catch { return null }
}
function storage() {
  if (typeof window === 'undefined') throw new Error('Browser storage is unavailable')
  return window.localStorage
}
function notify(entry: Pick<PendingCloudWrite, 'owner'>) {
  window.dispatchEvent(new CustomEvent(cloudOutboxEvent, { detail: { owner: entry.owner } }))
}
function metadata(owner: string) {
  return { owner, operationId: crypto.randomUUID(), createdAt: Date.now(), failures: 0, nextAttemptAt: 0 }
}
function entries(owner: string) {
  if (!ownerSchema.safeParse(owner).success) return []
  const saved = storage()
  const result: PendingCloudWrite[] = []
  const start = prefix(owner)
  for (let index = 0; index < saved.length; index++) {
    const key = saved.key(index)
    if (!key?.startsWith(start)) continue
    const entry = parseEntry(saved.getItem(key), owner, key)
    if (entry) result.push(entry)
  }
  return result.sort((a, b) => a.createdAt - b.createdAt || entryKey(a).localeCompare(entryKey(b)))
}
function save(entry: PendingCloudWrite) {
  const raw = JSON.stringify(entry)
  if (bytes(raw) > maxBytes + 2000) return false
  storage().setItem(entryKey(entry), raw)
  notify(entry)
  return true
}
export function pendingAttempts(owner: string): PendingAttempt[] {
  try { return entries(owner).filter((entry): entry is PendingAttempt => entry.kind === 'attempt') } catch { return [] }
}
export function pendingCheckpoints(owner: string): PendingCheckpoint[] {
  try { return entries(owner).filter((entry): entry is PendingCheckpoint => entry.kind === 'checkpoint') } catch { return [] }
}
export function pendingReviewWrites(owner: string): PendingReview[] {
  try { return entries(owner).filter((entry): entry is PendingReview => entry.kind === 'review') } catch { return [] }
}
export function isOutboxEntryDue(entry: PendingCloudWrite, now = Date.now()) {
  return Number.isFinite(now) && entry.nextAttemptAt <= now
}
export function outboxHasUnreadableEntries(owner: string) {
  try {
    const saved = storage(), start = prefix(owner)
    for (let index = 0; index < saved.length; index++) {
      const key = saved.key(index)
      if (key?.startsWith(start) && !parseEntry(saved.getItem(key), owner, key)) return true
    }
    return false
  } catch { return true }
}
export function enqueueAttempt(owner: string, attempt: AttemptRecord): boolean {
  if (!cloudCaptureEnabled(owner)) return false
  try {
    const parsed = attemptRecordSchema.safeParse(attempt)
    if (!parsed.success || bytes(JSON.stringify(parsed.data)) > 30_000) return false
    if (hasAcknowledgedAttempt(owner, parsed.data.id)) return true
    const next: PendingAttempt = { ...metadata(owner), kind: 'attempt', attempt: parsed.data }
    const key = entryKey(next), raw = storage().getItem(key)
    if (raw !== null) {
      const prior = parseEntry(raw, owner, key)
      return prior?.kind === 'attempt' && JSON.stringify(prior.attempt) === JSON.stringify(parsed.data)
    }
    return save(next)
  } catch { return false }
}
export function queueCheckpoint(owner: string, key: string, raw: string): boolean {
  if (!cloudCaptureEnabled(owner)) return false
  try {
    if (!checkpointKey(key) || bytes(raw) > 200_000 || !validJson(JSON.parse(raw))) return false
    const next: PendingCheckpoint = { ...metadata(owner), kind: 'checkpoint', key, raw }
    const physical = entryKey(next), existing = storage().getItem(physical)
    if (existing !== null) {
      const prior = parseEntry(existing, owner, physical)
      if (!prior || prior.kind !== 'checkpoint') return false
      if (prior.raw === raw) return true
    }
    return save(next)
  } catch { return false }
}
function rawOwner(raw: string) {
  try {
    const value: unknown = JSON.parse(raw)
    if (value && typeof value === 'object' && !Array.isArray(value) && 'ownerId' in value) return (value as { ownerId: unknown }).ownerId
  } catch {}
  return undefined
}
function ownedReview(write: ReviewWrite, owner: string) {
  if (write.envelope.activeRaw === null || rawOwner(write.envelope.activeRaw) !== owner) return false
  return write.envelope.archives.every(entry => {
    const found = rawOwner(entry.raw)
    return found === undefined || found === owner
  })
}
function canSupersede(previous: ReviewWrite, next: ReviewWrite) {
  const old = previous.envelope, current = next.envelope
  // The acknowledged account archive order wins during a conflict rebase.
  // Retain every pending raw copy when concurrent copies precede it.
  const retainedRaw = new Set(current.archives.map(entry => entry.raw))
  if (old.packId !== current.packId || old.archives.some(entry => !retainedRaw.has(entry.raw))) return false
  if (old.activeRaw === current.activeRaw || old.activeRaw === null) return true
  if (next.action === 'recover' && current.archives.some(a => a.raw === old.activeRaw)) return true
  try {
    const a = JSON.parse(old.activeRaw), b = JSON.parse(current.activeRaw ?? 'null')
    const invariant = (value: Record<string, unknown>) => Object.fromEntries(Object.keys(value).filter(key => key !== 'answers' && key !== 'updatedAt' && key !== 'dueAt').sort().map(key => [key, value[key]]))
    return !!a && !!b && a.id === b.id && a.ownerId === b.ownerId && a.revision === b.revision && JSON.stringify(invariant(a)) === JSON.stringify(invariant(b)) && Array.isArray(a.answers) && Array.isArray(b.answers) && b.answers.length >= a.answers.length && JSON.stringify(b.answers.slice(0, a.answers.length)) === JSON.stringify(a.answers)
  } catch { return false }
}
export function queueReviewWrite(owner: string, draft: Omit<ReviewWrite, 'expectedOwner' | 'operationId'>): PendingReview | null {
  if (!cloudCaptureEnabled(owner)) return null
  try {
    const next: PendingReview = { ...metadata(owner), kind: 'review', write: { ...draft, expectedOwner: owner, operationId: '' } }
    next.write.operationId = next.operationId
    const parsed = reviewWriteSchema.safeParse(next.write)
    if (!parsed.success || !ownedReview(parsed.data, owner) || bytes(JSON.stringify(parsed.data)) > 280_000) return null
    next.write = parsed.data
    const key = entryKey(next), raw = storage().getItem(key)
    if (raw !== null) {
      const previous = parseEntry(raw, owner, key)
      if (!previous || previous.kind !== 'review') return null
      const comparable = { ...next.write, operationId: previous.operationId }
      if (JSON.stringify(comparable) === JSON.stringify(previous.write)) return previous
      if (!canSupersede(previous.write, next.write)) return null
    }
    return save(next) ? next : null
  } catch { return null }
}
function remove(owner: string, operationId: string, kind: PendingCloudWrite['kind'], entity: string) {
  if (!cloudCaptureEnabled(owner)) return false
  const key = prefix(owner) + kind + ':' + encodeURIComponent(entity)
  const saved = storage(), entry = parseEntry(saved.getItem(key), owner, key)
  if (!entry || entry.operationId !== operationId) return false
  saved.removeItem(key)
  notify(entry)
  return true
}
export function acknowledgeAttempts(owner: string, sent: readonly PendingAttempt[], responseOwner: string, acceptedIds: readonly string[]) {
  if (responseOwner !== owner || !cloudCaptureEnabled(owner)) return false
  const accepted = new Set(acceptedIds)
  try {
    let acknowledged = false
    for (const entry of sent) {
      if (entry.owner !== owner || !accepted.has(entry.attempt.id)) continue
      const key = entryKey(entry), current = parseEntry(storage().getItem(key), owner, key)
      if (!current || current.operationId !== entry.operationId) continue
      receipt(owner, entry.attempt.id)
      acknowledged = remove(owner, entry.operationId, 'attempt', entry.attempt.id) || acknowledged
    }
    return acknowledged
  } catch { return false }
}
export function acknowledgeCheckpoint(owner: string, operationId: string, key: string, responseOwner: string) {
  if (responseOwner !== owner) return false
  try { return remove(owner, operationId, 'checkpoint', key) } catch { return false }
}
export function acknowledgeReview(owner: string, operationId: string, packId: RemediationPackId, responseOwner: string) {
  if (responseOwner !== owner) return false
  try { return remove(owner, operationId, 'review', packId) } catch { return false }
}
// Only for an explicit conflict choice after preserving the losing local data.
// This is not a network acknowledgement and must never be used for cache clear.
export function discardReviewWrite(owner: string, operationId: string, packId: RemediationPackId) {
  try { return remove(owner, operationId, 'review', packId) } catch { return false }
}
export function discardCheckpointWrite(owner: string, operationId: string, key: string) {
  try { return remove(owner, operationId, 'checkpoint', key) } catch { return false }
}
export function markOutboxFailure(owner: string, operationId: string, now = Date.now()) {
  if (!cloudCaptureEnabled(owner) || !Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - 60_000) return false
  try {
    const entry = entries(owner).find(value => value.operationId === operationId)
    if (!entry) return false
    const failures = Math.min(entry.failures + 1, 100)
    return save({ ...entry, failures, nextAttemptAt: now + Math.min(60_000, 1000 * 2 ** Math.min(failures - 1, 6)) })
  } catch { return false }
}
export function isCloudOutboxStorageEvent(event: StorageEvent, owner: string) {
  return (event.storageArea === null || event.storageArea === window.localStorage) && (event.key === null || event.key.startsWith(prefix(owner)))
}
export function isCloudOutboxEvent(event: Event, owner: string) {
  return event.type === cloudOutboxEvent && (event as CustomEvent).detail?.owner === owner
}
