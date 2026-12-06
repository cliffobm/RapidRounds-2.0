import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { webcrypto } from 'node:crypto'
import { TextEncoder } from 'node:util'
import { buildLegacyChallengeImport } from './challenge-benchmark-legacy'
import { createRoundSession } from './rapid-round-session'
import {
  getCurrentChallengeVersion,
  validateChallengeOperation,
} from './challenge-benchmark-catalog'
import { fixtureId } from './__tests__/challenge-benchmark-fixtures'

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubGlobal('TextEncoder', TextEncoder)
})
afterEach(() => vi.unstubAllGlobals())
function checkpoint() {
  const item = getCurrentChallengeVersion('challenge:breathing-gas-trend')!
  return {
    ...createRoundSession(item.familyId),
    id: fixtureId(21),
    complete: true,
    challengeId: item.itemId,
    challengeFirst: '1',
    challengeSelected: '0',
    challengeChecked: true,
    completedAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
  }
}
describe('conservative deterministic legacy checkpoint import', () => {
  it('preserves only the actual frozen first answer and keeps all unknown chronology explicitly unknown', async () => {
    const old = checkpoint()
    const before = JSON.stringify(old)
    const imported = await buildLegacyChallengeImport(fixtureId(22), old)
    expect(imported!.initialResponse!.selectedOptionId).toBe('1')
    expect(imported!.initialResponse!.clientSubmittedAt).toBeNull()
    expect(imported!.presentation.clientOpenedAt).toBeNull()
    expect(imported!.promptEvent).toBeNull()
    expect(imported!.presentation.historyBoundary).toEqual({
      startedAt: null,
      priorExposure: 'unknown',
    })
    expect(imported!.initialResponse!.rationale).toEqual({
      cues: { status: 'legacy_unknown' },
      explanation: { status: 'legacy_unknown' },
      verification: { status: 'legacy_unknown' },
    })
    expect(imported!.initialResponse!.help).toBe('unknown')
    expect(imported!.initialResponse!.feedbackState).toBe('unknown')
    expect(imported!.initialResponse!.promptSetVersion).toBe(
      'legacy-prompts-unknown'
    )
    expect(JSON.stringify(old)).toBe(before)
    expect(
      validateChallengeOperation({
        id: imported!.presentation.presentationId,
        type: 'presentation',
        dependsOn: [],
        payload: imported!.presentation,
      })
    ).toEqual([])
    expect(
      validateChallengeOperation({
        id: imported!.initialResponse!.responseId,
        type: 'response',
        dependsOn: [imported!.presentation.presentationId],
        payload: imported!.initialResponse,
      })
    ).toEqual([])
  })
  it('imports the same evidence identically twice and from different importing devices without false ordering', async () => {
    const old = checkpoint()
    const one = await buildLegacyChallengeImport(fixtureId(22), old, {
      deviceId: fixtureId(23),
      deviceSequence: 10,
      predecessorEventId: null,
    })
    const two = await buildLegacyChallengeImport(fixtureId(22), old, {
      deviceId: fixtureId(24),
      deviceSequence: 99,
      predecessorEventId: fixtureId(25),
    })
    expect(two).toEqual(one)
    expect(one!.presentation.deviceSequence).toBe(0)
    expect(one!.presentation.predecessorEventId).toBeNull()
    const otherOwner = await buildLegacyChallengeImport(fixtureId(26), old)
    expect(otherOwner!.presentation.presentationId).not.toBe(
      one!.presentation.presentationId
    )
  })
  it('does not promote selected-only or invalid first choices into an initial response', async () => {
    const old = checkpoint()
    const draft = await buildLegacyChallengeImport(fixtureId(22), {
      ...old,
      challengeFirst: null,
    })
    expect(draft!.presentation.itemId).toBe(old.challengeId)
    expect(draft!.initialResponse).toBeNull()
    const invalid = await buildLegacyChallengeImport(fixtureId(22), {
      ...old,
      challengeFirst: 'not-an-option',
    })
    expect(invalid!.initialResponse).toBeNull()
    expect(invalid!.limitations).toContain('invalid_legacy_first_option')
  })
  it('does not fabricate a declined/skipped challenge or resolve unknown historical keys using a current answer', async () => {
    const old = checkpoint()
    expect(
      await buildLegacyChallengeImport(fixtureId(22), {
        ...old,
        challengeId: null,
      })
    ).toBeNull()
    expect(
      await buildLegacyChallengeImport(fixtureId(22), {
        ...old,
        revision: 'unarchived-revision',
      })
    ).toBeNull()
    expect(
      await buildLegacyChallengeImport(fixtureId(22), {
        ...old,
        roundId: 'another-family',
      })
    ).toBeNull()
    expect(
      await buildLegacyChallengeImport(fixtureId(22), {
        ...old,
        complete: false,
      })
    ).toBeNull()
  })
})
