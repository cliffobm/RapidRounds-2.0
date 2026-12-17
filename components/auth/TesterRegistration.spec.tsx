import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import TesterRegistration from './TesterRegistration'

const auth = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signInWithOAuth: vi.fn(),
  from: vi.fn(),
  navigate: vi.fn(),
  fetch: vi.fn(),
}))
vi.mock('@/lib/supabase-client', () => ({
  supabaseClient: { auth, from: auth.from },
}))
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('fetch', auth.fetch)
  auth.fetch.mockResolvedValue(
    new Response(JSON.stringify({ status: 'confirmation-required' }), {
      status: 200,
    })
  )
  auth.signUp.mockResolvedValue({
    data: { session: null, user: { id: 'new-student' } },
    error: null,
  })
  auth.signInWithPassword.mockResolvedValue({
    data: { session: {} },
    error: null,
  })
  auth.signInWithOAuth.mockResolvedValue({
    data: { url: 'https://accounts.google.com/auth' },
    error: null,
  })
})
afterEach(() => vi.unstubAllGlobals())
const fill = () => {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: ' student@example.com ' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'long-student-password' },
  })
}
const enroll =
  '/tester-enroll?redirectTo=%2Fevolving%2Fcase-room-lithium-toxicity'
describe('private invitation registration', () => {
  it('replaces an earlier callback notice with the current confirmation outcome', async () => {
    render(
      <TesterRegistration
        configured
        validInvitation
        initialNotice="Sign-in did not finish."
        navigate={auth.navigate}
      />
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sign-in did not finish.'
    )
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Check your email')
    expect(
      screen.queryByText('Sign-in did not finish.')
    ).not.toBeInTheDocument()
  })
  it.each([
    {
      configured: false,
      validInvitation: false,
      notice:
        'Registration is not open yet. Existing testers can sign in below.',
    },
    {
      configured: false,
      validInvitation: true,
      notice:
        'Registration is not open yet. Existing testers can sign in below.',
    },
    {
      configured: true,
      validInvitation: false,
      notice:
        'Open your invitation link to join the private review. If it has expired, ask your review organizer for a new link.',
    },
  ])(
    'keeps registration closed with the correct next step: %o',
    ({ notice, ...props }) => {
      render(
        <TesterRegistration {...props} googleEnabled navigate={auth.navigate} />
      )
      expect(screen.getByRole('status')).toHaveTextContent(notice)
      expect(
        screen.getByRole('link', { name: 'Already enrolled? Sign in →' })
      ).toHaveAttribute('href', '/tester-login')
      expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Continue with Google' })
      ).not.toBeInTheDocument()
      expect(auth.fetch).not.toHaveBeenCalled()
      expect(auth.signUp).not.toHaveBeenCalled()
      expect(auth.signInWithOAuth).not.toHaveBeenCalled()
    }
  )
  it('posts identity fields to the invitation registration API and waits for confirmation without granting access', async () => {
    render(
      <TesterRegistration
        configured
        validInvitation
        navigate={auth.navigate}
        redirectTo="/evolving/case-room-lithium-toxicity"
      />
    )
    fill()
    fireEvent.change(screen.getByLabelText('Name (optional)'), {
      target: { value: ' Student Nurse ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Check your email')
    expect(auth.fetch).toHaveBeenCalledOnce()
    const [url, options] = auth.fetch.mock.calls[0]!
    expect(url).toBe('/api/tester-register')
    expect(options).toMatchObject({
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(JSON.parse(options.body)).toEqual({
      email: 'student@example.com',
      password: 'long-student-password',
      name: 'Student Nurse',
      redirectTo: '/evolving/case-room-lithium-toxicity',
    })
    expect(auth.signUp).not.toHaveBeenCalled()
    expect(auth.from).not.toHaveBeenCalled()
    expect(auth.navigate).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument()
  })
  it('does not send an empty name or trust an external destination', async () => {
    render(
      <TesterRegistration
        configured
        validInvitation
        navigate={auth.navigate}
        redirectTo="https://external.example/private"
      />
    )
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Check your email')
    const body = JSON.parse(auth.fetch.mock.calls[0]![1].body)
    expect(body.redirectTo).toBe('/home')
    expect(body).not.toHaveProperty('name')
    expect(auth.signUp).not.toHaveBeenCalled()
    expect(auth.navigate).not.toHaveBeenCalled()
  })
  it('lets an existing account sign in and proceeds only to server enrollment', async () => {
    render(
      <TesterRegistration
        configured
        validInvitation
        navigate={auth.navigate}
        redirectTo="/evolving/case-room-lithium-toxicity"
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Already have an account? Sign in' })
    )
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'autocomplete',
      'current-password'
    )
    expect(screen.queryByLabelText('Name (optional)')).not.toBeInTheDocument()
    fill()
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in and continue' })
    )
    await waitFor(() => expect(auth.navigate).toHaveBeenCalledWith(enroll))
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'student@example.com',
      password: 'long-student-password',
    })
    expect(auth.signUp).not.toHaveBeenCalled()
  })
  it('keeps email sign-in errors actionable and hides private server detail', async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: { code: 'email_not_confirmed', message: 'private detail' },
    })
    render(
      <TesterRegistration
        configured
        validInvitation
        initialMode="signin"
        navigate={auth.navigate}
      />
    )
    fill()
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in and continue' })
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirm your email'
    )
    expect(screen.queryByText('private detail')).not.toBeInTheDocument()
    expect(auth.navigate).not.toHaveBeenCalled()
  })
  it('prevents duplicate registration while the request is pending', async () => {
    let resolve!: (value: unknown) => void
    auth.fetch.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
    const view = render(
      <TesterRegistration configured validInvitation navigate={auth.navigate} />
    )
    fill()
    fireEvent.submit(view.container.querySelector('form')!)
    fireEvent.submit(view.container.querySelector('form')!)
    expect(auth.fetch).toHaveBeenCalledOnce()
    expect(auth.signUp).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Please wait…' })).toBeDisabled()
    resolve(
      new Response(JSON.stringify({ status: 'confirmation-required' }), {
        status: 200,
      })
    )
    await screen.findByText('Check your email')
  })
  it.each([
    {
      status: 429,
      body: {
        code: 'over_request_rate_limit',
        error: 'private backend detail',
      },
      message: /Too many attempts/,
    },
    {
      status: 503,
      body: { error: 'private backend detail' },
      message: /Registration is not available yet/,
    },
    {
      status: 403,
      body: { error: 'private backend detail' },
      message: /invitation is no longer valid/,
    },
    {
      status: 200,
      body: { session: { access_token: 'unexpected-token' } },
      message: /could not complete/,
    },
  ])(
    'keeps server signup failures or unexpected responses from granting access: $status',
    async ({ status, body, message }) => {
      auth.fetch.mockResolvedValue(
        new Response(JSON.stringify(body), { status })
      )
      render(
        <TesterRegistration
          configured
          validInvitation
          navigate={auth.navigate}
        />
      )
      fill()
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
      expect(await screen.findByRole('alert')).toHaveTextContent(message)
      expect(
        screen.queryByText('private backend detail')
      ).not.toBeInTheDocument()
      expect(screen.queryByText('Check your email')).not.toBeInTheDocument()
      expect(auth.signUp).not.toHaveBeenCalled()
      expect(auth.navigate).not.toHaveBeenCalled()
    }
  )
  it('keeps Google hidden by default and supports a password manager and visibility toggle', () => {
    render(
      <TesterRegistration configured validInvitation navigate={auth.navigate} />
    )
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'autocomplete',
      'new-password'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
    expect(
      screen.getByRole('button', { name: 'Hide password' })
    ).toHaveAttribute('aria-pressed', 'true')
  })
  it('starts Google with a same-origin callback and does not request data access scopes', async () => {
    render(
      <TesterRegistration
        configured
        validInvitation
        googleEnabled
        navigate={auth.navigate}
        redirectTo="/evolving/case-room-lithium-toxicity"
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue with Google' })
    )
    await waitFor(() =>
      expect(auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(enroll)}`,
        },
      })
    )
    expect(auth.from).not.toHaveBeenCalled()
    expect(auth.navigate).not.toHaveBeenCalled()
  })
  it('recovers from Google cancellation without claiming successful access', async () => {
    auth.signInWithOAuth.mockResolvedValue({
      data: { url: null },
      error: { code: 'access_denied', message: 'private provider detail' },
    })
    render(
      <TesterRegistration
        configured
        validInvitation
        googleEnabled
        navigate={auth.navigate}
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue with Google' })
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Google sign-in did not finish'
    )
    expect(
      screen.queryByText('private provider detail')
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continue with Google' })
    ).toBeEnabled()
  })
  it('does not issue a second OAuth request while the first is pending', async () => {
    let resolve!: (value: unknown) => void
    auth.signInWithOAuth.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
    render(
      <TesterRegistration
        configured
        validInvitation
        googleEnabled
        navigate={auth.navigate}
      />
    )
    const button = screen.getByRole('button', { name: 'Continue with Google' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(auth.signInWithOAuth).toHaveBeenCalledOnce()
    resolve({ data: { url: null }, error: { code: 'access_denied' } })
    await screen.findByRole('alert')
  })
})
