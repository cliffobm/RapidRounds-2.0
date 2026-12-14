import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import {
  enrollTrustedTester,
  TesterEnrollmentError,
} from './tester-enrollment-server'
import {
  isolatedTesterAuthOrigin,
  testerEnrollmentDurationMs,
} from './tester-enrollment'
import { signTesterInvitation } from './tester-invitations'

const now = Date.parse('2026-12-08T15:00:00.000Z')
const id = '105d93d5-542a-4194-8a22-bc197a87513e'
const user = () => ({
  id,
  email: 'student@example.edu',
  email_confirmed_at: '2026-12-08T14:00:00.000Z',
  is_anonymous: false,
  app_metadata: { role: 'student', provider: 'email', providers: ['email'] },
  user_metadata: {
    role: 'admin',
    rapidrounds_tester: { cohort: 'spring-pilot' },
  },
})
const fetchMock = vi.fn()
let token: string
beforeEach(async () => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
  vi.stubEnv(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'sb_publishable_enrollment_fixture'
  )
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin)
  vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
  vi.stubEnv('RR_TESTER_USER_IDS', 'legacy-a')
  vi.stubEnv(
    'RR_TESTER_INVITE_SECRET',
    'a-private-test-invitation-secret-at-least-32-characters'
  )
  vi.stubEnv(
    'RR_REVIEW_AUTH_ADMIN_KEY',
    'private-test-admin-key-with-at-least-32-characters'
  )
  fetchMock.mockReset()
  token = await signTesterInvitation(
    {
      cohort: 'spring-pilot',
      expires_at: new Date(now + 60_000).toISOString(),
    },
    now
  )
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('atomic trusted enrollment', () => {
  function success(status = 'enrolled', owner = id) {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ owner, status }), { status: 200 })
    )
  }
  it.each([
    { key: 'sb_secret_fixture_with_at_least_32_characters', bearer: false },
    { key: 'eyJhbGciOiJIUzI1NiJ9.fixture_service_role_token', bearer: true },
  ])(
    'uses isolated service RPC headers without exposing credentials: $bearer',
    async ({ key, bearer }) => {
      vi.stubEnv('RR_REVIEW_AUTH_ADMIN_KEY', key)
      success()
      expect(await enrollTrustedTester(user(), token, now)).toEqual({
        status: 'enrolled',
      })
      expect(fetchMock).toHaveBeenCalledOnce()
      const [url, init] = fetchMock.mock.calls[0]!
      expect(url).toBe(
        isolatedTesterAuthOrigin + '/rest/v1/rpc/rr_tester_enroll'
      )
      expect(init).toMatchObject({
        method: 'POST',
        redirect: 'error',
        cache: 'no-store',
      })
      expect(new Headers(init.headers).get('authorization')).toBe(
        bearer ? 'Bearer ' + key : null
      )
      expect(JSON.parse(init.body)).toEqual({
        subject_id: id,
        expected_email: 'student@example.edu',
        invited_cohort: 'spring-pilot',
      })
      expect(init.body).not.toMatch(/role|password|subscription|user_metadata/)
    }
  )
  it('repairs learning membership for an admitted identity without selecting or extending its expiry in the application', async () => {
    success('already-admitted')
    const admitted = {
      ...user(),
      app_metadata: {
        rapidrounds_tester: {
          cohort: 'spring-pilot',
          expires_at: new Date(now + 1000).toISOString(),
        },
      },
    }
    expect(await enrollTrustedTester(admitted, token, now)).toEqual({
      status: 'already-admitted',
    })
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls[0]![1].body).not.toContain('expires_at')
  })
  it('preserves the explicit manual admission path without provisioning writes', async () => {
    vi.stubEnv('RR_TESTER_USER_IDS', id)
    expect(await enrollTrustedTester(user(), token, now)).toEqual({
      status: 'already-admitted',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('rejects invalid identities before the service credential is used', async () => {
    for (const value of [
      null,
      { ...user(), email_confirmed_at: null },
      { ...user(), is_anonymous: true },
      { ...user(), id: '../other' },
    ]) {
      await expect(
        enrollTrustedTester(value, token, now)
      ).rejects.toMatchObject({ status: 401 })
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('rejects malformed, expired and rotated invitations before any write', async () => {
    await expect(
      enrollTrustedTester(user(), token + 'x', now)
    ).rejects.toMatchObject({ status: 403 })
    await expect(
      enrollTrustedTester(user(), token, now + 60_000)
    ).rejects.toMatchObject({ status: 403 })
    vi.stubEnv('RR_TESTER_COHORT', 'rotated')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 403 }
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('fails closed for disabled or wrong-project configuration', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.supabase.co')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 503 }
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('rejects a mismatched RPC owner or unknown result', async () => {
    success('enrolled', 'other-owner')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 503 }
    )
  })
  it('does not expose database or network failure details', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ code: '42501', message: 'private-detail' }),
        { status: 403 }
      )
    )
    const error = await enrollTrustedTester(user(), token, now).catch((e) => e)
    expect(error).toBeInstanceOf(TesterEnrollmentError)
    expect(error.status).toBe(403)
    expect(error.message).not.toContain('private-detail')
    fetchMock.mockRejectedValueOnce(
      new Error('private-test-admin-key upstream')
    )
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 503 }
    )
  })
})
