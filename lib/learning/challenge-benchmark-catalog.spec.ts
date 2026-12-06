import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import archive from './challenge-benchmark-archive.2026-12-03.2.json'
import { roundChallenges } from './round-challenges'
import { rapidRoundsV2 } from './rapid-rounds-content.v2'
import {
  archivedChallengeVersions,
  CHALLENGE_SOURCE_COMMIT,
  getArchivedChallenge,
  getCurrentChallengeVersion,
  getRoundChallengeAtRevision,
  validateChallengeOperation,
} from './challenge-benchmark-catalog'
import { canonicalStringify } from './challenge-benchmark-model'
import {
  presentationFixture,
  responseFixture,
} from './__tests__/challenge-benchmark-fixtures'

describe('immutable pinned challenge catalog', () => {
  it('preserves exactly twenty current authored items across ten families, without changing clinical content', () => {
    expect(archive.sourceCommit).toBe(CHALLENGE_SOURCE_COMMIT)
    expect(archivedChallengeVersions).toHaveLength(20)
    expect(
      new Set(archivedChallengeVersions.map((item) => item.familyId)).size
    ).toBe(10)
    expect(archivedChallengeVersions.map((item) => item.content)).toEqual(
      roundChallenges
    )
    for (const item of archivedChallengeVersions) {
      expect(item.lineageId).toBe(item.itemId)
      expect(item.sources).toEqual(
        rapidRoundsV2.find((round) => round.id === item.familyId)!.sources
      )
    }
  })
  it('verifies SHA-256 for every exact archived tuple including source-commit provenance', () => {
    for (const item of archivedChallengeVersions) {
      const { contentHash, ...payload } = item
      const hash = createHash('sha256')
        .update(canonicalStringify(payload))
        .digest('hex')
      expect(contentHash).toBe(hash)
      expect(
        createHash('sha256')
          .update(
            canonicalStringify({ ...payload, sourceCommit: 'another-source' })
          )
          .digest('hex')
      ).not.toBe(contentHash)
    }
    expect(archivedChallengeVersions[0]!.contentHash).toBe(
      '57d015426c55790e094d16ecadf59819ef4bf55028057da7c914fe78f59ee268'
    )
  })
  it('never falls back to a future/current answer key when a historical tuple is unknown', () => {
    const item = archivedChallengeVersions[0]!
    expect(getArchivedChallenge(item)).toBe(item)
    expect(
      getArchivedChallenge({ ...item, keyVersion: 'future-key-2' })
    ).toBeUndefined()
    expect(
      getArchivedChallenge({ ...item, contentVersion: 'future-content' })
    ).toBeUndefined()
    expect(
      getArchivedChallenge({ ...item, bankVersion: 'future-bank' })
    ).toBeUndefined()
    expect(
      getArchivedChallenge({ ...item, contentHash: 'a'.repeat(64) })
    ).toBeUndefined()
    expect(getCurrentChallengeVersion('challenge:unknown')).toBeUndefined()
    expect(
      getRoundChallengeAtRevision(item.itemId, '2099-01-01.1')
    ).toBeUndefined()
  })
  it('keeps archived data frozen while returning independent historical UI copies', () => {
    const item = archivedChallengeVersions[0]!
    expect(Object.isFrozen(item.content.options)).toBe(true)
    expect(() => {
      ;(item.content as { correct: string }).correct = '1'
    }).toThrow()
    const copy = getRoundChallengeAtRevision(item.itemId, item.bankVersion)!
    copy.options.reverse()
    copy.correct = '1'
    expect(item.content.correct).toBe('0')
    expect(item.content.options.map((option) => option.id)).toEqual([
      '0',
      '1',
      '2',
      '3',
    ])
  })
  it('validates identities independently of display order, and rejects content/choice/family tampering', () => {
    const presentation = presentationFixture()
    const response = responseFixture()
    expect(
      validateChallengeOperation({
        id: presentation.presentationId,
        type: 'presentation',
        dependsOn: [],
        payload: presentation,
      })
    ).toEqual([])
    expect(
      validateChallengeOperation({
        id: response.responseId,
        type: 'response',
        dependsOn: [],
        payload: response,
      })
    ).toEqual([])
    for (const patch of [
      { contentHash: 'b'.repeat(64) },
      { roundId: 'another-family' },
      { displayedOptionIds: ['0', '1', '2', 'index-3'] },
      { revision: 'future-bank' },
    ])
      expect(
        validateChallengeOperation({
          id: presentation.presentationId,
          type: 'presentation',
          dependsOn: [],
          payload: { ...presentation, ...patch },
        }).length
      ).toBeGreaterThan(0)
  })
})
