import { clinicalCases } from './clinical-cases'
import { bloomNeuroCase } from './clinical-cases/case-room-neuro-deterioration'
import { bloomSepsisCase } from './clinical-cases/case-room-sepsis-reassessment'
import { bloomLithiumCase } from './clinical-cases/case-room-lithium-toxicity'
import { bloomInsulinCase } from './clinical-cases/case-room-insulin-safety'
import { bloomStrokeCase } from './clinical-cases/case-room-stroke-uncertainty'
import publishedBloom from './clinical-cases/archive/bloom-2026-12-07.json'
import publishedKidneyFlagship from './clinical-cases/archive/flagship-kidney-2026-12-17.json'
import type { ClinicalCase } from './clinical-case-types'
import { infectionPerfusionCases } from './clinical-cases/case-room-infection-perfusion-pack'
import { assessmentSafetyCases } from './clinical-cases/case-room-assessment-safety-pack'
import { cardiopulmonaryCases } from './clinical-cases/case-room-cardiopulmonary-pack'
import { flagshipKidneyTrend } from './clinical-cases/flagship-kidney-trend'
import { flagshipBreathingChange } from './clinical-cases/flagship-breathing-change'

export const flagshipCaseChallenges = [
  flagshipKidneyTrend,
  flagshipBreathingChange,
]

/** New series have distinct IDs. Published six-decision cases are never repointed. */
export const caseRoomCases = [
  ...flagshipCaseChallenges,
  bloomNeuroCase,
  bloomSepsisCase,
  bloomLithiumCase,
  bloomInsulinCase,
  bloomStrokeCase,
  ...infectionPerfusionCases,
  ...assessmentSafetyCases,
  ...cardiopulmonaryCases,
]
export const allClinicalCases = [...clinicalCases, ...caseRoomCases]
/** Frozen published definitions keep old saved answers and grading interpretable. */
export const archivedClinicalCases = [
  ...(publishedBloom as ClinicalCase[]),
  publishedKidneyFlagship as ClinicalCase,
]
export const allClinicalCaseVersions = [
  ...allClinicalCases,
  ...archivedClinicalCases,
]
export const resolveClinicalCase = (id: string, revision?: string) =>
  (revision ? allClinicalCaseVersions : allClinicalCases).find(
    (story) => story.id === id && (!revision || story.revision === revision)
  )
export const clinicalCaseHref = (story: ClinicalCase) =>
  story.progression === 'blooms'
    ? `/evolving/${story.id}?revision=${encodeURIComponent(story.revision)}`
    : `/evolving/${story.id}`
