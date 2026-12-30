import type { AttemptRecord } from './attempt-history'
import { learningEvidence } from './learning-evidence'
import { medicationReviewEvidence } from './medication-review-evidence'
import { getRemediationPack } from './remediation-packs'
import type { RemediationPackId } from './remediation-types'

const renalItems = new Set([
  ...[
    'stoma-normal-sodium',
    'creatinine-low-muscle',
    'hemolyzed-potassium',
    'congested-kidney',
    'hemodynamic-exposures',
    'unmeasured-urine',
    'calcium-ecg-potassium',
    'potassium-rebound',
    'post-insulin-sweating',
    'decongestion-creatinine',
    'fluid-challenge-no-benefit',
    'dilution-creatinine',
    'output-recovers-before-creatinine',
    'ongoing-stoma-replacement',
    'aki-discharge-plan',
  ].map((key) => `v2-progress-renal-${key}`),
  'v2-renal-f-creatinine',
  'v2-renal-f-output',
  'v2-renal-f-potassium',
  'v2-renal-f-medicine',
  'v2-renal-c-fluid',
  'v2-renal-c-sample',
  'v2-renal-c-rebound',
  'v2-renal-a-normal-ecg',
  'v2-renal-a-volume',
])
const cardiorespiratoryItems = new Set([
  ...[
    'ventilator-delivered-volume',
    'neuromuscular-respiratory-reserve',
    'rib-trauma-fatigue',
    'niv-partial-response',
    'high-flow-hidden-work',
    'breathing-trial-fatigue',
    'decongestion-and-perfusion',
    'positive-pressure-hypotension',
    'bleeding-normal-saturation',
    'foundation-oxygen-target',
  ].map((key) => `v2-progress-cr-${key}`),
  'v2-ac-pulm-template-foundation-oximetry-versus-ventilation',
  'v2-ac-pulm-template-foundation-speech-limitation-in-asthma',
  'v2-ac-pulm-template-challenge-a-quieter-chest-during-worsening-asthma',
  'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation',
  'v2-ac-pulm-template-challenge-improved-saturation-at-greater-oxygen-support',
  'v2-ac-pulm-template-advanced-worsening-acidosis-during-a-technically-improved-niv-trial',
  'v2-ac-pulm-template-advanced-a-normalizing-carbon-dioxide-in-exhausted-asthma',
  'v2-cv-shock-f2',
  'v2-cv-shock-f5',
  'v2-cv-shock-c2',
  'v2-cv-shock-a2',
  'v2-cv-shock-a5',
  'v2-cv-sepsis-c1',
  'v2-cv-sepsis-c2',
  'v2-cv-sepsis-a1',
  'v2-cv-sepsis-a4',
  'v2-ncjmm-sepsis-challenge-normal-pressure',
  'v2-ncjmm-sepsis-advanced-fluid-tolerance',
  'v2-ncjmm-sepsis-advanced-lactate-context',
])
const caseFamilies: Record<RemediationPackId, ReadonlySet<string>> = {
  'medication-safety': new Set(['case-room-medication-shift']),
  'renal-metabolic': new Set([
    'case-room-kidney-trend',
    'case-challenge-kidney-trend',
  ]),
  'cardiorespiratory-deterioration': new Set([
    'case-room-respiratory-change',
    'case-challenge-breathing-change',
  ]),
}

// This is an editorial scope map, not a keyword classifier. A DKA, withdrawal,
// coronary-treatment or infection-source-control miss does not establish a gap
// taught by these focused pathways, even when its collection is related.
function canonicalAttempts(attempts: readonly AttemptRecord[]) {
  const unique = new Map<string, AttemptRecord>()
  const ambiguous = new Set<string>()
  const signature = (attempt: AttemptRecord) =>
    JSON.stringify([
      attempt.completedAt,
      attempt.kind,
      attempt.contentId,
      attempt.revision,
      attempt.mode,
      attempt.itemOutcomes,
    ])
  for (const attempt of attempts) {
    const previous = unique.get(attempt.id)
    if (
      !previous ||
      (previous.source === 'saved' && attempt.source === 'tracked')
    ) {
      unique.set(attempt.id, attempt)
      ambiguous.delete(attempt.id)
    } else if (
      previous.source === attempt.source &&
      signature(previous) !== signature(attempt)
    ) {
      ambiguous.add(attempt.id)
    }
  }
  // Conflicting copies cannot establish new independent misses. Retain one copy
  // as prior exposure rather than selecting whichever copy makes it recent.
  return [...unique.values()].map((attempt) =>
    ambiguous.has(attempt.id)
      ? { ...attempt, mode: 'guided' as const }
      : attempt
  )
}

export function getRemediationRecommendation(
  packId: RemediationPackId,
  attempts: readonly AttemptRecord[],
  now = new Date().toISOString()
) {
  const canonical = canonicalAttempts(attempts)
  if (packId === 'medication-safety')
    return medicationReviewEvidence(canonical, now)
  const through = Date.parse(now)
  if (!Number.isFinite(through)) return null
  const since = through - 30 * 24 * 60 * 60 * 1000
  const pack = getRemediationPack(packId)
  const matching =
    packId === 'renal-metabolic' ? renalItems : cardiorespiratoryItems
  const mapped = canonical.map((attempt) => ({
    ...attempt,
    itemOutcomes: attempt.itemOutcomes
      ?.filter(
        (item) =>
          (attempt.kind === 'practice' && matching.has(item.itemId)) ||
          (attempt.kind === 'evolving-case' &&
            caseFamilies[packId].has(attempt.contentId))
      )
      .map((item) => ({ ...item, topicId: packId, topicTitle: pack.title })),
  }))
  const evidence = learningEvidence(mapped).find(
    (topic) => topic.topicId === packId
  )
  if (!evidence) return null
  // Never delete older exposure before identifying familiar questions. It may
  // establish familiarity, but only a dated independent error in this window
  // can contribute to a new recommendation.
  const recent = learningEvidence(
    mapped.map((attempt) => {
      const completed = attempt.completedAt
        ? Date.parse(attempt.completedAt)
        : NaN
      return completed >= since && completed <= through
        ? attempt
        : { ...attempt, mode: 'guided' as const }
    })
  ).find((topic) => topic.topicId === packId)
  return {
    ...evidence,
    recommendationEligible: recent?.recommendationEligible ?? false,
  }
}

export function applicableReviewPacks(
  collectionId?: string,
  caseId?: string
): RemediationPackId[] {
  if (caseId) {
    const normalized = caseId.startsWith('case-room-')
      ? caseId
      : `case-room-${caseId}`
    return (Object.keys(caseFamilies) as RemediationPackId[]).filter(
      (packId) =>
        caseFamilies[packId].has(caseId) || caseFamilies[packId].has(normalized)
    )
  }
  if (
    [
      'medications-safety',
      'medication-toxicity',
      'reasoning:medication-shift',
    ].includes(collectionId ?? '')
  )
    return ['medication-safety']
  if (
    ['renal-metabolic', 'reasoning:kidney-trend'].includes(collectionId ?? '')
  )
    return ['renal-metabolic']
  if (
    [
      'pulm_template',
      'reasoning:respiratory-change',
      'cardiorespiratory-deterioration',
    ].includes(collectionId ?? '')
  )
    return ['cardiorespiratory-deterioration']
  return []
}
