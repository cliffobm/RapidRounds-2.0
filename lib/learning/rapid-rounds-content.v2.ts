import { rapidRoundsV1 } from './rapid-rounds-content.v1'
import { refineRapidRound } from './rapid-round-refinements'

// The original pilot is immutable. New encounters get a distinct revision,
// preserving the exact questions, keys and option order of saved attempts.
export const rapidRoundsV2 = rapidRoundsV1.map(refineRapidRound)
