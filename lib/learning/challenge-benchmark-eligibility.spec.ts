import { describe, expect, it } from 'vitest'
import {
  deriveChallengeEligibility,
  challengeExposureLagDays,
  type ChallengeEligibilityInput,
  type ReconciledChallengeExposure,
} from './challenge-benchmark-eligibility'
import {
  presentationFixture,
  responseFixture,
  fixtureId,
} from './__tests__/challenge-benchmark-fixtures'

function inputFixture(): ChallengeEligibilityInput {
  return {
    presentation: presentationFixture(),
    response: responseFixture(),
    asOfServerSequence: '10',
    exposures: [],
    history: {
      startedAt: '2026-12-01T00:00:00.000Z',
      auditedPriorExposure: 'none',
      coverageComplete: true,
      causalOrderReconciled: true,
      pendingSync: false,
    },
    verifiedPreFeedbackSequence: true,
    unresolvedResponseConflict: false,
  }
}
function exposureFixture(
  patch: Partial<ReconciledChallengeExposure> = {}
): ReconciledChallengeExposure {
  return {
    itemId: 'challenge:breathing-gas-trend',
    lineageId: 'challenge:breathing-gas-trend',
    familyId: 'a-change-in-breathing',
    presentationId: fixtureId(10),
    eventId: fixtureId(11),
    relation: 'before',
    occurredAt: '2026-12-01T12:00:00.000Z',
    timeQuality: 'verified',
    ...patch,
  }
}
function reviewed(input: ChallengeEligibilityInput): ChallengeEligibilityInput {
  const p = input.presentation
  return {
    ...input,
    review: {
      itemId: p.itemId,
      contentVersion: p.contentVersion,
      keyVersion: p.keyVersion,
      roundId: p.roundId,
      revision: p.revision,
      variantId: p.variantId,
      atResponse: { context: 'reviewed', itemKey: 'reviewed' },
      current: { context: 'reviewed', itemKey: 'reviewed' },
    },
  }
}
describe('conservative storage-stage exposure classification', () => {
  it('retains pending review and never infers clinical approval or a rationale score from successful capture', () => {
    const result = deriveChallengeEligibility(inputFixture())
    expect(result.clinicalAtResponse).toBe('pending')
    expect(result.clinicalCurrent).toBe('pending')
    expect(result.strictFirstEligible).toBe(false)
    expect(result.rationaleStatus).toBe('unrated')
    expect(result.reasonCodes).toContain(
      'clinical_review_at_response_ineligible'
    )
  })
  it('does not manufacture first-ever exposure from an empty new ledger or a learner no declaration', () => {
    const input = reviewed(inputFixture())
    input.history.auditedPriorExposure = 'unknown'
    const result = deriveChallengeEligibility(input)
    expect(result.exactItemExposure).toBe('unknown')
    expect(result.baselineExposureClass).toBe('reference_unknown')
    expect(result.strictFirstEligible).toBe(false)
  })
  it('needs audited coverage, reconciled provenance and exact review, beyond client declarations', () => {
    const result = deriveChallengeEligibility(reviewed(inputFixture()))
    expect(result.exactItemExposure).toBe('first_recorded')
    expect(result.strictFirstEligible).toBe(true)
    expect(result.baselineExposureClass).toBe('known_first')
    expect(result.reasonCodes).toEqual([])
  })
  it('treats open-without-answer on another patient variant as repeat lineage exposure', () => {
    const input = reviewed(inputFixture())
    input.presentation.variantId = 'v09'
    input.review!.variantId = 'v09'
    input.exposures = [exposureFixture()]
    expect(deriveChallengeEligibility(input)).toMatchObject({
      exactItemExposure: 'repeat',
      strictFirstEligible: false,
      relatedFamilyPreviouslySeen: true,
    })
  })
  it('retains ambiguous independent offline exposures and never elects the first server arrival as earliest exposure', () => {
    const input = reviewed(inputFixture())
    input.exposures = [exposureFixture({ relation: 'concurrent' })]
    expect(deriveChallengeEligibility(input)).toMatchObject({
      exactItemExposure: 'ambiguous',
      chronology: 'ambiguous',
      strictFirstEligible: false,
    })
    input.exposures = [exposureFixture({ relation: 'unknown' })]
    expect(deriveChallengeEligibility(input).exactItemExposure).toBe(
      'ambiguous'
    )
  })
  it('keeps native pending sync, response conflicts, missing familiarity and help out of strict observations', () => {
    const original = reviewed(inputFixture())
    for (const patch of [
      { priorFamiliarity: 'yes' },
      { priorFamiliarity: 'unsure' },
      { priorFamiliarity: 'unreported' },
      { help: 'unknown' },
      { feedbackState: 'unknown' },
    ]) {
      const input = {
        ...original,
        response: { ...original.response!, ...patch },
      } as ChallengeEligibilityInput
      expect(deriveChallengeEligibility(input).strictFirstEligible).toBe(false)
    }
    expect(
      deriveChallengeEligibility({
        ...original,
        history: { ...original.history, pendingSync: true },
      }).chronology
    ).toBe('pending_sync')
    expect(
      deriveChallengeEligibility({
        ...original,
        unresolvedResponseConflict: true,
      }).strictFirstEligible
    ).toBe(false)
    expect(
      deriveChallengeEligibility({
        ...original,
        verifiedPreFeedbackSequence: false,
      }).reasonCodes
    ).toContain('pre_feedback_sequence_unverified')
  })
  it('keeps historical review-at-response pending when unchanged content is approved later, with no inherited variant sign-off', () => {
    const input = reviewed(inputFixture())
    input.review!.atResponse.context = 'pending'
    expect(deriveChallengeEligibility(input)).toMatchObject({
      clinicalAtResponse: 'pending',
      clinicalCurrent: 'reviewed',
      strictFirstEligible: false,
    })
    input.review!.atResponse.context = 'reviewed'
    input.review!.variantId = 'v02'
    expect(deriveChallengeEligibility(input).reasonCodes).toContain(
      'review_scope_mismatch'
    )
    input.review!.variantId = 'v01'
    input.review!.current.itemKey = 'withdrawn'
    expect(deriveChallengeEligibility(input).clinicalCurrent).toBe(
      'needs_changes'
    )
  })
  it('preserves legacy evidence as unknown even with otherwise favorable history/review', () => {
    const input = reviewed(inputFixture())
    input.presentation.source = 'legacy_checkpoint_import'
    input.response!.source = 'legacy_checkpoint_import'
    input.response!.promptSetVersion = 'legacy-prompts-unknown'
    expect(deriveChallengeEligibility(input)).toMatchObject({
      exactItemExposure: 'unknown',
      chronology: 'unknown_legacy',
      strictFirstEligible: false,
      baselineExposureClass: 'reference_unknown',
    })
  })
  it('does not confuse related-family practice with exact-item repeat exposure', () => {
    const input = reviewed(inputFixture())
    input.exposures = [
      exposureFixture({
        itemId: 'challenge:breathing-two-problems',
        lineageId: 'challenge:breathing-two-problems',
      }),
    ]
    expect(deriveChallengeEligibility(input)).toMatchObject({
      exactItemExposure: 'first_recorded',
      relatedFamilyPreviouslySeen: true,
    })
  })
})
describe('known exposure lag', () => {
  it('uses 21 days since prior feedback, then 1 day after historical review, ignoring current presentation events', () => {
    const p = presentationFixture({
      clientOpenedAt: '2026-12-22T12:00:00.000Z',
    })
    const own = exposureFixture({
      presentationId: p.presentationId,
      occurredAt: '2026-12-22T12:02:00.000Z',
    })
    expect(challengeExposureLagDays(p, [exposureFixture(), own], true)).toBe(21)
    expect(
      challengeExposureLagDays(
        p,
        [
          exposureFixture(),
          exposureFixture({
            eventId: fixtureId(12),
            occurredAt: '2026-12-21T12:00:00.000Z',
          }),
          own,
        ],
        true
      )
    ).toBe(1)
  })
  it('returns unknown for unverified client clocks, unknown order, missing history or impossible future timestamps', () => {
    const p = presentationFixture({
      clientOpenedAt: '2026-12-22T12:00:00.000Z',
    })
    expect(challengeExposureLagDays(p, [exposureFixture()], false)).toBeNull()
    expect(challengeExposureLagDays(p, [], true)).toBeNull()
    expect(
      challengeExposureLagDays(
        p,
        [exposureFixture({ relation: 'unknown' })],
        true
      )
    ).toBeNull()
    expect(
      challengeExposureLagDays(
        p,
        [exposureFixture({ timeQuality: 'client_unverified' })],
        true
      )
    ).toBeNull()
    expect(
      challengeExposureLagDays(
        p,
        [exposureFixture({ occurredAt: '2026-12-23T00:00:00.000Z' })],
        true
      )
    ).toBeNull()
  })
})
