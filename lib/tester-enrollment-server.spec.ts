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

function adminResponses() {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(user()), { status: 200 })
  )
  fetchMock.mockImplementationOnce(
    async (_url: string, init: RequestInit) =>
      new Response(
        JSON.stringify({
          ...user(),
          app_metadata: {
            ...user().app_metadata,
            ...JSON.parse(init.body as string).app_metadata,
          },
        }),
        { status: 200 }
      )
  )
}
describe('narrow trusted Auth enrollment', () => {
  it.each([
    {
      kind: 'modern secret',
      key: 'sb_secret_private_fixture_key_with_at_least_32_characters',
      bearer: false,
    },
    {
      kind: 'legacy service-role JWT',
      key: 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.fixture_signature_not_a_real_credential',
      bearer: true,
    },
  ])(
    'uses the correct headers for a $kind credential',
    async ({ key, bearer }) => {
      vi.stubEnv('RR_REVIEW_AUTH_ADMIN_KEY', key)
      adminResponses()
      await expect(enrollTrustedTester(user(), token, now)).resolves.toEqual({
        status: 'enrolled',
      })
      expect(fetchMock).toHaveBeenCalledTimes(2)
      for (const [url, init] of fetchMock.mock.calls) {
        expect(url).toBe(
          `${isolatedTesterAuthOrigin}/auth/v1/admin/users/${id}`
        )
        const headers = new Headers(init.headers)
        expect(headers.get('apikey')).toBe(key)
        expect(headers.get('authorization')).toBe(
          bearer ? `Bearer ${key}` : null
        )
      }
    }
  )
  it('writes only one isolated Auth entitlement, preserving metadata and never writing profiles, roles or database tables', async () => {
    adminResponses()
    await expect(enrollTrustedTester(user(), token, now)).resolves.toEqual({
      status: 'enrolled',
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    for (const [url, init] of fetchMock.mock.calls) {
      expect(url).toBe(`${isolatedTesterAuthOrigin}/auth/v1/admin/users/${id}`)
      expect(init).toMatchObject({ redirect: 'error', cache: 'no-store' })
      expect(new Headers(init.headers).get('apikey')).toBe(
        'private-test-admin-key-with-at-least-32-characters'
      )
      expect(url).not.toMatch(/rest\/v1|profiles|learning|challenge/)
    }
    const body = JSON.parse(fetchMock.mock.calls[1]![1].body)
    expect(Object.keys(body)).toEqual(['app_metadata'])
    expect(body.app_metadata).toEqual({
      rapidrounds_tester: {
        cohort: 'spring-pilot',
        expires_at: new Date(now + testerEnrollmentDurationMs).toISOString(),
      },
    })
    expect(Object.keys(body.app_metadata)).toEqual(['rapidrounds_tester'])
    expect(body.app_metadata).not.toHaveProperty('role')
    expect(body).not.toHaveProperty('user_metadata')
    expect(body.app_metadata.rapidrounds_tester.expires_at).not.toBe(
      new Date(now + 60_000).toISOString()
    )
  })
  it('is idempotent for verified existing admissions without extending their access or calling Admin', async () => {
    const admitted = {
      ...user(),
      app_metadata: {
        rapidrounds_tester: {
          cohort: 'spring-pilot',
          expires_at: new Date(now + 1000).toISOString(),
        },
      },
    }
    await expect(enrollTrustedTester(admitted, token, now)).resolves.toEqual({
      status: 'already-admitted',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('handles a stale caller by honoring current existing admission without rewriting it', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ...user(),
          app_metadata: {
            rapidrounds_tester: {
              cohort: 'spring-pilot',
              expires_at: new Date(now + 1000).toISOString(),
            },
          },
        }),
        { status: 200 }
      )
    )
    await expect(enrollTrustedTester(user(), token, now)).resolves.toEqual({
      status: 'already-admitted',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('rejects unknown or unverified identities before any write', async () => {
    for (const value of [
      null,
      { ...user(), email_confirmed_at: null },
      { ...user(), is_anonymous: true },
      { ...user(), id: '../other-user' },
    ]) {
      await expect(
        enrollTrustedTester(value, token, now)
      ).rejects.toMatchObject({ status: 401 })
      expect(fetchMock).not.toHaveBeenCalled()
    }
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 404 }))
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 401 }
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('rejects malformed, expired and rotated invitations before contacting Admin', async () => {
    await expect(
      enrollTrustedTester(user(), token + 'x', now)
    ).rejects.toMatchObject({ status: 403 })
    await expect(
      enrollTrustedTester(user(), token, now + 60_000)
    ).rejects.toMatchObject({ status: 403 })
    vi.stubEnv('RR_TESTER_COHORT', 'other')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 403 }
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('fails closed for disabled or wrong-host configuration without any network request', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.supabase.co')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 503 }
    )
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin)
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    await expect(enrollTrustedTester(user(), token, now)).rejects.toMatchObject(
      { status: 503 }
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('requires matching authoritative identity and verified email from Admin, not just the caller object', async () => {
    for (const value of [
      { ...user(), id: 'f3f65d5c-d37d-4da1-9bad-7efcad0ca358' },
      { ...user(), email: 'another@example.edu' },
      { ...user(), email_confirmed_at: null },
    ]) {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify(value), { status: 200 })
      )
      await expect(
        enrollTrustedTester(user(), token, now)
      ).rejects.toMatchObject({ status: 401 })
    }
    expect(fetchMock.mock.calls.every((call) => call[1].method === 'GET')).toBe(
      true
    )
  })
  it('does not overwrite malformed existing application metadata', async () => {
    for (const app_metadata of [null, [], 'unexpected']) {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ ...user(), app_metadata }), {
          status: 200,
        })
      )
      await expect(
        enrollTrustedTester(user(), token, now)
      ).rejects.toMatchObject({ status: 503 })
    }
    expect(fetchMock.mock.calls.every((call) => call[1].method === 'GET')).toBe(
      true
    )
  })
  it('does not expose upstream responses or network details in user-facing failures', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error(
        'private-test-admin-key-with-at-least-32-characters upstream-details'
      )
    )
    const error = await enrollTrustedTester(user(), token, now).catch((e) => e)
    expect(error).toBeInstanceOf(TesterEnrollmentError)
    expect(error.status).toBe(503)
    expect(error.message).not.toMatch(/private-test|upstream/)
  })
})
