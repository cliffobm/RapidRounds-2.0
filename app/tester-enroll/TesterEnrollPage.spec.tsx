import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Page from './page'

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
beforeEach(() => {
  vi.clearAllMocks()
  gate.ready.mockReturnValue(true)
  gate.cookies.mockResolvedValue({ get: gate.get })
  gate.get.mockReturnValue({ value: 'private-token' })
  gate.verify.mockResolvedValue(null)
})
describe('server-gated enrollment confirmation page', () => {
  it('offers no join action when the server cannot verify the invitation', async () => {
    render(await Page({ searchParams: Promise.resolve({}) }))
    expect(
      screen.queryByRole('button', { name: 'Join review' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Open your invitation link'
    )
  })
  it('only offers enrollment after the invitation has been checked on the server', async () => {
    gate.verify.mockResolvedValue({ cohort: 'student-pilot' })
    render(
      await Page({
        searchParams: Promise.resolve({ redirectTo: '//external.example' }),
      })
    )
    expect(gate.verify).toHaveBeenCalledWith('private-token')
    expect(screen.getByRole('button', { name: 'Join review' })).toBeEnabled()
    expect(
      screen.getByRole('link', { name: 'Return to registration →' })
    ).toHaveAttribute('href', '/tester-register?redirectTo=%2Fhome')
  })
})
