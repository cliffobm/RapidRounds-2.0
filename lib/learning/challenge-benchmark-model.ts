import { z } from 'zod'

export const CHALLENGE_SCHEMA_VERSION = 1 as const
export const CHALLENGE_PROMPT_SET_VERSION = 'rr-reasoning-prompts-1' as const
export const LEGACY_CHALLENGE_PROMPT_SET_VERSION =
  'legacy-prompts-unknown' as const
export const CHALLENGE_ALGORITHM_VERSION = 'rr-benchmark-1' as const
export const CHALLENGE_BATCH_LIMIT = 100
export const CHALLENGE_BATCH_BYTES = 256 * 1024

const uuid = z.string().uuid()
const timestamp = z.string().datetime({ offset: true })
const version = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/)
const optionId = z.string().min(1).max(80)
const sequence = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const watermark = z
  .string()
  .regex(/^(0|[1-9][0-9]*)$/)
  .max(40)
const itemId = z
  .string()
  .min(1)
  .max(180)
  .regex(/^challenge:[a-z0-9-]+$/)

export type Captured<T> =
  | { status: 'captured'; value: T }
  | {
      status: 'not_requested' | 'omitted' | 'technical_loss' | 'legacy_unknown'
    }

export const capturedSchema = <T extends z.ZodTypeAny>(value: T) =>
  z.discriminatedUnion('status', [
    z.object({ status: z.literal('captured'), value }).strict(),
    z.object({ status: z.literal('not_requested') }).strict(),
    z.object({ status: z.literal('omitted') }).strict(),
    z.object({ status: z.literal('technical_loss') }).strict(),
    z.object({ status: z.literal('legacy_unknown') }).strict(),
  ])

const capturedText = capturedSchema(
  z
    .string()
    .max(400)
    .refine((text) => text.trim().length > 0, 'Use omitted for a blank field')
)
export const rationaleSchema = z
  .object({
    cues: capturedText,
    explanation: capturedText,
    verification: capturedText,
  })
  .strict()
export type Rationale = z.infer<typeof rationaleSchema>

export const challengeItemTupleSchema = z
  .object({
    itemId,
    contentVersion: version,
    keyVersion: version,
    bankVersion: version,
    contentHash: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict()
export type ChallengeItemTuple = z.infer<typeof challengeItemTupleSchema>

const orderedOptions = z
  .array(optionId)
  .length(4)
  .refine(
    (ids) => new Set(ids).size === ids.length,
    'Displayed option identities must be unique'
  )
export const challengeSourceSchema = z.enum([
  'native_v1',
  'legacy_checkpoint_import',
])
export const challengeHelpSchema = z.enum([
  'none_reported',
  'hint',
  'external',
  'multiple',
  'unknown',
])

export const challengePresentationSchema = challengeItemTupleSchema
  .extend({
    schemaVersion: z.literal(1),
    presentationId: uuid,
    coreSessionId: uuid.nullable(),
    roundId: z
      .string()
      .min(1)
      .max(180)
      .regex(/^[a-z0-9-]+$/),
    revision: version,
    variantId: z.enum([
      'v01',
      'v02',
      'v03',
      'v04',
      'v05',
      'v06',
      'v07',
      'v08',
      'v09',
      'v10',
    ]),
    coreMode: z.enum(['guided', 'independent']),
    coreRationaleViewed: z.boolean().nullable(),
    context: z.literal('post_core_debrief'),
    selectionSource: z.enum([
      'ordinary_bag',
      'manual',
      'retest',
      'legacy_import',
    ]),
    slot: z.literal('optional_challenge').nullable(),
    retestOf: uuid.nullable(),
    displayedOptionIds: orderedOptions,
    deviceId: uuid,
    deviceSequence: sequence,
    predecessorEventId: uuid.nullable(),
    clientOpenedAt: timestamp.nullable(),
    historyBoundary: z
      .object({
        startedAt: timestamp.nullable(),
        priorExposure: z.enum(['unknown', 'known']),
      })
      .strict(),
    historyWatermark: watermark.nullable(),
    source: challengeSourceSchema,
  })
  .strict()
  .superRefine((p, ctx) => {
    if (p.slot !== null && p.coreSessionId === null)
      ctx.addIssue({
        code: 'custom',
        path: ['slot'],
        message: 'A debrief binding requires a core session',
      })
    if (
      p.selectionSource === 'retest' &&
      (p.retestOf === null || p.slot !== null)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['retestOf'],
        message:
          'A retest needs its original presentation and cannot replace a debrief binding',
      })
    if (p.selectionSource !== 'retest' && p.retestOf !== null)
      ctx.addIssue({
        code: 'custom',
        path: ['retestOf'],
        message: 'Only an explicit retest may link a prior observation',
      })
    if (p.retestOf === p.presentationId)
      ctx.addIssue({
        code: 'custom',
        path: ['retestOf'],
        message: 'A presentation cannot retest itself',
      })
    if (
      p.source === 'legacy_checkpoint_import' &&
      p.selectionSource !== 'legacy_import'
    )
      ctx.addIssue({
        code: 'custom',
        path: ['selectionSource'],
        message: 'Legacy provenance must remain explicit',
      })
  })
export type ChallengePresentation = z.infer<typeof challengePresentationSchema>

export const initialChallengeResponseSchema = challengeItemTupleSchema
  .extend({
    schemaVersion: z.literal(1),
    responseId: uuid,
    presentationId: uuid,
    promptSetVersion: z.enum([
      CHALLENGE_PROMPT_SET_VERSION,
      LEGACY_CHALLENGE_PROMPT_SET_VERSION,
    ]),
    selectedOptionId: optionId,
    displayedOptionIds: orderedOptions,
    rationale: rationaleSchema,
    confidence: capturedSchema(z.number().int().min(0).max(100).multipleOf(10)),
    priorFamiliarity: z.enum(['no', 'yes', 'unsure', 'unreported']),
    help: challengeHelpSchema,
    feedbackState: z.enum(['not_available', 'available', 'unknown']),
    clientSubmittedAt: timestamp.nullable(),
    deviceId: uuid,
    deviceSequence: sequence,
    predecessorEventId: uuid.nullable(),
    source: challengeSourceSchema,
  })
  .strict()
  .superRefine((response, ctx) => {
    if (
      response.promptSetVersion !==
      (response.source === 'legacy_checkpoint_import'
        ? LEGACY_CHALLENGE_PROMPT_SET_VERSION
        : CHALLENGE_PROMPT_SET_VERSION)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['promptSetVersion'],
        message:
          'Reasoning-prompt provenance must match the observation source',
      })
    if (!response.displayedOptionIds.includes(response.selectedOptionId))
      ctx.addIssue({
        code: 'custom',
        path: ['selectedOptionId'],
        message: 'Selected option must be one of the displayed identities',
      })
  })
export type InitialChallengeResponse = z.infer<
  typeof initialChallengeResponseSchema
>

export const challengeEventTypes = [
  'offer',
  'declined',
  'prompt_available',
  'render_confirmed',
  'resume',
  'hint',
  'feedback_available',
  'practice_response',
  'reflection',
  'abandoned',
  'historical_content_view',
] as const
export const challengeEventSchema = z
  .object({
    schemaVersion: z.literal(1),
    eventId: uuid,
    presentationId: uuid.nullable(),
    offerId: uuid.nullable(),
    eventType: z.enum(challengeEventTypes),
    payload: z
      .object({
        selectedOptionId: optionId.optional(),
        reason: z.string().max(200).optional(),
        reflection: z.string().max(1200).optional(),
        help: challengeHelpSchema.optional(),
      })
      .strict(),
    deviceId: uuid,
    deviceSequence: sequence,
    predecessorEventId: uuid.nullable(),
    clientOccurredAt: timestamp.nullable(),
  })
  .strict()
  .superRefine((event, ctx) => {
    if (['offer', 'declined'].includes(event.eventType)) {
      if (event.offerId === null || event.presentationId !== null)
        ctx.addIssue({
          code: 'custom',
          message: 'A pre-open offer has an offer ID and no item presentation',
        })
    } else if (event.presentationId === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['presentationId'],
        message: 'Item activity requires its presentation',
      })
    }
    if (
      event.eventType === 'practice_response' &&
      event.payload.selectedOptionId === undefined
    )
      ctx.addIssue({
        code: 'custom',
        path: ['payload'],
        message: 'A practice response requires a stable option identity',
      })
    if (
      event.eventType !== 'practice_response' &&
      event.payload.selectedOptionId !== undefined
    )
      ctx.addIssue({
        code: 'custom',
        path: ['payload'],
        message: 'An answer choice belongs only to a practice-response event',
      })
  })
export type ChallengeEvent = z.infer<typeof challengeEventSchema>

const operationBase = {
  id: uuid,
  dependsOn: z.array(uuid).max(CHALLENGE_BATCH_LIMIT),
}
export const challengeOperationSchema = z
  .discriminatedUnion('type', [
    z
      .object({
        ...operationBase,
        type: z.literal('presentation'),
        payload: challengePresentationSchema,
      })
      .strict(),
    z
      .object({
        ...operationBase,
        type: z.literal('response'),
        payload: initialChallengeResponseSchema,
      })
      .strict(),
    z
      .object({
        ...operationBase,
        type: z.literal('event'),
        payload: challengeEventSchema,
      })
      .strict(),
  ])
  .superRefine((operation, ctx) => {
    const payloadId =
      operation.type === 'presentation'
        ? operation.payload.presentationId
        : operation.type === 'response'
          ? operation.payload.responseId
          : operation.payload.eventId
    if (operation.id !== payloadId)
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message: 'Operation identity must match its immutable record identity',
      })
    if (
      operation.dependsOn.includes(operation.id) ||
      new Set(operation.dependsOn).size !== operation.dependsOn.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['dependsOn'],
        message:
          'Dependencies must be unique and cannot include the operation itself',
      })
  })
export type ChallengeOperation = z.infer<typeof challengeOperationSchema>

export function utf8ByteLength(text: string): number {
  let length = 0
  for (const char of text) {
    const code = char.codePointAt(0)!
    length += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4
  }
  return length
}

export const challengeBatchSchema = z
  .object({
    operations: z
      .array(challengeOperationSchema)
      .min(1)
      .max(CHALLENGE_BATCH_LIMIT),
  })
  .strict()
  .superRefine((batch, ctx) => {
    if (
      new Set(batch.operations.map((op) => op.id)).size !==
      batch.operations.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['operations'],
        message: 'Operation IDs must be unique within a batch',
      })
    if (utf8ByteLength(JSON.stringify(batch)) > CHALLENGE_BATCH_BYTES)
      ctx.addIssue({
        code: 'custom',
        message: 'The challenge batch exceeds 256 KiB',
      })
  })
export type ChallengeBatch = z.infer<typeof challengeBatchSchema>

// JSON only, with sorted object keys. Arrays retain order, so reordered displayed
// choices are a different immutable payload. Undefined and non-finite values are
// rejected rather than silently discarded before idempotency comparison.
export function canonicalStringify(value: unknown): string {
  const seen = new Set<object>()
  const visit = (entry: unknown): string => {
    if (entry === null) return 'null'
    if (typeof entry === 'string' || typeof entry === 'boolean')
      return JSON.stringify(entry)
    if (typeof entry === 'number' && Number.isFinite(entry))
      return JSON.stringify(entry)
    if (typeof entry !== 'object')
      throw new TypeError('Canonical evidence must be JSON data')
    const object = entry as object
    if (seen.has(object))
      throw new TypeError('Canonical evidence cannot contain cycles')
    seen.add(object)
    try {
      if (Array.isArray(entry)) return `[${Array.from(entry, visit).join(',')}]`
      if (
        Object.getPrototypeOf(entry) !== Object.prototype &&
        Object.getPrototypeOf(entry) !== null
      )
        throw new TypeError(
          'Canonical evidence must contain plain JSON objects'
        )
      return `{${Object.keys(entry)
        .sort()
        .map(
          (key) =>
            `${JSON.stringify(key)}:${visit((entry as Record<string, unknown>)[key])}`
        )
        .join(',')}}`
    } finally {
      seen.delete(object)
    }
  }
  return visit(value)
}

export async function sha256Canonical(value: unknown): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalStringify(value))
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export type DerivedEligibility = {
  algorithmVersion: typeof CHALLENGE_ALGORITHM_VERSION
  asOfServerSequence: string
  exactItemExposure: 'first_recorded' | 'repeat' | 'unknown' | 'ambiguous'
  relatedFamilyPreviouslySeen: boolean | null
  chronology: 'reconciled' | 'pending_sync' | 'ambiguous' | 'unknown_legacy'
  clinicalAtResponse: 'reviewed' | 'pending' | 'needs_changes' | 'unknown'
  clinicalCurrent: 'reviewed' | 'pending' | 'needs_changes' | 'unknown'
  rationaleStatus: 'complete_final' | 'partial' | 'unrated' | 'disputed'
  strictFirstEligible: boolean
  baselineExposureClass: 'known_first' | 'reference_unknown'
  reasonCodes: string[]
}
