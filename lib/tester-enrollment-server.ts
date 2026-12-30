import 'server-only'
import {
  enrollmentReady,
  isAdmittedTester,
  isVerifiedTesterIdentity,
  recordValue,
  testerAuthOrigin,
} from './tester-enrollment'
import { verifyTesterInvitation } from './tester-invitations'

export class TesterEnrollmentError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 401 | 403 | 503
  ) {
    super(message)
    this.name = 'TesterEnrollmentError'
  }
}
export type TesterEnrollmentResult = { status: 'enrolled' | 'already-admitted' }

/** The service credential reaches only these two isolated provisioning RPCs. */
export async function testerProvisioningRpc(
  operation: 'rr_tester_enroll' | 'rr_tester_signup_ticket',
  input: Record<string, unknown>
): Promise<unknown> {
  const origin = testerAuthOrigin()
  if (!enrollmentReady() || !origin)
    throw new TesterEnrollmentError(
      'Tester registration is not available yet.',
      503
    )
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8_000)
  const key = process.env.RR_REVIEW_AUTH_ADMIN_KEY!
  try {
    const response = await fetch(`${origin}/rest/v1/rpc/${operation}`, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        apikey: key,
        ...(key.startsWith('sb_secret_')
          ? {}
          : { Authorization: `Bearer ${key}` }),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    })
    if (!response.ok) {
      const error = recordValue(await response.json().catch(() => null))
      if (error?.code === '42501')
        throw new TesterEnrollmentError(
          'This invitation or account is no longer eligible. Ask your organizer for help.',
          403
        )
      throw new TesterEnrollmentError(
        'Tester registration is unavailable. Try again shortly.',
        503
      )
    }
    return await response.json()
  } catch (error) {
    if (error instanceof TesterEnrollmentError) throw error
    throw new TesterEnrollmentError(
      'Tester registration is unavailable. Try again shortly.',
      503
    )
  } finally {
    clearTimeout(timer)
  }
}

/** SQL locks the authoritative Auth row and grants learning membership atomically. */
export async function enrollTrustedTester(
  identity: unknown,
  token: unknown,
  now = Date.now()
): Promise<TesterEnrollmentResult> {
  if (!enrollmentReady())
    throw new TesterEnrollmentError(
      'Tester registration is not available yet.',
      503
    )
  const invitation = await verifyTesterInvitation(token, now)
  if (!invitation)
    throw new TesterEnrollmentError(
      'Open a valid class invitation link before joining.',
      403
    )
  if (
    !isVerifiedTesterIdentity(identity, now) ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(identity.id)
  )
    throw new TesterEnrollmentError(
      'Sign in with a verified email address before joining.',
      401
    )
  // Existing explicit testers retain their admission and permanent manual rows.
  const manualIds = (process.env.RR_TESTER_USER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
  if (manualIds.includes(identity.id) && isAdmittedTester(identity, now))
    return { status: 'already-admitted' }
  const result = recordValue(
    await testerProvisioningRpc('rr_tester_enroll', {
      subject_id: identity.id,
      expected_email: identity.email!.trim().toLowerCase(),
      invited_cohort: invitation.cohort,
    })
  )
  if (
    result?.owner !== identity.id ||
    (result.status !== 'enrolled' && result.status !== 'already-admitted')
  )
    throw new TesterEnrollmentError(
      'We could not confirm tester access. Try signing in again.',
      503
    )
  return { status: result.status }
}
