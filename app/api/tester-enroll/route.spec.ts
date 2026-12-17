import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
vi.mock('server-only', () => ({}))
const mock = vi.hoisted(() => ({
  create: vi.fn(),
  getUser: vi.fn(),
  refresh: vi.fn(),
  enroll: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: mock.create }))
vi.mock('@/lib/tester-enrollment-server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/tester-enrollment-server')>()),
  enrollTrustedTester: mock.enroll,
}))
import { POST } from './route'
import { TesterEnrollmentError } from '@/lib/tester-enrollment-server'
import { isolatedTesterAuthOrigin } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  signTesterInvitation,
} from '@/lib/tester-invitations'

const now = Date.parse('2026-12-08T15:00:00.000Z')
const user = () => ({
  id: '105d93d5-542a-4194-8a22-bc197a87513e',
  email: 'student@example.edu',
  email_confirmed_at: '2026-12-08T14:00:00.000Z',
  is_anonymous: false,
})
let token: string
beforeEach(async () => {
  vi.resetAllMocks()
  vi.stubGlobal(
    'Headers',
    new NextRequest('https://review.example').headers.constructor
  )
  vi.stubGlobal('crypto', webcrypto)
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
  mock.create.mockResolvedValue({
    auth: { getUser: mock.getUser, refreshSession: mock.refresh },
  })
  mock.getUser.mockResolvedValue({ data: { user: user() }, error: null })
  mock.refresh.mockResolvedValue({
    data: { session: { access_token: 'test-session' } },
    error: null,
  })
  mock.enroll.mockResolvedValue({ status: 'enrolled' })
  token = await signTesterInvitation(
    {
      cohort: 'spring-pilot',
      expires_at: new Date(now + 60_000).toISOString(),
    },
    now
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
function request(
  body: unknown = { redirectTo: '/rr' },
  options: {
    origin?: string
    cookie?: string
    fetchSite?: string
    contentType?: string
    omitOwner?: boolean
  } = {}
) {
  const headers: Record<string, string> = {
    origin: options.origin ?? 'https://review.example',
    'content-type': options.contentType ?? 'application/json',
    cookie: `${invitationCookieName}=${options.cookie ?? token}`,
  }
  if (options.fetchSite) headers['sec-fetch-site'] = options.fetchSite
  return new NextRequest('https://review.example/api/tester-enroll', {
    method: 'POST',
    headers,
    body: JSON.stringify(
      !options.omitOwner &&
        body &&
        typeof body === 'object' &&
        !Array.isArray(body)
        ? { expectedOwner: user().id, ...body }
        : body
    ),
  })
}

describe('authenticated invitation enrollment endpoint', () => {
  it('requires an explicit valid owner and rejects a changed account before granting access', async () => {
    expect((await POST(request({}, { omitOwner: true }))).status).toBe(400)
    expect((await POST(request({ expectedOwner: 'invalid' }))).status).toBe(400)
    const response = await POST(
      request({ expectedOwner: '205d93d5-542a-4194-8a22-bc197a87513e' })
    )
    expect(response.status).toBe(403)
    expect(response.headers.get('set-cookie')).toBeNull()
    expect(mock.enroll).not.toHaveBeenCalled()
    expect(mock.refresh).not.toHaveBeenCalled()
  })
  it('requires same-origin requests before reading the identity or making enrollment calls', async () => {
    for (const input of [
      request({}, { origin: 'https://other.example' }),
      request({}, { origin: '' }),
      request({}, { fetchSite: 'cross-site' }),
    ]) {
      expect((await POST(input)).status).toBe(403)
    }
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('fails closed when disabled before any Auth request or cookie write', async () => {
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    const response = await POST(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('set-cookie')).toBeNull()
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('rejects caller-selected users, tokens, passwords and roles or other unknown fields', async () => {
    for (const body of [
      { role: 'reviewer' },
      { userId: 'another' },
      { token: 'forged' },
      { password: 'do-not-send' },
      { redirectTo: null },
      [],
      null,
    ]) {
      expect((await POST(request(body))).status).toBe(400)
    }
    expect(
      (await POST(request({}, { contentType: 'text/plain' }))).status
    ).toBe(400)
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('requires a valid nonexpired pending invitation before any Auth call', async () => {
    expect((await POST(request({}, { cookie: 'forged' }))).status).toBe(403)
    vi.spyOn(Date, 'now').mockReturnValue(now + 60_000)
    expect((await POST(request())).status).toBe(403)
    expect(mock.create).not.toHaveBeenCalled()
  })
  it('rejects an invalid invitation before reading any request body', async () => {
    const input = request({ redirectTo: '/rr' }, { cookie: 'forged' })
    const getReader = vi.spyOn(input.body!, 'getReader')
    expect((await POST(input)).status).toBe(403)
    expect(getReader).not.toHaveBeenCalled()
    expect(input.bodyUsed).toBe(false)
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('cancels a stalled body after the total three-second read deadline', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const cancel = vi.fn()
    const body = new ReadableStream({ cancel })
    const input = new NextRequest('https://review.example/api/tester-enroll', {
      method: 'POST',
      headers: {
        origin: 'https://review.example',
        'content-type': 'application/json',
        cookie: `${invitationCookieName}=${token}`,
      },
      body,
    })
    let signalRead!: () => void
    const started = new Promise<void>((resolve) => {
      signalRead = resolve
    })
    const original = input.body!.getReader.bind(input.body!)
    vi.spyOn(input.body!, 'getReader').mockImplementation(() => {
      signalRead()
      return original()
    })
    const pending = POST(input)
    await started
    await vi.advanceTimersByTimeAsync(2999)
    expect(cancel).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect((await pending).status).toBe(400)
    expect(cancel).toHaveBeenCalledOnce()
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('bounds actual stream bytes, including multibyte text, before any Auth request', async () => {
    const oversize = request({ redirectTo: 'é'.repeat(2100) })
    expect((await POST(oversize)).status).toBe(400)
    const cancel = vi.fn()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(4097))
      },
      cancel,
    })
    const streamed = new NextRequest(
      'https://review.example/api/tester-enroll',
      {
        method: 'POST',
        headers: {
          origin: 'https://review.example',
          'content-type': 'application/json',
          cookie: `${invitationCookieName}=${token}`,
        },
        body,
      }
    )
    expect((await POST(streamed)).status).toBe(400)
    expect(cancel).toHaveBeenCalledOnce()
    expect(mock.create).not.toHaveBeenCalled()
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('requires a server-verified nonanonymous identity and confirmed email', async () => {
    for (const value of [
      null,
      { ...user(), is_anonymous: true },
      { ...user(), email_confirmed_at: null },
    ]) {
      mock.getUser.mockResolvedValueOnce({ data: { user: value }, error: null })
      expect((await POST(request())).status).toBe(401)
    }
    mock.getUser.mockResolvedValueOnce({
      data: { user: user() },
      error: { message: 'expired' },
    })
    expect((await POST(request())).status).toBe(401)
    expect(mock.enroll).not.toHaveBeenCalled()
  })
  it('enrolls only the verified identity, refreshes its session and clears the pending cookie', async () => {
    const response = await POST(
      request({
        redirectTo:
          '/evolving/case-room-neuro-deterioration?revision=2026-12-08.1-bloom',
      })
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      status: 'enrolled',
      owner: user().id,
      redirectTo:
        '/evolving/case-room-neuro-deterioration?revision=2026-12-08.1-bloom',
    })
    expect(mock.enroll).toHaveBeenCalledWith(user(), token, now)
    expect(mock.refresh).toHaveBeenCalledTimes(1)
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0')
    expect(response.headers.get('set-cookie')).toContain('HttpOnly')
    expect(response.headers.get('set-cookie')).toContain('Secure')
  })
  it('refreshes and verifies even idempotent admission and rejects external redirect targets', async () => {
    mock.enroll.mockResolvedValue({ status: 'already-admitted' })
    const response = await POST(
      request({ redirectTo: 'https://attacker.example' })
    )
    expect(await response.json()).toEqual({
      status: 'already-admitted',
      owner: user().id,
      redirectTo: '/home',
    })
    expect(mock.refresh).toHaveBeenCalledOnce()
    expect(mock.getUser).toHaveBeenCalledTimes(2)
  })
  it('does not clear the invitation or return success when the refreshed account changes', async () => {
    mock.getUser
      .mockResolvedValueOnce({ data: { user: user() }, error: null })
      .mockResolvedValueOnce({
        data: {
          user: { ...user(), id: '205d93d5-542a-4194-8a22-bc197a87513e' },
        },
        error: null,
      })
    const response = await POST(request())
    expect(response.status).toBe(503)
    expect((await response.json()).code).toBe('session-refresh-required')
    expect(response.headers.get('set-cookie')).toBeNull()
  })
  it('preserves safe failure statuses without clearing the cookie before a successful retry', async () => {
    mock.enroll.mockRejectedValueOnce(
      new TesterEnrollmentError(
        'Open a valid class invitation link before joining.',
        403
      )
    )
    let response = await POST(request())
    expect(response.status).toBe(403)
    expect(response.headers.get('set-cookie')).toBeNull()
    mock.enroll.mockResolvedValue({ status: 'enrolled' })
    mock.refresh.mockResolvedValueOnce({
      data: { session: null },
      error: { message: 'private upstream detail' },
    })
    response = await POST(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('set-cookie')).toBeNull()
    const recovery = await response.json()
    expect(recovery.code).toBe('session-refresh-required')
    expect(JSON.stringify(recovery)).not.toContain('private upstream')
  })
  it('returns sign-in recovery even when session refresh throws after successful enrollment', async () => {
    mock.refresh.mockRejectedValueOnce(new Error('private network details'))
    const response = await POST(request())
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'Tester access was created. Sign in again to continue.',
      code: 'session-refresh-required',
    })
    expect(mock.enroll).toHaveBeenCalledOnce()
    expect(response.headers.get('set-cookie')).toBeNull()
  })
})
