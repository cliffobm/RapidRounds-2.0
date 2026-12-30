'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { safeTesterDestination } from '@/lib/tester-access'
import { supabaseClient } from '@/lib/supabase-client'
import { isVerifiedTesterIdentity } from '@/lib/tester-enrollment'

const navigateTo = (destination: string) => window.location.assign(destination)
const enrollmentMessages = [
  'Sign in with a confirmed email to join. You can return to registration below.',
  'Your invitation is no longer valid. Open a current invitation link and try again.',
  'Tester registration is not ready yet. Ask the review organizer to check the setup.',
  'We could not complete enrollment. Try again.',
  'We could not confirm enrollment. Try again.',
]

export default function TesterEnrollment({
  available,
  redirectTo = '/home',
  navigate = navigateTo,
}: {
  available: boolean
  redirectTo?: string
  navigate?: (destination: string) => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionRecovery, setSessionRecovery] = useState(false)
  const submitting = useRef(false)
  const destination = safeTesterDestination(redirectTo)
  const registerHref = `/tester-register?redirectTo=${encodeURIComponent(destination)}`
  const loginHref = `/tester-login?redirectTo=${encodeURIComponent(destination)}`

  async function join() {
    if (!available || submitting.current) return
    submitting.current = true
    setLoading(true)
    setError('')
    setSessionRecovery(false)
    try {
      const identity = await supabaseClient.auth.getUser()
      if (identity.error || !isVerifiedTesterIdentity(identity.data.user))
        throw new Error(enrollmentMessages[0])
      const expectedOwner = identity.data.user.id
      const response = await fetch('/api/tester-enroll', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirectTo: destination, expectedOwner }),
      })
      if (!response.ok) {
        if (response.status === 401)
          throw new Error(
            'Sign in with a confirmed email to join. You can return to registration below.'
          )
        if (response.status === 403)
          throw new Error(
            'Your invitation is no longer valid. Open a current invitation link and try again.'
          )
        if (response.status === 503) {
          let detail: unknown = null
          try {
            detail = await response.json()
          } catch {
            // A malformed failure payload cannot grant a recovery state.
          }
          if (
            typeof detail === 'object' &&
            detail !== null &&
            !Array.isArray(detail) &&
            'code' in detail &&
            detail.code === 'session-refresh-required'
          ) {
            setSessionRecovery(true)
            return
          }
          throw new Error(
            'Tester registration is not ready yet. Ask the review organizer to check the setup.'
          )
        }
        throw new Error('We could not complete enrollment. Try again.')
      }
      const result: unknown = await response.json()
      if (
        typeof result !== 'object' ||
        result === null ||
        !('status' in result) ||
        !['enrolled', 'already-admitted'].includes(String(result.status)) ||
        !('redirectTo' in result) ||
        typeof result.redirectTo !== 'string' ||
        !('owner' in result) ||
        result.owner !== expectedOwner
      )
        throw new Error('We could not confirm enrollment. Try again.')
      const current = await supabaseClient.auth.getUser()
      if (
        current.error ||
        !isVerifiedTesterIdentity(current.data.user) ||
        current.data.user.id !== expectedOwner
      )
        throw new Error(enrollmentMessages[0])
      navigate(safeTesterDestination(result.redirectTo))
    } catch (failure) {
      setError(
        failure instanceof Error && enrollmentMessages.includes(failure.message)
          ? failure.message
          : failure instanceof TypeError
            ? 'We could not connect. Check your connection and try again.'
            : 'We could not confirm enrollment. Try again.'
      )
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  return (
    <div className="rr-auth-review">
      <section
        className="rr-auth-panel"
        aria-labelledby="tester-enrollment-title"
      >
        <p className="eyebrow">PRIVATE REVIEW</p>
        <h1 id="tester-enrollment-title">Join the review</h1>
        {available ? (
          <>
            {sessionRecovery ? (
              <>
                <p className="rr-auth-notice" role="status">
                  Your tester access is ready. Sign in again to continue.
                </p>
                <Link
                  href={loginHref}
                  className="rr-button rr-button-mint rr-auth-submit"
                >
                  Sign in again →
                </Link>
              </>
            ) : (
              <>
                <p className="rr-auth-description">
                  Confirm your tester access to start learning.
                </p>
                <button
                  type="button"
                  className="rr-button rr-button-mint rr-auth-submit"
                  disabled={loading}
                  aria-busy={loading}
                  onClick={join}
                >
                  {loading ? 'Joining…' : 'Join review'}
                </button>
                {error && (
                  <p className="rr-auth-error" role="alert">
                    {error}
                  </p>
                )}
                <Link href={registerHref} className="rr-auth-text-link">
                  Return to registration →
                </Link>
              </>
            )}
          </>
        ) : (
          <>
            <p className="rr-auth-notice" role="status">
              Open your invitation link to join the private review.
            </p>
            <Link href="/tester-login" className="rr-auth-text-link">
              Already enrolled? Sign in →
            </Link>
          </>
        )}
      </section>
    </div>
  )
}
