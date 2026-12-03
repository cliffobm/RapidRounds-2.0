import { z } from 'zod'
import {
  getRapidRound,
  rapidRoundRevision,
  roundVariantIds,
} from '@/lib/learning/rapid-rounds'

export const clinicalReviewChecks = {
  scope: 'Fits a newly licensed RN and the stated care setting',
  key: 'Keys and matrix classifications follow from the information given',
  mechanism: 'Physiology explains the findings and decision',
  alternatives: 'Alternatives are plausible and have accurate explanations',
  evidence: 'Sources are current, applicable and support the teaching',
  accessibility: 'Wording, layout and response controls are usable',
} as const
export const contentReviewSchema = z
  .object({
    roundId: z.string().max(150),
    revision: z.string().max(160),
    verdict: z.enum(['reviewed', 'needs_changes']),
    reviewerName: z.string().trim().min(3).max(120),
    credentials: z.string().trim().min(2).max(120),
    note: z.string().trim().min(10).max(2000),
    checks: z
      .object({
        scope: z.boolean(),
        key: z.boolean(),
        mechanism: z.boolean(),
        alternatives: z.boolean(),
        evidence: z.boolean(),
        accessibility: z.boolean(),
      })
      .strict(),
  })
  .strict()
  .refine(
    (v) => v.verdict !== 'reviewed' || Object.values(v.checks).every(Boolean),
    { message: 'Complete every check before recording a reviewed version.' }
  )
export type ContentReview = {
  id: string
  round_id: string
  revision: string
  verdict: 'reviewed' | 'needs_changes'
  reviewer_name: string
  credentials: string
  note: string
  created_at: string
}
export function publishedResolution(
  activity: string,
  itemId: string,
  reportedRevision: string
) {
  if (activity !== 'rapid-round' || reportedRevision === rapidRoundRevision)
    return null
  for (const id of [
    'a-change-in-breathing',
    'the-target-is-not-the-whole-story',
    'two-kinds-of-fluid-concern',
    'the-dressing-is-only-one-clue',
    'infection-and-the-circulation',
    'the-temperature-can-mislead',
    'less-urine-more-context',
    'potassium-in-context',
    'comfortable-or-too-sedated',
    'the-new-clue-changes-the-plan',
  ]) {
    for (const variantId of roundVariantIds) {
      const current = getRapidRound(id, rapidRoundRevision, variantId)!,
        old = getRapidRound(id, reportedRevision, variantId)
      const now = current.steps.find((p) => p.id === itemId),
        before = old?.steps.find((p) => p.id === itemId)
      if (now && before && JSON.stringify(now) !== JSON.stringify(before))
        return {
          revision: rapidRoundRevision,
          href: `/rapid-rounds?case=${id}&revision=${rapidRoundRevision}&variant=${variantId}`,
        }
      if (
        itemId === `${id}:clue` &&
        old &&
        current.workshop &&
        JSON.stringify(old.workshop ?? old.clue) !==
          JSON.stringify(current.workshop)
      )
        return {
          revision: rapidRoundRevision,
          href: `/rapid-rounds?case=${id}&revision=${rapidRoundRevision}&variant=${variantId}`,
        }
    }
  }
  return null
}
