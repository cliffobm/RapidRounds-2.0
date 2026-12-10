import { z } from 'zod'
import { isCloudLearningRecordKey } from './storage'
import { attemptRecordSchema, type AttemptRecord } from './attempt-history'
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue }
const json: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number().finite(),
    z.string().max(200000),
    z.array(json).max(1000),
    z.record(json),
  ])
)
export const cloudRecordSchema = z
  .object({
    key: z
      .string()
      .refine(
        (key) =>
          isCloudLearningRecordKey(key) &&
          key !== 'rapidrounds-attempt-history-v1'
      ),
    value: json,
    version: z.number().int().min(0),
  })
  .strict()
  .refine((value) => JSON.stringify(value.value).length <= 200000)
export const cloudWriteSchema = z
  .object({
    attempts: z.array(attemptRecordSchema).max(50).default([]),
    records: z.array(cloudRecordSchema).max(10).default([]),
  })
  .strict()
export type CloudRecord = z.infer<typeof cloudRecordSchema>
export type LearningSummary = { attempts: number; roundIds: string[] }

// Item-level evidence makes completed records larger. Keep catch-up uploads
// bounded without dropping later attempts; they remain pending for the next flush.
export function learningAttemptBatch(pending: readonly AttemptRecord[]) {
  const batch: AttemptRecord[] = []
  let size = 2
  for (const attempt of pending) {
    const length = JSON.stringify(attempt).length + 1
    if (batch.length === 50 || size + length > 600_000) break
    batch.push(attempt)
    size += length
  }
  return batch
}
