import { rapidRoundsV2 } from './rapid-rounds-content.v2'
import { buildRoundVariation } from './rapid-round-variations'
import { roundVariantIds } from './rapid-rounds-model'
import { challengesForRound } from './round-challenges'

// Parallel presentations are authored data, never random combinations of vital
// signs. A saved attempt always resolves its exact revision and presentation.
export const allRapidRoundVariants = rapidRoundsV2.flatMap((base) =>
  roundVariantIds.map((id) => ({
    ...buildRoundVariation(base, id),
    challenges: challengesForRound(base.id),
  }))
)
export const rapidRounds = allRapidRoundVariants.filter(
  (round) => round.variantId === 'v01'
)
