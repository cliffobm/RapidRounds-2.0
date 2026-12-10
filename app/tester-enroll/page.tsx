import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import TesterEnrollment from '@/components/auth/TesterEnrollment'
import { enrollmentReady } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  verifyTesterInvitation,
} from '@/lib/tester-invitations'
import { safeTesterDestination } from '@/lib/tester-access'
import '../auth-review.css'

export const metadata: Metadata = {
  title: 'Confirm tester access | RapidRounds',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

export default async function TesterEnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>
}) {
  const { redirectTo } = await searchParams
  const invitation = enrollmentReady()
    ? await verifyTesterInvitation(
        (await cookies()).get(invitationCookieName)?.value ?? ''
      )
    : null
  return (
    <TesterEnrollment
      available={Boolean(invitation)}
      redirectTo={safeTesterDestination(redirectTo)}
    />
  )
}
