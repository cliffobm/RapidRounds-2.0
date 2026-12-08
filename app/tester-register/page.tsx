import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import TesterRegistration from '@/components/auth/TesterRegistration'
import { enrollmentReady } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  verifyTesterInvitation,
} from '@/lib/tester-invitations'
import { safeTesterDestination } from '@/lib/tester-access'
import '../auth-review.css'

export const metadata: Metadata = {
  title: 'Join the student review | RapidRounds',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

export default async function TesterRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; status?: string; mode?: string }>
}) {
  const query = await searchParams
  const configured = enrollmentReady()
  const invitation = configured
    ? await verifyTesterInvitation(
        (await cookies()).get(invitationCookieName)?.value ?? ''
      )
    : null
  return (
    <TesterRegistration
      configured={configured}
      validInvitation={Boolean(invitation)}
      googleEnabled={
        configured && process.env.RR_TESTER_GOOGLE_ENABLED === 'true'
      }
      redirectTo={safeTesterDestination(query.redirectTo)}
      initialMode={query.mode === 'signin' ? 'signin' : 'signup'}
      initialNotice={
        query.status === 'callback-error'
          ? 'Sign-in did not finish. Try again, or use email.'
          : ''
      }
    />
  )
}
