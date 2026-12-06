import {
  challengeItemTuple,
  getCurrentChallengeVersion,
} from '../challenge-benchmark-catalog'
import type {
  ChallengePresentation,
  InitialChallengeResponse,
  ChallengeEvent,
} from '../challenge-benchmark-model'

export const fixtureId = (n: number) =>
  `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`
export function presentationFixture(
  patch: Partial<ChallengePresentation> = {}
): ChallengePresentation {
  const item = getCurrentChallengeVersion('challenge:breathing-gas-trend')!
  return {
    schemaVersion: 1,
    ...challengeItemTuple(item),
    presentationId: fixtureId(1),
    coreSessionId: fixtureId(2),
    roundId: item.familyId,
    revision: item.bankVersion,
    variantId: 'v01',
    coreMode: 'guided',
    coreRationaleViewed: true,
    context: 'post_core_debrief',
    selectionSource: 'ordinary_bag',
    slot: 'optional_challenge',
    retestOf: null,
    displayedOptionIds: ['3', '1', '0', '2'],
    deviceId: fixtureId(3),
    deviceSequence: 1,
    predecessorEventId: null,
    clientOpenedAt: '2026-12-01T12:00:00.000Z',
    historyBoundary: {
      startedAt: '2026-12-01T00:00:00.000Z',
      priorExposure: 'unknown',
    },
    historyWatermark: '0',
    source: 'native_v1',
    ...patch,
  }
}
export function responseFixture(
  patch: Partial<InitialChallengeResponse> = {}
): InitialChallengeResponse {
  const p = presentationFixture()
  return {
    schemaVersion: 1,
    ...challengeItemTuple(getCurrentChallengeVersion(p.itemId)!),
    responseId: fixtureId(4),
    presentationId: p.presentationId,
    promptSetVersion: 'rr-reasoning-prompts-1',
    selectedOptionId: '1',
    displayedOptionIds: p.displayedOptionIds,
    rationale: {
      cues: {
        status: 'captured',
        value: 'The rate is lower, but the new gas and drowsiness disagree.',
      },
      explanation: { status: 'omitted' },
      verification: { status: 'not_requested' },
    },
    confidence: { status: 'captured', value: 0 },
    priorFamiliarity: 'no',
    help: 'none_reported',
    feedbackState: 'not_available',
    clientSubmittedAt: '2026-12-01T12:02:00.000Z',
    deviceId: p.deviceId,
    deviceSequence: 3,
    predecessorEventId: fixtureId(5),
    source: 'native_v1',
    ...patch,
  }
}
export function eventFixture(
  patch: Partial<ChallengeEvent> = {}
): ChallengeEvent {
  const p = presentationFixture()
  return {
    schemaVersion: 1,
    eventId: fixtureId(5),
    presentationId: p.presentationId,
    offerId: null,
    eventType: 'prompt_available',
    payload: {},
    deviceId: p.deviceId,
    deviceSequence: 2,
    predecessorEventId: null,
    clientOccurredAt: p.clientOpenedAt,
    ...patch,
  }
}
