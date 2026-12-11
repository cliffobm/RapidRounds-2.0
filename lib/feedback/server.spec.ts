import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  configured: true,
  reviewEnabled: false,
  url: 'https://ztjudfbsvwqnmqqgkknn.supabase.co',
  create: vi.fn(),
  getUser: vi.fn(),
  membership: vi.fn(),
  fetch: vi.fn(),
}))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/learning/review-cloud-flags', () => ({reviewLearningSyncEnabled: () => mock.reviewEnabled}))
vi.mock('next/headers', () => ({
  cookies: async () => ({ getAll: () => [], set: vi.fn() }),
}))
vi.mock('@supabase/ssr', () => ({ createServerClient: mock.create }))
vi.mock('@/lib/env', () => ({
  get DATABASE_CONFIGURED() {
    return mock.configured
  },
  SUPABASE_CONFIG: {
    get url() {
      return mock.url
    },
    anonKey: 'sb_publishable_test',
  },
}))
import { feedbackClient, feedbackIdentity } from './server'

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('RR_TESTER_USER_IDS', 'tester-a')
  vi.stubGlobal('fetch', mock.fetch)
  mock.reviewEnabled = false
  mock.configured = true
  mock.url = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
  mock.getUser.mockResolvedValue({
    data: { user: { id: 'tester-a', is_anonymous: false } },
    error: null,
  })
  mock.membership.mockResolvedValue({
    data: { can_review: false },
    error: null,
  })
  mock.create.mockImplementation(() => ({
    auth: { getUser: mock.getUser },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mock.membership }) }),
    }),
  }))
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('feedback identity and isolated service', () => {
  it('adds only the exact learning membership, review read and controlled RPC paths when enabled', async () => {
    await feedbackClient()
    const restrictedFetch = mock.create.mock.calls[0]![2].global.fetch as typeof fetch
    mock.fetch.mockResolvedValue(new Response('{}'))
    const origin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
    const paths = ['/rest/v1/rr_learning_members','/rest/v1/rr_learning_reviews','/rest/v1/rpc/rr_learning_review_apply']
    for (const path of paths) await expect(restrictedFetch(origin + path)).rejects.toThrow('outside')
    mock.reviewEnabled = true
    for (const path of paths) await restrictedFetch(origin + path)
    for (const path of ['/rest/v1/rr_learning_reviews/extra','/rest/v1/rpc/rr_learning_review_apply_extra',
      '/rest/v1/rr_learning_private.review_operations','/rest/v1/rpc/rr_challenge_apply_batch'])
      await expect(restrictedFetch(origin + path)).rejects.toThrow('outside')
    expect(mock.fetch).toHaveBeenCalledTimes(3)
  })

  it('permits only the four exact challenge RPCs when both flags are enabled', async () => {
    await feedbackClient()
    const restrictedFetch = mock.create.mock.calls[0]![2].global
      .fetch as typeof fetch
    mock.fetch.mockResolvedValue(new Response('{}'))
    const origin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
    const paths = [
      'rr_challenge_apply_batch',
      'rr_challenge_audit_conflict',
      'rr_challenge_read_binding',
      'rr_challenge_read_history',
    ]
    for (const [server, client] of [
      ['', ''],
      ['true', ''],
      ['', 'true'],
    ]) {
      vi.stubEnv('RR_CHALLENGE_BENCHMARK', server)
      vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', client)
      for (const path of paths)
        await expect(
          restrictedFetch(origin + '/rest/v1/rpc/' + path)
        ).rejects.toThrow('outside the tester feedback service')
    }
    expect(mock.fetch).not.toHaveBeenCalled()
    vi.stubEnv('RR_CHALLENGE_BENCHMARK', 'true')
    vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', 'true')
    for (const path of paths)
      await restrictedFetch(origin + '/rest/v1/rpc/' + path)
    expect(mock.fetch).toHaveBeenCalledTimes(4)
  })
  it('never broadens the challenge RPC exception to tables, extra paths, arbitrary functions, or another project', async () => {
    vi.stubEnv('RR_CHALLENGE_BENCHMARK', 'true')
    vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', 'true')
    await feedbackClient()
    const restrictedFetch = mock.create.mock.calls[0]![2].global
      .fetch as typeof fetch
    const origin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
    for (const path of [
      '/rest/v1/rr_challenge_operations',
      '/rest/v1/rr_challenge_initial_responses',
      '/rest/v1/rr_challenge_ratings',
      '/rest/v1/rpc/rr_challenge_apply_batch/extra',
      '/rest/v1/rpc/rr_challenge_apply_batch_extra',
      '/rest/v1/rpc/rr_challenge_execute_sql',
      '/rest/v1/rpc/execute_sql',
      '/storage/v1/object',
    ])
      await expect(restrictedFetch(origin + path)).rejects.toThrow(
        'outside the tester feedback service'
      )
    await expect(
      restrictedFetch(
        'https://another-project.supabase.co/rest/v1/rpc/rr_challenge_apply_batch'
      )
    ).rejects.toThrow('outside the tester feedback service')
    expect(mock.fetch).not.toHaveBeenCalled()
  })
  it('fails closed without configuration or for a different Supabase project', async () => {
    mock.configured = false
    expect((await feedbackIdentity()).status).toBe(503)
    mock.configured = true
    mock.url = 'https://another-project.supabase.co'
    expect(await feedbackClient()).toBeNull()
    expect(mock.create).not.toHaveBeenCalled()
  })
  it('requires a verified nonanonymous user and the server invitation list', async () => {
    for (const user of [null, { id: 'tester-a', is_anonymous: true }]) {
      mock.getUser.mockResolvedValue({ data: { user }, error: null })
      expect((await feedbackIdentity()).status).toBe(401)
    }
    mock.getUser.mockResolvedValue({
      data: { user: { id: 'uninvited' } },
      error: null,
    })
    expect((await feedbackIdentity()).status).toBe(403)
    expect(mock.membership).not.toHaveBeenCalled()
  })
  it('gets reviewer authority only from protected membership, ignoring editable metadata', async () => {
    mock.getUser.mockResolvedValue({
      data: {
        user: {
          id: 'tester-a',
          user_metadata: { role: 'admin', can_review: true },
        },
      },
      error: null,
    })
    expect(await feedbackIdentity()).toMatchObject({
      status: 200,
      reviewer: false,
    })
    mock.membership.mockResolvedValue({ data: null, error: null })
    expect((await feedbackIdentity()).status).toBe(403)
    mock.membership.mockResolvedValue({
      data: { can_review: true },
      error: null,
    })
    expect(await feedbackIdentity()).toMatchObject({
      status: 200,
      reviewer: true,
    })
  })
  it('restricts transport to Auth and the exact tester learning and feedback services', async () => {
    await feedbackClient()
    const restrictedFetch = mock.create.mock.calls[0]![2].global
      .fetch as typeof fetch
    mock.fetch.mockResolvedValue(new Response('{}'))
    await restrictedFetch(
      'https://ztjudfbsvwqnmqqgkknn.supabase.co/rest/v1/rr_item_feedback?select=id'
    )
    for (const path of [
      'rr_learning_attempts',
      'rr_learning_records',
      'rr_content_reviews',
      'rpc/rr_learning_summary',
    ])
      await restrictedFetch(
        'https://ztjudfbsvwqnmqqgkknn.supabase.co/rest/v1/' + path
      )
    for (const url of [
      'https://ztjudfbsvwqnmqqgkknn.supabase.co/rest/v1/profiles',
      'https://ztjudfbsvwqnmqqgkknn.supabase.co/storage/v1/object',
      'https://another-project.supabase.co/rest/v1/rr_item_feedback',
      'https://ztjudfbsvwqnmqqgkknn.supabase.co/rest/v1/rr_learning_records_extra',
      'https://ztjudfbsvwqnmqqgkknn.supabase.co/rest/v1/rpc/execute_sql',
    ])
      await expect(restrictedFetch(url)).rejects.toThrow(
        'outside the tester feedback service'
      )
    expect(mock.fetch).toHaveBeenCalledTimes(5)
  })
})
