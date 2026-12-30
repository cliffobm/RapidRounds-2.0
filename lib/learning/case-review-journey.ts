import type { AttemptRecord } from './attempt-history'
import type { ClinicalCase } from './clinical-case-types'
import {
  clinicalCaseSessionSchema,
  type ClinicalCaseSession,
} from './clinical-case-session'
import type { RemediationPack, RemediationPackId } from './remediation-types'
import type { RemediationSession } from './remediation-pathway'

const reviewCases: Record<RemediationPackId, string> = {
  'medication-safety': 'case-room-medication-shift',
  'renal-metabolic': 'case-room-kidney-trend',
  'cardiorespiratory-deterioration': 'case-room-respiratory-change',
}
// Retain earlier case chronology while including the new independent challenges.
const reviewCaseFamilies: Record<RemediationPackId, ReadonlySet<string>> = {
  'medication-safety': new Set([reviewCases['medication-safety']]),
  'renal-metabolic': new Set([
    reviewCases['renal-metabolic'],
    'case-challenge-kidney-trend',
  ]),
  'cardiorespiratory-deterioration': new Set([
    reviewCases['cardiorespiratory-deterioration'],
    'case-challenge-breathing-change',
  ]),
}

export function reviewCaseHref(packId: RemediationPackId) {
  return `/evolving/${reviewCases[packId]}?afterReview=${packId}`
}

export function caseResultHref(attempt: AttemptRecord) {
  const url = new URL(
    `/evolving/${encodeURIComponent(attempt.contentId)}`,
    'https://rapidrounds.local'
  )
  url.searchParams.set('revision', attempt.revision)
  url.searchParams.set('attempt', attempt.id)
  return `${url.pathname}${url.search}`
}

/** Reconstruct a read-only result only against its original content revision.
 * Never use the current checkpoint or guess a missing variant/response. */
export function caseResultSession(
  story: ClinicalCase,
  attempt: AttemptRecord | undefined
): ClinicalCaseSession | null {
  if (
    !attempt ||
    attempt.kind !== 'evolving-case' ||
    attempt.contentId !== story.id ||
    attempt.revision !== story.revision ||
    !attempt.completedAt ||
    !attempt.responses ||
    (attempt.mode !== 'check' && attempt.mode !== 'guided')
  )
    return null
  const variant = story.variants.find((item) => item.id === attempt.variantId)
  if (!variant || attempt.responses.length !== variant.items.length) return null
  const answers = variant.items.map(
    (item) =>
      attempt.responses!.find((answer) => answer.itemId === item.id)?.selected
  )
  if (answers.some((answer) => !answer)) return null
  const parsed = clinicalCaseSessionSchema(story).safeParse({
    attemptId: attempt.id,
    variantId: variant.id,
    mode: attempt.mode,
    started: true,
    index: variant.items.length - 1,
    answers,
    selected: answers.at(-1),
    complete: true,
    updatedAt: attempt.completedAt,
  })
  return parsed.success ? parsed.data : null
}

export function reviewResponseOutcomes(
  pack: RemediationPack,
  session: RemediationSession
) {
  const recheckIndex = pack.steps.findIndex((step) => step.phase === 'recheck')
  const guided = session.answers.slice(0, recheckIndex)
  const recheck = session.answers[recheckIndex]
  return {
    guidedAnswered: guided.length,
    guidedCorrect: guided.filter(
      (answer, index) => answer.selected === pack.steps[index]!.correct
    ).length,
    guidedTotal: recheckIndex,
    recheck: !recheck
      ? null
      : recheck.selected === pack.steps[recheckIndex]!.correct
        ? ('correct' as const)
        : ('incorrect' as const),
  }
}

/** This is a chronology of retained records, not a causal learning comparison.
 * Related versions can be familiar; their scores never become a new baseline. */
export function reviewCaseRecords(
  packId: RemediationPackId,
  attempts: readonly AttemptRecord[],
  session: RemediationSession | null
) {
  const unique = new Map<string, AttemptRecord>()
  const ambiguous = new Set<string>()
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
      JSON.stringify(previous) !== JSON.stringify(attempt)
    )
      ambiguous.add(attempt.id)
  }
  const related = [...unique.values()]
    .filter(
      (attempt) =>
        !ambiguous.has(attempt.id) &&
        attempt.kind === 'evolving-case' &&
        attempt.source === 'tracked' &&
        !!attempt.completedAt &&
        Number.isFinite(Date.parse(attempt.completedAt)) &&
        reviewCaseFamilies[packId].has(attempt.contentId)
    )
    .sort(
      (a, b) =>
        Date.parse(a.completedAt!) - Date.parse(b.completedAt!) ||
        a.id.localeCompare(b.id)
    )
  const before = session
    ? related.filter(
        (attempt) =>
          Date.parse(attempt.completedAt!) <= Date.parse(session.startedAt)
      )
    : related
  const transferAt = session?.answers[7]?.answeredAt
  const after = transferAt
    ? related.find(
        (attempt) =>
          Date.parse(attempt.completedAt!) > Date.parse(transferAt) &&
          attempt.mode === 'check' &&
          attempt.assisted === 0
      )
    : undefined
  return { before: before.at(-1), after }
}
