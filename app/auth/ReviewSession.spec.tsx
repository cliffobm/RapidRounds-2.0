import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
const mock = vi.hoisted(() => ({
  configured: true,
  getUser: vi.fn(),
  exchange: vi.fn(),
  from: vi.fn(),
}))
vi.mock('@/lib/env', () => ({
  get DATABASE_CONFIGURED() {
    return mock.configured
  },
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: mock.getUser, exchangeCodeForSession: mock.exchange },
    from: mock.from,
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error('REDIRECT:' + url)
  },
}))
vi.mock('@/components/auth/ReviewAccount', () => ({
  default: (props: { email: string }) => <p>{props.email}</p>,
}))
import AccountPage from '../account/page'
import { GET } from './callback/route'
beforeEach(() => {
  vi.clearAllMocks()
  mock.configured = true
})
describe('server-verified tester account', () => {
  it('rejects an unauthenticated account request', async () => {
    mock.getUser.mockResolvedValue({ data: { user: null }, error: null })
    await expect(AccountPage()).rejects.toThrow(
      'REDIRECT:/auth/sign-in?status=session-required'
    )
  })
  it('shows only the authenticated user returned by Auth and never reads a profile table', async () => {
    mock.getUser.mockResolvedValue({
      data: { user: { email: 'tester@example.com' } },
      error: null,
    })
    const result = await AccountPage()
    expect(result.props.email).toBe('tester@example.com')
    expect(mock.getUser).toHaveBeenCalledTimes(1)
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('rejects a stale or rejected token even if a user-shaped object is returned', async () => {
    mock.getUser.mockResolvedValue({
      data: { user: { email: 'tester@example.com' } },
      error: new Error('expired'),
    })
    await expect(AccountPage()).rejects.toThrow(
      'REDIRECT:/auth/sign-in?status=session-required'
    )
  })
})
describe('callback does not write learner profiles', () => {
  it('preserves an enrollment return with a sanitized learning destination and no role/profile write', async () => {
    mock.exchange.mockResolvedValue({
      data: { user: { id: 'student' } },
      error: null,
    })
    const target =
      '/tester-enroll?redirectTo=' +
      encodeURIComponent('/practice?collection=renal-metabolic')
    const response = await GET(
      new NextRequest(
        'https://review.example/auth/callback?code=verified&next=' +
          encodeURIComponent(target)
      )
    )
    const destination = new URL(response.headers.get('location')!)
    expect(destination.origin).toBe('https://review.example')
    expect(destination.pathname).toBe('/tester-enroll')
    expect(destination.searchParams.get('redirectTo')).toBe(
      '/practice?collection=renal-metabolic'
    )
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('sends a cancelled student OAuth callback back to registration without exchanging a code', async () => {
    const target =
      '/tester-enroll?redirectTo=' +
      encodeURIComponent('/evolving/case-room-kidney-trend')
    const response = await GET(
      new NextRequest(
        'https://review.example/auth/callback?error=access_denied&next=' +
          encodeURIComponent(target)
      )
    )
    const destination = new URL(response.headers.get('location')!)
    expect(destination.pathname).toBe('/tester-register')
    expect(destination.searchParams.get('status')).toBe('callback-error')
    expect(destination.searchParams.get('redirectTo')).toBe(
      '/evolving/case-room-kidney-trend'
    )
    expect(mock.exchange).not.toHaveBeenCalled()
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('rejects external return paths and nested external enrollment destinations', async () => {
    mock.exchange.mockResolvedValue({
      data: { user: { id: 'student' } },
      error: null,
    })
    for (const target of [
      'https://attacker.example',
      '//attacker.example',
      '/admin',
      '/tester-enroll?redirectTo=https%3A%2F%2Fattacker.example',
    ]) {
      const response = await GET(
        new NextRequest(
          'https://review.example/auth/callback?code=verified&next=' +
            encodeURIComponent(target)
        )
      )
      const destination = new URL(response.headers.get('location')!)
      expect(destination.origin).toBe('https://review.example')
      if (destination.pathname === '/tester-enroll')
        expect(destination.searchParams.get('redirectTo')).toBe('/home')
      else expect(destination.pathname).toBe('/home')
    }
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('exchanges a valid PKCE code, returns to Account and cannot upsert roles/profiles', async () => {
    mock.exchange.mockResolvedValue({
      data: { user: { id: 'tester' } },
      error: null,
    })
    const response = await GET(
      new NextRequest('https://review.example/auth/callback?code=test-code')
    )
    expect(response.headers.get('location')).toBe(
      'https://review.example/account'
    )
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(mock.exchange).toHaveBeenCalledWith('test-code')
    expect(mock.from).not.toHaveBeenCalled()
  })
  it('returns missing, provider-denied and failed callbacks to sign in without pretending success', async () => {
    mock.exchange.mockResolvedValue({
      data: { user: null },
      error: new Error('rejected'),
    })
    for (const query of ['', '?error=access_denied', '?code=invalid']) {
      const response = await GET(
        new NextRequest('https://review.example/auth/callback' + query)
      )
      expect(response.headers.get('location')).toBe(
        'https://review.example/auth/sign-in?status=callback-error'
      )
    }
    expect(mock.from).not.toHaveBeenCalled()
  })
})
