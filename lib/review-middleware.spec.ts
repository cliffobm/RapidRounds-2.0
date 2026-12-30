import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { NextRequest } from 'next/server'

const mock = vi.hoisted(() => ({
  configured: true,
  reviewEnabled: false,
  createClient: vi.fn(),
  getUser: vi.fn(),
  fetch: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  abortSignal: vi.fn(),
  maybeSingle: vi.fn(),
}))

vi.mock('@/lib/env', () => ({
  REVIEW_AUTH_ONLY: true,
  get DATABASE_CONFIGURED() {
    return mock.configured
  },
  SUPABASE_CONFIG: {
    url: 'https://review-auth.example',
    anonKey: 'sb_publishable_review_test',
  },
  supabaseFetch: mock.fetch,
}))
vi.mock('@/lib/learning/review-cloud-flags', () => ({
  reviewLearningSyncEnabled: () => mock.reviewEnabled,
}))
vi.mock('@supabase/ssr', () => ({ createServerClient: mock.createClient }))

import { config, middleware } from '../middleware'
import { middlewareSupabaseFetch } from './tester-live-membership'

type CookieWrite = {
  name: string
  value: string
  options: { path: string; sameSite: 'lax'; maxAge: number }
}
let writeCookies: (entries: CookieWrite[]) => void

// NextRequest uses Node's Headers; jsdom supplies a different constructor.
// Keep the server middleware test in one Fetch API realm.
beforeAll(() => {
  vi.stubGlobal(
    'Headers',
    new NextRequest('https://review.example').headers.constructor
  )
})
afterAll(() => vi.unstubAllGlobals())
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

beforeEach(() => {
  vi.clearAllMocks()
  mock.reviewEnabled = false
  mock.configured = true
  const query = {
    select: mock.select,
    eq: mock.eq,
    abortSignal: mock.abortSignal,
    maybeSingle: mock.maybeSingle,
  }
  mock.from.mockReturnValue(query)
  mock.select.mockReturnValue(query)
  mock.eq.mockReturnValue(query)
  mock.abortSignal.mockReturnValue(query)
  mock.maybeSingle.mockResolvedValue({
    data: { user_id: 'tester', expires_at: null },
    error: null,
  })
  mock.createClient.mockImplementation((_url, _key, options) => {
    writeCookies = options.cookies.setAll
    return { auth: { getUser: mock.getUser }, from: mock.from }
  })
  mock.getUser.mockResolvedValue({
    data: { user: { id: 'tester' } },
    error: null,
  })
})

describe('review account session middleware', () => {
  const invitedId = '11111111-1111-4111-8111-111111111111'
  function invited() {
    vi.stubEnv('RR_REQUIRE_TESTER_LOGIN', 'true')
    vi.stubEnv('RR_TESTER_USER_IDS', '')
    vi.stubEnv(
      'NEXT_PUBLIC_SUPABASE_URL',
      'https://ztjudfbsvwqnmqqgkknn.supabase.co'
    )
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
    vi.stubEnv('RR_TESTER_COHORT', 'middleware-review')
    const expires = new Date(Date.now() + 86_400_000).toISOString()
    mock.getUser.mockResolvedValue({
      data: {
        user: {
          id: invitedId,
          email: 'invited@example.test',
          email_confirmed_at: '2026-01-01T00:00:00.000Z',
          is_anonymous: false,
          app_metadata: {
            rapidrounds_tester: {
              cohort: 'middleware-review',
              expires_at: expires,
            },
          },
        },
      },
      error: null,
    })
    mock.maybeSingle.mockResolvedValue({
      data: { user_id: invitedId, expires_at: expires },
      error: null,
    })
  }
  it('checks an invited learner against same-owner live membership using the user client', async () => {
    invited()
    const response = await middleware(
      new NextRequest('https://review.example/evolving/case-room-kidney-trend')
    )
    expect(response.status).toBe(200)
    expect(mock.from).toHaveBeenCalledWith('rr_learning_members')
    expect(mock.select).toHaveBeenCalledWith('user_id,expires_at')
    expect(mock.eq).toHaveBeenCalledWith('user_id', invitedId)
    expect(mock.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal))
    expect(mock.createClient.mock.calls[0]![1]).toBe(
      'sb_publishable_review_test'
    )
  })
  it.each([
    { data: null, error: null },
    { data: { user_id: 'another-owner', expires_at: null }, error: null },
    {
      data: { user_id: invitedId, expires_at: '2020-01-01T00:00:00.000Z' },
      error: null,
    },
    { data: { user_id: invitedId, expires_at: 'not-a-time' }, error: null },
    { data: null, error: { message: 'private database error' } },
  ])(
    'denies a revoked, disabled, wrong-owner or unreadable membership: %o',
    async (membership) => {
      invited()
      mock.maybeSingle.mockResolvedValue(membership)
      const response = await middleware(
        new NextRequest('https://review.example/home')
      )
      expect(
        new URL(response.headers.get('location')!).searchParams.get('status')
      ).toBe('tester-not-invited')
      expect(response.headers.get('cache-control')).toContain('no-store')
    }
  )
  it('fails closed when the live membership service throws or does not respond before its bound', async () => {
    invited()
    mock.maybeSingle.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(
      (
        await middleware(
          new NextRequest('https://review.example/api/learning-progress')
        )
      ).status
    ).toBe(403)
    vi.useFakeTimers()
    mock.maybeSingle.mockImplementationOnce(() => new Promise(() => {}))
    const pending = middleware(
      new NextRequest('https://review.example/api/learning-progress')
    )
    await vi.advanceTimersByTimeAsync(2_500)
    expect((await pending).status).toBe(403)
    expect(mock.abortSignal.mock.calls.at(-1)![0].aborted).toBe(true)
  })
  it('keeps explicit manual testers and disabled enrollment on their existing admission paths', async () => {
    invited()
    vi.stubEnv('RR_TESTER_USER_IDS', ` ${invitedId} `)
    expect(
      (await middleware(new NextRequest('https://review.example/home'))).status
    ).toBe(200)
    expect(mock.from).not.toHaveBeenCalled()
    vi.stubEnv('RR_TESTER_USER_IDS', '')
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    const response = await middleware(
      new NextRequest('https://review.example/home')
    )
    expect(
      new URL(response.headers.get('location')!).searchParams.get('status')
    ).toBe('tester-not-invited')
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('keeps review sync behind its exact release route and tester identity', async () => {
    vi.stubEnv('RR_REQUIRE_TESTER_LOGIN', 'true')
    vi.stubEnv('RR_TESTER_USER_IDS', 'tester')
    const request = () =>
      new NextRequest('https://review.example/api/review-progress')
    expect((await middleware(request())).status).toBe(503)
    mock.reviewEnabled = true
    expect((await middleware(request())).status).toBe(200)
    for (const path of [
      '/api/review-progress/extra',
      '/api/review-progress-export',
      '/api/challenge-benchmark',
    ])
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(503)
    mock.getUser.mockResolvedValue({ data: { user: null }, error: null })
    expect((await middleware(request())).status).toBe(401)
  })

  it('admits only the exact challenge route when both flags and verified tester identity permit it', async () => {
    vi.stubEnv('RR_REQUIRE_TESTER_LOGIN', 'true')
    vi.stubEnv('RR_TESTER_USER_IDS', 'tester')
    const request = () =>
      new NextRequest('https://review.example/api/challenge-benchmark')
    for (const [server, client] of [
      ['', ''],
      ['true', ''],
      ['', 'true'],
    ]) {
      vi.stubEnv('RR_CHALLENGE_BENCHMARK', server)
      vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', client)
      expect((await middleware(request())).status).toBe(503)
    }
    expect(mock.getUser).not.toHaveBeenCalled()
    vi.stubEnv('RR_CHALLENGE_BENCHMARK', 'true')
    vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', 'true')
    for (const user of [null, { id: 'tester', is_anonymous: true }]) {
      mock.getUser.mockResolvedValue({ data: { user }, error: null })
      expect((await middleware(request())).status).toBe(401)
    }
    mock.getUser.mockResolvedValue({
      data: { user: { id: 'uninvited' } },
      error: null,
    })
    expect((await middleware(request())).status).toBe(403)
    mock.getUser.mockResolvedValue({
      data: { user: { id: 'tester' } },
      error: null,
    })
    const allowed = await middleware(request())
    expect(allowed.status).toBe(200)
    expect(allowed.headers.get('cache-control')).toContain('no-store')
    expect(allowed.headers.get('x-robots-tag')).toContain('noindex')
  })
  it('keeps neighboring challenge paths, payment, metrics, and AI endpoints blocked with the feature enabled', async () => {
    vi.stubEnv('RR_REQUIRE_TESTER_LOGIN', 'true')
    vi.stubEnv('RR_TESTER_USER_IDS', 'tester')
    vi.stubEnv('RR_CHALLENGE_BENCHMARK', 'true')
    vi.stubEnv('NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK', 'true')
    for (const path of [
      '/api/challenge-benchmark/extra',
      '/api/challenge-benchmark-export',
      '/api/challenge-benchmark/',
      '/api/create-checkout',
      '/api/webhooks/stripe',
      '/api/metrics/log',
      '/api/access/rationale',
      '/api/ai',
    ])
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(503)
    expect(mock.getUser).not.toHaveBeenCalled()
  })
  it('keeps all three exact tester data endpoints behind verified invitations', async () => {
    vi.stubEnv('RR_REQUIRE_TESTER_LOGIN', 'true')
    vi.stubEnv('RR_TESTER_USER_IDS', 'tester')
    for (const path of [
      '/api/item-feedback',
      '/api/learning-progress',
      '/api/content-review',
    ]) {
      mock.getUser.mockResolvedValue({ data: { user: null }, error: null })
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(401)
      mock.getUser.mockResolvedValue({
        data: { user: { id: 'uninvited' } },
        error: null,
      })
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(403)
      mock.getUser.mockResolvedValue({
        data: { user: { id: 'tester' } },
        error: null,
      })
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(200)
    }
    for (const path of [
      '/api/learning-progress/extra',
      '/api/content-review-export',
      '/api/profile',
      '/api/create-checkout',
    ])
      expect(
        (await middleware(new NextRequest('https://review.example' + path)))
          .status
      ).toBe(503)
  })
  it('covers Account alongside the existing protected routes', () => {
    expect(config.matcher).toContain('/:path*')
  })

  it('accepts the shared publishable key and passes refreshed cookies to the page and browser', async () => {
    const request = new NextRequest('https://review.example/account', {
      headers: { cookie: 'sb-session=expired' },
    })
    mock.getUser.mockImplementation(async () => {
      writeCookies([
        {
          name: 'sb-session',
          value: 'refreshed',
          options: { path: '/', sameSite: 'lax', maxAge: 3600 },
        },
      ])
      return { data: { user: { id: 'tester' } }, error: null }
    })

    const response = await middleware(request)

    expect(mock.createClient).toHaveBeenCalledWith(
      'https://review-auth.example',
      'sb_publishable_review_test',
      expect.objectContaining({ global: { fetch: middlewareSupabaseFetch } })
    )
    expect(mock.getUser).toHaveBeenCalledOnce()
    expect(request.cookies.get('sb-session')?.value).toBe('refreshed')
    expect(response.headers.get('x-middleware-request-cookie')).toContain(
      'sb-session=refreshed'
    )
    expect(response.cookies.get('sb-session')).toMatchObject({
      value: 'refreshed',
      path: '/',
      sameSite: 'lax',
      maxAge: 3600,
    })
    expect(response.headers.get('location')).toBeNull()
  })

  it('preserves cookie clearing when a rejected session redirects to sign in', async () => {
    mock.getUser.mockImplementation(async () => {
      writeCookies([
        {
          name: 'sb-session',
          value: '',
          options: { path: '/', sameSite: 'lax', maxAge: 0 },
        },
      ])
      return { data: { user: null }, error: new Error('rejected session') }
    })

    const response = await middleware(
      new NextRequest('https://review.example/account')
    )
    const destination = new URL(response.headers.get('location')!)
    expect(destination.pathname).toBe('/auth/sign-in')
    expect(destination.searchParams.get('status')).toBe('session-required')
    expect(destination.searchParams.get('redirectTo')).toBe('/account')
    expect(response.cookies.get('sb-session')).toMatchObject({
      value: '',
      path: '/',
      sameSite: 'lax',
      maxAge: 0,
    })
  })

  it('redirects an unconfigured Account without attempting an Auth request', async () => {
    mock.configured = false
    for (const path of ['/account', '/account/details']) {
      const response = await middleware(
        new NextRequest('https://review.example' + path)
      )
      expect(response.headers.get('location')).toBe(
        'https://review.example/auth/sign-in'
      )
    }
    expect(mock.createClient).not.toHaveBeenCalled()
    expect(mock.getUser).not.toHaveBeenCalled()
    expect(
      (await middleware(new NextRequest('https://review.example/profile')))
        .status
    ).toBe(503)
  })

  it('fails closed when the Auth service cannot be reached', async () => {
    mock.getUser.mockRejectedValue(new TypeError('Failed to fetch'))
    const response = await middleware(
      new NextRequest('https://review.example/account')
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'Authentication is unavailable',
    })
    expect(response.headers.get('location')).toBeNull()
  })
})
