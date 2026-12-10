import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'
import { isolatedTesterAuthOrigin } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  signTesterInvitation,
} from '@/lib/tester-invitations'

const now = Date.parse('2026-12-08T15:00:00.000Z')
const fetchMock = vi.fn()
let token: string
beforeEach(async () => {
  vi.stubGlobal(
    'Headers',
    new NextRequest('https://review.example').headers.constructor
  )
  vi.stubGlobal('crypto', webcrypto)
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(Date, 'now').mockReturnValue(now)
  vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
  vi.stubEnv(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'sb_publishable_enrollment_fixture'
  )
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin)
  vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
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
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
function request(value = token, redirectTo = '/rr') {
  const url = new URL('/tester-invite', 'https://review.example')
  url.searchParams.set('token', value)
  url.searchParams.set('redirectTo', redirectTo)
  return new NextRequest(url)
}

describe('private tester invitation landing', () => {
  it('sets a secure pending cookie and redirects without the bearer token in the destination', async () => {
    const response = await GET(request())
    expect(response.status).toBe(307)
    const destination = new URL(response.headers.get('location')!)
    expect(destination.pathname).toBe('/tester-register')
    expect(destination.searchParams.get('redirectTo')).toBe('/rr')
    expect(destination.search).not.toContain(token)
    const cookie = response.headers.get('set-cookie')!
    expect(cookie).toContain(invitationCookieName + '=')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('SameSite=lax')
    expect(cookie).toContain('Max-Age=60')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('does not create a cookie or contact Auth when disabled or configured for another host', async () => {
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    let response = await GET(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('set-cookie')).toBeNull()
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.supabase.co')
    response = await GET(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('set-cookie')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('rejects expired, malformed and duplicate invitation parameters without writing cookies', async () => {
    const duplicate = request()
    duplicate.nextUrl.searchParams.append('token', token)
    for (const input of [
      request('forged'),
      new NextRequest('https://review.example/tester-invite'),
      duplicate,
    ]) {
      const response = await GET(input)
      expect(response.status).toBe(403)
      expect(response.headers.get('set-cookie')).toBeNull()
    }
    vi.spyOn(Date, 'now').mockReturnValue(now + 60_000)
    const expired = await GET(request())
    expect(expired.status).toBe(403)
    expect(expired.headers.get('set-cookie')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('keeps redirect destinations on the review site', async () => {
    const response = await GET(request(token, 'https://attacker.example'))
    const destination = new URL(response.headers.get('location')!)
    expect(destination.origin).toBe('https://review.example')
    expect(destination.searchParams.get('redirectTo')).toBe('/home')
  })
})
