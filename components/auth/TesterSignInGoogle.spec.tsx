import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import TesterSignIn from './TesterSignIn'

const auth = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
  signInWithPassword: vi.fn(),
  navigate: vi.fn(),
}))
vi.mock('@/lib/supabase-client', () => ({ supabaseClient: { auth } }))
beforeEach(() => {
  vi.clearAllMocks()
  auth.signInWithOAuth.mockResolvedValue({
    data: { url: 'https://accounts.google.com/auth' },
    error: null,
  })
})
describe('optional Google sign-in for returning testers', () => {
  it('stays hidden by default and when authentication is not configured', () => {
    const view = render(<TesterSignIn configured navigate={auth.navigate} />)
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
    view.rerender(
      <TesterSignIn configured={false} googleEnabled navigate={auth.navigate} />
    )
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
    expect(auth.signInWithOAuth).not.toHaveBeenCalled()
  })
  it.each([
    ['/rr', '/rr'],
    ['https://outside.example', '/home'],
  ])(
    'uses a safe same-origin callback for %s',
    async (redirectTo, expected) => {
      render(
        <TesterSignIn
          configured
          googleEnabled
          redirectTo={redirectTo}
          navigate={auth.navigate}
        />
      )
      fireEvent.click(
        screen.getByRole('button', { name: 'Continue with Google' })
      )
      await waitFor(() =>
        expect(auth.signInWithOAuth).toHaveBeenCalledWith({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(expected)}`,
          },
        })
      )
      expect(auth.signInWithPassword).not.toHaveBeenCalled()
      expect(auth.navigate).not.toHaveBeenCalled()
    }
  )
  it('blocks duplicate provider requests and recovers safely from cancellation', async () => {
    let resolve!: (value: unknown) => void
    auth.signInWithOAuth.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
    render(<TesterSignIn configured googleEnabled navigate={auth.navigate} />)
    const button = screen.getByRole('button', { name: 'Continue with Google' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(auth.signInWithOAuth).toHaveBeenCalledOnce()
    resolve({
      data: { url: null },
      error: { code: 'access_denied', message: 'private provider detail' },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Google sign-in did not finish'
    )
    expect(
      screen.queryByText('private provider detail')
    ).not.toBeInTheDocument()
    expect(button).toBeEnabled()
  })
})
