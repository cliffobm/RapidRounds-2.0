'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import ReviewDataDetails from '@/components/learning/ReviewDataDetails'
import { Eye, EyeOff, UserRoundPlus } from 'lucide-react'
import { supabaseClient } from '@/lib/supabase-client'
import { safeTesterDestination } from '@/lib/tester-access'

type Mode = 'signup' | 'signin'
const navigateTo = (destination: string) => window.location.assign(destination)

function authMessage(error: unknown, google = false) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : ''
  if (code === 'invitation_required')
    return 'Your invitation is no longer valid. Open a current invitation link and try again.'
  if (code === 'invalid_credentials')
    return 'Email or password was not recognized. Check your details and try again.'
  if (code === 'email_not_confirmed')
    return 'Confirm your email, then return to your invitation link and sign in.'
  if (code === 'weak_password')
    return 'Choose a longer, less common password. Use at least 12 characters.'
  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit'
  )
    return 'Too many attempts. Try again later, or contact the review organizer.'
  if (code === 'signup_disabled')
    return 'Registration is not available yet. Ask the review organizer to check the setup.'
  if (
    error instanceof TypeError ||
    (error instanceof Error && /fetch|network|offline/i.test(error.message))
  )
    return 'We could not connect. Check your connection and try again.'
  return google
    ? 'Google sign-in did not finish. Try again, or use email.'
    : 'We could not complete that request. Try again, or contact the review organizer.'
}

export default function TesterRegistration({
  configured,
  validInvitation,
  googleEnabled = false,
  redirectTo = '/home',
  initialNotice = '',
  initialMode = 'signup',
  navigate = navigateTo,
}: {
  configured: boolean
  validInvitation: boolean
  googleEnabled?: boolean
  redirectTo?: string
  initialNotice?: string
  initialMode?: Mode
  navigate?: (destination: string) => void
}) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(initialNotice)
  const [confirmation, setConfirmation] = useState(false)
  const submitting = useRef(false)
  const available = configured && validInvitation
  const destination = safeTesterDestination(redirectTo)
  const enrollPath = `/tester-enroll?redirectTo=${encodeURIComponent(destination)}`

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!available || submitting.current) return
    submitting.current = true
    setLoading(true)
    setError('')
    setNotice('')
    setConfirmation(false)
    try {
      if (mode === 'signup') {
        const response = await fetch('/api/tester-register', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            ...(name.trim() ? { name: name.trim() } : {}),
            redirectTo: destination,
          }),
        })
        const result: unknown = await response.json()
        if (!response.ok) {
          const code =
            typeof result === 'object' && result !== null && 'code' in result
              ? String(result.code)
              : ''
          throw {
            code:
              response.status === 403
                ? 'invitation_required'
                : response.status === 503
                  ? 'signup_disabled'
                  : code,
          }
        }
        if (
          typeof result !== 'object' ||
          result === null ||
          !('status' in result) ||
          result.status !== 'confirmation-required'
        )
          throw new Error('Invalid registration response')
        setPassword('')
        setConfirmation(true)
      } else {
        const { data, error: authError } =
          await supabaseClient.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
        if (authError) throw authError
        if (!data.session) throw new Error('No session')
        setPassword('')
        navigate(enrollPath)
      }
    } catch (authError) {
      setError(authMessage(authError))
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  async function google() {
    if (!available || !googleEnabled || submitting.current) return
    submitting.current = true
    setLoading(true)
    setError('')
    setNotice('')
    setConfirmation(false)
    try {
      const { data, error: authError } =
        await supabaseClient.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(enrollPath)}`,
          },
        })
      if (authError || !data.url)
        throw authError ?? new Error('No authorization URL')
      // The SDK starts the provider redirect. Tester access is still granted
      // separately by the server after verified identity and invitation checks.
    } catch (authError) {
      setError(authMessage(authError, true))
      submitting.current = false
      setLoading(false)
    }
  }

  return (
    <div className="rr-auth-review">
      <section
        className="rr-auth-panel"
        aria-labelledby="tester-register-title"
      >
        <div className="rr-auth-symbol" aria-hidden="true">
          <UserRoundPlus size={25} />
        </div>
        <p className="eyebrow">PRIVATE REVIEW</p>
        <h1 id="tester-register-title">Join RapidRounds</h1>
        {!available ? (
          <>
            <p className="rr-auth-notice" role="status">
              {configured
                ? 'Open your invitation link to join the private review. If it has expired, ask your review organizer for a new link.'
                : 'Registration is not open yet. Existing testers can sign in below.'}
            </p>
            <Link className="rr-auth-text-link" href="/tester-login">
              Already enrolled? Sign in →
            </Link>
          </>
        ) : (
          <>
            <p className="rr-auth-description">
              {mode === 'signup'
                ? 'Create your account to join the review.'
                : 'Sign in with your existing account to join the review.'}
            </p>
            <p className="rr-auth-help">
              Practice short clinical rounds, review the reasoning and focus on
              your next learning need. This is an educational pilot.
            </p>
            <ReviewDataDetails />
            {notice && (
              <p role="status" className="rr-auth-notice">
                {notice}
              </p>
            )}
            {confirmation && (
              <div className="rr-auth-notice" role="status">
                <strong>Check your email</strong>
                <p>
                  If this address can register, a confirmation link will arrive.
                  Open it to continue. Already registered? Sign in below.
                </p>
                <p>
                  Using another browser? Open your invitation there after
                  confirming.
                </p>
              </div>
            )}
            <form onSubmit={submit}>
              <fieldset disabled={loading}>
                <legend className="sr-only">
                  {mode === 'signup'
                    ? 'Create a tester account'
                    : 'Sign in to join the review'}
                </legend>
                {mode === 'signup' && (
                  <>
                    <label htmlFor="tester-register-name">
                      Name (optional)
                    </label>
                    <input
                      id="tester-register-name"
                      name="name"
                      autoComplete="name"
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </>
                )}
                <label htmlFor="tester-register-email">Email</label>
                <input
                  id="tester-register-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <label htmlFor="tester-register-password">Password</label>
                <div className="rr-auth-password">
                  <input
                    id="tester-register-password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    minLength={mode === 'signup' ? 12 : undefined}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-describedby={
                      mode === 'signup' ? 'tester-password-help' : undefined
                    }
                  />
                  <button
                    type="button"
                    className="rr-auth-password-toggle"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    aria-controls="tester-register-password"
                    aria-pressed={visible}
                    onClick={() => setVisible((value) => !value)}
                  >
                    {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {mode === 'signup' && (
                  <p id="tester-password-help" className="rr-auth-help">
                    Use at least 12 characters.
                  </p>
                )}
                <button
                  className="rr-button rr-button-mint rr-auth-submit"
                  type="submit"
                  aria-busy={loading}
                >
                  {loading
                    ? 'Please wait…'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Sign in and continue'}
                </button>
              </fieldset>
            </form>
            {error && (
              <p className="rr-auth-error" role="alert">
                {error}
              </p>
            )}
            <div className="rr-auth-actions">
              {googleEnabled && (
                <button
                  className="rr-button-secondary"
                  type="button"
                  disabled={loading}
                  onClick={google}
                >
                  Continue with Google
                </button>
              )}
              <button
                className="rr-auth-text-link"
                type="button"
                disabled={loading}
                onClick={() => {
                  setMode(mode === 'signup' ? 'signin' : 'signup')
                  setError('')
                  setNotice('')
                  setConfirmation(false)
                  setPassword('')
                }}
              >
                {mode === 'signup'
                  ? 'Already have an account? Sign in'
                  : 'Need an account? Register'}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
