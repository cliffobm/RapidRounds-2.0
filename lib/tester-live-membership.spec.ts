import { createServerClient } from '@supabase/ssr'
import { afterEach, describe, expect, it, vi } from 'vitest'

const origin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
const owner = '11111111-1111-4111-8111-111111111111'
const clientKey = 'sb_publishable_membership_fixture_not_a_real_key'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
})
async function configured() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', origin)
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', clientKey)
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
  vi.stubEnv('NEXT_PUBLIC_REVIEW_AUTH_ONLY', 'true')
  vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
  vi.stubEnv('RR_TESTER_COHORT', 'middleware-fixture')
  vi.resetModules()
  return import('./tester-live-membership')
}

describe('middleware live membership request boundary', () => {
  it('performs real SDK identity and same-owner membership requests with the user JWT through the review guard', async () => {
    const user = {
      id: owner,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'member@example.test',
      email_confirmed_at: '2026-01-01T00:00:00.000Z',
      is_anonymous: false,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      identities: [],
      created_at: '2026-01-01T00:00:00.000Z',
    }
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString('base64url')
    const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: owner, role: 'authenticated', aud: 'authenticated', exp: 4102444800 })}.synthetic-signature`
    const session = {
      access_token: token,
      refresh_token: 'synthetic-refresh',
      token_type: 'bearer',
      expires_at: 4102444800,
      expires_in: 3600,
      user,
    }
    const network = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : input.url
        )
        expect(url.origin).toBe(origin)
        const headers = new Headers(init?.headers)
        expect(headers.get('apikey')).toBe(clientKey)
        expect(headers.get('authorization')).toBe(`Bearer ${token}`)
        if (url.pathname === '/auth/v1/user')
          return new Response(JSON.stringify(user), { status: 200 })
        expect(url.pathname).toBe('/rest/v1/rr_learning_members')
        expect(init?.method).toBe('GET')
        expect(init?.redirect).toBe('error')
        expect(url.searchParams.get('select')).toBe('user_id,expires_at')
        expect(url.searchParams.get('user_id')).toBe(`eq.${owner}`)
        return new Response(
          JSON.stringify([
            { user_id: owner, expires_at: '2099-01-01T00:00:00.000Z' },
          ]),
          { status: 200 }
        )
      }
    )
    vi.stubGlobal('fetch', network)
    const { middlewareSupabaseFetch, hasLiveTesterMembership } =
      await configured()
    const client = createServerClient(origin, clientKey, {
      global: { fetch: middlewareSupabaseFetch },
      cookies: {
        getAll: () => [
          {
            name: 'sb-ztjudfbsvwqnmqqgkknn-auth-token',
            value:
              'base64-' +
              Buffer.from(JSON.stringify(session)).toString('base64url'),
          },
        ],
        setAll: () => {},
      },
    })
    const identity = await client.auth.getUser()
    expect(identity.error).toBeNull()
    expect(identity.data.user?.id).toBe(owner)
    expect(await hasLiveTesterMembership(client, owner)).toBe(true)
    expect(network).toHaveBeenCalledTimes(2)
    const { supabaseFetch } = await import('./env')
    await expect(
      supabaseFetch(origin + '/rest/v1/rr_learning_members')
    ).rejects.toThrow('Cloud data requests')
    expect(network).toHaveBeenCalledTimes(2)
  })
  it('blocks other projects, tables, paths and every membership write before network access', async () => {
    const network = vi.fn()
    vi.stubGlobal('fetch', network)
    const { middlewareSupabaseFetch } = await configured()
    for (const url of [
      'https://another-project.supabase.co/rest/v1/rr_learning_members',
      'https://another-project.supabase.co/auth/v1/user',
      origin + '/rest/v1/profiles',
      origin + '/rest/v1/rr_learning_members_extra',
      origin + '/rest/v1/rr_learning_members/',
      origin + '/rest/v1/rpc/rr_tester_enroll',
    ])
      await expect(middlewareSupabaseFetch(url)).rejects.toThrow(
        'Cloud data requests'
      )
    for (const method of ['POST', 'PATCH', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'])
      await expect(
        middlewareSupabaseFetch(origin + '/rest/v1/rr_learning_members', {
          method,
        })
      ).rejects.toThrow('Cloud data requests')
    await expect(
      middlewareSupabaseFetch(
        new Request(origin + '/rest/v1/rr_learning_members', { method: 'POST' })
      )
    ).rejects.toThrow('Cloud data requests')
    expect(network).not.toHaveBeenCalled()
  })
  it('keeps the membership exception disabled with enrollment and outside the pinned project', async () => {
    const network = vi.fn()
    vi.stubGlobal('fetch', network)
    const { middlewareSupabaseFetch } = await configured()
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    await expect(
      middlewareSupabaseFetch(origin + '/rest/v1/rr_learning_members')
    ).rejects.toThrow('Cloud data requests')
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
    vi.stubEnv(
      'NEXT_PUBLIC_SUPABASE_URL',
      'https://another-project.supabase.co'
    )
    await expect(
      middlewareSupabaseFetch(origin + '/rest/v1/rr_learning_members')
    ).rejects.toThrow('Cloud data requests')
    expect(network).not.toHaveBeenCalled()
  })
})
