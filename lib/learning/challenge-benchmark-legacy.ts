import { orderRoundOptions } from './rapid-rounds-model'
import type { RapidRoundSession } from './rapid-round-session'
import {
  LEGACY_CHALLENGE_PROMPT_SET_VERSION,
  challengePresentationSchema,
  initialChallengeResponseSchema,
  sha256Canonical,
  type ChallengePresentation,
  type InitialChallengeResponse,
} from './challenge-benchmark-model'
import {
  archivedChallengeVersions,
  challengeItemTuple,
} from './challenge-benchmark-catalog'

export type LegacyImportStamp = {
  deviceId: string
  deviceSequence: number
  predecessorEventId: string | null
}

async function legacyId(
  owner: string,
  session: RapidRoundSession,
  purpose: string
): Promise<string> {
  const hash = await sha256Canonical({
    purpose,
    owner,
    coreSessionId: session.id,
    challengeId: session.challengeId,
    source: 'legacy_checkpoint_import',
  })
  // UUID version 8 denotes an application-defined deterministic SHA-256 ID.
  const chars = hash.slice(0, 32).split('')
  chars[12] = '8'
  chars[16] = ((parseInt(chars[16]!, 16) & 3) | 8).toString(16)
  const text = chars.join('')
  return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`
}

export type LegacyChallengeImport = {
  presentation: ChallengePresentation
  promptEvent: null
  initialResponse: InitialChallengeResponse | null
  limitations: string[]
}

export async function buildLegacyChallengeImport(
  owner: string,
  session: RapidRoundSession,
  // Importer metadata cannot establish the original historical device/order.
  // It is deliberately excluded from deterministic immutable legacy payloads.
  _stamp?: LegacyImportStamp
): Promise<LegacyChallengeImport | null> {
  if (!/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(owner))
    throw new Error('An account UUID is required for legacy import')
  if (!session.complete || session.challengeId === null) return null
  const item = archivedChallengeVersions.find(
    (entry) =>
      entry.itemId === session.challengeId &&
      entry.bankVersion === session.revision &&
      entry.familyId === session.roundId
  )
  if (item === undefined) return null
  const presentationId = await legacyId(owner, session, 'presentation')
  const deviceId = await legacyId(owner, session, 'unknown-historical-device')
  const displayedOptionIds = orderRoundOptions(
    [...item.content.options],
    `${session.id}:${item.itemId}`,
    session.revision
  ).map((option) => option.id)
  const presentation = challengePresentationSchema.parse({
    schemaVersion: 1,
    ...challengeItemTuple(item),
    presentationId,
    coreSessionId: session.id,
    roundId: session.roundId,
    revision: session.revision,
    variantId: session.variantId,
    coreMode: session.mode,
    coreRationaleViewed: null,
    context: 'post_core_debrief',
    selectionSource: 'legacy_import',
    slot: 'optional_challenge',
    retestOf: null,
    displayedOptionIds,
    deviceId,
    deviceSequence: 0,
    predecessorEventId: null,
    clientOpenedAt: null,
    historyBoundary: { startedAt: null, priorExposure: 'unknown' },
    historyWatermark: null,
    source: 'legacy_checkpoint_import',
  })
  const validFirst =
    session.challengeFirst !== null &&
    item.content.options.some((option) => option.id === session.challengeFirst)
  const limitations = [
    'legacy_exposure_and_feedback_chronology_unknown',
    'legacy_challenge_times_unknown',
    'legacy_rationale_confidence_and_help_unknown',
  ]
  if (session.challengeFirst !== null && !validFirst)
    limitations.push('invalid_legacy_first_option')
  const initialResponse = validFirst
    ? initialChallengeResponseSchema.parse({
        schemaVersion: 1,
        ...challengeItemTuple(item),
        responseId: await legacyId(owner, session, 'initial-response'),
        presentationId,
        promptSetVersion: LEGACY_CHALLENGE_PROMPT_SET_VERSION,
        selectedOptionId: session.challengeFirst,
        displayedOptionIds,
        rationale: {
          cues: { status: 'legacy_unknown' },
          explanation: { status: 'legacy_unknown' },
          verification: { status: 'legacy_unknown' },
        },
        confidence: { status: 'legacy_unknown' },
        priorFamiliarity: 'unreported',
        help: 'unknown',
        feedbackState: 'unknown',
        clientSubmittedAt: null,
        deviceId,
        deviceSequence: 0,
        predecessorEventId: null,
        source: 'legacy_checkpoint_import',
      })
    : null
  // A known legacy challenge ID establishes possible historical availability,
  // not a dated native prompt event. Selected-only drafts are never answers.
  return { presentation, promptEvent: null, initialResponse, limitations }
}
