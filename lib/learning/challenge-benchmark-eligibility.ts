import {
  CHALLENGE_ALGORITHM_VERSION,
  type ChallengePresentation,
  type InitialChallengeResponse,
  type DerivedEligibility,
} from './challenge-benchmark-model'
import {
  getArchivedChallenge,
  validateChallengeOperation,
} from './challenge-benchmark-catalog'

export type ClinicalReviewState =
  | 'reviewed'
  | 'pending'
  | 'needs_changes'
  | 'withdrawn'
  | 'unknown'

// These are reconciled, owner-filtered server facts, never accepted POST fields.
// Client timestamps alone cannot establish causal order or complete coverage.
export type ReconciledChallengeExposure = {
  itemId: string
  lineageId: string
  familyId: string
  presentationId: string
  eventId: string
  relation: 'before' | 'after' | 'concurrent' | 'unknown'
  occurredAt: string | null
  timeQuality: 'verified' | 'client_unverified' | 'unknown'
}

export type ChallengeEligibilityInput = {
  presentation: ChallengePresentation
  response: InitialChallengeResponse | null
  asOfServerSequence: string
  exposures: readonly ReconciledChallengeExposure[]
  history: {
    startedAt: string | null
    auditedPriorExposure: 'none' | 'unknown'
    coverageComplete: boolean
    causalOrderReconciled: boolean
    pendingSync: boolean
  }
  verifiedPreFeedbackSequence: boolean
  unresolvedResponseConflict: boolean
  review?: {
    itemId: string
    contentVersion: string
    keyVersion: string
    roundId: string
    revision: string
    variantId: string
    atResponse: { context: ClinicalReviewState; itemKey: ClinicalReviewState }
    current: { context: ClinicalReviewState; itemKey: ClinicalReviewState }
  }
}

function reviewStatus(
  states: readonly ClinicalReviewState[]
): DerivedEligibility['clinicalCurrent'] {
  if (
    states.some((state) => state === 'needs_changes' || state === 'withdrawn')
  )
    return 'needs_changes'
  if (states.some((state) => state === 'unknown')) return 'unknown'
  if (states.every((state) => state === 'reviewed')) return 'reviewed'
  return 'pending'
}

export function deriveChallengeEligibility(
  input: ChallengeEligibilityInput
): DerivedEligibility {
  const { presentation, response, history } = input
  const item = getArchivedChallenge(presentation)
  const reasons: string[] = []
  const native =
    presentation.source === 'native_v1' &&
    (response === null || response.source === 'native_v1')
  const otherExposures = input.exposures.filter(
    (event) => event.presentationId !== presentation.presentationId
  )
  const exact = otherExposures.filter(
    (event) => event.lineageId === (item?.lineageId ?? presentation.itemId)
  )
  const prior = exact.filter((event) => event.relation === 'before')
  const uncertain = exact.some(
    (event) => event.relation === 'concurrent' || event.relation === 'unknown'
  )
  const credibleCoverage =
    history.startedAt !== null &&
    history.auditedPriorExposure === 'none' &&
    history.coverageComplete &&
    history.causalOrderReconciled &&
    !history.pendingSync

  let exactItemExposure: DerivedEligibility['exactItemExposure']
  if (input.unresolvedResponseConflict || uncertain)
    exactItemExposure = 'ambiguous'
  else if (prior.length > 0) exactItemExposure = 'repeat'
  else if (native && credibleCoverage) exactItemExposure = 'first_recorded'
  else exactItemExposure = 'unknown'

  if (!item) reasons.push('unknown_archived_tuple')
  if (response === null) reasons.push('no_initial_response')
  else {
    if (
      validateChallengeOperation({
        id: response.responseId,
        type: 'response',
        dependsOn: [],
        payload: response,
      }).length > 0
    )
      reasons.push('invalid_initial_response')
    if (
      response.itemId !== presentation.itemId ||
      response.contentVersion !== presentation.contentVersion ||
      response.keyVersion !== presentation.keyVersion ||
      response.contentHash !== presentation.contentHash ||
      response.bankVersion !== presentation.bankVersion ||
      response.presentationId !== presentation.presentationId ||
      response.displayedOptionIds.join('\u0000') !==
        presentation.displayedOptionIds.join('\u0000')
    )
      reasons.push('response_presentation_mismatch')
    if (response.priorFamiliarity !== 'no')
      reasons.push(`prior_familiarity_${response.priorFamiliarity}`)
    if (response.help !== 'none_reported') reasons.push('help_not_strict')
    if (response.feedbackState !== 'not_available')
      reasons.push('feedback_not_verified_unavailable')
  }
  if (!native) reasons.push('legacy_or_unknown_provenance')
  if (!credibleCoverage) reasons.push('history_coverage_incomplete')
  if (!history.causalOrderReconciled || uncertain)
    reasons.push('causal_order_unresolved')
  if (history.pendingSync) reasons.push('pending_sync')
  if (input.unresolvedResponseConflict) reasons.push('response_conflict')
  if (!input.verifiedPreFeedbackSequence)
    reasons.push('pre_feedback_sequence_unverified')
  if (exactItemExposure === 'repeat') reasons.push('prior_item_exposure')
  if (exactItemExposure === 'ambiguous') reasons.push('ambiguous_item_exposure')

  const review = input.review
  const exactReview =
    review !== undefined &&
    review.itemId === presentation.itemId &&
    review.contentVersion === presentation.contentVersion &&
    review.keyVersion === presentation.keyVersion &&
    review.roundId === presentation.roundId &&
    review.revision === presentation.revision &&
    review.variantId === presentation.variantId
  // The pinned archive is pending named review. No known item or successful
  // storage/test result inherits an approval, including between patient variants.
  const clinicalAtResponse = exactReview
    ? reviewStatus([review.atResponse.context, review.atResponse.itemKey])
    : 'pending'
  const clinicalCurrent = exactReview
    ? reviewStatus([review.current.context, review.current.itemKey])
    : 'pending'
  if (review !== undefined && !exactReview)
    reasons.push('review_scope_mismatch')
  if (clinicalAtResponse !== 'reviewed')
    reasons.push('clinical_review_at_response_ineligible')
  if (clinicalCurrent !== 'reviewed')
    reasons.push('clinical_review_current_ineligible')

  const chronology: DerivedEligibility['chronology'] =
    presentation.source === 'legacy_checkpoint_import'
      ? 'unknown_legacy'
      : history.pendingSync
        ? 'pending_sync'
        : uncertain ||
            input.unresolvedResponseConflict ||
            !history.causalOrderReconciled
          ? 'ambiguous'
          : 'reconciled'
  const familyExposures = otherExposures.filter(
    (event) => event.familyId === presentation.roundId
  )
  const relatedFamilyPreviouslySeen = familyExposures.some(
    (event) => event.relation === 'before'
  )
    ? true
    : familyExposures.some(
          (event) =>
            event.relation === 'concurrent' || event.relation === 'unknown'
        ) || !credibleCoverage
      ? null
      : false

  return {
    algorithmVersion: CHALLENGE_ALGORITHM_VERSION,
    asOfServerSequence: input.asOfServerSequence,
    exactItemExposure,
    relatedFamilyPreviouslySeen,
    chronology,
    clinicalAtResponse,
    clinicalCurrent,
    rationaleStatus: 'unrated',
    strictFirstEligible:
      exactItemExposure === 'first_recorded' && reasons.length === 0,
    baselineExposureClass:
      native && credibleCoverage ? 'known_first' : 'reference_unknown',
    reasonCodes: [...new Set(reasons)],
  }
}

// A lag is descriptive only, and only when ordering and the relevant timestamps
// are verified. The current presentation's own resume/feedback never resets it.
export function challengeExposureLagDays(
  presentation: ChallengePresentation,
  exposures: readonly ReconciledChallengeExposure[],
  currentPromptTimeVerified: boolean
): number | null {
  if (!currentPromptTimeVerified || presentation.clientOpenedAt === null)
    return null
  const candidates = exposures.filter(
    (event) =>
      event.lineageId === presentation.itemId &&
      event.presentationId !== presentation.presentationId &&
      event.relation !== 'after'
  )
  if (
    candidates.length === 0 ||
    candidates.some(
      (event) =>
        event.relation !== 'before' ||
        event.timeQuality !== 'verified' ||
        event.occurredAt === null
    )
  )
    return null
  const current = Date.parse(presentation.clientOpenedAt)
  const latest = Math.max(
    ...candidates.map((event) => Date.parse(event.occurredAt!))
  )
  return Number.isFinite(current) &&
    Number.isFinite(latest) &&
    latest <= current
    ? (current - latest) / 86_400_000
    : null
}
