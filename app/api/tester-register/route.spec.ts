import { webcrypto, createHash } from 'node:crypto'
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { NextRequest } from 'next/server'
vi.mock('server-only', () => ({}))
const mock = vi.hoisted(() => ({
  create: vi.fn(),
  signup: vi.fn(),
  rpc: vi.fn(),
  authFetch: vi.fn(),
}))
vi.mock('@/lib/env', () => ({
  SUPABASE_CONFIG: { anonKey: 'sb_publishable_fixture' },
  supabaseFetch: mock.authFetch,
}))
vi.mock('@supabase/ssr', () => ({ createServerClient: mock.create }))
vi.mock('@/lib/tester-enrollment-server', async (original) => ({
  ...(await original<typeof import('@/lib/tester-enrollment-server')>()),
  testerProvisioningRpc: mock.rpc,
}))
import { POST } from './route'
import { isolatedTesterAuthOrigin } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  signTesterInvitation,
} from '@/lib/tester-invitations'
const now = Date.parse('2026-12-14T15:00:00.000Z')
let token: string
beforeEach(async () => {
  vi.resetAllMocks()
  vi.stubGlobal('crypto', webcrypto)
  vi.spyOn(Date, 'now').mockReturnValue(now)
  for (const [key, value] of Object.entries({
    RR_TESTER_ENROLLMENT_ENABLED: 'true',
    NEXT_PUBLIC_SUPABASE_URL: isolatedTesterAuthOrigin,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
    RR_TESTER_COHORT: 'pilot',
    RR_TESTER_INVITE_SECRET:
      'private-test-invitation-secret-at-least-32-characters',
    RR_REVIEW_AUTH_ADMIN_KEY: 'private-test-admin-key-at-least-32-characters',
  }))
    vi.stubEnv(key, value)
  mock.rpc.mockResolvedValue(true)
  mock.create.mockReturnValue({ auth: { signUp: mock.signup } })
  mock.signup.mockResolvedValue({ data: { session: null }, error: null })
  token = await signTesterInvitation(
    { cohort: 'pilot', expires_at: new Date(now + 60_000).toISOString() },
    now
  )
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
const input = () => ({
  email: ' Student@Example.edu ',
  password: 'a-long-student-password',
  name: ' Student ',
  redirectTo: '/practice',
})
function request(
  body: unknown = input(),
  origin = 'https://review.example',
  cookie = token
) {
  return new NextRequest('https://review.example/api/tester-register', {
    method: 'POST',
    headers: {
      origin,
      cookie: invitationCookieName + '=' + cookie,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })
}
describe('invitation-only signup endpoint', () => {
  it('keeps a real SDK PKCE verifier cookie matching the outgoing confirmation challenge', async () => {
    const sdk =
      await vi.importActual<typeof import('@supabase/ssr')>('@supabase/ssr')
    mock.create.mockImplementation(sdk.createServerClient)
    mock.authFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          id: '10000000-0000-4000-8000-000000000007',
          email: 'student@example.edu',
          identities: [],
          app_metadata: { provider: 'email', providers: ['email'] },
          user_metadata: {},
          created_at: new Date(now).toISOString(),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )
    const response = await POST(request())
    expect(response.status).toBe(200)
    const cookie = response.cookies.get(
      'sb-ztjudfbsvwqnmqqgkknn-auth-token-code-verifier'
    )!
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    })
    const verifier = JSON.parse(
      Buffer.from(cookie.value.slice('base64-'.length), 'base64url').toString()
    )
    const [url, init] = mock.authFetch.mock.calls[0]!
    expect(url).toContain(isolatedTesterAuthOrigin + '/auth/v1/signup')
    expect(JSON.parse(init.body)).toMatchObject({
      code_challenge_method: 's256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    })
    expect(
      response.cookies.get('sb-ztjudfbsvwqnmqqgkknn-auth-token')
    ).toBeUndefined()
  })
  it('checks origin and invitation before reading credentials or calling Auth', async () => {
    expect(
      (await POST(request(input(), 'https://elsewhere.example'))).status
    ).toBe(403)
    const invalid = request(input(), 'https://review.example', 'forged'),
      read = vi.spyOn(invalid.body!, 'getReader')
    expect((await POST(invalid)).status).toBe(403)
    expect(read).not.toHaveBeenCalled()
    vi.spyOn(Date, 'now').mockReturnValue(now + 60_000)
    expect((await POST(request())).status).toBe(403)
    expect(mock.rpc).not.toHaveBeenCalled()
    expect(mock.signup).not.toHaveBeenCalled()
  })
  it.each([
    null,
    [],
    {},
    { ...input(), role: 'admin' },
    { ...input(), email: 'bad' },
    { ...input(), password: 'short' },
    { ...input(), name: 'x'.repeat(81) },
    { ...input(), user_metadata: { role: 'reviewer' } },
    { ...input(), password: 'é'.repeat(2100) },
  ])('rejects malformed or unbounded inputs', async (body) => {
    expect((await POST(request(body))).status).toBe(400)
    expect(mock.rpc).not.toHaveBeenCalled()
  })
  it('mints an email-bound hash and forwards only the nonce and identity to Auth', async () => {
    const response = await POST(request())
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'confirmation-required' })
    const signup = mock.signup.mock.calls[0]![0],
      ticket = signup.options.data.rr_signup_ticket
    expect(ticket).toMatch(/^[0-9a-f]{64}$/)
    expect(mock.rpc).toHaveBeenCalledWith('rr_tester_signup_ticket', {
      signup_email: 'student@example.edu',
      invited_cohort: 'pilot',
      ticket_hash: createHash('sha256').update(ticket).digest('hex'),
      ticket_expires_at: new Date(now + 60_000).toISOString(),
    })
    expect(signup.options.data).toEqual({
      display_name: 'Student',
      rr_signup_ticket: ticket,
    })
    expect(JSON.stringify(mock.rpc.mock.calls)).not.toContain(ticket)
    expect(JSON.stringify(mock.rpc.mock.calls)).not.toContain('password')
    expect(mock.create.mock.calls[0]![2].cookies.getAll()).toEqual([])
  })
  it('sets only the PKCE verifier, rejecting unexpected auto-confirm sessions', async () => {
    mock.signup.mockImplementation(async () => {
      mock.create.mock.calls[0]![2].cookies.setAll([
        {
          name: 'sb-ztjudfbsvwqnmqqgkknn-auth-token-code-verifier',
          value: 'verifier',
          options: { httpOnly: true, secure: true, path: '/' },
        },
        {
          name: 'sb-ztjudfbsvwqnmqqgkknn-auth-token',
          value: 'unexpected-session',
          options: {},
        },
      ])
      return { data: { session: null }, error: null }
    })
    const response = await POST(request())
    expect(response.headers.get('set-cookie')).toContain('code-verifier')
    expect(response.headers.get('set-cookie')).not.toContain(
      'unexpected-session'
    )
    mock.signup.mockResolvedValueOnce({
      data: { session: { access_token: 'private' } },
      error: null,
    })
    const rejected = await POST(request())
    expect(rejected.status).toBe(503)
    expect(rejected.headers.get('set-cookie')).toBeNull()
  })
  it('keeps disabled setup and upstream details private', async () => {
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    expect((await POST(request())).status).toBe(503)
    expect(mock.rpc).not.toHaveBeenCalled()
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
    mock.signup.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'unexpected', message: 'private-upstream' },
    })
    const failed = await POST(
      request({ ...input(), redirectTo: 'https://evil.example' })
    )
    expect(failed.status).toBe(503)
    expect(JSON.stringify(await failed.json())).not.toContain(
      'private-upstream'
    )
    expect(mock.signup.mock.calls[0]![0].options.emailRedirectTo).toContain(
      'redirectTo%3D%252Fhome'
    )
  })
})
