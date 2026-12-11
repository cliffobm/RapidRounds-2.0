import type { PillarId } from './pillars'

export type RemediationPackId =
  | 'medication-safety'
  | 'renal-metabolic'
  | 'cardiorespiratory-deterioration'
export type RemediationStep = {
  id: string
  phase: 'diagnostic' | 'focused' | 'priority' | 'transfer' | 'recheck'
  topicId: string
  skill: PillarId
  level: 'foundation' | 'challenge' | 'advanced'
  context: string
  prompt: string
  options: { id: string; text: string; explanation: string }[]
  correct: string
  takeaway: string
  sources: string[]
}
export type RemediationPack = {
  id: RemediationPackId
  title: string
  subtitle: string
  description: string
  practiceCollectionId: string
  revision: string
  reviewStatus: 'educational-draft'
  steps: RemediationStep[]
}
