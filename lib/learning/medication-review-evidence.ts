import type { AttemptRecord } from './attempt-history'
import { learningEvidence } from './learning-evidence'

// Explicit editorial mapping. The focused pack covers opioid/sedative breathing
// harm, not every medication misconception (e.g. insulin or lithium safety).
const opioidItems = new Set([
  'v2-progress-med-gabapentin-opioid-supplemental-oxygen',
  'v2-progress-med-opioid-osa-wake-sleep-response',
  'v2-med-f2',
  'v2-med-c3',
  'v2-med-a1',
  'v2-medtox-opioid-pca-proxy',
  'v2-medtox-opioid-benzodiazepine-exposure',
  'v2-medtox-naloxone-response-endpoint',
])
export function medicationReviewEvidence(
  attempts: readonly AttemptRecord[],
  now = new Date().toISOString()
) {
  const through = Date.parse(now)
  if (!Number.isFinite(through)) return null
  const since = through - 30 * 24 * 60 * 60 * 1000
  // Older records still establish familiarity. They cannot trigger a new review
  // recommendation: only errors within the explicitly named 30-day window do.
  const mapped = attempts.map((attempt) => ({
    ...attempt,
    itemOutcomes: attempt.itemOutcomes
      ?.filter(
        (item) =>
          (attempt.kind === 'practice' && opioidItems.has(item.itemId)) ||
          (attempt.kind === 'evolving-case' &&
            attempt.contentId === 'case-room-medication-shift')
      )
      .map((item) => ({
        ...item,
        topicId: 'opioid-breathing',
        topicTitle: 'Opioid and sedative breathing safety',
      })),
  }))
  const evidence = learningEvidence(mapped).find(
    (topic) => topic.topicId === 'opioid-breathing'
  )
  if (!evidence) return null
  const recentIds = new Set(
    attempts
      .filter(
        (attempt) =>
          attempt.completedAt &&
          Date.parse(attempt.completedAt) >= since &&
          Date.parse(attempt.completedAt) <= through
      )
      .map((attempt) => attempt.id)
  )
  // Preserve old exposure context by marking older work guided for eligibility;
  // learningEvidence still records it as prior exposure for later repeats.
  const recent = learningEvidence(
    mapped.map((attempt) =>
      recentIds.has(attempt.id)
        ? attempt
        : { ...attempt, mode: 'guided' as const }
    )
  ).find((topic) => topic.topicId === 'opioid-breathing')
  return {
    ...evidence,
    recommendationEligible: recent?.recommendationEligible ?? false,
  }
}
