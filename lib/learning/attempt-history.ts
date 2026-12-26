import { z } from 'zod'
import { pillars } from './pillars'
import { currentLearnerScope, learningStorage as localStorage } from './storage'
import { cloudCaptureEnabled, enqueueAttempt } from './cloud-outbox'

export const historyKey = 'rapidrounds-attempt-history-v1'
export const progressEvent = 'rapidrounds-progress'
const kinds = [
  'rapid-round',
  'rapid-response',
  'study',
  'practice',
  'guided-case',
  'evolving-case',
  'legacy-practice',
  'quick-check',
] as const
const levels = [
  'foundation',
  'challenge',
  'advanced',
  'mixed',
  'unclassified',
] as const
export function isLearningHref(value: string) {
  if (!value.startsWith('/') || value.startsWith('//')) return false
  try {
    const url = new URL(value, 'https://rapidrounds.local')
    return (
      url.origin === 'https://rapidrounds.local' &&
      // Case Challenges use the ordinary owner-scoped learning protocol.
      // They never activate the separate challenge-benchmark capture service.
      /^\/(rapid-rounds|case-room\/encounters|rapid-response|practice|quick-check|quiz|study|study\/topics\/(medications-safety|renal-metabolic|assessment-safety|person-centered-genetics|neurologic-trends|sepsis-reassessment|medication-toxicity)|pathway\/transfer|rr\/(sepsis|tavr|chest-pain|neuro-change|respiratory-change|fluid-loss)|evolving\/(case-challenge-kidney-trend|case-challenge-breathing-change|fever-neuro|pancreas-balance|skin-systemic|leg-to-lung|abdomen-turn|nutrition-context|medication-shift|kidney-trend|neuro-deterioration|sepsis-reassessment|lithium-toxicity|insulin-safety|case-room-neuro-deterioration|case-room-sepsis-reassessment|case-room-lithium-toxicity|case-room-insulin-safety|case-room-stroke-uncertainty|case-room-fever-neuro|case-room-pancreas-balance|case-room-skin-systemic|case-room-leg-to-lung|case-room-abdomen-turn|case-room-nutrition-context|case-room-medication-shift|case-room-kidney-trend|case-room-tavr|case-room-chest-pain|case-room-respiratory-change|case-room-fluid-loss))$/.test(
        url.pathname
      ) &&
      value.length <= 500
    )
  } catch {
    return false
  }
}
const count = z.number().int().min(0).max(100)
export const itemOutcomeSchema = z
  .object({
    itemId: z.string().min(1).max(180),
    revision: z.string().min(1).max(150),
    topicId: z.string().min(1).max(100),
    topicTitle: z.string().min(1).max(180),
    skill: z
      .string()
      .refine((value) => pillars.some((pillar) => pillar.id === value))
      .transform((value) => value as (typeof pillars)[number]['id'])
      .optional(),
    level: z.enum(['foundation', 'challenge', 'advanced', 'unclassified']),
    bloomLevel: z
      .enum([
        'remember',
        'understand',
        'apply',
        'analyze',
        'evaluate',
        'create',
      ])
      .optional(),
    earned: z.number().finite().min(0).max(100),
    possible: z.number().finite().positive().max(100),
    assisted: z.boolean(),
    skipped: z.boolean(),
  })
  .refine((outcome) => outcome.earned <= outcome.possible)
  .refine((outcome) => !outcome.skipped || outcome.earned === 0)
export type ItemOutcome = z.infer<typeof itemOutcomeSchema>
export const attemptRecordSchema = z
  .object({
    id: z.string().min(1).max(240),
    kind: z.enum(kinds),
    contentId: z.string().min(1).max(150),
    title: z.string().min(1).max(180),
    revision: z.string().min(1).max(150),
    level: z.enum(levels),
    mode: z.enum(['guided', 'check', 'case']),
    variant: z.string().max(150),
    variantId: z
      .enum([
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
      ])
      .optional(),
    correct: count,
    answered: count,
    skipped: count,
    assisted: count,
    credit: z
      .object({
        earned: z.number().min(0).max(100),
        possible: z.number().positive().max(100),
      })
      .refine((v) => v.earned <= v.possible)
      .optional(),
    scoringModel: z.literal('equal-decisions-v1').optional(),
    concepts: z
      .array(z.object({ id: z.string().min(1).max(100), matched: z.boolean() }))
      .max(100)
      .optional(),
    responses: z
      .array(
        z.object({
          itemId: z.string().min(1).max(180),
          selected: z.array(z.string().max(180)).max(20),
          assisted: z.boolean(),
          skipped: z.boolean(),
        })
      )
      .max(100)
      .optional(),
    itemOutcomes: z.array(itemOutcomeSchema).min(1).max(100).optional(),
    completedAt: z.string().datetime().nullable(),
    source: z.enum(['tracked', 'saved']),
    href: z.string().refine(isLearningHref),
    timing: z
      .object({
        activeMs: z.number().int().min(0).max(86_400_000),
        budgetMs: z.number().int().positive().max(86_400_000).nullable(),
        mode: z.enum(['untimed', 'challenge']),
        exceededBudget: z.boolean(),
      })
      .optional(),
    skills: z
      .array(
        z.object({
          skill: z
            .string()
            .refine((value) => pillars.some((pillar) => pillar.id === value))
            .transform((value) => value as (typeof pillars)[number]['id']),
          correct: count,
          answered: count,
        })
      )
      .max(6),
  })
  .refine(
    (record) =>
      record.correct <= record.answered &&
      record.assisted <= record.answered &&
      record.answered + record.skipped <= 100 &&
      record.answered + record.skipped > 0 &&
      (record.source === 'saved'
        ? record.completedAt === null
        : record.completedAt !== null) &&
      record.skills.every((skill) => skill.correct <= skill.answered) &&
      new Set(record.skills.map((skill) => skill.skill)).size ===
        record.skills.length &&
      (!record.itemOutcomes ||
        (record.itemOutcomes.length === record.answered + record.skipped &&
          record.itemOutcomes.filter((item) => item.skipped).length ===
            record.skipped &&
          new Set(record.itemOutcomes.map((item) => item.itemId)).size ===
            record.itemOutcomes.length))
  )
export type AttemptRecord = z.infer<typeof attemptRecordSchema>
export function readAttempts(raw: string | null): AttemptRecord[] {
  try {
    const values: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(values) || values.length > 500) return []
    const seen = new Set<string>()
    return values
      .flatMap((value) => {
        const parsed = attemptRecordSchema.safeParse(value)
        if (!parsed.success || seen.has(parsed.data.id)) return []
        seen.add(parsed.data.id)
        return [parsed.data]
      })
      .slice(-200)
  } catch {
    return []
  }
}
export function recordAttempt(record: AttemptRecord): boolean {
  const parsed = attemptRecordSchema.safeParse(record)
  if (!parsed.success) return false
  try {
    const existing = readAttempts(localStorage.getItem(historyKey))
    const owner = currentLearnerScope()
    const retainedForSync =
      !cloudCaptureEnabled(owner) || enqueueAttempt(owner, parsed.data)
    if (existing.some((item) => item.id === parsed.data.id))
      return retainedForSync
    localStorage.setItem(
      historyKey,
      JSON.stringify([...existing, parsed.data].slice(-200))
    )
    return retainedForSync
  } catch {
    return false
  }
}
export function newAttemptId(prefix: string) {
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return `${prefix}:${id}`
}
