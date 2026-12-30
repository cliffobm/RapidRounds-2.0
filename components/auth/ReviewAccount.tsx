'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { Check, LogOut } from 'lucide-react'
import { useAuth } from '@/store/useAuth'

function navigateAfterSignOut(destination: string) {
  // Do not retain authenticated pages in the client router cache after logout.
  window.location.assign(destination)
}

export default function ReviewAccount({
  email,
  requireSignIn = false,
  navigate = navigateAfterSignOut,
}: {
  email: string
  requireSignIn?: boolean
  navigate?: (destination: string) => void
}) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function signOut() {
    if (submitting.current) return
    submitting.current = true
    setSigningOut(true)
    setError('')
    try {
      await useAuth.getState().signOut()
      navigate(
        `${requireSignIn ? '/tester-login' : '/auth/sign-in'}?status=signed-out`
      )
    } catch {
      setError(
        'We could not sign you out. Check your connection and try again. Your session may still be active.'
      )
    } finally {
      submitting.current = false
      setSigningOut(false)
    }
  }

  return (
    <div className="rr-auth-review">
      <section className="rr-auth-panel" aria-labelledby="review-account-title">
        <div className="rr-auth-symbol" aria-hidden="true">
          <Check size={25} />
        </div>
        <p className="eyebrow">PRIVATE REVIEW</p>
        <h1 id="review-account-title">Your review account</h1>
        <p className="rr-auth-description">You are signed in as</p>
        <p className="rr-auth-email">{email}</p>
        <div className="rr-auth-notice">
          <strong>Your progress and settings</strong>
          <p>
            Learning progress is kept separately for each signed-in account in
            this browser. Cross-device sync is available only when enabled for
            your review access; check its status on the Progress page.
          </p>
          <p>
            Display and accessibility settings apply to this browser. Signing
            out does not erase saved practice.
          </p>
        </div>
        <nav className="rr-auth-actions" aria-label="Continue your review">
          <Link href="/review-guide" className="rr-auth-text-link">
            Review guide →
          </Link>
          <Link href="/home" className="rr-button rr-button-mint">
            Review Home
          </Link>
          <Link href="/practice" className="rr-auth-text-link">
            Practice questions →
          </Link>
          <Link href="/progress" className="rr-auth-text-link">
            View Progress →
          </Link>
          <Link href="/settings/data" className="rr-auth-text-link">
            Your data & saving →
          </Link>
        </nav>
        <div className="rr-auth-signout">
          <button
            type="button"
            className="rr-auth-signout-button"
            onClick={signOut}
            disabled={signingOut}
            aria-busy={signingOut}
          >
            <LogOut size={18} aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {error && (
            <p className="rr-auth-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
