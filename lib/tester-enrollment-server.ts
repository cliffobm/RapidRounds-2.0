import 'server-only'
import {
  enrollmentReady,
  isAdmittedTester,
  isVerifiedTesterIdentity,
  recordValue,
  testerAuthOrigin,
  testerEnrollmentDurationMs,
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

export type TesterEnrollmentResult = {
  status: 'enrolled' | 'already-admitted'
}

async function authAdminUser(
  id: string,
  method: 'GET' | 'PUT',
  entitlement?: { cohort: string; expires_at: string }
): Promise<Record<string, unknown>> {
  const origin = testerAuthOrigin()
  if (
    !enrollmentReady() ||
    !origin ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
  )
    throw new TesterEnrollmentError('Tester enrollment is unavailable.', 503)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8_000)
  const adminKey = process.env.RR_REVIEW_AUTH_ADMIN_KEY!
  try {
    // Deliberately no Supabase data client, arbitrary endpoint or redirect.
    // This credential can reach only the isolated Auth user endpoint here.
    const response = await fetch(`${origin}/auth/v1/admin/users/${id}`, {
      method,
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        apikey: adminKey,
        // Modern secret keys are not JWTs. Keep Bearer only for the legacy
        // JWT service-role path; never ask Auth to parse sb_secret_ as a JWT.
        ...(adminKey.startsWith('sb_secret_')
          ? {}
          : { Authorization: `Bearer ${adminKey}` }),
        'Content-Type': 'application/json',
      },
      ...(method === 'PUT'
        ? {
            body: JSON.stringify({
              app_metadata: { rapidrounds_tester: entitlement },
            }),
          }
        : {}),
    })
    if (!response.ok)
      throw new TesterEnrollmentError(
        response.status === 404
          ? 'We could not verify this account.'
          : 'Tester enrollment is unavailable. Try again shortly.',
        response.status === 404 ? 401 : 503
      )
    const body = recordValue(await response.json())
    const user = recordValue(body?.user) ?? body
    if (!user || user.id !== id)
      throw new TesterEnrollmentError('We could not verify this account.', 401)
    return user
  } catch (error) {
    if (error instanceof TesterEnrollmentError) throw error
    throw new TesterEnrollmentError(
      'Tester enrollment is unavailable. Try again shortly.',
      503
    )
  } finally {
    clearTimeout(timer)
  }
}

/** Enroll only a server-verified identity; never accept a caller-selected role. */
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
  if (!isVerifiedTesterIdentity(identity, now))
    throw new TesterEnrollmentError(
      'Sign in with a verified email address before joining.',
      401
    )
  if (isAdmittedTester(identity, now)) return { status: 'already-admitted' }
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(identity.id))
    throw new TesterEnrollmentError('We could not verify this account.', 401)
  const current = await authAdminUser(identity.id, 'GET')
  if (
    !isVerifiedTesterIdentity(current, now) ||
    current.email?.toLowerCase() !== identity.email?.toLowerCase()
  )
    throw new TesterEnrollmentError('We could not verify this account.', 401)
  if (isAdmittedTester(current, now)) return { status: 'already-admitted' }
  if (current.app_metadata !== undefined && !recordValue(current.app_metadata))
    throw new TesterEnrollmentError(
      'We could not verify this account configuration.',
      503
    )
  const entitlement = {
    cohort: invitation.cohort,
    // Admission lasts thirty days from enrollment, independently of how soon
    // this invitation expires. Cohort rotation revokes cohort admission.
    expires_at: new Date(now + testerEnrollmentDurationMs).toISOString(),
  }
  // Auth merges individual app_metadata keys. Sending only this entitlement
  // preserves other keys without replaying a stale global role from the GET.
  const updated = await authAdminUser(identity.id, 'PUT', entitlement)
  if (!isAdmittedTester(updated, now))
    throw new TesterEnrollmentError(
      'We could not confirm tester access. Try signing in again.',
      503
    )
  return { status: 'enrolled' }
}
