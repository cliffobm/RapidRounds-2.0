import type { AttemptRecord, ItemOutcome } from './attempt-history'
import { pillars, type PillarId } from './pillars'
import { practiceExposureId } from './practice-exposure'

export function topicForCollection(id: string, title: string) {
  return [
    'medication-safety',
    'medications-safety',
    'medication-toxicity',
    'reasoning:medication-shift',
    'reasoning:lithium-toxicity',
    'reasoning:insulin-safety',
  ].includes(id)
    ? { topicId: 'medication-safety', topicTitle: 'Medication safety' }
    : { topicId: id, topicTitle: title }
}

export type LearningEvidenceStatus =
  | 'insufficient'
  | 'improving'
  | 'maintaining'
  | 'possible-decline'
export type LearningSkillEvidence = {
  skill: PillarId
  title: string
  earned: number
  possible: number
  count: number
  percentage: number | null
}
type EvidenceWindow = {
  count: number
  sessions: number
  earned: number
  possible: number
  percentage: number
  from: string
  through: string
}
export type LearningTopicEvidence = {
  topicId: string
  title: string
  earned: number
  possible: number
  percentage: number | null
  independentCount: number
  familiarCount: number
  guidedCount: number
  sessions: number
  status: LearningEvidenceStatus
  explanation: string
  skills: LearningSkillEvidence[]
  recommendationEligible: boolean
  lastPracticedAt: string | null
  comparison?: {
    context: string
    earlier: EvidenceWindow
    recent: EvidenceWindow
    change: number
  }
}

/** Editorial display rules, not validated thresholds for clinical competence. */
export const learningEvidenceRules = {
  minimumItemsPerWindow: 5,
  minimumSessionsPerWindow: 2,
  changeThresholdPoints: 15,
  recentReviewItems: 12,
} as const

type DatedOutcome = ItemOutcome & {
  attemptId: string
  completedAt: string
  kind: AttemptRecord['kind']
  mode: AttemptRecord['mode']
}

function exposureKey(attempt: AttemptRecord, item: ItemOutcome) {
  // Versions of a case are related teaching experiences. A differently named
  // cue in the same Bloom/NCJMM stage must not become an "unseen" transfer item.
  // Within one attempt both decisions still count: exposure updates afterward.
  if (attempt.kind === 'evolving-case')
    return JSON.stringify([
      attempt.kind,
      attempt.contentId,
      item.bloomLevel ?? item.itemId.replace(/-v\d\d-/g, '-variant-'),
      item.skill,
    ])
  // A revised wording is not proof of an unfamiliar question.
  return JSON.stringify([
    attempt.kind,
    attempt.kind === 'practice' ? practiceExposureId(item.itemId) : item.itemId,
  ])
}

function percentage(earned: number, possible: number) {
  return possible ? Math.round((earned / possible) * 100) : null
}

function windowSummary(items: DatedOutcome[]): EvidenceWindow {
  const earned = items.reduce((sum, item) => sum + item.earned, 0)
  const possible = items.reduce((sum, item) => sum + item.possible, 0)
  return {
    count: items.length,
    sessions: new Set(items.map((item) => item.attemptId)).size,
    earned,
    possible,
    percentage: percentage(earned, possible)!,
    from: items[0]!.completedAt,
    through: items[items.length - 1]!.completedAt,
  }
}

function compareWindows(items: DatedOutcome[]) {
  const groups = new Map<string, DatedOutcome[]>()
  for (const item of items) {
    // Bloom stages do not establish psychometric difficulty. Cases without an
    // explicit reviewed difficulty cannot produce an improving/declining flag.
    if (item.level === 'unclassified' || !item.skill) continue
    const key = JSON.stringify([
      item.kind,
      item.mode,
      item.level,
      item.skill,
      item.revision,
    ])
    const group = groups.get(key) ?? []
    group.push(item)
    groups.set(key, group)
  }
  const candidates: NonNullable<LearningTopicEvidence['comparison']>[] = []
  for (const group of groups.values()) {
    const sessionIds = [...new Set(group.map((item) => item.attemptId))]
    if (sessionIds.length < learningEvidenceRules.minimumSessionsPerWindow * 2)
      continue
    // Split complete sessions, so one session never supplies both windows.
    const earlierIds = new Set(
      sessionIds.slice(0, Math.floor(sessionIds.length / 2))
    )
    const earlierItems = group.filter((item) => earlierIds.has(item.attemptId))
    const recentItems = group.filter((item) => !earlierIds.has(item.attemptId))
    if (
      earlierItems.length < learningEvidenceRules.minimumItemsPerWindow ||
      recentItems.length < learningEvidenceRules.minimumItemsPerWindow
    )
      continue
    const earlier = windowSummary(earlierItems)
    const recent = windowSummary(recentItems)
    const skill = pillars.find((pillar) => pillar.id === group[0]!.skill)!
    candidates.push({
      context: `${group[0]!.level} · ${skill.title} · ${group[0]!.kind === 'practice' ? 'Practice' : 'Case Room'}`,
      earlier,
      recent,
      change: recent.percentage - earlier.percentage,
    })
  }
  // Show the largest sufficiently observed context. The UI names it rather
  // than implying an entire topic has changed uniformly.
  return candidates.sort(
    (a, b) =>
      b.recent.count + b.earlier.count - a.recent.count - a.earlier.count ||
      b.recent.through.localeCompare(a.recent.through) ||
      a.context.localeCompare(b.context)
  )
}

/**
 * Describe retained practice evidence, never clinical competence. "Independent"
 * means an unassisted check, first recorded in the AVAILABLE history. Imported
 * totals without item records cannot reconstruct previous exposure.
 */
export function learningEvidence(
  attempts: readonly AttemptRecord[]
): LearningTopicEvidence[] {
  const unique = new Map<string, AttemptRecord>()
  for (const attempt of attempts) {
    const existing = unique.get(attempt.id)
    if (
      !existing ||
      (existing.source === 'saved' && attempt.source === 'tracked')
    )
      unique.set(attempt.id, attempt)
  }
  const topics = new Map<
    string,
    {
      title: string
      independent: DatedOutcome[]
      familiar: number
      guided: number
      sessions: Set<string>
      lastPracticedAt: string | null
    }
  >()
  const exposed = new Set<string>()
  // Undated item records establish familiarity but cannot establish a trend.
  for (const attempt of unique.values())
    if (attempt.source === 'saved' || !attempt.completedAt)
      for (const item of attempt.itemOutcomes ?? [])
        exposed.add(exposureKey(attempt, item))
  const dated = [...unique.values()]
    .filter(
      (attempt) =>
        attempt.source === 'tracked' &&
        attempt.completedAt !== null &&
        Number.isFinite(Date.parse(attempt.completedAt))
    )
    .sort(
      (a, b) =>
        Date.parse(a.completedAt!) - Date.parse(b.completedAt!) ||
        a.id.localeCompare(b.id)
    )
  const simultaneous = new Map<string, Set<string>>()
  const timedExposureKey = (attempt: AttemptRecord, item: ItemOutcome) =>
    JSON.stringify([
      Date.parse(attempt.completedAt!),
      exposureKey(attempt, item),
    ])
  for (const attempt of dated)
    for (const item of attempt.itemOutcomes ?? []) {
      const key = timedExposureKey(attempt, item)
      const owners = simultaneous.get(key) ?? new Set<string>()
      owners.add(attempt.id)
      simultaneous.set(key, owners)
    }
  for (const attempt of dated) {
    const seenHere = new Set<string>()
    const practiceFamiliesHere = new Set<string>()
    for (const item of attempt.itemOutcomes ?? []) {
      if (seenHere.has(item.itemId)) continue
      seenHere.add(item.itemId)
      const topic = topics.get(item.topicId) ?? {
        title: item.topicTitle,
        independent: [],
        familiar: 0,
        guided: 0,
        sessions: new Set<string>(),
        lastPracticedAt: null,
      }
      topics.set(item.topicId, topic)
      topic.sessions.add(attempt.id)
      topic.lastPracticedAt = attempt.completedAt
      const family = exposureKey(attempt, item)
      const relatedHere =
        attempt.kind === 'practice' && practiceFamiliesHere.has(family)
      if (attempt.kind === 'practice') practiceFamiliesHere.add(family)
      if (item.skipped) continue
      if (attempt.mode !== 'check' || item.assisted) topic.guided += 1
      else if (
        relatedHere ||
        exposed.has(exposureKey(attempt, item)) ||
        // Equal timestamps cannot establish which attempt came first. A UUID
        // tie-breaker must never create independent evidence from that guess.
        simultaneous.get(timedExposureKey(attempt, item))!.size > 1
      )
        topic.familiar += 1
      else
        topic.independent.push({
          ...item,
          attemptId: attempt.id,
          completedAt: attempt.completedAt!,
          kind: attempt.kind,
          mode: attempt.mode,
        })
    }
    for (const item of attempt.itemOutcomes ?? [])
      exposed.add(exposureKey(attempt, item))
  }
  return [...topics]
    .map(([topicId, topic]) => {
      const earned = topic.independent.reduce(
        (sum, item) => sum + item.earned,
        0
      )
      const possible = topic.independent.reduce(
        (sum, item) => sum + item.possible,
        0
      )
      const comparisons = compareWindows(topic.independent)
      const comparison = comparisons[0]
      const conflicting =
        comparisons.some(
          (candidate) =>
            candidate.change >= learningEvidenceRules.changeThresholdPoints
        ) &&
        comparisons.some(
          (candidate) =>
            candidate.change <= -learningEvidenceRules.changeThresholdPoints
        )
      const status: LearningEvidenceStatus =
        !comparison || conflicting
          ? 'insufficient'
          : comparison.change >= learningEvidenceRules.changeThresholdPoints
            ? 'improving'
            : comparison.change <= -learningEvidenceRules.changeThresholdPoints
              ? 'possible-decline'
              : 'maintaining'
      const recent = topic.independent.slice(
        -learningEvidenceRules.recentReviewItems
      )
      const errors = recent.filter((item) => item.earned < item.possible)
      const skills = pillars.flatMap((pillar) => {
        const items = topic.independent.filter(
          (item) => item.skill === pillar.id
        )
        if (!items.length) return []
        const earned = items.reduce((sum, item) => sum + item.earned, 0)
        const possible = items.reduce((sum, item) => sum + item.possible, 0)
        return [
          {
            skill: pillar.id,
            title: pillar.title,
            earned,
            possible,
            count: items.length,
            percentage: percentage(earned, possible),
          },
        ]
      })
      return {
        topicId,
        title: topic.title,
        earned,
        possible,
        percentage: percentage(earned, possible),
        independentCount: topic.independent.length,
        familiarCount: topic.familiar,
        guidedCount: topic.guided,
        sessions: topic.sessions.size,
        status,
        explanation: comparison
          ? `${conflicting ? 'Different recorded contexts point in opposite directions; no single topic trend is assigned. ' : ''}Best-sampled context: ${comparison.context}. Earlier: ${comparison.earlier.percentage}% across ${comparison.earlier.count} decisions; recent: ${comparison.recent.percentage}% across ${comparison.recent.count}. This describes that context, not the entire topic. Different questions can vary in difficulty; this does not establish clinical competence.`
          : 'Not enough comparable independent practice to describe a trend. Repeat questions, guided work and different difficulty levels are kept separate.',
        skills,
        recommendationEligible:
          errors.length >= 2 &&
          new Set(errors.map((item) => item.attemptId)).size >= 2,
        lastPracticedAt: topic.lastPracticedAt,
        ...(comparison ? { comparison } : {}),
      }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
}
