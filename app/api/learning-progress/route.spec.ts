import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import {
  createRoundSession,
  submitRoundChoice,
  rapidRoundAttempt,
} from '@/lib/learning/rapid-round-session'
import { rapidRounds } from '@/lib/learning/rapid-rounds'
const { identity } = vi.hoisted(() => ({ identity: vi.fn() }))
vi.mock('@/lib/learning/server', () => ({ learningIdentity: identity }))
const req = (value: unknown = {}, origin = 'https://review.example') =>
  new NextRequest('https://review.example/api/learning-progress', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ expectedOwner: 'owner-a', ...(value as object) }),
  })
function db({
  conflict = false,
  error = false,
}: { conflict?: boolean; error?: boolean } = {}) {
  const queries: any[] = []
  const client = {
    from: vi.fn((table: string) => {
      let operation = 'select'
      const q: any = {
        table,
        select: vi.fn(() => q),
        eq: vi.fn(() => q),
        in: vi.fn(() => q),
        order: vi.fn(() => q),
        range: vi.fn(() => q),
        limit: vi.fn(() => q),
        insert: vi.fn(() => {
          operation = 'insert'
          return q
        }),
        update: vi.fn(() => {
          operation = 'update'
          return q
        }),
        upsert: vi.fn(() => {
          operation = 'upsert'
          return q
        }),
        single: vi.fn(async () => ({
          data: error ? null : { version: 1 },
          error: error
            ? { code: 'failed' }
            : conflict
              ? { code: '23505' }
              : null,
        })),
        maybeSingle: vi.fn(async () => ({
          data:
            operation === 'update'
              ? conflict
                ? null
                : { version: 3 }
              : {
                  storage_key: 'rr.blueprint.rounds.v1',
                  payload: [],
                  version: 4,
                },
          error: error ? { code: 'failed' } : null,
        })),
        then: (resolve: any) =>
          Promise.resolve({
            data:
              table === 'rr_learning_attempts'
                ? []
                : [
                    {
                      storage_key: 'rr.blueprint.rounds.v1',
                      payload: [],
                      version: 2,
                      updated_at: '2026-12-03T00:00:00Z',
                    },
                  ],
            error: error ? {} : null,
          }).then(resolve),
      }
      queries.push(q)
      return q
    }),
    rpc: vi.fn(async () => ({
      data: { attempts: 501, roundIds: ['a-change-in-breathing'] },
      error: null,
    })),
  }
  identity.mockResolvedValue({
    client,
    user: { id: 'owner-a' },
    status: 200,
    reviewer: true,
  })
  return { client, queries }
}
beforeEach(() => identity.mockReset())
describe('private account-owned learning API', () => {
  it('fetches an older completed attempt by an owner-filtered reference without loading unrelated checkpoints', async () => {
    const { queries } = db()
    const id = 'rapid-round:b8c495e6-959a-4cd7-8572-f3952f376a4c'
    const response = await GET(
      new NextRequest(
        'https://review.example/api/learning-progress?attempt=' + id
      )
    )
    expect(response.status).toBe(200)
    expect(queries).toHaveLength(1)
    expect(queries[0].eq).toHaveBeenCalledWith('user_id', 'owner-a')
    expect(queries[0].eq).toHaveBeenCalledWith('id', id)
    expect(queries[0].range).not.toHaveBeenCalled()
  })
  it('rejects a stale account owner before any database mutation', async () => {
    const { client } = db()
    for (const expectedOwner of [undefined, null, 'owner-b']) {
      const result = await POST(req({ expectedOwner, attempts: [], records: [] }))
      expect(result.status).toBe(409)
    }
    expect(client.from).not.toHaveBeenCalled()
  })
  it('echoes the verified owner on acknowledged writes', async () => {
    db()
    expect(await (await POST(req())).json()).toMatchObject({ owner: 'owner-a' })
  })
  it('rejects cross-origin saves before reading identity', async () => {
    expect((await POST(req({}, 'https://other.example'))).status).toBe(403)
    expect(identity).not.toHaveBeenCalled()
  })
  it('requires a verified invited identity for reads and writes', async () => {
    for (const status of [401, 403, 503]) {
      identity.mockResolvedValue({ client: null, user: null, status })
      expect((await GET(req())).status).toBe(status)
      expect((await POST(req())).status).toBe(status)
    }
  })
  it('keeps even reviewer history reads scoped to that account and supports older pages', async () => {
    const { queries } = db()
    const result = await GET(
      new NextRequest('https://review.example/api/learning-progress?page=1')
    )
    expect(result.status).toBe(200)
    expect(queries).toHaveLength(1)
    expect(queries[0].eq).toHaveBeenCalledWith('user_id', 'owner-a')
    expect(queries[0].range).toHaveBeenCalledWith(200, 399)
    expect(await result.json()).toMatchObject({
      owner: 'owner-a',
      summary: { attempts: 501 },
    })
    expect(result.headers.get('cache-control')).toContain('no-store')
  })
  it('sets the attempt owner on the server and uses insert-only duplicate handling', async () => {
    const { queries } = db()
    let session = createRoundSession(rapidRounds[0]!.id, 'independent')
    for (const p of rapidRounds[0]!.steps)
      session = submitRoundChoice({
        ...session,
        selected:
          p.format === 'choice'
            ? [p.correct]
            : p.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`),
      })
    const attempt = rapidRoundAttempt(session)
    expect((await POST(req({ attempts: [attempt] }))).status).toBe(200)
    expect(queries[0].upsert).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          user_id: 'owner-a',
          id: attempt.id,
          payload: attempt,
        }),
      ],
      { onConflict: 'user_id,id', ignoreDuplicates: true }
    )
  })
  it('rejects arbitrary storage keys, forged ownership, and malformed records before writing', async () => {
    const { client } = db()
    for (const body of [
      { user_id: 'other' },
      { records: [{ key: 'sb-auth-token', value: 'secret', version: 0 }] },
      { records: [{ key: 'rr.blueprint.rounds.v1', value: [], version: -1 }] },
    ])
      expect((await POST(req(body))).status).toBe(400)
    expect(client.from).not.toHaveBeenCalled()
  })
  it('uses compare-and-swap and returns the account checkpoint rather than overwriting a stale device', async () => {
    const { queries } = db({ conflict: true })
    const result = await POST(
      req({
        records: [
          { key: 'rr.blueprint.rounds.v1', value: [{ index: 1 }], version: 2 },
        ],
      })
    )
    expect(result.status).toBe(200)
    expect(queries[0].update).toHaveBeenCalledWith({
      payload: [{ index: 1 }],
      version: 3,
    })
    expect(queries[0].eq).toHaveBeenCalledWith('version', 2)
    expect(
      queries.every((q) =>
        q.eq.mock.calls.some(
          (call: any[]) => call[0] === 'user_id' && call[1] === 'owner-a'
        )
      )
    ).toBe(true)
    expect(await result.json()).toMatchObject({
      saved: [],
      conflicts: [{ key: 'rr.blueprint.rounds.v1', version: 4, value: [] }],
    })
  })
  it('does not report a successful account save when the database rejects a checkpoint', async () => {
    db({ error: true })
    expect(
      (
        await POST(
          req({
            records: [{ key: 'rr.blueprint.rounds.v1', value: [], version: 0 }],
          })
        )
      ).status
    ).toBe(503)
  })
})
