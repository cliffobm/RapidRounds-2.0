import { z } from 'zod'

export const reviewPackIds = [
  'medication-safety', 'renal-metabolic', 'cardiorespiratory-deterioration',
] as const
export const reviewPackIdSchema = z.enum(reviewPackIds)
const timestamp = z.string().datetime().regex(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/)
export const reviewSnapshotSchema = z.object({
  formatVersion: z.literal(1),
  id: z.string().min(6).max(150),
  ownerId: z.string().min(1).max(150),
  packId: reviewPackIdSchema,
  revision: z.string().min(1).max(150),
  startedAt: timestamp,
  updatedAt: timestamp,
  answers: z.array(z.object({
    itemId: z.string().min(1).max(100),
    selected: z.string().min(1).max(20),
    answeredAt: timestamp,
  }).strict()).max(9),
  dueAt: timestamp.nullable(),
}).strict().superRefine((session, context) => {
  let previous = Date.parse(session.startedAt)
  const seen = new Set<string>()
  for (const answer of session.answers) {
    const time = Date.parse(answer.answeredAt)
    if (time < previous || seen.has(answer.itemId))
      context.addIssue({ code: 'custom', message: 'Invalid committed response order.' })
    previous = time
    seen.add(answer.itemId)
  }
  const due = session.answers[7]
    ? new Date(Date.parse(session.answers[7].answeredAt) + 86_400_000).toISOString()
    : null
  if (Date.parse(session.updatedAt) !== previous || session.dueAt !== due ||
    (session.answers[8] && (!due ||
      Date.parse(session.answers[8].answeredAt) < Date.parse(due))))
    context.addIssue({ code: 'custom', message: 'Invalid review timing.' })
})
export type ReviewSnapshot = z.infer<typeof reviewSnapshotSchema>
export function reviewSnapshot(raw: string | null) {
  try {
    if (!raw || raw.length > 20_000) return null
    const parsed = reviewSnapshotSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch { return null }
}
const preserved = z.object({
  archivedAt: timestamp,
  raw: z.string().min(1).max(20_000),
}).strict()
export const reviewEnvelopeSchema = z.object({
  formatVersion: z.literal(1),
  packId: reviewPackIdSchema,
  activeRaw: z.string().min(1).max(20_000).nullable(),
  archives: z.array(preserved).max(10),
}).strict().superRefine((value, context) => {
  if (JSON.stringify(value).length > 240_000 ||
    new Set(value.archives.map((entry) => entry.raw)).size !== value.archives.length)
    context.addIssue({ code: 'custom', message: 'Review archive exceeds its bounds or repeats a copy.' })
})
export type ReviewEnvelope = z.infer<typeof reviewEnvelopeSchema>
export const cloudReviewRecordSchema = z.object({
  packId: reviewPackIdSchema,
  version: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  envelope: reviewEnvelopeSchema,
}).strict().refine((record) => record.packId === record.envelope.packId)
export type CloudReviewRecord = z.infer<typeof cloudReviewRecordSchema>
export const reviewWriteSchema = z.object({
  expectedOwner: z.string().min(1).max(150),
  operationId: z.string().uuid(),
  packId: reviewPackIdSchema,
  version: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  envelope: reviewEnvelopeSchema,
  action: z.enum(['advance', 'recover']),
}).strict().refine((record) => record.packId === record.envelope.packId)
export type ReviewWrite = z.infer<typeof reviewWriteSchema>
export const reviewReadResponseSchema = z.object({
  owner: z.string().min(1).max(150),
  reviews: z.array(cloudReviewRecordSchema).max(3),
}).strict().refine((response) =>
  new Set(response.reviews.map((record) => record.packId)).size === response.reviews.length)
export const reviewWriteResponseSchema = z.object({
  owner: z.string().min(1).max(150),
  saved: z.boolean(),
  record: cloudReviewRecordSchema,
  conflict: z.literal(true).optional(),
}).strict().refine((response) => response.saved !== Boolean(response.conflict))
export function reviewEnvelopeOwnedBy(envelope: ReviewEnvelope, owner: string) {
  const active = reviewSnapshot(envelope.activeRaw)
  if (!active || active.ownerId !== owner || active.packId !== envelope.packId) return false
  return envelope.archives.every((entry) => {
    try {
      const value: unknown = JSON.parse(entry.raw)
      if (value && typeof value === 'object' && 'ownerId' in value)
        return (value as { ownerId: unknown }).ownerId === owner
      return true
    } catch { return true } // Preserve unreadable copies without interpreting them.
  })
}
