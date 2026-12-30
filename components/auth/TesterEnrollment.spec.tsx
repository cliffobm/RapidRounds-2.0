import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
const getUser = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase-client', () => ({
  supabaseClient: { auth: { getUser } },
}))
import TesterEnrollment from './TesterEnrollment'

const owner = '105d93d5-542a-4194-8a22-bc197a87513e'
const identity = (id = owner) => ({
  data: {
    user: {
      id,
      email: 'student@example.edu',
      email_confirmed_at: '2026-12-08T14:00:00.000Z',
      is_anonymous: false,
    },
  },
  error: null,
})

const fetchMock = vi.fn(),
  navigate = vi.fn()
afterEach(() => vi.unstubAllGlobals())
beforeEach(() => {
  vi.clearAllMocks()
  getUser.mockReset()
  fetchMock.mockReset()
  getUser.mockResolvedValue(identity())
  vi.stubGlobal('fetch', fetchMock)
})
describe('confirmed invitation enrollment', () => {
  it('offers no enrollment action without a valid invitation', () => {
    render(<TesterEnrollment available={false} navigate={navigate} />)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Open your invitation link'
    )
    expect(
      screen.queryByRole('button', { name: 'Join review' })
    ).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('posts only a sanitized learner destination and waits for confirmed server admission', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'enrolled',
        owner,
        redirectTo: '/practice?collection=medications-safety',
      }),
    })
    render(
      <TesterEnrollment
        available
        redirectTo="/practice?collection=medications-safety"
        navigate={navigate}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(
        '/practice?collection=medications-safety'
      )
    )
    expect(fetchMock).toHaveBeenCalledWith('/api/tester-enroll', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        redirectTo: '/practice?collection=medications-safety',
        expectedOwner: owner,
      }),
    })
  })
  it('offers a safe sign-in recovery link only for the known session-refresh code', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        code: 'session-refresh-required',
        error: 'private upstream detail',
        redirectTo: 'https://outside.example',
      }),
    })
    render(
      <TesterEnrollment
        available
        redirectTo="/evolving/case-room-kidney-trend?revision=2026-12-08.1-bloom"
        navigate={navigate}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your tester access is ready. Sign in again to continue.'
    )
    expect(
      screen.getByRole('link', { name: 'Sign in again →' })
    ).toHaveAttribute(
      'href',
      '/tester-login?redirectTo=%2Fevolving%2Fcase-room-kidney-trend%3Frevision%3D2026-12-08.1-bloom'
    )
    expect(
      screen.queryByRole('button', { name: 'Join review' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('private upstream detail')
    ).not.toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
  it('does not trust an unknown 503 code or success-shaped failure payload', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        code: 'enrolled',
        status: 'enrolled',
        error: 'Your tester access is ready.',
        redirectTo: '/practice',
      }),
    })
    render(<TesterEnrollment available navigate={navigate} />)
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tester registration is not ready yet.'
    )
    expect(
      screen.queryByRole('link', { name: 'Sign in again →' })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
  it('does not trust the recovery code on an unrelated HTTP failure', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ code: 'session-refresh-required' }),
    })
    render(<TesterEnrollment available navigate={navigate} />)
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not complete enrollment.'
    )
    expect(
      screen.queryByRole('link', { name: 'Sign in again →' })
    ).not.toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
  it.each([401, 403, 503])(
    'handles denied enrollment %s without navigating or leaking a backend message',
    async (status) => {
      fetchMock.mockResolvedValue({
        ok: false,
        status,
        json: async () => ({ error: 'private server detail' }),
      })
      render(<TesterEnrollment available navigate={navigate} />)
      fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
      await screen.findByRole('alert')
      expect(navigate).not.toHaveBeenCalled()
      expect(
        screen.queryByText('private server detail')
      ).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Join review' })).toBeEnabled()
    }
  )
  it('rejects an unrecognized success response and hides parsing details', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError('private response detail')
      },
    })
    render(<TesterEnrollment available navigate={navigate} />)
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not confirm enrollment'
    )
    expect(
      screen.queryByText('private response detail')
    ).not.toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
  it('prevents duplicate enrollment and uses Home instead of an unsafe returned destination', async () => {
    let resolve!: (value: unknown) => void
    fetchMock.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
    render(
      <TesterEnrollment
        available
        navigate={navigate}
        redirectTo="//outside.example"
      />
    )
    const button = screen.getByRole('button', { name: 'Join review' })
    fireEvent.click(button)
    fireEvent.click(button)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())
    expect(screen.getByRole('button', { name: 'Joining…' })).toBeDisabled()
    resolve({
      ok: true,
      json: async () => ({
        status: 'already-admitted',
        owner,
        redirectTo: 'https://outside.example',
      }),
    })
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/home'))
  })
  it('does not enroll an unverified account', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null })
    render(<TesterEnrollment available navigate={navigate} />)
    fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
    await screen.findByRole('alert')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })
  it.each(['response', 'identity'])(
    'rejects an account switch in the %s after submission',
    async (stage) => {
      const other = '205d93d5-542a-4194-8a22-bc197a87513e'
      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'enrolled',
          owner: stage === 'response' ? other : owner,
          redirectTo: '/home',
        }),
      })
      if (stage === 'identity')
        getUser
          .mockResolvedValueOnce(identity())
          .mockResolvedValueOnce(identity(other))
      render(<TesterEnrollment available navigate={navigate} />)
      fireEvent.click(screen.getByRole('button', { name: 'Join review' }))
      await screen.findByRole('alert')
      expect(navigate).not.toHaveBeenCalled()
    }
  )
})
