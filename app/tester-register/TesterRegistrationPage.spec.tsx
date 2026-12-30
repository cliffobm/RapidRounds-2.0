import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Page, { dynamic, metadata } from './page'

const gate = vi.hoisted(() => ({
  ready: vi.fn(),
  cookies: vi.fn(),
  get: vi.fn(),
  verify: vi.fn(),
}))
vi.mock('next/headers', () => ({ cookies: gate.cookies }))
vi.mock('@/lib/tester-enrollment', () => ({ enrollmentReady: gate.ready }))
vi.mock('@/lib/tester-invitations', () => ({
  invitationCookieName: 'rr_tester_invitation',
  verifyTesterInvitation: gate.verify,
}))
vi.mock('@/lib/supabase-client', () => ({
  supabaseClient: {
    auth: {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
  },
}))
afterEach(() => vi.unstubAllEnvs())
beforeEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
  gate.ready.mockReturnValue(true)
  gate.cookies.mockResolvedValue({ get: gate.get })
  gate.get.mockReturnValue({ value: 'private-invitation-token' })
  gate.verify.mockResolvedValue({
    v: 1,
    cohort: 'student-pilot',
    issued_at: '2026-12-08T00:00:00.000Z',
    expires_at: '2026-12-15T00:00:00.000Z',
  })
})
describe('server-gated tester registration page', () => {
  it('remains closed by default and does not read invitation cookies when enrollment is disabled', async () => {
    gate.ready.mockReturnValue(false)
    render(await Page({ searchParams: Promise.resolve({}) }))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Registration is not open yet.'
    )
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
    expect(gate.cookies).not.toHaveBeenCalled()
    expect(gate.verify).not.toHaveBeenCalled()
  })
  it('does not expose a form for an expired or invalid server-verified invitation', async () => {
    gate.verify.mockResolvedValue(null)
    vi.stubEnv('RR_TESTER_GOOGLE_ENABLED', 'true')
    render(await Page({ searchParams: Promise.resolve({}) }))
    expect(gate.get).toHaveBeenCalledWith('rr_tester_invitation')
    expect(gate.verify).toHaveBeenCalledWith('private-invitation-token')
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
  })
  it('renders an invited tester form without exposing the invitation value and keeps new Google accounts disabled', async () => {
    vi.stubEnv('RR_TESTER_GOOGLE_ENABLED', 'true')
    const view = render(
      await Page({
        searchParams: Promise.resolve({ status: 'callback-error' }),
      })
    )
    expect(screen.getByLabelText('Email')).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sign-in did not finish'
    )
    expect(view.container).not.toHaveTextContent('private-invitation-token')
  })
  it('supports the existing-account view and prevents static/indexed invitation pages', async () => {
    render(await Page({ searchParams: Promise.resolve({ mode: 'signin' }) }))
    expect(
      screen.getByRole('button', { name: 'Sign in and continue' })
    ).toBeEnabled()
    expect(screen.queryByLabelText('Name (optional)')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
    expect(dynamic).toBe('force-dynamic')
    expect(metadata.robots).toEqual({ index: false, follow: false })
  })
})
