/** Admission is separate from identity, reviewer privileges and subscriptions. */
export const isolatedTesterAuthOrigin =
  'https://ztjudfbsvwqnmqqgkknn.supabase.co'
export const testerEnrollmentDurationMs = 30 * 24 * 60 * 60 * 1000

export type TesterIdentity = {
  id: string
  email?: string
  email_confirmed_at?: string
  is_anonymous?: boolean
  app_metadata?: Record<string, unknown>
  user_metadata?: Record<string, unknown>
}

export function recordValue(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Only the isolated Auth origin is eligible for the new enrollment feature. */
export function testerAuthOrigin(): string | null {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '')
    return url.origin === isolatedTesterAuthOrigin &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
      ? isolatedTesterAuthOrigin
      : null
  } catch {
    return null
  }
}

export function testerEnrollmentCohort(): string | null {
  const cohort = process.env.RR_TESTER_COHORT ?? ''
  return /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(cohort) ? cohort : null
}

export function testerEnrollmentEnabled(): boolean {
  return (
    process.env.RR_TESTER_ENROLLMENT_ENABLED === 'true' &&
    testerAuthOrigin() !== null &&
    testerEnrollmentCohort() !== null
  )
}

export function enrollmentReady(): boolean {
  const inviteSecret = process.env.RR_TESTER_INVITE_SECRET ?? ''
  const adminKey = process.env.RR_REVIEW_AUTH_ADMIN_KEY ?? ''
  const clientKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  return (
    testerEnrollmentEnabled() &&
    clientKey.trim().length > 0 &&
    clientKey === clientKey.trim() &&
    inviteSecret.length >= 32 &&
    inviteSecret.length <= 2048 &&
    !/[\s\u0000-\u001f\u007f]/.test(inviteSecret) &&
    adminKey.length >= 32 &&
    !/[\s\u0000-\u001f\u007f]/.test(adminKey)
  )
}

export function isVerifiedTesterIdentity(
  value: unknown,
  now = Date.now()
): value is TesterIdentity {
  const user = recordValue(value)
  if (
    !user ||
    typeof user.id !== 'string' ||
    !user.id ||
    user.is_anonymous === true ||
    typeof user.email !== 'string' ||
    !user.email.trim() ||
    typeof user.email_confirmed_at !== 'string'
  )
    return false
  const confirmed = Date.parse(user.email_confirmed_at)
  return Number.isFinite(now) && Number.isFinite(confirmed) && confirmed <= now
}

/** UTC timestamps are deliberately bounded and reject normalized invalid dates. */
export function testerExpiryTimestamp(value: unknown): number | null {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)
  )
    return null
  const parsed = Date.parse(value)
  if (!Number.isFinite(parsed)) return null
  return new Date(parsed).toISOString() === value ||
    new Date(parsed).toISOString().replace('.000Z', 'Z') === value
    ? parsed
    : null
}

/** Call only with an identity returned by server-side auth.getUser(). */
export function isAdmittedTester(value: unknown, now = Date.now()): boolean {
  const user = recordValue(value)
  if (!user || typeof user.id !== 'string' || user.is_anonymous === true)
    return false
  // Preserve the existing explicit admission path and its current behavior.
  const invited = (process.env.RR_TESTER_USER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  if (invited.includes(user.id)) return true
  if (!testerEnrollmentEnabled() || !isVerifiedTesterIdentity(user, now))
    return false
  // user_metadata is user editable and must never authorize tester access.
  const metadata = recordValue(user.app_metadata)
  const entitlement = recordValue(metadata?.rapidrounds_tester)
  const expiry = testerExpiryTimestamp(entitlement?.expires_at)
  return (
    entitlement?.cohort === testerEnrollmentCohort() &&
    expiry !== null &&
    expiry > now &&
    expiry <= now + testerEnrollmentDurationMs
  )
}
