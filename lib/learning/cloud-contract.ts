import { z } from 'zod'
import { isLearningRecordKey } from './storage'
import { attemptRecordSchema } from './attempt-history'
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
          isLearningRecordKey(key) && key !== 'rapidrounds-attempt-history-v1'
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
