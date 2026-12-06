import { neuroDeteriorationCase } from './clinical-cases/neuro-deterioration'
import { sepsisReassessmentCase } from './clinical-cases/sepsis-reassessment'
import { lithiumToxicityCase } from './clinical-cases/lithium-toxicity'
import { insulinSafetyCase } from './clinical-cases/insulin-safety'

/** Original pilot cases. Review status is explicit; published revisions are immutable. */
export const clinicalCases = [
  neuroDeteriorationCase,
  sepsisReassessmentCase,
  lithiumToxicityCase,
  insulinSafetyCase,
]
