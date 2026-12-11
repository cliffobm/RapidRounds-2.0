import { medicationRemediationPack } from './remediation'
import { renalMetabolicRemediationPack } from './remediation-packs/renal-metabolic'
import { cardiorespiratoryRemediationPack } from './remediation-packs/cardiorespiratory'
import type { RemediationPack, RemediationPackId } from './remediation-types'

// Medication keeps its legacy API and browser keys. Content changes receive a
// new revision and use explicit preservation before starting an updated review.
export const remediationPacks: RemediationPack[] = [
  {
    ...medicationRemediationPack,
    id: 'medication-safety',
    title: 'Medication safety',
    subtitle: 'Opioids, sedation and breathing',
    description:
      'Notice medication harm. Connect the changes. Choose the next action.',
    practiceCollectionId: 'medications-safety',
  },
  renalMetabolicRemediationPack,
  cardiorespiratoryRemediationPack,
]
export function getRemediationPack(id: RemediationPackId): RemediationPack {
  const pack = remediationPacks.find((candidate) => candidate.id === id)
  if (!pack) throw Error('This focused review is unavailable.')
  return pack
}
export const remediationHref = (id: RemediationPackId) => `/review/${id}`
