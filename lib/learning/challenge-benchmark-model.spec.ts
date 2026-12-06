import { describe, expect, it, vi, afterEach } from 'vitest'
import { createHash, webcrypto } from 'node:crypto'
import { TextEncoder } from 'node:util'
import {
  canonicalStringify,
  sha256Canonical,
  challengeBatchSchema,
  challengeOperationSchema,
  challengePresentationSchema,
  initialChallengeResponseSchema,
  challengeEventSchema,
  utf8ByteLength,
} from './challenge-benchmark-model'
import {
  presentationFixture,
  responseFixture,
  eventFixture,
  fixtureId,
} from './__tests__/challenge-benchmark-fixtures'

afterEach(() => vi.unstubAllGlobals())
describe('immutable challenge evidence contracts', () => {
  it('never records new standardized reasoning prompts as if they were offered to legacy checkpoints', () => {
    const response = responseFixture()
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        source: 'legacy_checkpoint_import',
        promptSetVersion: 'legacy-prompts-unknown',
      }).success
    ).toBe(true)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        source: 'legacy_checkpoint_import',
      }).success
    ).toBe(false)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        promptSetVersion: 'legacy-prompts-unknown',
      }).success
    ).toBe(false)
  })
  it('keeps omitted reasoning and zero confidence distinct from scored zero or fabricated text', () => {
    const response = initialChallengeResponseSchema.parse(responseFixture())
    expect(response.confidence).toEqual({ status: 'captured', value: 0 })
    expect(response.rationale.explanation).toEqual({ status: 'omitted' })
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        confidence: { status: 'omitted', value: 0 },
      }).success
    ).toBe(false)
  })
  it('does not require a character count to invent reasoning; all fields may be explicitly omitted', () => {
    const response = responseFixture({
      rationale: {
        cues: { status: 'omitted' },
        explanation: { status: 'omitted' },
        verification: { status: 'omitted' },
      },
    })
    expect(initialChallengeResponseSchema.safeParse(response).success).toBe(
      true
    )
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        rationale: {
          ...response.rationale,
          cues: { status: 'captured', value: '  ' },
        },
      }).success
    ).toBe(false)
  })
  it('enforces all field bounds, capture states, confidence steps and stable choices', () => {
    const response = responseFixture()
    for (const confidence of [-10, 5, 101, 80.1])
      expect(
        initialChallengeResponseSchema.safeParse({
          ...response,
          confidence: { status: 'captured', value: confidence },
        }).success
      ).toBe(false)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        confidence: { status: 'captured', value: 100 },
      }).success
    ).toBe(true)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        rationale: {
          ...response.rationale,
          cues: { status: 'captured', value: 'x'.repeat(401) },
        },
      }).success
    ).toBe(false)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        selectedOptionId: 'index-1',
      }).success
    ).toBe(false)
    expect(
      initialChallengeResponseSchema.safeParse({
        ...response,
        displayedOptionIds: ['0', '0', '1', '2'],
      }).success
    ).toBe(false)
  })
  it('rejects client identity, correctness, rating and eligibility authority at every object boundary', () => {
    for (const field of [
      'owner_id',
      'ownerId',
      'correct',
      'correctness',
      'rating',
      'strictFirstEligible',
    ]) {
      expect(
        initialChallengeResponseSchema.safeParse({
          ...responseFixture(),
          [field]: true,
        }).success
      ).toBe(false)
      expect(
        challengePresentationSchema.safeParse({
          ...presentationFixture(),
          [field]: true,
        }).success
      ).toBe(false)
      expect(
        challengeEventSchema.safeParse({
          ...eventFixture(),
          payload: { [field]: true },
        }).success
      ).toBe(false)
    }
  })
  it('separates explicit retests from the immutable original debrief binding', () => {
    const p = presentationFixture({
      selectionSource: 'retest',
      retestOf: fixtureId(6),
      slot: null,
    })
    expect(challengePresentationSchema.safeParse(p).success).toBe(true)
    expect(
      challengePresentationSchema.safeParse({
        ...p,
        slot: 'optional_challenge',
      }).success
    ).toBe(false)
    expect(
      challengePresentationSchema.safeParse({
        ...p,
        retestOf: p.presentationId,
      }).success
    ).toBe(false)
    expect(
      challengePresentationSchema.safeParse({ ...p, retestOf: null }).success
    ).toBe(false)
  })
  it('does not transform declining an offer into exposure or a scored response', () => {
    const decline = eventFixture({
      eventType: 'declined',
      presentationId: null,
      offerId: fixtureId(6),
    })
    expect(challengeEventSchema.safeParse(decline).success).toBe(true)
    expect(
      challengeEventSchema.safeParse({
        ...decline,
        presentationId: fixtureId(1),
      }).success
    ).toBe(false)
    expect(
      challengeEventSchema.safeParse({
        ...eventFixture(),
        presentationId: null,
      }).success
    ).toBe(false)
  })
  it('makes practice responses separate events with bounded payloads', () => {
    const practice = eventFixture({
      eventType: 'practice_response',
      payload: { selectedOptionId: '0' },
    })
    expect(challengeEventSchema.safeParse(practice).success).toBe(true)
    expect(
      challengeEventSchema.safeParse({ ...practice, payload: {} }).success
    ).toBe(false)
    expect(
      challengeEventSchema.safeParse({
        ...practice,
        payload: { selectedOptionId: '0', reflection: 'x'.repeat(1201) },
      }).success
    ).toBe(false)
  })
  it('bounds batches and refuses duplicate/self dependency identities', () => {
    const op = {
      id: fixtureId(1),
      type: 'presentation',
      dependsOn: [],
      payload: presentationFixture(),
    }
    expect(challengeBatchSchema.safeParse({ operations: [op] }).success).toBe(
      true
    )
    expect(challengeBatchSchema.safeParse({ operations: [] }).success).toBe(
      false
    )
    expect(
      challengeBatchSchema.safeParse({ operations: [op, op] }).success
    ).toBe(false)
    expect(
      challengeBatchSchema.safeParse({
        operations: Array.from({ length: 101 }, (_, i) => ({
          ...op,
          id: fixtureId(100 + i),
          payload: presentationFixture({ presentationId: fixtureId(100 + i) }),
        })),
      }).success
    ).toBe(false)
    expect(
      challengeOperationSchema.safeParse({ ...op, dependsOn: [op.id] }).success
    ).toBe(false)
    expect(
      challengeOperationSchema.safeParse({
        ...op,
        dependsOn: [fixtureId(8), fixtureId(8)],
      }).success
    ).toBe(false)
    expect(
      challengeOperationSchema.safeParse({ ...op, id: fixtureId(7) }).success
    ).toBe(false)
  })
  it('measures UTF-8 bytes rather than character count when bounding requests', () => {
    expect(utf8ByteLength('aé🙂')).toBe(Buffer.byteLength('aé🙂'))
    const event = eventFixture({
      eventType: 'reflection',
      payload: { reflection: '🙂'.repeat(300) },
    })
    const operations = Array.from({ length: 100 }, (_, index) => ({
      id: fixtureId(index + 100),
      type: 'event',
      dependsOn: [],
      payload: {
        ...event,
        eventId: fixtureId(index + 100),
        payload: { reflection: '界'.repeat(1200) },
      },
    }))
    expect(challengeOperationSchema.safeParse(operations[0]).success).toBe(true)
    expect(challengeBatchSchema.safeParse({ operations }).success).toBe(false)
  })
})

describe('canonical idempotency hashing', () => {
  it('is independent of key insertion order but preserves option and array order', async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.stubGlobal('TextEncoder', TextEncoder)
    const a = { z: 1, a: { b: ['1', '0'], a: 'é🙂' } }
    const b = { a: { a: 'é🙂', b: ['1', '0'] }, z: 1 }
    expect(canonicalStringify(a)).toBe(canonicalStringify(b))
    expect(await sha256Canonical(a)).toBe(
      createHash('sha256').update(canonicalStringify(b)).digest('hex')
    )
    expect(await sha256Canonical(a)).not.toBe(
      await sha256Canonical({ ...a, a: { ...a.a, b: ['0', '1'] } })
    )
  })
  it('rejects non-JSON data rather than silently erasing conflicting values', () => {
    for (const value of [
      undefined,
      NaN,
      Infinity,
      { omitted: undefined },
      new Date(),
      [undefined],
      new Array(1),
      () => 1,
    ])
      expect(() => canonicalStringify(value)).toThrow()
    const cyclic: Record<string, unknown> = {}
    cyclic.self = cyclic
    expect(() => canonicalStringify(cyclic)).toThrow()
  })
})
