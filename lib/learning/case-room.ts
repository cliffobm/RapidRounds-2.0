import { clinicalCases } from './clinical-cases'
import { bloomNeuroCase } from './clinical-cases/case-room-neuro-deterioration'
import { bloomSepsisCase } from './clinical-cases/case-room-sepsis-reassessment'
import { bloomLithiumCase } from './clinical-cases/case-room-lithium-toxicity'
import { bloomInsulinCase } from './clinical-cases/case-room-insulin-safety'
import { bloomStrokeCase } from './clinical-cases/case-room-stroke-uncertainty'

/** New series have distinct IDs. Published six-decision cases are never repointed. */
export const caseRoomCases = [
  bloomNeuroCase,
  bloomSepsisCase,
  bloomLithiumCase,
  bloomInsulinCase,
  bloomStrokeCase,
]
export const allClinicalCases = [...clinicalCases, ...caseRoomCases]
