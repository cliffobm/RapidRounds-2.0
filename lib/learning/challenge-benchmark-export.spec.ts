import { describe, expect, it, vi } from 'vitest'
import {
  challengeAuditCsv,
  fetchChallengeAudit,
  type ChallengeAuditRow,
} from './challenge-benchmark-export'
import {
  fixtureId,
  presentationFixture,
  responseFixture,
} from './__tests__/challenge-benchmark-fixtures'
const owner = fixtureId(800)
const row = (n: number): ChallengeAuditRow => ({
  recordType: 'operation',
  operation: {
    id: fixtureId(n),
    type: 'presentation',
    dependsOn: [],
    payload: presentationFixture({
      presentationId: fixtureId(n),
      coreSessionId: fixtureId(n + 1000),
    }),
  },
  serverSequence: String(n),
  receivedAt: '2026-12-05T12:00:00Z',
  canonicalHash: 'a'.repeat(64),
  choiceScores: [],
})
describe('complete challenge audit export', () => {
  it('fetches every page under a fixed watermark, including conflicts and exact archived definitions', async () => {
    const first = Array.from({ length: 200 }, (_, index) => row(index + 1))
    const conflict: ChallengeAuditRow = {
      recordType: 'conflict',
      conflict: { candidate: row(1).operation, canonical: row(2).operation },
      serverSequence: '201',
      receivedAt: '2026-12-05T12:01:00Z',
      canonicalHash: 'b'.repeat(64),
    }
    const fetcher = vi
      .fn()
      .mockImplementationOnce(async (_url, init) => {
        expect(new Headers(init.headers).get('X-RR-Challenge-Owner')).toBe(
          owner
        )
        return Response.json({
          owner,
          rows: first,
          asOf: '201',
          nextCursor: 'opaque-fixed-watermark-cursor',
        })
      })
      .mockImplementationOnce(async (url) => {
        expect(url).toContain('cursor=opaque-fixed-watermark-cursor')
        return Response.json({
          owner,
          rows: [conflict],
          asOf: '201',
          nextCursor: null,
        })
      })
    const result = await fetchChallengeAudit({
      owner,
      activeOwner: () => owner,
      fetch: fetcher as typeof fetch,
    })
    expect(result.rows).toHaveLength(201)
    expect(result.rows[200]).toEqual(conflict)
    expect(result.items).toHaveLength(1)
    expect(result.historyComplete).toBe(true)
    expect(result.asOf).toBe('201')
  })
  it('rejects partial account history, moving watermarks and repeated cursors rather than calling them complete', async () => {
    for (const second of [
      Response.json({ error: 'offline' }, { status: 503 }),
      Response.json({ owner, rows: [], asOf: '2', nextCursor: null }),
      Response.json({ owner, rows: [], asOf: '1', nextCursor: 'same' }),
    ]) {
      const fetcher = vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({
            owner,
            rows: [row(1)],
            asOf: '1',
            nextCursor: 'same',
          })
        )
        .mockResolvedValueOnce(second)
      await expect(
        fetchChallengeAudit({
          owner,
          activeOwner: () => owner,
          fetch: fetcher as typeof fetch,
        })
      ).rejects.toThrow()
    }
  })
  it('rejects another owner and cancels after an account switch without exposing an export', async () => {
    const other = fixtureId(801)
    await expect(
      fetchChallengeAudit({ owner, activeOwner: () => other, fetch: vi.fn() })
    ).rejects.toThrow('account changed')
    await expect(
      fetchChallengeAudit({
        owner,
        activeOwner: () => owner,
        fetch: vi
          .fn()
          .mockResolvedValue(
            Response.json({
              owner: other,
              rows: [],
              asOf: '0',
              nextCursor: null,
            })
          ),
      })
    ).rejects.toThrow('Complete account history')
    let active = owner
    const fetcher = vi.fn(async () => {
      active = other
      return Response.json({ owner, rows: [], asOf: '0', nextCursor: null })
    })
    await expect(
      fetchChallengeAudit({ owner, activeOwner: () => active, fetch: fetcher })
    ).rejects.toThrow('account changed')
  })
  it('does not substitute a current key for an unavailable historical export tuple', async () => {
    const unknown = row(1)
    if (unknown.operation?.type !== 'presentation') throw Error('fixture')
    unknown.operation.payload.keyVersion = 'missing-key-version'
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        Response.json({ owner, rows: [unknown], asOf: '1', nextCursor: null })
      )
    await expect(
      fetchChallengeAudit({ owner, activeOwner: () => owner, fetch: fetcher })
    ).rejects.toThrow('historical item version')
  })
  it('escapes spreadsheet formula prefixes and quotes while retaining the lossless audit record', () => {
    const response = responseFixture({
      rationale: {
        cues: { status: 'captured', value: '  =HYPERLINK("example")' },
        explanation: { status: 'captured', value: '+1+1' },
        verification: { status: 'captured', value: '@SUM(1)' },
      },
    })
    const auditRow: ChallengeAuditRow = {
      ...row(1),
      operation: {
        id: response.responseId,
        type: 'response',
        dependsOn: [],
        payload: response,
      },
    }
    const csv = challengeAuditCsv([auditRow])
    expect(csv).toContain('"\'  =HYPERLINK(""example"")"')
    expect(csv).toContain('"\'+1+1"')
    expect(csv).toContain('"\'@SUM(1)"')
    expect(csv).toContain('lossless_record_json')
    expect(response.rationale.cues).toEqual({
      status: 'captured',
      value: '  =HYPERLINK("example")',
    })
  })
})
