import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import {
  archivedChallengeVersions,
  challengeItemTuple,
} from '@/lib/learning/challenge-benchmark-catalog'
import { encodeChallengeCursor } from '@/lib/learning/challenge-benchmark-server'
const { identity } = vi.hoisted(() => ({ identity: vi.fn() }))
vi.mock('@/lib/feedback/server', () => ({ feedbackIdentity: identity }))
const owner = '10000000-0000-4000-8000-000000000001'
const presentationId = '20000000-0000-4000-8000-000000000001'
const coreSessionId = '30000000-0000-4000-8000-000000000001'
const item = archivedChallengeVersions[0]!
const operation = () => ({
  id: presentationId,
  type: 'presentation',
  dependsOn: [],
  payload: {
    ...challengeItemTuple(item),
    schemaVersion: 1,
    presentationId,
    coreSessionId,
    roundId: item.familyId,
    revision: item.bankVersion,
    variantId: 'v01',
    coreMode: 'guided',
    coreRationaleViewed: null,
    context: 'post_core_debrief',
    selectionSource: 'ordinary_bag',
    slot: 'optional_challenge',
    retestOf: null,
    displayedOptionIds: ['0', '1', '2', '3'],
    deviceId: '40000000-0000-4000-8000-000000000001',
    deviceSequence: 1,
    predecessorEventId: null,
    clientOpenedAt: '2026-12-05T10:00:00Z',
    historyBoundary: { startedAt: null, priorExposure: 'unknown' },
    historyWatermark: null,
    source: 'native_v1',
  },
})
function request(
  body: unknown = { operations: [operation()] },
  overrides: Record<string, string> = {}
) {
  return new NextRequest('https://review.example/api/challenge-benchmark', {
    method: 'POST',
    headers: {
      origin: 'https://review.example',
      'content-type': 'application/json',
      'x-rr-challenge-owner': owner,
      ...overrides,
    },
    body: JSON.stringify(body),
  })
}
function database() {
  const rpc = vi.fn(async () => ({
    data: { status: 'accepted', acknowledgments: [], watermark: '1' },
    error: null,
  }))
  identity.mockResolvedValue({
    client: { rpc },
    user: { id: owner },
    status: 200,
    reviewer: true,
  })
  return rpc
}
beforeEach(() => {
  identity.mockReset()
  vi.stubEnv('RR_CHALLENGE_BENCHMARK', 'true')
  vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', 'true')
})

describe('disabled-by-default owner-scoped challenge API', () => {
  it('does not invoke Auth or the database unless both explicit feature flags are enabled', async () => {
    for (const flag of [
      'RR_CHALLENGE_BENCHMARK',
      'NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK',
    ]) {
      vi.stubEnv(flag, '')
      expect((await POST(request())).status).toBe(404)
      expect(
        (
          await GET(
            new NextRequest('https://review.example/api/challenge-benchmark')
          )
        ).status
      ).toBe(404)
      vi.stubEnv(flag, 'true')
    }
    expect(identity).not.toHaveBeenCalled()
  })
  it('rejects cross-origin requests and complete malformed batches before any writes', async () => {
    const rpc = database()
    expect(
      (await POST(request(undefined, { origin: 'https://other.example' })))
        .status
    ).toBe(403)
    for (const value of [
      { owner, operations: [operation()] },
      { operations: [operation(), { ...operation(), id: coreSessionId }] },
      {
        operations: [
          {
            ...operation(),
            payload: { ...operation().payload, correct: true },
          },
        ],
      },
      {
        operations: [
          {
            ...operation(),
            payload: { ...operation().payload, contentHash: '0'.repeat(64) },
          },
        ],
      },
      { operations: Array.from({ length: 101 }, () => operation()) },
    ])
      expect((await POST(request(value))).status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('bounds UTF-8 request bytes, including untrusted or absent Content-Length', async () => {
    const rpc = database()
    expect(
      (await POST(request({ operations: [], text: '界'.repeat(90000) }))).status
    ).toBe(400)
    expect(
      (await POST(request(undefined, { 'content-length': '999999' }))).status
    ).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('requires the verified identity and rejects an old account outbox after cookie rotation', async () => {
    for (const status of [401, 403, 503]) {
      identity.mockResolvedValue({ client: null, user: null, status })
      expect((await POST(request())).status).toBe(status)
    }
    const rpc = database()
    expect(
      (
        await POST(
          request(undefined, { 'x-rr-challenge-owner': 'another-account' })
        )
      ).status
    ).toBe(403)
    expect(
      (await POST(request(undefined, { 'x-rr-challenge-owner': '' }))).status
    ).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
    const result = await POST(request())
    expect(result.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('rr_challenge_apply_batch', {
      operations: [operation()],
    })
    expect(result.headers.get('cache-control')).toContain('no-store')
  })
  it('only returns a conflict receipt after a distinct successful conflict-audit transaction', async () => {
    const rpc = database()
    rpc
      .mockResolvedValueOnce({
        data: { status: 'conflict', conflictOperationIds: [presentationId] },
        error: null,
      } as any)
      .mockResolvedValueOnce({
        data: {
          status: 'recorded',
          conflicts: [
            {
              operationIds: [presentationId],
              conflictId: coreSessionId,
              canonical: operation(),
            },
          ],
          watermark: '4',
        },
        error: null,
      } as any)
    const result = await POST(request())
    expect(result.status).toBe(409)
    expect(rpc.mock.calls.map((call: any[]) => call[0])).toEqual([
      'rr_challenge_apply_batch',
      'rr_challenge_audit_conflict',
    ])
    expect(await result.json()).not.toHaveProperty('acknowledgments')
    rpc
      .mockResolvedValueOnce({
        data: { status: 'conflict', conflictOperationIds: [presentationId] },
        error: null,
      } as any)
      .mockResolvedValueOnce({ data: null, error: { code: 'failed' } } as any)
    expect((await POST(request())).status).toBe(503)
  })
  it('distinguishes a confirmed never-opened debrief slot from lookup failure and validates owner headers', async () => {
    const rpc = database()
    rpc.mockResolvedValueOnce({
      data: {
        binding: null,
        presentation: null,
        initialResponse: null,
        events: [],
        operations: [],
        watermark: '0',
      },
      error: null,
    } as any)
    const url =
      'https://review.example/api/challenge-benchmark?coreSessionId=' +
      coreSessionId +
      '&slot=optional_challenge'
    const result = await GET(new NextRequest(url))
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({ owner, binding: null })
    expect(rpc).toHaveBeenCalledWith('rr_challenge_read_binding', {
      core_session_id: coreSessionId,
      challenge_slot: 'optional_challenge',
    })
    expect(
      (
        await GET(
          new NextRequest(url, { headers: { 'x-rr-challenge-owner': 'other' } })
        )
      ).status
    ).toBe(403)
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'network' } } as any)
    expect((await GET(new NextRequest(url))).status).toBe(503)
  })
  it('uses bounded keyset pagination and rejects arbitrary owner/faculty scope even for a content reviewer', async () => {
    const rpc = database()
    const cursor = encodeChallengeCursor({
      asOf: '250',
      afterSequence: '100',
      afterId: presentationId,
    })
    rpc.mockResolvedValueOnce({
      data: { rows: [], asOf: '250', next: null, historyComplete: true },
      error: null,
    } as any)
    const result = await GET(
      new NextRequest(
        'https://review.example/api/challenge-benchmark?cursor=' +
          cursor +
          '&limit=200'
      )
    )
    expect(result.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('rr_challenge_read_history', {
      cutoff: '250',
      after_sequence: '100',
      after_id: presentationId,
      page_limit: 200,
    })
    for (const suffix of [
      '?owner=other',
      '?limit=201',
      '?asOf=9999999999999999999',
      '?cursor=bad',
      '?slot=optional_challenge',
      '?limit=1&limit=2',
    ])
      expect(
        (
          await GET(
            new NextRequest(
              'https://review.example/api/challenge-benchmark' + suffix
            )
          )
        ).status
      ).toBe(400)
  })
})
