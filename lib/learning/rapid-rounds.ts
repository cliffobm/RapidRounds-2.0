export * from './rapid-rounds-model'
export { rapidRounds, allRapidRoundVariants } from './rapid-rounds-content'
import { rapidRounds, allRapidRoundVariants } from './rapid-rounds-content'
import { rapidRoundsV1 } from './rapid-rounds-content.v1'
import { rapidRoundsV2 } from './rapid-rounds-content.v2'
import {
  bloomTargets,
  rapidRoundRevision,
  firstRapidRoundRevision,
  previousRapidRoundRevision,
  roundVariantIds,
  roundCategories,
  roundSkills,
} from './rapid-rounds-model'

export function getRapidRound(
  id: string,
  revision = rapidRoundRevision,
  variantId = 'v01'
) {
  const parts = id.split(':')
  if (parts.length > 2) return undefined
  const family = parts[0]!,
    variant = parts[1] ?? variantId
  if (!roundVariantIds.includes(variant as (typeof roundVariantIds)[number]))
    return undefined
  const bank =
    revision === rapidRoundRevision
      ? allRapidRoundVariants
      : revision === previousRapidRoundRevision
        ? rapidRoundsV2
        : revision === firstRapidRoundRevision
          ? rapidRoundsV1
          : []
  return bank.find(
    (r) =>
      r.id === family &&
      (revision === rapidRoundRevision
        ? r.variantId === variant
        : variant === 'v01')
  )
}
export function roundReviewReference(
  id: string,
  revision = rapidRoundRevision,
  variantId = 'v01'
) {
  return revision === rapidRoundRevision ? `${id}:${variantId}` : id
}
export function rapidRoundBlueprint(variantId = 'v01') {
  const items = rapidRounds.flatMap(
    (r) => getRapidRound(r.id, rapidRoundRevision, variantId)?.steps ?? []
  )
  return {
    total: items.length,
    categories: Object.entries(roundCategories).map(([id, v]) => ({
      id,
      ...v,
      actual: items.filter((i) => i.category === id).length,
    })),
    cognition: Object.entries(bloomTargets).map(([id, target]) => ({
      id,
      target,
      actual: items.filter((i) => i.bloom === id).length,
    })),
    skills: Object.entries(roundSkills).map(([id, title]) => ({
      id,
      title,
      actual: items.filter((i) => i.skill === id).length,
    })),
    formats: {
      choice: items.filter((i) => i.format === 'choice').length,
      matrix: items.filter((i) => i.format === 'matrix').length,
    },
    prerequisites: items.filter((i) => i.skill === null).length,
    presentations: allRapidRoundVariants.length,
    bankTotal: allRapidRoundVariants.reduce((n, r) => n + r.steps.length, 0),
    challengeCount: rapidRounds.reduce(
      (n, r) => n + (r.challenges?.length ?? 0),
      0
    ),
  }
}
